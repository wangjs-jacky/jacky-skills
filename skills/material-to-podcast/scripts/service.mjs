#!/usr/bin/env node
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import { realpathSync } from 'node:fs';

class HttpError extends Error {
  constructor(status, code, message) { super(message); Object.assign(this, { status, code }); }
}
const demand = (ok, status, code, message) => { if (!ok) throw new HttpError(status, code, message); };
const sha = x => crypto.createHash('sha256').update(x).digest('hex');
const log = x => process.stdout.write(JSON.stringify(x) + '\n');
const jsonResponse = (res, status, body) => {
  if (res.destroyed) return;
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(body));
};
export class Gate {
  constructor(limit = 2) { this.limit = limit; this.active = false; this.waiting = []; }
  async enter(signal) {
    signal.throwIfAborted();
    if (!this.active) { this.active = true; return; }
    demand(this.waiting.length < this.limit, 429, 'queue_full', '当前等待队列已满，请稍后手动重试');
    await new Promise((resolve, reject) => {
      const waiter = { resolve, reject, signal };
      waiter.abort = () => { this.waiting = this.waiting.filter(x => x !== waiter); reject(signal.reason); };
      signal.addEventListener('abort', waiter.abort, { once: true }); this.waiting.push(waiter);
    });
  }
  leave() {
    const next = this.waiting.shift();
    if (next) { next.signal.removeEventListener('abort', next.abort); next.resolve(); }
    else this.active = false;
  }
}
export function parseInput(body, config, sse = false) {
  const text = body.input ?? body.text, voice = body.voice, speed = body.speed ?? 1.2;
  demand(typeof text === 'string' && text.trim().length && [...text].length <= (config.max_input_chars || 1000), 400, 'invalid_input', 'input/text需为非空文字，最多' + (config.max_input_chars || 1000) + '字');
  demand(typeof voice === 'string' && Object.hasOwn(config.voices, voice), 400, 'invalid_voice', 'voice只能为已配置的male或female');
  demand(typeof speed === 'number' && Number.isFinite(speed) && speed >= 0.8 && speed <= 1.5, 400, 'invalid_speed', 'speed须为0.8–1.5');
  const format = sse ? 'pcm' : body.response_format ?? 'mp3';
  demand(['mp3', 'pcm'].includes(format), 400, 'invalid_format', 'response_format只支持mp3或pcm');
  demand(body.stream === undefined || typeof body.stream === 'boolean', 400, 'invalid_stream', 'stream须为布尔值');
  return { text: text.trim(), voice, speed, format, stream: sse || body.stream !== false };
}
async function readJSON(req, limit) {
  demand((req.headers['content-type'] || '').split(';')[0] === 'application/json', 415, 'content_type', '请使用application/json');
  let length = 0; const chunks = [];
  for await (const chunk of req) { length += chunk.length; demand(length <= limit, 413, 'body_too_large', '请求正文过大'); chunks.push(chunk); }
  try { const body = JSON.parse(Buffer.concat(chunks).toString('utf8')); demand(body && typeof body === 'object' && !Array.isArray(body), 400, 'json_object', '需要JSON对象'); return body; }
  catch (error) { if (error instanceof HttpError) throw error; throw new HttpError(400, 'invalid_json', 'JSON格式错误'); }
}
export async function* readSSE(body) {
  const decoder = new TextDecoder(); let buffer = '';
  for await (const chunk of body) {
    buffer += decoder.decode(chunk, { stream: true }); buffer = buffer.replaceAll('\r\n', '\n');
    demand(buffer.length < 8_000_000, 502, 'upstream_event_size', '上游事件过大');
    let index;
    while ((index = buffer.indexOf('\n\n')) >= 0) {
      const event = buffer.slice(0, index); buffer = buffer.slice(index + 2);
      const data = event.split('\n').filter(x => x.startsWith('data:')).map(x => x.slice(5).trim()).join('\n');
      if (!data) continue;
      let item; try { item = JSON.parse(data); } catch { throw new HttpError(502, 'upstream_event', '上游事件格式错误'); }
      yield item;
    }
  }
  demand(!buffer.trim() || buffer.trim().startsWith(':'), 502, 'upstream_truncated', '上游事件被截断');
}
async function write(stream, data, signal) {
  signal.throwIfAborted();
  if (!stream.write(data)) await once(stream, 'drain', { signal });
}
export async function createService(config) {
  demand(config.listen_host === '127.0.0.1', 500, 'loopback_required', '服务仅绑定loopback，由已授权入口转发');
  const keyStat = await fs.lstat(config.key_file);
  demand(keyStat.isFile() && (keyStat.mode & 0o077) === 0, 500, 'key_permissions', '密钥文件必须为仅本人可读的普通文件');
  const key = (await fs.readFile(config.key_file, 'utf8')).trim();
  demand(key.length >= 32, 500, 'key_length', '密钥长度不足');
  const url = new URL(config.upstream);
  demand(url.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) && !url.username && !url.password && !url.search, 500, 'upstream_address', '上游须为无凭据的本机HTTP服务');
  const base = url.href.replace(/\/$/, ''), gate = new Gate(config.max_queue ?? 2), controllers = new Set();
  const fetchJSON = async (route, signal) => {
    const r = await fetch(base + '/api/v1' + route, { signal: AbortSignal.any([signal, AbortSignal.timeout(15000)]) });
    demand(r.ok, 503, 'upstream_unavailable', '语音引擎暂不可用'); return r.json();
  };
  async function verifyVoice(selected, signal) {
    const voices = await fetchJSON('/voices', signal), v = voices.find(v => v.id === selected.engine_id);
    demand(v?.has_reference && v.ref_text === selected.reference_text, 503, 'voice_reference', '固定音色参考已变更，需要重新核验');
    const actual = await fs.realpath(v.ref_path), dataRoot = await fs.realpath(config.upstream_data_dir);
    demand(actual.startsWith(dataRoot + path.sep), 503, 'voice_reference_path', '音色参考位置异常');
    demand(sha(await fs.readFile(actual)) === selected.reference_sha256, 503, 'voice_reference_hash', '固定音色参考校验失败');
  }
  async function synthesize(req, res, input, signal, sse, requestId) {
    const pipeline = new AbortController();
    const workSignal = AbortSignal.any([signal, pipeline.signal]);
    const selected = config.voices[input.voice]; await verifyVoice(selected, workSignal);
    const upstream = await fetch(base + '/api/v1/speech/stream', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: workSignal,
      body: JSON.stringify({ text: input.text, voice_id: selected.engine_id, language: 'zh', instruct: '', params: { guidance_scale: 1, temperature: 0.55, seed: crypto.randomInt(1, 2 ** 30), max_tokens: Math.max(300, Math.min(8192, input.text.length * 12)) } }),
    });
    demand(upstream.ok && upstream.headers.get('content-type')?.includes('text/event-stream'), 503, 'upstream_stream', '引擎未返回可用音频流');
    const args = ['-hide_banner', '-loglevel', 'error', '-probesize', '32', '-analyzeduration', '0', '-f', 's16le', '-ar', '24000', '-ac', '1', '-i', 'pipe:0', '-af', 'atempo=' + input.speed, '-ar', '24000', '-ac', '1'];
    if (input.format === 'mp3') args.push('-c:a', 'libmp3lame', '-b:a', '96k', '-write_xing', '0', '-flush_packets', '1', '-f', 'mp3');
    else args.push('-c:a', 'pcm_s16le', '-flush_packets', '1', '-f', 's16le');
    args.push('pipe:1');
    const child = spawn(config.ffmpeg || 'ffmpeg', args, { stdio: ['pipe', 'pipe', 'pipe'] });
    let upstreamDone = false, samples = 0, sentBytes = 0, chunkCount = 0, firstMs = null, odd = Buffer.alloc(0), stderr = '';
    const started = performance.now(), buffered = [];
    child.stderr.on('data', b => { if (stderr.length < 1000) stderr += b.toString(); });
    child.stdin.on('error', () => {});
    const closed = new Promise((resolve, reject) => {
      child.once('error', () => reject(new HttpError(503, 'encoder_start', '无法启动音频编码器')));
      child.once('close', code => code === 0 ? resolve() : reject(new HttpError(502, 'encoder_failed', '音频编码未完成')));
    });
    const abort = () => { pipeline.abort(new Error('audio pipeline stopped')); child.stdin.destroy(); child.kill('SIGTERM'); }; signal.addEventListener('abort', abort, { once: true });
    const headers = () => {
      if (res.headersSent) return;
      res.writeHead(200, { 'Content-Type': sse ? 'text/event-stream; charset=utf-8' : input.format === 'mp3' ? 'audio/mpeg' : 'audio/pcm', 'Cache-Control': 'no-store, no-transform', 'X-Accel-Buffering': 'no', 'X-Request-ID': requestId, 'X-Audio-Sample-Rate': '24000', 'X-Audio-Channels': '1' });
    };
    const pumpInput = async () => {
      try {
        for await (const item of readSSE(upstream.body)) {
          if (item.type === 'audio') {
            demand(item.sample_rate === 24000 && typeof item.pcm16_base64 === 'string', 502, 'upstream_audio', '上游音频参数异常');
            const pcm = Buffer.from(item.pcm16_base64, 'base64'); demand(pcm.length % 2 === 0, 502, 'upstream_alignment', 'PCM帧不完整');
            samples += pcm.length / 2; await write(child.stdin, pcm, workSignal);
          } else if (item.type === 'done') upstreamDone = true;
          else if (item.type === 'error') throw new HttpError(502, 'synthesis_failed', '语音引擎生成失败');
        }
        demand(upstreamDone && samples > 0, 502, 'incomplete_audio', '上游音频未完整生成'); child.stdin.end();
      } catch (error) { abort(); throw error; }
    };
    const pumpOutput = async () => {
      for await (let bytes of child.stdout) {
        workSignal.throwIfAborted();
        if (sse) {
          bytes = Buffer.concat([odd, bytes]); odd = bytes.subarray(bytes.length - bytes.length % 2); bytes = bytes.subarray(0, bytes.length - bytes.length % 2);
          if (!bytes.length) continue;
        }
        if (firstMs === null) firstMs = Math.round(performance.now() - started);
        sentBytes += bytes.length; chunkCount++;
        demand(sentBytes <= 100_000_000, 502, 'audio_limit', '音频超过单请求限制');
        if (!input.stream) buffered.push(bytes);
        else {
          headers();
          await write(res, sse ? 'data: ' + JSON.stringify({ type: 'audio.delta', audio: bytes.toString('base64'), sample_rate: 24000, channels: 1, format: 'pcm16', voice: input.voice }) + '\n\n' : bytes, workSignal);
        }
      }
    };
    try {
      await Promise.all([pumpInput(), pumpOutput(), closed]);
      demand(!odd.length && sentBytes > 0, 502, 'empty_audio', '音频结果无效'); signal.throwIfAborted(); headers();
      if (!input.stream) res.end(Buffer.concat(buffered));
      else if (sse) res.end('data: ' + JSON.stringify({ type: 'done', request_id: requestId, voice: input.voice, audio_bytes: sentBytes, speed: input.speed }) + '\n\n');
      else res.end();
      log({ event: 'speech_complete', request_id: requestId, voice: input.voice, format: input.format, input_characters: [...input.text].length, first_encoded_ms: firstMs, output_bytes: sentBytes, output_chunks: chunkCount });
    } catch (error) {
      abort(); await closed.catch(() => {}); throw error;
    } finally { signal.removeEventListener('abort', abort); }
  }
  const server = http.createServer(async (req, res) => {
    const id = crypto.randomUUID(), local = new AbortController(), deadline = AbortSignal.timeout(config.request_timeout_ms || 180000), signal = AbortSignal.any([local.signal, deadline]);
    controllers.add(local); let entered = false, sse = false;
    res.on('close', () => { if (!res.writableFinished) local.abort(new Error('client disconnected')); });
    req.on('aborted', () => local.abort(new Error('request aborted')));
    try {
      const origin = req.headers.origin;
      if (origin) {
        demand((config.allowed_origins || []).includes(origin), 403, 'origin_denied', '此网页来源未授权');
        res.setHeader('Access-Control-Allow-Origin', origin); res.setHeader('Vary', 'Origin');
        if (req.method === 'OPTIONS') { res.writeHead(204, { 'Access-Control-Allow-Methods': 'GET,POST,OPTIONS', 'Access-Control-Allow-Headers': 'Authorization,Content-Type' }); return res.end(); }
      }
      const token = req.headers.authorization?.startsWith('Bearer ') ? req.headers.authorization.slice(7) : '';
      const a = Buffer.from(token), b = Buffer.from(key);
      demand(a.length === b.length && crypto.timingSafeEqual(a, b), 401, 'unauthorized', '需要有效Bearer密钥');
      const route = new URL(req.url, 'http://localhost').pathname;
      if (req.method === 'GET' && route === '/v1/voices') return jsonResponse(res, 200, { object: 'list', data: Object.entries(config.voices).map(([id, v]) => ({ id, name: v.name, language: 'zh', version: v.version })) });
      if (req.method === 'GET' && route === '/health') { const s = await fetchJSON('/status', signal); return jsonResponse(res, s.engine?.state === 'ready' ? 200 : 503, { service: 'personal-tts', engine: s.engine?.state || 'unavailable' }); }
      demand(req.method === 'POST' && ['/v1/audio/speech', '/v1/speech/stream'].includes(route), 404, 'not_found', '接口不存在');
      sse = route.endsWith('/stream'); const input = parseInput(await readJSON(req, 32000), config, sse);
      await gate.enter(signal); entered = true; await synthesize(req, res, input, signal, sse, id);
    } catch (error) {
      if (!res.destroyed) {
        const status = error instanceof HttpError ? error.status : 503, code = error instanceof HttpError ? error.code : signal.aborted ? 'request_cancelled' : 'service_unavailable';
        const message = error instanceof HttpError ? error.message : signal.aborted ? '请求已取消或超时' : '语音服务暂不可用';
        if (!res.headersSent) jsonResponse(res, status, { error: { type: 'personal_tts_error', code, message }, request_id: id });
        else if (sse) res.end('data: ' + JSON.stringify({ type: 'error', error: { code, message }, request_id: id }) + '\n\n');
        else res.destroy();
      }
      log({ event: 'request_failed', request_id: id, code: error instanceof HttpError ? error.code : signal.aborted ? 'cancelled' : 'internal_error' });
    } finally { if (entered) gate.leave(); controllers.delete(local); }
  });
  server.headersTimeout = 10000; server.requestTimeout = 15000;
  return { server, close: async () => { for (const c of controllers) c.abort(new Error('service stopping')); server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); } };
}

async function main() {
  const index = process.argv.indexOf('--config');
  const file = index >= 0 ? process.argv[index + 1] : path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../local/service/config.json');
  const config = JSON.parse(await fs.readFile(file, 'utf8'));
  if (config.auto_start_app && process.platform === 'darwin') spawn('/usr/bin/open', ['-gja', config.auto_start_app], { stdio: 'ignore' }).unref();
  const app = await createService(config);
  app.server.listen(config.port, config.listen_host, async () => {
    if (config.ready_file) await fs.writeFile(config.ready_file, JSON.stringify({ pid: process.pid, port: config.port, deployment_id: config.deployment_id, started_at: new Date().toISOString() }), { mode: 0o600 });
    log({ event: 'listening', host: config.listen_host, port: config.port });
  });
  let closing = false;
  const stop = async () => { if (closing) return; closing = true; await app.close(); process.exitCode = 0; };
  process.once('SIGTERM', stop); process.once('SIGINT', stop);
}
if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) main().catch(error => { log({ event: 'startup_failed', message: error.message }); process.exitCode = 1; });
