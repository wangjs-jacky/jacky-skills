#!/usr/bin/env node
/**
 * Generic OPS Live Report & Direction Calibrator scanner + CLI.
 * Lives exclusively in skills/create-ops/scripts/ so target OPS Skills stay 100% pure Markdown.
 *
 * Usage:
 *   node scripts/inspect-ops.mjs <target-ops-dir> [--output <rel-or-abs-html>] [--json] [--receipts <path>] [--today YYYY-MM-DD]
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderOpsReportHtml } from './render-ops-report.mjs';

const DEFAULT_STALE_DAYS = 45;

function toPosix(p) {
  return p.split(path.sep).join('/');
}

function unquoteYaml(raw) {
  const s = raw.trim();
  if (!s || s === 'null' || s === '~') return null;
  if (s === 'true') return true;
  if (s === 'false') return false;
  if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) {
    const inner = s.slice(1, -1);
    return s.startsWith('"')
      ? inner.replace(/\\"/g, '"').replace(/\\n/g, '\n').replace(/\\\\/g, '\\')
      : inner.replace(/''/g, "'");
  }
  if (s.startsWith('[') && s.endsWith(']')) {
    const inner = s.slice(1, -1).trim();
    if (!inner) return [];
    return inner
      .split(',')
      .map((part) => unquoteYaml(part))
      .filter((v) => v !== null && v !== '');
  }
  return s;
}

export function parseFrontmatter(markdown) {
  const text = String(markdown ?? '');
  const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
  if (!match) {
    return { data: {}, body: text, hasFrontmatter: false };
  }
  const rawYaml = match[1];
  const body = text.slice(match[0].length);
  const data = {};
  const lines = rawYaml.split(/\r?\n/);

  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim() || line.trim().startsWith('#')) {
      i++;
      continue;
    }
    const kv = line.match(/^([A-Za-z0-9_-]+)\s*:\s*(.*)$/);
    if (!kv) {
      i++;
      continue;
    }
    const key = kv[1];
    const rest = kv[2].trim();

    if (rest === '|' || rest === '>' || rest === '|-' || rest === '>-') {
      const blockLines = [];
      i++;
      while (i < lines.length && (/^\s+/.test(lines[i]) || lines[i].trim() === '')) {
        blockLines.push(lines[i].replace(/^\s{1,4}/, ''));
        i++;
      }
      data[key] = blockLines.join(rest.startsWith('>') ? ' ' : '\n').trim();
      continue;
    }

    if (rest === '') {
      const arr = [];
      const nestedObj = {};
      let sawList = false;
      let sawNested = false;
      i++;
      while (i < lines.length) {
        const sub = lines[i];
        if (!sub.trim() || sub.trim().startsWith('#')) {
          i++;
          continue;
        }
        if (!/^\s+/.test(sub)) break;
        const listItem = sub.match(/^\s+-\s+(.*)$/);
        if (listItem) {
          sawList = true;
          const val = unquoteYaml(listItem[1]);
          if (val !== null && val !== '') arr.push(val);
        } else {
          const subKv = sub.match(/^\s+([A-Za-z0-9_-]+)\s*:\s*(.*)$/);
          if (subKv) {
            sawNested = true;
            nestedObj[subKv[1]] = unquoteYaml(subKv[2]);
          }
        }
        i++;
      }
      if (sawList) data[key] = arr;
      else if (sawNested) data[key] = nestedObj;
      else data[key] = null;
      continue;
    }

    data[key] = unquoteYaml(rest);
    i++;
  }

  return { data, body, hasFrontmatter: true };
}

export function parseWkProjectBlock(markdown) {
  const match = String(markdown ?? '').match(/```wk-project\s*\r?\n([\s\S]*?)\r?\n```/);
  if (!match) return null;
  try {
    return JSON.parse(match[1]);
  } catch {
    return null;
  }
}

function cleanInlineMarkdown(text) {
  return String(text ?? '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/__([^_]+)__/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

function truncateText(text, maxLen = 220) {
  const s = cleanInlineMarkdown(text);
  if (s.length <= maxLen) return s;
  return `${s.slice(0, maxLen - 1).trim()}…`;
}

function extractTitle(body, fallback) {
  const m = String(body ?? '').match(/^#\s+(.+)$/m);
  return m ? cleanInlineMarkdown(m[1]) : fallback;
}

function extractSections(body) {
  const stripped = String(body ?? '').replace(/```[\s\S]*?```/g, '');
  const lines = stripped.split(/\r?\n/);
  const sections = [];
  let current = { heading: '', lines: [] };
  for (const line of lines) {
    const h2 = line.match(/^##\s+(.+)$/);
    if (h2) {
      if (current.heading || current.lines.length) {
        sections.push({ heading: current.heading, content: current.lines.join('\n').trim() });
      }
      current = { heading: cleanInlineMarkdown(h2[1]), lines: [] };
    } else {
      current.lines.push(line);
    }
  }
  if (current.heading || current.lines.length) {
    sections.push({ heading: current.heading, content: current.lines.join('\n').trim() });
  }
  return sections;
}

function firstParagraph(text) {
  const blocks = String(text ?? '')
    .replace(/```[\s\S]*?```/g, '')
    .split(/\r?\n\s*\r?\n/)
    .map((b) => b.trim())
    .filter(Boolean);

  for (const b of blocks) {
    if (b.startsWith('#') || b.startsWith('|') || b.startsWith('<!--')) continue;
    const cleanedLines = b
      .split(/\r?\n/)
      .map((l) => l.replace(/^[-*]\s+/, '').trim())
      .filter(Boolean);
    if (cleanedLines.length) return cleanedLines.join(' ');
  }
  return '';
}

function extractBulletsOrSentences(content, maxItems = 3) {
  const lines = String(content ?? '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const bullets = lines
    .filter((l) => /^[-*]\s+/.test(l))
    .map((l) => truncateText(l.replace(/^[-*]\s+/, ''), 140))
    .filter(Boolean);
  if (bullets.length) return bullets.slice(0, maxItems);
  const para = firstParagraph(content);
  return para ? [truncateText(para, 180)] : [];
}

function extractListField(val) {
  if (Array.isArray(val)) {
    return val.map((v) => cleanInlineMarkdown(v)).filter(Boolean);
  }
  if (typeof val === 'string' && val.trim()) {
    return [cleanInlineMarkdown(val)];
  }
  return [];
}

function parseMarkdownTables(body) {
  const lines = String(body ?? '').split(/\r?\n/);
  const tables = [];
  let i = 0;
  while (i < lines.length - 1) {
    if (lines[i].trim().startsWith('|') && /^\|\s*[-:]+/.test(lines[i + 1].trim())) {
      const headers = lines[i]
        .trim()
        .replace(/^\||\|$/g, '')
        .split('|')
        .map((h) => cleanInlineMarkdown(h).toLowerCase());
      i += 2;
      const rows = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        const cells = lines[i]
          .trim()
          .replace(/^\||\|$/g, '')
          .split('|')
          .map((c) => c.trim());
        const row = {};
        headers.forEach((h, idx) => {
          row[h] = cells[idx] ?? '';
        });
        rows.push(row);
        i++;
      }
      tables.push({ headers, rows });
      continue;
    }
    i++;
  }
  return tables;
}

function normalizeDate(val) {
  if (!val) return null;
  const s = String(val).trim();
  if (!s || s === '—' || s === '-' || s === 'null' || s === 'none') return null;
  const m = s.match(/(\d{4}-\d{2}-\d{2})/);
  if (!m) return null;
  const d = new Date(`${m[1]}T00:00:00Z`);
  return Number.isNaN(d.getTime()) ? null : m[1];
}

function diffDays(todayIso, dateIso) {
  if (!todayIso || !dateIso) return null;
  const t1 = Date.parse(`${todayIso}T00:00:00Z`);
  const t2 = Date.parse(`${dateIso}T00:00:00Z`);
  if (Number.isNaN(t1) || Number.isNaN(t2)) return null;
  return Math.max(0, Math.round((t1 - t2) / 86400000));
}

function normalizeStatus(rawStatus) {
  const s = String(rawStatus ?? '').trim().toLowerCase();
  if (!s) return 'documented';
  if (['verified', 'confirmed', 'passed', 'active-verified'].includes(s)) return 'verified';
  if (['partial', 'draft', 'in-progress', 'in_progress', 'source-example', 'experimental', 'provisional'].includes(s)) {
    return 'partial';
  }
  if (['deprecated', 'obsolete', 'retired', 'archived'].includes(s)) return 'deprecated';
  return 'documented';
}

function extractBodyExcerpt(body, maxLen = 1400) {
  const cleaned = String(body ?? '')
    .replace(/```wk-project[\s\S]*?```/g, '')
    .replace(/^#\s+.+\r?\n?/, '')
    .trim();
  if (cleaned.length <= maxLen) return cleaned;
  return `${cleaned.slice(0, maxLen).trim()}\n…`;
}

function isIgnoredName(name) {
  return (
    name.startsWith('.') ||
    name === 'local' ||
    name === 'node_modules' ||
    /\.local\./i.test(name)
  );
}

function countLocalFiles(rootDir) {
  let count = 0;
  function walk(dir, insideLocal) {
    let entries;
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const ent of entries) {
      if (ent.name === '.git' || ent.name === 'node_modules') continue;
      const full = path.join(dir, ent.name);
      if (ent.isDirectory()) {
        walk(full, insideLocal || ent.name === 'local');
      } else if (insideLocal || /\.local\./i.test(ent.name)) {
        count++;
      }
    }
  }
  walk(rootDir, false);
  return count;
}

function checkLocalIgnored(rootDir) {
  const giPath = path.join(rootDir, '.gitignore');
  if (!fs.existsSync(giPath)) return false;
  const content = fs.readFileSync(giPath, 'utf8');
  return content
    .split(/\r?\n/)
    .map((l) => l.trim())
    .some((l) => l === 'local/' || l === '**/local/' || l === 'local');
}

