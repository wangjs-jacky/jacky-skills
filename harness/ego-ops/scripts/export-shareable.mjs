#!/usr/bin/env node

import { constants } from 'node:fs';
import { createHash } from 'node:crypto';
import { lstat, mkdir, open, readdir, realpath, rm, writeFile } from 'node:fs/promises';
import { dirname, isAbsolute, join, parse, relative, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

// 列表就是分享边界；新增脚本或文档不会自动进入导出。
const CORE_FILES = [
    'LICENSE',
    '.gitignore',
    'SKILL.md',
    'ops-hooks.json',
    'agents/openai.yaml',
    'references/fast-regression.md',
    'references/global-agents-prompt.md',
    'references/hook-installation.md',
    'references/knowledge-schema.md',
    'references/portable-llm-prompt.md',
    'references/schemas/operation.md',
    'references/schemas/site-index.md',
    'references/sharing.md',
    'scripts/ensure-local.mjs',
    'scripts/export-shareable.mjs',
    'scripts/render-regression-video.mjs',
    'scripts/scaffold-operation.mjs',
    'scripts/validate-knowledge.mjs',
    'tests/export-shareable.test.mjs',
    'tests/knowledge-tools.test.mjs',
    'tests/scaffold-operation.test.mjs',
    'tests/validate-knowledge.test.mjs',
];
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/u;
const MACHINE_PATHS = [
    /\/(?:Users|Volumes|home|private|tmp|var|etc|opt|Applications|Library|root|mnt|media|srv|workspace|workspaces)(?:\/|\\)/u,
    /\b[A-Za-z]:[\\/]/u,
    /(?:file|vscode):\/\//iu,
    /(?:^|[\s`"'(<])~[\\/]/u,
    /\\\\[a-z0-9_.-]+\\[^\s\\]+/iu,
];
const PRIVATE_KNOWLEDGE = [
    ...MACHINE_PATHS,
    /(?:^|[\s`"'(<])\/(?!\/)[^\s`"'<>)]*/u,
    /\b(?:Authorization|Bearer|Token|API[\s_-]?Key|Client[\s_-]?Secret|private[\s_-]?key)\b/iu,
    /\b(?:password|passwd|secret|access[_-]?key|access[_-]?token|refresh[_-]?token|session[_-]?id)\b["'`]?\s*[:=：]\s*\S+/iu,
    /\bCookie\b(?:["'`]?\s*[:=：]\s*|\s+(?=[\w-]+=))\S+/iu,
    /[?&](?:token|sig|signature|key|x-amz-signature|x-amz-credential)=[^\s)]+/iu,
    /https?:\/\/[^\s/]+:[^\s/]+@/iu,
    /\b(?:sk-[a-z0-9_-]{12,}|eyJ[a-z0-9_-]+\.[a-z0-9_-]+\.[a-z0-9_-]+)\b/iu,
    /\b[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+\b/iu,
    /\b(?:localhost|127\.\d+\.\d+\.\d+|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(?:1[6-9]|2\d|3[01])\.\d+\.\d+)\b/iu,
    /experience\.local\.md|\.local\.[a-z0-9]+/iu,
    /(?:^|[\\/])(?:local|tasks?|artifacts?|evidence|screenshots?|recordings?|captures?|receipts?|proofs?|sessions?|\.ego|\.codex|\.claude)(?:[\\/]|$)/imu,
    /\.(?:png|jpe?g|webp|gif|mp4|mov|wav|mp3|pdf|log|har|json|zip)(?=[?#)\s`"'<>]|$)/iu,
];

function fail(message) {
    throw new Error(message);
}

function parseArgs(argv) {
    const options = { mode: 'core', sites: [] };
    const seen = new Set();
    for (let index = 0; index < argv.length; index += 1) {
        const argument = argv[index];
        if (argument === '--help' || argument === '-h') return { help: true };
        if (!['--target', '--mode', '--site'].includes(argument)) fail('仅支持 --target、--mode 与 --site 参数');
        const value = argv[++index];
        if (!value || value.startsWith('--')) fail('参数缺少值');
        const key = argument.slice(2);
        if (key !== 'site' && seen.has(key)) fail('target 与 mode 参数不可重复');
        seen.add(key);
        if (key === 'site') {
            if (!SLUG.test(value) || value.length > 80) fail('site 必须是安全的英文 kebab-case slug');
            if (options.sites.includes(value)) fail('site 名单不能重复');
            options.sites.push(value);
        } else options[key] = value;
    }
    if (!options.target || !isAbsolute(options.target)) fail('target 必须是绝对路径，且目标尚不存在');
    if (!['core', 'curated'].includes(options.mode)) fail('mode 只能为 core 或 curated');
    if (options.mode === 'core' && options.sites.length) fail('core 不接受 site 名单');
    if (options.mode === 'curated' && !options.sites.length) fail('curated 必须显式提供至少一个 --site；没有全量默认');
    return { ...options, target: resolve(options.target), sites: options.sites.sort() };
}

function within(root, path) {
    const rel = relative(root, path);
    return !rel || (rel !== '..' && !rel.startsWith(`..${sep}`) && !isAbsolute(rel));
}

async function assertPlainPath(root, path) {
    if (!within(root, path)) fail('路径超出允许范围');
    let cursor = root;
    for (const segment of relative(root, path).split(sep).filter(Boolean)) {
        cursor = join(cursor, segment);
        const info = await lstat(cursor);
        if (info.isSymbolicLink()) fail('拒绝经过来源子项或目标父级的符号链接');
    }
    if (!within(root, await realpath(path))) fail('拒绝符号链接逃逸');
}

async function checkTarget(sourceRoot, target) {
    if (within(sourceRoot, target) || within(target, sourceRoot)) fail('来源与目标不能重叠');
    try {
        await lstat(target);
        fail('目标已存在；空目录、文件与符号链接都不能覆盖');
    } catch (error) {
        if (error.code !== 'ENOENT') throw error;
    }
    const parent = dirname(target);
    await assertPlainPath(parse(parent).root, parent);
    if (!(await lstat(parent)).isDirectory()) fail('目标父级必须是已经存在的真实目录');
}

async function readSafeFile(sourceRoot, path) {
    const absolute = join(sourceRoot, path);
    await assertPlainPath(sourceRoot, absolute);
    const handle = await open(absolute, constants.O_RDONLY | constants.O_NOFOLLOW);
    try {
        const info = await handle.stat();
        if (!info.isFile()) fail('白名单条目必须是普通文件');
        return { content: await handle.readFile(), mode: info.mode & 0o777 };
    } finally {
        await handle.close();
    }
}

function screen(content, patterns, path) {
    if (patterns.some((pattern) => pattern.test(content))) {
        // 只指出安全的相对文件名，不回显匹配值或本机路径。
        fail(`分享前须筛选并脱敏：${path}`);
    }
}

function tableCell(value) {
    return String(value).replaceAll('|', '\\|').replace(/[\r\n]+/gu, ' ');
}

function rootIndex(mode, metadata) {
    const date = mode === 'curated'
        ? metadata.map((data) => data.updated).sort().at(-1)
        : new Date().toISOString().slice(0, 10);
    const notice = mode === 'core'
        ? '此核心包没有旧站点经验。updated 仅表示空索引生成日期，不是操作验证日期；先按 ego-browser 真实操作并观察成功，再由 Agent 沉淀本站点知识。'
        : '仅包含本次显式选中的站点；最近验证日期沿用来源，不代表打包时重新执行或验证。';
    const rows = metadata.map((data) => `| [${data.site}](${data.site}/index.md) | ${tableCell(data.domains.join('、'))} | ${tableCell(data.aliases.join('、') || '无')} | ${data.updated} | [站点索引](${data.site}/index.md) |`);
    return `---\nformat: ego-site-index\nupdated: ${date}\n---\n\n# 站点索引\n\n${notice}\n\n| 站点 | 域名 | 别名 | 最近验证 | 参考文档 |\n|---|---|---|---|---|\n${rows.length ? `${rows.join('\n')}\n` : ''}`;
}

async function collectFiles(sourceRoot, options) {
    const plan = new Map();
    for (const path of CORE_FILES) {
        const file = await readSafeFile(sourceRoot, path);
        screen(file.content.toString('utf8'), MACHINE_PATHS, path);
        plan.set(path, file);
    }
    // 先验证依赖的真实路径，再加载；不会经符号链接执行外部脚本。
    const { parseFrontmatter, validateKnowledge } = await import(pathToFileURL(join(sourceRoot, 'scripts/validate-knowledge.mjs')).href);
    const metadata = [];
    for (const site of options.sites) {
        const prefix = `references/sites/${site}`;
        const siteFile = await readSafeFile(sourceRoot, `${prefix}/index.md`);
        screen(siteFile.content.toString('utf8'), PRIVATE_KNOWLEDGE, `${prefix}/index.md`);
        let data;
        try {
            data = parseFrontmatter(siteFile.content.toString('utf8')).data;
        } catch {
            fail(`站点索引格式无效：${prefix}/index.md`);
        }
        if (data.site !== site || !Array.isArray(data.domains) || !Array.isArray(data.aliases)
            || !/^\d{4}-\d{2}-\d{2}$/u.test(data.updated)) fail(`站点元数据不完整：${prefix}/index.md`);
        metadata.push(data);
        plan.set(`${prefix}/index.md`, siteFile);
        const operations = join(sourceRoot, prefix, 'operations');
        await assertPlainPath(sourceRoot, operations);
        for (const entry of await readdir(operations, { withFileTypes: true })) {
            // 只接收一个 operation 对应的 Markdown；其他目录、导航与证据不进入包。
            if (entry.name === 'index.md' || !entry.name.endsWith('.md') || !SLUG.test(entry.name.slice(0, -3))) continue;
            const path = `${prefix}/operations/${entry.name}`;
            const file = await readSafeFile(sourceRoot, path);
            screen(file.content.toString('utf8'), PRIVATE_KNOWLEDGE, path);
            plan.set(path, file);
        }
    }
    plan.set('references/sites/index.md', { content: Buffer.from(rootIndex(options.mode, metadata)), mode: 0o644 });
    return { plan, validateKnowledge };
}

async function exportShareable(options) {
    const sourceRoot = await realpath(resolve(dirname(fileURLToPath(import.meta.url)), '..'));
    await checkTarget(sourceRoot, options.target);
    const { plan, validateKnowledge } = await collectFiles(sourceRoot, options);
    // 重新核对父目录，mkdir 的独占创建确保不覆盖后来出现的目标。
    await checkTarget(sourceRoot, options.target);
    let created = false;
    try {
        await mkdir(options.target);
        created = true;
        for (const [path, file] of plan) {
            const destination = join(options.target, path);
            await mkdir(dirname(destination), { recursive: true });
            await writeFile(destination, file.content, { flag: 'wx', mode: file.mode });
        }
        const validation = await validateKnowledge(options.target);
        if (validation.issues.length) fail(`导出知识校验未通过（${validation.issues.length} 项）；请先在隔离副本中检查并脱敏`);
        const manifest = {
            format: 'ego-ops-shareable-v1',
            mode: options.mode,
            sites: options.sites,
            externalDependencies: ['ego-browser'],
            files: [...plan.keys()].sort().map((path) => ({
                path,
                sha256: createHash('sha256').update(plan.get(path).content).digest('hex'),
            })),
        };
        await writeFile(join(options.target, 'shareable-manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`, { flag: 'wx' });
        return manifest;
    } catch (error) {
        if (created) await rm(options.target, { recursive: true, force: true });
        throw error;
    }
}

export { exportShareable, parseArgs };

const scriptPath = await realpath(fileURLToPath(import.meta.url));
if (process.argv[1] && await realpath(process.argv[1]).catch(() => null) === scriptPath) {
    try {
        const options = parseArgs(process.argv.slice(2));
        if (options.help) {
            console.log('用法：node scripts/export-shareable.mjs --target <绝对新路径> [--mode core|curated] [--site <slug> ...]；默认 core，curated 必须显式选择站点。目标父目录须已存在且不得经过符号链接。');
        } else {
            const manifest = await exportShareable(options);
            console.log(`已导出 ${manifest.mode} 包：${manifest.files.length} 个文件、${manifest.sites.length} 个站点；ego-browser 仍须单独安装。`);
        }
    } catch (error) {
        console.error(`导出失败：${error.code ? `文件操作未完成（${error.code}）；检查来源白名单及目标真实父目录` : error.message}`);
        process.exitCode = 1;
    }
}
