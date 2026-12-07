import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { buildSnapshot, inspectBook, loadKnowledge, parseBlock, parseJson } from '../scripts/records.mjs';
import { SNAPSHOT_HEADER, writeSnapshot } from '../scripts/snapshot.mjs';

const scripts = fileURLToPath(new URL('../scripts/', import.meta.url));
const hash = 'a'.repeat(64);
const fence = (name, value) => `\n\`\`\`${name}\n${JSON.stringify(value, null, 2)}\n\`\`\`\n`;
const record = (id, extra = {}) => ({ protocolVersion: 1, id, visibility: 'shareable', kind: '自定义思考方法', display: { title: '概念', summary: '正文摘要' }, ...extra });
const registration = (id, source, extra = {}) => ({ id, path: source, summary: '何时读这条知识', readWhen: ['对应问题出现时'], ...extra });

function fixture(t, { index = {}, entries = [['idea', '任意层级/方法.md', record('idea')]], manifest = true } = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'web-knowledge-test-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.mkdirSync(path.join(root, 'references'), { recursive: true });
  const value = { protocolVersion: 1, bookId: 'book.example', version: 'v1.1', entries: entries.map(([id, file]) => registration(id, file)), migrations: [], ...index };
  const writeIndex = (next = value) => fs.writeFileSync(path.join(root, 'references/index.md'), '# 记忆路由\n' + fence('kb-index', next));
  writeIndex();
  for (const [, file, data] of entries) {
    const dest = path.join(root, 'references', file); fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, '# 自由 Markdown\nPRIVATE BODY MUST NOT BE EXPORTED\n' + (data ? fence('kb-record', data) : '没有机器记录的原始资料。\n'));
  }
  const build = { manifestVersion: 1, engineVersion: '0.1.0', template: 'source/book.html', output: 'index.html', referencesIndex: 'references/index.md', engineStyles: [], bookStyles: [], engineScripts: ['source/runtime.js'], bookScripts: [], dataScripts: [], engineTools: [], assets: [], figures: [] };
  if (manifest) {
    fs.mkdirSync(path.join(root, 'source'), { recursive: true });
    fs.writeFileSync(path.join(root, 'source/book.html'), '<!doctype html><html><head></head><body><!-- KB_DATA_START --><!-- KB_DATA_END --></body></html>');
    fs.writeFileSync(path.join(root, 'source/runtime.js'), 'window.WK = {};\n');
    fs.writeFileSync(path.join(root, 'book.build.json'), JSON.stringify(build));
  }
  return { root, index: value, manifest: build, writeIndex, writeManifest: (next = build) => fs.writeFileSync(path.join(root, 'book.build.json'), JSON.stringify(next)) };
}

test('JSON blocks require a unique exact fence and reject duplicate decoded keys', () => {
  assert.deepEqual(parseBlock(fence('kb-index', { bookId: 'x' }), 'kb-index'), { bookId: 'x' });
  assert.throws(() => parseBlock(fence('kb-index', {}) + fence('kb-index', {}), 'kb-index'), { code: 'machine-block' });
  assert.throws(() => parseBlock('```kb-index\n{}', 'kb-index'), { code: 'machine-block' });
  assert.throws(() => parseJson('{"a":1,"\\u0061":2}'), { code: 'duplicate-key' });
  assert.throws(() => parseJson('{"nested":{"id":1,"id":2}}'), { code: 'duplicate-key' });
  assert.doesNotThrow(() => parseJson('{"a":{"id":1},"b":{"id":2}}'));
});

test('arbitrary directories and custom kinds yield a minimal public snapshot without Markdown body', (t) => {
  const f = fixture(t);
  const snapshot = buildSnapshot(loadKnowledge(f.root));
  assert.equal(snapshot.bookId, 'book.example');
  assert.equal(snapshot.entries[0].kind, '自定义思考方法');
  assert.equal(snapshot.entries[0].sourcePath, undefined);
  assert.ok(!JSON.stringify(snapshot).includes('PRIVATE BODY'));
  assert.equal(snapshot.groups, undefined);
  assert.deepEqual(snapshot.consumptions, []);
});

