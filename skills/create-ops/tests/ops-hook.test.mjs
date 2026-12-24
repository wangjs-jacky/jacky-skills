import assert from 'node:assert/strict';
import { spawnSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('../assets/ops-hook.mjs', import.meta.url));
function fixture(t, mode = 'observe') {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'ops-hook-'));
  t.after(() => fs.rmSync(home, { recursive: true, force: true }));
  const skill = path.join(home, '.agents/skills/demo-ops');
  const runtime = path.join(home, '.ops-runtime');
  fs.mkdirSync(path.join(skill, 'references/sites'), { recursive: true });
  fs.writeFileSync(path.join(skill, 'SKILL.md'), '# demo');
  fs.writeFileSync(path.join(skill, 'references/sites/index.md'), '# index');
  fs.writeFileSync(path.join(skill, 'ops-hooks.json'), JSON.stringify({
    version: 1, ops: 'demo-ops', mode, watchTools: ['mcp__demo__*'],
    watchCommands: ['ego-browser nodejs'], requireRead: 'SKILL.md',
    experiencePaths: ['references/sites/'], preHint: 'Read the OPS first.', stopHint: 'Check knowledge retention.'
  }));
  const env = { ...process.env, HOME: home, CODEX_HOME: path.join(home, '.codex'), CLAUDE_CONFIG_DIR: path.join(home, '.claude') };
  const run = (args, payload) => spawnSync(process.execPath, [script, ...args, '--runtime-dir', runtime], {
    env, encoding: 'utf8', input: payload === undefined ? undefined : JSON.stringify(payload)
  });
  const event = (hook_event_name, more = {}, host = 'codex') => run(['--host', host, '--event', hook_event_name], {
    session_id: 'secret-session', cwd: home, turn_id: 'turn-a', hook_event_name, ...more
  });
  const report = () => { const result = run(['report']); assert.equal(result.status, 0, result.stderr); return JSON.parse(result.stdout); };
  return { home, skill, runtime, run, event, report, env };
}

test('observe records order, successful structured reads and writes without exposing payloads', t => {
  const f = fixture(t);
  assert.equal(f.event('PreToolUse', { tool_name: 'mcp__demo__open', tool_input: { token: 'PRIVATE_TOKEN' } }).stdout, '');
  f.event('PostToolUse', { tool_name: 'Read', tool_input: { file_path: path.join(f.skill, 'SKILL.md') }, tool_response: { success: true, content: 'PRIVATE_CONTENT' } });
  f.event('PostToolUse', { tool_name: 'Read', tool_input: { file_path: path.join(f.skill, 'references/sites/index.md') }, tool_response: { success: true } });
  f.event('PreToolUse', { tool_name: 'mcp__demo__click' });
  f.event('PostToolUse', { tool_name: 'Write', tool_input: { file_path: path.join(f.skill, 'references/sites/new.md'), content: 'PRIVATE_CONTENT' }, tool_response: { success: true } });
  assert.equal(f.event('Stop').stdout, '');
  const summary = f.report().ops['demo-ops'];
  assert.equal(summary.toolAttempts, 2);
  assert.equal(summary.precededByRead, 1);
  assert.equal(summary.experienceReadSignals, 1);
  assert.equal(summary.experienceWriteSignals, 1);
  const logs = fs.readdirSync(path.join(f.runtime, 'events')).map(name => fs.readFileSync(path.join(f.runtime, 'events', name), 'utf8')).join('');
  for (const secret of ['PRIVATE_TOKEN', 'PRIVATE_CONTENT', f.home, 'secret-session', 'mcp__demo__open']) assert.equal(logs.includes(secret), false);
});

