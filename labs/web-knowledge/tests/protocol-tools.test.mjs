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

test('styles lifecycle: custom style A -> cross-topic book -> edit -> draft/seal B preserves full recipe & immutability of A', async (t) => {
  const {
    listStyles,
    findStyle,
    verifyStyles,
    createStyleDraft,
    sealStyleDraft,
    diffBookAgainstStyle
  } = await import(new URL('../scripts/styles.mjs', import.meta.url));
  const { initBook } = await import(new URL('../scripts/init-book.mjs', import.meta.url));

  const tmpOps = fs.mkdtempSync(path.join(os.tmpdir(), 'wk-ops-e2e-style-'));
  t.after(() => fs.rmSync(tmpOps, { recursive: true, force: true }));

  // 0. Shared starter profile is discoverable and valid
  const shared = listStyles({ opsRoot: tmpOps });
  assert.ok(shared.some((s) => s.styleId === 'WKP-ex01wk8a' && s.slug === 'jacky-explainer' && s.scope === 'shared' && s.status === 'frozen'));
  assert.equal(findStyle('WKP-ex01wk8a', { opsRoot: tmpOps }).slug, 'jacky-explainer');
  assert.equal(findStyle('jacky-explainer', { opsRoot: tmpOps }).styleId, 'WKP-ex01wk8a');

  // 1. Seed & seal custom frozen Style A (non-default theme, custom components, custom visualPolicy, custom referenceSkills)
  const draftAPath = path.join(tmpOps, 'styles/drafts/editorial-a--draft-seed0001.md');
  fs.mkdirSync(path.dirname(draftAPath), { recursive: true });
  fs.writeFileSync(draftAPath, [
    '# 随笔图文编辑风（草稿）',
    '',
    fence('wk-style', {
      schemaVersion: 1,
      status: 'draft',
      styleId: null,
      slug: 'editorial-essay',
      title: '随笔图文编辑风',
      version: '1.0.0',
      scope: 'personal',
      parentStyleId: null,
      derivedFrom: [],
      defaultTheme: 'oil-book-paper',
      recommendedModules: ['glossary', 'faq'],
      recommendedComponents: ['flip-cards', 'decision-tree'],
      visualPolicy: {
        illustrationSkill: 'image-ops',
        coverImageSkill: 'image-ops',
        voiceSkill: null,
        forbidCodeFallbackDiagrams: true,
        illustrationCadence: '每章 1-2 张编辑摄影风格主图'
      },
      referenceSkills: ['kami', 'image-ops'],
      updatedAt: '2026-12-09'
    }),
    '',
    '## 一、表述与叙事准则',
    '',
    '1. 温和克制的编辑随笔口吻，先讲具体体验再抽原则。',
    '2. 每章保留留白与节奏，不堆参数表。',
    '',
    '## 二、金标准语感样本（Few-shot Anchors）',
    '',
    '> 真正让人记住一张照片的往往不是锐度，而是光线落在物体边缘的那半秒停顿。先把场景摆回日常视角，再去拆光圈与快门为什么这样配合。',
    ''
  ].join('\n'));

  // Draft must NOT appear in default listStyles or resolve in findStyle before sealing
  assert.equal(listStyles({ opsRoot: tmpOps }).some((s) => s.slug === 'editorial-essay'), false);
  assert.throws(() => findStyle('editorial-essay', { opsRoot: tmpOps }), (err) => err.code === 'style_not_found');
  assert.equal(listStyles({ opsRoot: tmpOps, includeDrafts: true }).some((s) => s.slug === 'editorial-essay' && s.status === 'draft'), true);

  const sealedA = sealStyleDraft({ draftPath: draftAPath, opsRoot: tmpOps });
  assert.equal(sealedA.ok, true);
  assert.equal(sealedA.status, 'frozen');
  assert.match(sealedA.styleId, /^WKP-[a-z0-9]{8}$/);
  assert.equal(sealedA.draftRemoved, true);
  assert.equal(fs.existsSync(draftAPath), false);
  assert.equal(findStyle(sealedA.styleId, { opsRoot: tmpOps }).integrity, 'verified');

  // 2. Create cross-topic Book 1 (《摄影入门》) from Style A
  const book1Dir = path.join(tmpOps, 'wk-photo-intro');
  const resBook1 = await initBook({
    targetDir: book1Dir,
    style: sealedA.styleId,
    opsRoot: tmpOps,
    bookId: 'book.photo-intro',
    title: '摄影入门',
    build: true
  });
  assert.equal(resBook1.ok, true);
  assert.equal(resBook1.theme, 'oil-book-paper');
  assert.equal(resBook1.withFaq, true);
  assert.equal(resBook1.withQuiz, false);
  assert.equal(resBook1.styleOrigin.mode, 'style');
  assert.equal(resBook1.styleOrigin.styleId, sealedA.styleId);
  assert.equal(resBook1.styleRecipe.visualPolicy.illustrationSkill, 'image-ops');
  assert.deepEqual(resBook1.styleRecipe.recommendedComponents, ['flip-cards', 'decision-tree']);
  assert.deepEqual(resBook1.styleRecipe.referenceSkills, ['kami', 'image-ops']);
  assert.equal(inspectBook(book1Dir, { mode: 'source' }).ok, true);
  assert.equal(inspectBook(book1Dir, { mode: 'built', target: 'dev' }).ok, true);
  assert.equal(inspectBook(book1Dir, { mode: 'built', target: 'publish' }).ok, true);

  // 3. Evolve Book 1: add book-only rule, refine portable rule, mount before-after-slider, and add an assets/illustrations/ file
  const bookOnlyRel = 'rules/photo-book-only.md';
  fs.writeFileSync(path.join(book1Dir, 'references', bookOnlyRel), [
    '# 摄影入门本书专属规则',
    '',
    fence('kb-record', {
      protocolVersion: 1,
      id: 'rule.photo-book-only',
      kind: 'writing-style',
      styleScope: 'book-only',
      visibility: 'shareable',
      evidence: { status: 'documented', lastVerified: null },
      display: { title: '摄影入门章节硬约定', summary: '仅限摄影入门：第 4 章固定讲暗房冲洗，主标题必须聚焦 35mm 胶片。' }
    }),
    '',
    'BOOK_ONLY_LEAK_GUARD: 第 4 章固定讲暗房冲洗，全书只讨论 35mm 街拍胶片。',
    ''
  ].join('\n'));
  const idxPath = path.join(book1Dir, 'references/index.md');
  const idxRaw = fs.readFileSync(idxPath, 'utf8');
  const idxMatch = idxRaw.match(/```kb-index\n([\s\S]*?)\n```/);
  const idxObj = JSON.parse(idxMatch[1]);
  idxObj.entries.push({
    id: 'rule.photo-book-only',
    path: bookOnlyRel,
    groupIds: ['group.writing-style'],
    summary: '仅限摄影入门的章节约束',
    readWhen: ['修订摄影入门时']
  });
  fs.writeFileSync(idxPath, idxRaw.replace(idxMatch[0], fence('kb-index', idxObj)));

  const portablePath = path.join(book1Dir, 'references/rules/inherited-style-profile.md');
  fs.appendFileSync(portablePath, '\n3. 讲参数对比时先给同一场景的前后对比图。\n');

  const contentPath = path.join(book1Dir, 'data/content.js');
  fs.writeFileSync(
    contentPath,
    fs.readFileSync(contentPath, 'utf8').replace(
      '<div class="bk-grid-2">',
      '<div class="bk-lab" data-wk-comp="before-after-slider" data-wk-data-key="exposureCompare"></div><div class="bk-grid-2">'
    )
  );
  fs.mkdirSync(path.join(book1Dir, 'assets/illustrations'), { recursive: true });
  fs.writeFileSync(path.join(book1Dir, 'assets/illustrations/ch1.png'), 'fake-png');
  const manifestPath = path.join(book1Dir, 'book.build.json');
  const manifestObj = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  manifestObj.assets = [{ id: 'ch1', path: 'assets/illustrations/ch1.png' }];
  fs.writeFileSync(manifestPath, JSON.stringify(manifestObj, null, 2) + '\n');

  // 4. Draft Style B from Book 1 WITHOUT passing --parent
  const draftB = createStyleDraft({
    fromBook: book1Dir,
    slug: 'editorial-essay',
    opsRoot: tmpOps
  });
  assert.equal(draftB.ok, true);
  assert.equal(draftB.status, 'draft');
  assert.equal(draftB.parentStyleId, sealedA.styleId);
  assert.deepEqual(draftB.sourceBook.skippedBookOnlyRules, ['rule.photo-book-only']);
  assert.deepEqual(draftB.pendingTodos, []);

  // Draft B must NOT shadow frozen Style A when resolving slug 'editorial-essay'
  assert.equal(findStyle('editorial-essay', { opsRoot: tmpOps }).styleId, sealedA.styleId);

  const draftBContent = fs.readFileSync(draftB.draftPath, 'utf8');
  assert.ok(draftBContent.includes('讲参数对比时先给同一场景的前后对比图'));
  assert.ok(!draftBContent.includes('BOOK_ONLY_LEAK_GUARD'));

  // 5. Seal Draft B into frozen Style B
  const sealedB = sealStyleDraft({ draftPath: draftB.draftPath, opsRoot: tmpOps });
  assert.equal(sealedB.ok, true);
  assert.match(sealedB.styleId, /^WKP-[a-z0-9]{8}$/);
  assert.notEqual(sealedB.styleId, sealedA.styleId);
  assert.equal(sealedB.parentStyleId, sealedA.styleId);
  assert.equal(sealedB.version, '1.1.0');

  const loadedB = findStyle(sealedB.styleId, { opsRoot: tmpOps });
  assert.equal(loadedB.defaultTheme, 'oil-book-paper');
  assert.deepEqual(loadedB.recommendedModules, ['glossary', 'faq', 'memory-snapshot']);
  assert.deepEqual(loadedB.recommendedComponents, ['flip-cards', 'decision-tree', 'faq-accordion', 'before-after-slider']);
  assert.equal(loadedB.visualPolicy.illustrationSkill, 'image-ops');
  assert.equal(loadedB.visualPolicy.illustrationCadence, '每章 1-2 张编辑摄影风格主图');
  assert.deepEqual(loadedB.referenceSkills, ['kami', 'image-ops']);

  // 6. New book from B gets full evolved preferences; new book from A STILL gets exact original A!
  const book2Dir = path.join(tmpOps, 'wk-cooking-by-b');
  const resBook2 = await initBook({ targetDir: book2Dir, style: sealedB.styleId, opsRoot: tmpOps, title: '手冲咖啡指南', build: false });
  assert.deepEqual(resBook2.styleRecipe.recommendedComponents, ['flip-cards', 'decision-tree', 'faq-accordion', 'before-after-slider']);
  assert.equal(resBook2.styleRecipe.visualPolicy.illustrationSkill, 'image-ops');
  assert.ok(fs.readFileSync(path.join(book2Dir, 'references/rules/inherited-style-profile.md'), 'utf8').includes('先给同一场景的前后对比图'));

  const book3Dir = path.join(tmpOps, 'wk-music-by-a');
  const resBook3 = await initBook({ targetDir: book3Dir, style: sealedA.styleId, opsRoot: tmpOps, title: '古典乐赏析', build: false });
  assert.deepEqual(resBook3.styleRecipe.recommendedComponents, ['flip-cards', 'decision-tree']);
  assert.equal(resBook3.styleRecipe.visualPolicy.illustrationSkill, 'image-ops');
  assert.ok(!fs.readFileSync(path.join(book3Dir, 'references/rules/inherited-style-profile.md'), 'utf8').includes('先给同一场景的前后对比图'));

  // 7. Diff reports honest structural/provenance scope + lineage mismatch even when rules > 600 chars
  const diffBvsA = diffBookAgainstStyle({ book: book3Dir, style: sealedB.styleId, opsRoot: tmpOps });
  assert.equal(diffBvsA.checkScope, 'structural-and-provenance-only');
  assert.equal(diffBvsA.semanticReviewRequired, true);
  assert.ok(diffBvsA.structuralGaps.some((g) => g.kind === 'lineage'));
  assert.ok(!JSON.stringify(diffBvsA).includes('去学术腔大白话 + 先抛问题淘汰错解'));

  const diffAvsA = diffBookAgainstStyle({ book: book3Dir, style: sealedA.styleId, opsRoot: tmpOps });
  assert.equal(diffAvsA.semanticReviewRequired, true);
  assert.equal(diffAvsA.structuralGaps.some((g) => g.kind === 'lineage'), false);

  // 8. Tampering with a sealed WKP file is detected by verifyStyles & rejected by findStyle
  assert.equal(verifyStyles({ opsRoot: tmpOps }).ok, true);
  fs.appendFileSync(sealedB.filePath, '\n擅自篡改已冻结的风格正文。\n');
  assert.equal(verifyStyles({ opsRoot: tmpOps }).ok, false);
  assert.throws(() => findStyle(sealedB.styleId, { opsRoot: tmpOps }), (err) => err.code === 'style_tampered');
});