test('sourcePath requires explicit opt-in and remains relative to references', (t) => {
  const f = fixture(t, { entries: [['idea', '层级/方法.md', record('idea', { exportSourcePath: true })]] });
  assert.equal(buildSnapshot(loadKnowledge(f.root)).entries[0].sourcePath, '层级/方法.md');
});

test('private entries and unregistered files never enter public output', (t) => {
  const f = fixture(t, { entries: [['private', '私密.md', { protocolVersion: 1, id: 'private', kind: '个人资料', visibility: 'private', secretNotes: 'PRIVATE DETAILS' }], ['source', '资料.md', null]] });
  fs.writeFileSync(path.join(f.root, 'references/not-registered.md'), fence('kb-record', record('unlisted')));
  const snapshot = buildSnapshot(loadKnowledge(f.root));
  assert.deepEqual(snapshot.entries, []);
  assert.ok(!JSON.stringify(snapshot).includes('PRIVATE'));
});

test('private display conflicts fail rather than silently publishing', (t) => {
  const f = fixture(t, { entries: [['private', '私密.md', record('private', { visibility: 'private' })]] });
  assert.throws(() => loadKnowledge(f.root), { code: 'private-display' });
});

test('credential-shaped public content is rejected without echoing its value', (t) => {
  const secret = 'sk-' + 'x'.repeat(32);
  const f = fixture(t, { entries: [['idea', '规则.md', record('idea', { display: { title: 'Leak', summary: secret } })]] });
  assert.throws(() => loadKnowledge(f.root), (error) => error.code === 'private-export' && !error.message.includes(secret));
});

test('public metadata cannot leak credential-shaped IDs or machine-specific paths', (t) => {
  const f = fixture(t, { entries: [['idea', '规则.md', record('idea', { display: { title: '方法', summary: 'file:///private/notes' } })]] });
  assert.throws(() => loadKnowledge(f.root), { code: 'private-export' });
  fs.writeFileSync(path.join(f.root, 'references/规则.md'), fence('kb-record', record('idea')));
  f.writeIndex({ ...f.index, migrations: [{ kind: 'retire', from: 'sk-' + 'x'.repeat(32) }] });
  assert.throws(() => buildSnapshot(loadKnowledge(f.root)), { code: 'private-export' });
});

test('groups are dynamic, private parents are not exposed, and IDs share one namespace', (t) => {
  const f = fixture(t, { index: {
    groups: [{ id: 'private-group', visibility: 'private' }, { id: 'visible', parentId: 'private-group', visibility: 'shareable', display: { title: '方法' } }],
    entries: [registration('idea', '任意层级/方法.md', { groupIds: ['private-group', 'visible'] })],
  } });
  const snapshot = buildSnapshot(loadKnowledge(f.root));
  assert.deepEqual(snapshot.groups, [{ id: 'visible', parentId: null, display: { title: '方法' } }]);
  assert.deepEqual(snapshot.entries[0].groupIds, ['visible']);
  f.writeIndex({ ...f.index, groups: [{ id: 'idea' }] });
  assert.throws(() => loadKnowledge(f.root), { code: 'duplicate-id' });
});

test('group cycles and unknown memberships fail', (t) => {
  const f = fixture(t, { index: { groups: [{ id: 'a', parentId: 'b' }, { id: 'b', parentId: 'a' }] } });
  assert.throws(() => loadKnowledge(f.root), { code: 'group-cycle' });
  f.writeIndex({ ...f.index, groups: [], entries: [registration('idea', '任意层级/方法.md', { groupIds: ['absent'] })] });
  assert.throws(() => loadKnowledge(f.root), { code: 'entry-group' });
});