function walkMarkdownFiles(dir, { excludeIndex = true } = {}) {
  const results = [];
  function walk(cur) {
    let items;
    try {
      items = fs.readdirSync(cur, { withFileTypes: true });
    } catch {
      return;
    }
    items.sort((a, b) => a.name.localeCompare(b.name));
    for (const ent of items) {
      if (isIgnoredName(ent.name)) continue;
      const full = path.join(cur, ent.name);
      if (ent.isDirectory()) {
        walk(full);
      } else if (ent.isFile() && ent.name.endsWith('.md')) {
        if (excludeIndex && ent.name.toLowerCase() === 'index.md') continue;
        results.push(full);
      }
    }
  }
  walk(dir);
  return results;
}

function parseEntryFile(filePath, targetDir, context, todayIso, staleDays) {
  const raw = fs.readFileSync(filePath, 'utf8');
  const { data: fm, body, hasFrontmatter } = parseFrontmatter(raw);
  const wkProject = parseWkProjectBlock(raw);
  const sections = extractSections(body);
  const relPath = toPosix(path.relative(targetDir, filePath));
  const baseName = path.basename(filePath, '.md');
  const fallbackName = baseName.toLowerCase() === 'index' ? context.key || context.collection : baseName;

  const title =
    (wkProject && wkProject.title) ||
    (typeof fm.title === 'string' && fm.title) ||
    extractTitle(body, fallbackName);

  const id =
    (wkProject && (wkProject.bookId || wkProject.project)) ||
    (typeof fm.id === 'string' && fm.id) ||
    (fm.operation && context.key ? `${context.collection}.${context.key}.${fm.operation}` : null) ||
    (context.key && baseName !== 'index'
      ? `${context.collection}.${context.key}.${baseName}`
      : context.key
        ? `${context.collection}.${context.key}`
        : `${context.collection}.${baseName}`);

  const summarySection = sections.find((s) =>
    /目标|能力与边界|背景与目标|定位与范围|概述|summary|scope/i.test(s.heading)
  );
  const summary =
    (typeof fm.summary === 'string' && truncateText(fm.summary, 240)) ||
    (typeof fm.description === 'string' && truncateText(fm.description, 240)) ||
    (summarySection && truncateText(firstParagraph(summarySection.content), 240)) ||
    truncateText(firstParagraph(body), 240);

  // Use-when & avoid-when extraction
  let useWhen = extractListField(fm.use_when ?? fm.useWhen);
  if (!useWhen.length) {
    const useSec = sections.find((s) => /适用|何时|前置条件|进入条件|use.?when/i.test(s.heading));
    if (useSec) useWhen = extractBulletsOrSentences(useSec.content, 2);
  }
  if (!useWhen.length && context.tableMeta?.summary) {
    useWhen = [truncateText(context.tableMeta.summary, 140)];
  }

  let avoidWhen = extractListField(fm.avoid_when ?? fm.avoidWhen);
  if (!avoidWhen.length) {
    const avoidSec = sections.find((s) => /避用|已知坑|坑与恢复|失败与恢复|限制与边界|avoid/i.test(s.heading));
    if (avoidSec) avoidWhen = extractBulletsOrSentences(avoidSec.content, 2);
  }

  const rawStatus =
    fm.status ??
    fm.confidence ??
    (wkProject && wkProject.status) ??
    context.tableMeta?.status ??
    null;

  const status = normalizeStatus(rawStatus);
  const lastVerified = normalizeDate(
    fm.last_verified ?? fm.lastVerified ?? fm.verified_at ?? context.tableMeta?.lastVerified
  );
  const updated = normalizeDate(
    fm.updated ?? fm.updated_at ?? (wkProject && wkProject.updatedAt) ?? fm.docs_checked
  );

  const ageDays = lastVerified ? diffDays(todayIso, lastVerified) : null;
  const isStale = status === 'verified' && ageDays !== null && ageDays > staleDays;

  const tags = [
    ...extractListField(fm.tags),
    ...extractListField(fm.aliases),
    ...(wkProject && Array.isArray(wkProject.bookTypes) ? wkProject.bookTypes : [])
  ].filter((v, idx, arr) => v && arr.indexOf(v) === idx);

  if (wkProject?.bookVersion) tags.push(wkProject.bookVersion);

  const lineCount = raw.split(/\r?\n/).length;

  return {
    id,
    title,
    kind: context.kind,
    collection: context.collection,
    key: context.key || '',
    filePath: relPath,
    status,
    rawStatus: rawStatus ? String(rawStatus) : null,
    lastVerified,
    updated,
    ageDays,
    isStale,
    hasFrontmatter,
    isWkProject: Boolean(wkProject),
    summary,
    useWhen,
    avoidWhen,
    tags,
    lineCount,
    sections: sections.map((s) => s.heading).filter(Boolean),
    bodyExcerpt: extractBodyExcerpt(body)
  };
}

