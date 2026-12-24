import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const INSTALLER = fileURLToPath(new URL('../scripts/install-hooks.mjs', import.meta.url));
const SOURCE = `export const PROTOCOL_VERSION = 1;\nexport const RUNTIME_VERSION = '1.0.0';\nprocess.stdout.write(JSON.stringify(process.argv.slice(2)));\n`;
const EVENTS = ['PreToolUse', 'PostToolUse', 'UserPromptSubmit', 'Stop', 'SessionEnd'];

function fixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ops-installer-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const home = path.join(root, "home apostrophe' ` $(touch SHOULD_NOT_EXIST)");
  fs.mkdirSync(home);
  const sourcePath = path.join(root, 'source.mjs');
  fs.writeFileSync(sourcePath, SOURCE);
  return { root, home, sourcePath, env: { HOME: home }, runtimeDir: path.join(home, '.ops-runtime') };
}

async function api() { return import('../scripts/install-hooks.mjs'); }
function json(file, value) { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`); }
function contents(dir) { return fs.existsSync(dir) ? fs.readdirSync(dir).sort() : []; }

test('dry-run previews only owned hooks and leaves an empty machine unchanged', async t => {
  const f = fixture(t), { buildPlan, summarizePlan } = await api();
  const plan = buildPlan({ ...f, host: 'claude-code' });
  const view = summarizePlan(plan);
  assert.equal(view.mode, 'dry-run');
  assert.deepEqual(Object.keys(view.hookEntries), EVENTS);
  assert.equal(view.configSaved, false);
  assert.equal(view.hostLoaded, false);
  assert.equal(fs.existsSync(f.runtimeDir), false);
  assert.deepEqual(contents(f.home), []);
});

test('apply preserves unrelated configuration, shell-quotes special paths, and is idempotent', async t => {
  const f = fixture(t), { buildPlan, applyPlan } = await api();
  const config = path.join(f.home, '.claude/settings.json');
  const unrelated = { env: { API_KEY: 'do-not-print-this' }, hooks: { PreToolUse: [{ matcher: 'Read', hooks: [{ type: 'command', command: 'keep me', timeout: 7 }] }] } };
  json(config, unrelated);
  const plan = buildPlan({ ...f, host: 'claude-code' });
  assert.equal(JSON.stringify(plan).includes('do-not-print-this'), false);
  const result = applyPlan(plan);
  assert.equal(result.configSaved, true);
  assert.equal(result.hostLoaded, false);
  const installed = JSON.parse(fs.readFileSync(config));
  assert.deepEqual(installed.env, unrelated.env);
  assert.deepEqual(installed.hooks.PreToolUse[0], unrelated.hooks.PreToolUse[0]);
  for (const event of EVENTS) {
    const owned = installed.hooks[event].flatMap(g => g.hooks).filter(h => h.command.endsWith('# ops-runtime:v1'));
    assert.equal(owned.length, 1);
    const args = JSON.parse(execFileSync('/bin/sh', ['-c', owned[0].command], { cwd: f.root, encoding: 'utf8' }));
    assert.deepEqual(args, ['--host', 'claude-code', '--event', event, '--runtime-dir', f.runtimeDir]);
  }
  assert.equal(fs.existsSync(path.join(f.root, 'SHOULD_NOT_EXIST')), false);
  assert.equal(fs.statSync(config).mode & 0o777, 0o600);
  assert.equal(fs.statSync(path.join(f.runtimeDir, 'ops-hook.mjs')).mode & 0o777, 0o600);
  const backupNames = contents(path.join(f.runtimeDir, 'backups'));
  assert.equal(backupNames.length, 1);
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(f.runtimeDir, 'backups', backupNames[0]))), unrelated);
  applyPlan(buildPlan({ ...f, host: 'claude-code' }));
  assert.deepEqual(contents(path.join(f.runtimeDir, 'backups')), backupNames);
});

test('uninstall removes only owned hooks including mixed groups and retains runtime data', async t => {
  const f = fixture(t), { buildPlan, applyPlan } = await api();
  applyPlan(buildPlan({ ...f, host: 'codex' }));
  const config = path.join(f.home, '.codex/hooks.json');
  const data = JSON.parse(fs.readFileSync(config));
  data.hooks.Stop[0].hooks.push({ type: 'command', command: 'another hook' });
  data.extra = { keep: true };
  json(config, data);
  const result = applyPlan(buildPlan({ ...f, host: 'codex', uninstall: true }));
  assert.equal(result.configSaved, true);
  assert.deepEqual(JSON.parse(fs.readFileSync(config)), { hooks: { Stop: [{ matcher: '', hooks: [{ type: 'command', command: 'another hook' }] }] }, extra: { keep: true } });
  assert.equal(fs.existsSync(path.join(f.runtimeDir, 'ops-hook.mjs')), true);
  assert.equal(fs.existsSync(path.join(f.runtimeDir, 'settings.json')), true);
});

test('invalid JSON, foreign runtime, and incompatible protocol do not mutate anything', async t => {
  const f = fixture(t), { buildPlan } = await api();
  const config = path.join(f.home, '.codex/hooks.json');
  fs.mkdirSync(path.dirname(config), { recursive: true });
  fs.writeFileSync(config, '{ invalid json');
  assert.throws(() => buildPlan({ ...f, host: 'codex' }), /JSON/i);
  assert.equal(fs.existsSync(f.runtimeDir), false);
  fs.writeFileSync(config, '{}');
  fs.mkdirSync(f.runtimeDir);
  const runtime = path.join(f.runtimeDir, 'ops-hook.mjs');
  fs.writeFileSync(runtime, 'foreign script');
  assert.throws(() => buildPlan({ ...f, host: 'codex', updateRuntime: true }), /foreign|metadata/i);
  fs.writeFileSync(runtime, SOURCE.replace('PROTOCOL_VERSION = 1', 'PROTOCOL_VERSION = 2'));
  assert.throws(() => buildPlan({ ...f, host: 'codex', updateRuntime: true }), /protocol/i);
  assert.equal(fs.readFileSync(config, 'utf8'), '{}');
});

test('runtime updates require explicit opt-in and cannot downgrade a newer version', async t => {
  const f = fixture(t), { buildPlan, applyPlan } = await api();
  applyPlan(buildPlan({ ...f, host: 'codex' }));
  const runtime = path.join(f.runtimeDir, 'ops-hook.mjs');
  fs.appendFileSync(runtime, '\n// local edit\n');
  assert.throws(() => buildPlan({ ...f, host: 'codex' }), /update-runtime/);
  applyPlan(buildPlan({ ...f, host: 'codex', updateRuntime: true }));
  assert.equal(fs.readFileSync(runtime, 'utf8'), SOURCE);
  fs.writeFileSync(runtime, SOURCE.replace("'1.0.0'", "'2.0.0'"));
  assert.throws(() => buildPlan({ ...f, host: 'codex', updateRuntime: true }), /newer|downgrade/i);
});

test('alternate config roots and skill roots are persisted without enabling project discovery', async t => {
  const f = fixture(t), { buildPlan, applyPlan, summarizePlan } = await api();
  f.env.CODEX_HOME = path.join(f.home, 'isolated codex');
  f.env.CLAUDE_CONFIG_DIR = path.join(f.home, 'isolated claude');
  const root = path.join(f.home, 'skill roots');
  fs.mkdirSync(root);
  const codex = buildPlan({ ...f, host: 'codex', skillRoots: [root, root] });
  assert.equal(summarizePlan(codex).configPath, path.join(f.env.CODEX_HOME, 'hooks.json'));
  applyPlan(codex);
  const settings = JSON.parse(fs.readFileSync(path.join(f.runtimeDir, 'settings.json')));
  assert.deepEqual(settings, { version: 1, skillRoots: [root], projectDiscovery: false, modes: {} });
  assert.equal(summarizePlan(buildPlan({ ...f, host: 'claude-code' })).configPath, path.join(f.env.CLAUDE_CONFIG_DIR, 'settings.json'));
});

test('concurrent changes after review abort before writing runtime or configuration', async t => {
  const f = fixture(t), { buildPlan, applyPlan } = await api();
  const config = path.join(f.home, '.codex/hooks.json');
  json(config, { before: true });
  const plan = buildPlan({ ...f, host: 'codex' });
  json(config, { concurrentlyChanged: true });
  assert.throws(() => applyPlan(plan), /changed|concurrent/i);
  assert.deepEqual(JSON.parse(fs.readFileSync(config)), { concurrentlyChanged: true });
  assert.equal(fs.existsSync(f.runtimeDir), false);
});

test('CLI rejects unsupported hosts and unknown options without side effects', async t => {
  const f = fixture(t);
  for (const args of [['--host', 'unknown'], ['--host', 'codex', '--unknown-option']]) {
    assert.throws(() => execFileSync(process.execPath, [INSTALLER, ...args], { env: { ...process.env, HOME: f.home }, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }), /Command failed/);
  }
  assert.deepEqual(contents(f.home), []);
});

test('runtime/config path collisions and symlink destinations fail before any writes', async t => {
  const f = fixture(t), { buildPlan } = await api();
  const claudeDir = path.join(f.home, '.claude');
  assert.throws(() => buildPlan({ ...f, host: 'claude-code', runtimeDir: claudeDir }), /collision|same path/i);
  assert.equal(fs.existsSync(claudeDir), false);
  fs.mkdirSync(claudeDir);
  const target = path.join(f.root, 'outside.json');
  fs.writeFileSync(target, '{}');
  fs.symlinkSync(target, path.join(claudeDir, 'settings.json'));
  assert.throws(() => buildPlan({ ...f, host: 'claude-code' }), /symbolic-link/i);
  assert.equal(fs.readFileSync(target, 'utf8'), '{}');
  assert.equal(fs.existsSync(f.runtimeDir), false);
});

test('uninstalling an empty machine does not create files or claim configuration saved', async t => {
  const f = fixture(t), { buildPlan, applyPlan } = await api();
  const result = applyPlan(buildPlan({ ...f, host: 'codex', uninstall: true }));
  assert.equal(result.configSaved, false);
  assert.deepEqual(contents(f.home), []);
});

test('invalid settings are rejected at review and new roots cannot exceed runtime limits', async t => {
  const f = fixture(t), { buildPlan } = await api();
  const settingsFile = path.join(f.runtimeDir, 'settings.json');
  const valid = { version: 1, skillRoots: [], projectDiscovery: false, modes: {} };
  for (const invalid of [
    { ...valid, skillRoots: ['relative/root'] },
    { ...valid, skillRoots: Array.from({ length: 101 }, (_, i) => path.join(f.home, `root-${i}`)) },
    { ...valid, projectDiscovery: 'true' },
    { ...valid, modes: { 'ego-ops': 'guard' } },
    { ...valid, modes: { 'ego-ops': true } }
  ]) {
    json(settingsFile, invalid);
    const before = fs.readFileSync(settingsFile, 'utf8');
    assert.throws(() => buildPlan({ ...f, host: 'codex' }), /settings|schema/i);
    assert.equal(fs.readFileSync(settingsFile, 'utf8'), before);
    assert.equal(fs.existsSync(path.join(f.home, '.codex')), false);
    assert.equal(fs.existsSync(path.join(f.runtimeDir, 'ops-hook.mjs')), false);
  }
  json(settingsFile, { ...valid, skillRoots: Array.from({ length: 100 }, (_, i) => path.join(f.home, `root-${i}`)) });
  assert.throws(() => buildPlan({ ...f, host: 'codex', skillRoots: [path.join(f.home, 'overflow')] }), /settings|schema/i);
  json(settingsFile, { version: 1 });
  assert.doesNotThrow(() => buildPlan({ ...f, host: 'codex' }));
});

test('symlink runtime directories are rejected during review and again before apply', async t => {
  const f = fixture(t), { buildPlan, applyPlan } = await api();
  const real = path.join(f.root, 'runtime-target');
  fs.mkdirSync(real);
  fs.symlinkSync(real, f.runtimeDir, 'dir');
  assert.throws(() => buildPlan({ ...f, host: 'codex' }), /symbolic-link|symlink/i);
  assert.deepEqual(contents(real), []);
  fs.unlinkSync(f.runtimeDir);
  const plan = buildPlan({ ...f, host: 'codex' });
  fs.symlinkSync(real, f.runtimeDir, 'dir');
  assert.throws(() => applyPlan(plan), /symbolic-link|symlink/i);
  assert.deepEqual(contents(real), []);
  assert.equal(fs.existsSync(path.join(f.home, '.codex')), false);
});

test('CLI executes when invoked through a symlink entry point', t => {
  const f = fixture(t);
  const linkedInstaller = path.join(f.root, 'installed-skill-entry.mjs');
  fs.symlinkSync(INSTALLER, linkedInstaller);
  const stdout = execFileSync(process.execPath, [linkedInstaller, '--help'], { encoding: 'utf8' });
  assert.match(stdout, /Usage: node install-hooks\.mjs --host claude-code\|codex/);
  assert.deepEqual(contents(f.home), []);
});