test('only resolved exact receipt fields survive private-record projection', (t) => {
  const receipt = { protocolVersion: 1, id: 'receipt', role: 'consumption-receipt', visibility: 'private', bookId: 'book.example', feedbackPackageId: 'feedback', sourceVersion: 'v1.0', targetVersion: 'v1.1', privateEvidencePath: '/not-exported', items: [
    { annotationId: 'note', revision: 2, contentHash: hash, outcome: 'resolved', resolution: 'PRIVATE RESOLUTION', privateExtra: 'PRIVATE' },
    { annotationId: 'note', revision: 3, contentHash: hash, outcome: 'partial' },
    { annotationId: 'other', revision: 1, contentHash: hash, outcome: 'deferred' },
  ] };
  const f = fixture(t, { entries: [['receipt', '历史/本轮.md', receipt]] });
  const snapshot = buildSnapshot(loadKnowledge(f.root));
  assert.deepEqual(snapshot.consumptions, [{ bookId: 'book.example', annotationId: 'note', revision: 2, contentHash: hash, outcome: 'resolved', targetVersion: 'v1.1' }]);
  assert.ok(!JSON.stringify(snapshot).includes('PRIVATE'));
  assert.ok(!JSON.stringify(snapshot).includes('/not-exported'));
  assert.deepEqual(snapshot.entries, []);
});

test('cross-book and malformed receipt identities fail', (t) => {
  const receipt = { protocolVersion: 1, id: 'receipt', role: 'consumption-receipt', bookId: 'wrong', feedbackPackageId: 'feedback', sourceVersion: 'v1.0', targetVersion: 'v1.1', items: [] };
  const f = fixture(t, { entries: [['receipt', '回执.md', receipt]] });
  assert.throws(() => buildSnapshot(loadKnowledge(f.root)), { code: 'receipt-identity' });
  receipt.bookId = 'book.example'; receipt.items = [{ annotationId: 'a', revision: 0, contentHash: hash, outcome: 'resolved' }];
  fs.writeFileSync(path.join(f.root, 'references/回执.md'), fence('kb-record', receipt));
  assert.throws(() => buildSnapshot(loadKnowledge(f.root)), { code: 'receipt-item' });
});

test('future receipts cannot consume before their content version is built', (t) => {
  const receipt = { protocolVersion: 1, id: 'receipt', role: 'consumption-receipt', bookId: 'book.example', feedbackPackageId: 'feedback', sourceVersion: 'v1.1', targetVersion: 'v1.2', items: [{ annotationId: 'note', revision: 1, contentHash: hash, outcome: 'resolved' }] };
  const f = fixture(t, { entries: [['receipt', '本轮.md', receipt]] });
  assert.throws(() => buildSnapshot(loadKnowledge(f.root)), { code: 'receipt-version' });
  receipt.targetVersion = 'v1.0';
  fs.writeFileSync(path.join(f.root, 'references/本轮.md'), fence('kb-record', receipt));
  assert.throws(() => buildSnapshot(loadKnowledge(f.root)), { code: 'receipt-version' });
});

test('explicit migrations preserve split and retire semantics; conflicts are rejected', (t) => {
  const migrations = [{ kind: 'redirect', from: ['old'], to: 'idea' }, { kind: 'split', from: 'legacy', to: ['idea', 'second'] }, { kind: 'retire', from: 'retired' }];
  const f = fixture(t, { entries: [['idea', '方法.md', record('idea')], ['second', '其他.md', record('second')]], index: { migrations } });
  assert.deepEqual(buildSnapshot(loadKnowledge(f.root)).migrations, migrations);
  f.writeIndex({ ...f.index, migrations: [...migrations, { kind: 'retire', from: 'old' }] });
  assert.throws(() => loadKnowledge(f.root), { code: 'migration' });
  f.writeIndex({ ...f.index, migrations: [{ kind: 'redirect', from: ['unknown'], to: 'missing' }] });
  assert.throws(() => loadKnowledge(f.root), { code: 'migration' });
});

