import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { listProjects, showProject, registerProject, inspectGit, RegistryError } from '../scripts/projects.mjs';

const FENCE = String.fromCharCode(96).repeat(3);
const sourceRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const script = path.join(sourceRoot, 'scripts/projects.mjs');
function fixture() {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'wk-registry-test-'));
  const root = path.join(temp, 'ops');
  fs.mkdirSync(root);
  const book = (name, id = 'book.' + name, indexPath = 'references/index.md') => {
    const location = path.join(temp, name);
    fs.mkdirSync(path.dirname(path.join(location, indexPath)), { recursive: true });
    execFileSync('git', ['init', '-q', location]);
    const record = { protocolVersion: 1, bookId: id, version: 'v1.0', title: 'Book ' + name, bookTypes: ['思考类'], entries: [] };
    fs.writeFileSync(path.join(location, indexPath), '# Memory\n\n' + FENCE + 'kb-index\n' + JSON.stringify(record) + '\n' + FENCE + '\n');
    return location;
  };
  return { temp, root, book, close: () => fs.rmSync(temp, { recursive: true, force: true }) };
}
function run(body) {
  const f = fixture();
  try { body(f); } finally { f.close(); }
}
function throwsCode(body, code) {
  assert.throws(body, error => error instanceof RegistryError && error.code === code);
}

test('empty list is read-only and does not make an archive', () => run(f => {
  assert.deepEqual(listProjects({ root: f.root }), []);
  assert.equal(fs.existsSync(path.join(f.root, 'projects')), false);
}));

test('register discovers actual book identity and creates ignored-style private archives lazily', () => run(f => {
  const book = f.book('first');
  const result = registerProject({ root: f.root, project: 'first', book });
  assert.equal(result.changed, true);
  assert.equal(result.project.bookId, 'book.first');
  assert.equal(result.project.repoPath, fs.realpathSync(book));
  assert.equal(result.project.observedGit.head, null);
  assert.deepEqual(result.project.bookTypes, ['思考类']);
  assert.match(fs.readFileSync(path.join(f.root, 'projects/index.md'), 'utf8'), /first\/index\.md/);
  assert.equal(listProjects({ root: f.root }).length, 1);
}));

test('unchanged registration is byte-idempotent and preserves project and root Markdown', () => run(f => {
  const book = f.book('first');
  registerProject({ root: f.root, project: 'first', book });
  const file = path.join(f.root, 'projects/first/index.md');
  const nav = path.join(f.root, 'projects/index.md');
  fs.appendFileSync(file, '\n## 实际复盘\n保留用户正文。\n');
  fs.appendFileSync(nav, '\n自定义导航说明。\n');
  const before = fs.readFileSync(file, 'utf8');
  const navBefore = fs.readFileSync(nav, 'utf8');
  const result = registerProject({ root: f.root, project: 'first', book });
  assert.equal(result.changed, false);
  assert.equal(fs.readFileSync(file, 'utf8'), before);
  assert.equal(fs.readFileSync(nav, 'utf8'), navBefore);
}));

test('metadata update changes owned block but keeps human notes', () => run(f => {
  const book = f.book('first');
  registerProject({ root: f.root, project: 'first', book });
  const file = path.join(f.root, 'projects/first/index.md');
  fs.appendFileSync(file, '\n独有说明不能被改写。\n');
  const result = registerProject({ root: f.root, project: 'first', book, title: '新的标题', types: ['技术类', '思考类'] });
  assert.equal(result.project.title, '新的标题');
  assert.deepEqual(result.project.bookTypes, ['技术类', '思考类']);
  assert.match(fs.readFileSync(file, 'utf8'), /独有说明不能被改写。/);
  assert.match(fs.readFileSync(path.join(f.root, 'projects/index.md'), 'utf8'), /新的标题/);
}));

