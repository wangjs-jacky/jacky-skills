import {
  closeSync,
  constants,
  fstatSync,
  linkSync,
  lstatSync,
  mkdirSync,
  openSync,
  readFileSync,
  readdirSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { createHash, randomBytes } from 'node:crypto';
import { basename, dirname, join, relative, resolve, sep } from 'node:path';

const [command, workspace, selector, inputPath] = process.argv.slice(2);
const taskName = /^\d{2,}-[^/\\\r\n<>|?#()[\]]+$/u;
const MAX_READ_BYTES = 2 * 1024 * 1024;
const NOFOLLOW_FLAG = typeof constants.O_NOFOLLOW === 'number' ? constants.O_NOFOLLOW : 0;

const sha256 = text => createHash('sha256').update(text).digest('hex');

function within(rootDir, targetPath) {
  const rel = relative(resolve(rootDir), resolve(targetPath));
  return rel === '' || (rel !== '..' && !rel.startsWith(`..${sep}`) && !rel.startsWith(sep));
}

function assertNotSymlinkIfExists(rootDir, targetPath) {
  if (!within(rootDir, targetPath)) throw new Error(`Path escapes authorized Goal directory: ${targetPath}`);
  try {
    const info = lstatSync(targetPath);
    if (info.isSymbolicLink()) throw new Error(`Refusing symbolic link inside Goal archive: ${targetPath}`);
    return info;
  } catch (error) {
    if (error && error.code === 'ENOENT') return null;
    throw error;
  }
}

function readRegularFileNoFollow(rootDir, filePath) {
  if (!within(rootDir, filePath)) throw new Error(`File escapes authorized Goal directory: ${filePath}`);
  const pre = lstatSync(filePath);
  if (pre.isSymbolicLink() || !pre.isFile()) {
    throw new Error(`Expected regular non-symlink file inside Goal archive: ${filePath}`);
  }
  const fd = openSync(filePath, constants.O_RDONLY | NOFOLLOW_FLAG);
  try {
    const info = fstatSync(fd);
    if (!info.isFile()) throw new Error(`Expected regular file: ${filePath}`);
    if (info.size > MAX_READ_BYTES) throw new Error(`Archive file exceeds ${MAX_READ_BYTES} bytes: ${filePath}`);
    const content = readFileSync(fd, 'utf8');
    return { content, size: info.size, mtimeMs: info.mtimeMs, hash: sha256(content) };
  } finally {
    closeSync(fd);
  }
}

function readOptionalRegularFileNoFollow(rootDir, filePath) {
  const existing = assertNotSymlinkIfExists(rootDir, filePath);
  if (!existing) return null;
  return readRegularFileNoFollow(rootDir, filePath);
}

/**
 * Publish an immutable write-once record via POSIX exclusive `linkSync`.
 * Never overwrites any existing file or races with Paws UI / external writers.
 */
function writeImmutableExclusive(rootDir, targetPath, body) {
  if (!within(rootDir, targetPath)) throw new Error(`Target escapes authorized Goal directory: ${targetPath}`);
  if (Buffer.byteLength(body, 'utf8') > MAX_READ_BYTES) {
    throw new Error(`Checkpoint payload exceeds ${MAX_READ_BYTES} bytes limit`);
  }
  const existing = assertNotSymlinkIfExists(rootDir, targetPath);
  if (existing) {
    const err = new Error(`Checkpoint record already exists: ${basename(targetPath)}`);
    err.code = 'EEXIST';
    throw err;
  }
  const temp = targetPath + '.' + randomBytes(6).toString('hex') + '.tmp';
  try {
    writeFileSync(temp, body, { flag: 'wx', mode: 0o600 });
    linkSync(temp, targetPath);
  } finally {
    rmSync(temp, { force: true });
  }
}

function listActiveTasks(featureRoot) {
  const active = join(featureRoot, 'tasks');
  const activeInfo = assertNotSymlinkIfExists(featureRoot, active);
  if (!activeInfo) return [];
  if (!activeInfo.isDirectory()) throw new Error('Task folder must be a real directory inside the feature');
  if (realpathSync(active) !== active) throw new Error('Task folder must stay inside the feature');

  const results = [];
  for (const entry of readdirSync(active, { withFileTypes: true })) {
    if (entry.isSymbolicLink() || !entry.isDirectory() || !taskName.test(entry.name)) continue;
    const taskPath = join(active, entry.name);
    const taskInfo = assertNotSymlinkIfExists(active, taskPath);
    if (!taskInfo?.isDirectory() || realpathSync(taskPath) !== taskPath) {
      throw new Error(`Task directory escapes feature root: ${entry.name}`);
    }
    const indexPath = join(taskPath, 'index.md');
    const indexInfo = assertNotSymlinkIfExists(taskPath, indexPath);
    if (!indexInfo) continue;
    const indexRecord = readRegularFileNoFollow(taskPath, indexPath);
    const index = indexRecord.content;
    const frontmatter = index.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? '';
    results.push({
      name: entry.name,
      path: taskPath,
      id: frontmatter.match(/^task_id:\s*(GFT-[a-z0-9]{8})\s*$/m)?.[1] ?? null,
      status: frontmatter.match(/^status:\s*(\w+)\s*$/m)?.[1] ?? null,
      title: index.match(/^# (.+)$/m)?.[1].trim() ?? entry.name,
      index,
      indexHash: indexRecord.hash,
    });
  }
  return results;
}

function normalizeList(value, fieldName, required = false) {
  if (value === undefined || value === null) {
    if (required) throw new Error(`Field "${fieldName}" must be a non-empty string array`);
    return [];
  }
  if (!Array.isArray(value)) throw new Error(`Field "${fieldName}" must be an array`);
  const items = value.map(item => {
    if (typeof item !== 'string' || !item.trim()) throw new Error(`Field "${fieldName}" contains an empty entry`);
    return item.trim().replace(/\r\n|\r|\n/g, ' ');
  });
  if (required && items.length === 0) throw new Error(`Field "${fieldName}" must contain at least one item`);
  return items;
}

function normalizeSingleLine(value, fieldName, required = false) {
  if (value === undefined || value === null) {
    if (required) throw new Error(`Field "${fieldName}" is required`);
    return null;
  }
  if (typeof value !== 'string' || !value.trim() || /[\r\n]/.test(value)) {
    throw new Error(`Field "${fieldName}" must be a single non-empty line`);
  }
  return value.trim();
}

function normalizeCheckpointId(value) {
  if (value === undefined || value === null) return null;
  if (typeof value !== 'string' || !/^[A-Za-z0-9._-]{1,128}$/.test(value.trim()) || /^\.+$/.test(value.trim())) {
    throw new Error('Field "checkpointId" must be 1–128 safe filename characters');
  }
  return value.trim();
}

/** Fence-aware extraction of the latest `## 上下文交接沉淀` section (ignoring headings inside code fences). */
function extractLatestRolloverSection(text) {
  if (!text) return null;
  const lines = text.split(/\r?\n/);
  let inFence = false;
  let fenceChar = '';
  let fenceLen = 0;
  let lastStart = -1;
  const sectionStarts = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const fenceMatch = line.match(/^\s{0,3}(`{3,}|~{3,})/);
    if (fenceMatch) {
      const marker = fenceMatch[1];
      if (!inFence) {
        inFence = true;
        fenceChar = marker[0];
        fenceLen = marker.length;
      } else if (marker[0] === fenceChar && marker.length >= fenceLen && /^\s{0,3}(`{3,}|~{3,})[ \t]*$/.test(line)) {
        inFence = false;
        fenceChar = '';
        fenceLen = 0;
      }
      continue;
    }
    if (inFence) continue;
    if (/^\s{0,3}## 上下文交接沉淀(?:$|[ \t·])/.test(line)) {
      lastStart = i;
      sectionStarts.push(i);
    }
  }
  if (lastStart === -1) return null;

  // Scan forward from lastStart (fence-aware) until the next top-level `## ` heading.
  inFence = false;
  fenceChar = '';
  fenceLen = 0;
  let end = lines.length;
  for (let i = lastStart + 1; i < lines.length; i++) {
    const line = lines[i];
    const fenceMatch = line.match(/^\s{0,3}(`{3,}|~{3,})/);
    if (fenceMatch) {
      const marker = fenceMatch[1];
      if (!inFence) {
        inFence = true;
        fenceChar = marker[0];
        fenceLen = marker.length;
      } else if (marker[0] === fenceChar && marker.length >= fenceLen && /^\s{0,3}(`{3,}|~{3,})[ \t]*$/.test(line)) {
        inFence = false;
        fenceChar = '';
        fenceLen = 0;
      }
      continue;
    }
    if (inFence) continue;
    if (/^\s{0,3}##[ \t]+/.test(line)) {
      end = i;
      break;
    }
  }
  return lines.slice(lastStart, end).join('\n').trim();
}