function buildOperationTableMap(indexMarkdown) {
  const map = new Map();
  const tables = parseMarkdownTables(indexMarkdown);
  for (const tbl of tables) {
    const opHeader = tbl.headers.find((h) => /operation|操作|slug|id|名称/.test(h));
    if (!opHeader) continue;
    const statusHeader = tbl.headers.find((h) => /status|可信度|状态/.test(h));
    const dateHeader = tbl.headers.find((h) => /last_verified|verified|验证/.test(h));
    const summaryHeader = tbl.headers.find((h) => /适用|场景|用途|摘要|summary/.test(h));
    const refHeader = tbl.headers.find((h) => /ref|链接|说明|文件|path/.test(h));

    for (const row of tbl.rows) {
      const slug = cleanInlineMarkdown(row[opHeader] || '').replace(/`/g, '').trim();
      if (!slug) continue;
      const meta = {
        slug,
        status: statusHeader ? cleanInlineMarkdown(row[statusHeader]) : null,
        lastVerified: dateHeader ? normalizeDate(row[dateHeader]) : null,
        summary: summaryHeader ? cleanInlineMarkdown(row[summaryHeader]) : null,
        ref: refHeader ? row[refHeader] : null
      };
      map.set(slug, meta);
    }
  }
  return map;
}

function extractPlannedKeysFromCollectionIndex(indexMarkdown) {
  const keys = [];
  const tables = parseMarkdownTables(indexMarkdown);
  for (const tbl of tables) {
    const keyHeader = tbl.headers[0];
    if (!keyHeader) continue;
    for (const row of tbl.rows) {
      const val = cleanInlineMarkdown(row[keyHeader] || '').replace(/`/g, '').trim();
      if (val && /^[a-z0-9][a-z0-9-_]*$/i.test(val)) {
        keys.push(val);
      }
    }
  }
  return [...new Set(keys)];
}

