import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

export class KnowledgeError extends Error {
  constructor(code, message) { super(message); this.name = 'KnowledgeError'; this.code = code; }
}

const fail = (code, message) => { throw new KnowledgeError(code, message); };
const object = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const text = (value) => typeof value === 'string' && value.trim().length > 0 && !value.includes('\0');
const array = (value, label) => { if (!Array.isArray(value)) fail('schema', `${label} must be an array`); return value; };
const id = (value, label) => { if (!text(value) || /[\u0000-\u001f]/u.test(value)) fail('schema', `${label} must be a nonempty identifier`); return value; };
const within = (root, candidate) => candidate === root || candidate.startsWith(root + path.sep);

// JSON.parse is the data parser; this token walk additionally rejects duplicate object keys.
export function parseJson(source, label = 'JSON') {
  let value;
  try { value = JSON.parse(source); } catch { fail('invalid-json', `${label} is not valid JSON`); }
  const tokens = source.match(/"(?:[^"\\]|\\[\s\S])*"|[{}\[\]:,]|true|false|null|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/g) || [];
  const stack = [];
  for (const token of tokens) {
    if (token === '{') stack.push({ object: true, keys: new Set(), keyNext: true });
    else if (token === '[') stack.push({ object: false });
    else if (token === '}' || token === ']') stack.pop();
    else if (token === ',') { if (stack.at(-1)?.object) stack.at(-1).keyNext = true; }
    else if (token.startsWith('"') && stack.at(-1)?.object && stack.at(-1).keyNext) {
      const key = JSON.parse(token), scope = stack.at(-1);
      if (scope.keys.has(key)) fail('duplicate-key', `${label} contains a duplicate object key`);
      scope.keys.add(key); scope.keyNext = false;
    }
  }
  return value;
}

export function parseBlock(markdown, label, { required = true, context = label } = {}) {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const starts = [];
  for (let i = 0; i < lines.length; i++) if (lines[i].trimEnd() === '```' + label) starts.push(i);
  if (!starts.length && !required) return null;
  if (starts.length !== 1) fail('machine-block', `${context} must contain exactly one ${label} fence`);
  const start = starts[0], end = lines.findIndex((line, n) => n > start && line.trimEnd() === '```');
  if (end < 0) fail('machine-block', `${context} has an unclosed ${label} fence`);
  const value = parseJson(lines.slice(start + 1, end).join('\n'), `${context} ${label}`);
  if (!object(value)) fail('schema', `${context} ${label} must be an object`);
  return value;
}

export function bookRoot(directory) {
  let root;
  try { root = fs.realpathSync(directory); if (!fs.statSync(root).isDirectory()) throw new Error(); }
  catch { fail('book-root', 'Book root must be an existing directory'); }
  return root;
}

export function resolveWithin(root, relative, { exists = true, directory = false, write = false } = {}) {
  if (!text(relative) || /[\u0000-\u001f]/u.test(relative) || path.isAbsolute(relative) || relative.split(/[\\/]/).includes('..')) fail('unsafe-path', 'Paths must be relative and remain inside their declared root');
  const candidate = path.resolve(root, relative);
  if (!within(root, candidate) || candidate === root) fail('unsafe-path', 'Path escapes or replaces its declared root');
  if (fs.existsSync(candidate) || (() => { try { return fs.lstatSync(candidate).isSymbolicLink(); } catch { return false; } })()) {
    let actual, stat;
    try { actual = fs.realpathSync(candidate); stat = fs.statSync(candidate); } catch { fail('missing-path', 'A declared path cannot be read'); }
    if (!within(root, actual)) fail('unsafe-path', 'A declared path resolves outside its root');
    if (write && fs.lstatSync(candidate).isSymbolicLink()) fail('unsafe-output', 'Output must not be a symbolic link');
    if (directory ? !stat.isDirectory() : !stat.isFile()) fail('path-type', directory ? 'Declared directory is not a directory' : 'Declared input is not a regular file');
    return candidate;
  }
  if (exists) fail('missing-path', 'A declared input is missing');
  let parent = path.dirname(candidate);
  while (!fs.existsSync(parent)) parent = path.dirname(parent);
  let actualParent;
  try { actualParent = fs.realpathSync(parent); } catch { fail('unsafe-path', 'Output parent cannot be resolved'); }
  if (!within(root, actualParent)) fail('unsafe-path', 'Output parent resolves outside its root');
  return candidate;
}