/**
 * Verify the `### 剩余精确步骤` subsection specifically contains at least one
 * substantive numbered step (`1. ...`), ignoring fenced code blocks and stopping
 * at any subsequent Markdown heading (even with up to 3 leading spaces).
 */
function hasSubstantiveRollover(section) {
  if (!section) return false;
  const lines = section.split(/\r?\n/);
  let inFence = false;
  let fenceChar = '';
  let fenceLen = 0;
  let inRemaining = false;

  for (const line of lines) {
    const fenceMatch = line.match(/^\s{0,3}(`{3,}|~{3,})/);
    if (fenceMatch) {
      const marker = fenceMatch[1];
      if (!inFence) {
        inFence = true;
        fenceChar = marker[0];
        fenceLen = marker.length;
      } else if (marker[0] === fenceChar && marker.length >= fenceLen && /^\s{0,3}(`{3,}|~{3,})[ \t]*$/.test(line)) {
        inFence = false;
        fenceChar = '';
        fenceLen = 0;
      }
      continue;
    }
    if (inFence) continue;

    if (!inRemaining) {
      if (/^\s{0,3}### 剩余精确步骤[ \t]*$/.test(line)) {
        inRemaining = true;
      }
      continue;
    }

    // Any Markdown heading (0–3 leading spaces) terminates the `### 剩余精确步骤` section.
    if (/^\s{0,3}#{1,6}[ \t]+/.test(line)) {
      return false;
    }
    if (/^\s*1\.\s+\S/.test(line)) {
      return true;
    }
  }
  return false;
}

