#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadKnowledge, parseBlock, parseJson } from './records.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export const SKILL_ROOT = path.resolve(__dirname, '..');
export const SHARED_STYLES_DIR = path.join(SKILL_ROOT, 'assets', 'styles');
const FENCE = '```';
const BASE36 = '0123456789abcdefghijklmnopqrstuvwxyz';
const STYLE_ID_RE = /^WKP-[a-z0-9]{8}$/;
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const DRAFT_TODO_RE = /<!--\s*WK_DRAFT_TODO:\s*([a-z0-9_-]+)\s*-->/gi;
const STYLE_RULE_KINDS = new Set(['writing-style', 'diagram-style', 'interaction-style', 'style-profile']);
const KNOWN_COMPONENTS = new Set([
  'faq-accordion',
  'self-test',
  'interactive-demo-stage',
  'scenario-switcher',
  'xray-compare',
  'progressive-doc-viewer',
  'searchable-trace-list',
  'inline-video-showcase',
  'filterable-card-grid',
  'flip-cards',
  'interactive-stepper',
  'decision-tree',
  'before-after-slider'
]);

const COMPONENT_INIT_MAP = [
  ['initFaqAccordion', 'faq-accordion'],
  ['initSelfTest', 'self-test'],
  ['initInteractiveDemo', 'interactive-demo-stage'],
  ['initScenarioSwitcher', 'scenario-switcher'],
  ['initXrayCompare', 'xray-compare'],
  ['initProgressiveViewer', 'progressive-doc-viewer'],
  ['initSearchableTrace', 'searchable-trace-list'],
  ['initVideoShowcase', 'inline-video-showcase'],
  ['initCardGrid', 'filterable-card-grid'],
  ['initFlipCards', 'flip-cards'],
  ['initStepper', 'interactive-stepper'],
  ['initDecisionTree', 'decision-tree'],
  ['initBeforeAfterSlider', 'before-after-slider']
];

export class StyleError extends Error {
  constructor(code, message, details = null) {
    super(message);
    this.name = 'StyleError';
    this.code = code;
    if (details !== null) this.details = details;
  }
}

const fail = (code, message, details = null) => { throw new StyleError(code, message, details); };

function uniqueStrings(list) {
  if (!Array.isArray(list)) return [];
  const seen = new Set();
  const out = [];
  for (const item of list) {
    if (typeof item !== 'string') continue;
    const trimmed = item.trim();
    if (!trimmed || seen.has(trimmed)) continue;
    seen.add(trimmed);
    out.push(trimmed);
  }
  return out;
}

function clonePlainObject(obj) {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return {};
  return JSON.parse(JSON.stringify(obj));
}

export function normalizeStyleRecipe(raw = {}, fallbackTheme = 'jacky-blog-book') {
  const src = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  return {
    defaultTheme: typeof src.defaultTheme === 'string' && src.defaultTheme.trim() ? src.defaultTheme.trim() : fallbackTheme,
    recommendedModules: uniqueStrings(src.recommendedModules),
    recommendedComponents: uniqueStrings(src.recommendedComponents),
    visualPolicy: clonePlainObject(src.visualPolicy),
    referenceSkills: uniqueStrings(src.referenceSkills)
  };
}

export function mintCode(prefix, seed = null) {
  const bytes = seed
    ? crypto.createHash('sha256').update(String(seed)).digest()
    : crypto.randomBytes(16);
  let out = '';
  for (let i = 0; i < 8; i++) {
    out += BASE36[bytes[i] % BASE36.length];
  }
  return `${prefix}-${out}`;
}

export function mintStyleId(seed = null) { return mintCode('WKP', seed); }