test('remind uses model context before tools, stays passive at Stop and never denies', t => {
  const f = fixture(t, 'remind');
  const before = JSON.parse(f.event('PreToolUse', { tool_name: 'mcp__demo__open' }).stdout);
  assert.equal(before.hookSpecificOutput.hookEventName, 'PreToolUse');
  assert.match(before.hookSpecificOutput.additionalContext, /Read the OPS/);
  assert.equal(before.hookSpecificOutput.permissionDecision, undefined);
  f.event('PostToolUse', { tool_name: 'Read', tool_input: { file_path: path.join(f.skill, 'SKILL.md') }, tool_response: { success: true } });
  assert.equal(f.event('PreToolUse', { tool_name: 'mcp__demo__open' }).stdout, '');
  const stopped = JSON.parse(f.event('Stop').stdout);
  assert.equal(stopped.systemMessage, 'Check knowledge retention.');
  assert.equal(stopped.decision, undefined);
});

test('failed reads, mere path mentions, unknown exit status and shell candidates never count as confirmed reads', t => {
  const f = fixture(t);
  f.event('PostToolUse', { tool_name: 'Read', tool_input: { file_path: path.join(f.skill, 'SKILL.md') }, tool_response: { isError: true } });
  f.event('PostToolUse', { tool_name: 'Bash', tool_input: { command: `echo cat '${f.skill}/SKILL.md'` }, tool_response: { exit_code: 0 } });
  f.event('PostToolUse', { tool_name: 'Read', tool_input: { file_path: path.join(f.skill, 'SKILL.md') } });
  f.event('PostToolUse', { tool_name: 'Bash', tool_input: { command: `cat '${f.skill}/SKILL.md'` }, tool_response: { exit_code: 0 } });
  f.event('PreToolUse', { tool_name: 'mcp__demo__open' });
  const s = f.report().ops['demo-ops'];
  assert.equal(s.precededByRead, 0);
  assert.equal(s.precededByCandidate, 1);
});

test('deduplicates symlink installs, rejects escaping declarations and ignores project roots by default', t => {
  const f = fixture(t);
  fs.mkdirSync(path.join(f.home, '.codex/skills'), { recursive: true });
  fs.symlinkSync(f.skill, path.join(f.home, '.codex/skills/demo-ops'));
  const project = path.join(f.home, 'repo');
  fs.mkdirSync(path.join(project, '.agents/skills/bad-ops'), { recursive: true });
  fs.writeFileSync(path.join(project, '.agents/skills/bad-ops/SKILL.md'), '# bad');
  fs.copyFileSync(path.join(f.skill, 'ops-hooks.json'), path.join(project, '.agents/skills/bad-ops/ops-hooks.json'));
  f.event('PreToolUse', { cwd: project, tool_name: 'mcp__demo__open' });
  assert.equal(f.report().ops['demo-ops'].toolAttempts, 1);
  const declaration = JSON.parse(fs.readFileSync(path.join(f.skill, 'ops-hooks.json')));
  declaration.experiencePaths = ['../'];
  fs.writeFileSync(path.join(f.skill, 'ops-hooks.json'), JSON.stringify(declaration));
  const invalid = f.event('PreToolUse', { tool_name: 'mcp__demo__open' });
  assert.equal(invalid.status, 0);
  assert.equal(invalid.stdout, '');
  assert.match(invalid.stderr, /declaration/);
});

test('new turns and agents cannot inherit prior evidence; repeat tool ids are deduplicated', t => {
  const f = fixture(t);
  f.event('PostToolUse', { agent_id: 'one', tool_name: 'Read', tool_input: { file_path: path.join(f.skill, 'SKILL.md') }, tool_response: { success: true } });
  f.event('PreToolUse', { agent_id: 'two', tool_name: 'mcp__demo__open', tool_use_id: 'call-a' });
  f.event('PreToolUse', { agent_id: 'two', tool_name: 'mcp__demo__open', tool_use_id: 'call-a' });
  f.event('PreToolUse', { turn_id: 'turn-b', agent_id: 'one', tool_name: 'mcp__demo__open' });
  const s = f.report().ops['demo-ops'];
  assert.equal(s.toolAttempts, 2);
  assert.equal(s.precededByRead, 0);
});