test('styles.mjs & init-book.mjs guard against legacy unclassified rule leakage, enforce draft seal gates, and replay --from-book --rev', async (t) => {
  const { createStyleDraft, sealStyleDraft, extractBookStyle } = await import(new URL('../scripts/styles.mjs', import.meta.url));
  const { initBook } = await import(new URL('../scripts/init-book.mjs', import.meta.url));

  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'wk-rev-scope-test-'));
  t.after(() => fs.rmSync(tmpRoot, { recursive: true, force: true }));

  const gitCommit = (dir, msg) => {
    execFileSync('git', ['-C', dir, 'add', '.']);
    execFileSync('git', ['-C', dir, '-c', 'user.name=Test', '-c', 'user.email=test@example.invalid', 'commit', '-qm', msg]);
    return execFileSync('git', ['-C', dir, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
  };

  // 1. Legacy book with unclassified writing-style rule containing book-specific subject requirements
  const legacyDir = path.join(tmpRoot, 'legacy-book');
  fs.mkdirSync(path.join(legacyDir, 'references/rules'), { recursive: true });
  fs.writeFileSync(path.join(legacyDir, 'references/rules/narrative.md'), [
    '# 旧书混写红线',
    fence('kb-record', {
      protocolVersion: 1,
      id: 'rule.legacy-mixed',
      kind: 'writing-style',
      visibility: 'shareable',
      evidence: { status: 'documented', lastVerified: null },
      display: { title: '旧书混写红线', summary: '包含具体题材的旧规则' }
    }),
    '全书主标题必须锚定跨引擎上下文交接，作者自研软件 Paws 统一留在第 4 课。'
  ].join('\n'));
  fs.writeFileSync(path.join(legacyDir, 'references/index.md'), '# Index\n' + fence('kb-index', {
    protocolVersion: 1,
    bookId: 'book.legacy',
    title: '旧书',
    version: 'v1.6',
    entries: [registration('rule.legacy-mixed', 'rules/narrative.md')],
    migrations: []
  }));

  // --from-book into unrelated topic MUST skip unclassified legacy rules by default
  const photoDir = path.join(tmpRoot, 'photo-from-legacy');
  const resFromLegacy = await initBook({ targetDir: photoDir, fromBook: legacyDir, title: '摄影入门', build: false });
  assert.equal(resFromLegacy.ok, true);
  assert.deepEqual(resFromLegacy.skippedRules.unclassified, ['rule.legacy-mixed']);
  assert.ok(resFromLegacy.warnings.length > 0);
  const photoRulesText = fs.readdirSync(path.join(photoDir, 'references/rules'))
    .map((f) => fs.readFileSync(path.join(photoDir, 'references/rules', f), 'utf8')).join('\n');
  assert.ok(!photoRulesText.includes('跨引擎上下文交接'));
  assert.ok(!photoRulesText.includes('Paws 统一留在第 4 课'));

  // draft from legacy book puts unclassified rules behind TODO gate & requires Few-shot Anchors before seal
  const legacyDraft = createStyleDraft({ fromBook: legacyDir, slug: 'from-legacy', opsRoot: tmpRoot });
  assert.ok(legacyDraft.pendingTodos.includes('decontextualize-rules'));
  assert.ok(legacyDraft.pendingTodos.includes('add-few-shot-anchors'));
  assert.throws(() => sealStyleDraft({ draftPath: legacyDraft.draftPath, opsRoot: tmpRoot }), (err) => err.code === 'draft_incomplete');

  // Remove TODOs without adding real Few-shot Anchors -> rejected with missing_few_shot_anchors
  const noTodo = fs.readFileSync(legacyDraft.draftPath, 'utf8').replace(/<!--\s*WK_DRAFT_TODO:[^>]+-->/g, '');
  fs.writeFileSync(legacyDraft.draftPath, noTodo);
  assert.throws(() => sealStyleDraft({ draftPath: legacyDraft.draftPath, opsRoot: tmpRoot }), (err) => err.code === 'missing_few_shot_anchors');

  // Add real anchor & clean rules -> seal succeeds
  fs.appendFileSync(legacyDraft.draftPath, '\n> 先用一段人人经历过的具体场景把问题立住，再淘汰直觉错解，读者自然跟着往下走。\n');
  const sealedLegacy = sealStyleDraft({ draftPath: legacyDraft.draftPath, opsRoot: tmpRoot });
  assert.equal(sealedLegacy.ok, true);
  assert.match(sealedLegacy.styleId, /^WKP-[a-z0-9]{8}$/);

  // 2. --from-book --rev <git-commit> reads exact historical revision, unaffected by later commits or dirty edits
  const gitBookDir = path.join(tmpRoot, 'git-book');
  await initBook({ targetDir: gitBookDir, style: 'WKP-ex01wk8a', bookId: 'book.versioned', title: '可回溯版本书', build: false });
  execFileSync('git', ['init', '-q', gitBookDir]);
  const ruleFile = path.join(gitBookDir, 'references/rules/inherited-style-profile.md');
  fs.appendFileSync(ruleFile, '\nREV1_MARKER: 保持简明案例先行。\n');
  const rev1 = gitCommit(gitBookDir, 'v1 style');

  fs.writeFileSync(ruleFile, fs.readFileSync(ruleFile, 'utf8').replace('REV1_MARKER: 保持简明案例先行。', 'REV2_MARKER: 改成学术综述长文。'));
  const rev2 = gitCommit(gitBookDir, 'v2 style');
  fs.appendFileSync(ruleFile, '\nDIRTY_UNCOMMITTED_MARKER\n');

  const extractedRev1 = extractBookStyle(gitBookDir, { rev: rev1 });
  assert.equal(extractedRev1.sourceMode, 'git-rev');
  assert.equal(extractedRev1.sourceGitRev, rev1);
  assert.ok(extractedRev1.portableRules[0].markdownBody.includes('REV1_MARKER'));
  assert.ok(!extractedRev1.portableRules[0].markdownBody.includes('REV2_MARKER'));
  assert.ok(!extractedRev1.portableRules[0].markdownBody.includes('DIRTY_UNCOMMITTED_MARKER'));

  const childFromRev1 = path.join(tmpRoot, 'child-from-rev1');
  const resRev1 = await initBook({ targetDir: childFromRev1, fromBook: gitBookDir, rev: rev1, title: '复用 rev1 的新书', build: true });
  assert.equal(resRev1.styleOrigin.mode, 'book');
  assert.equal(resRev1.styleOrigin.sourceMode, 'git-rev');
  assert.equal(resRev1.styleOrigin.sourceGitRev, rev1);
  const childRuleText = fs.readFileSync(path.join(childFromRev1, 'references/rules/inherited-style-profile.md'), 'utf8');
  assert.ok(childRuleText.includes('REV1_MARKER'));
  assert.ok(!childRuleText.includes('REV2_MARKER'));
  assert.equal(inspectBook(childFromRev1, { mode: 'built', target: 'publish' }).ok, true);

  const extractedHead = extractBookStyle(gitBookDir);
  assert.equal(extractedHead.sourceMode, 'working-tree');
  assert.equal(extractedHead.sourceGitRev, rev2);
  assert.equal(extractedHead.workingTreeDirty, true);
  assert.ok(extractedHead.portableRules[0].markdownBody.includes('DIRTY_UNCOMMITTED_MARKER'));
});