test('traversal and symlink escapes from references are rejected', (t) => {
  const f = fixture(t);
  f.writeIndex({ ...f.index, entries: [registration('idea', '../source/runtime.js')] });
  assert.throws(() => loadKnowledge(f.root), { code: 'unsafe-path' });
  f.writeIndex({ ...f.index, entries: [registration('idea', 'escape.md')] });
  fs.symlinkSync(path.join(f.root, 'source/runtime.js'), path.join(f.root, 'references/escape.md'));
  assert.throws(() => loadKnowledge(f.root), { code: 'unsafe-path' });
});

test('record identity, repeated sources, and unsupported versions are rejected', (t) => {
  const f = fixture(t, { entries: [['idea', '方法.md', record('wrong')]] });
  assert.throws(() => loadKnowledge(f.root), { code: 'record-identity' });
  fs.writeFileSync(path.join(f.root, 'references/方法.md'), fence('kb-record', record('idea')));
  f.writeIndex({ ...f.index, entries: [...f.index.entries, registration('same-file', '方法.md')] });
  assert.throws(() => loadKnowledge(f.root), { code: 'duplicate-source' });
  f.writeIndex({ ...f.index, protocolVersion: 99 });
  assert.throws(() => loadKnowledge(f.root), { code: 'index-version' });
});

test('evidence does not elevate documented rules and verified claims need supporting metadata', (t) => {
  const f = fixture(t, { entries: [['idea', '规则.md', record('idea', { evidence: { status: 'documented', lastVerified: '2026-12-03' } })]] });
  assert.throws(() => loadKnowledge(f.root), { code: 'evidence' });
  fs.writeFileSync(path.join(f.root, 'references/规则.md'), fence('kb-record', record('idea', { evidence: { status: 'verified', lastVerified: '2026-12-03' } })));
  assert.throws(() => loadKnowledge(f.root), { code: 'evidence' });
});

test('snapshot generation reads back correctly and escapes HTML-closing content', (t) => {
  const f = fixture(t, { entries: [['idea', '规则.md', record('idea', { display: { title: 'Literal </script><!-- KB_DATA_END -->', summary: '规则' } })]] });
  const result = writeSnapshot(f.root);
  const source = fs.readFileSync(path.join(f.root, result.output), 'utf8');
  assert.ok(source.startsWith(SNAPSHOT_HEADER));
  assert.ok(!source.includes('</script>'));
  assert.ok(!source.includes('<!-- KB_DATA_END -->'));
  const context = { window: {} }; vm.runInNewContext(source, context);
  assert.equal(context.window.KB_MEMORY_SNAPSHOT.entries[0].display.title, 'Literal </script><!-- KB_DATA_END -->');
  assert.equal(result.runtimeValidated, false);
  assert.deepEqual(writeSnapshot(f.root).counts, result.counts);
});

test('unknown output and authoritative source are preserved unless appropriate explicit output replacement', (t) => {
  const f = fixture(t);
  fs.mkdirSync(path.join(f.root, 'data')); fs.writeFileSync(path.join(f.root, 'data/memory-snapshot.js'), 'author-owned');
  assert.throws(() => writeSnapshot(f.root), { code: 'unknown-output' });
  assert.equal(fs.readFileSync(path.join(f.root, 'data/memory-snapshot.js'), 'utf8'), 'author-owned');
  assert.equal(writeSnapshot(f.root, { replaceUnknown: true }).ok, true);
  const before = fs.readFileSync(path.join(f.root, 'references/index.md'), 'utf8');
  assert.throws(() => writeSnapshot(f.root, { output: 'references/index.md', replaceUnknown: true }), { code: 'output-collision' });
  assert.equal(fs.readFileSync(path.join(f.root, 'references/index.md'), 'utf8'), before);
});