export function canonicalPath(file) {
  if (fs.existsSync(file)) return fs.realpathSync(file);
  let parent = path.dirname(file);
  while (!fs.existsSync(parent)) parent = path.dirname(parent);
  return path.join(fs.realpathSync(parent), path.relative(parent, file));
}

function read(file, label) {
  try { return fs.readFileSync(file, 'utf8'); } catch { fail('read-failed', `${label} cannot be read`); }
}

export function readManifest(root, config = 'book.build.json', { required = false } = {}) {
  const file = resolveWithin(root, config, { exists: required });
  if (!fs.existsSync(file)) return { file, value: null };
  const value = parseJson(read(file, 'Build manifest'), 'Build manifest');
  if (!object(value) || value.manifestVersion !== 1) fail('manifest-version', 'Build manifest must use manifestVersion 1');
  if (value.styleOrigin !== undefined) {
    if (!object(value.styleOrigin)) fail('schema', 'Build manifest styleOrigin must be an object');
    publicValue(value.styleOrigin, 'Build manifest styleOrigin');
  }
  if (value.styleRecipe !== undefined) {
    if (!object(value.styleRecipe)) fail('schema', 'Build manifest styleRecipe must be an object');
    publicValue(value.styleRecipe, 'Build manifest styleRecipe');
  }
  return { file, value };
}

const secretPatterns = [
  /\bgh[pousr]_[A-Za-z0-9]{20,}\b/u,
  /\bsk-[A-Za-z0-9]{20,}\b/u,
  /\bAKIA[A-Z0-9]{16}\b/u,
  /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/u,
  /\bBearer\s+[A-Za-z0-9._~+\/-]{20,}/iu,
  /[?&](?:X-Amz-Signature|X-Goog-Signature|access_token|Signature)=[^\s&]+/iu,
];

