// One original WAV per shot, followed by speech-preserving denoise, leveling, and acoustic QC gate.
import { readFile, writeFile, mkdir, stat, copyFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { join, resolve } from 'node:path';
import { cleanAudio, auditTarget, renderAuditMarkdown } from './audio-qc.mjs';

const args = process.argv.slice(2);
const flags = new Set(args.filter((a) => a.startsWith('--')));
const positional = [];
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--noise-ref') {
    i++;
    continue;
  }
  if (!args[i].startsWith('--')) positional.push(args[i]);
}
const [planPath, profilePath, destination] = positional;
if (!destination) {
  throw Error('Usage: node narrate.mjs PLAN VOICE_PROFILE NEW_AUDIO_DIR [--trim-silence] [--no-clean] [--noise-ref REF.wav]');
}
const noiseRefFlagIdx = args.indexOf('--noise-ref');
const explicitNoiseRef = noiseRefFlagIdx >= 0 ? resolve(args[noiseRefFlagIdx + 1]) : null;
const trimSilence = flags.has('--trim-silence');
const skipClean = flags.has('--no-clean');

const load = async (path) => JSON.parse(await readFile(path, 'utf8'));
const plan = await load(planPath);
const profile = await load(profilePath);
const url = new URL(profile.endpoint);
if (!['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)) throw Error('Expected a local BreezeCast service');
if (!profile.engineVoiceId || !/^[0-9a-f]{64}$/.test(profile.referenceSha256)) {
  throw Error('Resolve the authorized voice and its reference fingerprint first');
}
const request = async (pathname, init) => {
  const response = await fetch(new URL(pathname, url), { ...init, signal: AbortSignal.timeout(180000) });
  if (!response.ok) throw Error(`${pathname} returned ${response.status}`);
  return response.json();
};
const status = await request('/api/v1/status');
if (status.engine?.state !== 'ready') throw Error('BreezeCast engine is not ready');
const voices = await request('/api/v1/voices');
const voice = voices.find((item) => item.id === profile.engineVoiceId);
if (!voice?.ref_path) throw Error('Registered engine voice reference missing');
const digest = (data) => createHash('sha256').update(data).digest('hex');
if (digest(await readFile(voice.ref_path)) !== profile.referenceSha256) throw Error('Reference fingerprint mismatch');

const ids = new Set();
for (const shot of plan.shots) {
  if (typeof shot?.id !== 'string' || !/^[A-Za-z][\w-]*$/.test(shot?.id) || ids.has(shot.id) || !shot.text?.trim()) {
    throw Error('Invalid or duplicate shot, or empty text');
  }
  ids.add(shot.id);
}
if (!ids.size) throw Error('Empty narration');

await mkdir(destination, { recursive: true });
await mkdir(join(destination, 'original'), { recursive: true });

const noiseRefPath = explicitNoiseRef || profile.noiseRefPath || voice.ref_path;
const clips = [];
for (const shot of plan.shots) {
  const result = await request('/api/v1/speech', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text: shot.text, voice_id: voice.id, language: profile.language || 'zh' }),
  });
  if (result.voice_id !== voice.id || !(await stat(result.path)).isFile()) {
    throw Error('Unexpected synthesis result for ' + shot.id);
  }
  const audio = await readFile(result.path);
  const file = shot.id + '.wav';
  if (audio.toString('ascii', 0, 4) !== 'RIFF' || audio.toString('ascii', 8, 12) !== 'WAVE') {
    throw Error('Expected WAV for ' + shot.id);
  }
  const rawPath = join(destination, 'original', file);
  const finalPath = join(destination, file);
  await writeFile(rawPath, audio, { flag: 'wx' });

  if (skipClean) {
    await copyFile(rawPath, finalPath);
    clips.push({ id: shot.id, text: shot.text, file, sha256: digest(audio), originalSha256: digest(audio), cleaned: false });
  } else {
    const cleaned = await cleanAudio(rawPath, finalPath, { noiseRefPath, trimSilence });
    clips.push({
      id: shot.id,
      text: shot.text,
      file,
      sha256: cleaned.sha256,
      originalSha256: digest(audio),
      cleaned: true,
      usedNoiseProfile: cleaned.usedNoiseProfile,
      lufs: cleaned.after.lufs,
      truePeakDb: cleaned.after.truePeakDb,
      noiseP05Db: cleaned.after.noiseP05Db,
      snrDb: cleaned.after.snrDb,
      qcPass: cleaned.qc.pass,
    });
  }
}

const report = await auditTarget(destination);
await writeFile(join(destination, 'audio-qc.md'), renderAuditMarkdown(report), 'utf8');
await writeFile(
  join(destination, 'voices.json'),
  JSON.stringify(
    {
      voice: profile.name,
      version: profile.version,
      referenceSha256: profile.referenceSha256,
      qcPass: report.pass,
      loudnessSpreadDb: report.loudnessSpreadDb,
      clips,
    },
    null,
    2
  ) + '\n'
);
if (!skipClean && !report.pass) {
  throw Error(`Acoustic QC gate failed. Inspect ${join(destination, 'audio-qc.md')} before building video.`);
}
