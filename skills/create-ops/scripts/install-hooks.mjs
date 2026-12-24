#!/usr/bin/env node
// Install one shared OPS dispatcher. No dependency installation, downloads, or hook-trust edits.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const SOURCE_RUNTIME = fileURLToPath(new URL('../assets/ops-hook.mjs', import.meta.url));
const EVENTS = ['PreToolUse', 'PostToolUse', 'UserPromptSubmit', 'Stop', 'SessionEnd'];
const MARKER = '# ops-runtime:v1';
const INTERNAL = Symbol('plan-files');

function hash(value) { return value === null ? null : createHash('sha256').update(value).digest('hex'); }
function object(value) { return value !== null && typeof value === 'object' && !Array.isArray(value); }
function validateSettings(settings) {
  if (!object(settings) || settings.version !== 1 ||
      (settings.skillRoots !== undefined && (!Array.isArray(settings.skillRoots) || settings.skillRoots.length > 100 || settings.skillRoots.some(root => typeof root !== 'string' || !path.isAbsolute(root)))) ||
      (settings.projectDiscovery !== undefined && typeof settings.projectDiscovery !== 'boolean') ||
      (settings.modes !== undefined && (!object(settings.modes) || Object.values(settings.modes).some(mode => !['observe', 'remind', 'off'].includes(mode))))) throw new Error('Incompatible runtime settings schema/protocol');
}
function verifyRuntimeDirectory(runtimeDir) {
  try {
    const stat = fs.lstatSync(runtimeDir);
    if (stat.isSymbolicLink() || !stat.isDirectory()) throw new Error(`Refusing symbolic-link or non-directory runtime directory: ${runtimeDir}`);
  } catch (error) { if (error.code !== 'ENOENT') throw error; }
}
function shellQuote(value) { return `'${String(value).replaceAll("'", "'\\''")}'`; }
function homeDirectory(env) { return path.resolve(env.HOME || env.USERPROFILE || os.homedir()); }
function absolute(value, home) {
  if (typeof value !== 'string' || !value || value.includes('\0') || /[\r\n]/.test(value)) throw new Error('Paths must be nonempty strings without control characters');
  return path.resolve(value === '~' ? home : value.startsWith('~/') ? path.join(home, value.slice(2)) : value);
}

function snapshot(file) {
  try {
    const stat = fs.lstatSync(file);
    if (stat.isSymbolicLink() || !stat.isFile()) throw new Error(`Refusing non-regular or symbolic-link target: ${file}`);
    return { path: file, exists: true, bytes: fs.readFileSync(file), identity: `${stat.dev}:${stat.ino}` };
  } catch (error) {
    if (error.code === 'ENOENT') return { path: file, exists: false, bytes: null, identity: null };
    throw error;
  }
}

function parseObject(snap, fallback = {}) {
  if (!snap.exists) return fallback;
  let value;
  try { value = JSON.parse(snap.bytes.toString('utf8')); }
  catch { throw new Error(`Invalid JSON in ${snap.path}; no files changed`); }
  if (!object(value)) throw new Error(`Expected a JSON object in ${snap.path}`);
  return value;
}

