import { existsSync, mkdirSync, closeSync, openSync, readFileSync, readdirSync, realpathSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { generateTaskId, scanTasks } from './task-id.mjs';
import { checkFeature, formatReportText, parseFrontmatter, parseTaskDocument, STANDARD_STATUSES, TASK_DIR_PATTERN, TASK_ID_PATTERN } from './check-task-index.mjs';
import { randomBytes } from 'node:crypto';
import { basename, dirname, join, relative, resolve, sep } from 'node:path';

const rawArgs = process.argv.slice(2);
const read = path => readFileSync(path, 'utf8');

function parseArgs(args) {
  const positional = [];
  const flags = { indexOnly: false, strict: false, format: 'json' };
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--index-only') flags.indexOnly = true;
    else if (arg === '--strict') flags.strict = true;
    else if (arg === '--format') {
      const value = args[++i];
      if (!value || value.startsWith('--') || !['json', 'text'].includes(value)) {
        throw new Error('Expected --format json or text');
      }
      flags.format = value;
    } else if (arg.startsWith('--')) {
      throw new Error(`Unknown option: ${arg}`);
    } else {
      positional.push(arg);
    }
  }
  return { positional, flags };
}

function entries(folder, archived, onlyName) {
  if (!existsSync(folder)) return [];
  return readdirSync(folder, { withFileTypes: true })
    .filter(entry => entry.isDirectory() && (!onlyName || entry.name === onlyName) && TASK_DIR_PATTERN.test(entry.name))
    .map(entry => ({ name: entry.name, path: join(folder, entry.name), archived }))
    .filter(task => existsSync(join(task.path, 'index.md')))
    .map(task => {
      const index = read(join(task.path, 'index.md'));
      const { fields } = parseFrontmatter(index);
      const rawId = fields.get('task_id')?.value;
      const rawStatus = fields.get('status')?.value;
      return {
        ...task,
        id: rawId && TASK_ID_PATTERN.test(rawId) ? rawId : undefined,
        status: rawStatus || undefined,
      };
    });
}

function write(path, body) {
  const temp = path + '.' + randomBytes(6).toString('hex') + '.tmp';
  try {
    writeFileSync(temp, body, { flag: 'wx' });
    renameSync(temp, path);
  } finally {
    rmSync(temp, { force: true });
  }
}

