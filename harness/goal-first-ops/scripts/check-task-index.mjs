#!/usr/bin/env node

import { existsSync, lstatSync, readFileSync, readdirSync, realpathSync, statSync } from 'node:fs';
import { basename, dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

export const STANDARD_STATUSES = ['pending', 'running', 'review', 'done', 'blocked'];
export const TASK_ID_PATTERN = /^GFT-[a-z0-9]{8}$/;
export const TASK_DIR_PATTERN = /^(\d{2,})-([^/\\\r\n<>|?#()[\]]+)$/u;

export const STANDARD_SLOTS = [
  '目标与范围',
  '当前结论与交付',
  '关联对象与变更',
  '关键判断与经验',
  '证据与验证边界',
  '渐进阅读路由',
  '剩余缺口与下一步',
];
export const REQUIRED_SLOTS = ['目标与范围', '渐进阅读路由'];

const SLOT_RANK = new Map(STANDARD_SLOTS.map((name, index) => [name, index + 1]));
const STANDARD_STATUS_SET = new Set(STANDARD_STATUSES);
const BODY_LINE_LIMIT = 60;
const BODY_CHAR_LIMIT = 1200;
const ROUTE_ITEM_LIMIT = 8;

const TABLE_DELIMITER_RE = /^\s*\|?(?:\s*:?-+:?\s*\|)+\s*:?-+:?\s*\|?\s*$/;
const PLACEHOLDER_ONLY_RE = /^(?:暂无|无|暂无内容|无内容|不适用|无适用项|待补充|待定|待确认|待更新|待完善|略|无特殊要求|n\/?a|none|tbd|todo|-+|—+)$/i;
const VERIFICATION_BOUNDARY_RE = /未覆盖|未验证|未测|跳过|边界|限制|前提|假设|暂未|待验证|缺口|不涵盖|不包含|未实测|全部覆盖|无未覆盖|无遗漏|完整覆盖|已知限制|适用范围/u;
const LATEST_TAG_RE = /^\s*最新\s*$|(?:（|\(|【|\[)\s*最新(?:版|版本|稿|定稿)?\s*(?:）|\)|】|\])|最新(?:版|版本|稿|定稿)|\blatest\b/i;
const ABS_LOCAL_PATH_RE = /(?:(?<![\w])\/(?:Users|home)\/[A-Za-z0-9._-]+\/|file:\/\/\/|[A-Za-z]:\\[^\s)]+)/;

function within(rootDir, targetPath) {
  const rel = relative(resolve(rootDir), resolve(targetPath));
  return rel === '' || (rel !== '..' && !rel.startsWith(`..${sep}`) && !rel.startsWith(sep));
}

export function matchFenceOpen(line) {
  const match = line.match(/^\s{0,3}(`{3,}|~{3,})(.*)$/);
  if (!match) return null;
  const marker = match[1];
  const info = match[2];
  // CommonMark: backtick fence info strings cannot contain backtick characters.
  if (marker[0] === '`' && info.includes('`')) return null;
  return { char: marker[0], length: marker.length };
}

export function matchFenceClose(line, fence) {
  const match = line.match(/^\s{0,3}(`{3,}|~{3,})[ \t]*$/);
  if (!match) return false;
  const marker = match[1];
  return marker[0] === fence.char && marker.length >= fence.length;
}

/**
 * Strip HTML comments from a single prose line (outside code fences),
 * skipping inline code spans when looking for `<!--` outside an active comment.
 */
export function stripHtmlCommentsFromLine(line, inComment) {
  let processed = '';
  let cursor = 0;
  let active = inComment;
  let sawComment = inComment;

  while (cursor < line.length) {
    if (active) {
      const endIdx = line.indexOf('-->', cursor);
      if (endIdx === -1) {
        cursor = line.length;
      } else {
        active = false;
        cursor = endIdx + 3;
      }
      continue;
    }

    // Preserve inline code spans verbatim so `` `<!--` `` does not open an HTML comment.
    if (line[cursor] === '`') {
      let ticks = 0;
      while (cursor + ticks < line.length && line[cursor + ticks] === '`') ticks++;
      const closeIdx = line.indexOf('`'.repeat(ticks), cursor + ticks);
      if (closeIdx !== -1) {
        processed += line.slice(cursor, closeIdx + ticks);
        cursor = closeIdx + ticks;
        continue;
      }
    }

    if (line.startsWith('<!--', cursor)) {
      sawComment = true;
      const endIdx = line.indexOf('-->', cursor + 4);
      if (endIdx === -1) {
        active = true;
        cursor = line.length;
      } else {
        cursor = endIdx + 3;
      }
      continue;
    }

    processed += line[cursor];
    cursor++;
  }

  return {
    text: processed,
    inComment: active,
    onlyComment: sawComment && processed.trim() === '',
  };
}

export function stripScalarQuotes(raw) {
  const trimmed = raw.trim();
  const quoted = trimmed.match(/^("(?:[^"\\]|\\.)*"|'(?:[^']|'')*')[ \t]*(?:#.*)?$/);
  if (quoted) {
    const token = quoted[1];
    if (token[0] === '"') {
      try { return JSON.parse(token); } catch { return token.slice(1, -1); }
    }
    return token.slice(1, -1).replaceAll("''", "'");
  }
  return trimmed.replace(/(?:^|[ \t]+)#.*$/, '').trim();
}

export function parseFrontmatter(text) {
  const content = text.startsWith('\uFEFF') ? text.slice(1) : text;
  const opening = content.match(/^---[ \t]*(?:\r?\n|$)/);
  if (!opening) {
    return {
      hasFrontmatter: false,
      malformed: false,
      duplicateKeys: [],
      hasNonScalarYaml: false,
      fields: new Map(),
      body: content,
      bodyStartLine: 1,
    };
  }
  const rest = content.slice(opening[0].length);
  const closing = /^---[ \t]*(?:\r?\n|$)/m.exec(rest);
  if (!closing) {
    return {
      hasFrontmatter: true,
      malformed: true,
      duplicateKeys: [],
      hasNonScalarYaml: false,
      fields: new Map(),
      body: '',
      bodyStartLine: 1,
    };
  }
  const rawYaml = rest.slice(0, closing.index);
  const yamlLines = rawYaml.split(/\r?\n/);
  const fields = new Map();
  const duplicateKeys = [];
  let hasNonScalarYaml = false;

  for (const line of yamlLines) {
    if (!line.trim() || /^[ \t]*#/.test(line)) continue;
    // Allow indented continuation lines (e.g. Obsidian YAML lists such as tags:\n  - foo).
    if (/^[ \t]+/.test(line)) {
      hasNonScalarYaml = true;
      continue;
    }
    const match = line.match(/^([A-Za-z_][\w-]*|"(?:[^"\\]|\\.)*"|'(?:[^']|'')*')[ \t]*:[ \t]*(.*)$/);
    if (!match) {
      hasNonScalarYaml = true;
      continue;
    }
    const key = stripScalarQuotes(match[1]);
    const rawValue = match[2];
    const value = stripScalarQuotes(rawValue);
    const trimmedRaw = rawValue.replace(/(?:^|[ \t]+)#.*$/, '').trim();
    if (!/^["']/.test(trimmedRaw) && /^[\[\]{}&*!|>@`%,?]/.test(trimmedRaw)) {
      hasNonScalarYaml = true;
    }
    if (fields.has(key)) duplicateKeys.push(key);
    else fields.set(key, { raw: rawValue, value });
  }

  const body = rest.slice(closing.index + closing[0].length);
  const prefix = content.slice(0, opening[0].length + closing.index + closing[0].length);
  const bodyStartLine = prefix.split(/\r?\n/).length;
  return {
    hasFrontmatter: true,
    malformed: false,
    duplicateKeys,
    hasNonScalarYaml,
    fields,
    body,
    bodyStartLine,
  };
}

/**
 * Validate Happy/Paws machine blocks using the exact same raw-text boundary rules
 * as happy-wire/src/goalDelivery.ts and happy-wire/src/goalReview.ts.
 */
function scanPawsBlocks(body, bodyStartLine) {
  const lines = body.split(/\r?\n/);
  const errors = [];
  const excludedLines = new Set();

  const markers = {
    delivery: { starts: [], ends: [] },
    review: { starts: [], ends: [] },
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const lineNo = bodyStartLine + i;

    if (line.includes('<!-- paws:delivery:start -->')) {
      markers.delivery.starts.push({ index: i, lineNo, exact: line === '<!-- paws:delivery:start -->' });
    }
    if (line.includes('<!-- paws:delivery:end -->')) {
      markers.delivery.ends.push({ index: i, lineNo, exact: /^<!-- paws:delivery:end -->[ \t]*$/.test(line) });
    }
    if (line.includes('<!-- paws:review:start -->')) {
      markers.review.starts.push({ index: i, lineNo, exact: line === '<!-- paws:review:start -->' });
    }
    if (line.includes('<!-- paws:review:end -->')) {
      markers.review.ends.push({ index: i, lineNo, exact: /^<!-- paws:review:end -->[ \t]*$/.test(line) });
    }
  }

  let hasDelivery = false;
  let hasReview = false;

  const dStarts = markers.delivery.starts;
  const dEnds = markers.delivery.ends;
  if (dStarts.length || dEnds.length) {
    hasDelivery = true;
    if (dStarts.length !== 1 || dEnds.length !== 1 || !dStarts[0].exact || !dEnds[0].exact || dStarts[0].index >= dEnds[0].index) {
      errors.push({
        code: 'malformed_paws_block',
        message: '已识别的 paws:delivery 机器块起止边界损坏、不配对、含多余尾随空白或重复。',
        line: (dStarts[0] ?? dEnds[0]).lineNo,
      });
    }
    if (dStarts.length >= 1 && dEnds.length >= 1 && dStarts[0].index < dEnds[dEnds.length - 1].index) {
      for (let idx = dStarts[0].index; idx <= dEnds[dEnds.length - 1].index; idx++) excludedLines.add(idx);
    } else {
      for (const m of [...dStarts, ...dEnds]) excludedLines.add(m.index);
    }
  }

  const rStarts = markers.review.starts;
  const rEnds = markers.review.ends;
  if (rStarts.length || rEnds.length) {
    hasReview = true;
    let reviewOk = true;
    if (rStarts.length !== 1 || rEnds.length !== 1 || !rStarts[0].exact || !rEnds[0].exact || rStarts[0].index >= rEnds[0].index) {
      reviewOk = false;
      errors.push({
        code: 'malformed_paws_block',
        message: '已识别的 paws:review 机器块起止边界损坏、不配对、含多余尾随空白或重复。',
        line: (rStarts[0] ?? rEnds[0]).lineNo,
      });
    } else {
      const inner = lines.slice(rStarts[0].index + 1, rEnds[0].index);
      const firstLine = inner[0];
      const lastLine = inner[inner.length - 1];
      if (inner.length < 3 || firstLine !== '```json' || lastLine !== '```') {
        reviewOk = false;
        errors.push({
          code: 'malformed_paws_block',
          message: 'paws:review 机器块缺少精确的 ```json / ``` 围栏包裹（不允许前后多余空白）。',
          line: rStarts[0].lineNo,
        });
      } else {
        const jsonText = inner.slice(1, -1).join('\n');
        try {
          const parsed = JSON.parse(jsonText);
          if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
            throw new Error('Expected JSON object');
          }
        } catch {
          reviewOk = false;
          errors.push({
            code: 'malformed_paws_block',
            message: 'paws:review 机器块内的 JSON 无法解析或不是对象。',
            line: rStarts[0].lineNo,
          });
        }
      }
    }
    if (rStarts.length >= 1 && rEnds.length >= 1 && rStarts[0].index < rEnds[rEnds.length - 1].index) {
      for (let idx = rStarts[0].index; idx <= rEnds[rEnds.length - 1].index; idx++) excludedLines.add(idx);
    } else {
      for (const m of [...rStarts, ...rEnds]) excludedLines.add(m.index);
    }
    if (reviewOk && dStarts.length === 1 && dEnds.length === 1 && dStarts[0].index < dEnds[0].index) {
      const overlaps = rStarts[0].index <= dEnds[0].index && dStarts[0].index <= rEnds[0].index;
      if (overlaps) {
        errors.push({
          code: 'malformed_paws_block',
          message: 'paws:delivery 与 paws:review 机器块发生嵌套或交叉重叠。',
          line: Math.min(dStarts[0].lineNo, rStarts[0].lineNo),
        });
      }
    }
  }

  return { lines, excludedLines, errors, hasDelivery, hasReview };
}

function stripInlineCode(line) {
  let out = '';
  let i = 0;
  while (i < line.length) {
    if (line[i] === '`') {
      let ticks = 0;
      while (i + ticks < line.length && line[i + ticks] === '`') ticks++;
      const closeIdx = line.indexOf('`'.repeat(ticks), i + ticks);
      if (closeIdx !== -1) {
        out += ' '.repeat(closeIdx + ticks - i);
        i = closeIdx + ticks;
        continue;
      }
    }
    out += line[i];
    i++;
  }
  return out;
}

function unescapeMarkdownTarget(target) {
  return target.replace(/\\([\\!"#$%&'()*+,\-./:;<=>?@[\]^_`{|}~])/g, '$1');
}

function parseLinkDestination(clean, original, startDest) {
  let k = startDest;
  while (k < clean.length && (clean[k] === ' ' || clean[k] === '\t')) k++;

  if (clean[k] === '<') {
    let closeAngle = k + 1;
    while (closeAngle < clean.length && clean[closeAngle] !== '>') {
      if (clean[closeAngle] === '\\') { closeAngle += 2; continue; }
      closeAngle++;
    }
    if (closeAngle < clean.length && clean[closeAngle] === '>') {
      let after = closeAngle + 1;
      while (after < clean.length && (clean[after] === ' ' || clean[after] === '\t')) after++;
      // Optional CommonMark link title after angle-bracket destination.
      if (clean[after] === '"' || clean[after] === "'" || clean[after] === '(') {
        const closeChar = clean[after] === '(' ? ')' : clean[after];
        after++;
        while (after < clean.length && clean[after] !== closeChar) {
          if (clean[after] === '\\') { after += 2; continue; }
          after++;
        }
        if (after < clean.length && clean[after] === closeChar) after++;
        while (after < clean.length && (clean[after] === ' ' || clean[after] === '\t')) after++;
      }
      if (clean[after] === ')') {
        return {
          target: unescapeMarkdownTarget(original.slice(k + 1, closeAngle)),
          endIndex: after + 1,
        };
      }
    }
    return null;
  }

  let parenDepth = 1;
  while (k < clean.length && parenDepth > 0) {
    if (clean[k] === '\\') { k += 2; continue; }
    if (clean[k] === '(') parenDepth++;
    else if (clean[k] === ')') parenDepth--;
    k++;
  }
  if (parenDepth !== 0) return null;

  const raw = original.slice(startDest, k - 1).trim();
  const withoutTitle = raw.replace(/\s+(?:"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')$/, '').trim();
  return {
    target: unescapeMarkdownTarget(withoutTitle),
    endIndex: k,
  };
}

function scanMarkdownLinks(line) {
  const clean = stripInlineCode(line);
  const links = [];
  let i = 0;
  while (i < clean.length) {
    if (clean[i] === '[') {
      const isImage = i > 0 && clean[i - 1] === '!';
      let j = i + 1;
      let bracketDepth = 1;
      while (j < clean.length && bracketDepth > 0) {
        if (clean[j] === '\\') { j += 2; continue; }
        if (clean[j] === '[') bracketDepth++;
        else if (clean[j] === ']') bracketDepth--;
        j++;
      }
      if (bracketDepth === 0 && clean[j] === '(') {
        const label = line.slice(i + 1, j - 1);
        const parsed = parseLinkDestination(clean, line, j + 1);
        if (parsed) {
          links.push({ label, target: parsed.target, isImage, start: isImage ? i - 1 : i, end: parsed.endIndex });
          i = parsed.endIndex;
          continue;
        }
      }
    }
    i++;
  }
  return links;
}

export function extractMarkdownLinks(line) {
  return scanMarkdownLinks(line).map(({ label, target, isImage }) => ({ label, target, isImage }));
}

function stripLinksToVisibleText(line) {
  let text = '';
  let start = 0;
  for (const link of scanMarkdownLinks(line)) {
    text += line.slice(start, link.start) + link.label;
    start = link.end;
  }
  return text + line.slice(start);
}

function parseProseStructure(body, bodyStartLine, excludedLines) {
  const rawLines = body.split(/\r?\n/);
  const visibleProseLines = [];
  const sections = [];
  const summaryAnchors = [];
  const allLinks = [];
  let h1 = null;

  let fence = null;
  let inComment = false;
  let currentSection = null;

  for (let i = 0; i < rawLines.length; i++) {
    if (excludedLines.has(i)) continue;
    const rawLine = rawLines[i];
    const lineNo = bodyStartLine + i;

    let line = rawLine;
    if (!fence) {
      const stripped = stripHtmlCommentsFromLine(rawLine, inComment);
      inComment = stripped.inComment;
      if (stripped.onlyComment) continue;
      line = stripped.text;
    }

    visibleProseLines.push({ line, lineNo, inFence: Boolean(fence) });

    if (!fence) {
      const opened = matchFenceOpen(line);
      if (opened) {
        fence = opened;
        if (currentSection) currentSection.lines.push({ line, lineNo, inFence: true });
        continue;
      }
    } else {
      if (currentSection) currentSection.lines.push({ line, lineNo, inFence: true });
      if (matchFenceClose(line, fence)) fence = null;
      continue;
    }

    for (const link of extractMarkdownLinks(line)) {
      allLinks.push({ ...link, lineNo, sectionTitle: currentSection?.title ?? null });
    }

    const h1Match = line.match(/^#\s+(.+)$/);
    if (h1Match && !h1) {
      h1 = { text: h1Match[1].replace(/\s+#+\s*$/, '').trim(), lineNo };
      continue;
    }

    const h2Match = line.match(/^##\s+(.+)$/);
    if (h2Match) {
      const title = h2Match[1].replace(/\s+#+\s*$/, '').trim();
      currentSection = {
        title,
        rank: SLOT_RANK.get(title) ?? null,
        lineNo,
        lines: [],
      };
      sections.push(currentSection);
      continue;
    }

    if (currentSection) {
      currentSection.lines.push({ line, lineNo, inFence: false });
    }

    if (/^目标摘要：/.test(line)) {
      summaryAnchors.push({
        lineNo,
        text: line.slice('目标摘要：'.length).trim(),
        sectionTitle: currentSection?.title ?? null,
      });
    }
  }

  let startIdx = 0;
  let endIdx = visibleProseLines.length - 1;
  while (startIdx <= endIdx && visibleProseLines[startIdx].line.trim() === '') startIdx++;
  while (endIdx >= startIdx && visibleProseLines[endIdx].line.trim() === '') endIdx--;
  const trimmedProse = startIdx <= endIdx ? visibleProseLines.slice(startIdx, endIdx + 1) : [];

  const visibleTextParts = [];
  for (const item of trimmedProse) {
    if (TABLE_DELIMITER_RE.test(item.line)) continue;
    const stripped = item.inFence ? item.line : stripLinksToVisibleText(item.line);
    visibleTextParts.push(stripped.replace(/\s+/g, ''));
  }
  const visibleChars = Array.from(visibleTextParts.join('')).length;

  return {
    h1,
    sections,
    summaryAnchors,
    allLinks,
    proseLines: trimmedProse.length,
    visibleChars,
  };
}

// CRUD and check must agree on which anchors are human-authored prose.
export function parseTaskDocument(raw) {
  const fm = parseFrontmatter(raw);
  const paws = scanPawsBlocks(fm.body, fm.bodyStartLine);
  const prose = parseProseStructure(fm.body, fm.bodyStartLine, paws.excludedLines);
  return { fm, paws, prose };
}

function isTableRow(line) {
  const trimmed = line.trim();
  return trimmed.includes('|') && !/^\s*(?:[-*]|\d+\.)\s+/.test(line);
}

function countRouteItems(section) {
  if (!section) return { count: 0, hasTable: false, items: [] };
  const items = [];
  let hasTable = false;
  const lines = section.lines;

  for (let i = 0; i < lines.length; i++) {
    const { line, lineNo, inFence } = lines[i];
    if (inFence) continue;
    const trimmed = line.trim();
    if (!trimmed) continue;

    // Detect GFM table (with or without outer pipes): header row followed by delimiter row.
    if (isTableRow(trimmed) && i + 1 < lines.length && !lines[i + 1].inFence && TABLE_DELIMITER_RE.test(lines[i + 1].line)) {
      hasTable = true;
      i += 2;
      while (i < lines.length && !lines[i].inFence && lines[i].line.trim() && isTableRow(lines[i].line)) {
        const rowLine = lines[i].line;
        const cells = rowLine.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim());
        if (cells.some(Boolean)) items.push({ line: rowLine, lineNo: lines[i].lineNo, cells, isTableRow: true });
        i++;
      }
      i--;
      continue;
    }

    if (/^\s*(?:[-*]|\d+\.)\s+\S/.test(line)) {
      items.push({ line, lineNo, cells: null, isTableRow: false });
    }
  }
  return { count: items.length, hasTable, items };
}

function hasContractRoute(section, routeInfo) {
  return section.lines.some(({ line, inFence }) =>
    !inFence && /^\s*\|?\s*想了解什么\s*\|\s*阅读入口\s*\|?\s*$/.test(line))
    && routeInfo.items.some(row => row.isTableRow && row.cells.length === 2
      && extractMarkdownLinks(row.cells[1]).some(link => /^(?:\.\/)?PROMPT\.md(?:#.*)?$/.test(link.target)));
}

// A portable template is a draft, not a task. Check its shape without
// following links relative to templates/ or requiring an assigned ID.
function checkWorkspaceTemplate(path) {
  const { fm, prose } = parseTaskDocument(readFileSync(path, 'utf8'));
  const reasons = [];
  if (fm.fields.get('task_id')?.value !== 'null' || fm.fields.get('status')?.value !== 'pending') {
    reasons.push('应保留 task_id: null 和 status: pending');
  }
  if (prose.sections.length !== REQUIRED_SLOTS.length ||
      prose.sections.some((section, i) => section.title !== REQUIRED_SLOTS[i])) {
    reasons.push('新任务正文应依次只含目标与范围、渐进阅读路由');
  }
  if (prose.summaryAnchors.length !== 1 || prose.summaryAnchors[0].sectionTitle !== '目标与范围') {
    reasons.push('目标与范围下应有唯一的目标摘要锚点');
  }
  const route = prose.sections.find(section => section.title === '渐进阅读路由');
  const info = countRouteItems(route);
  if (info.count !== 1 || !hasContractRoute(route, info) || prose.allLinks.length !== 1) {
    reasons.push('初始两列路由应只链接 PROMPT.md');
  }
  return { path, needsRefresh: reasons.length > 0, reasons };
}

function isSectionEmptyOrPlaceholder(section) {
  const nonEmptyLines = section.lines
    .filter(item => !item.inFence)
    .map(item => item.line.trim())
    .filter(Boolean);

  if (!nonEmptyLines.length) {
    const hasFenceContent = section.lines.some(item => item.inFence && item.line.trim() !== '');
    return !hasFenceContent;
  }

  if (section.title === '渐进阅读路由') {
    const route = countRouteItems(section);
    if (route.hasTable && route.count === 0) return true;
  }

  const normalized = nonEmptyLines
    .map(line => line.replace(/^(?:[-*]|\d+[.)、])\s*/, '').replace(/[。；;，,！!]+$/g, '').trim())
    .filter(Boolean);
  if (!normalized.length) return true;
  return normalized.every(line => PLACEHOLDER_ONLY_RE.test(line));
}

function checkHeadingMatchesDir(dirName, h1Text) {
  const dirMatch = dirName.match(TASK_DIR_PATTERN);
  if (!dirMatch) return { validDirName: false, matches: false, expected: null };
  const [, num, slug] = dirMatch;
  const expected = `${num} · ${slug}`;
  if (!h1Text) return { validDirName: true, matches: false, expected };
  const h1Match = h1Text.match(/^(\d{2,})\s*·\s*(.+)$/u);
  if (!h1Match) return { validDirName: true, matches: false, expected };
  const [, h1Num, h1Slug] = h1Match;
  const matches = h1Num === num && h1Slug.replace(/\s+/g, '') === slug.replace(/\s+/g, '');
  return { validDirName: true, matches, expected };
}

function hasVerificationOrResearchArtifacts(taskDir) {
  try {
    for (const entry of readdirSync(taskDir, { withFileTypes: true })) {
      if (entry.name.startsWith('.') || entry.name === 'index.md' || entry.name === 'PROMPT.md') continue;
      if (/验收|测试|调研|报告/u.test(entry.name)) return true;
    }
  } catch {
    // Read-only best effort.
  }
  return false;
}

function listLatestNamedFiles(taskDir) {
  const hits = [];
  try {
    for (const entry of readdirSync(taskDir, { withFileTypes: true })) {
      if (entry.name.startsWith('.') || entry.name === 'index.md') continue;
      if (entry.isFile() && /(?:最新|\blatest\b)/i.test(entry.name)) hits.push(entry.name);
    }
  } catch {
    // Read-only best effort.
  }
  return hits;
}

export function checkTaskIndex(taskDir, options = {}) {
  const resolvedDir = realpathSync(taskDir);
  const dirName = basename(resolvedDir);
  const indexPath = join(resolvedDir, 'index.md');
  const strict = Boolean(options.strict);

  const hardErrors = [];
  const softWarnings = [];

  if (!existsSync(indexPath)) {
    (strict ? hardErrors : softWarnings).push({ code: 'missing_index', message: '任务目录缺少 index.md。' });
    return {
      name: dirName,
      path: resolvedDir,
      indexPath,
      archived: Boolean(options.archived),
      format: strict ? 'standard' : 'legacy',
      task_id: null,
      status: null,
      metrics: { proseLines: 0, visibleChars: 0, routeItems: 0, slots: [], hasPawsDelivery: false, hasPawsReview: false },
      hardErrors,
      softWarnings,
    };
  }

  const { fm, paws, prose } = parseTaskDocument(readFileSync(indexPath, 'utf8'));

  if (fm.malformed) {
    hardErrors.push({ code: 'invalid_frontmatter', message: 'YAML frontmatter 缺少结束分隔符 `---`。', line: 1 });
  }
  for (const dup of fm.duplicateKeys) {
    if (dup === 'task_id' || dup === 'status') {
      hardErrors.push({ code: 'duplicate_frontmatter_key', message: `YAML frontmatter 存在重复字段：${dup}。`, line: 1 });
    }
  }

  const taskIdField = fm.fields.get('task_id');
  const statusField = fm.fields.get('status');
  const rawTaskId = taskIdField ? taskIdField.value : null;
  const rawStatus = statusField ? statusField.value : null;
  const hasValidTaskId = Boolean(rawTaskId && TASK_ID_PATTERN.test(rawTaskId));
  const hasValidStatus = Boolean(rawStatus && STANDARD_STATUS_SET.has(rawStatus));

  if (fm.hasNonScalarYaml && options.inOpsLibrary) {
    softWarnings.push({
      code: 'non_scalar_yaml_frontmatter',
      message: 'YAML frontmatter 含多行列表或非标量字段；goal-first-ops 的 task-id.mjs 仅支持扁平标量 YAML，若需用 task-id.mjs 检索请改用扁平标量。',
      line: 1,
    });
  }

  hardErrors.push(...paws.errors);

  const recognizedSlots = prose.sections.filter(sec => sec.rank !== null);
  const hasRoutingSlot = recognizedSlots.some(sec => sec.title === '渐进阅读路由');
  const hasGoalSlotWithSummary = prose.summaryAnchors.some(a => a.sectionTitle === '目标与范围');
  // GFT IDs predate the slot contract. Check new tasks with --strict
  // to catch even the complete removal of the standard skeleton.
  const hasLegacyStatus = /^(?:completed?|implemented|in[-_ ]progress|todo|draft|finished|已完成|进行中|待开始|待验收)$/i.test(rawStatus ?? '');
  const hasSkeleton = hasRoutingSlot || (hasValidTaskId && hasGoalSlotWithSummary) || recognizedSlots.length >= 2;
  const partialWithoutId = !taskIdField && !(hasRoutingSlot && hasGoalSlotWithSummary);
  const isStandard = strict || fm.malformed || (hasSkeleton && !hasLegacyStatus && !partialWithoutId);
  const format = isStandard ? 'standard' : 'legacy';

  // 1. task_id validation (never auto-assign IDs).
  if (taskIdField) {
    if (!hasValidTaskId) {
      hardErrors.push({
        code: 'invalid_task_id',
        message: `task_id 非法（当前：${rawTaskId || '空值'}），须为 GFT- 加 8 位小写字母或数字，不得保留 null 占位。`,
        line: 1,
      });
    }
  } else if (isStandard) {
    hardErrors.push({
      code: 'missing_task_id',
      message: '标准任务 index.md 缺少必填 YAML 字段 task_id（GFT-xxxxxxxx）。',
      line: 1,
    });
  } else {
    softWarnings.push({
      code: 'legacy_missing_task_id',
      message: '历史任务缺少 task_id（兼容旧档案，仅诊断提示，不自动补 ID）。',
      line: 1,
    });
  }

  // 2. status validation (never auto-mutate status).
  if (!fm.hasFrontmatter && isStandard) {
    hardErrors.push({
      code: 'missing_frontmatter',
      message: '标准任务 index.md 缺少顶层 YAML frontmatter（至少包含 task_id 与 status）。',
      line: 1,
    });
  } else if (!statusField || !hasValidStatus) {
    if (isStandard) {
      hardErrors.push({
        code: statusField ? 'invalid_status' : 'missing_status',
        message: statusField
          ? `status 非法（当前：${rawStatus || '空值'}），须为 ${STANDARD_STATUSES.join(' / ')} 之一。`
          : `标准任务 index.md 缺少必填 YAML 字段 status（${STANDARD_STATUSES.join(' / ')}）。`,
        line: 1,
      });
    } else {
      softWarnings.push({
        code: 'legacy_status',
        message: statusField
          ? `历史任务使用非标准状态「${rawStatus || '空值'}」（兼容旧档案，仅诊断提示，不自动改状态）。`
          : '历史任务缺少 YAML status 字段（兼容旧档案，仅诊断提示，不自动补状态）。',
        line: 1,
      });
    }
  }

  // 3. Duplicate summary anchors always block update, even if check is advisory.
  if (prose.summaryAnchors.length > 1) {
    hardErrors.push({
      code: 'duplicate_summary_anchor',
      message: `检测到 ${prose.summaryAnchors.length} 处「目标摘要：」锚点（行 ${prose.summaryAnchors.map(a => a.lineNo).join(', ')}），存在冲突。`,
      line: prose.summaryAnchors[1].lineNo,
    });
  }

  // 4. Heading matches directory name.
  const headingCheck = checkHeadingMatchesDir(dirName, prose.h1?.text ?? null);
  if (!headingCheck.validDirName) {
    if (isStandard) {
      hardErrors.push({
        code: 'invalid_task_dir_name',
        message: `任务目录名「${dirName}」不符合 NN-任务名 规范。`,
      });
    } else {
      softWarnings.push({
        code: 'legacy_task_dir_name',
        message: `历史任务目录名「${dirName}」未采用 NN-任务名 编号格式。`,
      });
    }
  } else if (!headingCheck.matches) {
    const issue = {
      code: isStandard ? 'heading_mismatch' : 'legacy_heading_mismatch',
      message: `一级标题「${prose.h1?.text ?? '缺失'}」与目录名「${dirName}」不一致（期望「${headingCheck.expected}」）。`,
      line: prose.h1?.lineNo ?? fm.bodyStartLine,
    };
    if (isStandard) hardErrors.push(issue);
    else softWarnings.push(issue);
  }

  // 5. Required slots check.
  const sectionMap = new Map();
  for (const sec of prose.sections) {
    if (!sectionMap.has(sec.title)) sectionMap.set(sec.title, sec);
  }

  if (isStandard) {
    for (const slot of REQUIRED_SLOTS) {
      if (!sectionMap.has(slot)) {
        hardErrors.push({
          code: 'missing_required_slot',
          message: `缺少始终必填的标准槽位：## ${slot}。`,
        });
      }
    }
    const goalSection = sectionMap.get('目标与范围');
    if (goalSection) {
      const anchorInGoal = prose.summaryAnchors.find(a => a.sectionTitle === '目标与范围');
      if (!anchorInGoal) {
        hardErrors.push({
          code: 'missing_summary_anchor',
          message: '「## 目标与范围」缺少行首无修饰的「目标摘要：...」锚点。',
          line: goalSection.lineNo,
        });
      } else if (!anchorInGoal.text) {
        hardErrors.push({
          code: 'missing_summary_anchor',
          message: '「目标摘要：」内容为空。',
          line: anchorInGoal.lineNo,
        });
      }
    }
    if ((rawStatus === 'review' || rawStatus === 'done') && !sectionMap.has('当前结论与交付')) {
      hardErrors.push({
        code: 'missing_required_slot',
        message: `任务状态为 ${rawStatus}，缺少必填槽位：## 当前结论与交付。`,
      });
    }
    if (rawStatus === 'blocked' && !sectionMap.has('剩余缺口与下一步')) {
      hardErrors.push({
        code: 'missing_required_slot',
        message: '任务状态为 blocked，缺少必填槽位：## 剩余缺口与下一步（需写明阻塞原因与恢复条件）。',
      });
    }
  } else {
    softWarnings.push({
      code: 'legacy_format',
      message: '历史任务尚未采用 7 槽位 L1 标准骨架（仅诊断提示，不强制迁移）。',
    });
  }

  // 6. Check local paths, leaving web URLs and same-page anchors alone.
  const seenBroken = new Set();
  for (const link of prose.allLinks) {
    const rawTarget = link.target;
    if (!rawTarget || /^(?:[a-z][a-z0-9+.-]*:|#|\/)/i.test(rawTarget)) continue;
    const withoutFragment = rawTarget.split('#')[0].split('?')[0].trim();
    if (!withoutFragment) continue;
    const rawResolved = resolve(resolvedDir, withoutFragment);
    let exists = existsSync(rawResolved);
    let resolvedTarget = rawResolved;
    if (!exists) {
      try {
        const decoded = decodeURIComponent(withoutFragment);
        const decodedResolved = resolve(resolvedDir, decoded);
        if (existsSync(decodedResolved)) {
          exists = true;
          resolvedTarget = decodedResolved;
        } else {
          resolvedTarget = decodedResolved;
        }
      } catch {
        // Ignore malformed percent-encoding and fall back to rawResolved.
      }
    }
    if (!exists) {
      const dedupeKey = `${link.lineNo}:${rawTarget}`;
      if (seenBroken.has(dedupeKey)) continue;
      seenBroken.add(dedupeKey);
      if (within(resolvedDir, resolvedTarget)) {
        hardErrors.push({
          code: 'broken_relative_link',
          message: `任务内相对链接断链：${rawTarget}`,
          line: link.lineNo,
        });
      } else {
        softWarnings.push({
          code: 'broken_external_relative_link',
          message: `跨目录相对链接目标不存在：${rawTarget}`,
          line: link.lineNo,
        });
      }
    }
  }

  // 7. Soft warning: standard slot order & duplicate standard slots.
  let maxRank = 0;
  const seenStandardSlots = new Set();
  for (const sec of recognizedSlots) {
    if (seenStandardSlots.has(sec.title)) {
      softWarnings.push({
        code: 'slot_out_of_order',
        message: `标准槽位重复出现：## ${sec.title}。`,
        line: sec.lineNo,
      });
      continue;
    }
    seenStandardSlots.add(sec.title);
    if (sec.rank < maxRank) {
      softWarnings.push({
        code: 'slot_out_of_order',
        message: `标准槽位顺序颠倒：## ${sec.title} 应位于更靠前的位置。`,
        line: sec.lineNo,
      });
    } else {
      maxRank = sec.rank;
    }
  }

  if (isStandard) {
    for (const sec of prose.sections.filter(s => s.rank === null)) {
      softWarnings.push({ code: 'unknown_slot', line: sec.lineNo,
        message: '非标准二级标题「' + sec.title + '」，请归入相应槽位或将详述下沉至 L2。' });
    }
    const judgments = sectionMap.get('关键判断与经验');
    if (judgments?.lines.filter(item => !item.inFence && /^\s*(?:[-*+]|\d+[.、)])\s+/.test(item.line)).length > 3) {
      softWarnings.push({ code: 'too_many_judgments', line: judgments.lineNo,
        message: '关键判断超过 3 条，请保留直接影响结论、复用或接续的决定，详述移入 L2。' });
    }
    const gaps = sectionMap.get('剩余缺口与下一步');
    if (rawStatus === 'blocked' && gaps && !gaps.lines.some(item => !item.inFence
      && /恢复|解除|解阻|即可|后再|后可|后继续|才能|方可|待.+后|一旦/.test(item.line))) {
      softWarnings.push({ code: 'missing_recovery_condition', line: gaps.lineNo,
        message: '请说明满足什么条件后可以恢复本任务，独立后续事项另列。' });
    }
  }

  // 8. Soft warning: empty / placeholder padding sections.
  for (const sec of prose.sections) {
    if (isSectionEmptyOrPlaceholder(sec)) {
      softWarnings.push({
        code: 'empty_or_placeholder_section',
        message: `章节「## ${sec.title}」为空或仅含占位词（如“暂无/不适用”），无内容请直接省略。`,
        line: sec.lineNo,
      });
    }
  }

  // 9. Soft warning: body length (> 60 lines or > 1,200 visible chars, excluding YAML/Paws/link targets).
  if (prose.proseLines > BODY_LINE_LIMIT || prose.visibleChars > BODY_CHAR_LIMIT) {
    softWarnings.push({
      code: 'body_too_long',
      message: `L1 正文偏长（${prose.proseLines} 行 / ${prose.visibleChars} 可见字符，建议 ≤ ${BODY_LINE_LIMIT} 行且 ≤ ${BODY_CHAR_LIMIT} 字符），建议将过程、明细与台账下沉至 L2 文档。`,
    });
  }

  // 10. Soft warning: routing table > 8 items & absolute local path inside routing section.
  const routingSection = sectionMap.get('渐进阅读路由')
    ?? sectionMap.get('按用途查看')
    ?? sectionMap.get('阅读入口')
    ?? sectionMap.get('导航');
  const routeInfo = countRouteItems(routingSection);
  if (isStandard && routingSection) {
    if (!hasContractRoute(routingSection, routeInfo)) {
      softWarnings.push({
        code: 'invalid_route_table',
        message: '请用「想了解什么 | 阅读入口」两列表格，在阅读入口列链接任务内真实的 PROMPT.md。',
        line: routingSection.lineNo,
      });
    }
  }
  if (routeInfo.count > ROUTE_ITEM_LIMIT) {
    softWarnings.push({
      code: 'route_too_many_items',
      message: `渐进阅读路由共 ${routeInfo.count} 项（建议 ≤ ${ROUTE_ITEM_LIMIT} 项），建议按主题拆出 L2 子索引，避免平铺零散文件。`,
      line: routingSection.lineNo,
    });
  }
  if (routingSection) {
    const absLine = routingSection.lines.find(item => !item.inFence && ABS_LOCAL_PATH_RE.test(item.line));
    if (absLine) {
      softWarnings.push({
        code: 'absolute_path_in_route',
        message: '渐进阅读路由包含本机绝对路径，建议改用任务内相对路径以免撑爆 L1。',
        line: absLine.lineNo,
      });
    }
  }

  // 11. Soft warning: multiple "最新" markers (attribute per link or per table row, never across unrelated links on one prose line).
  const latestTargets = new Set();
  for (const link of prose.allLinks) {
    if (LATEST_TAG_RE.test(link.label) || LATEST_TAG_RE.test(link.target)) {
      latestTargets.add(link.target);
    }
  }
  for (const row of routeInfo.items) {
    if (row.isTableRow && row.cells && LATEST_TAG_RE.test(row.cells[0] ?? '')) {
      const rowLinks = extractMarkdownLinks(row.line);
      if (rowLinks.length) latestTargets.add(rowLinks[0].target);
    }
  }
  const latestFiles = listLatestNamedFiles(resolvedDir);
  if (latestTargets.size >= 2 || latestFiles.length >= 2) {
    softWarnings.push({
      code: 'multiple_latest_markers',
      message: `存在多份标记为「最新」的入口或文件（链接 ${latestTargets.size} 处、根目录文件 ${latestFiles.length} 个），请明确唯一当前权威版本并将旧版标为历史。`,
    });
  }

  // 12. Soft warning: missing or unclear verification boundary.
  const needsVerificationBoundary = rawStatus === 'review'
    || rawStatus === 'done'
    || sectionMap.has('当前结论与交付')
    || sectionMap.has('证据与验证边界')
    || hasVerificationOrResearchArtifacts(resolvedDir);
  if (needsVerificationBoundary) {
    const boundarySection = sectionMap.get('证据与验证边界');
    if (!boundarySection) {
      const hasLegacyBoundary = !isStandard && prose.sections.some(sec => /验收|验证|测试|证据|边界/u.test(sec.title));
      if (!hasLegacyBoundary) {
        softWarnings.push({
          code: 'missing_verification_boundary',
          message: '任务包含交付、研究结论或验收产物，建议补充「## 证据与验证边界」，区分已真实验证与未覆盖/跳过边界。',
        });
      }
    } else {
      const boundaryText = boundarySection.lines.filter(item => !item.inFence).map(item => item.line).join('\n');
      if (!VERIFICATION_BOUNDARY_RE.test(boundaryText)) {
        softWarnings.push({
          code: 'missing_verification_boundary',
          message: '「## 证据与验证边界」未明确写出未覆盖、跳过或适用限制边界。',
          line: boundarySection.lineNo,
        });
      }
    }
  }

  // Surface findings without turning a historical survey into a migration.
  if (!isStandard) softWarnings.push(...hardErrors.splice(0));

  return {
    name: dirName,
    path: resolvedDir,
    indexPath,
    archived: Boolean(options.archived),
    format,
    task_id: hasValidTaskId ? rawTaskId : null,
    status: rawStatus,
    metrics: {
      proseLines: prose.proseLines,
      visibleChars: prose.visibleChars,
      routeItems: routeInfo.count,
      slots: recognizedSlots.map(s => s.title),
      hasPawsDelivery: paws.hasDelivery,
      hasPawsReview: paws.hasReview,
    },
    hardErrors,
    softWarnings,
  };
}

export function checkL0Navigation(filePath) {
  const warnings = [];
  if (!existsSync(filePath)) return { path: filePath, warnings };

  const raw = readFileSync(filePath, 'utf8');
  const content = raw.startsWith('\uFEFF') ? raw.slice(1) : raw;
  const lines = content.split(/\r?\n/);

  let fence = null;
  let inFrontmatter = false;
  let inComment = false;

  const taskLinkRe = /\]\(<?(?:\.\/)?(?:(?:tasks|archive)\/)?\d{2,}-[^)>]+\/index\.md>?\)|\bGFT-[a-z0-9]{8}\b/;
  const tableStatusHeaderRe = /(?:^|\|)\s*(?:状态|当前状态|进度|覆盖率|版本号?|交付摘要|status|progress|coverage|version)\s*(?:\||$)/i;
  const inlineStatusRe = /(?:^|\s)(?:pending|running|review|done|blocked|已完成|进行中|待开始|待验收|已阻塞)(?:\s|$)|(?:版本号?\s*[:：]?\s*v?|\bv)\d+\.\d+(?:\.\d+)*\b|`(?:pending|running|review|done|blocked)`|状态\s*[:：]\s*(?:pending|running|review|done|blocked|已完成|进行中|待开始|待验收|阻塞|已阻塞)|[（(\[【]\s*(?:pending|running|review|done|blocked|已完成|进行中|待开始|待验收|阻塞|已阻塞)\s*[）)\]】]|(?:✅|🚧|⏳|🚫|🔴|🟢|🟡)\s*(?:已完成|进行中|待开始|待验收|阻塞|done|running|pending|review|blocked)|覆盖率\s*[:：]?\s*\d+(?:\.\d+)?%/i;

  for (let i = 0; i < lines.length; i++) {
    let line = lines[i];
    if (i === 0 && /^---[ \t]*$/.test(line)) { inFrontmatter = true; continue; }
    if (inFrontmatter) {
      if (/^---[ \t]*$/.test(line)) inFrontmatter = false;
      continue;
    }

    if (!fence) {
      const stripped = stripHtmlCommentsFromLine(line, inComment);
      inComment = stripped.inComment;
      if (stripped.onlyComment) continue;
      line = stripped.text;
      const opened = matchFenceOpen(line);
      if (opened) { fence = opened; continue; }
    } else {
      if (matchFenceClose(line, fence)) fence = null;
      continue;
    }

    // Detect GFM task table with status/coverage/version columns.
    const trimmed = line.trim();
    if (isTableRow(trimmed) && i + 1 < lines.length && TABLE_DELIMITER_RE.test(lines[i + 1])) {
      let tableEnd = i + 2;
      let hasTaskRows = false;
      while (tableEnd < lines.length && lines[tableEnd].trim() && isTableRow(lines[tableEnd])) {
        if (taskLinkRe.test(lines[tableEnd])) hasTaskRows = true;
        tableEnd++;
      }
      if (hasTaskRows && tableStatusHeaderRe.test(trimmed)) {
        warnings.push({
          code: 'l0_duplicate_status',
          message: 'L0 导航表格包含状态/进度/覆盖率/版本等易过期列，建议只保留阶段依赖与一句话任务用途链接，状态归各任务 index.md YAML 维护。',
          line: i + 1,
        });
        i = tableEnd - 1;
      }
      continue;
    }

    // Detect inline status/coverage annotations on task link lines.
    if (taskLinkRe.test(line) && inlineStatusRe.test(stripLinksToVisibleText(line))) {
      warnings.push({
        code: 'l0_duplicate_status',
        message: 'L0 任务入口行重复标注了状态、版本号或覆盖率，建议只保留一句话用途链接，状态以各任务 index.md YAML 为唯一来源。',
        line: i + 1,
      });
    }
  }

  return { path: filePath, warnings };
}

function listTaskDirsInContainer(containerDir) {
  if (!existsSync(containerDir)) return [];
  const entries = readdirSync(containerDir, { withFileTypes: true })
    .filter(entry => !entry.name.startsWith('.') && entry.name !== 'templates')
    .sort((a, b) => a.name.localeCompare(b.name, 'zh-Hans-CN', { numeric: true }));
  const dirs = [];
  for (const entry of entries) {
    const fullPath = join(containerDir, entry.name);
    let info;
    try { info = statSync(fullPath); } catch { continue; }
    if (!info.isDirectory()) continue;
    if (!TASK_DIR_PATTERN.test(entry.name) && !existsSync(join(fullPath, 'index.md'))) continue;
    dirs.push(fullPath);
  }
  return dirs;
}

function isOpsLibraryFeature(featureRoot) {
  const featuresDir = dirname(featureRoot);
  const projectDir = dirname(featuresDir);
  const projectsDir = dirname(projectDir);
  return basename(featuresDir) === 'features' && basename(projectsDir) === 'projects';
}

export function checkFeature(featureDir, options = {}) {
  const root = realpathSync(featureDir);
  const selector = options.selector;
  const includeArchived = options.includeArchived !== false;
  const inOpsLibrary = options.inOpsLibrary ?? isOpsLibraryFeature(root);

  const l0 = [];
  if (!selector && !options.skipL0) {
    for (const candidate of [join(root, 'index.md'), join(root, 'tasks', 'index.md')]) {
      if (existsSync(candidate)) l0.push(checkL0Navigation(candidate));
    }
  }

  const candidates = [
    ...listTaskDirsInContainer(join(root, 'tasks')).map(dir => ({ dir, archived: false })),
    ...(includeArchived ? listTaskDirsInContainer(join(root, 'archive')).map(dir => ({ dir, archived: true })) : []),
  ];

  // Deduplicate symlinked tasks by canonical path.
  const seenRealDirs = new Set();
  const tasks = [];
  for (const item of candidates) {
    const realDir = realpathSync(item.dir);
    if (seenRealDirs.has(realDir)) continue;
    seenRealDirs.add(realDir);
    const result = checkTaskIndex(item.dir, { strict: options.strict, archived: item.archived, inOpsLibrary });
    tasks.push(result);
  }

  const selected = selectTasks(tasks, selector);
  const report = summarize('feature', root, Boolean(options.strict), l0, selected, 1);
  const template = join(root, 'templates', 'task-index.template.md');
  if (!selector && !options.skipTemplate && existsSync(template)) report.template = checkWorkspaceTemplate(template);
  return report;
}

// A name selector must not hide an ID collision with a different task.
function selectTasks(tasks, selector) {
  const idGroups = new Map();
  for (const task of tasks) {
    if (!task.task_id) continue;
    if (!idGroups.has(task.task_id)) idGroups.set(task.task_id, []);
    idGroups.get(task.task_id).push(task);
  }
  for (const [id, group] of idGroups) {
    if (group.length < 2) continue;
    for (const task of group) {
      const issues = task.format === 'standard' ? task.hardErrors : task.softWarnings;
      if (!issues.some(issue => issue.code === 'duplicate_task_id')) {
        issues.push({ code: 'duplicate_task_id', message: 'task_id 重复（' + id + '），请核对原始归属。' });
      }
    }
  }
  if (!selector) return tasks;
  const selected = tasks.filter(t => t.name === selector || t.task_id === selector);
  if (selected.length !== 1) throw new Error('Expected exactly one task matching "' + selector + '", found ' + selected.length);
  return selected;
}

function isDirectory(path) {
  try { return existsSync(path) && statSync(path).isDirectory(); } catch { return false; }
}

function hasProjectsContainer(dir) {
  try {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.name.startsWith('.')) continue;
      if (isDirectory(join(dir, entry.name, 'features'))) return true;
    }
  } catch {
    return false;
  }
  return false;
}

function discoverFeatures(rootDir) {
  const seen = new Set();
  const features = [];
  const addFeature = candidate => {
    try {
      const real = realpathSync(candidate);
      if (seen.has(real)) return;
      if (statSync(real).isDirectory()) {
        seen.add(real);
        features.push(real);
      }
    } catch {
      // Ignore unreadable or dangling entries during read-only discovery.
    }
  };
  const projectsDir = isDirectory(join(rootDir, 'projects')) ? join(rootDir, 'projects') : rootDir;
  if (isDirectory(join(rootDir, 'features'))) {
    for (const f of readdirSync(join(rootDir, 'features'), { withFileTypes: true })) {
      if (f.name.startsWith('.')) continue;
      addFeature(join(rootDir, 'features', f.name));
    }
    return features.sort();
  }
  for (const p of readdirSync(projectsDir, { withFileTypes: true })) {
    if (p.name.startsWith('.')) continue;
    const fContainer = join(projectsDir, p.name, 'features');
    if (!isDirectory(fContainer)) continue;
    for (const f of readdirSync(fContainer, { withFileTypes: true })) {
      if (f.name.startsWith('.')) continue;
      addFeature(join(fContainer, f.name));
    }
  }
  return features.sort();
}

function summarize(mode, target, strict, l0, tasks, featureCount) {
  const hardErrors = tasks.reduce((sum, task) => sum + task.hardErrors.length, 0);
  const taskWarnings = tasks.reduce((sum, task) => sum + task.softWarnings.length, 0);
  const l0Warnings = l0.reduce((sum, item) => sum + item.warnings.length, 0);
  return {
    target,
    mode,
    strict,
    valid: hardErrors === 0,
    summary: {
      features: featureCount,
      tasks: tasks.length,
      standardTasks: tasks.filter(t => t.format === 'standard').length,
      legacyTasks: tasks.filter(t => t.format === 'legacy').length,
      hardErrors,
      softWarnings: taskWarnings + l0Warnings,
      taskWarnings,
      l0Warnings,
    },
    l0: l0.filter(item => item.warnings.length > 0),
    tasks,
  };
}

export function checkTarget(targetPath, options = {}) {
  const resolved = realpathSync(targetPath);
  const info = lstatSync(resolved);
  const selector = options.selector;

  // Task-local L2 folders named archive/, tasks/ or features/ are unconstrained.
  const taskPath = ['tasks', 'archive'].includes(basename(dirname(resolved))) && TASK_DIR_PATTERN.test(basename(resolved));
  if (info.isFile() || taskPath) {
    if (info.isFile() && basename(resolved) !== 'index.md') {
      throw new Error(`Expected a directory or task index.md: ${targetPath}`);
    }
    const taskDir = info.isFile() ? dirname(resolved) : resolved;
    const task = checkTaskIndex(taskDir, options);
    if (selector && task.name !== selector && task.task_id !== selector) {
      throw new Error(`Expected task matching "${selector}", found "${task.name}"`);
    }
    return summarize('task', taskDir, Boolean(options.strict), [], [task], 0);
  }

  // 2. Feature directory: has tasks/, archive/, or problem.md.
  if (isDirectory(join(resolved, 'tasks')) || isDirectory(join(resolved, 'archive')) || existsSync(join(resolved, 'problem.md'))) {
    return checkFeature(resolved, options);
  }

  // 3. Library root (contains projects/), projects/ dir (children have features/), or project dir (contains features/).
  const isLibraryOrProject = isDirectory(join(resolved, 'projects'))
    || isDirectory(join(resolved, 'features'))
    || hasProjectsContainer(resolved);
  if (isLibraryOrProject) {
    const features = discoverFeatures(resolved);
    const allL0 = [];
    const allTasks = [];
    const seenTaskIndexes = new Set();
    for (const featurePath of features) {
      const result = checkFeature(featurePath, {
        ...options,
        skipTemplate: true,
        selector: undefined,
        skipL0: Boolean(selector),
      });
      allL0.push(...result.l0);
      for (const task of result.tasks) {
        if (seenTaskIndexes.has(task.indexPath)) continue;
        seenTaskIndexes.add(task.indexPath);
        allTasks.push(task);
      }
    }
    const selectedTasks = selectTasks(allTasks, selector);
    return summarize('library', resolved, Boolean(options.strict), selector ? [] : allL0, selectedTasks, features.length);
  }

  // 4. Single task directory (contains index.md).
  if (existsSync(join(resolved, 'index.md'))) {
    const task = checkTaskIndex(resolved, options);
    if (selector && task.name !== selector && task.task_id !== selector) {
      throw new Error(`Expected task matching "${selector}", found "${task.name}"`);
    }
    return summarize('task', resolved, Boolean(options.strict), [], [task], 0);
  }

  throw new Error(`Could not recognize Goal First task, feature, or library directory: ${targetPath}`);
}

export function formatReportText(report) {
  const lines = [
    `Goal First Task Index Check (${report.mode}${report.strict ? ', strict' : ''}): ${report.target}`,
    `Summary: ${report.summary.tasks} task(s) (${report.summary.standardTasks} standard, ${report.summary.legacyTasks} legacy), ${report.summary.hardErrors} hard error(s), ${report.summary.softWarnings} soft warning(s) (${report.summary.l0Warnings} L0)`,
  ];
  if (report.template) {
    const { path, needsRefresh, reasons } = report.template;
    lines.push('', '[TEMPLATE] ' + path, needsRefresh ? '  建议按差异刷新：' + reasons.join('，') : '  初始骨架一致');
  }
  for (const item of report.l0) {
    lines.push('', `[L0] ${item.path}`);
    for (const warn of item.warnings) {
      lines.push(`  WARN  [${warn.code}]${warn.line ? ` L${warn.line}` : ''} ${warn.message}`);
    }
  }
  for (const task of report.tasks) {
    if (!task.hardErrors.length && !task.softWarnings.length) continue;
    const tag = `${task.name} (${task.format}, id=${task.task_id ?? 'none'}, status=${task.status ?? 'none'}, ${task.metrics.proseLines}L/${task.metrics.visibleChars}C)`;
    lines.push('', `[TASK] ${tag}`);
    for (const err of task.hardErrors) {
      lines.push(`  ERROR [${err.code}]${err.line ? ` L${err.line}` : ''} ${err.message}`);
    }
    for (const warn of task.softWarnings) {
      lines.push(`  WARN  [${warn.code}]${warn.line ? ` L${warn.line}` : ''} ${warn.message}`);
    }
  }
  return lines.join('\n');
}

export function runCli(args = process.argv.slice(2)) {
  const positional = [];
  let strict = false;
  let format = 'json';
  let selector;

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--strict') strict = true;
    else if (arg === '--format') {
      const value = args[++i];
      if (!value || value.startsWith('--') || !['json', 'text'].includes(value)) {
        throw new Error('Expected --format json or text');
      }
      format = value;
    } else if (arg === '--selector') {
      const value = args[++i];
      if (!value || value.startsWith('--') || selector !== undefined) {
        throw new Error('Expected a unique value after --selector');
      }
      selector = value;
    } else if (arg.startsWith('--')) {
      throw new Error(`Unknown option: ${arg}`);
    } else {
      positional.push(arg);
    }
  }

  if (positional.length < 1 || positional.length > 2) {
    throw new Error('Usage: check-task-index.mjs <task|feature|library-path> [task name or GFT ID] [--strict] [--format json|text]');
  }
  if (positional[1] && selector !== undefined) {
    throw new Error('Provide task selector either positionally or via --selector, not both');
  }
  if (positional[1]) selector = positional[1];

  const report = checkTarget(positional[0], { strict, selector });
  if (format === 'text') console.log(formatReportText(report));
  else console.log(JSON.stringify(report, null, 2));
  if (!report.valid) process.exitCode = 1;
}

let isDirectMain = false;
if (process.argv[1]) {
  try {
    isDirectMain = realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    isDirectMain = false;
  }
}
if (isDirectMain) {
  try {
    runCli();
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
