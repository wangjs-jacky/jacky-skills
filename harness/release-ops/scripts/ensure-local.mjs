import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SKILL_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export function ensureLocal(directory, root = SKILL_ROOT) {
  if (!directory) throw new Error('用法：node scripts/ensure-local.mjs <相对Skill根目录的目录>');
  root = path.resolve(root);
  const scope = path.resolve(root, directory);
  if (scope !== root && !scope.startsWith(root + path.sep))
    throw new Error('目录须位于本Skill内，以便忽略规则覆盖local');

  fs.mkdirSync(scope, { recursive: true });
  const local = path.join(scope, 'local');
  fs.mkdirSync(local, { recursive: true });
  const index = path.join(scope, 'index.md');
  try {
    fs.writeFileSync(index, '# 操作索引\n\n本机记录位于同级 `local/`，按当前任务读取。\n', { flag: 'wx' });
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;
    if (!fs.statSync(index).isFile()) throw new Error('index.md已存在但不是文件');
  }

  const ignore = path.join(root, '.gitignore');
  const text = fs.existsSync(ignore) ? fs.readFileSync(ignore, 'utf8') : '';
  const rules = text.split(/\r?\n/).map(line => line.trim()).filter(line => line && !line.startsWith('#'));
  if (rules.at(-1) !== 'local/' && rules.at(-1) !== '**/local/')
    fs.appendFileSync(ignore, (text && !text.endsWith('\n') ? '\n' : '') + '**/local/\n');

  return { index: path.relative(root, index), local: path.relative(root, local), ignore: '.gitignore' };
}

if (process.argv[1] && fs.existsSync(process.argv[1]) && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    if (process.argv.length !== 3) throw new Error('用法：node scripts/ensure-local.mjs <相对Skill根目录的目录>');
    console.log(JSON.stringify(ensureLocal(process.argv[2]), null, 2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