test('output symlinks and symlinked external parents are rejected', (t) => {
  const f = fixture(t);
  fs.mkdirSync(path.join(f.root, 'data')); fs.symlinkSync(path.join(f.root, 'source/runtime.js'), path.join(f.root, 'data/memory-snapshot.js'));
  assert.throws(() => writeSnapshot(f.root, { replaceUnknown: true }), { code: 'unsafe-output' });
  fs.unlinkSync(path.join(f.root, 'data/memory-snapshot.js')); fs.rmdirSync(path.join(f.root, 'data'));
  const outside = fs.mkdtempSync(path.join(os.tmpdir(), 'web-knowledge-outside-')); t.after(() => fs.rmSync(outside, { recursive: true, force: true }));
  fs.symlinkSync(outside, path.join(f.root, 'data'));
  assert.throws(() => writeSnapshot(f.root), { code: 'unsafe-path' });
  assert.deepEqual(fs.readdirSync(outside), []);
});

test('snapshot can prepare references before a build manifest exists', (t) => {
  const f = fixture(t, { manifest: false });
  assert.equal(writeSnapshot(f.root).ok, true);
  assert.throws(() => inspectBook(f.root), { code: 'missing-path' });
});

test('source validation parses runtime syntax without executing book code', (t) => {
  const f = fixture(t);
  fs.writeFileSync(path.join(f.root, 'source/runtime.js'), 'throw new Error("must not execute");');
  const result = inspectBook(f.root);
  assert.equal(result.ok, true);
  assert.equal(result.scope, 'static-checks-only');
  assert.equal(result.runtimeValidated, false);
  fs.writeFileSync(path.join(f.root, 'source/runtime.js'), 'const broken = ;');
  assert.ok(inspectBook(f.root).issues.some((i) => i.code === 'script-syntax'));
});

test('source validation rejects unsafe inline boundaries, collisions and duplicate ownership', (t) => {
  const f = fixture(t);
  fs.writeFileSync(path.join(f.root, 'source/runtime.js'), 'const text = "</script>";');
  assert.ok(inspectBook(f.root).issues.some((i) => i.code === 'script-boundary'));
  f.writeManifest({ ...f.manifest, output: 'source/book.html' });
  assert.throws(() => inspectBook(f.root), { code: 'output-collision' });
  f.writeManifest({ ...f.manifest, bookScripts: ['source/runtime.js'] });
  assert.throws(() => inspectBook(f.root), { code: 'duplicate-input' });
});

test('output collision detection resolves aliases of authoritative source files', (t) => {
  const f = fixture(t);
  fs.writeFileSync(path.join(f.root, 'index.html'), 'window.test = 1;');
  fs.symlinkSync(path.join(f.root, 'index.html'), path.join(f.root, 'source/alias.js'));
  f.writeManifest({ ...f.manifest, engineScripts: ['source/alias.js'] });
  assert.throws(() => inspectBook(f.root), { code: 'output-collision' });
  assert.throws(() => writeSnapshot(f.root, { output: 'index.html', replaceUnknown: true }), { code: 'output-collision' });
  assert.equal(fs.readFileSync(path.join(f.root, 'index.html'), 'utf8'), 'window.test = 1;');
});

test('built validation allows public hyperlinks but rejects external dependencies and duplicate anchors', (t) => {
  const f = fixture(t);
  fs.writeFileSync(path.join(f.root, 'index.html'), '<!doctype html><html><head><style>body{background:url(data:image/png;base64,AA==)}</style></head><body><a href="https://example.org/docs">Docs</a><img src="data:image/png;base64,AA=="><!-- KB_DATA_START --><script>window.example=1;</script><!-- KB_DATA_END --></body></html>');
  assert.equal(inspectBook(f.root, { mode: 'built' }).ok, true);
  fs.appendFileSync(path.join(f.root, 'index.html'), '<script src="https://cdn.example.org/app.js"></script><!-- KB_DATA_END -->');
  const result = inspectBook(f.root, { mode: 'built' });
  assert.equal(result.ok, false);
  assert.ok(result.issues.some((i) => i.code === 'external-resource'));
  assert.ok(result.issues.some((i) => i.code === 'data-anchors'));
});