function runtimeMetadata(bytes, location) {
  const text = bytes.toString('utf8');
  const protocol = text.match(/export\s+const\s+PROTOCOL_VERSION\s*=\s*(\d+)\s*;/)?.[1];
  const version = text.match(/export\s+const\s+RUNTIME_VERSION\s*=\s*['"](\d+\.\d+\.\d+)['"]\s*;/)?.[1];
  if (!protocol || !version) throw new Error(`Foreign runtime or missing runtime metadata: ${location}`);
  return { protocol: Number(protocol), version };
}

function versionCompare(left, right) {
  const a = left.split('.').map(Number), b = right.split('.').map(Number);
  for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] < b[i] ? -1 : 1;
  return 0;
}

function owned(hook) { return object(hook) && typeof hook.command === 'string' && hook.command.endsWith(` ${MARKER}`); }

function removeOwned(config) {
  if (config.hooks === undefined) return;
  if (!object(config.hooks)) throw new Error('Expected hooks to be an object');
  for (const [event, groups] of Object.entries(config.hooks)) {
    if (!Array.isArray(groups)) throw new Error(`Expected hooks.${event} to be an array`);
    const remaining = [];
    for (const group of groups) {
      if (!object(group) || !Array.isArray(group.hooks)) throw new Error(`Malformed hook group for ${event}`);
      const kept = group.hooks.filter(hook => !owned(hook));
      if (kept.length === group.hooks.length) remaining.push(group);
      else if (kept.length) remaining.push({ ...group, hooks: kept });
    }
    if (remaining.length) config.hooks[event] = remaining;
    else delete config.hooks[event];
  }
}

function operation(snap, bytes) {
  const after = Buffer.from(bytes);
  return { before: snap, after, changed: !snap.exists || !snap.bytes.equals(after) };
}

function jsonBytes(value, snap, originalValue) {
  return snap.exists && JSON.stringify(value) === JSON.stringify(originalValue)
    ? snap.bytes : Buffer.from(`${JSON.stringify(value, null, 2)}\n`);
}

export function buildPlan(options = {}) {
  const env = options.env || process.env;
  const home = homeDirectory(env);
  const host = options.host;
  if (!['claude-code', 'codex'].includes(host)) throw new Error('--host must be claude-code or codex');
  const runtimeDir = absolute(options.runtimeDir || path.join(home, '.ops-runtime'), home);
  if (!options.uninstall) verifyRuntimeDirectory(runtimeDir);
  const configDir = host === 'codex'
    ? absolute(env.CODEX_HOME || path.join(home, '.codex'), home)
    : absolute(env.CLAUDE_CONFIG_DIR || path.join(home, '.claude'), home);
  const configPath = path.join(configDir, host === 'codex' ? 'hooks.json' : 'settings.json');
  if (!options.uninstall && [path.join(runtimeDir, 'ops-hook.mjs'), path.join(runtimeDir, 'settings.json')].includes(configPath)) throw new Error('Runtime and host configuration collision: both would write the same path');
  const configSnap = snapshot(configPath);
  const originalConfig = parseObject(configSnap);
  const config = structuredClone(originalConfig);
  const uninstall = Boolean(options.uninstall);
  const originalHooks = structuredClone(config.hooks);
  removeOwned(config);
  const files = [];
  const hookEntries = {};
  let runtimeVersion = null;
  if (!uninstall) {
    const sourcePath = absolute(options.sourcePath || SOURCE_RUNTIME, home);
    const source = snapshot(sourcePath);
    if (!source.exists) throw new Error(`Runtime source is missing: ${sourcePath}`);
    const metadata = runtimeMetadata(source.bytes, sourcePath);
    if (metadata.protocol !== 1) throw new Error(`Unsupported source protocol ${metadata.protocol}`);
    runtimeVersion = metadata.version;
    const runtimePath = path.join(runtimeDir, 'ops-hook.mjs');
    const runtimeSnap = snapshot(runtimePath);
    if (runtimeSnap.exists) {
      const installed = runtimeMetadata(runtimeSnap.bytes, runtimePath);
      if (installed.protocol !== metadata.protocol) throw new Error('Runtime protocol mismatch; explicit migration is required');
      if (versionCompare(installed.version, metadata.version) > 0) throw new Error('Installed runtime is newer; refusing to downgrade');
      if (!runtimeSnap.bytes.equals(source.bytes) && !options.updateRuntime) throw new Error('Runtime differs; review it and use --update-runtime to replace it');
    }
    files.push(operation(runtimeSnap, source.bytes));
    const settingsSnap = snapshot(path.join(runtimeDir, 'settings.json'));
    const oldSettings = parseObject(settingsSnap, { version: 1, skillRoots: [], projectDiscovery: false, modes: {} });
    validateSettings(oldSettings);
    const settings = { skillRoots: [], projectDiscovery: false, modes: {}, ...structuredClone(oldSettings) };
    settings.skillRoots = [...new Set([...settings.skillRoots, ...(options.skillRoots || []).map(x => absolute(x, home))])];
    validateSettings(settings);
    files.push(operation(settingsSnap, jsonBytes(settings, settingsSnap, oldSettings)));
    const nodePath = absolute(options.nodePath || process.execPath, home);
    if (!fs.statSync(nodePath).isFile()) throw new Error('Node executable must be a regular file');
    if (!config.hooks) config.hooks = {};
    for (const event of EVENTS) {
      const command = [nodePath, runtimePath, '--host', host, '--event', event, '--runtime-dir', runtimeDir].map(shellQuote).join(' ') + ` ${MARKER}`;
      hookEntries[event] = { matcher: '', hooks: [{ type: 'command', command, timeout: event === 'SessionEnd' ? 3 : 5 }] };
      config.hooks[event] = [...(config.hooks[event] || []), hookEntries[event]];
    }
  } else if (JSON.stringify(originalHooks) === JSON.stringify(config.hooks)) {
    // Do not rewrite unrelated formatting when there were no owned entries.
    config.hooks = originalHooks;
    if (originalHooks === undefined) delete config.hooks;
  }
  const configOperation = operation(configSnap, jsonBytes(config, configSnap, originalConfig));
  // Uninstalling from an unconfigured machine is a true no-op.
  if (!uninstall || configSnap.exists) files.push(configOperation);
  const plan = {
    mode: options.apply ? (uninstall ? 'uninstall' : 'install') : 'dry-run', host, runtimeDir, configPath,
    protocolVersion: 1, runtimeVersion, hookEntries,
    configSaved: false, hostLoaded: false,
    operations: files.map(f => ({ path: f.before.path, action: f.changed ? (f.before.exists ? 'update' : 'create') : 'unchanged', beforeHash: hash(f.before.bytes), afterHash: hash(f.after), backupRequired: f.changed && f.before.exists })),
    notice: host === 'codex'
      ? 'Configuration is not activation. Review and trust the exact hooks in Codex /hooks; this installer never edits trust records.'
      : 'Configuration is not activation. Review Claude Code /hooks and its reload behavior before claiming the hooks are loaded.'
  };
  Object.defineProperty(plan, INTERNAL, { value: { files, uninstall }, enumerable: false });
  return plan;
}

export function summarizePlan(plan) { return { ...plan }; }

function verifyUnchanged(before) {
  const now = snapshot(before.path);
  if (now.exists !== before.exists || now.identity !== before.identity || hash(now.bytes) !== hash(before.bytes)) throw new Error(`Target changed concurrently after review: ${before.path}`);
}

function atomicWrite(file, bytes) {
  fs.mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 });
  const temporary = path.join(path.dirname(file), `.${path.basename(file)}.${randomUUID()}.tmp`);
  try {
    const fd = fs.openSync(temporary, 'wx', 0o600);
    try { fs.writeFileSync(fd, bytes); fs.fsyncSync(fd); } finally { fs.closeSync(fd); }
    fs.renameSync(temporary, file);
  } finally { fs.rmSync(temporary, { force: true }); }
}