function title(index) {
  return index.match(/^# (.+)$/m)?.[1].trim();
}

function link(task, label) {
  return '- [' + label + '](tasks/' + task + '/index.md)';
}

function buildStandardTaskIndex(id, label, summary) {
  return [
    '---',
    'task_id: ' + id,
    'status: pending',
    '---',
    '',
    '# ' + label,
    '',
    '## 目标与范围',
    '',
    '目标摘要：' + summary,
    '',
    '## 渐进阅读路由',
    '',
    '| 想了解什么 | 阅读入口 |',
    '| --- | --- |',
    '| 完整任务说明、范围、依赖与执行依据 | [PROMPT.md](PROMPT.md) |',
    '',
  ].join('\n');
}

// Replace only the requested lines. Do not re-serialize YAML, comments or machine blocks.
function updateIndex(original, input) {
  const { fm, paws, prose } = parseTaskDocument(original);
  if (fm.malformed || fm.duplicateKeys.some(key => key === 'task_id' || key === 'status')) {
    throw new Error('Task index has malformed or ambiguous frontmatter');
  }
  if (paws.errors.length) throw new Error(paws.errors[0].message);
  if (prose.summaryAnchors.length > 1) {
    throw new Error('目标摘要：存在多处正文锚点（行 ' + prose.summaryAnchors.map(a => a.lineNo).join('、') + '），请先解决冲突。');
  }
  const lines = original.split('\n');
  if (input.status !== undefined) {
    if (!STANDARD_STATUSES.includes(input.status) || !fm.fields.get('status')?.value) throw new Error('Invalid status');
    const i = lines.findIndex(line => /^(?:"status"|'status'|status)[ \t]*:/.test(line));
    if (i < 0 || i >= fm.bodyStartLine - 1) throw new Error('Invalid status field');
    lines[i] = 'status: ' + input.status + (lines[i].endsWith('\r') ? '\r' : '');
  }
  if (input.summary !== undefined) {
    if (typeof input.summary !== 'string' || !input.summary.trim() || /[\r\n]/.test(input.summary)) {
      throw new Error('Expected a one-line summary');
    }
    const summary = '目标摘要：' + input.summary.trim();
    const anchor = prose.summaryAnchors[0];
    if (anchor) {
      const i = anchor.lineNo - 1;
      lines[i] = summary + (lines[i].endsWith('\r') ? '\r' : '');
    } else {
      const heading = prose.sections.find(s => s.title === '目标与范围') ?? prose.h1;
      if (!heading) throw new Error('Task index has no heading');
      const pos = heading.lineNo;
      const eol = original.match(/\r?\n/)?.[0] ?? '\n';
      lines[pos - 1] = lines[pos - 1].replace(/\r$/, '') + eol + eol + summary
        + (lines[pos - 1].endsWith('\r') ? '\r' : '');
    }
  }
  return lines.join('\n');
}

function isDir(path) {
  try { return existsSync(path) && statSync(path).isDirectory(); } catch { return false; }
}

async function main() {
  const { positional, flags } = parseArgs(rawArgs);
  const [command, workspace, selector, inputPath] = positional;

  if (!['list', 'get', 'create', 'update', 'delete', 'check'].includes(command) || !workspace) {
    throw new Error('Usage: tasks.mjs list|get|create|update|delete|check <feature> [task name or GFT ID] [input.json] [--index-only] [--strict] [--format json|text]');
  }
  if (flags.indexOnly && command !== 'get') {
    throw new Error('--index-only is only supported with get');
  }
  if ((flags.strict || flags.format !== 'json') && command !== 'check') {
    throw new Error('--strict and --format are only supported with check');
  }

  const root = realpathSync(workspace);
  const navigation = join(root, 'index.md');
  const active = join(root, 'tasks');
  const archive = join(root, 'archive');
  const projects = dirname(dirname(dirname(root)));
  const library = basename(dirname(root)) === 'features' && basename(projects) === 'projects'
    ? dirname(projects) : undefined;
  const lock = join(library ?? root, '.task-id.lock');

  if (command === 'check') {
    if (positional.length > 3) {
      throw new Error('Usage: tasks.mjs check <feature> [task name or GFT ID] [--strict] [--format json|text]');
    }
    if (!isDir(active) && !isDir(archive) && !existsSync(join(root, 'problem.md'))) {
      throw new Error('Expected a Goal First feature directory (with tasks/, archive/, or problem.md); for single tasks or library roots use scripts/check-task-index.mjs');
    }
    const report = checkFeature(root, { selector, strict: flags.strict });
    return { __format: flags.format, __invalid: !report.valid, data: report };
  }

  // A portable workspace has no feature index until the first task is created.
  const bootstrap = command === 'create' && !existsSync(navigation)
    && existsSync(join(root, 'templates', 'task-index.template.md')) && isDir(active);
  if (!flags.indexOnly && ((!bootstrap && !existsSync(navigation)) || !existsSync(join(root, 'problem.md')))) {
    throw new Error('Expected a Goal First feature');
  }
  for (const folder of [active, archive]) {
    if (existsSync(folder) && realpathSync(folder) !== folder) throw new Error('Task folders must stay inside the feature');
  }

  const mutation = !['list', 'get'].includes(command);
  if (mutation) closeSync(openSync(lock, 'wx', 0o600));
  try {
    const onlyName = flags.indexOnly && !TASK_ID_PATTERN.test(selector) ? selector : undefined;
    const tasks = [...entries(active, false, onlyName), ...entries(archive, true, onlyName)];
    if (command === 'list') return tasks;
    if (!selector) throw new Error('Provide a task name or GFT ID');
    const matches = tasks.filter(task => task.name === selector || task.id === selector);
    if (command !== 'create' && matches.length !== 1) throw new Error('Expected exactly one matching task');
    const task = matches[0];
    if (command === 'get') {
      const index = read(join(task.path, 'index.md'));
      if (flags.indexOnly) {
        return { ...task, index, indexOnly: true };
      }
      return { ...task, index, prompt: existsSync(join(task.path, 'PROMPT.md')) ? read(join(task.path, 'PROMPT.md')) : null };
    }
    if (command === 'create') {
      if (bootstrap && tasks.length) throw new Error('Existing tasks found without feature index.md; restore navigation before adding tasks');
      const nav = bootstrap ? '# [目标与范围](problem.md)\n\n## 任务入口\n' : read(navigation);
      if (!TASK_DIR_PATTERN.test(selector ?? '') || matches.length) throw new Error('Expected a new NN-中文任务名');
      const number = Number(selector.split('-')[0]);
      if (number !== Math.max(0, ...tasks.map(item => Number(item.name.split('-')[0]))) + 1) {
        throw new Error('Use the next task number, including archived tasks');
      }
      const input = JSON.parse(read(inputPath));
      const label = selector.replace('-', ' · ');
      if (typeof input.summary !== 'string' || !input.summary.trim() || /[\r\n]/.test(input.summary)
        || typeof input.prompt !== 'string' || title(input.prompt) !== label || /<[^>\n]+>/.test(input.prompt)) {
        throw new Error('Provide a one-line summary and a complete PROMPT.md with the matching heading');
      }
      let id;
      const assigned = new Set(tasks.map(item => item.id));
      if (library) {
        const scan = await scanTasks(library);
        if (scan.errors.length || scan.duplicates.length) throw new Error('Task identity catalog is unhealthy; run task-id.mjs check');
        for (const record of scan.tasks) assigned.add(record.task_id);
      }
      do { id = generateTaskId(); } while (assigned.has(id));
      const target = join(active, selector);
      const index = buildStandardTaskIndex(id, label, input.summary.trim());
      mkdirSync(active, { recursive: true });
      mkdirSync(target);
      try {
        write(join(target, 'index.md'), index);
        write(join(target, 'PROMPT.md'), input.prompt);
        write(navigation, nav.trimEnd() + '\n\n' + link(selector, label) + '\n');
      } catch (error) {
        rmSync(target, { recursive: true });
        throw error;
      }
      return { id, path: target, status: 'pending' };
    }
    if (task.archived) throw new Error('Task is already archived');
    const indexPath = join(task.path, 'index.md');
    if (command === 'update') {
      const input = JSON.parse(read(inputPath));
      const original = read(indexPath);
      if (!Object.keys(input).length || Object.keys(input).some(key => !['status', 'summary', 'prompt'].includes(key))) {
        throw new Error('Update supports status, summary and prompt');
      }
      const index = updateIndex(original, input);
      if (input.prompt !== undefined && (typeof input.prompt !== 'string' || title(input.prompt) !== title(original) || /<[^>\n]+>/.test(input.prompt))) {
        throw new Error('Expected a complete prompt with the existing task heading');
      }
      if (index !== original) write(indexPath, index);
      try {
        if (input.prompt !== undefined) write(join(task.path, 'PROMPT.md'), input.prompt);
      } catch (error) {
        if (index !== original) write(indexPath, original);
        throw error;
      }
      return { ...task, status: input.status ?? task.status };
    }

    const target = join(archive, task.name);
    mkdirSync(archive, { recursive: true });
    if (existsSync(target)) throw new Error('Archive destination already exists');
    const changes = [];
    // Both containers are one level below the feature. Rebase links to and from the moved task.
    const docs = [...markdown(root)];
    if (basename(dirname(root)) === 'features') {
      const projectIndex = join(dirname(dirname(root)), 'index.md');
      if (existsSync(projectIndex)) docs.push(projectIndex);
    }
    for (const file of new Set(docs)) {
      const body = read(file);
      const moved = path => path === task.path || path.startsWith(task.path + sep)
        ? join(target, relative(task.path, path)) : path;
      let updated = body.replace(/\]\(([^()\n]+)\)/g, (match, destination) => {
        if (/^(?:[a-z]+:|#|\/)/i.test(destination)) return match;
        const [path, ...fragment] = destination.split('#');
        const old = resolve(dirname(file), path);
        if (!existsSync(old) || (moved(old) === old && moved(file) === file)) return match;
        return '](' + relative(dirname(moved(file)), moved(old)) + (fragment.length ? '#' + fragment.join('#') : '') + ')';
      });
      if (file === navigation && !updated.includes('](archive/' + task.name + '/index.md)')) {
        updated = updated.trimEnd() + '\n\n- [历史归档 · ' + task.name + '](archive/' + task.name + '/index.md)\n';
      }
      if (updated !== body) changes.push({ file: moved(file), body, updated });
    }
    renameSync(task.path, target);
    const applied = [];
    try {
      for (const change of changes) {
        write(change.file, change.updated);
        applied.push(change);
      }
    } catch (error) {
      for (const change of applied.reverse()) write(change.file, change.body);
      renameSync(target, task.path);
      throw error;
    }
    return { ...task, path: target, archived: true };
  } finally {
    if (mutation) rmSync(lock);
  }
}

function* markdown(folder) {
  for (const item of readdirSync(folder, { withFileTypes: true })) {
    const path = join(folder, item.name);
    if (item.name.startsWith('.')) continue;
    if (item.isDirectory()) yield* markdown(path);
    else if (item.isFile() && basename(path).endsWith('.md')) yield path;
  }
}

try {
  const result = await main();
  if (result && result.__format) {
    if (result.__format === 'text') console.log(formatReportText(result.data));
    else console.log(JSON.stringify(result.data, null, 2));
    if (result.__invalid) process.exitCode = 1;
  } else {
    console.log(JSON.stringify(result, null, 2));
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