// Line 1 at byte offset 0 binds key, payloadHash, createdAt, and full Markdown body under a single SHA-256.
const RECORD_HASH_PREFIX_RE = /^<!-- rollover-record-hash: ([a-f0-9]{64}) -->\r?\n/;

const HEADER_META_RE = /^# [^\r\n]+\r?\n\r?\n<!-- rollover-key: ([A-Za-z0-9._-]+) -->\r?\n<!-- rollover-payload-hash: ([a-f0-9]{64}) -->\r?\n<!-- rollover-created-at: ([^\s>]+) -->\r?\n/;

function parseVerifiedRolloverRecord(content, sourcePath) {
  const hashMatch = content.match(RECORD_HASH_PREFIX_RE);
  if (!hashMatch) {
    throw new Error(`Rollover record is missing required top-of-file integrity hash: ${basename(sourcePath)}`);
  }
  const declaredRecordHash = hashMatch[1];
  const signedPayload = content.slice(hashMatch[0].length);
  if (sha256(signedPayload) !== declaredRecordHash) {
    throw new Error(`Rollover record integrity check failed (modified after creation): ${basename(sourcePath)}`);
  }
  const headerMatch = signedPayload.match(HEADER_META_RE);
  if (!headerMatch) {
    throw new Error(`Rollover record integrity metadata is malformed: ${basename(sourcePath)}`);
  }
  const [, key, payloadHash, createdAt] = headerMatch;
  const section = extractLatestRolloverSection(signedPayload.slice(headerMatch[0].length));
  return { key, payloadHash, recordHash: declaredRecordHash, createdAt, section };
}

function parseLegacyProgressMeta(content) {
  const createdAt = content.match(/<!-- rollover-created-at: ([^\s>]+) -->/)?.[1]
    ?? content.match(/^## 上下文交接沉淀 · (\S+)/m)?.[1]
    ?? '';
  return { createdAt };
}

function readLatestRolloverFromTask(taskPath) {
  const candidates = [];
  const rolloversDir = join(taskPath, 'rollovers');
  const rolloversInfo = assertNotSymlinkIfExists(taskPath, rolloversDir);
  if (rolloversInfo) {
    if (!rolloversInfo.isDirectory() || realpathSync(rolloversDir) !== rolloversDir) {
      throw new Error('Rollovers directory must be a real folder inside the task archive');
    }
    for (const entry of readdirSync(rolloversDir, { withFileTypes: true })) {
      if (!entry.name.endsWith('.md')) continue;
      const recordPath = join(rolloversDir, entry.name);
      const record = readRegularFileNoFollow(rolloversDir, recordPath);
      const verified = parseVerifiedRolloverRecord(record.content, recordPath);
      if (!verified.section) continue;
      candidates.push({
        sourcePath: recordPath,
        section: verified.section,
        createdAt: verified.createdAt,
        sortName: entry.name,
      });
    }
  }

  // Backward-compatible read of legacy inline PROGRESS.md rollover sections (read-only).
  const legacyProgressPath = join(taskPath, 'PROGRESS.md');
  const legacyRecord = readOptionalRegularFileNoFollow(taskPath, legacyProgressPath);
  if (legacyRecord) {
    const section = extractLatestRolloverSection(legacyRecord.content);
    if (section) {
      const meta = parseLegacyProgressMeta(section);
      candidates.push({
        sourcePath: legacyProgressPath,
        section,
        createdAt: meta.createdAt,
        sortName: '000-legacy-progress.md',
      });
    }
  }

  if (!candidates.length) return null;
  candidates.sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.sortName.localeCompare(b.sortName));
  return candidates[candidates.length - 1];
}