test('v0.5.0 components kit exposes full interactive suite, supports mp4 MIME in build.mjs, and builds valid offline playground', async (t) => {
  const engineDir = fileURLToPath(new URL('../assets/engine/', import.meta.url));
  const compJs = fs.readFileSync(path.join(engineDir, 'components.js'), 'utf8');
  const buildMjs = fs.readFileSync(path.join(engineDir, 'build.mjs'), 'utf8');
  assert.ok(buildMjs.includes("'.mp4'") && buildMjs.includes('video/mp4'));

  const sandbox = { window: {} };
  sandbox.window.window = sandbox.window;
  vm.runInNewContext(compJs, sandbox);
  const kit = sandbox.window.WK_COMPONENTS;
  assert.equal(kit.version, '0.5.0');
  for (const fn of [
    'initFaqAccordion', 'initSelfTest', 'initInteractiveDemo', 'initScenarioSwitcher',
    'initXrayCompare', 'initProgressiveViewer', 'initSearchableTrace', 'initVideoShowcase',
    'initCardGrid', 'initFlipCards', 'initStepper', 'initDecisionTree', 'initBeforeAfterSlider'
  ]) {
    assert.equal(typeof kit[fn], 'function', `Expected WK_COMPONENTS.${fn}`);
  }

  const { buildPlayground } = await import(new URL('../scripts/build-playground.mjs', import.meta.url));
  const { inspectHtml } = await import(new URL('../scripts/records.mjs', import.meta.url));
  const tmpOut = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'wk-pg-')), 'playground.html');
  t.after(() => fs.rmSync(path.dirname(tmpOut), { recursive: true, force: true }));
  const pg = buildPlayground({ output: tmpOut });
  assert.equal(pg.ok, true);
  const html = fs.readFileSync(tmpOut, 'utf8');
  const check = inspectHtml(html, { label: 'Playground HTML', strict: true, target: 'publish' });
  assert.deepEqual(check.issues, []);
});