test('shell writes remain candidates, patch writes are exact and unrelated args are ignored', t => {
  const f = fixture(t);
  f.event('PostToolUse', { tool_name: 'mcp__random__query', tool_input: { path: path.join(f.skill, 'SKILL.md') }, tool_response: { success: true } });
  f.event('PostToolUse', { tool_name: 'apply_patch', tool_input: { command: `*** Begin Patch\n*** Update File: ${f.skill}/references/sites/index.md\n@@\n-a\n+b\n*** End Patch` }, tool_response: { success: true } });
  f.event('PreToolUse', { tool_name: 'mcp__demo__open' });
  const s = f.report().ops['demo-ops'];
  assert.equal(s.precededByRead, 0);
  assert.equal(s.experienceWriteSignals, 1);
});

test('malformed hook input fails open without leaking the malformed input', t => {
  const f = fixture(t);
  const result = spawnSync(process.execPath, [script, '--host', 'codex', '--event', 'PreToolUse', '--runtime-dir', f.runtime], { env: f.env, input: 'PRIVATE invalid JSON', encoding: 'utf8' });
  assert.equal(result.status, 0);
  assert.equal(result.stdout, '');
  assert.match(result.stderr, /invalid input/);
  assert.equal(result.stderr.includes('PRIVATE'), false);
});

test('parallel invocations retain every event', async t => {
  const f = fixture(t);
  await Promise.all(Array.from({ length: 12 }, (_, n) => new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [script, '--host', 'codex', '--event', 'PreToolUse', '--runtime-dir', f.runtime], { env: f.env, stdio: ['pipe', 'ignore', 'pipe'] });
    let error = ''; child.stderr.on('data', data => { error += data; });
    child.on('error', reject);
    child.on('exit', code => code === 0 ? resolve() : reject(new Error(error)));
    child.stdin.end(JSON.stringify({ session_id: 'secret-session', turn_id: 'turn-a', cwd: f.home, tool_name: 'mcp__demo__open', tool_use_id: `call-${n}` }));
  })));
  assert.equal(f.report().ops['demo-ops'].toolAttempts, 12);
});

test('Codex MCP success without optional isError and native patch output produce signals; failures do not', t => {
  const f = fixture(t);
  const read = { tool_name: 'mcp__fs__read_file', tool_input: { path: path.join(f.skill, 'SKILL.md') } };
  f.event('PostToolUse', { ...read, tool_response: { isError: true, content: [{ type: 'text', text: 'denied' }] } });
  f.event('PreToolUse', { tool_name: 'mcp__demo__open', tool_use_id: 'before' });
  f.event('PostToolUse', { ...read, tool_response: { content: [{ type: 'text', text: '# demo' }] } });
  f.event('PreToolUse', { tool_name: 'mcp__demo__open', tool_use_id: 'after' });
  f.event('PostToolUse', { tool_name: 'apply_patch', tool_input: { command: `*** Begin Patch\n*** Update File: ${f.skill}/references/sites/index.md\n*** End Patch` }, tool_response: 'Success. Updated the following files:\nM references/sites/index.md\n' });
  const s = f.report().ops['demo-ops'];
  assert.equal(s.precededByRead, 1);
  assert.equal(s.experienceWriteSignals, 1);
});

test('raw shell output with status-like text remains unknown without structured exit metadata', t => {
  const f = fixture(t);
  const shell = { tool_name: 'Bash', tool_input: { command: `cat '${f.skill}/SKILL.md'` } };
  f.event('PostToolUse', { ...shell, tool_response: 'Process exited with code 1\npermission denied' });
  f.event('PreToolUse', { tool_name: 'mcp__demo__open', tool_use_id: 'before' });
  f.event('PostToolUse', { ...shell, tool_response: 'Process exited with code 0\n# demo' });
  f.event('PreToolUse', { tool_name: 'mcp__demo__open', tool_use_id: 'after' });
  const s = f.report().ops['demo-ops'];
  assert.equal(s.precededByRead, 0);
  assert.equal(s.precededByCandidate, 0);
});