test('CLI runs through a symbolic installation entry and reports failures without source content', (t) => {
  const f = fixture(t);
  const link = path.join(f.root, 'snapshot-entry.mjs'); fs.symlinkSync(path.join(scripts, 'snapshot.mjs'), link);
  const output = execFileSync(process.execPath, [link, f.root, '--json'], { encoding: 'utf8' });
  assert.equal(JSON.parse(output).ok, true);
  const result = spawnSync(process.execPath, [path.join(scripts, 'validate-book.mjs'), f.root, '--mode', 'built', '--json'], { encoding: 'utf8' });
  assert.equal(result.status, 1);
  const error = JSON.parse(result.stderr);
  assert.equal(error.runtimeValidated, false);
  assert.ok(!result.stderr.includes(f.root));
  assert.match(execFileSync(process.execPath, [link, '--help'], { encoding: 'utf8' }), /Usage:/);
});

test('dev vs publish snapshot strips consumption receipts in publish and preserves evidence status', (t) => {
  const receipt = {
    protocolVersion: 1, id: 'receipt', role: 'consumption-receipt', visibility: 'private',
    bookId: 'book.example', feedbackPackageId: 'pkg', sourceVersion: 'v1.0', targetVersion: 'v1.1',
    items: [{ annotationId: 'n1', revision: 1, contentHash: hash, outcome: 'resolved' }]
  };
  const f = fixture(t, {
    entries: [
      ['idea', '规则.md', record('idea', { evidence: { status: 'documented', lastVerified: null } })],
      ['receipt', '回执.md', receipt],
    ]
  });
  const devSnap = buildSnapshot(loadKnowledge(f.root), { target: 'dev' });
  const pubSnap = buildSnapshot(loadKnowledge(f.root), { target: 'publish' });
  assert.equal(devSnap.buildTarget, 'dev');
  assert.equal(devSnap.consumptions.length, 1);
  assert.deepEqual(devSnap.entries[0].evidence, { status: 'documented', lastVerified: null });
  assert.equal(pubSnap.buildTarget, 'publish');
  assert.deepEqual(pubSnap.consumptions, []);
});

test('publish static validation rejects leaked dev workbench, dev markers, or receipts', (t) => {
  const f = fixture(t);
  fs.writeFileSync(path.join(f.root, 'source/workbench.js'), 'window.WK_WORKBENCH = {};\n');
  fs.writeFileSync(path.join(f.root, 'source/workbench.css'), '.wk-wb-root{display:block}\n');
  f.writeManifest({ ...f.manifest, devStyles: ['source/workbench.css'], devScripts: ['source/workbench.js'], publishOutput: 'dist/index.html' });
  assert.equal(inspectBook(f.root, { mode: 'source' }).ok, true);

  fs.mkdirSync(path.join(f.root, 'dist'), { recursive: true });
  const cleanPublish = '<!doctype html><html><head><style>body{margin:0}</style></head><body><!-- KB_DATA_START --><script>window.WK_BUILD_TARGET="publish";</script><!-- KB_DATA_END --></body></html>';
  fs.writeFileSync(path.join(f.root, 'dist/index.html'), cleanPublish);
  assert.equal(inspectBook(f.root, { mode: 'built', target: 'publish' }).ok, true);

  const leakedPublish = '<!doctype html><html><head></head><body><!-- WK_DEV_ONLY_START --><!-- KB_DATA_START --><script>window.WK_WORKBENCH={};window.KB_MEMORY_SNAPSHOT={"consumptions":[{"annotationId":"a"}]};</script><!-- KB_DATA_END --></body></html>';
  fs.writeFileSync(path.join(f.root, 'dist/index.html'), leakedPublish);
  const res = inspectBook(f.root, { mode: 'built', target: 'publish' });
  assert.equal(res.ok, false);
  assert.equal(res.issues.filter((i) => i.code === 'dev-leak').length, 3);
});