test('validate-book enforces hero cover image presence, valid heroImage refs, and blocks .wk-hero-bg !important override', async (t) => {
  const { initBook } = await import(new URL('../scripts/init-book.mjs', import.meta.url));
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'wk-hero-check-'));
  t.after(() => fs.rmSync(tmpRoot, { recursive: true, force: true }));

  const bookDir = path.join(tmpRoot, 'hero-book');
  const res = await initBook({
    targetDir: bookDir,
    theme: 'jacky-blog-book',
    bookId: 'book.hero-check',
    title: '头图校验测试书',
    build: true
  });
  assert.equal(res.ok, true);

  // 1. Freshly scaffolded jacky-blog-book ships bundled oil-painting fallback heroes and passes
  const manifestPath = path.join(bookDir, 'book.build.json');
  const origManifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  assert.ok(origManifest.assets.some((a) => a.id.startsWith('hero-oil-')), 'Expected bundled hero-oil-* fallback assets');
  const cleanCheck = inspectBook(bookDir, { mode: 'source' });
  assert.equal(cleanCheck.ok, true, JSON.stringify(cleanCheck.issues));

  // 2. Removing all hero assets from a hero-banner book must fail with hero-missing
  const noHeroManifest = { ...origManifest, assets: [] };
  fs.writeFileSync(manifestPath, JSON.stringify(noHeroManifest, null, 2) + '\n');
  const missingHeroCheck = inspectBook(bookDir, { mode: 'source' });
  assert.equal(missingHeroCheck.ok, false);
  assert.ok(missingHeroCheck.issues.some((i) => i.code === 'hero-missing'));

  // Restore manifest
  fs.writeFileSync(manifestPath, JSON.stringify(origManifest, null, 2) + '\n');

  // 3. Overriding .wk-hero-bg background with !important in book.css must fail with hero-bg-override
  const bookCssPath = path.join(bookDir, 'source/book.css');
  const origCss = fs.readFileSync(bookCssPath, 'utf8');
  fs.writeFileSync(bookCssPath, origCss + '\n.wk-hero-bg { background: linear-gradient(135deg, #000, #111) !important; }\n');
  const overrideCheck = inspectBook(bookDir, { mode: 'source' });
  assert.equal(overrideCheck.ok, false);
  assert.ok(overrideCheck.issues.some((i) => i.code === 'hero-bg-override'));
  fs.writeFileSync(bookCssPath, origCss);

  // 4. Referencing an unregistered heroImage in data/content.js must fail with hero-asset-missing
  const contentPath = path.join(bookDir, 'data/content.js');
  const origContent = fs.readFileSync(contentPath, 'utf8');
  fs.writeFileSync(contentPath, origContent.replace("id: 'page.intro',", "id: 'page.intro',\n        heroImage: 'hero-nonexistent',"));
  const badRefCheck = inspectBook(bookDir, { mode: 'source' });
  assert.equal(badRefCheck.ok, false);
  assert.ok(badRefCheck.issues.some((i) => i.code === 'hero-asset-missing'));
  fs.writeFileSync(contentPath, origContent);
});