function scanOpsModel(targetDir, skillInfo) {
  const modelPath = path.join(targetDir, 'references', 'ops-model.md');
  if (fs.existsSync(modelPath)) {
    const raw = fs.readFileSync(modelPath, 'utf8');
    const { body } = parseFrontmatter(raw);
    const sections = extractSections(body);
    const highlights = [];
    const intro = firstParagraph(body);
    if (intro) highlights.push(truncateText(intro, 190));
    for (const line of body.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (/^[-*]\s+/.test(trimmed)) {
        highlights.push(truncateText(trimmed.replace(/^[-*]\s+/, ''), 180));
      }
    }
    if (highlights.length < 3) {
      for (const sec of sections) {
        const p = firstParagraph(sec.content);
        if (p && !highlights.includes(truncateText(p, 190))) {
          highlights.push((sec.heading ? `${sec.heading}：` : '') + truncateText(p, 160));
        }
      }
    }
    return {
      present: true,
      filePath: 'references/ops-model.md',
      title: extractTitle(body, 'OPS 分类与方向模型'),
      highlights: highlights.slice(0, 6),
      excerpt: extractBodyExcerpt(body, 2200)
    };
  }

  // Graceful fallback when ops-model.md is missing (e.g., cloudflare-ops)
  const fallbackHighlights = [];
  if (skillInfo.description) fallbackHighlights.push(`范围摘要（SKILL.md）：${skillInfo.description}`);
  const schemaPath = path.join(targetDir, 'references', 'knowledge-schema.md');
  if (fs.existsSync(schemaPath)) {
    const raw = fs.readFileSync(schemaPath, 'utf8');
    const { body } = parseFrontmatter(raw);
    const p = firstParagraph(body);
    if (p) fallbackHighlights.push(`知识格式说明（knowledge-schema.md）：${truncateText(p, 180)}`);
  }
  return {
    present: false,
    filePath: 'references/ops-model.md',
    title: '缺少 references/ops-model.md',
    highlights: fallbackHighlights,
    excerpt: ''
  };
}