function buildContinuationBrief({ featureRoot, task, latest, hasPrompt }) {
  const latestRollover = latest?.section ?? null;
  const substantiveRollover = hasSubstantiveRollover(latestRollover);
  const missingRequirements = [];
  if (!task.id) missingRequirements.push('missing_stable_task_id');
  if (!hasPrompt) missingRequirements.push('missing_or_empty_prompt');
  if (!substantiveRollover) missingRequirements.push('missing_substantive_rollover_checkpoint');

  if (missingRequirements.length > 0) {
    return {
      readyForContinuation: false,
      missingRequirements,
      continuationBrief: null,
    };
  }

  const lines = [
    `请接续完成 Goal First 任务 [${task.id}] ${task.title}。`,
    `先只读定位并核对权威档案（不要猜测未记录的上下文；本接力仅沿用原任务既有授权范围，不自动扩大执行或发布授权）：`,
    `- Feature 目录：${featureRoot}`,
    `- 任务目录：${task.path}`,
    `- 任务入口：${join(task.path, 'index.md')}`,
    `- 完整契约（接手必读）：${join(task.path, 'PROMPT.md')}`,
    `- 最新交接沉淀文件：${latest.sourcePath}`,
    `- 当前唯一状态：${task.status ?? 'unknown'}（接手前请先核对既有授权与前置条件）`,
    '',
    '最近一次上下文交接沉淀摘要：',
    latestRollover,
    '',
    '核对原授权与完整 PROMPT.md 仍适用后，从上述「剩余精确步骤」继续推进；若涉及新增范围、合并 PR 或发布上线，须先单独取得用户确认。',
  ];
  return {
    readyForContinuation: true,
    missingRequirements,
    continuationBrief: lines.join('\n'),
  };
}

function formatCheckpointDocument(taskTitle, input, isoTime, rolloverKey, payloadHash) {
  const bodyLines = [
    `<!-- rollover-created-at: ${isoTime} -->`,
    `## 上下文交接沉淀 · ${isoTime}`,
    '',
    `- 触发原因：${input.reason}`,
  ];
  if (input.branch) bodyLines.push(`- 关联分支 / 工作区：${input.branch}`);
  if (input.nextModel) bodyLines.push(`- 建议接手模型 / 角色：${input.nextModel}`);
  if (input.authorizationRef) bodyLines.push(`- 原授权边界（未扩大）：${input.authorizationRef}`);
  bodyLines.push('');

  if (input.completed.length) {
    bodyLines.push('### 已验证进展', ...input.completed.map(item => `- ${item}`), '');
  }
  if (input.artifacts.length) {
    bodyLines.push('### 已改动文件 / 产物', ...input.artifacts.map(item => `- ${item}`), '');
  }
  if (input.pitfalls.length) {
    bodyLines.push('### 踩坑禁令（接手请勿重犯）', ...input.pitfalls.map(item => `- ${item}`), '');
  }
  bodyLines.push('### 剩余精确步骤', ...input.remaining.map((item, idx) => `${idx + 1}. ${item}`), '');

  const signedPayload = [
    `# ${taskTitle} · 上下文交接沉淀`,
    '',
    `<!-- rollover-key: ${rolloverKey} -->`,
    `<!-- rollover-payload-hash: ${payloadHash} -->`,
    `${bodyLines.join('\n').trimEnd()}`,
    '',
  ].join('\n');
  const recordHash = sha256(signedPayload);
  return `<!-- rollover-record-hash: ${recordHash} -->\n${signedPayload}`;
}

function verifyFeatureFiles(featureRoot) {
  readRegularFileNoFollow(featureRoot, join(featureRoot, 'index.md'));
  readRegularFileNoFollow(featureRoot, join(featureRoot, 'problem.md'));
}