test('all web-knowledge CLI scripts execute cleanly through a symlinked skill directory', (t) => {
  const f = fixture(t);
  const skillRoot = fileURLToPath(new URL('..', import.meta.url));
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'wk-symlink-dir-'));
  t.after(() => fs.rmSync(tmpDir, { recursive: true, force: true }));

  const linkedSkill = path.join(tmpDir, 'web-knowledge-link');
  fs.symlinkSync(skillRoot, linkedSkill, 'dir');
  const runLinked = (scriptName, args) => {
    const res = spawnSync(process.execPath, [path.join(linkedSkill, 'scripts', scriptName), ...args], { encoding: 'utf8' });
    assert.equal(res.status, 0, `${scriptName} failed: ${res.stderr}`);
    assert.ok(res.stdout.trim().length > 0, `${scriptName} silently exited without stdout`);
    return res.stdout;
  };

  const snap = JSON.parse(runLinked('snapshot.mjs', [f.root, '--json']));
  assert.equal(snap.ok, true);

  const val = JSON.parse(runLinked('validate-book.mjs', [f.root, '--mode', 'source', '--json']));
  assert.equal(val.ok, true);

  const themes = JSON.parse(runLinked('init-book.mjs', ['--list-themes', '--json']));
  assert.equal(themes.ok, true);
  assert.ok(themes.themes.length >= 2);

  const stylesList = JSON.parse(runLinked('styles.mjs', ['list', '--json']));
  assert.equal(stylesList.ok, true);
  assert.ok(stylesList.styles.some((s) => s.styleId === 'WKP-ex01wk8a'));

  const pgOut = path.join(tmpDir, 'playground-via-symlink.html');
  const pg = JSON.parse(runLinked('build-playground.mjs', ['--output', pgOut, '--json']));
  assert.equal(pg.ok, true);
  assert.ok(fs.existsSync(pgOut));
});

