#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';

const FENCE = String.fromCharCode(96).repeat(3);
const NAV_START = '<!-- WK_PROJECT_NAV_START -->';
const NAV_END = '<!-- WK_PROJECT_NAV_END -->';
const PROJECT_KEY = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const DEFAULT_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export class RegistryError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'RegistryError';
    this.code = code;
  }
}
const fail = (code, message) => { throw new RegistryError(code, message); };
const exists = target => fs.existsSync(target) || (() => { try { fs.lstatSync(target); return true; } catch { return false; } })();

function within(root, target) {
  const relative = path.relative(root, target);
  return relative === '' || (!path.isAbsolute(relative) && relative !== '..' && !relative.startsWith('..' + path.sep));
}
function text(value, label, limit = 300) {
  if (typeof value !== 'string' || !value.trim() || value.length > limit || /[\u0000-\u001f\u007f]/u.test(value)) {
    fail('invalid_value', label + ' must be a non-empty single-line string');
  }
  return value.trim();
}
function projectKey(value) {
  const key = text(value, 'project', 80);
  if (!PROJECT_KEY.test(key)) fail('invalid_project', 'project must use lowercase letters, digits and hyphens');
  return key;
}
function rootPath(value) {
  const result = fs.realpathSync(value || DEFAULT_ROOT);
  if (!fs.statSync(result).isDirectory()) fail('invalid_root', 'OPS root must be an existing directory');
  return result;
}
function assertLocalNode(target, base, directory = false) {
  const stat = fs.lstatSync(target);
  if (stat.isSymbolicLink() || (directory ? !stat.isDirectory() : !stat.isFile())) {
    fail('unsafe_archive_path', 'archive node must be a real ' + (directory ? 'directory' : 'file'));
  }
  if (!within(base, fs.realpathSync(target))) fail('unsafe_archive_path', 'archive path escaped its root');
}
function fenced(markdown, label) {
  const pattern = new RegExp('^' + FENCE + label + '[ \\t]*\\r?\\n([\\s\\S]*?)^' + FENCE + '[ \\t]*\\r?$', 'gm');
  const matches = [...markdown.matchAll(pattern)];
  if (matches.length !== 1) fail('invalid_record', 'expected exactly one ' + label + ' JSON block');
  let data;
  try { data = JSON.parse(matches[0][1]); } catch { fail('invalid_record', label + ' is not valid JSON'); }
  if (!data || typeof data !== 'object' || Array.isArray(data)) fail('invalid_record', label + ' must be an object');
  return { data, start: matches[0].index, end: matches[0].index + matches[0][0].length };
}
function block(label, data) {
  return FENCE + label + '\n' + JSON.stringify(data, null, 2) + '\n' + FENCE;
}
function replaceBlock(markdown, label, data) {
  const record = fenced(markdown, label);
  return markdown.slice(0, record.start) + block(label, data) + markdown.slice(record.end);
}
function git(repo, args, optional = false) {
  try {
    const output = execFileSync('git', ['-C', repo, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 8 * 1024 * 1024 });
    return args[0] === 'status' ? output : output.trim();
  } catch {
    if (optional) return null;
    fail('invalid_git_repository', 'book must be an accessible independent Git repository');
  }
}
function commonGit(repo) {
  const common = git(repo, ['rev-parse', '--path-format=absolute', '--git-common-dir'], true);
  return common && exists(common) ? fs.realpathSync(common) : null;
}
export function inspectGit(repo) {
  let real;
  try { real = fs.realpathSync(repo); } catch { return { available: false, reason: 'repository-unavailable' }; }
  const top = git(real, ['rev-parse', '--show-toplevel'], true);
  if (!top || fs.realpathSync(top) !== real) return { available: false, reason: 'not-independent-git-root' };
  const head = git(real, ['rev-parse', '--verify', 'HEAD'], true);
  const branch = git(real, ['symbolic-ref', '--short', 'HEAD'], true);
  const status = git(real, ['status', '--porcelain=v1', '-z']);
  const tokens = status ? status.split('\0').filter(Boolean) : [];
  const rows = [];
  for (let i = 0; i < tokens.length; i++) {
    const row = tokens[i];
    rows.push(row);
    if (/[RC]/.test(row.slice(0, 2))) i++;
  }
  return {
    available: true,
    head,
    branch,
    staged: rows.filter(row => row[0] !== ' ' && row[0] !== '?').length,
    unstaged: rows.filter(row => row[1] !== ' ' && row[1] !== '?').length,
    untracked: rows.filter(row => row.startsWith('??')).length,
  };
}
function relativeInput(book, requested, label) {
  if (typeof requested !== 'string' || !requested || path.isAbsolute(requested) || requested.includes('\\') || requested.split('/').includes('..')) {
    fail('unsafe_book_path', label + ' must be a confined relative path');
  }
  const target = path.resolve(book, requested);
  let real;
  try { real = fs.realpathSync(target); } catch { fail('missing_book_input', label + ' does not exist'); }
  if (!within(book, real) || !fs.statSync(real).isFile()) fail('unsafe_book_path', label + ' escaped the book');
  return { real, relative: path.relative(book, real).split(path.sep).join('/') };
}
export function readBook(bookPath, requestedIndex) {
  let book;
  try { book = fs.realpathSync(bookPath); } catch { fail('missing_book', 'book directory does not exist'); }
  if (!fs.statSync(book).isDirectory()) fail('missing_book', 'book must be a directory');
  let indexPath = requestedIndex;
  let publishOutput = null;
  let manifestStyleOrigin = null;
  if (exists(path.join(book, 'book.build.json'))) {
    const manifest = relativeInput(book, 'book.build.json', 'build manifest');
    let data;
    try { data = JSON.parse(fs.readFileSync(manifest.real, 'utf8')); } catch { fail('invalid_manifest', 'book.build.json is not valid JSON'); }
    if (!data || typeof data !== 'object' || Array.isArray(data)) fail('invalid_manifest', 'book.build.json must be an object');
    if (!indexPath) indexPath = data.referencesIndex;
    if (typeof data.publishOutput === 'string' && data.publishOutput.trim()) publishOutput = data.publishOutput.trim();
    if (data.styleOrigin && typeof data.styleOrigin === 'object' && !Array.isArray(data.styleOrigin)) manifestStyleOrigin = data.styleOrigin;
  }
  const entry = relativeInput(book, indexPath || 'references/index.md', 'references index');
  const data = fenced(fs.readFileSync(entry.real, 'utf8'), 'kb-index').data;
  if (data.protocolVersion !== 1) fail('unsupported_protocol', 'unsupported kb-index protocolVersion');
  const bookId = text(data.bookId, 'bookId');
  const version = text(data.version, 'version');
  const title = data.title === undefined ? bookId : text(data.title, 'title');
  const bookTypes = normalizeTypes(data.bookTypes || []);
  const styleOrigin = manifestStyleOrigin || (data.styleOrigin && typeof data.styleOrigin === 'object' && !Array.isArray(data.styleOrigin) ? data.styleOrigin : null);
  return { book, bookId, bookVersion: version, title, bookTypes, referencesIndex: entry.relative, publishOutput, styleOrigin };
}
function normalizeTypes(values) {
  if (!Array.isArray(values)) fail('invalid_value', 'bookTypes must be an array');
  return [...new Set(values.map(value => text(value, 'book type', 120)))];
}
function archiveRecords(root) {
  const archive = path.join(root, 'projects');
  if (!exists(archive)) return { archive, records: [] };
  assertLocalNode(archive, root, true);
  const records = [];
  for (const entry of fs.readdirSync(archive, { withFileTypes: true })) {
    if (entry.isSymbolicLink()) fail('unsafe_archive_path', 'projects cannot contain symlink entries');
    if (!entry.isDirectory() || !PROJECT_KEY.test(entry.name)) continue;
    const folder = path.join(archive, entry.name);
    const file = path.join(folder, 'index.md');
    if (!exists(file)) continue;
    assertLocalNode(folder, archive, true);
    assertLocalNode(file, archive);
    const markdown = fs.readFileSync(file, 'utf8');
    const data = fenced(markdown, 'wk-project').data;
    if (data.schemaVersion !== 1 || data.project !== entry.name) fail('invalid_record', 'project metadata identity does not match its directory');
    text(data.bookId, 'registered bookId');
    text(data.repoPath, 'registered repoPath', 8000);
    records.push({ ...data, archivePath: folder, metadataFile: file });
  }
  records.sort((a, b) => a.project.localeCompare(b.project));
  return { archive, records };
}
export function listProjects(options = {}) {
  const root = rootPath(options.root);
  return archiveRecords(root).records.map(record => ({
    project: record.project,
    bookId: record.bookId,
    title: record.title,
    bookTypes: record.bookTypes,
    repoPath: record.repoPath,
    bookVersion: record.bookVersion,
    ...(record.styleOrigin ? { styleOrigin: record.styleOrigin } : {}),
    metadataFile: record.metadataFile,
  }));
}
export function showProject(options = {}) {
  const root = rootPath(options.root);
  const key = projectKey(options.project);
  const record = archiveRecords(root).records.find(item => item.project === key);
  if (!record) fail('project_not_found', 'project is not registered: ' + key);
  return { project: record, liveGit: inspectGit(record.repoPath) };
}
function markdownTitle(value) {
  return value.replace(/\\/g, '\\\\').replace(/([\[\]])/g, '\\$1').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
function navigation(records) {
  return NAV_START + '\n' + records.map(record => '- [' + markdownTitle(record.title) + '](' + record.project + '/index.md)').join('\n') + '\n' + NAV_END;
}
function updateNavigation(existing, records) {
  const start = existing.indexOf(NAV_START);
  const end = existing.indexOf(NAV_END);
  if (start < 0 && end < 0) return existing.trimEnd() + '\n\n' + navigation(records) + '\n';
  if (start < 0 || end < start || existing.indexOf(NAV_START, start + NAV_START.length) >= 0 || existing.indexOf(NAV_END, end + NAV_END.length) >= 0) {
    fail('invalid_navigation', 'project navigation markers are incomplete or duplicated');
  }
  return existing.slice(0, start) + navigation(records) + existing.slice(end + NAV_END.length);
}
function atomicWrite(file, content, base) {
  if (exists(file)) assertLocalNode(file, base);
  const temp = file + '.tmp-' + randomUUID();
  try {
    fs.writeFileSync(temp, content, { flag: 'wx', mode: 0o600 });
    fs.renameSync(temp, file);
  } finally {
    try { fs.unlinkSync(temp); } catch {}
  }
}
export function registerProject(options = {}) {
  const root = rootPath(options.root);
  const key = projectKey(options.project);
  const book = readBook(options.book, options.referencesIndex);
  if (within(root, book.book) || within(book.book, root)) fail('invalid_book_location', 'book engineering must be separate from the OPS source and archives');
  const liveGit = inspectGit(book.book);
  if (!liveGit.available) fail('invalid_git_repository', 'book path must be its own Git top-level');
  const bookCommon = commonGit(book.book);
  const opsCommon = commonGit(root);
  if (bookCommon && opsCommon && bookCommon === opsCommon) fail('shared_git_repository', 'book must not share the OPS Git repository');
  const { archive, records } = archiveRecords(root);
  const old = records.find(record => record.project === key);
  for (const record of records) {
    if (record.project !== key && (record.bookId === book.bookId || record.repoPath === book.book)) {
      fail('duplicate_book', 'book is already registered as project ' + record.project);
    }
  }
  if (old && old.bookId !== book.bookId) fail('project_identity_conflict', 'project key already belongs to another book');
  if (old && old.repoPath !== book.book && !options.relocate) fail('relocation_requires_flag', 'use --relocate for an intentional engineering path change');
  const title = options.title === undefined ? (old?.title || book.title) : text(options.title, 'title');
  const bookTypes = options.types === undefined ? (old?.bookTypes || book.bookTypes) : normalizeTypes(options.types);
  const core = {
    schemaVersion: 1,
    project: key,
    bookId: book.bookId,
    title,
    bookTypes,
    repoPath: book.book,
    referencesIndex: book.referencesIndex,
    ...(book.publishOutput ? { publishOutput: book.publishOutput } : {}),
    ...(book.styleOrigin ? { styleOrigin: book.styleOrigin } : {}),
    bookVersion: book.bookVersion,
    observedGit: liveGit,
  };
  const oldCore = old && Object.fromEntries(Object.keys(core).map(field => [field, old[field]]));
  const changed = !old || JSON.stringify(oldCore) !== JSON.stringify(core);
  const metadata = changed ? { ...core, updatedAt: new Date().toISOString() } : { ...core, updatedAt: old.updatedAt };
  const folder = path.join(archive, key);
  const file = path.join(folder, 'index.md');
  if (exists(folder)) {
    assertLocalNode(folder, root, true);
    if (!old) fail('unowned_project_directory', 'target directory exists without an owned project index');
  }
  const oldMarkdown = old ? fs.readFileSync(file, 'utf8') : '# ' + markdownTitle(title) + '\n\n' + block('wk-project', metadata) + '\n\n## 背景与目标\n\n## 接续入口\n\n工程与书内 references 是内容的唯一来源；实际过程、报告与证据按需链接。\n';
  const newMarkdown = old ? replaceBlock(oldMarkdown, 'wk-project', metadata) : oldMarkdown;
  const rootIndex = path.join(archive, 'index.md');
  if (exists(rootIndex)) assertLocalNode(rootIndex, root);
  const oldNav = exists(rootIndex) ? fs.readFileSync(rootIndex, 'utf8') : '# 知识书工程\n\n本页导航从实际项目入口派生；项目正文和工程源码不复制到此。\n';
  const nextRecords = records.filter(record => record.project !== key).concat(metadata).sort((a, b) => a.project.localeCompare(b.project));
  const newNav = updateNavigation(oldNav, nextRecords);
  fs.mkdirSync(archive, { recursive: true, mode: 0o700 });
  assertLocalNode(archive, root, true);
  fs.mkdirSync(folder, { recursive: true, mode: 0o700 });
  assertLocalNode(folder, archive, true);
  if (newMarkdown !== oldMarkdown || !old) atomicWrite(file, newMarkdown, archive);
  if (newNav !== oldNav || !exists(rootIndex)) atomicWrite(rootIndex, newNav, archive);
  return { changed, project: metadata, metadataFile: file, liveGit };
}

const HELP = [
  'Web Knowledge OPS project registry (Node standard library only)',
  '',
  'Commands:',
  '  list [--root <ops-root>] [--json]',
  '  show --project <key> [--root <ops-root>] [--json]',
  '  register --project <key> --book <book-root> [--title <title>]',
  '           [--type <tag> ...] [--references-index <relative-path>]',
  '           [--relocate] [--root <ops-root>] [--json]',
  '',
  'The default archive root is this installed Skill real directory.',
  'list and show are read-only. register preserves user Markdown.',
  'No Git commit, push, publishing, global configuration or polling occurs.',
].join('\n');

export function main(args = process.argv.slice(2)) {
  if (!args.length || args.includes('--help') || args.includes('-h')) {
    console.log(HELP);
    return;
  }
  const command = args[0];
  const options = {};
  const valueOptions = new Map([['--root', 'root'], ['--project', 'project'], ['--book', 'book'], ['--title', 'title'], ['--references-index', 'referencesIndex']]);
  for (let i = 1; i < args.length; i++) {
    const flag = args[i];
    if (flag === '--json') continue;
    if (flag === '--relocate') { options.relocate = true; continue; }
    if (flag === '--type') {
      const value = args[++i];
      if (value === undefined || value.startsWith('--')) fail('invalid_arguments', '--type requires a value');
      (options.types ||= []).push(value);
      continue;
    }
    if (!valueOptions.has(flag)) fail('invalid_arguments', 'unknown option: ' + flag);
    const value = args[++i];
    if (value === undefined || value.startsWith('--')) fail('invalid_arguments', flag + ' requires a value');
    options[valueOptions.get(flag)] = value;
  }
  let result;
  if (command === 'list') result = { projects: listProjects(options) };
  else if (command === 'show') result = showProject(options);
  else if (command === 'register') {
    if (!options.book) fail('invalid_arguments', 'register requires --book');
    result = registerProject(options);
  } else fail('invalid_arguments', 'unknown command: ' + command);
  console.log(JSON.stringify({ ok: true, ...result }, null, 2));
}
function resolveRealPath(targetPath) {
  try { return fs.realpathSync(targetPath); } catch { return path.resolve(targetPath); }
}
function isMain() {
  if (!process.argv[1]) return false;
  return resolveRealPath(process.argv[1]) === resolveRealPath(fileURLToPath(import.meta.url));
}
if (isMain()) {
  try { main(); } catch (error) {
    console.error(JSON.stringify({ ok: false, error: { code: error.code || 'registry_error', message: error.message } }, null, 2));
    process.exitCode = 1;
  }
}