async function main() {
  if (!['checkpoint', 'brief'].includes(command) || !workspace || !selector) {
    throw new Error('Usage: rollover.mjs checkpoint|brief <feature> <GFT-ID or task dir> [input.json]');
  }
  const featureRoot = realpathSync(workspace);
  verifyFeatureFiles(featureRoot);

  const tasks = listActiveTasks(featureRoot);
  const matches = tasks.filter(task => task.id === selector || task.name === selector);
  if (matches.length !== 1) {
    throw new Error(`Expected exactly one active task matching "${selector}", found ${matches.length}`);
  }
  const task = matches[0];
  const promptRecord = readOptionalRegularFileNoFollow(task.path, join(task.path, 'PROMPT.md'));
  const hasPrompt = Boolean(promptRecord && promptRecord.content.trim().length > 0);
  const indexLinked = /\]\((?:PROGRESS\.md|rollovers\/[^)]*)(?:#[^)]*)?\)/.test(task.index);

  if (command === 'brief') {
    const latest = readLatestRolloverFromTask(task.path);
    const briefResult = buildContinuationBrief({ featureRoot, task, latest, hasPrompt });
    return {
      id: task.id,
      task: task.name,
      title: task.title,
      status: task.status,
      path: task.path,
      checkpointPath: latest?.sourcePath ?? null,
      hasPrompt,
      hasRollover: hasSubstantiveRollover(latest?.section ?? null),
      indexLinked,
      ...briefResult,
    };
  }

  if (!inputPath) throw new Error('Provide input.json for rollover checkpoint');
  if (!task.id) {
    throw new Error('Task must have a stable GFT-xxxxxxxx task_id before writing a rollover checkpoint');
  }

  const raw = JSON.parse(readFileSync(inputPath, 'utf8'));
  const checkpointId = normalizeCheckpointId(raw.checkpointId);
  const parsed = {
    reason: normalizeSingleLine(raw.reason, 'reason', true),
    branch: normalizeSingleLine(raw.branch, 'branch', false),
    nextModel: normalizeSingleLine(raw.nextModel, 'nextModel', false),
    authorizationRef: normalizeSingleLine(raw.authorizationRef, 'authorizationRef', false),
    completed: normalizeList(raw.completed, 'completed', false),
    artifacts: normalizeList(raw.artifacts, 'artifacts', false),
    pitfalls: normalizeList(raw.pitfalls, 'pitfalls', false),
    remaining: normalizeList(raw.remaining, 'remaining', true),
  };
  const payloadHash = sha256(JSON.stringify(parsed));
  const rolloverKey = checkpointId ?? payloadHash.slice(0, 24);

  // Format & validate UTF-8 size BEFORE creating `rollovers/` so oversized payloads leave zero side effects.
  const isoTime = new Date().toISOString();
  const document = formatCheckpointDocument(task.title, parsed, isoTime, rolloverKey, payloadHash);
  if (Buffer.byteLength(document, 'utf8') > MAX_READ_BYTES) {
    throw new Error(`Checkpoint payload exceeds ${MAX_READ_BYTES} bytes limit`);
  }

  // Store each checkpoint as an immutable, kernel-exclusive record under `<task>/rollovers/<key>.md`.
  // Neither `index.md` nor `PROGRESS.md` is rewritten, eliminating all cross-writer overwrite races.
  const rolloversDir = join(task.path, 'rollovers');
  let dirInfo = assertNotSymlinkIfExists(task.path, rolloversDir);
  if (!dirInfo) {
    try {
      mkdirSync(rolloversDir, { mode: 0o700 });
    } catch (error) {
      if (!error || error.code !== 'EEXIST') throw error;
    }
    dirInfo = assertNotSymlinkIfExists(task.path, rolloversDir);
  }
  if (!dirInfo || !dirInfo.isDirectory()) {
    throw new Error('Rollovers path exists and is not a directory');
  }
  if (realpathSync(rolloversDir) !== rolloversDir) {
    throw new Error('Rollovers directory escapes task archive');
  }

  const recordPath = join(rolloversDir, `${rolloverKey}.md`);

  let replayed = false;
  let finalSection = extractLatestRolloverSection(document);
  try {
    writeImmutableExclusive(rolloversDir, recordPath, document);
  } catch (error) {
    if (error && error.code === 'EEXIST') {
      const existing = readRegularFileNoFollow(rolloversDir, recordPath);
      const verified = parseVerifiedRolloverRecord(existing.content, recordPath);
      if (verified.key !== rolloverKey || verified.payloadHash !== payloadHash) {
        throw new Error(`checkpointId "${rolloverKey}" was already used with different checkpoint payload; choose a new checkpointId`);
      }
      replayed = true;
      finalSection = verified.section;
    } else {
      throw error;
    }
  }

  const briefResult = buildContinuationBrief({
    featureRoot,
    task,
    latest: { sourcePath: recordPath, section: finalSection },
    hasPrompt,
  });
  return {
    id: task.id,
    task: task.name,
    title: task.title,
    status: task.status,
    checkpointPath: recordPath,
    rolloverKey,
    replayed,
    hasPrompt,
    indexLinked,
    ...briefResult,
  };
}

try {
  console.log(JSON.stringify(await main(), null, 2));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
