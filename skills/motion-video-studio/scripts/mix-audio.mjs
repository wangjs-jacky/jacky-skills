// Mix clean voice-over MP4 with sidechain-ducked Suno BGM and gentle UI SFX synced to timeline.json.
import { execFileSync } from 'node:child_process';
import { readFile, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const args = process.argv.slice(2);
const getArg = (flag, fallback = '') => {
  const idx = args.indexOf(flag);
  return idx >= 0 && args[idx + 1] ? args[idx + 1] : fallback;
};
const hasFlag = (flag) => args.includes(flag);
const positional = args.filter((a, idx) => !a.startsWith('--') && !['--timeline', '--bgm-lufs', '--fade-in', '--fade-out'].includes(args[idx - 1]));

const [dryMp4, bgmAudio, outMp4] = positional;
if (!dryMp4 || !bgmAudio || !outMp4) {
  throw Error('Usage: node mix-audio.mjs <DRY_MP4> <BGM_AUDIO> <OUT_MP4> [--timeline timeline.json] [--bgm-lufs -32] [--sfx]');
}

const timelinePath = getArg('--timeline', '');
const bgmLufs = Number(getArg('--bgm-lufs', '-32'));
const fadeIn = Number(getArg('--fade-in', '1.2'));
const fadeOut = Number(getArg('--fade-out', '2.2'));
const enableSfx = hasFlag('--sfx');

const call = (bin, binArgs) => execFileSync(bin, binArgs, { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 });

const probe = JSON.parse(call('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'json', resolve(dryMp4)]));
const totalDuration = Number(probe.format.duration);
if (!(totalDuration > 0 && Number.isFinite(totalDuration))) throw Error('Unreadable duration: ' + dryMp4);

// Measure raw BGM integrated loudness to calibrate bed precisely without aggressive pumping.
const measureLog = execFileSync(
  'ffmpeg',
  ['-nostdin', '-hide_banner', '-i', resolve(bgmAudio), '-af', 'ebur128=peak=true', '-f', 'null', '-'],
  { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }
);
const iMatches = [...measureLog.matchAll(/I:\s*(-?\d+(?:\.\d+)?)\s*LUFS/g)];
const bgmRawLufs = iMatches.length ? Number(iMatches[iMatches.length - 1][1]) : -14;
const bgmGainDb = Math.max(-36, Math.min(6, bgmLufs - bgmRawLufs));

const tmp = await mkdtemp(join(tmpdir(), 'mvs-mix-'));
try {
  // Optional lightweight synthesized UI cues (soft wood-pop & subtle card-slash) synced to timeline beats.
  const sfxInputs = [];
  const sfxDelays = [];
  if (enableSfx && timelinePath) {
    const timeline = JSON.parse(await readFile(resolve(timelinePath), 'utf8'));
    const popWav = join(tmp, 'pop.wav');
    const tickWav = join(tmp, 'tick.wav');
    // Soft organic marimba-like pop (75ms, 520->780Hz sine, gentle decay)
    call('ffmpeg', [
      '-nostdin', '-v', 'error', '-y',
      '-f', 'lavfi',
      '-i', "aevalsrc=exprs='0.22*exp(-45*t)*sin(2*PI*(520+260*t*8)*t)':s=48000:d=0.085",
      '-c:a', 'pcm_s16le', popWav,
    ]);
    // Gentle soft low thud/reject tick (95ms, 240->130Hz)
    call('ffmpeg', [
      '-nostdin', '-v', 'error', '-y',
      '-f', 'lavfi',
      '-i', "aevalsrc=exprs='0.24*exp(-32*t)*sin(2*PI*(240-110*t*6)*t)':s=48000:d=0.095",
      '-c:a', 'pcm_s16le', tickWav,
    ]);
    for (const s of timeline.shots || []) {
      const startMs = Math.round(s.start * 1000);
      if (['chapter', 'card-fan', 'hero-equation', 'loupe-zoom', 'scroll-doc', 'flow', 'compare', 'spotlight-punch', 'rhythm-meter', 'waveform-duck', 'step-gates', 'font-showcase'].includes(s.kind)) {
        sfxInputs.push(popWav);
        sfxDelays.push(startMs + 60);
      }
      if (['hero-equation', 'loupe-zoom', 'spotlight-punch', 'rhythm-meter', 'step-gates'].includes(s.kind)) {
        sfxInputs.push(popWav);
        sfxDelays.push(Math.round((s.start + s.duration * 0.42) * 1000));
      }
      if (s.kind === 'card-reject') {
        const count = (s.labels || []).length || 3;
        for (let k = 0; k < count; k++) {
          const tReject = s.start + s.duration * (0.28 + (k / count) * 0.44);
          sfxInputs.push(tickWav);
          sfxDelays.push(Math.round(tReject * 1000));
        }
      }
    }
  }

  const ffArgs = [
    '-nostdin', '-v', 'error', '-y',
    '-i', resolve(dryMp4),
    '-stream_loop', '-1', '-i', resolve(bgmAudio),
  ];
  for (const p of sfxInputs) ffArgs.push('-i', p);

  const fadeOutStart = Math.max(0, totalDuration - fadeOut);
  const filters = [
    `[0:a]aresample=48000,aformat=channel_layouts=stereo,asplit=2[voice_mix][voice_sc]`,
    `[1:a]aresample=48000,aformat=channel_layouts=stereo,atrim=0:${totalDuration.toFixed(3)},asetpts=PTS-STARTPTS,volume=${bgmGainDb.toFixed(2)}dB,afade=t=in:st=0:d=${fadeIn.toFixed(2)},afade=t=out:st=${fadeOutStart.toFixed(2)}:d=${fadeOut.toFixed(2)}[bgm_bed]`,
    `[bgm_bed][voice_sc]sidechaincompress=threshold=0.025:ratio=3.5:attack=25:release=320:makeup=1[bgm_ducked]`,
  ];

  let mixInputs = '[voice_mix][bgm_ducked]';
  let mixCount = 2;
  if (sfxInputs.length) {
    const sfxTags = [];
    for (let k = 0; k < sfxInputs.length; k++) {
      const idx = 2 + k;
      const d = Math.max(0, sfxDelays[k]);
      filters.push(`[${idx}:a]aresample=48000,aformat=channel_layouts=stereo,volume=-14dB,adelay=${d}|${d}[sfx${k}]`);
      sfxTags.push(`[sfx${k}]`);
    }
    filters.push(`${sfxTags.join('')}amix=inputs=${sfxInputs.length}:duration=longest:normalize=0[sfx_bus]`);
    mixInputs += '[sfx_bus]';
    mixCount = 3;
  }

  filters.push(`${mixInputs}amix=inputs=${mixCount}:duration=first:normalize=0,alimiter=limit=0.84:level=0[aout]`);

  ffArgs.push(
    '-filter_complex', filters.join(';'),
    '-map', '0:v:0',
    '-map', '[aout]',
    '-c:v', 'copy',
    '-c:a', 'aac', '-b:a', '192k', '-ar', '48000',
    '-movflags', '+faststart',
    resolve(outMp4)
  );

  call('ffmpeg', ffArgs);
  // Full decode verification
  call('ffmpeg', ['-nostdin', '-v', 'error', '-xerror', '-i', resolve(outMp4), '-f', 'null', '-']);

  console.log(JSON.stringify({
    dryMp4: resolve(dryMp4),
    bgmAudio: resolve(bgmAudio),
    outMp4: resolve(outMp4),
    durationSeconds: Number(totalDuration.toFixed(3)),
    bgmRawLufs,
    targetBgmLufs: bgmLufs,
    appliedBgmGainDb: Number(bgmGainDb.toFixed(2)),
    sfxCueCount: sfxInputs.length,
  }, null, 2));
} finally {
  await rm(tmp, { recursive: true, force: true });
}
