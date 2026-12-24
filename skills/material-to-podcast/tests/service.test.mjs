import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import http from 'node:http';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { createService, Gate, parseInput, readSSE } from '../scripts/service.mjs';
import { createTTSClient } from '../scripts/tts-client.mjs';
const exec = promisify(execFile), digest = b => crypto.createHash('sha256').update(b).digest('hex');
async function fixture(t) {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'tts-service-test-')); t.after(() => fs.rm(root, { recursive: true, force: true }));
  const key = crypto.randomBytes(32).toString('base64url'), keyFile = path.join(root, 'key'); await fs.writeFile(keyFile, key, { mode: 0o600 });
  const raw = path.join(root, 'tone.pcm'), wav = path.join(root, 'reference.wav');
  await exec('ffmpeg', ['-y', '-v', 'error', '-f', 'lavfi', '-i', 'sine=frequency=440:sample_rate=24000:duration=1', '-ac', '1', '-c:a', 'pcm_s16le', wav]);
  await exec('ffmpeg', ['-y', '-v', 'error', '-i', wav, '-f', 's16le', raw]);
  const pcm = await fs.readFile(raw), reference = await fs.readFile(wav);
  const state = { calls: 0, mode: 'ok', refText: '测试参考', holdStarted: null, holdClosed: null };
  const upstream = http.createServer(async (req, res) => {
    res.setHeader('Content-Type', 'application/json');
    if (req.url === '/api/v1/voices') return res.end(JSON.stringify([{ id: 'engine', has_reference: true, ref_path: wav, ref_text: state.refText }]));
    if (req.url === '/api/v1/status') return res.end(JSON.stringify({ engine: { state: 'ready' } }));
    if (req.url !== '/api/v1/speech/stream') { res.statusCode = 404; return res.end('{}'); }
    for await (const _ of req) {} state.calls++;
    res.writeHead(200, { 'Content-Type': 'text/event-stream' });
    if (state.mode === 'error') return res.end('data: {"type":"error"}\n\n');
    res.write('data: ' + JSON.stringify({ type: 'audio', sample_rate: 24000, pcm16_base64: pcm.toString('base64') }) + '\n\n');
    if (state.mode === 'hold') { state.holdStarted?.(); res.on('close', () => state.holdClosed?.()); return; }
    res.end('data: {"type":"done"}\n\n');
  });
  await new Promise(r => upstream.listen(0, '127.0.0.1', r));
  t.after(() => { upstream.closeAllConnections(); return new Promise(r => upstream.close(r)); });
  const voice = { name: '测试', engine_id: 'engine', reference_text: '测试参考', reference_sha256: digest(reference), version: 1 };
  const config = { listen_host: '127.0.0.1', key_file: keyFile, upstream: 'http://127.0.0.1:' + upstream.address().port, upstream_data_dir: root, voices: { male: voice, female: voice }, max_queue: 1, request_timeout_ms: 20000 };
  const app = await createService(config); await new Promise(r => app.server.listen(0, '127.0.0.1', r)); t.after(() => app.close());
  const base = 'http://127.0.0.1:' + app.server.address().port, auth = { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' };
  return { root, state, config, app, base, key, auth };
}
test('只允许已配置音色、受限输入与格式', () => {
  const config = { voices: { male: {}, female: {} }, max_input_chars: 10 };
  assert.equal(parseInput({ input: '你好', voice: 'male' }, config).speed, 1.2);
  for (const patch of [{ voice: 'admin' }, { input: 'x'.repeat(11) }, { speed: '1.2' }, { response_format: 'wav' }, { stream: 'yes' }]) assert.throws(() => parseInput({ input: '你好', voice: 'male', ...patch }, config));
});
test('串行队列限长；取消排队不占用资源，FIFO推进', async () => {
  const gate = new Gate(1), a = new AbortController(), b = new AbortController(); await gate.enter(a.signal);
  const queued = gate.enter(b.signal); await assert.rejects(gate.enter(a.signal), /队列已满/);
  b.abort(); await assert.rejects(queued); gate.leave(); await gate.enter(a.signal); gate.leave(); assert.equal(gate.active, false);
});
test('SSE解析支持分片UTF8与注释保活，拒绝截断数据', async () => {
  const bytes = Buffer.from(': heartbeat\n\ndata: {"type":"test","text":"中文"}\n\n');
  async function* parts() { for (let i = 0; i < bytes.length; i++) yield bytes.subarray(i, i + 1); }
  const all = []; for await (const e of readSSE(parts())) all.push(e); assert.equal(all[0].text, '中文');
  async function* bad() { yield Buffer.from('data: {"type":'); } await assert.rejects(async () => { for await (const _ of readSSE(bad())) {} }, /截断/);
});
test('未授权、URL密钥、越权路由与未授权网页均拒绝', async t => {
  const { base, auth, state } = await fixture(t);
  assert.equal((await fetch(base + '/health')).status, 401);
  assert.equal((await fetch(base + '/health?api_key=ignored')).status, 401);
  assert.equal((await fetch(base + '/v1/voices', { headers: auth })).status, 200);
  assert.equal((await fetch(base + '/api/v1/voices', { headers: auth })).status, 404);
  assert.equal((await fetch(base + '/v1/voices', { headers: { ...auth, Origin: 'https://unapproved.invalid' } })).status, 403);
  assert.equal(state.calls, 0);
});
test('MP3可完整解码，SSE PCM经SDK输出并带done；修改参考会阻止合成', async t => {
  const { root, base, key, state, auth } = await fixture(t), client = createTTSClient({ baseUrl: base, apiKey: key });
  const r = await client.speech({ input: '这是接口协议测试。', voice: 'female' }); assert.equal(r.headers.get('content-type'), 'audio/mpeg');
  const file = path.join(root, 'output.mp3'); await fs.writeFile(file, Buffer.from(await r.arrayBuffer())); await exec('ffmpeg', ['-v', 'error', '-i', file, '-f', 'null', '-']);
  let bytes = 0; for await (const item of client.pcm({ input: '流式协议测试。', voice: 'male' })) { assert.equal(item.sample_rate, 24000); bytes += item.pcm.length; } assert.ok(bytes > 1000);
  state.refText = '参考发生变化';
  const before = state.calls, failed = await fetch(base + '/v1/audio/speech', { method: 'POST', headers: auth, body: JSON.stringify({ input: '不应生成', voice: 'male' }) });
  assert.equal(failed.status, 503); assert.equal(state.calls, before);
});
test('上游失败不能伪装成成功音频；客户端断开会取消上游，后续请求仍可完成', async t => {
  const { base, key, state, auth } = await fixture(t); state.mode = 'error';
  const failed = await fetch(base + '/v1/audio/speech', { method: 'POST', headers: auth, body: JSON.stringify({ input: '失败测试', voice: 'male' }) }); assert.equal(failed.status, 502);
  state.mode = 'hold'; let started, closed;
  const first = new Promise(r => { started = r; }), ended = new Promise(r => { closed = r; }); state.holdStarted = started; state.holdClosed = closed;
  const controller = new AbortController();
  const request = fetch(base + '/v1/audio/speech', { method: 'POST', headers: auth, body: JSON.stringify({ input: '取消测试', voice: 'male' }), signal: controller.signal }).then(r => r.arrayBuffer());
  await first; controller.abort(); await assert.rejects(request); await ended;
  state.mode = 'ok'; const r = await createTTSClient({ baseUrl: base, apiKey: key }).speech({ input: '恢复测试', voice: 'female', stream: false }); assert.ok((await r.arrayBuffer()).byteLength > 1000);
});