function loadReceipts(targetDir, receiptsPath) {
  const candidate = receiptsPath
    ? path.resolve(receiptsPath)
    : path.join(targetDir, 'local', 'calibration-receipts.json');
  if (!fs.existsSync(candidate)) return [];
  try {
    const parsed = JSON.parse(fs.readFileSync(candidate, 'utf8'));
    if (Array.isArray(parsed)) return parsed;
    if (Array.isArray(parsed?.receipts)) return parsed.receipts;
    if (Array.isArray(parsed?.consumptions)) return parsed.consumptions;
    return [];
  } catch {
    return [];
  }
}

export function scanOpsDirectory(targetDirInput, options = {}) {
  const targetDir = path.resolve(targetDirInput);
  if (!fs.existsSync(targetDir) || !fs.statSync(targetDir).isDirectory()) {
    throw new Error(`目标 OPS 目录不存在或不是文件夹：${targetDir}`);
  }

  const todayIso = normalizeDate(options.today) || new Date().toISOString().slice(0, 10);
  const staleDays = Number.isFinite(options.staleDays) ? options.staleDays : DEFAULT_STALE_DAYS;

  // Read SKILL.md
  const skillMdPath = path.join(targetDir, 'SKILL.md');
  let skillName = path.basename(targetDir);
  let skillDesc = '';
  let skillTitle = skillName;
  if (fs.existsSync(skillMdPath)) {
    const raw = fs.readFileSync(skillMdPath, 'utf8');
    const { data, body } = parseFrontmatter(raw);
    if (typeof data.name === 'string' && data.name.trim()) skillName = data.name.trim();
    if (typeof data.description === 'string') skillDesc = cleanInlineMarkdown(data.description);
    skillTitle = extractTitle(body, skillName);
  }

  const opsId = skillName;
  const opsKey = `${skillName.toLowerCase().replace(/[^a-z0-9-_]+/g, '-')}-${crypto
    .createHash('sha256')
    .update(opsId)
    .digest('hex')
    .slice(0, 8)}`;

  const opsModel = scanOpsModel(targetDir, { name: skillName, description: skillDesc });

  // Discover collections under references/ and optional root projects/
  const collectionSpecs = [];
  const refsDir = path.join(targetDir, 'references');
  if (fs.existsSync(refsDir) && fs.statSync(refsDir).isDirectory()) {
    const subdirs = fs
      .readdirSync(refsDir, { withFileTypes: true })
      .filter((d) => d.isDirectory() && !isIgnoredName(d.name) && d.name !== 'schemas')
      .sort((a, b) => a.name.localeCompare(b.name));

    for (const sub of subdirs) {
      const colDir = path.join(refsDir, sub.name);
      const hasIndex = fs.existsSync(path.join(colDir, 'index.md'));
      const children = fs.readdirSync(colDir, { withFileTypes: true });
      const hasNestedKey = children.some(
        (c) =>
          c.isDirectory() &&
          !isIgnoredName(c.name) &&
          (fs.existsSync(path.join(colDir, c.name, 'index.md')) ||
            fs.existsSync(path.join(colDir, c.name, 'operations')))
      );
      const hasDirectMd = children.some(
        (c) => c.isFile() && c.name.endsWith('.md') && !isIgnoredName(c.name) && c.name.toLowerCase() !== 'index.md'
      );
      if (hasIndex || hasNestedKey || (sub.name === 'operations' && hasDirectMd)) {
        collectionSpecs.push({ name: sub.name, dir: colDir });
      }
    }
  }

  const rootProjectsDir = path.join(targetDir, 'projects');
  if (
    fs.existsSync(rootProjectsDir) &&
    fs.statSync(rootProjectsDir).isDirectory() &&
    !collectionSpecs.some((c) => c.name === 'projects')
  ) {
    const children = fs.readdirSync(rootProjectsDir, { withFileTypes: true });
    const hasProjectContent =
      fs.existsSync(path.join(rootProjectsDir, 'index.md')) ||
      children.some((c) => c.isDirectory() && !isIgnoredName(c.name) && fs.existsSync(path.join(rootProjectsDir, c.name, 'index.md')));
    if (hasProjectContent) {
      collectionSpecs.push({ name: 'projects', dir: rootProjectsDir });
    }
  }

  const entries = [];
  const rawDensity = [];

  for (const col of collectionSpecs) {
    const colIndexPath = path.join(col.dir, 'index.md');
    const colIndexRaw = fs.existsSync(colIndexPath) ? fs.readFileSync(colIndexPath, 'utf8') : '';
    const plannedKeys = colIndexRaw ? extractPlannedKeysFromCollectionIndex(colIndexRaw) : [];

    const subItems = fs.readdirSync(col.dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
    const keyDirs = subItems.filter((d) => d.isDirectory() && !isIgnoredName(d.name));
    const directFiles = subItems.filter(
      (f) => f.isFile() && f.name.endsWith('.md') && !isIgnoredName(f.name) && f.name.toLowerCase() !== 'index.md'
    );

    const colKeysSeen = new Set();
    const colDensityBucket = [];

    for (const kd of keyDirs) {
      const keyName = kd.name;
      colKeysSeen.add(keyName);
      const keyDir = path.join(col.dir, keyName);
      const keyIndexPath = path.join(keyDir, 'index.md');
      let opTableMap = new Map();
      let keyTitle = keyName;

      const keyEntries = [];

      if (fs.existsSync(keyIndexPath)) {
        const keyIndexRaw = fs.readFileSync(keyIndexPath, 'utf8');
        opTableMap = buildOperationTableMap(keyIndexRaw);
        const isProject = col.name === 'projects' || Boolean(parseWkProjectBlock(keyIndexRaw));
        const keyEntry = parseEntryFile(
          keyIndexPath,
          targetDir,
          { kind: isProject ? 'project' : 'key-index', collection: col.name, key: keyName },
          todayIso,
          staleDays
        );
        keyTitle = keyEntry.title || keyName;
        entries.push(keyEntry);
        keyEntries.push(keyEntry);
      }

      const opsDir = path.join(keyDir, 'operations');
      const opEntries = [];
      if (fs.existsSync(opsDir) && fs.statSync(opsDir).isDirectory()) {
        const opFiles = walkMarkdownFiles(opsDir, { excludeIndex: true });
        for (const opFile of opFiles) {
          const slug = path.basename(opFile, '.md');
          const opEntry = parseEntryFile(
            opFile,
            targetDir,
            {
              kind: 'operation',
              collection: col.name,
              key: keyName,
              tableMeta: opTableMap.get(slug) || null
            },
            todayIso,
            staleDays
          );
          entries.push(opEntry);
          opEntries.push(opEntry);
        }
      } else {
        // Fallback: direct markdown guides inside <key>/ (excluding index.md)
        const directKeyFiles = fs
          .readdirSync(keyDir, { withFileTypes: true })
          .filter(
            (f) =>
              f.isFile() &&
              f.name.endsWith('.md') &&
              !isIgnoredName(f.name) &&
              f.name.toLowerCase() !== 'index.md'
          )
          .sort((a, b) => a.name.localeCompare(b.name));
        for (const df of directKeyFiles) {
          const fileEntry = parseEntryFile(
            path.join(keyDir, df.name),
            targetDir,
            { kind: 'guide', collection: col.name, key: keyName },
            todayIso,
            staleDays
          );
          entries.push(fileEntry);
          keyEntries.push(fileEntry);
        }
      }

      colDensityBucket.push({
        collection: col.name,
        key: keyName,
        title: keyTitle,
        opEntries,
        allEntries: [...opEntries, ...keyEntries]
      });
    }

    // Direct .md files inside collection (e.g., references/operations/*.md or references/methods/*.md)
    if (directFiles.length > 0) {
      const directEntries = [];
      for (const df of directFiles) {
        const entry = parseEntryFile(
          path.join(col.dir, df.name),
          targetDir,
          { kind: col.name === 'operations' ? 'operation' : 'guide', collection: col.name, key: '_root' },
          todayIso,
          staleDays
        );
        entries.push(entry);
        directEntries.push(entry);
      }
      colDensityBucket.push({
        collection: col.name,
        key: '_root',
        title: col.name,
        opEntries: col.name === 'operations' ? directEntries : [],
        allEntries: directEntries
      });
    }

    // Add planned-but-empty keys listed in <collection>/index.md
    for (const pk of plannedKeys) {
      if (!colKeysSeen.has(pk)) {
        colDensityBucket.push({
          collection: col.name,
          key: pk,
          title: pk,
          opEntries: [],
          allEntries: []
        });
      }
    }

    // Compute density level within this collection
    const collectionUsesOps = colDensityBucket.some((b) => b.opEntries.length > 0);
    const counts = colDensityBucket.map((b) => (collectionUsesOps ? b.opEntries.length : b.allEntries.length));
    const avg = counts.length ? counts.reduce((a, b) => a + b, 0) / counts.length : 0;
    const maxCount = counts.length ? Math.max(...counts) : 0;

    for (const b of colDensityBucket) {
      const targetList = collectionUsesOps ? b.opEntries : b.allEntries;
      const count = targetList.length;
      const verified = targetList.filter((e) => e.status === 'verified').length;
      const partial = targetList.filter((e) => e.status === 'partial').length;
      const documented = targetList.filter((e) => e.status === 'documented').length;
      const deprecated = targetList.filter((e) => e.status === 'deprecated').length;

      let densityLevel = 'balanced';
      if (count === 0) {
        densityLevel = 'empty';
      } else if (collectionUsesOps && count >= Math.max(6, Math.ceil(avg * 1.75))) {
        densityLevel = 'bloated';
      } else if (collectionUsesOps && count === 1 && maxCount >= 4) {
        densityLevel = 'sparse';
      }

      rawDensity.push({
        collection: b.collection,
        key: b.key,
        title: b.title,
        count,
        unit: collectionUsesOps ? 'ops' : '项',
        totalEntries: b.allEntries.length,
        verified,
        partial,
        documented,
        deprecated,
        densityLevel
      });
    }
  }

  rawDensity.sort((a, b) => b.count - a.count || a.key.localeCompare(b.key));

  // Health metrics over primary entries (operations if present, otherwise all entries)
  const operationEntries = entries.filter((e) => e.kind === 'operation');
  const primaryEntries = operationEntries.length > 0 ? operationEntries : entries;
  const counts = { verified: 0, partial: 0, documented: 0, deprecated: 0 };
  const recency = { d7: 0, d30: 0, d90: 0, d90plus: 0, unverified: 0 };
  let staleCount = 0;
  let unverifiedCount = 0;
  let latestVerified = null;

  for (const e of primaryEntries) {
    counts[e.status] = (counts[e.status] || 0) + 1;
    if (e.isStale) staleCount++;
    if (!e.lastVerified || e.status !== 'verified') unverifiedCount++;
    if (e.lastVerified) {
      if (!latestVerified || e.lastVerified > latestVerified) latestVerified = e.lastVerified;
      const age = e.ageDays ?? 0;
      if (age <= 7) recency.d7++;
      else if (age <= 30) recency.d30++;
      else if (age <= 90) recency.d90++;
      else recency.d90plus++;
    } else {
      recency.unverified++;
    }
  }

  const receipts = loadReceipts(targetDir, options.receiptsPath);

  return {
    schemaVersion: 1,
    generatedAt: new Date().toISOString(),
    generatedDate: todayIso,
    ops: {
      opsId,
      opsKey,
      name: skillName,
      title: skillTitle,
      description: skillDesc,
      targetDir,
      collections: collectionSpecs.map((c) => c.name),
      localFileCount: countLocalFiles(targetDir),
      localIgnored: checkLocalIgnored(targetDir)
    },
    health: {
      primaryLabel: operationEntries.length > 0 ? 'Operations 规模' : '已登记条目规模',
      primaryUnit: operationEntries.length > 0 ? 'operations' : 'entries',
      primaryTotal: primaryEntries.length,
      operationCount: operationEntries.length,
      keyIndexCount: entries.filter((e) => e.kind === 'key-index' || e.kind === 'project').length,
      totalEntries: entries.length,
      counts,
      staleDays,
      staleCount,
      unverifiedCount,
      latestVerified,
      recency
    },
    opsModel,
    density: rawDensity,
    entries,
    receipts
  };
}

function parseArgs(argv) {
  const args = { targetDir: null, output: null, json: false, receipts: null, today: null, staleDays: DEFAULT_STALE_DAYS };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--json') {
      args.json = true;
    } else if (a === '--output' || a === '-o') {
      args.output = argv[++i];
      if (!args.output) throw new Error('--output 缺少目标 HTML 路径');
    } else if (a === '--receipts') {
      args.receipts = argv[++i];
    } else if (a === '--today') {
      args.today = argv[++i];
    } else if (a === '--stale-days') {
      args.staleDays = Number(argv[++i]);
    } else if (a === '--help' || a === '-h') {
      args.help = true;
    } else if (!a.startsWith('-') && !args.targetDir) {
      args.targetDir = a;
    } else {
      throw new Error(`无法识别的参数：${a}`);
    }
  }
  return args;
}

