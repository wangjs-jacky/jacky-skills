import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import http from 'node:http';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { hash, save, ingest, validateEpisode, validateRun, withLock, unlock, render, stageDelivery, resolveVoices, wavInfo, ensureOutput } from '../scripts/podcast.mjs';
const exec = promisify(execFile);
async function temp(t) { const p = await fs.mkdtemp(path.join(os.tmpdir(), 'podcast-test-')); t.after(() => fs.rm(p, { recursive: true, force: true })); return p; }
const profile = { id: 'host', voice_id: 'voice-test', version: 1 };
const cfg = root => ({ output_root: root, profiles: { solo: [profile], duo: [profile, { id: 'other', voice_id: 'voice-other', version: 1 }] } });
async function fixture(root) {
  const source = path.join(root, 'source.txt'); await fs.writeFile(source, '材料中的事实：等待恢复时需要重视营养支持。');
  const run = path.join(root, 'run'); await ingest([source], run, cfg(root), { mode: 'solo' });
  const brief = JSON.parse(await fs.readFile(path.join(run, 'brief.json'))), sources = JSON.parse(await fs.readFile(path.join(run, 'sources.json'))).sources;
  const e = { version: 1, title: '测试节目', mode: 'solo', format: 'explain', speed: 1.2, source_manifest_sha256: brief.source_manifest_sha256, speakers: [profile], outline: [{ id: 'part1', title: '主题', goal: '理解材料', source_ids: [sources[0].id] }], turns: [{ id: 't01', speaker_id: 'host', section_id: 'part1', text: '今天我们讨论资料中的营养支持。', kind: 'fact', source_ids: [sources[0].id], pause_after_ms: 100 }, { id: 't02', speaker_id: 'host', section_id: 'part1', text: '感谢收听本次讨论。', kind: 'transition', source_ids: [], pause_after_ms: 100 }] };
  await seal(run, e); return { run, e, brief, sources };
}
async function seal(run, e) { await save(path.join(run, 'episode.json'), e); await save(path.join(run, 'review.json'), { status: 'reviewed', issues: [], episode_sha256: hash(await fs.readFile(path.join(run, 'episode.json'))) }); }