test('off overrides and unsafe declaration paths do not write event files', t => {
  const f = fixture(t);
  fs.mkdirSync(f.runtime, { recursive: true });
  fs.writeFileSync(path.join(f.runtime, 'settings.json'), JSON.stringify({ version: 1, modes: { 'demo-ops': 'off' } }));
  f.event('PreToolUse', { tool_name: 'mcp__demo__open' });
  assert.equal(fs.existsSync(path.join(f.runtime, 'events')), false);
  fs.writeFileSync(path.join(f.runtime, 'settings.json'), JSON.stringify({ version: 1 }));
  const d = JSON.parse(fs.readFileSync(path.join(f.skill, 'ops-hooks.json')));
  fs.symlinkSync(f.home, path.join(f.skill, 'escape'));
  d.experiencePaths = ['escape/'];
  fs.writeFileSync(path.join(f.skill, 'ops-hooks.json'), JSON.stringify(d));
  f.event('PreToolUse', { tool_name: 'mcp__demo__open' });
  assert.equal(fs.existsSync(path.join(f.runtime, 'events')), false);
});

test('Claude prompt boundaries and agent identities do not share evidence; successful Read is recognized', t => {
  const f = fixture(t, 'remind');
  const common = { turn_id: undefined, prompt_id: 'prompt-a', agent_id: 'agent-a' };
  f.event('PostToolUse', { ...common, tool_name: 'Read', tool_input: { file_path: path.join(f.skill, 'SKILL.md') }, tool_response: { type: 'text', file: { content: '# demo' } } }, 'claude-code');
  assert.equal(f.event('PreToolUse', { ...common, tool_name: 'mcp__demo__open' }, 'claude-code').stdout, '');
  f.event('UserPromptSubmit', common, 'claude-code');
  assert.match(f.event('PreToolUse', { ...common, tool_name: 'mcp__demo__open' }, 'claude-code').stdout, /additionalContext/);
  assert.match(f.event('PreToolUse', { ...common, agent_id: 'agent-b', tool_name: 'mcp__demo__open' }, 'claude-code').stdout, /additionalContext/);
});

test('dispatcher invoked through a Skill symlink actually executes', t => {
  const f = fixture(t);
  const alias = path.join(f.home, 'linked-hook.mjs');
  fs.symlinkSync(script, alias);
  const result = spawnSync(process.execPath, [alias, 'report', '--runtime-dir', f.runtime], { env: f.env, encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
  assert.equal(JSON.parse(result.stdout).sessions, 0);
});

test('quoted browser commands in echo/search are not execution signals', t => {
  const f = fixture(t);
  for (const command of ["echo 'ego-browser nodejs'", "rg 'ego-browser nodejs' docs"]) f.event('PreToolUse', { tool_name: 'Bash', tool_input: { command } });
  assert.equal(f.report().ops['demo-ops'], undefined);
  f.event('PreToolUse', { tool_name: 'Bash', tool_input: { command: 'ego-browser nodejs <<\'EOF\'\nconsole.log(1)\nEOF' } });
  assert.equal(f.report().ops['demo-ops'].toolAttempts, 1);
});

test('native failed shell status takes precedence over status-like output text', t => {
  const f = fixture(t);
  f.event('PostToolUse', { tool_name: 'Bash', tool_input: { command: `cat '${f.skill}/SKILL.md'` }, tool_response: 'Exit code: 0\nProcess exited with code 1\nFinal output:\n' });
  f.event('PreToolUse', { tool_name: 'mcp__demo__open' });
  assert.equal(f.report().ops['demo-ops'].precededByCandidate, 0);
});

test('native short apply_patch success fixture credits an actual patch path', t => {
  const f = fixture(t);
  f.event('PostToolUse', { tool_name: 'apply_patch', tool_input: { command: `*** Begin Patch\n*** Update File: ${f.skill}/references/sites/index.md\n*** End Patch` }, tool_response: 'Success. Updated files.' });
  assert.equal(f.report().ops['demo-ops'].experienceWriteSignals, 1);
});