export function sanitizeSlug(raw) {
  const cleaned = String(raw || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  if (!cleaned || !SLUG_RE.test(cleaned)) {
    fail('invalid_slug', 'Style slug must contain lowercase letters, digits, or hyphens');
  }
  return cleaned;
}

export function discoverOpsRoot(explicitOpsRoot = null) {
  if (explicitOpsRoot) {
    const resolved = path.resolve(explicitOpsRoot);
    if (!fs.existsSync(resolved) || !fs.statSync(resolved).isDirectory()) {
      fail('missing_ops_root', `OPS root directory does not exist: ${resolved}`);
    }
    return fs.realpathSync(resolved);
  }
  const candidates = [
    path.resolve(SKILL_ROOT, '..', '..', 'harness', 'web-knowledge-ops'),
    path.resolve(SKILL_ROOT, '..', 'web-knowledge-ops'),
    path.join(process.env.HOME || '', '.agents', 'skills', 'web-knowledge-ops')
  ];
  for (const dir of candidates) {
    if (!dir) continue;
    try {
      if (fs.existsSync(dir) && fs.statSync(dir).isDirectory()) {
        return fs.realpathSync(dir);
      }
    } catch { /* ignore */ }
  }
  return null;
}

function stripMachineBlock(markdown, label) {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const start = lines.findIndex((l) => l.trimEnd() === FENCE + label);
  if (start < 0) return markdown.trim();
  const end = lines.findIndex((l, idx) => idx > start && l.trimEnd() === FENCE);
  if (end < 0) return markdown.trim();
  return [...lines.slice(0, start), ...lines.slice(end + 1)].join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

function stripLeadingPreamble(markdownBody) {
  const lines = String(markdownBody || '').replace(/\r\n/g, '\n').split('\n');
  let i = 0;
  while (i < lines.length && !lines[i].trim()) i++;
  if (i < lines.length && /^#\s+/.test(lines[i])) {
    i++;
    while (i < lines.length && !lines[i].trim()) i++;
    while (i < lines.length && !/^#{2,6}\s+/.test(lines[i])) {
      i++;
    }
    return lines.slice(i).join('\n').trim();
  }
  return String(markdownBody || '').trim();
}

export function findDraftTodos(markdown) {
  const found = [];
  const seen = new Set();
  for (const m of String(markdown || '').matchAll(DRAFT_TODO_RE)) {
    const key = m[1].toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      found.push(key);
    }
  }
  return found;
}

export function extractAnchorStats(markdown) {
  const text = String(markdown || '').replace(/\r\n/g, '\n');
  const lines = text.split('\n');
  const headingIdx = lines.findIndex((line) => /^#{1,6}\s+.*(?:金标准语感样本|Few-shot Anchors)/i.test(line));
  if (headingIdx < 0) {
    return { hasSection: false, anchorCount: 0, totalChars: 0, hasValidAnchors: false };
  }
  const level = (lines[headingIdx].match(/^(#{1,6})\s+/)?.[1] || '##').length;
  let endIdx = lines.length;
  for (let i = headingIdx + 1; i < lines.length; i++) {
    const m = lines[i].match(/^(#{1,6})\s+/);
    if (m && m[1].length <= level) {
      endIdx = i;
      break;
    }
  }
  const sectionLines = lines.slice(headingIdx + 1, endIdx);
  const quotes = [];
  let current = [];
  const flush = () => {
    if (!current.length) return;
    const joined = current.join(' ').replace(/\s+/g, ' ').trim();
    current = [];
    if (!joined) return;
    if (/^(?:以下节选用于|建议从|TODO\b|请在此|摘录\s*2)/i.test(joined)) return;
    if (joined.length < 20) return;
    quotes.push(joined);
  };
  for (const line of sectionLines) {
    const m = line.match(/^>\s?(.*)$/);
    if (m) {
      const content = m[1].trim();
      if (content) current.push(content);
      else flush();
    } else {
      flush();
    }
  }
  flush();
  const totalChars = quotes.reduce((acc, q) => acc + q.length, 0);
  return {
    hasSection: true,
    anchorCount: quotes.length,
    totalChars,
    hasValidAnchors: quotes.length >= 1 && totalChars >= 25
  };
}

function extractHeadings(markdown) {
  const headings = [];
  for (const line of String(markdown || '').replace(/\r\n/g, '\n').split('\n')) {
    const m = line.match(/^#{2,3}\s+(.+)$/);
    if (m) headings.push(m[1].trim());
  }
  return headings;
}

export function computeStyleContentHash(meta, markdownBody) {
  const recipe = normalizeStyleRecipe(meta, meta.defaultTheme || 'jacky-blog-book');
  const canonical = {
    schemaVersion: meta.schemaVersion,
    styleId: meta.styleId || null,
    slug: meta.slug,
    title: meta.title,
    version: String(meta.version || '1.0.0'),
    parentStyleId: meta.parentStyleId || null,
    ...recipe,
    markdownBody: String(markdownBody || '').replace(/\r\n/g, '\n').trim()
  };
  return crypto.createHash('sha256').update(JSON.stringify(canonical)).digest('hex');
}

export function parseStyleFile(filePath, scopeFallback = 'shared', { expectStatus = null } = {}) {
  const raw = fs.readFileSync(filePath, 'utf8');
  const baseName = path.basename(filePath);
  let meta;
  try {
    meta = parseBlock(raw, 'wk-style', { required: true, context: baseName });
  } catch (err) {
    fail('invalid_style', `Invalid wk-style block in ${baseName}: ${err.message}`);
  }
  if (meta.schemaVersion !== 1) fail('invalid_style', `${baseName} must use schemaVersion 1`);
  const status = meta.status || 'frozen';
  if (!['frozen', 'draft'].includes(status)) {
    fail('invalid_style', `${baseName} has unsupported status "${status}" (expected frozen or draft)`);
  }
  if (expectStatus && status !== expectStatus) {
    fail('invalid_style_status', `${baseName} has status "${status}", expected "${expectStatus}"`);
  }
  if (status === 'frozen') {
    if (typeof meta.styleId !== 'string' || !STYLE_ID_RE.test(meta.styleId)) {
      fail('invalid_style', `${baseName} has invalid styleId (expected WKP-<8 lowercase alnum>)`);
    }
  } else if (meta.styleId !== null && meta.styleId !== undefined) {
    fail('invalid_style', `Draft ${baseName} must not carry a minted WKP styleId before seal`);
  }
  if (typeof meta.slug !== 'string' || !SLUG_RE.test(meta.slug)) {
    fail('invalid_style', `${baseName} has invalid slug`);
  }
  if (typeof meta.title !== 'string' || !meta.title.trim()) {
    fail('invalid_style', `${baseName} requires a non-empty title`);
  }
  const scope = meta.scope || scopeFallback;
  if (!['personal', 'shared'].includes(scope)) {
    fail('invalid_style', `${baseName} has invalid scope "${scope}"`);
  }

  const recipe = normalizeStyleRecipe(meta, meta.defaultTheme || 'jacky-blog-book');
  const markdownBody = stripMachineBlock(raw, 'wk-style');
  const normalized = {
    ...meta,
    styleId: status === 'frozen' ? meta.styleId : null,
    status,
    scope,
    version: String(meta.version || '1.0.0'),
    parentStyleId: meta.parentStyleId || null,
    ...recipe
  };

  let integrity;
  if (status === 'draft') {
    integrity = 'draft';
  } else if (typeof meta.contentHash === 'string' && meta.contentHash.trim()) {
    const expected = computeStyleContentHash(normalized, markdownBody);
    integrity = expected === meta.contentHash.trim() ? 'verified' : 'modified';
  } else {
    integrity = 'unhashed';
  }

  const anchors = extractAnchorStats(markdownBody);
  const pendingTodos = findDraftTodos(markdownBody);

  return {
    ...normalized,
    integrity,
    anchorCount: anchors.anchorCount,
    hasValidAnchors: anchors.hasValidAnchors,
    pendingTodos,
    filePath: fs.realpathSync(filePath),
    markdownBody,
    raw
  };
}

function readStylesInDir(dir, scope, expectStatus) {
  if (!dir || !fs.existsSync(dir)) return [];
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isFile() || !entry.name.endsWith('.md') || entry.name.toLowerCase() === 'index.md') continue;
    const full = path.join(dir, entry.name);
    results.push(parseStyleFile(full, scope, { expectStatus }));
  }
  return results;
}

function compareSemver(a, b) {
  const pa = String(a || '0.0.0').replace(/^v/, '').split('.').map((n) => Number(n) || 0);
  const pb = String(b || '0.0.0').replace(/^v/, '').split('.').map((n) => Number(n) || 0);
  for (let i = 0; i < 3; i++) {
    const diff = (pa[i] || 0) - (pb[i] || 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

export function listStyles({ opsRoot = null, includeBody = false, includeDrafts = false } = {}) {
  const resolvedOps = discoverOpsRoot(opsRoot);
  const shared = readStylesInDir(SHARED_STYLES_DIR, 'shared', 'frozen');
  const personalDir = resolvedOps ? path.join(resolvedOps, 'styles') : null;
  const personal = readStylesInDir(personalDir, 'personal', 'frozen');

  const seenIds = new Set();
  const all = [];
  for (const item of [...personal, ...shared]) {
    if (seenIds.has(item.styleId)) {
      fail('duplicate_style_id', `Duplicate styleId detected: ${item.styleId}`);
    }
    seenIds.add(item.styleId);
    all.push(item);
  }
  all.sort((a, b) => {
    if (a.scope !== b.scope) return a.scope === 'personal' ? -1 : 1;
    const dateDiff = String(b.updatedAt || '').localeCompare(String(a.updatedAt || ''));
    if (dateDiff !== 0) return dateDiff;
    const verDiff = compareSemver(b.version, a.version);
    if (verDiff !== 0) return verDiff;
    return a.slug.localeCompare(b.slug);
  });

  if (includeDrafts) {
    const personalDrafts = personalDir ? readStylesInDir(path.join(personalDir, 'drafts'), 'personal', 'draft') : [];
    const sharedDrafts = readStylesInDir(path.join(SHARED_STYLES_DIR, 'drafts'), 'shared', 'draft');
    const drafts = [...personalDrafts, ...sharedDrafts].sort((a, b) =>
      String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')) || a.slug.localeCompare(b.slug)
    );
    all.push(...drafts);
  }

  if (includeBody) return all;
  return all.map(({ markdownBody, raw, ...meta }) => meta);
}

export function findStyle(query, { opsRoot = null, allowModified = false } = {}) {
  if (!query || typeof query !== 'string') fail('invalid_arguments', 'Missing style ID or slug');
  const q = query.trim();
  const all = listStyles({ opsRoot, includeBody: true, includeDrafts: false });

  const normalizedId = q.toLowerCase().startsWith('wkp-') ? ('WKP-' + q.slice(4).toLowerCase()) : null;
  let hit;
  if (normalizedId) {
    hit = all.find((s) => s.styleId === normalizedId);
    if (!hit) fail('style_not_found', `Frozen style ID not found: ${q}`);
  } else {
    const slugLower = q.toLowerCase();
    const matches = all.filter((s) => s.slug === slugLower);
    if (!matches.length) fail('style_not_found', `Frozen style slug or ID not found: ${q}`);
    matches.sort((a, b) => {
      if (a.scope !== b.scope) return a.scope === 'personal' ? -1 : 1;
      const verDiff = compareSemver(b.version, a.version);
      if (verDiff !== 0) return verDiff;
      return String(b.updatedAt || '').localeCompare(String(a.updatedAt || ''));
    });
    hit = matches[0];
  }

  if (hit.integrity === 'modified' && !allowModified) {
    fail(
      'style_tampered',
      `Frozen style ${hit.styleId} (${hit.slug}) was modified after sealing (contentHash mismatch). Create a new draft/version instead of mutating an immutable WKP snapshot.`
    );
  }
  return hit;
}

export function verifyStyles({ opsRoot = null } = {}) {
  const styles = listStyles({ opsRoot, includeBody: false, includeDrafts: false });
  const issues = [];
  let verifiedCount = 0;
  let unhashedCount = 0;
  for (const s of styles) {
    if (s.integrity === 'verified') verifiedCount++;
    else if (s.integrity === 'unhashed') unhashedCount++;
    else if (s.integrity === 'modified') {
      issues.push({
        code: 'style_tampered',
        styleId: s.styleId,
        slug: s.slug,
        filePath: s.filePath,
        message: `Frozen style ${s.styleId} contentHash mismatch`
      });
    }
  }
  return {
    ok: issues.length === 0,
    count: styles.length,
    verifiedCount,
    unhashedCount,
    issues
  };
}

function listOpsProjectsRaw(opsRoot) {
  if (!opsRoot) return [];
  const projectsDir = path.join(opsRoot, 'projects');
  if (!fs.existsSync(projectsDir)) return [];
  const list = [];
  for (const entry of fs.readdirSync(projectsDir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const file = path.join(projectsDir, entry.name, 'index.md');
    if (!fs.existsSync(file)) continue;
    try {
      const data = parseBlock(fs.readFileSync(file, 'utf8'), 'wk-project', { required: true, context: entry.name });
      list.push(data);
    } catch { /* skip malformed */ }
  }
  return list;
}

export function resolveBookLocation(ref, { opsRoot = null } = {}) {
  if (!ref || typeof ref !== 'string') fail('invalid_arguments', 'Missing book reference (--from-book)');
  const trimmed = ref.trim();

  const maybePath = path.resolve(trimmed);
  if (fs.existsSync(maybePath) && fs.statSync(maybePath).isDirectory() && (fs.existsSync(path.join(maybePath, 'references')) || fs.existsSync(path.join(maybePath, 'book.build.json')))) {
    return { repoPath: fs.realpathSync(maybePath), projectKey: null, opsRecord: null };
  }

  const resolvedOps = discoverOpsRoot(opsRoot);
  if (!resolvedOps) {
    fail('book_not_found', `Book directory not found and web-knowledge-ops could not be discovered for reference "${trimmed}"`);
  }
  const projects = listOpsProjectsRaw(resolvedOps);
  const hit = projects.find((p) => p.project === trimmed || p.bookId === trimmed);
  if (!hit) {
    fail('book_not_found', `No registered book matched "${trimmed}" (checked project key and bookId)`);
  }
  if (!fs.existsSync(hit.repoPath)) {
    fail('missing_book', `Registered book directory for "${hit.project}" does not exist on disk`);
  }
  return { repoPath: fs.realpathSync(hit.repoPath), projectKey: hit.project, opsRecord: hit };
}

function gitExec(repoPath, args, { optional = false } = {}) {
  try {
    return execFileSync('git', ['-C', repoPath, ...args], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
      maxBuffer: 16 * 1024 * 1024
    });
  } catch (err) {
    if (optional) return null;
    fail('git_error', `Git command failed in ${path.basename(repoPath)}: git ${args.join(' ')}`);
  }
}

function assertSafeRelPosix(relPath, label) {
  if (typeof relPath !== 'string' || !relPath.trim() || /[\u0000-\u001f\\]/.test(relPath) || relPath.startsWith('/')) {
    fail('unsafe_path', `${label} must be a safe relative POSIX path`);
  }
  const parts = relPath.split('/');
  if (parts.includes('..') || parts.includes('')) {
    fail('unsafe_path', `${label} must not traverse directories or contain empty segments`);
  }
  return relPath;
}

function loadBookAtGitRev(repoPath, rev) {
  const cleanRev = String(rev || '').trim();
  if (!cleanRev || cleanRev.startsWith('-') || /[\u0000-\u001f\s:]/.test(cleanRev)) {
    fail('invalid_rev', `Invalid Git revision: "${rev}"`);
  }
  const top = gitExec(repoPath, ['rev-parse', '--show-toplevel'], { optional: true });
  if (!top) fail('not_git_repository', `Book directory is not a Git repository; cannot read --rev ${cleanRev}`);

  const resolvedRevRaw = gitExec(repoPath, ['rev-parse', '--verify', `${cleanRev}^{commit}`], { optional: true });
  if (!resolvedRevRaw) fail('invalid_rev', `Git revision "${cleanRev}" could not be resolved to a commit`);
  const resolvedRev = resolvedRevRaw.trim();

  const readGitFile = (relPosix, { required = false, label = relPosix } = {}) => {
    const safe = assertSafeRelPosix(relPosix, label);
    const out = gitExec(repoPath, ['show', `${resolvedRev}:${safe}`], { optional: true });
    if (out === null && required) {
      fail('missing_at_rev', `${label} (${safe}) does not exist at Git revision ${resolvedRev.slice(0, 12)}`);
    }
    return out;
  };

  let manifest = {};
  const manifestRaw = readGitFile('book.build.json', { required: false, label: 'book.build.json' });
  if (manifestRaw !== null) {
    manifest = parseJson(manifestRaw, 'Build manifest');
    if (!manifest || typeof manifest !== 'object' || Array.isArray(manifest) || manifest.manifestVersion !== 1) {
      fail('manifest_version', 'Build manifest at revision must use manifestVersion 1');
    }
  }

  const indexRel = assertSafeRelPosix(manifest.referencesIndex || 'references/index.md', 'referencesIndex');
  const indexRaw = readGitFile(indexRel, { required: true, label: 'References index' });
  const index = parseBlock(indexRaw, 'kb-index', { required: true, context: 'References index' });
  const refDirPosix = path.posix.dirname(indexRel);

  const records = [];
  for (const entry of Array.isArray(index.entries) ? index.entries : []) {
    const entryRel = assertSafeRelPosix(entry.path, `entry ${entry.id}`);
    const fullPosix = refDirPosix === '.' ? entryRel : path.posix.join(refDirPosix, entryRel);
    const raw = readGitFile(fullPosix, { required: true, label: `Knowledge entry ${entry.id}` });
    const record = parseBlock(raw, 'kb-record', { required: false, context: `Knowledge entry ${entry.id}` });
    if (record && record.styleScope !== undefined && !['portable', 'book-only'].includes(record.styleScope)) {
      fail('style_scope', `Entry ${entry.id} has invalid styleScope "${record.styleScope}"`);
    }
    records.push({ entry, record, raw });
  }

  const contentText = readGitFile('data/content.js', { required: false, label: 'data/content.js' }) || '';
  const bookJsText = readGitFile('source/book.js', { required: false, label: 'source/book.js' }) || '';

  return {
    manifest,
    index,
    records,
    contentText,
    bookJsText,
    sourceMode: 'git-rev',
    sourceGitRev: resolvedRev,
    workingTreeDirty: false
  };
}

function loadBookWorkingTree(repoPath) {
  const knowledge = loadKnowledge(repoPath, { requireManifest: false });
  const manifest = knowledge.manifest?.value || {};
  const records = knowledge.records.map(({ entry, record, file }) => ({
    entry,
    record,
    raw: fs.readFileSync(file, 'utf8')
  }));

  const contentFile = path.join(repoPath, 'data', 'content.js');
  const bookJsFile = path.join(repoPath, 'source', 'book.js');
  const contentText = fs.existsSync(contentFile) ? fs.readFileSync(contentFile, 'utf8') : '';
  const bookJsText = fs.existsSync(bookJsFile) ? fs.readFileSync(bookJsFile, 'utf8') : '';

  const top = gitExec(repoPath, ['rev-parse', '--show-toplevel'], { optional: true });
  let sourceGitRev = null;
  let workingTreeDirty = null;
  if (top && fs.realpathSync(top.trim()) === repoPath) {
    const head = gitExec(repoPath, ['rev-parse', '--verify', 'HEAD'], { optional: true });
    sourceGitRev = head ? head.trim() : null;
    const status = gitExec(repoPath, ['status', '--porcelain=v1'], { optional: true });
    workingTreeDirty = status !== null ? status.trim().length > 0 : null;
  }

  return {
    manifest,
    index: knowledge.index,
    records,
    contentText,
    bookJsText,
    sourceMode: 'working-tree',
    sourceGitRev,
    workingTreeDirty
  };
}

function detectModulesAndComponents(contentText, bookJsText) {
  const detectedModules = new Set();
  const detectedComponents = new Set();

  if (contentText) {
    if (/labGlossary|widget\.glossary-search|bk-term/u.test(contentText)) detectedModules.add('glossary');
    if (/labSelfTest|widget\.self-test|page\.self-test|page\.quiz/u.test(contentText)) {
      detectedModules.add('self-test');
      detectedComponents.add('self-test');
    }
    if (/labFaq|widget\.faq-accordion|data-wk-comp=["']faq-accordion["']|page\.faq/u.test(contentText)) {
      detectedModules.add('faq');
      detectedComponents.add('faq-accordion');
    }
    if (/bkMemoryHost|memory-snapshot/u.test(contentText)) detectedModules.add('memory-snapshot');

    for (const m of contentText.matchAll(/data-wk-comp\s*=\s*["']([a-z0-9-]+)["']/gi)) {
      const compId = m[1].toLowerCase();
      if (KNOWN_COMPONENTS.has(compId)) detectedComponents.add(compId);
    }
  }

  if (bookJsText) {
    for (const [fnName, compId] of COMPONENT_INIT_MAP) {
      if (new RegExp(`\\b${fnName}\\s*\\(`).test(bookJsText)) {
        detectedComponents.add(compId);
      }
    }
  }

  return {
    detectedModules: [...detectedModules],
    detectedComponents: [...detectedComponents]
  };
}

export function extractBookStyle(ref, { opsRoot = null, rev = null } = {}) {
  const loc = resolveBookLocation(ref, { opsRoot });
  const loaded = rev ? loadBookAtGitRev(loc.repoPath, rev) : loadBookWorkingTree(loc.repoPath);
  const { manifest, index, records, contentText, bookJsText } = loaded;

  const portableRules = [];
  const bookOnlyRules = [];
  const unclassifiedRules = [];

  for (const { entry, record, raw } of records) {
    if (!record) continue;
    if (record.role === 'consumption-receipt') continue;
    if (record.visibility !== 'shareable') continue;
    const isStyleKind = STYLE_RULE_KINDS.has(record.kind);
    const inStyleGroup = Array.isArray(entry.groupIds) && entry.groupIds.some((g) => /writing-style|diagram-style|style/i.test(g));
    if (!isStyleKind && !inStyleGroup) continue;

    const item = {
      id: entry.id,
      kind: record.kind || 'writing-style',
      styleScope: record.styleScope || null,
      path: entry.path,
      title: record.display?.title || entry.id,
      summary: record.display?.summary || entry.summary,
      readWhen: entry.readWhen || [],
      markdownBody: stripMachineBlock(raw, 'kb-record')
    };
    if (record.styleScope === 'portable') portableRules.push(item);
    else if (record.styleScope === 'book-only') bookOnlyRules.push(item);
    else unclassifiedRules.push(item);
  }

  const themePreset = manifest.themePreset || manifest.styleRecipe?.defaultTheme || 'jacky-blog-book';
  const { detectedModules, detectedComponents } = detectModulesAndComponents(contentText, bookJsText);
  const hasExplicitStyleRecipe = Boolean(
    manifest.styleRecipe && typeof manifest.styleRecipe === 'object' && !Array.isArray(manifest.styleRecipe)
  );
  const persistedRecipe = hasExplicitStyleRecipe
    ? normalizeStyleRecipe(manifest.styleRecipe, themePreset)
    : null;

  const styleRecipe = persistedRecipe
    ? {
        defaultTheme: themePreset,
        recommendedModules: uniqueStrings([...persistedRecipe.recommendedModules, ...detectedModules]),
        recommendedComponents: uniqueStrings([...persistedRecipe.recommendedComponents, ...detectedComponents]),
        visualPolicy: clonePlainObject(persistedRecipe.visualPolicy),
        referenceSkills: [...persistedRecipe.referenceSkills]
      }
    : {
        defaultTheme: themePreset,
        recommendedModules: detectedModules,
        recommendedComponents: detectedComponents,
        visualPolicy: {},
        referenceSkills: []
      };

  const hasVideo = Array.isArray(manifest.assets) && manifest.assets.some((a) => /\.(mp4|webm)$/i.test(a.path || ''));

  return {
    sourceProject: loc.projectKey,
    repoPath: loc.repoPath,
    sourceMode: loaded.sourceMode,
    sourceGitRev: loaded.sourceGitRev,
    workingTreeDirty: loaded.workingTreeDirty,
    bookId: index.bookId,
    title: index.title || loc.opsRecord?.title || index.bookId,
    version: index.version,
    bookTypes: index.bookTypes || loc.opsRecord?.bookTypes || [],
    styleOrigin: manifest.styleOrigin || index.styleOrigin || null,
    themePreset,
    engineVersion: manifest.engineVersion || null,
    hasExplicitStyleRecipe,
    styleRecipe,
    portableRules,
    bookOnlyRules,
    unclassifiedRules,
    detectedModules,
    detectedComponents,
    signals: {
      hasVideo,
      assetCount: Array.isArray(manifest.assets) ? manifest.assets.length : 0,
      figureCount: Array.isArray(manifest.figures) ? manifest.figures.length : 0
    }
  };
}

function resolveStyleStorageDir(scope, opsRoot) {
  if (scope === 'shared') return SHARED_STYLES_DIR;
  const resolvedOps = discoverOpsRoot(opsRoot);
  if (!resolvedOps) fail('missing_ops_root', 'Cannot access personal styles: web-knowledge-ops root not found (pass --ops-root)');
  return path.join(resolvedOps, 'styles');
}

function atomicWriteFile(destPath, content) {
  fs.mkdirSync(path.dirname(destPath), { recursive: true });
  const tmpPath = `${destPath}.tmp-${crypto.randomUUID()}`;
  try {
    fs.writeFileSync(tmpPath, content, { flag: 'wx', encoding: 'utf8' });
    fs.renameSync(tmpPath, destPath);
  } finally {
    if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
  }
}

export function createStyleDraft({
  fromBook,
  rev = null,
  slug = null,
  title = null,
  parent = null,
  scope = 'personal',
  opsRoot = null,
  version = null,
  output = null
} = {}) {
  if (!fromBook) fail('invalid_arguments', 'draft requires --from-book <project-key | bookId | path>');
  if (!['personal', 'shared'].includes(scope)) fail('invalid_arguments', '--scope must be personal or shared');

  const extracted = extractBookStyle(fromBook, { opsRoot, rev });

  let parentStyle = null;
  let parentStyleId = null;
  const warnings = [];

  if (parent) {
    parentStyle = findStyle(parent, { opsRoot });
    parentStyleId = parentStyle.styleId;
  } else if (extracted.styleOrigin?.mode === 'style' && extracted.styleOrigin?.styleId) {
    parentStyleId = extracted.styleOrigin.styleId;
    try {
      parentStyle = findStyle(parentStyleId, { opsRoot });
    } catch {
      warnings.push(`Book styleOrigin parent ${parentStyleId} is not installed locally; keeping parentStyleId reference only.`);
    }
  }

  const finalSlug = sanitizeSlug(
    slug || parentStyle?.slug || extracted.sourceProject || extracted.bookId.replace(/^book\./, '')
  );
  const finalTitle = String(title || parentStyle?.title || `${extracted.title} 写作风格配方`).trim();

  let nextVersion = version;
  if (!nextVersion) {
    if (parentStyle) {
      const parts = String(parentStyle.version || '1.0.0').split('.').map((n) => Number(n) || 0);
      nextVersion = `${parts[0] || 1}.${(parts[1] || 0) + 1}.0`;
    } else {
      nextVersion = '1.0.0';
    }
  }

  const today = new Date().toISOString().slice(0, 10);

  const recommendedModules = extracted.hasExplicitStyleRecipe
    ? [...extracted.styleRecipe.recommendedModules]
    : (extracted.detectedModules.length
        ? [...extracted.detectedModules]
        : [...(parentStyle?.recommendedModules || [])]);

  const recommendedComponents = extracted.hasExplicitStyleRecipe
    ? [...extracted.styleRecipe.recommendedComponents]
    : uniqueStrings([
        ...(parentStyle?.recommendedComponents || []),
        ...extracted.detectedComponents
      ]);

  const visualPolicy = extracted.hasExplicitStyleRecipe
    ? clonePlainObject(extracted.styleRecipe.visualPolicy)
    : clonePlainObject(parentStyle?.visualPolicy || {});

  const referenceSkills = extracted.hasExplicitStyleRecipe
    ? [...extracted.styleRecipe.referenceSkills]
    : [...(parentStyle?.referenceSkills || [])];

  const derivedEntry = {
    bookId: extracted.bookId,
    ...(extracted.sourceProject ? { project: extracted.sourceProject } : {}),
    version: extracted.version,
    sourceMode: extracted.sourceMode,
    ...(extracted.sourceGitRev ? { gitRev: extracted.sourceGitRev } : {})
  };

  const meta = {
    schemaVersion: 1,
    status: 'draft',
    styleId: null,
    slug: finalSlug,
    title: finalTitle,
    version: nextVersion,
    scope,
    parentStyleId,
    derivedFrom: [
      ...(parentStyle?.derivedFrom || []),
      derivedEntry
    ],
    defaultTheme: extracted.styleRecipe.defaultTheme,
    recommendedModules,
    recommendedComponents,
    visualPolicy,
    referenceSkills,
    updatedAt: today
  };

  const sections = [];

  if (extracted.portableRules.length) {
    if (extracted.portableRules.length === 1 && extracted.portableRules[0].id === 'rule.inherited-style-profile') {
      sections.push(stripLeadingPreamble(extracted.portableRules[0].markdownBody));
    } else {
      const formatted = extracted.portableRules.map((r, i) => [
        `### ${i + 1}. ${r.title} (\`${r.id}\`)`,
        '',
        `> 摘要：${r.summary}`,
        '',
        stripLeadingPreamble(r.markdownBody)
      ].join('\n')).join('\n\n');
      sections.push(`## 一、可跨书复用的写作、作图与交互准则\n\n${formatted}`);
    }
  }

  if (extracted.unclassifiedRules.length) {
    const rawUnclassified = extracted.unclassifiedRules.map((r, i) => [
      `### 待提炼 ${i + 1}. ${r.title} (\`${r.id}\`)`,
      '',
      `> 摘要：${r.summary}`,
      '',
      stripLeadingPreamble(r.markdownBody)
    ].join('\n')).join('\n\n');
    sections.push([
      '## 待去题材化整理的源书规则（需先剔除旧书专属主题/章节/产品名再执行 seal）',
      '',
      '<!-- WK_DRAFT_TODO: decontextualize-rules -->',
      '',
      '> 下列源书规则未声明 `styleScope: "portable"`，通常混有具体题材、章节顺序或专有产品要求。请提炼为通用写作/作图原则，删去旧书专属内容并删除上方 `WK_DRAFT_TODO` 标记后再运行 `styles.mjs seal`。',
      '',
      rawUnclassified
    ].join('\n'));
  }

  if (!extracted.portableRules.length && !extracted.unclassifiedRules.length) {
    sections.push([
      '## 一、写作、作图与交互准则',
      '',
      '<!-- WK_DRAFT_TODO: write-style-rules -->',
      '',
      '> 源书暂无可蒸馏的 `writing-style` / `diagram-style` 条目，请补充表述红线、叙事推进、配图与交互偏好后删除上方 `WK_DRAFT_TODO` 标记。'
    ].join('\n'));
  }

  const combinedSoFar = sections.join('\n\n');
  const anchorStats = extractAnchorStats(combinedSoFar);
  if (!anchorStats.hasValidAnchors) {
    sections.push([
      '## 金标准语感样本（Few-shot Anchors）',
      '',
      '<!-- WK_DRAFT_TODO: add-few-shot-anchors -->',
      '',
      `> 建议从 \`${extracted.bookId}@${extracted.version}\` 摘录 2~3 段你最满意的正文片段（每段用 \`>\` 引用块），帮助后续新书精准对齐语感；补完后请删除上方 \`WK_DRAFT_TODO\` 标记再执行 \`seal\`。`
    ].join('\n'));
  }

  const sourceLine = extracted.sourceGitRev
    ? `\`${extracted.bookId}@${extracted.version}\`（${extracted.sourceMode} · commit \`${extracted.sourceGitRev.slice(0, 12)}\`）`
    : `\`${extracted.bookId}@${extracted.version}\`（${extracted.sourceMode}）`;

  const content = [
    `# ${finalTitle}（草稿 · 未签发）`,
    '',
    `本风格草稿于 ${today} 抽取自 ${sourceLine}。请先完成规则去题材化、冲突收敛与金标准语感样本确认，再运行 \`styles.mjs seal\` 签发不可变 \`WKP-\` 风格码。`,
    '',
    `${FENCE}wk-style`,
    JSON.stringify(meta, null, 2),
    FENCE,
    '',
    sections.join('\n\n'),
    ''
  ].join('\n');

  const baseDir = resolveStyleStorageDir(scope, opsRoot);
  const draftId = mintCode('DRF').slice(4);
  const destPath = output
    ? path.resolve(output)
    : path.join(baseDir, 'drafts', `${finalSlug}--draft-${draftId}.md`);
  atomicWriteFile(destPath, content);

  const pendingTodos = findDraftTodos(content);
  return {
    ok: true,
    status: 'draft',
    draftPath: fs.realpathSync(destPath),
    slug: finalSlug,
    version: nextVersion,
    scope,
    parentStyleId,
    pendingTodos,
    hasValidAnchors: anchorStats.hasValidAnchors,
    warnings,
    sourceBook: {
      project: extracted.sourceProject,
      bookId: extracted.bookId,
      version: extracted.version,
      sourceMode: extracted.sourceMode,
      sourceGitRev: extracted.sourceGitRev,
      portableRuleCount: extracted.portableRules.length,
      unclassifiedRuleCount: extracted.unclassifiedRules.length,
      skippedBookOnlyRules: extracted.bookOnlyRules.map((r) => r.id)
    },
    nextStep: `Review/clean ${destPath}, remove any WK_DRAFT_TODO markers, then run: node scripts/styles.mjs seal "${destPath}"`
  };
}

export function sealStyleDraft({
  draftPath,
  opsRoot = null,
  keepDraft = false,
  allowNoAnchors = false,
  allowMissingParent = false
} = {}) {
  if (!draftPath || typeof draftPath !== 'string') {
    fail('invalid_arguments', 'seal requires <draft-file>');
  }
  const resolvedDraft = path.resolve(draftPath);
  if (!fs.existsSync(resolvedDraft) || !fs.statSync(resolvedDraft).isFile()) {
    fail('missing_draft', `Draft file does not exist: ${resolvedDraft}`);
  }

  const parsed = parseStyleFile(resolvedDraft, 'personal', { expectStatus: 'draft' });
  const pendingTodos = findDraftTodos(parsed.markdownBody);
  if (pendingTodos.length > 0) {
    fail(
      'draft_incomplete',
      `Draft still contains unresolved WK_DRAFT_TODO markers: ${pendingTodos.join(', ')}. Clean the draft and remove those markers before sealing.`,
      { pendingTodos }
    );
  }

  const bodyWithoutPreamble = stripLeadingPreamble(parsed.markdownBody);
  if (bodyWithoutPreamble.length < 30) {
    fail('draft_empty', 'Draft body is too short to seal into a reusable style profile.');
  }

  const anchorStats = extractAnchorStats(parsed.markdownBody);
  if (!allowNoAnchors && !anchorStats.hasValidAnchors) {
    fail(
      'missing_few_shot_anchors',
      'Draft must include at least one substantive Few-shot Anchor blockquote under a "金标准语感样本" / "Few-shot Anchors" heading before sealing (or pass --allow-no-anchors).'
    );
  }

  if (parsed.parentStyleId && !allowMissingParent) {
    findStyle(parsed.parentStyleId, { opsRoot });
  }

  const existing = listStyles({ opsRoot, includeBody: false, includeDrafts: false });
  const existingIds = new Set(existing.map((s) => s.styleId));
  let styleId = mintStyleId();
  while (existingIds.has(styleId)) styleId = mintStyleId();

  const today = new Date().toISOString().slice(0, 10);
  const targetDir = resolveStyleStorageDir(parsed.scope, opsRoot);
  const fileName = `${parsed.slug}--${styleId.toLowerCase()}.md`;
  const destPath = path.join(targetDir, fileName);

  const sealedBody = [
    `# ${parsed.title} (\`${styleId}\`)`,
    '',
    `本风格配方于 ${today} 冻结签发为不可变快照 \`${styleId}\`（\`${parsed.slug}\` v${parsed.version}）。如需调整，请基于新书重新 \`draft\` 并签发新版本，不要直接修改本文件。`,
    '',
    bodyWithoutPreamble
  ].join('\n').trim();

  const metaForHash = {
    schemaVersion: 1,
    styleId,
    slug: parsed.slug,
    title: parsed.title,
    version: parsed.version,
    parentStyleId: parsed.parentStyleId || null,
    defaultTheme: parsed.defaultTheme,
    recommendedModules: parsed.recommendedModules,
    recommendedComponents: parsed.recommendedComponents,
    visualPolicy: parsed.visualPolicy,
    referenceSkills: parsed.referenceSkills
  };
  const contentHash = computeStyleContentHash(metaForHash, sealedBody);

  const finalMeta = {
    schemaVersion: 1,
    status: 'frozen',
    styleId,
    slug: parsed.slug,
    title: parsed.title,
    version: parsed.version,
    scope: parsed.scope,
    parentStyleId: parsed.parentStyleId || null,
    derivedFrom: Array.isArray(parsed.derivedFrom) ? parsed.derivedFrom : [],
    defaultTheme: parsed.defaultTheme,
    recommendedModules: parsed.recommendedModules,
    recommendedComponents: parsed.recommendedComponents,
    visualPolicy: parsed.visualPolicy,
    referenceSkills: parsed.referenceSkills,
    sealedAt: today,
    updatedAt: today,
    contentHash
  };

  const finalMarkdown = [
    `# ${parsed.title} (\`${styleId}\`)`,
    '',
    `本风格配方于 ${today} 冻结签发为不可变快照 \`${styleId}\`（\`${parsed.slug}\` v${parsed.version}）。如需调整，请基于新书重新 \`draft\` 并签发新版本，不要直接修改本文件。`,
    '',
    `${FENCE}wk-style`,
    JSON.stringify(finalMeta, null, 2),
    FENCE,
    '',
    bodyWithoutPreamble,
    ''
  ].join('\n');

  // Verify hash consistency with stripMachineBlock before writing
  const checkBody = stripMachineBlock(finalMarkdown, 'wk-style');
  const verifiedHash = computeStyleContentHash(metaForHash, checkBody);
  if (verifiedHash !== contentHash) {
    fail('internal_hash_mismatch', 'Computed style contentHash failed self-check');
  }

  atomicWriteFile(destPath, finalMarkdown);
  if (!keepDraft && fs.existsSync(resolvedDraft)) {
    fs.unlinkSync(resolvedDraft);
  }

  return {
    ok: true,
    status: 'frozen',
    styleId,
    slug: parsed.slug,
    version: parsed.version,
    scope: parsed.scope,
    parentStyleId: finalMeta.parentStyleId,
    contentHash,
    anchorCount: anchorStats.anchorCount,
    filePath: fs.realpathSync(destPath),
    draftRemoved: !keepDraft
  };
}

export function diffBookAgainstStyle({
  book,
  bookRev = null,
  style = null,
  fromBook = null,
  rev = null,
  opsRoot = null
} = {}) {
  if (!book) fail('invalid_arguments', 'diff requires --book <project-key | bookId | path>');
  if (!style && !fromBook) fail('invalid_arguments', 'diff requires --style <WKP-id|slug> or --from-book <project-key|path>');
  if (style && fromBook) fail('invalid_arguments', 'Pass either --style or --from-book, not both');
  if (rev && !fromBook) fail('invalid_arguments', '--rev can only be used together with --from-book');

  const current = extractBookStyle(book, { opsRoot, rev: bookRev });
  let targetSummary;
  let targetRecipe;
  let ruleHeadings = [];

  if (style) {
    const profile = findStyle(style, { opsRoot });
    targetSummary = {
      mode: 'style',
      styleId: profile.styleId,
      slug: profile.slug,
      version: profile.version,
      title: profile.title,
      integrity: profile.integrity
    };
    targetRecipe = normalizeStyleRecipe(profile, profile.defaultTheme);
    ruleHeadings = extractHeadings(profile.markdownBody);
  } else {
    const src = extractBookStyle(fromBook, { opsRoot, rev });
    targetSummary = {
      mode: 'book',
      project: src.sourceProject,
      bookId: src.bookId,
      version: src.version,
      sourceMode: src.sourceMode,
      ...(src.sourceGitRev ? { sourceGitRev: src.sourceGitRev } : {}),
      title: src.title
    };
    targetRecipe = normalizeStyleRecipe(src.styleRecipe, src.themePreset);
    ruleHeadings = src.portableRules.map((r) => `${r.id}: ${r.title}`);
  }

  const structuralGaps = [];

  if (current.themePreset !== targetRecipe.defaultTheme) {
    structuralGaps.push({
      kind: 'theme',
      detail: `当前主题为 ${current.themePreset}，目标配方建议 ${targetRecipe.defaultTheme}`
    });
  }

  const curMods = new Set(current.detectedModules);
  for (const mod of targetRecipe.recommendedModules) {
    if (!curMods.has(mod)) {
      structuralGaps.push({
        kind: 'module',
        detail: `缺少目标配方推荐的内容模块：${mod}`
      });
    }
  }

  const curVisual = current.styleRecipe.visualPolicy || {};
  const tgtVisual = targetRecipe.visualPolicy || {};
  for (const key of ['illustrationSkill', 'coverImageSkill', 'voiceSkill', 'forbidCodeFallbackDiagrams']) {
    if (tgtVisual[key] !== undefined && curVisual[key] !== tgtVisual[key]) {
      structuralGaps.push({
        kind: 'visual-policy',
        field: key,
        detail: `visualPolicy.${key} 不一致：当前为 ${JSON.stringify(curVisual[key] ?? null)}，目标为 ${JSON.stringify(tgtVisual[key])}`
      });
    }
  }

  if (!current.styleOrigin) {
    structuralGaps.push({
      kind: 'lineage',
      detail: '当前书尚未在 book.build.json 记录 styleOrigin 风格溯源'
    });
  } else if (targetSummary.mode === 'style') {
    if (current.styleOrigin.mode !== 'style' || current.styleOrigin.styleId !== targetSummary.styleId) {
      const originDesc = current.styleOrigin.styleId || current.styleOrigin.sourceBookId || current.styleOrigin.mode;
      structuralGaps.push({
        kind: 'lineage',
        detail: `当前书 styleOrigin（${originDesc}）与目标冻结风格 ${targetSummary.styleId} 不一致`
      });
    }
  } else if (targetSummary.mode === 'book') {
    if (current.styleOrigin.mode !== 'book' || current.styleOrigin.sourceBookId !== targetSummary.bookId) {
      const originDesc = current.styleOrigin.styleId || current.styleOrigin.sourceBookId || current.styleOrigin.mode;
      structuralGaps.push({
        kind: 'lineage',
        detail: `当前书 styleOrigin（${originDesc}）与目标参照书 ${targetSummary.bookId} 不一致`
      });
    } else if (targetSummary.sourceGitRev && current.styleOrigin.sourceGitRev && current.styleOrigin.sourceGitRev !== targetSummary.sourceGitRev) {
      structuralGaps.push({
        kind: 'lineage',
        detail: `当前书继承自旧 commit（${current.styleOrigin.sourceGitRev.slice(0, 12)}），目标书版本为 ${targetSummary.sourceGitRev.slice(0, 12)}`
      });
    }
  }

  if (current.portableRules.length === 0) {
    structuralGaps.push({
      kind: 'portable-rules',
      detail: current.unclassifiedRules.length > 0
        ? `当前书仅有 ${current.unclassifiedRules.length} 条未拆分 styleScope 的旧版规则，尚未沉淀 portable 级跨书写作规则`
        : '当前书尚未包含任何 styleScope: "portable" 的写作/作图风格规则'
    });
  }

  return {
    ok: true,
    checkScope: 'structural-and-provenance-only',
    semanticReviewRequired: true,
    semanticReviewNotice: '本命令仅执行结构、配方元数据与风格溯源预检；structuralGapCount 为 0 不代表正文口吻、叙事推进或配图节奏已对齐，仍须由 AI 对照目标风格规则正文与金标准语感样本执行语义评审。',
    currentBook: {
      project: current.sourceProject,
      bookId: current.bookId,
      version: current.version,
      sourceMode: current.sourceMode,
      ...(current.sourceGitRev ? { sourceGitRev: current.sourceGitRev } : {}),
      styleOrigin: current.styleOrigin,
      themePreset: current.themePreset,
      engineVersion: current.engineVersion,
      detectedModules: current.detectedModules,
      detectedComponents: current.detectedComponents,
      styleRecipe: current.styleRecipe,
      portableRuleIds: current.portableRules.map((r) => r.id),
      bookOnlyRuleIds: current.bookOnlyRules.map((r) => r.id),
      unclassifiedRuleIds: current.unclassifiedRules.map((r) => r.id)
    },
    target: targetSummary,
    targetRecipeSummary: {
      ...targetRecipe,
      ruleHeadings
    },
    structuralGapCount: structuralGaps.length,
    structuralGaps
  };
}

const HELP = [
  'Web Knowledge Style Profile Manager (Immutable WKP --p snapshots · Node stdlib only)',
  '',
  'Commands:',
  '  list [--include-drafts] [--ops-root <dir>] [--json]',
  '  show <WKP-id | slug> [--ops-root <dir>] [--json]',
  '  verify [--ops-root <dir>] [--json]',
  '  inspect-book <project-key | bookId | path> [--rev <git-rev>] [--ops-root <dir>] [--json]',
  '  draft --from-book <project-key | bookId | path> [--rev <git-rev>] [--slug <slug>]',
  '        [--title <title>] [--parent <WKP-id | slug>] [--version <semver>]',
  '        [--scope personal|shared] [--output <file>] [--ops-root <dir>] [--json]',
  '  seal <draft-file> [--keep-draft] [--allow-no-anchors] [--allow-missing-parent]',
  '       [--ops-root <dir>] [--json]',
  '  diff --book <project-key | bookId | path> [--book-rev <git-rev>]',
  '       (--style <WKP-id | slug> | --from-book <project-key | bookId | path> [--rev <git-rev>])',
  '       [--ops-root <dir>] [--json]',
  '',
  'Note: "distill" is an alias for "draft" (creates a reviewable draft; run "seal" to mint an immutable WKP code).',
  'Shared starter styles live in web-knowledge/assets/styles/.',
  'Personal self-evolving styles & drafts live in web-knowledge-ops/styles/ (Git-ignored).'
].join('\n');

export function main(argv = process.argv.slice(2)) {
  if (!argv.length || argv.includes('--help') || argv.includes('-h')) {
    console.log(HELP);
    return;
  }
  const cmd = argv[0];
  const opts = { json: false, includeDrafts: false, keepDraft: false, allowNoAnchors: false, allowMissingParent: false };
  const positional = [];
  const valueFlags = new Set([
    '--ops-root', '--from-book', '--rev', '--book-rev', '--slug', '--title',
    '--parent', '--scope', '--version', '--book', '--style', '--p', '--output'
  ]);

  for (let i = 1; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--json') opts.json = true;
    else if (a === '--include-drafts') opts.includeDrafts = true;
    else if (a === '--keep-draft') opts.keepDraft = true;
    else if (a === '--allow-no-anchors') opts.allowNoAnchors = true;
    else if (a === '--allow-missing-parent') opts.allowMissingParent = true;
    else if (valueFlags.has(a)) {
      const val = argv[++i];
      if (val === undefined || val.startsWith('--')) fail('invalid_arguments', `${a} requires a value`);
      if (a === '--ops-root') opts.opsRoot = val;
      else if (a === '--from-book') opts.fromBook = val;
      else if (a === '--rev') opts.rev = val;
      else if (a === '--book-rev') opts.bookRev = val;
      else if (a === '--slug') opts.slug = val;
      else if (a === '--title') opts.title = val;
      else if (a === '--parent') opts.parent = val;
      else if (a === '--scope') opts.scope = val;
      else if (a === '--version') opts.version = val;
      else if (a === '--book') opts.book = val;
      else if (a === '--style' || a === '--p') opts.style = val;
      else if (a === '--output') opts.output = val;
    } else if (!a.startsWith('-')) {
      positional.push(a);
    } else {
      fail('invalid_arguments', `Unknown option: ${a}`);
    }
  }

  let result;
  if (cmd === 'list') {
    const styles = listStyles({ opsRoot: opts.opsRoot, includeDrafts: opts.includeDrafts });
    result = { ok: true, count: styles.length, styles };
  } else if (cmd === 'show') {
    const target = positional[0] || opts.style;
    const style = findStyle(target, { opsRoot: opts.opsRoot });
    const { raw, ...clean } = style;
    result = { ok: true, style: clean };
  } else if (cmd === 'verify') {
    result = verifyStyles({ opsRoot: opts.opsRoot });
    if (!result.ok) process.exitCode = 1;
  } else if (cmd === 'inspect-book') {
    const target = positional[0] || opts.fromBook || opts.book;
    result = { ok: true, book: extractBookStyle(target, { opsRoot: opts.opsRoot, rev: opts.rev }) };
  } else if (cmd === 'draft' || cmd === 'distill') {
    result = createStyleDraft(opts);
    if (cmd === 'distill') {
      result.note = '"distill" creates a reviewable draft; clean/review rules & Few-shot Anchors, then run "seal" to mint an immutable WKP code.';
    }
  } else if (cmd === 'seal') {
    result = sealStyleDraft({
      draftPath: positional[0],
      opsRoot: opts.opsRoot,
      keepDraft: opts.keepDraft,
      allowNoAnchors: opts.allowNoAnchors,
      allowMissingParent: opts.allowMissingParent
    });
  } else if (cmd === 'diff') {
    result = diffBookAgainstStyle(opts);
  } else {
    fail('invalid_arguments', `Unknown command: ${cmd}`);
  }

  if (opts.json) {
    console.log(JSON.stringify(result, null, 2));
  } else if (cmd === 'list') {
    console.log(`Available Writing Style Profiles (${result.count}):\n`);
    for (const s of result.styles) {
      const idLabel = s.styleId || '[DRAFT]';
      console.log(`- ${idLabel}  [${s.scope}/${s.status}]  slug=${s.slug}  v${s.version}  theme=${s.defaultTheme}`);
      console.log(`  ${s.title}${s.parentStyleId ? ` (parent: ${s.parentStyleId})` : ''}${s.integrity === 'modified' ? ' [TAMPERED]' : ''}`);
    }
  } else {
    console.log(JSON.stringify(result, null, 2));
  }
}

function resolveRealPath(targetPath) {
  try { return fs.realpathSync(targetPath); } catch { return path.resolve(targetPath); }
}

function isMain() {
  if (!process.argv[1]) return false;
  return resolveRealPath(process.argv[1]) === resolveRealPath(__filename);
}

if (isMain()) {
  try {
    main();
  } catch (err) {
    console.error(JSON.stringify({
      ok: false,
      error: {
        code: err.code || 'style_error',
        message: err.message,
        ...(err.details ? { details: err.details } : {})
      }
    }, null, 2));
    process.exitCode = 1;
  }
}