test('资料去重保留两个出处，空资料和覆盖既有资料包会失败', async t => {
  const root = await temp(t), a = path.join(root, 'a.txt'), b = path.join(root, 'b.md');
  await fs.writeFile(a, '同一份原始资料'); await fs.writeFile(b, '同一份原始资料');
  const run = path.join(root, 'output'); const result = await ingest([a, b], run, cfg(root));
  assert.equal(result.source_count, 1); assert.equal(JSON.parse(await fs.readFile(path.join(run, 'sources.json'))).sources[0].origins.length, 2);
  await assert.rejects(ingest([a], run, cfg(root)), /已存在/);
  await fs.writeFile(a, '   '); await assert.rejects(ingest([a], path.join(root, 'empty'), cfg(root)), /未提取到文本/);
});
test('拒绝不存在的来源、遗漏材料、角色和人数不符；明确舍弃可以解释', async t => {
  const { e, sources, brief } = await fixture(await temp(t));
  const unknown = structuredClone(e); unknown.turns[0].source_ids = ['not-real']; assert.throws(() => validateEpisode(unknown, sources, brief), /未知资料/);
  const missing = [...sources, { id: 'another' }]; assert.throws(() => validateEpisode(e, missing, brief), /未被使用/);
  const omitted = structuredClone(e); omitted.omitted_sources = [{ id: 'another', reason: '与本集主题无关' }]; assert.doesNotThrow(() => validateEpisode(omitted, missing, brief));
  const wrong = structuredClone(e); wrong.turns[0].speaker_id = 'unknown'; assert.throws(() => validateEpisode(wrong, sources, brief), /不存在/);
  wrong.speakers.push({ ...profile, id: 'second' }); assert.throws(() => validateEpisode(wrong, sources, brief), /人数/);
});
test('事实必须有来源，大纲引用不能冒充台词已覆盖材料', async t => {
  const { e, sources, brief } = await fixture(await temp(t));
  e.turns[0].source_ids = []; assert.throws(() => validateEpisode(e, sources, brief), /必须指向资料/);
  e.turns[0].kind = 'transition'; assert.throws(() => validateEpisode(e, sources, brief), /未被使用/);
});
test('改稿后的旧审稿、被修改的源文本不能继续渲染', async t => {
  const { run, e, sources } = await fixture(await temp(t)); await validateRun(run);
  e.turns[0].text += '新内容'; await save(path.join(run, 'episode.json'), e); await assert.rejects(validateRun(run), /审稿记录/);
  await seal(run, e); await fs.appendFile(path.join(run, sources[0].text_path), '被修改'); await assert.rejects(validateRun(run), /源文本被修改/);
});
test('并发任务拒绝持有中的锁；不能解锁活进程', async t => {
  const root = await temp(t); await withLock(root, async () => { await assert.rejects(withLock(root, async () => {}), /已有渲染锁/); await assert.rejects(unlock(root), /仍在运行/); });
  await assert.rejects(fs.stat(path.join(root, '.render.lock')), { code: 'ENOENT' });
});
test('外盘身份不符时不创建输出目录', async () => {
  await assert.rejects(ensureOutput('/Volumes/podcast-no-such-volume-test/output', { volume: { root: '/Volumes/different-volume', uuid: 'wrong' } }), /匹配/);
});
test('失败恢复仅重发未完成片段，改一段仅重发该段；旧稿及失败任务不能交付', async t => {
  const root = await temp(t), { run, e } = await fixture(root), data = path.join(root, 'engine'); await fs.mkdir(data);
  const wav = path.join(data, 'test.wav');
  // A protocol fixture, never delivered as real speech.
  await exec('ffmpeg', ['-y', '-v', 'error', '-f', 'lavfi', '-i', 'sine=frequency=440:sample_rate=24000:duration=0.4', '-ac', '1', '-c:a', 'pcm_s16le', wav]);
  const bytes = await fs.readFile(wav); assert.ok(wavInfo(bytes).rms > 64);
  const broken = Buffer.from(bytes); wavInfo(broken).pcm.fill(0); assert.throws(() => wavInfo(broken), /静音/);
  const library = path.join(root, 'library'), reference = 'voices/voice-test/v1/reference.wav'; await fs.mkdir(path.dirname(path.join(library, reference)), { recursive: true }); await fs.copyFile(wav, path.join(library, reference));
  await save(path.join(library, 'catalog.json'), { voices: [{ voice_id: 'voice-test', versions: [{ version: 1, reference: { audio: reference, sha256: hash(bytes), text: '参考文本' }, engine_bindings: { breezecast: { voice_id: 'engine-test' } } }] }] });
  const libConfig = path.join(root, 'library.json'); await save(libConfig, { library_root: library });
  let calls = 0, failOnce = true;
  const server = http.createServer(async (req, res) => {
    res.setHeader('Content-Type', 'application/json');
    if (req.url === '/api/v1/status') return res.end(JSON.stringify({ engine: { state: 'ready' }, model: { active_package: 'fixture' }, app_version: 'test', data_dir: data }));
    if (req.url === '/api/v1/voices') return res.end(JSON.stringify([{ id: 'engine-test', has_reference: true, ref_path: wav, ref_text: '参考文本' }]));
    for await (const _ of req) {} calls++;
    if (calls === 2 && failOnce) { failOnce = false; res.statusCode = 500; return res.end('{}'); }
    res.end(JSON.stringify({ path: wav, id: 'clip-' + calls }));
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve)); t.after(() => new Promise(resolve => server.close(resolve)));
  const c = { ...cfg(root), voice_library_config: libConfig, tts: { base_url: 'http://127.0.0.1:' + server.address().port } };
  await assert.rejects(resolveVoices(c, [profile], [{ id: 'engine-test', has_reference: true, ref_path: wav, ref_text: '错误文本' }]), /不一致/);
  await assert.rejects(render(run, c), /HTTP 500/); assert.equal(calls, 2); assert.equal(JSON.parse(await fs.readFile(path.join(run, 'state.json'))).status, 'failed');
  const done = await render(run, c); assert.equal(calls, 3); assert.equal(done.segments[0].cached, true); assert.equal(done.segments[1].cached, false);
  assert.ok((await stageDelivery(run)).path.endsWith('.m4a'));
  e.turns[1].text = '新的结束语。'; await seal(run, e); await assert.rejects(stageDelivery(run), /旧稿件/);
  await render(run, c); assert.equal(calls, 4);
  await save(path.join(run, 'state.json'), { status: 'failed' }); await assert.rejects(stageDelivery(run), /未完成/);
});