test('same project cannot be redirected to another book', () => run(f => {
  const first = f.book('first');
  const other = f.book('other');
  registerProject({ root: f.root, project: 'first', book: first });
  throwsCode(() => registerProject({ root: f.root, project: 'first', book: other }), 'project_identity_conflict');
  assert.equal(showProject({ root: f.root, project: 'first' }).project.bookId, 'book.first');
}));

test('same identity cannot be registered under a second project key', () => run(f => {
  const first = f.book('first', 'shared-book');
  const copy = f.book('copy', 'shared-book');
  registerProject({ root: f.root, project: 'first', book: first });
  throwsCode(() => registerProject({ root: f.root, project: 'copy', book: copy }), 'duplicate_book');
}));

test('intentional relocation requires a flag and preserves identity', () => run(f => {
  const first = f.book('first', 'shared-book');
  const moved = f.book('moved', 'shared-book');
  registerProject({ root: f.root, project: 'first', book: first });
  throwsCode(() => registerProject({ root: f.root, project: 'first', book: moved }), 'relocation_requires_flag');
  const result = registerProject({ root: f.root, project: 'first', book: moved, relocate: true });
  assert.equal(result.project.bookId, 'shared-book');
  assert.equal(result.project.repoPath, fs.realpathSync(moved));
}));

test('manifest can point to a custom actual reference index', () => run(f => {
  const book = f.book('first', 'book.custom', 'memory/start.md');
  fs.writeFileSync(path.join(book, 'book.build.json'), JSON.stringify({ referencesIndex: 'memory/start.md' }));
  const result = registerProject({ root: f.root, project: 'first', book });
  assert.equal(result.project.referencesIndex, 'memory/start.md');
}));

test('project traversal and escaping reference indexes are refused before writes', () => run(f => {
  const book = f.book('first');
  throwsCode(() => registerProject({ root: f.root, project: '../escape', book }), 'invalid_project');
  throwsCode(() => registerProject({ root: f.root, project: 'first', book, referencesIndex: '../outside.md' }), 'unsafe_book_path');
  assert.equal(fs.existsSync(path.join(f.root, 'projects')), false);
}));

test('a symlink to a reference outside the book is refused', () => run(f => {
  const book = f.book('first');
  const outside = path.join(f.temp, 'outside.md');
  fs.writeFileSync(outside, 'private');
  fs.symlinkSync(outside, path.join(book, 'references/escape.md'));
  throwsCode(() => registerProject({ root: f.root, project: 'first', book, referencesIndex: 'references/escape.md' }), 'unsafe_book_path');
}));

test('archive symlink cannot redirect private writes outside its root', () => run(f => {
  const book = f.book('first');
  const outside = path.join(f.temp, 'outside');
  fs.mkdirSync(outside);
  fs.symlinkSync(outside, path.join(f.root, 'projects'));
  throwsCode(() => registerProject({ root: f.root, project: 'first', book }), 'unsafe_archive_path');
  assert.deepEqual(fs.readdirSync(outside), []);
}));

test('a nested directory in a parent Git repository is not an independent book', () => run(f => {
  const parent = f.book('parent');
  const nested = path.join(parent, 'nested');
  fs.mkdirSync(path.join(nested, 'references'), { recursive: true });
  fs.copyFileSync(path.join(parent, 'references/index.md'), path.join(nested, 'references/index.md'));
  throwsCode(() => registerProject({ root: f.root, project: 'nested', book: nested }), 'invalid_git_repository');
}));

test('show observes live Git without overwriting a prior observation', () => run(f => {
  const book = f.book('first');
  execFileSync('git', ['-C', book, 'add', '.']);
  execFileSync('git', ['-C', book, '-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.invalid', 'commit', '-qm', 'initial']);
  registerProject({ root: f.root, project: 'first', book });
  const file = path.join(f.root, 'projects/first/index.md');
  const before = fs.readFileSync(file, 'utf8');
  fs.appendFileSync(path.join(book, 'references/index.md'), '\nChanged content.\n');
  const result = showProject({ root: f.root, project: 'first' });
  assert.equal(result.project.observedGit.unstaged, 0);
  assert.equal(result.liveGit.unstaged, 1);
  assert.equal(result.liveGit.staged, 0);
  assert.equal(fs.readFileSync(file, 'utf8'), before);
}));

