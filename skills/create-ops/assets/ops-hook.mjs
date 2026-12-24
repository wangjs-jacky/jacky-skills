#!/usr/bin/env node
// ops-runtime: standalone dispatcher; no imports from the distributing Skill.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';

export const PROTOCOL_VERSION = 1;
export const RUNTIME_VERSION = '1.0.0';
const MAX_INPUT = 1024 * 1024;
const MAX_LOG = 2 * 1024 * 1024;
const EVENTS = new Set(['PreToolUse', 'PostToolUse', 'PostToolUseFailure', 'UserPromptSubmit', 'Stop', 'SessionEnd']);
const hash = value => createHash('sha256').update(value).digest('hex');
const warn = message => process.stderr.write(`ops-runtime: ${message}\n`);
const inside = (base, target) => target === base || target.startsWith(base + path.sep);
const object = value => value && typeof value === 'object' && !Array.isArray(value);

function readJson(file, limit = 64 * 1024) {
  if (fs.statSync(file).size > limit) throw new Error('oversized JSON');
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

function settingsAt(runtimeDir) {
  let settings;
  try { settings = readJson(path.join(runtimeDir, 'settings.json')); }
  catch (error) { if (error.code === 'ENOENT') return { version: 1, skillRoots: [], modes: {}, projectDiscovery: false }; throw error; }
  if (!object(settings) || settings.version !== 1 ||
      (settings.skillRoots !== undefined && (!Array.isArray(settings.skillRoots) || settings.skillRoots.length > 100 || settings.skillRoots.some(root => typeof root !== 'string' || !path.isAbsolute(root)))) ||
      (settings.projectDiscovery !== undefined && typeof settings.projectDiscovery !== 'boolean') ||
      (settings.modes !== undefined && (!object(settings.modes) || Object.values(settings.modes).some(mode => !['observe', 'remind', 'off'].includes(mode))))) throw new Error('invalid settings');
  return { skillRoots: [], modes: {}, projectDiscovery: false, ...settings };
}

function relativePath(value) {
  return typeof value === 'string' && value.length > 0 && value.length < 512 &&
    !path.isAbsolute(value) && !value.includes('\\') && !value.split('/').includes('..') && !value.includes('\0') && value !== '.';
}

// Resolve existing ancestors too, so a path through a symlink cannot receive credit
// for a read/write outside the declaration's knowledge root.
function canonical(value) {
  let current = path.resolve(value);
  const suffix = [];
  for (;;) {
    try { return path.join(fs.realpathSync(current), ...suffix); }
    catch (error) {
      if (!['ENOENT', 'ENOTDIR'].includes(error.code) || current === path.dirname(current)) throw error;
      suffix.unshift(path.basename(current)); current = path.dirname(current);
    }
  }
}

export function discover(settings, cwd) {
  const userHome = os.homedir();
  const roots = [path.join(userHome, '.agents/skills'), path.join(process.env.CLAUDE_CONFIG_DIR || path.join(userHome, '.claude'), 'skills'),
    path.join(process.env.CODEX_HOME || path.join(userHome, '.codex'), 'skills'), ...settings.skillRoots];
  if (settings.projectDiscovery && typeof cwd === 'string' && path.isAbsolute(cwd)) {
    let current = cwd;
    for (;;) {
      for (const folder of ['.agents', '.claude', '.codex']) roots.push(path.join(current, folder, 'skills'));
      if (fs.existsSync(path.join(current, '.git')) || current === path.dirname(current)) break;
      current = path.dirname(current);
    }
  }
  const visited = new Set();
  const declarations = new Map();
  const conflicts = new Set();
  for (const root of new Set(roots)) {
    let entries;
    try { entries = fs.readdirSync(root).sort(); } catch (error) { if (error.code !== 'ENOENT') warn('unreadable skill root'); continue; }
    for (const entry of entries.slice(0, 2000)) {
      let base;
      let declarationSeen = false;
      try {
        base = fs.realpathSync(path.join(root, entry));
        if (visited.has(base) || !fs.statSync(base).isDirectory()) continue;
        visited.add(base);
        const file = path.join(base, 'ops-hooks.json');
        if (!fs.existsSync(file)) continue;
        declarationSeen = true;
        const d = readJson(file, 8192);
        const list = (value, required = false) => (value === undefined && !required) || (Array.isArray(value) && value.length <= 32 && value.every(item => typeof item === 'string' && item.length > 0 && item.length <= 512));
        if (!object(d) || d.version !== 1 || !/^[a-z0-9]+(?:-[a-z0-9]+)*-ops$/.test(d.ops) || !['observe', 'remind'].includes(d.mode || 'observe') ||
            !list(d.watchTools) || !list(d.watchCommands) || !(d.watchTools?.length || d.watchCommands?.length) || !relativePath(d.requireRead) ||
            !list(d.experiencePaths, true) || !d.experiencePaths.every(relativePath) ||
            !['preHint', 'stopHint'].every(key => d[key] === undefined || (typeof d[key] === 'string' && d[key].length <= 1000)) ||
            !fs.existsSync(path.join(base, 'SKILL.md'))) throw new Error('invalid declaration');
        const requireRead = canonical(path.join(base, d.requireRead));
        const experiencePaths = d.experiencePaths.map(item => canonical(path.join(base, item)));
        if (![requireRead, ...experiencePaths].every(target => inside(base, target))) throw new Error('escaping declaration');
        if (declarations.has(d.ops)) { conflicts.add(d.ops); continue; }
        declarations.set(d.ops, { ...d, base, requireRead, experiencePaths, mode: settings.modes[d.ops] || d.mode || 'observe' });
      } catch { if (declarationSeen) warn('invalid or unreadable declaration skipped'); }
    }
  }
  for (const id of conflicts) { declarations.delete(id); warn('conflicting declaration identity skipped'); }
  return [...declarations.values()].filter(d => d.mode !== 'off');
}

function glob(pattern, value) {
  const regex = pattern.split('*').map(part => part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('.*');
  return new RegExp(`^${regex}$`, 'i').test(value);
}

function family(name) {
  if (/^(Bash|exec_command|shell|shell_command)$/i.test(name)) return 'shell';
  if (/^(Read|read_file)$/i.test(name) || /__read_file$/i.test(name)) return 'read';
  if (/^(Write|Edit|write_file|edit_file|apply_patch)$/i.test(name) || /__(write_file|edit_file)$/i.test(name)) return 'write';
  return 'other';
}

function startsCommand(command, expected) {
  const wanted = expected.split(/\s+/);
  return command.split('\n').some(line => {
    const tokens = (line.trim().match(/'[^']*'|"[^"]*"|[^\s]+/g) || []).map(token => token.replace(/^(['"])(.*)\1$/, '$2'));
    return tokens.length >= wanted.length && path.basename(tokens[0] || '') === wanted[0] && wanted.slice(1).every((token, i) => tokens[i + 1] === token);
  });
}

function success(payload, host) {
  if (payload.hook_event_name === 'PostToolUseFailure') return false;
  const response = payload.tool_response;
  if (response === undefined || response === null) return null;
  if (object(response)) {
    if (response.isError === true || response.interrupted === true || response.error) return false;
    for (const key of ['exit_code', 'exitCode', 'code']) if (typeof response[key] === 'number') return response[key] === 0;
    if (typeof response.success === 'boolean') return response.success;
    if (response.isError === false) return true;
    // MCP CallToolResult: isError is optional and omitted on normal success.
    if (Array.isArray(response.content) && response.content.every(block => object(block) && typeof block.type === 'string')) return true;
    if (object(response.structuredContent)) return success({ ...payload, tool_response: response.structuredContent }, host);
  }
  const text = typeof response === 'string' ? response : (typeof response.output === 'string' ? response.output : '');
  // Native Codex unified exec can send raw stdout at PostToolUse. Status-like
  // strings inside it are data, never evidence of the command's exit status.
  if (payload.tool_name === 'apply_patch' && (/^Success\. Updated the following files:\r?\n/.test(text) || text.trim() === 'Success. Updated files.')) return true;
  // Claude emits failed tools as a different event. Codex emits both outcomes at
  // PostToolUse, so an unrecognized Codex response must remain unknown.
  return host === 'claude-code' ? true : null;
}

function expandPath(value, cwd) {
  if (typeof value !== 'string' || value.includes('\0')) return null;
  const expanded = value.replace(/^~(?=\/|$)/, os.homedir()).replace(/^\$\{?HOME\}?(?=\/)/, os.homedir());
  if (/[$`*?]/.test(expanded)) return null;
  try { return canonical(path.resolve(cwd, expanded)); } catch { return null; }
}

function fileSignals(payload) {
  const input = object(payload.tool_input) ? payload.tool_input : {};
  const type = family(payload.tool_name || '');
  const paths = [];
  const add = (value, action, evidence) => { const resolved = expandPath(value, payload.cwd); if (resolved) paths.push({ path: resolved, action, evidence }); };
  if (type === 'read' || type === 'write') {
    const action = type === 'read' ? 'read' : 'write';
    for (const key of ['file_path', 'path', 'Path', 'filePath', 'filepath']) if (typeof input[key] === 'string') add(input[key], action, 'structured');
    if (Array.isArray(input.locations)) for (const location of input.locations) add(location?.path, action, 'structured');
    if (payload.tool_name === 'apply_patch') {
      const patch = typeof payload.tool_input === 'string' ? payload.tool_input : (input.command || input.patch || input.input || '');
      if (typeof patch === 'string') for (const match of patch.matchAll(/^\*\*\* (?:Update File|Add File|Delete File|Move to): (.+)$/gm)) add(match[1], 'write', 'structured');
    }
  }
  if (type === 'shell') {
    const command = input.command || input.cmd;
    if (typeof command === 'string') {
      // Deliberately narrow: no execution, shell expansion, nested JS parsing,
      // pipes, redirects or inference that a path mentioned in text was read.
      for (const line of command.split('\n')) {
        const match = line.match(/^\s*(?:cat|head|tail|sed)\s+(.+)$/);
        if (!match || /[;|<>`]/.test(match[1]) || /\$\(/.test(match[1])) continue;
        for (const token of match[1].match(/'[^']*'|"[^"]*"|[^\s]+/g) || []) {
          const value = token.replace(/^(['"])(.*)\1$/, '$2');
          if (value.startsWith('-') || (!value.includes('/') && !value.endsWith('.md'))) continue;
          add(value, 'read', 'shell_candidate');
        }
      }
    }
  }
  return paths;
}

function privateDir(dir) {
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  const info = fs.lstatSync(dir);
  if (!info.isDirectory() || info.isSymbolicLink()) throw new Error('unsafe runtime directory');
}

function readLog(file) {
  let fd;
  try {
    fd = fs.openSync(file, fs.constants.O_RDONLY | fs.constants.O_NOFOLLOW);
    const size = fs.fstatSync(fd).size;
    const start = Math.max(0, size - MAX_LOG);
    const buffer = Buffer.alloc(Math.min(size, MAX_LOG));
    fs.readSync(fd, buffer, 0, buffer.length, start);
    let lines = buffer.toString('utf8').split('\n');
    if (start) lines = lines.slice(1);
    const rows = [];
    let invalid = 0;
    for (const line of lines) if (line) { try { rows.push(JSON.parse(line)); } catch { invalid++; } }
    return { rows, truncated: start > 0, invalid };
  } catch (error) { if (error.code === 'ENOENT') return { rows: [], truncated: false, invalid: 0 }; throw error; }
  finally { if (fd !== undefined) fs.closeSync(fd); }
}

function append(file, row) {
  const fd = fs.openSync(file, fs.constants.O_APPEND | fs.constants.O_CREAT | fs.constants.O_WRONLY | fs.constants.O_NOFOLLOW, 0o600);
  try { fs.writeSync(fd, JSON.stringify({ version: 1, time: new Date().toISOString(), ...row }) + '\n'); }
  finally { fs.closeSync(fd); }
}

export function handleEvent(payload, { host, event, runtimeDir }) {
  if (!object(payload) || !['codex', 'claude-code'].includes(host) || !EVENTS.has(event) ||
      (payload.hook_event_name && payload.hook_event_name !== event) || typeof payload.session_id !== 'string' || !payload.session_id ||
      typeof payload.cwd !== 'string' || !path.isAbsolute(payload.cwd)) throw new Error('invalid input');
  payload = { ...payload, hook_event_name: event };
  const settings = settingsAt(runtimeDir);
  const declarations = discover(settings, payload.cwd);
  if (!declarations.length) return undefined;
  privateDir(runtimeDir);
  privateDir(path.join(runtimeDir, 'events'));
  const file = path.join(runtimeDir, 'events', hash(`${host}\0${payload.session_id}`) + '.jsonl');
  const actor = hash(String(payload.agent_id || payload.thread_id || 'unspecified'));
  const cycle = hash(String(payload.turn_id || payload.prompt_id || 'legacy'));
  const history = readLog(file);
  let previous = history.rows.filter(row => row.actor === actor && row.cycle === cycle);
  const boundary = previous.findLastIndex(row => ['turn_start', 'stop', 'session_end'].includes(row.signal));
  if (boundary >= 0) previous = previous.slice(boundary + 1);
  const base = { actor, cycle };
  const call = hash(String(payload.tool_use_id || randomUUID()));
  const appendOnce = row => {
    if (!previous.some(old => old.call === call && old.signal === row.signal && old.ops === row.ops)) append(file, { ...base, call, ...row });
  };
  if (event === 'UserPromptSubmit') { append(file, { ...base, signal: 'turn_start' }); return undefined; }
  if (event === 'SessionEnd') { append(file, { ...base, signal: 'session_end' }); return undefined; }
  if (event === 'Stop') {
    const hints = [];
    for (const d of declarations) if (previous.some(row => row.ops === d.ops && row.signal === 'tool_pre')) {
      const wrote = previous.some(row => row.ops === d.ops && row.signal === 'experience_write');
      append(file, { ...base, ops: d.ops, signal: 'task_stop', wrote, completeHistory: !history.truncated });
      if (!wrote && d.mode === 'remind' && d.stopHint) hints.push(d.stopHint);
    }
    append(file, { ...base, signal: 'stop' });
    // systemMessage is passive UI feedback. No decision:block, continue or
    // Stop.additionalContext: those can initiate another model turn.
    return hints.length ? { systemMessage: hints.join('\n') } : undefined;
  }
  const name = typeof payload.tool_name === 'string' ? payload.tool_name : '';
  const input = object(payload.tool_input) ? payload.tool_input : {};
  const command = input.command || input.cmd || '';
  const hints = [];
  if (event === 'PreToolUse') {
    for (const d of declarations) {
      const watched = (d.watchTools || []).some(pattern => glob(pattern, name)) ||
        (family(name) === 'shell' && typeof command === 'string' && (d.watchCommands || []).some(text => startsCommand(command, text)));
      if (!watched) continue;
      const priorRead = previous.some(row => row.ops === d.ops && row.signal === 'ops_read') ? 'observed' :
        previous.some(row => row.ops === d.ops && row.signal === 'ops_read_candidate') ? 'candidate' : 'none';
      appendOnce({ ops: d.ops, signal: 'tool_pre', priorRead, completeHistory: !history.truncated });
      if (d.mode === 'remind' && priorRead !== 'observed' && d.preHint) hints.push(d.preHint);
    }
    return hints.length ? { hookSpecificOutput: { hookEventName: 'PreToolUse', additionalContext: hints.join('\n') } } : undefined;
  }
  if (success(payload, host) !== true) return undefined;
  for (const signal of fileSignals(payload)) for (const d of declarations) {
    let type;
    if (signal.action === 'read' && signal.path === d.requireRead) type = signal.evidence === 'structured' ? 'ops_read' : 'ops_read_candidate';
    else if (d.experiencePaths.some(base => inside(base, signal.path))) type = `experience_${signal.action}${signal.evidence === 'structured' ? '' : '_candidate'}`;
    if (type) appendOnce({ ops: d.ops, signal: type });
  }
  return undefined;
}

export function report(runtimeDir) {
  const result = { version: 1, sessions: 0, ops: {}, truncatedFiles: 0, invalidRecords: 0,
    limitations: ['Observed file access does not prove comprehension or adoption.', 'Shell reads are candidates; unsupported and unknown outcomes are not credited.',
      'Write signals do not prove knowledge quality or required retention.', 'Counters cover recorded hooks only; missing/trusted-but-unloaded hooks cannot be inferred.',
      'Identity isolation uses host session, turn/prompt and agent identifiers when supplied; absent identifiers limit attribution.'] };
  let names;
  try { names = fs.readdirSync(path.join(runtimeDir, 'events')); } catch (error) { if (error.code === 'ENOENT') return result; throw error; }
  for (const name of names.filter(name => /^[a-f0-9]{64}\.jsonl$/.test(name)).sort()) {
    const log = readLog(path.join(runtimeDir, 'events', name));
    result.sessions++; result.truncatedFiles += Number(log.truncated); result.invalidRecords += log.invalid;
    const seen = new Set();
    for (const row of log.rows) {
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*-ops$/.test(row.ops || '')) continue;
      const key = [row.actor, row.cycle, row.call, row.ops, row.signal].join(':');
      if (row.call && seen.has(key)) continue;
      seen.add(key);
      const item = result.ops[row.ops] ||= { toolAttempts: 0, precededByRead: 0, precededByCandidate: 0, experienceReadSignals: 0,
        experienceReadCandidates: 0, experienceWriteSignals: 0, stops: 0, stopsWithWriteSignal: 0 };
      if (row.signal === 'tool_pre') { item.toolAttempts++; item.precededByRead += Number(row.priorRead === 'observed'); item.precededByCandidate += Number(row.priorRead === 'candidate'); }
      if (row.signal === 'experience_read') item.experienceReadSignals++;
      if (row.signal === 'experience_read_candidate') item.experienceReadCandidates++;
      if (row.signal === 'experience_write') item.experienceWriteSignals++;
      if (row.signal === 'task_stop') { item.stops++; item.stopsWithWriteSignal += Number(row.wrote === true); }
    }
  }
  return result;
}

async function main() {
  const args = process.argv.slice(2);
  const opts = {};
  let action = 'hook';
  if (['report', 'discover'].includes(args[0])) action = args.shift();
  for (let n = 0; n < args.length; n += 2) {
    if (!['--host', '--event', '--runtime-dir'].includes(args[n]) || !args[n + 1]) throw new Error('invalid arguments');
    opts[args[n].slice(2)] = args[n + 1];
  }
  const runtimeDir = path.resolve(opts['runtime-dir'] || path.join(os.homedir(), '.ops-runtime'));
  if (action === 'report') { process.stdout.write(JSON.stringify(report(runtimeDir), null, 2) + '\n'); return; }
  if (action === 'discover') {
    const list = discover(settingsAt(runtimeDir), process.cwd()).map(d => ({ ops: d.ops, mode: d.mode, root: d.base }));
    process.stdout.write(JSON.stringify({ version: 1, declarations: list }, null, 2) + '\n'); return;
  }
  let size = 0;
  const chunks = [];
  for await (const chunk of process.stdin) { size += chunk.length; if (size > MAX_INPUT) throw new Error('invalid input'); chunks.push(chunk); }
  let payload;
  try { payload = JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch { throw new Error('invalid input'); }
  const output = handleEvent(payload, { host: opts.host, event: opts.event, runtimeDir });
  if (output) process.stdout.write(JSON.stringify(output) + '\n');
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) {
  main().catch(error => {
    // Never log input, response, paths, JSON excerpts or raw exception stacks.
    warn(['invalid input', 'invalid arguments'].includes(error.message) ? error.message : 'observation unavailable; continuing without enforcement');
    if (['report', 'discover'].includes(process.argv[2])) process.exitCode = 1;
  });
}
