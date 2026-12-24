import { existsSync, mkdirSync, closeSync, openSync, readFileSync, readdirSync, realpathSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { generateTaskId, scanTasks } from './task-id.mjs';
import { randomBytes } from 'node:crypto';
import { basename, dirname, join, relative, resolve, sep } from 'node:path';

const [command, workspace, selector, inputPath] = process.argv.slice(2);
const statuses = ['pending', 'running', 'review', 'done', 'blocked'];
const taskName = /^\d{2,}-[^/\\\r\n<>|?#()[\]]+$/u;
const read = path => readFileSync(path, 'utf8');

function entries(folder, archived) {
  if (!existsSync(folder)) return [];
  return readdirSync(folder, { withFileTypes: true })
    .filter(entry => entry.isDirectory() && taskName.test(entry.name))
    .map(entry => ({ name: entry.name, path: join(folder, entry.name), archived }))
    .filter(task => existsSync(join(task.path, 'index.md')))
    .map(task => {
      const index = read(join(task.path, 'index.md'));
      const frontmatter = index.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? '';
      return {
        ...task,
        id: frontmatter.match(/^task_id:\s*(GFT-[a-z0-9]{8})\s*$/m)?.[1],
        status: frontmatter.match(/^status:\s*(\w+)\s*$/m)?.[1],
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

async function main() {
  if (!['list', 'get', 'create', 'update', 'delete'].includes(command) || !workspace) {
    throw new Error('Usage: tasks.mjs list|get|create|update|delete <feature> [task name or GFT ID] [input.json]');
  }
  const root = realpathSync(workspace);
  const navigation = join(root, 'index.md');
  const active = join(root, 'tasks');
  const archive = join(root, 'archive');
  const projects = dirname(dirname(dirname(root)));
  const library = basename(dirname(root)) === 'features' && basename(projects) === 'projects'
    ? dirname(projects) : undefined;
  const lock = join(library ?? root, '.task-id.lock');
  if (!existsSync(navigation) || !existsSync(join(root, 'problem.md'))) throw new Error('Expected a Goal First feature');
  for (const folder of [active, archive]) {
    if (existsSync(folder) && realpathSync(folder) !== folder) throw new Error('Task folders must stay inside the feature');
  }

  const mutation = !['list', 'get'].includes(command);
  if (mutation) closeSync(openSync(lock, 'wx', 0o600));
  try {
    const tasks = [...entries(active, false), ...entries(archive, true)];
    if (command === 'list') return tasks;
    if (!selector) throw new Error('Provide a task name or GFT ID');
    const matches = tasks.filter(task => task.name === selector || task.id === selector);
    if (command !== 'create' && matches.length !== 1) throw new Error('Expected exactly one matching task');
    const task = matches[0];
    if (command === 'get') {
      return { ...task, index: read(join(task.path, 'index.md')), prompt: existsSync(join(task.path, 'PROMPT.md')) ? read(join(task.path, 'PROMPT.md')) : null };
    }
    const nav = read(navigation);
    if (command === 'create') {
      if (!taskName.test(selector ?? '') || matches.length) throw new Error('Expected a new NN-中文任务名');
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
      const index = ['---', 'status: pending', 'task_id: ' + id, '---', '', '# ' + label, '',
        '目标摘要：' + input.summary, '', '- [完整任务说明与执行依据](PROMPT.md)', ''].join('\n');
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
      let index = original;
      if (!Object.keys(input).length || Object.keys(input).some(key => !['status', 'summary', 'prompt'].includes(key))) {
        throw new Error('Update supports status, summary and prompt');
      }
      if (input.status !== undefined) {
        if (!statuses.includes(input.status) || !task.status) throw new Error('Invalid status');
        index = index.replace(/^---\r?\n[\s\S]*?\r?\n---/, header =>
          header.replace(/^status:.*$/m, 'status: ' + input.status));
      }
      if (input.summary !== undefined) {
        if (typeof input.summary !== 'string' || !input.summary.trim() || /[\r\n]/.test(input.summary)) throw new Error('Expected a one-line summary');
        const summary = '目标摘要：' + input.summary;
        if (/^目标摘要：/m.test(index)) index = index.replace(/^目标摘要：.*$/m, () => summary);
        else if (title(index)) index = index.replace(/^# .+$/m, heading => heading + '\n\n' + summary);
        else throw new Error('Task index has no heading');
      }
      if (input.prompt !== undefined && (typeof input.prompt !== 'string' || title(input.prompt) !== title(original) || /<[^>\n]+>/.test(input.prompt))) {
        throw new Error('Expected a complete prompt with the existing task heading');
      }
      write(indexPath, index);
      try {
        if (input.prompt !== undefined) write(join(task.path, 'PROMPT.md'), input.prompt);
      } catch (error) {
        write(indexPath, original);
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
  console.log(JSON.stringify(await main(), null, 2));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