test('show keeps registration when engineering is unavailable', () => run(f => {
  const book = f.book('first');
  registerProject({ root: f.root, project: 'first', book });
  fs.renameSync(book, path.join(f.temp, 'temporarily-moved'));
  assert.equal(showProject({ root: f.root, project: 'first' }).liveGit.available, false);
  assert.equal(listProjects({ root: f.root }).length, 1);
}));

test('private project archives are Git ignored by the Skill rules', () => run(f => {
  execFileSync('git', ['init', '-q', f.root]);
  fs.copyFileSync(path.join(sourceRoot, '.gitignore'), path.join(f.root, '.gitignore'));
  const book = f.book('first');
  registerProject({ root: f.root, project: 'first', book });
  const ignored = execFileSync('git', ['-C', f.root, 'check-ignore', 'projects/index.md', 'projects/first/index.md'], { encoding: 'utf8' });
  assert.match(ignored, /projects\/index\.md/);
  assert.match(ignored, /projects\/first\/index\.md/);
}));

test('CLI can run through a symlink without silently skipping main', () => run(f => {
  const link = path.join(f.temp, 'registry.mjs');
  fs.symlinkSync(script, link);
  const result = spawnSync(process.execPath, [link, 'list', '--root', f.root, '--json'], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(JSON.parse(result.stdout), { ok: true, projects: [] });
}));

test('CLI executes cleanly through a symlinked skill directory without silently skipping main', () => run(f => {
  const dirLink = path.join(f.temp, 'web-knowledge-ops-link');
  fs.symlinkSync(sourceRoot, dirLink, 'dir');
  const linkedScript = path.join(dirLink, 'scripts', 'projects.mjs');
  const listRes = spawnSync(process.execPath, [linkedScript, 'list', '--root', f.root, '--json'], { encoding: 'utf8' });
  assert.equal(listRes.status, 0, listRes.stderr);
  assert.deepEqual(JSON.parse(listRes.stdout), { ok: true, projects: [] });
  const helpRes = spawnSync(process.execPath, [linkedScript, '--help'], { encoding: 'utf8' });
  assert.equal(helpRes.status, 0, helpRes.stderr);
  assert.match(helpRes.stdout, /Commands:/);
}));

test('register captures optional styleOrigin and styles/ (including drafts/) is git-ignored', () => run(f => {
  execFileSync('git', ['init', '-q', f.root]);
  fs.copyFileSync(path.join(sourceRoot, '.gitignore'), path.join(f.root, '.gitignore'));
  const book = f.book('styled', 'book.styled');
  fs.writeFileSync(path.join(book, 'book.build.json'), JSON.stringify({
    referencesIndex: 'references/index.md',
    styleOrigin: { mode: 'style', styleId: 'WKP-ex01wk8a', styleSlug: 'jacky-explainer' }
  }));
  const reg = registerProject({ root: f.root, project: 'styled', book });
  assert.equal(reg.project.styleOrigin.styleId, 'WKP-ex01wk8a');
  assert.equal(reg.project.bookStyleId, undefined);
  const found = showProject({ root: f.root, project: 'styled' });
  assert.equal(found.project.styleOrigin.styleId, 'WKP-ex01wk8a');
  const ignored = execFileSync('git', ['-C', f.root, 'check-ignore', 'styles/custom--wkp-12345678.md', 'styles/drafts/custom--draft-12345678.md'], { encoding: 'utf8' });
  assert.match(ignored, /styles\/custom--wkp-12345678\.md/);
  assert.match(ignored, /styles\/drafts\/custom--draft-12345678\.md/);
}));
