#!/usr/bin/env node
import fs from 'node:fs/promises';
import { realpathSync } from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const exec = promisify(execFile);
const HERE = path.dirname(fileURLToPath(import.meta.url));
export const hash = value => crypto.createHash('sha256').update(value).digest('hex');
const json = async p => JSON.parse(await fs.readFile(p, 'utf8'));
const exists = p => fs.lstat(p).then(() => true, e => e.code === 'ENOENT' ? false : Promise.reject(e));
const check = (condition, message) => { if (!condition) throw new Error(message); };
const emit = (event, fields = {}) => process.stdout.write(JSON.stringify({ event, ...fields }) + '\n');
export async function save(p, value) {
  const tmp = p + '.' + crypto.randomUUID() + '.tmp';
  await fs.writeFile(tmp, JSON.stringify(value, null, 2) + '\n', { flag: 'wx' });
  await fs.rename(tmp, p);
}
export async function loadConfig(p = path.join(HERE, '../local/settings.json')) {
  const c = await json(p);
  check(path.isAbsolute(c.output_root), '配置 output_root 必须是绝对路径');
  check(c.voice_library_config && c.profiles?.solo && c.profiles?.duo, '缺少声音库入口或人数配置');
  return c;
}
export async function ensureOutput(dir, c) {
  dir = path.resolve(dir);
  const missing = []; let ancestor = dir;
  while (!(await exists(ancestor))) { missing.unshift(path.basename(ancestor)); ancestor = path.dirname(ancestor); }
  dir = path.join(await fs.realpath(ancestor), ...missing);
  if (dir.startsWith('/Volumes/')) {
    const mount = dir.match(/^\/Volumes\/[^/]+/)[0];
    check(c.volume?.root === mount && c.volume?.uuid, '外盘写入需要匹配的 volume.root 和 uuid');
    const result = await exec('diskutil', ['info', '-plist', mount]);
    const uuid = result.stdout.match(/<key>VolumeUUID<\/key>\s*<string>([^<]+)<\/string>/)?.[1];
    check(uuid?.toUpperCase() === c.volume.uuid.toUpperCase(), '外盘未挂载或 UUID 不符，停止写入');
    check((await fs.realpath(mount)) === mount, '外盘挂载入口异常');
    await fs.access(mount, fs.constants.W_OK);
  }
  await fs.mkdir(dir, { recursive: true });
  return dir;
}