test('bundled reusable workbench engine parses cleanly, supports in-page annotations, and computes exact SHA-256 vectors', () => {
  const engineDir = fileURLToPath(new URL('../assets/engine/', import.meta.url));
  const wbJs = fs.readFileSync(path.join(engineDir, 'workbench.js'), 'utf8');
  const wbCss = fs.readFileSync(path.join(engineDir, 'workbench.css'), 'utf8');
  assert.ok(!/<\/script/iu.test(wbJs));
  assert.ok(!/<\/style/iu.test(wbCss));
  assert.ok(wbCss.includes('.wk-wb-margin-layer') && wbCss.includes('mark.wk-wb-hl') && wbCss.includes('.wk-wb-drawer'));
  new vm.Script(wbJs, { filename: 'workbench.js' });
  const sandbox = {
    window: { WK_BUILD_TARGET: 'dev', localStorage: { length: 0, getItem: () => null, setItem: () => {} }, addEventListener: () => {} },
    document: { readyState: 'loading', addEventListener: () => {} }
  };
  sandbox.window.window = sandbox.window;
  vm.runInNewContext(wbJs, sandbox);
  assert.equal(sandbox.window.WK_WORKBENCH.version, '0.4.0');
  assert.equal(typeof sandbox.window.WK_WORKBENCH.openDrawer, 'function');
  assert.equal(typeof sandbox.window.WK_WORKBENCH.setNotesVisible, 'function');
  assert.equal(typeof sandbox.window.WK_WORKBENCH.refreshInPageAnnotations, 'function');
  assert.equal(sandbox.window.WK_WORKBENCH.sha256('abc'), 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');

  // Publish guard: workbench must stay completely unmounted under publish target
  const pubSandbox = {
    window: { WK_BUILD_TARGET: 'publish', localStorage: { length: 0, getItem: () => null, setItem: () => {} }, addEventListener: () => {} },
    document: { readyState: 'loading', addEventListener: () => {} }
  };
  pubSandbox.window.window = pubSandbox.window;
  vm.runInNewContext(wbJs, pubSandbox);
  assert.equal(pubSandbox.window.WK_WORKBENCH, undefined);
});

test('bundled stable HTML theme presets (jacky-blog-book & oil-book-paper) pass static shell, CSS and JS syntax checks', () => {
  const themesDir = fileURLToPath(new URL('../assets/themes/', import.meta.url));
  for (const theme of ['jacky-blog-book', 'oil-book-paper']) {
    const dir = path.join(themesDir, theme);
    const shell = fs.readFileSync(path.join(dir, 'shell.html'), 'utf8');
    const baseCss = fs.readFileSync(path.join(dir, 'base.css'), 'utf8');
    const themeCss = fs.readFileSync(path.join(dir, 'theme.css'), 'utf8');
    const runtimeJs = fs.readFileSync(path.join(dir, 'runtime.js'), 'utf8');
    assert.equal(shell.split('<!-- WK_STYLES_SLOT -->').length, 2, `${theme} needs one WK_STYLES_SLOT`);
    assert.equal(shell.split('<!-- KB_DATA_START -->').length, 2, `${theme} needs one KB_DATA_START`);
    assert.equal(shell.split('<!-- KB_DATA_END -->').length, 2, `${theme} needs one KB_DATA_END`);
    assert.ok(!/<\/style/iu.test(baseCss) && !/<\/style/iu.test(themeCss), `${theme} CSS has unsafe closing tag`);
    assert.ok(!/<\/script/iu.test(runtimeJs), `${theme} JS has unsafe closing tag`);
    assert.ok(!/WK_WORKBENCH|wk-wb-root/u.test(shell + baseCss + themeCss + runtimeJs), `${theme} must stay pure without dev workbench leak`);
    new vm.Script(runtimeJs, { filename: `${theme}/runtime.js` });
  }
});

test('bundled engine and both official templates forbid Unicode/emoji UI icon symbols and ship valid components kit', () => {
  const engineDir = fileURLToPath(new URL('../assets/engine/', import.meta.url));
  const themesDir = fileURLToPath(new URL('../assets/themes/', import.meta.url));
  const compCss = fs.readFileSync(path.join(engineDir, 'components.css'), 'utf8');
  const compJs = fs.readFileSync(path.join(engineDir, 'components.js'), 'utf8');
  assert.ok(!/<\/style/iu.test(compCss));
  assert.ok(!/<\/script/iu.test(compJs));
  new vm.Script(compJs, { filename: 'components.js' });

  const forbidden = /[✎📋🗂👁🙈✕−▾★🎨⬇⬆⇅🖼📍💬💡📝🔄📎🗑↩⋮☀☾☰📚✏️✍️🧩]/u;
  const checkFiles = [
    path.join(engineDir, 'components.js'),
    path.join(engineDir, 'workbench.js'),
    path.join(themesDir, 'jacky-blog-book', 'shell.html'),
    path.join(themesDir, 'jacky-blog-book', 'runtime.js'),
    path.join(themesDir, 'oil-book-paper', 'shell.html'),
    path.join(themesDir, 'oil-book-paper', 'runtime.js')
  ];
  for (const file of checkFiles) {
    const lines = fs.readFileSync(file, 'utf8').split('\n');
    const bad = lines
      .map((l, idx) => ({ line: idx + 1, text: l.trim() }))
      .filter((x) => x.text && !x.text.startsWith('//') && !x.text.startsWith('*') && !x.text.startsWith('<!--') && forbidden.test(x.text));
    assert.deepEqual(bad, [], `Forbidden UI symbol/emoji found in ${path.basename(file)}`);
  }
});

test('init-book.mjs scaffolds both jacky-blog-book and oil-book-paper templates that build and pass all 3 static validators', async (t) => {
  const { initBook, THEMES } = await import(new URL('../scripts/init-book.mjs', import.meta.url));
  assert.deepEqual(Object.keys(THEMES).sort(), ['jacky-blog-book', 'oil-book-paper']);

  for (const themeId of Object.keys(THEMES)) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), `wk-init-${themeId}-`));
    t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
    const res = await initBook({
      targetDir: dir,
      theme: themeId,
      bookId: `book.test-${themeId}`,
      title: `测试书（${themeId}）`,
      subtitle: '模板脚手架端到端验证',
      withQuiz: true,
      build: true
    });
    assert.equal(res.ok, true);
    assert.equal(res.theme, themeId);
    assert.equal(res.built.length, 2);
    assert.ok(fs.existsSync(path.join(dir, 'index.html')));
    assert.ok(fs.existsSync(path.join(dir, 'dist/index.html')));

    const srcCheck = inspectBook(dir, { mode: 'source' });
    const devCheck = inspectBook(dir, { mode: 'built', target: 'dev' });
    const pubCheck = inspectBook(dir, { mode: 'built', target: 'publish' });
    assert.equal(srcCheck.ok, true, `${themeId} source validation: ${JSON.stringify(srcCheck.issues)}`);
    assert.equal(devCheck.ok, true, `${themeId} dev validation: ${JSON.stringify(devCheck.issues)}`);
    assert.equal(pubCheck.ok, true, `${themeId} publish validation: ${JSON.stringify(pubCheck.issues)}`);
    assert.equal(srcCheck.warnings.length, 0);
    assert.equal(devCheck.warnings.length, 0);
    assert.equal(pubCheck.warnings.length, 0);
  }
});