function publicValue(value, label) {
  const encoded = JSON.stringify(value);
  if (secretPatterns.some((p) => p.test(encoded))) fail('private-export', `${label} resembles credential or signed-link material`);
  if (/\/(?:Users|home)\/(?!<|\$\{)[A-Za-z0-9._-]+\//u.test(encoded) || /file:\/\/\//iu.test(encoded)) fail('private-export', `${label} contains a machine-specific private path`);
  const visit = (part) => {
    if (!part || typeof part !== 'object') return;
    for (const [key, val] of Object.entries(part)) {
      if (/^(?:api[_-]?key|access[_-]?token|password|secret|cookie|authorization)$/iu.test(key) && typeof val === 'string' && /^[A-Za-z0-9._~+\/=\-]{20,}$/u.test(val)) fail('private-export', `${label} contains credential-shaped data`);
      visit(val);
    }
  };
  visit(value);
  return value;
}

function visibility(value, label) {
  if (value !== undefined && !['private', 'shareable'].includes(value)) fail('visibility', `${label} has an unsupported visibility`);
  return value ?? 'private';
}

function displayOf(record, label) {
  const visible = visibility(record.visibility, label);
  if (record.display !== undefined) {
    if (visible !== 'shareable') fail('private-display', `${label} cannot combine private visibility with public display`);
    if (!object(record.display) || !text(record.display.title)) fail('display', `${label} display must include a title`);
    publicValue(record.display, `${label} display`);
  }
  return visible === 'shareable' && record.display !== undefined ? record.display : null;
}

function evidenceOf(record, label) {
  if (record.evidence === undefined) return;
  const e = record.evidence;
  if (!object(e) || !['documented', 'partial', 'verified'].includes(e.status)) fail('evidence', `${label} has invalid evidence status`);
  if (e.status !== 'verified') {
    if (e.lastVerified !== null) fail('evidence', `${label} unverified evidence must use lastVerified null`);
  } else {
    if (typeof e.lastVerified !== 'string' || !/^\d{4}-\d{2}-\d{2}$/u.test(e.lastVerified) || Number.isNaN(Date.parse(e.lastVerified)) || new Date(e.lastVerified).toISOString().slice(0, 10) !== e.lastVerified || !text(e.scope) || !text(e.version) || !Array.isArray(e.evidenceRefs) || !e.evidenceRefs.length || !e.evidenceRefs.every(text)) fail('evidence', `${label} verified evidence needs a date, scope, version and evidenceRefs`);
  }
}

function validateMigrations(migrations, activeIds) {
  const oldIds = new Set(), edges = new Map();
  for (const m of array(migrations, 'migrations')) {
    if (!object(m) || !['redirect', 'split', 'retire'].includes(m.kind)) fail('migration', 'Migration kind is unsupported');
    const sources = m.kind === 'redirect' ? array(m.from, 'redirect.from') : [m.from];
    if (!sources.length) fail('migration', 'Migration sources must not be empty');
    for (const source of sources) {
      id(source, 'Migration source');
      if (oldIds.has(source) || activeIds.has(source)) fail('migration', 'Migration sources must be unique and no longer active');
      oldIds.add(source);
    }
    let targets = [];
    if (m.kind === 'redirect') targets = [id(m.to, 'Redirect target')];
    if (m.kind === 'split') {
      targets = array(m.to, 'split.to');
      if (targets.length < 2 || new Set(targets).size !== targets.length) fail('migration', 'Split requires at least two distinct targets');
    }
    for (const target of targets) if (!text(target) || !activeIds.has(target)) fail('migration', 'Migration target is missing');
    for (const source of sources) edges.set(source, targets);
  }
  const active = new Set(), done = new Set();
  const visit = (key) => {
    if (active.has(key)) fail('migration-cycle', 'Migrations contain a cycle');
    if (done.has(key)) return;
    active.add(key); for (const next of edges.get(key) || []) visit(next); active.delete(key); done.add(key);
  };
  for (const key of edges.keys()) visit(key);
}

function groupGraph(groups, groupIds) {
  const map = new Map(groups.map((g) => [g.id, g]));
  for (const g of groups) {
    if (g.parentId !== undefined && g.parentId !== null && (!text(g.parentId) || !groupIds.has(g.parentId))) fail('group-parent', 'A group parent is missing');
    const seen = new Set(); let current = g;
    while (current) {
      if (seen.has(current.id)) fail('group-cycle', 'Groups contain a parent cycle');
      seen.add(current.id); current = map.get(current.parentId);
    }
  }
}

export function loadKnowledge(directory, { config = 'book.build.json', requireManifest = false } = {}) {
  const root = bookRoot(directory), manifest = readManifest(root, config, { required: requireManifest });
  const indexPath = resolveWithin(root, manifest.value?.referencesIndex ?? 'references/index.md');
  const referencesRoot = fs.realpathSync(path.dirname(indexPath));
  const index = parseBlock(read(indexPath, 'References index'), 'kb-index', { context: 'References index' });
  if (index.protocolVersion !== 1) fail('index-version', 'References index must use protocolVersion 1');
  id(index.bookId, 'bookId'); id(index.version, 'Book version');
  publicValue({ bookId: index.bookId, version: index.version }, 'Book identity');
  if (index.styleOrigin !== undefined) {
    if (!object(index.styleOrigin)) fail('schema', 'styleOrigin must be an object');
    publicValue(index.styleOrigin, 'Book styleOrigin');
  }
  const entries = array(index.entries, 'entries'), groups = index.groups === undefined ? [] : array(index.groups, 'groups');
  const ids = new Set(), paths = new Set(), groupIds = new Set(), records = [], warnings = [];
  for (const group of groups) {
    if (!object(group)) fail('group', 'Group must be an object');
    id(group.id, 'Group id');
    if (ids.has(group.id)) fail('duplicate-id', 'Knowledge identifiers must be unique');
    ids.add(group.id); groupIds.add(group.id); displayOf(group, 'Group');
  }
  groupGraph(groups, groupIds);
  for (const entry of entries) {
    if (!object(entry)) fail('entry', 'Entry must be an object');
    id(entry.id, 'Entry id');
    if (ids.has(entry.id)) fail('duplicate-id', 'Knowledge identifiers must be unique');
    ids.add(entry.id);
    if (!text(entry.summary) || (entry.readWhen !== undefined && (!Array.isArray(entry.readWhen) || !entry.readWhen.every(text)))) fail('entry', 'Entry needs a summary and valid optional readWhen');
    const file = resolveWithin(referencesRoot, entry.path);
    const real = fs.realpathSync(file);
    if (paths.has(real)) fail('duplicate-source', 'Each knowledge source has one current registered entry');
    paths.add(real);
    if (entry.groupIds !== undefined && (!Array.isArray(entry.groupIds) || new Set(entry.groupIds).size !== entry.groupIds.length || !entry.groupIds.every((g) => groupIds.has(g)))) fail('entry-group', 'Entry group membership is invalid');
    const record = parseBlock(read(file, 'Knowledge entry'), 'kb-record', { required: false, context: 'Knowledge entry' });
    if (record) {
      if (record.protocolVersion !== 1 || record.id !== entry.id) fail('record-identity', 'Knowledge record protocol or identity does not match its registration');
      displayOf(record, 'Knowledge record'); evidenceOf(record, 'Knowledge record');
      if (record.styleScope !== undefined && !['portable', 'book-only'].includes(record.styleScope)) fail('style-scope', 'Knowledge record styleScope must be portable or book-only');
      if (record.role !== undefined && !text(record.role)) fail('record-role', 'Functional role must be a nonempty identifier');
      if (record.role && record.role !== 'consumption-receipt') warnings.push('Unknown functional role was not executed or granted control-data export');
    }
    records.push({ entry, record, file });
  }
  validateMigrations(index.migrations ?? [], ids);
  return { root, manifest, referencesRoot, indexPath, index, records, groups, warnings };
}

function compareVersion(a, b) {
  const parse = (value) => typeof value === 'string' && /^v?\d+\.\d+(?:\.\d+)?$/u.test(value) ? value.replace(/^v/u, '').split('.').map(Number) : null;
  const left = parse(a), right = parse(b);
  if (!left || !right) return a === b ? 0 : null;
  for (let i = 0; i < 3; i++) { const diff = (left[i] ?? 0) - (right[i] ?? 0); if (diff) return Math.sign(diff); }
  return 0;
}

function receiptItems(record, bookId, version) {
  if (record.bookId !== bookId) fail('receipt-identity', 'Receipt belongs to another book');
  for (const key of ['feedbackPackageId', 'sourceVersion', 'targetVersion']) id(record[key], `Receipt ${key}`);
  const targetOrder = compareVersion(record.targetVersion, version);
  if (targetOrder === null || targetOrder > 0) fail('receipt-version', 'Receipt target must be the current or an orderable earlier content version');
  const sourceOrder = compareVersion(record.sourceVersion, record.targetVersion);
  if (sourceOrder !== null && sourceOrder > 0) fail('receipt-version', 'Receipt source version must not follow its target');
  const values = [];
  for (const item of array(record.items, 'Receipt items')) {
    if (!object(item) || !text(item.annotationId) || !Number.isSafeInteger(item.revision) || item.revision < 1 || !/^[0-9a-f]{64}$/u.test(item.contentHash ?? '') || !['resolved', 'partial', 'deferred'].includes(item.outcome)) fail('receipt-item', 'Receipt item requires an exact annotation revision, SHA-256 and supported outcome');
    if (item.outcome === 'resolved') values.push({ bookId, annotationId: item.annotationId, revision: item.revision, contentHash: item.contentHash, outcome: 'resolved', targetVersion: record.targetVersion });
  }
  return values;
}

export function buildSnapshot(knowledge, { target = 'dev' } = {}) {
  if (!['dev', 'publish'].includes(target)) fail('target', 'Target must be dev or publish');
  const visibleGroups = knowledge.groups.filter((g) => g.visibility === 'shareable' && g.display !== undefined);
  const visibleIds = new Set(visibleGroups.map((g) => g.id));
  const groups = visibleGroups.map((g) => ({ id: g.id, parentId: visibleIds.has(g.parentId) ? g.parentId : null, display: publicValue(g.display, 'Group display') }));
  const entries = [], consumptions = [];
  for (const { entry, record } of knowledge.records) {
    if (!record) continue;
    if (record.visibility === 'shareable' && record.display !== undefined) {
      const out = { id: entry.id, kind: typeof record.kind === 'string' ? record.kind : 'knowledge', display: publicValue(record.display, 'Knowledge display') };
      if (record.evidence) out.evidence = { status: record.evidence.status, lastVerified: record.evidence.lastVerified };
      if (record.styleScope) out.styleScope = record.styleScope;
      if (record.exportSourcePath === true) out.sourcePath = path.posix.normalize(entry.path.replaceAll('\\', '/'));
      if (entry.groupIds) out.groupIds = entry.groupIds.filter((g) => visibleIds.has(g));
      entries.push(out);
    }
    if (record.role === 'consumption-receipt') {
      const parsed = receiptItems(record, knowledge.index.bookId, knowledge.index.version);
      if (target === 'dev') consumptions.push(...parsed);
    }
  }
  const snapshot = {
    protocolVersion: 1,
    buildTarget: target,
    bookId: knowledge.index.bookId,
    version: knowledge.index.version,
    entries,
    migrations: knowledge.index.migrations ?? [],
    consumptions: target === 'publish' ? [] : consumptions,
  };
  if (knowledge.index.groups !== undefined) snapshot.groups = groups;
  if (knowledge.index.styleOrigin !== undefined) snapshot.styleOrigin = knowledge.index.styleOrigin;
  return publicValue(snapshot, 'Public snapshot');
}

function occurrences(source, marker) { return source.split(marker).length - 1; }
function anchors(html, label, issues) {
  const start = '<!-- KB_DATA_START -->', end = '<!-- KB_DATA_END -->';
  if (occurrences(html, start) !== 1 || occurrences(html, end) !== 1 || html.indexOf(start) > html.indexOf(end)) issues.push({ code: 'data-anchors', message: `${label} must contain one ordered pair of KB_DATA anchors` });
}

function attrs(tag) {
  const result = [];
  const re = /([^\s=<>]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g;
  for (const m of tag.matchAll(re)) result.push([m[1].toLowerCase(), m[2] ?? m[3] ?? m[4]]);
  return result;
}

function checkResource(value) { return value.trim() === '' || /^(?:data:|#)/iu.test(value.trim()); }
function cssResources(css, label, issues) {
  if (/@import\b/iu.test(css)) issues.push({ code: 'external-style', message: `${label} contains a CSS import` });
  for (const m of css.matchAll(/url\(\s*(?:"([^"]*)"|'([^']*)'|([^)]*))\s*\)/giu)) if (!checkResource(m[1] ?? m[2] ?? m[3])) issues.push({ code: 'external-resource', message: `${label} contains a non-inline CSS resource` });
}

export function inspectHtml(html, { label = 'Built HTML', strict = true, target = 'dev' } = {}) {
  const issues = [], warnings = [];
  anchors(html, label, issues);
  const resourceNames = new Set(['src', 'poster', 'xlink:href', 'background']);
  for (const tag of html.matchAll(/<(?:script|link|img|image|iframe|frame|source|video|audio|embed|object|input|use|meta)\b[^>]*>/giu)) {
    const lower = tag[0].toLowerCase(), values = attrs(tag[0]);
    if (/^<script\b/u.test(lower) && values.some(([key, value]) => key === 'type' && value.toLowerCase() === 'module')) issues.push({ code: 'runtime-module', message: `${label} uses a runtime ES module` });
    if (/^<link\b/u.test(lower)) {
      const rel = values.find(([key]) => key === 'rel')?.[1].toLowerCase() ?? '';
      if (/stylesheet|preload|prefetch|preconnect|dns-prefetch|icon/u.test(rel)) for (const [key, value] of values) if (key === 'href' && !checkResource(value)) issues.push({ code: 'external-resource', message: `${label} contains a non-inline linked resource` });
    }
    for (const [key, value] of values) {
      if ((resourceNames.has(key) || (key === 'href' && /^<(?:image|use)\b/u.test(lower)) || (key === 'data' && /^<object\b/u.test(lower))) && !(strict ? checkResource(value) : !/^(?:https?:)?\/\//iu.test(value.trim()))) issues.push({ code: 'external-resource', message: `${label} contains a non-inline resource URL` });
      if (key === 'srcset') {
        let remaining = value.trim();
        while (remaining) {
          const match = /^(\S+)(?:\s+[^,]*)?(?:,\s*|$)/u.exec(remaining);
          if (!match) { issues.push({ code: 'srcset', message: `${label} has an unsupported srcset` }); break; }
          if (!checkResource(match[1].replace(/,+$/u, ''))) issues.push({ code: 'external-resource', message: `${label} contains a non-inline srcset resource` });
          remaining = remaining.slice(match[0].length).trim();
        }
      }
      if (key === 'http-equiv' && /^refresh$/iu.test(value)) issues.push({ code: 'redirect', message: `${label} contains an automatic meta redirect` });
    }
  }
  for (const m of html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style\s*>/giu)) cssResources(m[1], label, issues);
  for (const m of html.matchAll(/\sstyle\s*=\s*(?:"([^"]*)"|'([^']*)')/giu)) cssResources(m[1] ?? m[2], label, issues);
  if (/<foreignObject\b/iu.test(html)) warnings.push('foreignObject export compatibility requires an actual target-browser test');
  if (target === 'publish') {
    if (html.includes('<!-- WK_DEV_ONLY_START -->') || html.includes('<!-- WK_DEV_ONLY_END -->')) {
      issues.push({ code: 'dev-leak', message: `${label} still contains WK_DEV_ONLY markers` });
    }
    if (/\bWK_WORKBENCH\b|wk-wb-root|source\/engine\/workbench\.(?:js|css)/u.test(html)) {
      issues.push({ code: 'dev-leak', message: `${label} contains dev-only authoring workbench code or styles` });
    }
    if (/"consumptions":\s*\[\s*\{|\\?"consumptions\\?":\s*\[\s*\{/u.test(html)) {
      issues.push({ code: 'dev-leak', message: `${label} contains non-empty consumption receipts` });
    }
  }
  return { issues, warnings };
}

export function inspectBook(directory, { config = 'book.build.json', mode = 'source', target = 'dev' } = {}) {
  if (!['source', 'built'].includes(mode)) fail('mode', 'Mode must be source or built');
  if (!['dev', 'publish'].includes(target)) fail('target', 'Target must be dev or publish');
  const knowledge = loadKnowledge(directory, { config, requireManifest: true });
  const snapshot = buildSnapshot(knowledge, { target }), manifest = knowledge.manifest.value, root = knowledge.root;
  const issues = [], warnings = [...knowledge.warnings], inputs = new Set([knowledge.indexPath]);
  id(manifest.engineVersion, 'engineVersion');
  const template = resolveWithin(root, manifest.template), output = resolveWithin(root, manifest.output, { exists: false, write: true });
  if (!/\.html?$/iu.test(manifest.output)) fail('manifest-output', 'Manifest output must be an HTML file');
  let publishOutput = null;
  if (manifest.publishOutput !== undefined) {
    if (!/\.html?$/iu.test(manifest.publishOutput)) fail('manifest-output', 'Manifest publishOutput must be an HTML file');
    publishOutput = resolveWithin(root, manifest.publishOutput, { exists: false, write: true });
    if (canonicalPath(publishOutput) === canonicalPath(output)) fail('output-collision', 'publishOutput must differ from dev output');
  }
  inputs.add(template); inputs.add(knowledge.manifest.file);
  const templateHtml = read(template, 'HTML source');
  const templateInspection = inspectHtml(templateHtml, { label: 'HTML source', strict: false });
  issues.push(...templateInspection.issues); warnings.push(...templateInspection.warnings);
  const owned = new Set();
  const bookStyleSources = [];
  const dataScriptSources = [];
  for (const role of ['engineStyles', 'devStyles', 'bookStyles', 'engineScripts', 'devScripts', 'bookScripts', 'dataScripts', 'engineTools']) {
    for (const input of array(manifest[role] ?? [], role)) {
      const file = resolveWithin(root, input), real = fs.realpathSync(file);
      if (owned.has(real)) fail('duplicate-input', 'Build input is registered in multiple ownership roles');
      owned.add(real); inputs.add(file);
      if (role === 'dataScripts' && ['data/assets-inline.js', 'data/memory-snapshot.js'].includes(input.replaceAll('\\', '/'))) fail('derived-input', 'Derived data must not be a build input');
      if (role.endsWith('Scripts')) {
        const source = read(file, 'Runtime script');
        if (role === 'dataScripts') dataScriptSources.push({ path: input, source });
        if (/<\/script/iu.test(source) || source.includes('<!-- KB_DATA_')) issues.push({ code: 'script-boundary', message: 'Runtime source contains an unsafe HTML closing sequence or data anchor' });
        try { new vm.Script(source, { filename: 'runtime-source.js' }); } catch { issues.push({ code: 'script-syntax', message: 'Runtime source is not valid classic JavaScript' }); }
      }
      if (role.endsWith('Styles')) {
        const css = read(file, 'Style source');
        if (role === 'bookStyles') bookStyleSources.push({ path: input, css });
        if (/<\/style/iu.test(css)) issues.push({ code: 'style-boundary', message: 'Style source contains an unsafe HTML closing sequence' });
      }
    }
  }
  const assetIds = new Set();
  const assetPaths = new Map();
  for (const asset of array(manifest.assets ?? [], 'assets')) {
    if (!object(asset) || !text(asset.id) || assetIds.has(asset.id)) fail('asset', 'Asset IDs must be unique');
    assetIds.add(asset.id);
    const resolvedAsset = resolveWithin(root, asset.path);
    assetPaths.set(asset.id, resolvedAsset);
    inputs.add(resolvedAsset);
  }
  const hasHeroBanner = /\bid\s*=\s*["']wkHeroBg["']|\bclass\s*=\s*["'][^"']*\bwk-hero-bg\b/iu.test(templateHtml);
  if (hasHeroBanner) {
    const isRasterImage = (filePath) => /\.(?:jpe?g|png|webp|avif|gif)$/iu.test(filePath);
    for (const { path: cssRel, css } of bookStyleSources) {
      const stripped = css.replace(/\/\*[\s\S]*?\*\//gu, '');
      for (const block of stripped.matchAll(/([^{}]+)\{([^{}]*)\}/gu)) {
        if (/(?:^|[\s,>+~])\.wk-hero-bg(?=$|[\s,.:#[>+~])/u.test(block[1]) && /\bbackground(?:-image)?\s*:[^;{}]*!important\b/iu.test(block[2])) {
          issues.push({ code: 'hero-bg-override', message: `${cssRel} overrides .wk-hero-bg background with !important, blocking chapter hero images` });
          break;
        }
      }
    }
    const referencedHeroIds = new Set();
    for (const { source } of dataScriptSources) {
      for (const m of source.matchAll(/\bheroImage\s*:\s*(?:'([^']+)'|"([^"]+)")/gu)) {
        const refId = (m[1] ?? m[2] ?? '').trim();
        if (refId) referencedHeroIds.add(refId);
      }
    }
    let validHeroAssetCount = 0;
    for (const heroId of referencedHeroIds) {
      if (!assetPaths.has(heroId)) {
        issues.push({ code: 'hero-asset-missing', message: `Chapter heroImage "${heroId}" is not registered in manifest assets` });
      } else if (!isRasterImage(assetPaths.get(heroId))) {
        issues.push({ code: 'hero-asset-invalid', message: `Chapter heroImage "${heroId}" must point to a raster image asset` });
      } else {
        validHeroAssetCount += 1;
      }
    }
    for (const [assetId, assetFile] of assetPaths.entries()) {
      if (/^(?:hero|cover)[-_]/iu.test(assetId) && isRasterImage(assetFile)) validHeroAssetCount += 1;
    }
    if (validHeroAssetCount === 0) {
      issues.push({ code: 'hero-missing', message: 'Hero banner template requires at least one raster hero cover image in manifest assets (bundled hero-* fallback or per-chapter heroImage)' });
    }
  }
  const figureIds = new Set();
  for (const figure of array(manifest.figures ?? [], 'figures')) {
    if (!object(figure) || !text(figure.targetKey) || figureIds.has(figure.targetKey) || !Array.isArray(figure.inputs) || !figure.inputs.length) fail('figure', 'Figures require a unique targetKey and nonempty inputs');
    figureIds.add(figure.targetKey);
    for (const input of figure.inputs) inputs.add(resolveWithin(root, input));
  }
  for (const { file } of knowledge.records) inputs.add(file);
  if ([...inputs].some((input) => canonicalPath(input) === canonicalPath(output))) fail('output-collision', 'Build output would replace a source input');
  if (publishOutput && [...inputs].some((input) => canonicalPath(input) === canonicalPath(publishOutput))) fail('output-collision', 'Publish output would replace a source input');
  if (mode === 'built') {
    const builtRel = target === 'publish' ? (manifest.publishOutput ?? manifest.output) : manifest.output;
    const html = read(resolveWithin(root, builtRel), target === 'publish' ? 'Publish HTML' : 'Built HTML');
    const inspection = inspectHtml(html, { label: target === 'publish' ? 'Publish HTML' : 'Built HTML', strict: true, target });
    issues.push(...inspection.issues); warnings.push(...inspection.warnings);
  }
  return {
    ok: issues.length === 0,
    mode,
    target,
    scope: 'static-checks-only',
    runtimeValidated: false,
    bookId: snapshot.bookId,
    version: snapshot.version,
    counts: { entries: knowledge.records.length, displayedEntries: snapshot.entries.length, groups: knowledge.groups.length, consumptions: snapshot.consumptions.length },
    issues,
    warnings: [...new Set(warnings)],
    limitations: ['Does not run the book, prove browser behavior, verify contrast or test external links', 'Not a sanitizer or complete security audit; browser network and export checks remain required'],
  };
}

function resolveRealPath(targetPath) {
  try { return fs.realpathSync(targetPath); } catch { return path.resolve(targetPath); }
}

export function isMain(url) {
  if (!process.argv[1]) return false;
  return resolveRealPath(process.argv[1]) === resolveRealPath(fileURLToPath(url));
}

export function parseArgs(args, { snapshot = false } = {}) {
  const result = { root: null, config: 'book.build.json', target: 'dev', json: false, help: false, ...(snapshot ? { output: 'data/memory-snapshot.js', replaceUnknown: false } : { mode: 'source' }) };
  for (let i = 0; i < args.length; i++) {
    const value = args[i];
    if (value === '--help' || value === '-h') result.help = true;
    else if (value === '--json') result.json = true;
    else if (snapshot && value === '--replace-unknown') result.replaceUnknown = true;
    else if (['--config', '--target', snapshot ? '--output' : '--mode'].includes(value)) {
      if (!args[i + 1] || args[i + 1].startsWith('-')) fail('arguments', 'An option is missing its value');
      result[value.slice(2)] = args[++i];
    } else if (value.startsWith('-') || result.root !== null) fail('arguments', 'Unknown option or extra positional argument');
    else result.root = value;
  }
  if (!result.help && result.root === null) fail('arguments', 'An explicit book root is required');
  return result;
}

export function errorResult(error) {
  return { ok: false, scope: 'static-checks-only', runtimeValidated: false, issues: [{ code: error instanceof KnowledgeError ? error.code : 'io-failed', message: error instanceof KnowledgeError ? error.message : 'An operation failed; existing files were preserved' }] };
}