const TEXT = new Set(['.txt', '.md', '.markdown', '.csv', '.json', '.html', '.htm']);
function plainMarkup(s) {
  return s.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, '')
    .replace(/<\/(?:p|div|h[1-6]|tr)>/gi, '\n').replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n))).trim();
}
async function extract(file) {
  const ext = path.extname(file).toLowerCase();
  if (TEXT.has(ext)) {
    const s = await fs.readFile(file, 'utf8');
    return ext.startsWith('.htm') ? plainMarkup(s) : s;
  }
  if (ext === '.docx') {
    const { stdout } = await exec('unzip', ['-p', file, 'word/document.xml'], { maxBuffer: 30_000_000 });
    return plainMarkup(stdout.replace(/<\/w:p>/g, '\n').replace(/<w:tab\b[^>]*\/>/g, '\t'));
  }
  if (ext === '.pdf') {
    const { stdout } = await exec('python3', [path.join(HERE, 'extract_pdf.py'), file], { maxBuffer: 30_000_000 });
    return stdout;
  }
  throw new Error('不支持的输入格式：' + ext + '；先通过对应提取工具转为带出处的文本');
}
async function collect(input) {
  const st = await fs.stat(input);
  if (st.isFile()) return [path.resolve(input)];
  check(st.isDirectory(), '输入必须是文件或目录');
  const files = [];
  for (const entry of (await fs.readdir(input, { withFileTypes: true })).sort((a, b) => a.name.localeCompare(b.name))) {
    if (entry.name.startsWith('.') || ['node_modules', '__pycache__'].includes(entry.name) || entry.isSymbolicLink()) continue;
    const p = path.join(input, entry.name);
    if (entry.isDirectory()) files.push(...await collect(p));
    else if (TEXT.has(path.extname(p).toLowerCase()) || /\.(pdf|docx)$/i.test(p)) files.push(path.resolve(p));
  }
  return files;
}
export async function ingest(inputs, dir, c, options = {}) {
  check(inputs.length, '至少提供一个 --input 文件或目录；URL 先通过 web-search 提取为带出处文本');
  const mode = options.mode || 'duo';
  check(['solo', 'duo'].includes(mode), 'mode 必须为 solo 或 duo');
  const minutes = Number(options.minutes || 5);
  check(minutes > 0 && minutes <= 120, 'minutes 必须在 0–120 范围内');
  const format = options.format || (mode === 'solo' ? 'explain' : 'cohost');
  check(mode === 'solo' ? format === 'explain' : ['qa', 'cohost'].includes(format), '人数和节目模板不匹配');
  dir = await ensureOutput(dir, c);
  check(!(await exists(path.join(dir, 'sources.json'))), '资料包已存在；为新材料使用新的 --out，避免覆盖');
  const files = [...new Set((await Promise.all(inputs.map(collect))).flat())];
  check(files.length > 0 && files.length <= 200, '资料文件数量必须为 1–200；超出时明确拆批');
  const sources = [], known = new Map(); let bytes = 0;
  for (const file of files) {
    const st = await fs.stat(file); bytes += st.size;
    check(st.size <= 25_000_000 && bytes <= 100_000_000, '输入超过单文件25MB或单批100MB限制，请明确拆批');
    const text = (await extract(file)).replace(/\r\n/g, '\n').trim();
    check(text.length > 0, '未提取到文本（扫描PDF需OCR）：' + path.basename(file));
    const digest = hash(text), old = known.get(digest);
    if (old) { old.origins.push(file); continue; }
    const source = { id: 's-' + digest.slice(0, 16), title: path.basename(file), origins: [file], text_path: 'sources/' + digest + '.txt', sha256: digest, characters: text.length };
    known.set(digest, source); sources.push(source);
    await fs.mkdir(path.join(dir, 'sources'), { recursive: true });
    await fs.writeFile(path.join(dir, source.text_path), text);
  }
  await save(path.join(dir, 'sources.json'), { version: 1, sources });
  const manifestHash = hash(await fs.readFile(path.join(dir, 'sources.json')));
  await save(path.join(dir, 'brief.json'), { version: 1, mode, format, target_minutes: minutes, source_manifest_sha256: manifestHash, speakers: c.profiles[mode], source_verification: 'supplied_material_not_independently_verified' });
  const packet = [];
  for (const s of sources) packet.push(`## ${s.id} — ${s.title}\n\n` + await fs.readFile(path.join(dir, s.text_path), 'utf8'));
  await fs.writeFile(path.join(dir, 'material-packet.md'), packet.join('\n\n'));
  await save(path.join(dir, 'state.json'), { status: 'awaiting_script', source_count: sources.length });
  return { run_dir: dir, source_count: sources.length, input_files: files.length, characters: sources.reduce((n, s) => n + s.characters, 0), brief: path.join(dir, 'brief.json'), packet: path.join(dir, 'material-packet.md') };
}