test('golden inline interactive SVG diagram template is self-contained, parses cleanly, and uses --svg-* CSS tokens', async () => {
  const { inspectHtml } = await import(new URL('../scripts/records.mjs', import.meta.url));
  const templatePath = fileURLToPath(new URL('../references/diagram-template.html', import.meta.url));
  assert.ok(fs.existsSync(templatePath), 'Expected references/diagram-template.html');
  const html = fs.readFileSync(templatePath, 'utf8');

  const check = inspectHtml(html, { label: 'Golden Diagram Template', strict: true, target: 'publish' });
  const nonBookAnchorIssues = check.issues.filter((i) => i.code !== 'data-anchors');
  assert.deepEqual(nonBookAnchorIssues, []);

  assert.match(html, /html\[data-theme="light"\]/);
  assert.match(html, /html\[data-theme="dark"\]/);
  assert.match(html, /--svg-stage-bg:/);
  assert.match(html, /scroll-margin-top:/);
  assert.match(html, /prefers-reduced-motion:\s*reduce/);
  assert.ok(!/<marker[^>]*>[\s\S]*?fill="#/i.test(html), 'SVG marker paths must use --svg-* CSS variables rather than hardcoded hex fills');

  const scriptMatch = html.match(/<script>([\s\S]*?)<\/script>/);
  assert.ok(scriptMatch, 'Expected inline <script> block in diagram-template.html');
  new vm.Script(scriptMatch[1], { filename: 'diagram-template.html' });
});