export function runCli(argv = process.argv.slice(2)) {
  const args = parseArgs(argv);
  if (args.help || !args.targetDir) {
    console.log(
      '用法：node scripts/inspect-ops.mjs <target-ops-dir> [--output <rel-or-abs-html>] [--json] [--receipts <path>] [--today YYYY-MM-DD]'
    );
    return args.help ? 0 : 1;
  }

  const report = scanOpsDirectory(args.targetDir, {
    receiptsPath: args.receipts,
    today: args.today,
    staleDays: args.staleDays
  });

  const shouldWriteHtml = !args.json || Boolean(args.output);
  let outputPath = null;

  if (shouldWriteHtml) {
    outputPath = args.output
      ? path.resolve(args.output)
      : path.join(report.ops.targetDir, 'local', 'ops-report.html');
    fs.mkdirSync(path.dirname(outputPath), { recursive: true });
    const html = renderOpsReportHtml(report);
    fs.writeFileSync(outputPath, html, 'utf8');
  }

  if (args.json) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(
      JSON.stringify(
        {
          ok: true,
          ops: report.ops.name,
          targetDir: report.ops.targetDir,
          outputPath,
          localIgnored: report.ops.localIgnored,
          summary: {
            primaryTotal: report.health.primaryTotal,
            totalEntries: report.health.totalEntries,
            counts: report.health.counts,
            staleCount: report.health.staleCount,
            unverifiedCount: report.health.unverifiedCount,
            densityKeys: report.density.length
          }
        },
        null,
        2
      )
    );
  }
  return 0;
}

export { renderOpsReportHtml };

const isMain =
  process.argv[1] &&
  fs.existsSync(process.argv[1]) &&
  fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url));

if (isMain) {
  try {
    process.exitCode = runCli(process.argv.slice(2));
  } catch (err) {
    console.error(`[inspect-ops] ${err.message}`);
    process.exitCode = 1;
  }
}