const idOK = s => typeof s === 'string' && /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$/.test(s);
export function validateEpisode(e, sources, brief) {
  check(e.version === 1 && typeof e.title === 'string' && e.title.trim(), 'episode 需要 version:1 和标题');
  check(e.mode === brief.mode && e.format === brief.format, 'episode 人数/模板与 brief 不符');
  check(e.source_manifest_sha256 === brief.source_manifest_sha256, '稿件不是当前资料包生成的');
  check(Array.isArray(e.speakers) && e.speakers.length === (e.mode === 'solo' ? 1 : 2), '主持人人数不符');
  check(new Set(e.speakers.map(s => s.id)).size === e.speakers.length, '主持人ID重复');
  for (const s of e.speakers) check(idOK(s.id) && typeof s.voice_id === 'string' && Number.isInteger(s.version) && s.version > 0, '声音必须有稳定身份和明确版本');
  const sourceIDs = new Set(sources.map(s => s.id)), sections = new Set(), turnIDs = new Set(), used = new Set();
  const refs = (ids, track = true) => { check(Array.isArray(ids), 'source_ids 必须为数组'); for (const id of ids) { check(sourceIDs.has(id), '未知资料ID：' + id); if (track) used.add(id); } };
  check(Array.isArray(e.outline) && e.outline.length, '缺少节目大纲');
  for (const s of e.outline) { check(idOK(s.id) && !sections.has(s.id), '章节ID无效或重复'); sections.add(s.id); refs(s.source_ids, false); }
  check(Array.isArray(e.turns) && e.turns.length, '缺少台词');
  for (const t of e.turns) {
    check(idOK(t.id) && !turnIDs.has(t.id), '台词ID无效或重复'); turnIDs.add(t.id);
    check(e.speakers.some(s => s.id === t.speaker_id) && sections.has(t.section_id), '台词主持人或章节不存在');
    check(typeof t.text === 'string' && t.text.trim().length > 0 && t.text.length <= 400, '单段台词需为1–400字；长段按意思拆分');
    check(!/^(?:男声|女声|主持人[A-Z甲乙]?)\s*[:：]/.test(t.text), '角色标签不能进入朗读文本');
    check(['fact', 'transition'].includes(t.kind), 'kind 必须为 fact 或 transition');
    refs(t.source_ids); check(t.kind !== 'fact' || t.source_ids.length, '事实台词必须指向资料');
    check(Number.isInteger(t.pause_after_ms) && t.pause_after_ms >= 0 && t.pause_after_ms <= 3000, '停顿必须是0–3000毫秒');
    check(t.delivery === undefined || (typeof t.delivery === 'string' && t.delivery.length <= 300), 'delivery 无效');
  }
  check(e.speakers.every(s => e.turns.some(t => t.speaker_id === s.id)), '有主持人未参与节目');
  const omitted = new Set();
  for (const s of e.omitted_sources || []) { check(sourceIDs.has(s.id) && typeof s.reason === 'string' && s.reason.trim(), '省略资料需要有效ID和原因'); omitted.add(s.id); }
  for (const id of sourceIDs) check(used.has(id) || omitted.has(id), '资料未被使用且没有说明：' + id);
  return { turns: e.turns.length, speakers: e.speakers.length, cited_sources: used.size };
}
export async function validateRun(dir) {
  const sourceFile = path.join(dir, 'sources.json'), sources = (await json(sourceFile)).sources, brief = await json(path.join(dir, 'brief.json'));
  check(hash(await fs.readFile(sourceFile)) === brief.source_manifest_sha256, '资料索引被修改，请重新整理');
  for (const s of sources) {
    check(/^sources\/[a-f0-9]{64}\.txt$/.test(s.text_path), '资料文本路径无效');
    check(hash(await fs.readFile(path.join(dir, s.text_path))) === s.sha256, '源文本被修改：' + s.id);
  }
  const bytes = await fs.readFile(path.join(dir, 'episode.json')), episode = JSON.parse(bytes);
  const stats = validateEpisode(episode, sources, brief), review = await json(path.join(dir, 'review.json'));
  check(review.status === 'reviewed' && review.episode_sha256 === hash(bytes), '缺少对应当前稿件的审稿记录');
  check(Array.isArray(review.issues) && review.issues.every(i => ['error', 'warning'].includes(i.severity)) && !review.issues.some(i => i.severity === 'error'), '审稿记录无效或仍有阻断问题');
  return { episode, episodeHash: hash(bytes), stats, brief };
}
export async function resolveVoices(c, speakers, apiVoices) {
  const lib = await json(c.voice_library_config), root = await fs.realpath(lib.library_root), catalog = await json(path.join(root, 'catalog.json'));
  const result = {};
  for (const speaker of speakers) {
    const voice = catalog.voices.find(v => v.voice_id === speaker.voice_id), v = voice?.versions.find(v => v.version === speaker.version);
    check(v, '素材库无对应声音版本：' + speaker.voice_id);
    const relative = v.reference.audio;
    check(relative === `voices/${voice.voice_id}/v${v.version}/reference.wav`, '声音参考路径无效');
    const reference = await fs.realpath(path.join(root, relative)); check(reference === path.join(root, relative), '声音参考不得越界或另指向副本');
    check(hash(await fs.readFile(reference)) === v.reference.sha256, '素材库声音哈希不符');
    const engineId = v.engine_bindings?.breezecast?.voice_id, engine = apiVoices.find(x => x.id === engineId);
    check(engine?.ref_path && engine.has_reference, '语音引擎缺少固定参考：' + speaker.id);
    check(hash(await fs.readFile(engine.ref_path)) === v.reference.sha256 && engine.ref_text === v.reference.text, '引擎参考与库内版本不一致：' + speaker.id);
    result[speaker.id] = { ...speaker, engine_id: engineId, reference_sha256: v.reference.sha256 };
  }
  return result;
}
export function wavInfo(b) {
  check(b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WAVE', '不是WAV文件');
  let fmt, pcm;
  for (let i = 12; i + 8 <= b.length;) {
    const type = b.toString('ascii', i, i + 4), size = b.readUInt32LE(i + 4), offset = i + 8;
    check(offset + size <= b.length, 'WAV截断');
    if (type === 'fmt ') fmt = { format: b.readUInt16LE(offset), channels: b.readUInt16LE(offset + 2), rate: b.readUInt32LE(offset + 4), bits: b.readUInt16LE(offset + 14) };
    if (type === 'data') pcm = b.subarray(offset, offset + size);
    i = offset + size + size % 2;
  }
  check(fmt?.format === 1 && fmt.channels === 1 && fmt.rate === 24000 && fmt.bits === 16 && pcm?.length > 4800, '要求24kHz单声道PCM16有效音频');
  let total = 0, peak = 0;
  for (let i = 0; i < pcm.length; i += 2) { const n = pcm.readInt16LE(i); total += n * n; peak = Math.max(peak, Math.abs(n)); }
  const rms = Math.sqrt(total / (pcm.length / 2)); check(rms > 64 && peak > 200, '片段为空或近似静音');
  return { pcm, duration_seconds: pcm.length / 48000, rms, peak };
}
function wavHeader(bytes) {
  const b = Buffer.alloc(44); b.write('RIFF'); b.writeUInt32LE(bytes + 36, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(24000, 24); b.writeUInt32LE(48000, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(bytes, 40); return b;
}
export async function withLock(dir, action) {
  const file = path.join(dir, '.render.lock'), token = crypto.randomUUID();
  let handle;
  try { handle = await fs.open(file, 'wx'); } catch (e) { if (e.code === 'EEXIST') throw new Error('此任务已有渲染锁；不要并发执行。进程退出后可用 unlock 单次核对解锁'); throw e; }
  await handle.writeFile(JSON.stringify({ pid: process.pid, hostname: os.hostname(), token })); await handle.close();
  try { return await action(); } finally { if ((await json(file)).token === token) await fs.unlink(file); }
}
export async function unlock(dir) {
  const file = path.join(dir, '.render.lock'), lock = await json(file);
  check(lock.hostname === os.hostname(), '不能解锁其他机器的任务');
  let alive = true; try { process.kill(lock.pid, 0); } catch (e) { if (e.code === 'ESRCH') alive = false; else throw e; }
  check(!alive, '渲染进程仍在运行'); check((await json(file)).token === lock.token, '锁身份已变化'); await fs.unlink(file);
}
export function breeze(c) {
  const u = new URL(c.tts.base_url);
  check(u.protocol === 'http:' && ['127.0.0.1', 'localhost', '[::1]'].includes(u.hostname) && !u.username && !u.password && !u.search, '本地BreezeCast地址必须是无凭据的HTTP回环地址');
  return async (method, route, data) => {
    const response = await fetch(u.href.replace(/\/$/, '') + '/api/v1' + route, { method, headers: { 'Content-Type': 'application/json' }, body: data === undefined ? undefined : JSON.stringify(data), signal: AbortSignal.timeout(1_800_000) });
    check(response.ok, 'BreezeCast请求失败：HTTP ' + response.status); return response.json();
  };
}
export async function render(dir, c) {
  dir = await ensureOutput(dir, c);
  return withLock(dir, async () => {
    let activeTurn;
    try {
      const { episode: e, episodeHash, stats } = await validateRun(dir), speed = Number(e.speed ?? 1.2);
      check(speed >= 0.8 && speed <= 1.5, '语速须为0.8–1.5');
      const api = breeze(c), status = await api('GET', '/status'); check(status.engine?.state === 'ready', 'BreezeCast引擎未就绪');
      const voices = await resolveVoices(c, e.speakers, await api('GET', '/voices'));
      const clips = path.join(dir, 'segments'); await fs.mkdir(clips, { recursive: true });
      const records = [];
      await save(path.join(dir, 'state.json'), { status: 'rendering', completed: 0, total: e.turns.length });
      for (const t of e.turns) {
        activeTurn = t.id; const voice = voices[t.speaker_id], file = path.join(clips, t.id + '.wav'), meta = path.join(clips, t.id + '.json');
        const direction = t.delivery || '';
        const params = { guidance_scale: direction ? 3 : 1, temperature: 0.55, seed: 27000 + parseInt(hash(t.id).slice(0, 6), 16), max_tokens: Math.max(300, Math.min(4000, t.text.length * 12)) };
        const request = { text: t.text, voice_id: voice.engine_id, language: 'zh', instruct: direction, params };
        const fingerprint = hash(JSON.stringify({ request, reference: voice.reference_sha256, model: status.model?.active_package, app: status.app_version }));
        let cached = false;
        if (await exists(file) && await exists(meta)) {
          const previous = await json(meta); cached = previous.fingerprint === fingerprint && hash(await fs.readFile(file)) === previous.sha256;
        }
        if (!cached) {
          emit('turn_started', { id: t.id, speaker: t.speaker_id });
          const result = await api('POST', '/speech', request), source = await fs.realpath(result.path), dataRoot = await fs.realpath(status.data_dir);
          check(source.startsWith(dataRoot + path.sep), '引擎返回的音频路径超出其数据目录');
          const bytes = await fs.readFile(source); wavInfo(bytes); await fs.writeFile(file, bytes);
          await save(meta, { fingerprint, sha256: hash(bytes), request, voice, clip_id: result.id });
        }
        const audio = wavInfo(await fs.readFile(file)), normalized = path.join(clips, t.id + '-normalized.wav');
        await exec('ffmpeg', ['-y', '-v', 'error', '-i', file, '-af', 'loudnorm=I=-18:TP=-2:LRA=7', '-ar', '24000', '-ac', '1', '-c:a', 'pcm_s16le', normalized]);
        records.push({ ...t, cached, wav: normalized, duration_seconds: audio.duration_seconds, voice_id: voice.voice_id, version: voice.version, reference_sha256: voice.reference_sha256 });
        await save(path.join(dir, 'state.json'), { status: 'rendering', completed: records.length, total: e.turns.length, last_turn: t.id });
        emit('turn_completed', { id: t.id, cached, completed: records.length, total: e.turns.length });
      }
      check(hash(await fs.readFile(path.join(dir, 'episode.json'))) === episodeHash, '渲染期间稿件已改变；保留片段，重新执行以生成一致成品');
      const parts = [];
      for (const t of records) { parts.push(wavInfo(await fs.readFile(t.wav)).pcm); parts.push(Buffer.alloc(Math.round(24000 * t.pause_after_ms / 1000) * 2)); }
      const length = parts.reduce((n, b) => n + b.length, 0); check(length < 0xffffffff - 36, '音频过长，需拆集');
      const combined = path.join(dir, 'combined.wav'), handle = await fs.open(combined, 'w');
      try { await handle.write(wavHeader(length)); for (const p of parts) await handle.write(p); } finally { await handle.close(); }
      const output = path.join(dir, 'podcast.m4a'), temporary = path.join(dir, 'podcast.pending.m4a');
      await exec('ffmpeg', ['-y', '-v', 'error', '-i', combined, '-af', `atempo=${speed},loudnorm=I=-16:TP=-1.5:LRA=9`, '-ar', '24000', '-ac', '1', '-c:a', 'aac', '-b:a', '128k', '-metadata', 'title=' + e.title, '-movflags', '+faststart', temporary]);
      await exec('ffmpeg', ['-v', 'error', '-i', temporary, '-f', 'null', '-']);
      const probe = JSON.parse((await exec('ffprobe', ['-v', 'error', '-show_entries', 'format=duration,size', '-of', 'json', temporary])).stdout).format;
      await fs.rename(temporary, output);
      const manifest = { version: 1, complete: true, title: e.title, mode: e.mode, format: e.format, episode_sha256: episodeHash, output, sha256: hash(await fs.readFile(output)), duration_seconds: Number(probe.duration), bytes: Number(probe.size), speed, voices, turns: records, checks: { full_decode: true, reference_hashes: true, source_links: true }, review: { semantic: 'agent_reviewed', listening: 'not_performed' }, ...stats };
      // Keep segment records under a distinct key; stats.turns is only a count.
      manifest.segments = records; manifest.turns = stats.turns;
      await save(path.join(dir, 'manifest.json'), manifest); await save(path.join(dir, 'state.json'), { status: 'complete', output, duration_seconds: manifest.duration_seconds });
      return manifest;
    } catch (error) { await save(path.join(dir, 'state.json'), { status: 'failed', failed_turn: activeTurn, error: error.message }); throw error; }
  });
}
export async function stageDelivery(dir) {
  const m = await json(path.join(dir, 'manifest.json')), state = await json(path.join(dir, 'state.json'));
  check(state.status === 'complete' && m.complete && hash(await fs.readFile(m.output)) === m.sha256, '任务未完成或成品哈希不符，不能交付');
  check(hash(await fs.readFile(path.join(dir, 'episode.json'))) === m.episode_sha256, '成品对应旧稿件，不能交付');
  await validateRun(dir);
  const folder = await fs.mkdtemp(path.join(os.tmpdir(), 'material-podcast-')), target = path.join(folder, 'podcast-' + m.mode + '.m4a');
  await fs.copyFile(m.output, target); check(hash(await fs.readFile(target)) === m.sha256, '交付副本校验失败');
  const result = { path: target, mimeType: 'audio/mp4', duration_seconds: m.duration_seconds, sha256: m.sha256 };
  await save(path.join(dir, 'delivery.json'), { ...result, status: 'staged_not_sent' }); return result;
}
function args(argv) {
  const values = { input: [] };
  for (let i = 0; i < argv.length; i++) { check(argv[i].startsWith('--'), '未知参数：' + argv[i]); const key = argv[i].slice(2); check(argv[i + 1] !== undefined && !argv[i + 1].startsWith('--'), '参数缺少值：' + key); const value = argv[++i]; if (key === 'input') values.input.push(value); else values[key] = value; }
  return values;
}
export async function main(argv) {
  const [command, ...rest] = argv;
  if (!command || ['help', '--help'].includes(command)) { console.log('material-to-podcast: doctor | ingest --input FILE [--input FILE] --out DIR --mode solo|duo [--format explain|qa|cohost] [--minutes N] | seal-review --run DIR --report FILE | validate --run DIR | render --run DIR | status --run DIR | deliver --run DIR | unlock --run DIR\n所有命令可用 --config FILE；写稿和审稿由当前Agent完成，详见SKILL.md。'); return; }
  const a = args(rest), c = await loadConfig(a.config), dir = a.run && path.resolve(a.run);
  if (command === 'ingest') { const out = a.out || path.join(c.output_root, new Date().toISOString().replace(/[:.]/g, '-') + '-' + crypto.randomUUID().slice(0, 8)); return emit('ingested', await ingest(a.input, out, c, a)); }
  if (command === 'doctor') { const api = breeze(c), s = await api('GET', '/status'); const voices = await resolveVoices(c, c.profiles.duo, await api('GET', '/voices')); await exec('ffmpeg', ['-version']); await exec('ffprobe', ['-version']); return emit('doctor', { engine: s.engine?.state, voices, output_root: c.output_root }); }
  check(dir, '需要 --run DIR');
  if (command === 'seal-review') {
    check(a.report, '需要 --report 审稿记录'); const report = await json(a.report);
    check(report.status === 'reviewed' && Array.isArray(report.issues), '需要Agent已完成的审稿记录');
    const target = await ensureOutput(dir, c);
    await save(path.join(target, 'review.json'), { ...report, episode_sha256: hash(await fs.readFile(path.join(target, 'episode.json'))), reviewer: 'current_agent' });
    return emit('review_recorded', { reviewer: 'current_agent' });
  }
  if (command === 'validate') return emit('validated', (await validateRun(dir)).stats);
  if (command === 'render') { const m = await render(dir, c); return emit('complete', { output: m.output, duration_seconds: m.duration_seconds, turns: m.turns }); }
  if (command === 'status') return emit('status', await json(path.join(dir, 'state.json')));
  if (command === 'deliver') return emit('delivery_ready', await stageDelivery(await ensureOutput(dir, c)));
  if (command === 'unlock') { await unlock(await ensureOutput(dir, c)); return emit('unlocked'); }
  throw new Error('未知命令：' + command);
}
if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).catch(error => { emit('error', { message: error.message }); process.exitCode = 1; });
}