export function applyPlan(plan) {
  if (process.platform === 'win32') throw new Error('Applying POSIX hook commands is unsupported on Windows; no files changed');
  if (!plan?.[INTERNAL]) throw new Error('Apply requires the original in-memory reviewed plan');
  if (!plan[INTERNAL].uninstall) verifyRuntimeDirectory(plan.runtimeDir);
  const files = plan[INTERNAL].files;
  // Verify every snapshot before any mkdir, backup, or write.
  for (const file of files) verifyUnchanged(file.before);
  const changed = files.filter(file => file.changed);
  const backups = [];
  for (const file of changed) {
    if (!file.before.exists) continue;
    const backupPath = path.join(plan.runtimeDir, 'backups', `${plan.host}-${path.basename(file.before.path)}-${Date.now()}-${randomUUID()}.bak`);
    atomicWrite(backupPath, file.before.bytes);
    backups.push(backupPath);
  }
  const written = [];
  try {
    for (const file of changed) {
      verifyUnchanged(file.before);
      atomicWrite(file.before.path, file.after);
      written.push(file);
    }
  } catch (error) {
    // Restore only bytes still equal to ours, never overwrite a subsequent edit.
    for (const file of written.reverse()) {
      const current = snapshot(file.before.path);
      if (hash(current.bytes) !== hash(file.after)) continue;
      if (file.before.exists) atomicWrite(file.before.path, file.before.bytes);
      else fs.unlinkSync(file.before.path);
    }
    throw error;
  }
  return { ...summarizePlan(plan), mode: plan[INTERNAL].uninstall ? 'uninstalled' : 'installed', configSaved: fs.existsSync(plan.configPath), hostLoaded: false, changedFiles: changed.map(file => file.before.path), backups };
}

function parseArgs(argv) {
  const result = { skillRoots: [] };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (['--apply', '--uninstall', '--update-runtime'].includes(arg)) result[{ '--apply': 'apply', '--uninstall': 'uninstall', '--update-runtime': 'updateRuntime' }[arg]] = true;
    else if (['--host', '--runtime-dir', '--skill-root'].includes(arg)) {
      const value = argv[++i];
      if (!value || value.startsWith('--')) throw new Error(`Missing value for ${arg}`);
      if (arg === '--skill-root') result.skillRoots.push(value);
      else result[arg === '--host' ? 'host' : 'runtimeDir'] = value;
    } else if (arg === '--help' || arg === '-h') result.help = true;
    else throw new Error(`Unknown option: ${arg}`);
  }
  return result;
}

function main() {
  try {
    const options = parseArgs(process.argv.slice(2));
    if (options.help) {
      process.stdout.write('Usage: node install-hooks.mjs --host claude-code|codex [--runtime-dir PATH] [--skill-root PATH ...] [--uninstall] [--update-runtime] [--apply]\nDefault: dry-run only. --apply requires prior approval of the displayed paths and hook entries. No hook-trust records or global instructions are changed.\n');
      return;
    }
    const plan = buildPlan(options);
    process.stdout.write(`${JSON.stringify(options.apply ? applyPlan(plan) : summarizePlan(plan), null, 2)}\n`);
  } catch (error) {
    process.stderr.write(`OPS Hook installer: ${error.message}\n`);
    process.exitCode = 1;
  }
}

function isMain() {
  if (!process.argv[1]) return false;
  try { return fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url)); }
  catch { return false; }
}

if (isMain()) main();
