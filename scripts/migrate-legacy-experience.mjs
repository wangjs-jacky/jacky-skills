import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const RUN = 'experience-migration-20261204';
const hash = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
const rel = (from, to) => path.relative(from, to).split(path.sep).join('/');

// Keep byte ranges so the archive and every extracted unit can be checked
// against the original, including CRLF, fenced examples and multibyte text.
export function splitRecords(bytes) {
  const lines = bytes.toString('utf8').match(/[^\n]*\n|[^\n]+$/g) || [];
  const boundaries = [0];
  let offset = 0;
  let fence = null;
  const headings = [];
  const bullets = [];
  let hasSections = false;
  for (const line of lines) {
    const mark = line.match(/^\s{0,3}(`{3,}|~{3,})/);
    if (mark) {
      if (!fence) fence = mark[1];
      else if (mark[1][0] === fence[0] && mark[1].length >= fence.length) fence = null;
    } else if (!fence && offset > 0) {
      if (/^#{1,3}\s/.test(line)) {
        headings.push(offset);
        if (/^#{2,3}\s/.test(line)) hasSections = true;
      }
      else if (/^[-*] /.test(line)) bullets.push(offset);
    }
    offset += Buffer.byteLength(line);
  }
  // Narrative lessons stay together with their evidence and acceptance
  // bullets. Flat legacy instance indices instead use one top-level item.
  const sections = [0, ...headings, bytes.length];
  if (!hasSections) boundaries.push(...[...headings, ...bullets].sort((a, b) => a - b));
  else for (let i = 0; i < sections.length - 1; i++) {
    if (sections[i]) boundaries.push(sections[i]);
    const sectionHeader = bytes.subarray(sections[i], Math.min(sections[i] + 100, sections[i + 1])).toString('utf8');
    if (!/^#{2,3}\s/.test(sectionHeader) || sections[i + 1] - sections[i] > 24000) {
      boundaries.push(...bullets.filter(x => x > sections[i] && x < sections[i + 1]));
    }
  }
  boundaries.push(bytes.length);
  return boundaries.slice(0, -1).map((start, i) => ({
    start, end: boundaries[i + 1], body: bytes.subarray(start, boundaries[i + 1]),
  })).filter(x => x.body.length);
}

function topic(text, source) {
  // Host inventories often mention projects they serve. Their retrieval key
  // remains the host/connection, regardless of those project names.
  if (source.includes('ssh-connect/')) return 'environment';
  const route = text.match(/references\/(?:platforms|capabilities|sites|systems|scenarios|models)\/([a-z0-9-]+)/);
  if (route) return route[1];
  if (/Android|APK|OTA|Gradle|安卓/i.test(text)) return 'android';
  if (/Paws|Happy|happy-/i.test(text)) return 'paws';
  if (/Ego|浏览器|Playwright|E2E/i.test(text)) return 'browser';
  if (/Codex|Skill|插件|技能|OPS/i.test(text)) return 'skills';
  if (/GitHub|npm|发布|推送|合并/i.test(text)) return 'release';
  if (/SSH|主机|代理|Mac|远端|磁盘/i.test(text)) return 'environment';
  return 'general';
}

function title(text) {
  return (text.split('\n').find(x => x.trim()) || '历史记录')
    .replace(/^#+\s*|^[-*]\s*/g, '').replace(/[`\[\]<>|]/g, '').slice(0, 90);
}

function rebaseLinks(text, from, to, sourcePath, archive, sourceMap) {
  const convert = target => {
    if (/^(?:[a-z][a-z0-9+.-]*:|\/|#)/i.test(target)) return target;
    const m = target.match(/^([^#?]*)(.*)$/);
    const dest = path.resolve(from, m[1]);
    return rel(to, dest === sourcePath ? archive : sourceMap[dest] || dest) + m[2];
  };
  // Keep fenced code literal; paths in code remain relative to source-root.
  let fence = null;
  return text.split(/(?<=\n)/).map(line => {
    const mark = line.match(/^\s{0,3}(`{3,}|~{3,})/);
    if (mark) {
      if (!fence) fence = mark[1];
      else if (mark[1][0] === fence[0] && mark[1].length >= fence.length) fence = null;
      return line;
    }
    if (fence) return line;
    return line.replace(/(\]\()(?:<([^>\n]+)>|([^\s)]+))((?:\s+["'][^\n]*["'])?\))/g,
      (_, a, angle, bare, c) => a + (angle ? '<' + convert(angle) + '>' : convert(bare)) + c)
      .replace(/^(\s*\[[^\]]+\]:\s*)(?:<([^>]+)>|(\S+))/,
        (_, a, angle, bare) => a + (angle ? '<' + convert(angle) + '>' : convert(bare)));
  }).join('');
}

function assertOwnedPath(root, file) {
  const relative = path.relative(root, file);
  if (relative.startsWith('..' + path.sep) || relative === '..' || path.isAbsolute(relative)) throw new Error('Output escapes root');
  let current = root;
  for (const part of relative.split(path.sep)) {
    current = path.join(current, part);
    try {
      if (fs.lstatSync(current).isSymbolicLink()) throw new Error(`Refusing symbolic path: ${current}`);
    } catch (error) { if (error.code !== 'ENOENT') throw error; }
  }
}

function writeNew(root, file, bytes) {
  assertOwnedPath(root, file);
  fs.mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 });
  assertOwnedPath(root, file);
  if (fs.existsSync(file)) {
    if (!fs.readFileSync(file).equals(Buffer.from(bytes))) throw new Error(`Refusing to overwrite: ${file}`);
    return;
  }
  fs.writeFileSync(file, bytes, { flag: 'wx', mode: 0o600 });
}

export function migrate({ root, source, apply = false, sourceMap = {} }) {
  root = fs.realpathSync(root);
  const sourcePath = path.resolve(root, source);
  if (!sourcePath.startsWith(root + path.sep) || path.basename(sourcePath) !== 'experience.local.md') {
    throw new Error('Source must be an experience.local.md inside root');
  }
  if (fs.lstatSync(sourcePath).isSymbolicLink()) throw new Error('Migrate the authoritative source, not its alias');
  assertOwnedPath(root, sourcePath);
  if (!fs.realpathSync(sourcePath).startsWith(root + path.sep)) throw new Error('Source resolves outside root');
  const original = fs.readFileSync(sourcePath);
  const units = splitRecords(original);
  if (!Buffer.concat(units.map(x => x.body)).equals(original)) throw new Error('Lossy split');
  const skillRoot = path.dirname(sourcePath);
  const local = path.join(skillRoot, 'local');
  assertOwnedPath(root, local);
  if (fs.existsSync(local) && !fs.realpathSync(local).startsWith(root + path.sep)) throw new Error('Local resolves outside root');
  const archive = path.join(root, 'local', RUN + '-v1', 'sources', rel(root, sourcePath));
  const output = [];
  const groups = new Map();
  let context = [];
  for (const unit of units) {
    const raw = unit.body.toString('utf8');
    const heading = raw.match(/^(#{1,3})\s+([^\r\n]+)/);
    if (heading) context = [...context.slice(0, heading[1].length - 1), heading[2]];
    const id = hash(unit.body).slice(0, 12) + '-' + unit.start;
    const record = path.join(local, 'records', RUN, id + '.md');
    const label = title(raw);
    const group = topic(raw, source);
    const body = `# ${label}\n\n- status: observed（仅验证迁移完整性，业务结论沿用原日期，执行前复核）\n- source: [原始归档](${rel(path.dirname(record), archive)})\n- source-root: \`${rel(path.dirname(record), skillRoot)}\`（原文代码路径以此为基准）\n- source-bytes: ${unit.start}..${unit.end}\n- source-sha256: ${hash(unit.body)}\n- context: ${context.join(' / ')}\n\n${rebaseLinks(raw, skillRoot, path.dirname(record), sourcePath, archive, sourceMap)}`;
    if (Buffer.byteLength(body) > 30000) throw new Error(`Unit exceeds reading budget: ${source}:${unit.start}`);
    output.push([record, body]);
    if (!groups.has(group)) groups.set(group, []);
    groups.get(group).push(`- [${label}](${rel(path.join(local, 'maps'), record)}) — observed；原条目日期与验证范围见正文。\n`);
  }
  const maps = [];
  for (const [group, entries] of groups) {
    // Group by existing route/domain first. Split unusually large maps only
    // to bound the first decision's navigation cost.
    let pages = [[]]; let size = 0;
    for (const entry of entries) {
      if (size + Buffer.byteLength(entry) > 10000) { pages.push([]); size = 0; }
      pages.at(-1).push(entry); size += Buffer.byteLength(entry);
    }
    pages.forEach((page, i) => {
      const name = `${RUN}-${group}${pages.length > 1 ? '-' + (i + 1) : ''}.md`;
      maps.push([path.join(local, 'maps', name), `# 历史记录：${group}${pages.length > 1 ? ' / ' + (i + 1) : ''}\n\n仅加载与当前任务相关的 1–3 条正文；首次正文合计 ≤32 KiB。迁移没有刷新业务验证日期。\n\n${page.join('')}`]);
    });
  }
  const indexPath = path.join(local, 'index.md');
  assertOwnedPath(root, indexPath);
  const existing = fs.existsSync(indexPath) ? fs.readFileSync(indexPath, 'utf8') : '# 本机经验导航\n';
  const marker = `<!-- ${RUN} -->`;
  const index = existing.includes(marker) ? existing : existing + `\n${marker}\n## 迁入的历史经验\n\n先选当前主题 map，再读 1–3 条相关正文；首次决策只读 1 个入口和 1 个 map，正文合计 ≤32 KiB。按当前现场复核，迁移日期不代表业务已重新验证。\n\n${maps.map(([file]) => `- [${path.basename(file, '.md').replace(RUN + '-', '')}](${rel(local, file)})\n`).join('')}\n原始归档仅用于恢复或溯源，不作为默认读取入口。\n`;
  const manifest = { source: rel(root, sourcePath), sha256: hash(original), bytes: original.length,
    archive: rel(root, archive), index: rel(root, indexPath), records: output.length, maps: maps.length };
  if (!apply) return manifest;
  for (const file of [archive, archive + '.json', ...output.map(x => x[0]), ...maps.map(x => x[0])]) assertOwnedPath(root, file);
  writeNew(root, archive, original);
  for (const [file, body] of [...output, ...maps]) writeNew(root, file, body);
  writeNew(root, archive + '.json', JSON.stringify(manifest, null, 2) + '\n');
  // Recheck before publishing the new index and retiring the old file.
  if (!fs.readFileSync(sourcePath).equals(original)) throw new Error('Source changed during migration');
  if ((fs.existsSync(indexPath) ? fs.readFileSync(indexPath, 'utf8') : '# 本机经验导航\n') !== existing) throw new Error('Index changed during migration');
  fs.mkdirSync(local, { recursive: true, mode: 0o700 });
  const temporary = indexPath + '.' + crypto.randomUUID() + '.tmp';
  assertOwnedPath(root, temporary);
  fs.writeFileSync(temporary, index, { flag: 'wx', mode: 0o600 });
  fs.renameSync(temporary, indexPath);
  if (!fs.readFileSync(sourcePath).equals(original)) throw new Error('Source changed before retirement');
  fs.unlinkSync(sourcePath);
  return manifest;
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const sources = args.filter(x => x !== '--apply');
  if (!sources.length) throw new Error('Usage: node scripts/migrate-legacy-experience.mjs [--apply] <relative source> ...');
  const root = fs.realpathSync(process.cwd());
  const sourceMap = Object.fromEntries(sources.map(s => [path.resolve(root, s), path.join(root, 'local', RUN + '-v1', 'sources', s)]));
  for (const source of sources) console.log(JSON.stringify(migrate({ root, source, sourceMap, apply: args.includes('--apply') })));
}
