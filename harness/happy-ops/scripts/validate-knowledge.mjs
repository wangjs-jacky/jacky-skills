import { readFile, readdir, lstat, realpath } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const defaultRoot = fileURLToPath(new URL('..', import.meta.url));
const sections = ['目标', '前置条件与授权', '入口', '步骤与检查点', '成功标准', '失败模式与恢复', '验证证据'];
const validDate = (s) =>
    /^\d{4}-\d{2}-\d{2}$/.test(s) &&
    Number.isFinite(Date.parse(s)) &&
    new Date(s).toISOString().slice(0, 10) === s;
function fields(text, label, errors) {
    const result = {};
    for (const m of text.split(/^## /m)[0].matchAll(/^- ([a-z_]+): (.+)$/gm)) {
        if (Object.hasOwn(result, m[1])) errors.push(`重复字段：${label} ${m[1]}`);
        result[m[1]] = m[2].trim();
    }
    return result;
}
function checkSections(text, names, label, errors) {
    let previous = -1;
    for (const name of names) {
        const marker = `## ${name}\n`,
            offset = text.indexOf(marker);
        if (offset < 0 || offset <= previous) errors.push(`缺失或乱序章节：${label} ${name}`);
        else if (
            !text
                .slice(offset + marker.length)
                .split(/^## /m)[0]
                .trim()
        )
            errors.push(`空章节：${label} ${name}`);
        previous = offset;
    }
}

export async function validateKnowledge(directory = defaultRoot) {
    const root = await realpath(directory),
        errors = [],
        contents = new Map(),
        graph = new Map();
    const exists = async (p) =>
        lstat(p).then(
            () => true,
            (e) => {
                if (e.code === 'ENOENT') return false;
                throw e;
            },
        );
    const inside = (p) => p === root || p.startsWith(root + path.sep);
    const local = path.join(root, 'local');
    const privatePath = (p) => p === local || p.startsWith(local + path.sep);
    async function walk(dir) {
        if (!(await exists(dir))) return [];
        const out = [];
        for (const e of await readdir(dir, { withFileTypes: true })) {
            const p = path.join(dir, e.name);
            if (e.isSymbolicLink()) errors.push(`知识目录不使用符号链接：${path.relative(root, p)}`);
            else if (e.isDirectory()) {
                if (e.name === 'local' && p !== local) {
                    errors.push(`私有资料只能放在根 local：${path.relative(root, p)}`);
                    continue;
                }
                out.push(...(await walk(p)));
            } else out.push(p);
        }
        return out;
    }
    const all = await walk(root);
    const retired =
        /^(?:experience\.local\.md|references\/release-(?:cli|ota|server|web)\.md|references\/systems\/[^/]+\/operations\/index\.md|local\/(?:migration\.json|operation-migration\.json|topics(?:\/|$)|history(?:\/|$)|archive(?:\/|$))|scripts\/ensure-local\.mjs)$/;
    for (const p of all) {
        const rel = path.relative(root, p);
        if (retired.test(rel) || /^local\/(?:topics|history|archive)\//.test(rel))
            errors.push(`不再使用兼容入口或迁移目录：${rel}`);
        if (!privatePath(p) && /\.local\.[^/]+$/.test(rel)) errors.push(`私有资料只能放在根 local：${rel}`);
        if (rel.startsWith('references/') && !p.endsWith('.md'))
            errors.push(`references 只保存 Markdown 知识，任务数据或附件须归入根 local：${rel}`);
    }
    const shared = [
        path.join(root, 'SKILL.md'),
        path.join(root, 'index.md'),
        ...all.filter((p) => p.startsWith(path.join(root, 'references') + path.sep) && p.endsWith('.md')),
    ];
    const privateFiles = all.filter(privatePath);
    const navigation = privateFiles.filter((p) => {
        const rel = path.relative(local, p);
        return rel === 'index.md' || /^systems\/[^/]+\/(?:environment\.md|operations\/[^/]+\.md)$/.test(rel);
    });
    if (privateFiles.length && !(await exists(path.join(local, 'index.md'))))
        errors.push('本机资料缺少根 local/index.md 入口');
    for (const p of [...shared, ...navigation]) {
        const label = path.relative(root, p);
        if (!(await exists(p))) {
            errors.push(`缺失入口：${label}`);
            continue;
        }
        const text = await readFile(p, 'utf8');
        contents.set(p, text);
        if (
            !privatePath(p) &&
            /\/(?:Users|home|Volumes|root)\/[^\s/]+|\b(?:\d{1,3}\.){3}\d{1,3}\b|-----BEGIN [A-Z ]*PRIVATE KEY-----|\bAKIA[0-9A-Z]{16}\b/.test(
                text,
            )
        )
            errors.push(`公开文档含疑似私有值：${label}`);
        const edges = [];
        for (const m of text.matchAll(/\[[^\]\n]*\]\(([^)]+)\)/g)) {
            const href = m[1].trim().replace(/^<|>$/g, '');
            if (/^[a-z][a-z\d+.-]*:/i.test(href) || href.startsWith('#')) continue;
            // 本机档案允许引用其他领域的权威文件；不读取其正文或把它纳入本库。
            if (privatePath(p) && href.startsWith('/') && !inside(href)) continue;
            let target;
            try {
                target = path.resolve(path.dirname(p), decodeURIComponent(href.split('#')[0]));
                if (!inside(target)) throw Error();
            } catch {
                errors.push(`无效文件链接：${label}`);
                continue;
            }
            const present = await exists(target);
            // 可分享的方法允许尚未在该机器建立的私有实例；本机导航中已登记的链接必须存在。
            if (!present && !privatePath(p) && privatePath(target)) continue;
            if (!present) {
                errors.push(`断链：${label} → ${path.relative(root, target)}`);
                continue;
            }
            if (!inside(await realpath(target))) {
                errors.push(`链接逃逸：${label}`);
                continue;
            }
            edges.push(target);
        }
        graph.set(p, edges);
    }
    // 任务间允许相互引用。仅连接确实存在的库内目标，不把历史示例或外部证据当作现行导航验证。
    const recordRoot = path.join(local, 'records');
    for (const p of privateFiles.filter((p) => p.startsWith(recordRoot + path.sep) && p.endsWith('.md'))) {
        const text = await readFile(p, 'utf8');
        const edges = [];
        for (const m of text.matchAll(/\[[^\]\n]*\]\(([^)]+)\)/g)) {
            const href = m[1].trim().replace(/^<|>$/g, '');
            if (/^[a-z][a-z\d+.-]*:/i.test(href) || href.startsWith('#')) continue;
            try {
                const target = path.resolve(path.dirname(p), decodeURIComponent(href.split('#')[0]));
                if (inside(target) && (await exists(target)) && inside(await realpath(target)))
                    edges.push(target);
            } catch {
                // 旧记录中的示例链接不扩大校验范围。
            }
        }
        graph.set(p, edges);
    }
    const reachable = new Set();
    function visit(p) {
        if (reachable.has(p)) return;
        reachable.add(p);
        for (const n of graph.get(p) ?? []) visit(n);
    }
    visit(path.join(root, 'SKILL.md'));
    for (const p of shared)
        if (!reachable.has(p)) errors.push(`公开文档未从入口可达：${path.relative(root, p)}`);
    for (const p of navigation)
        if (!reachable.has(p)) errors.push(`私有导航未从入口可达：${path.relative(root, p)}`);
    const systemRoot = path.join(root, 'references/systems'),
        catalog = path.join(systemRoot, 'index.md'),
        systems = new Map(),
        operations = new Map();
    if (!contents.has(catalog)) errors.push('缺失系统目录：references/systems/index.md');
    for (const p of shared) {
        const rel = path.relative(systemRoot, p),
            sm = /^([a-z0-9]+(?:-[a-z0-9]+)*)\/index\.md$/.exec(rel),
            om = /^([a-z0-9]+(?:-[a-z0-9]+)*)\/operations\/([a-z0-9]+(?:-[a-z0-9]+)*)\.md$/.exec(rel);
        const text = contents.get(p) ?? '',
            label = path.relative(root, p);
        if (sm) {
            const d = fields(text, label, errors);
            if (d.system !== sm[1] || !d.aliases) errors.push(`系统身份或别名缺失：${label}`);
            checkSections(text, ['系统共识', '操作目录', '共性陷阱', '本机环境'], label, errors);
            if (!graph.get(catalog)?.includes(p)) errors.push(`系统未登记：${label}`);
            systems.set(sm[1], p);
        } else if (om) {
            const d = fields(text, label, errors);
            if (d.system !== om[1] || d.operation !== om[2]) errors.push(`操作身份不匹配：${label}`);
            if (!['verified', 'historical', 'pending', 'superseded'].includes(d.status))
                errors.push(`无效操作状态：${label}`);
            if (!['low', 'medium', 'high'].includes(d.risk) || !d.scope)
                errors.push(`缺失风险或验证范围：${label}`);
            if (d.last_verified !== 'none' && !validDate(d.last_verified ?? ''))
                errors.push(`无效验证日期：${label}`);
            if (d.status === 'verified' && !validDate(d.last_verified ?? ''))
                errors.push(`已验证操作缺少成功日期：${label}`);
            checkSections(text, sections, label, errors);
            if (!/\[[^\]]+\]\([^)]+\)/.test(text.split('## 验证证据\n')[1] ?? ''))
                errors.push(`操作缺少证据链接：${label}`);
            operations.set(`${om[1]}/${om[2]}`, { file: p, data: d });
        } else if (!rel.startsWith('..') && rel !== 'index.md')
            errors.push(`系统目录中存在不符合约定的文档：${label}`);
    }
    const replacements = new Map();
    for (const [key, { file, data }] of operations) {
        const [slug, op] = key.split('/'),
            system = systems.get(slug),
            label = path.relative(root, file);
        if (!system) errors.push(`操作无所属系统：${label}`);
        const rows = (contents.get(system) ?? '')
                .split('\n')
                .filter((l) => l.includes(`](operations/${op}.md)`)),
            cells = rows[0]?.split('|').map((s) => s.trim()) ?? [];
        if (rows.length !== 1 || cells[3] !== data.status || cells[4] !== data.last_verified)
            errors.push(`操作索引状态/日期不一致或登记缺失：${path.relative(root, system ?? file)} ${key}`);
        const evidence = path.join(local, 'systems', slug, 'operations', op + '.md');
        if (contents.has(evidence)) {
            if (!graph.get(file)?.includes(evidence)) errors.push(`操作缺少私有证据入口：${label}`);
            if (!graph.get(evidence)?.includes(file))
                errors.push(`私有证据未引用所属操作：${path.relative(root, evidence)}`);
        }
        if (data.status === 'superseded') {
            const link = /\[[^\]]+\]\(([^)]+)\)/.exec(data.replacement ?? ''),
                next = link && path.resolve(path.dirname(file), link[1]);
            if (!next || next === file || ![...operations.values()].some((o) => o.file === next))
                errors.push(`替代操作无效：${label}`);
            else replacements.set(file, next);
        }
    }
    for (const start of replacements.keys()) {
        let p = start;
        const seen = new Set();
        while (replacements.has(p)) {
            if (seen.has(p)) {
                errors.push(`操作替代关系成环：${path.relative(root, start)}`);
                break;
            }
            seen.add(p);
            p = replacements.get(p);
        }
    }
    // 记录正文和附件可能包含历史命令、示例和外部证据；这里只检查其入口可达和私有边界。
    for (const p of privateFiles.filter((p) => p.endsWith('.md') && path.dirname(p) === recordRoot))
        if (!reachable.has(p)) errors.push(`任务记录缺少操作或环境入口：${path.relative(root, p)}`);
    const packages = new Set(
        privateFiles
            .filter((p) => p.startsWith(recordRoot + path.sep))
            .map((p) => path.relative(recordRoot, p).split(path.sep))
            .filter((parts) => parts.length > 1)
            .map((parts) => path.join(recordRoot, parts[0])),
    );
    for (const pkg of packages)
        if (![...reachable].some((p) => p === pkg || p.startsWith(pkg + path.sep)))
            errors.push(`任务记录目录缺少操作或环境入口：${path.relative(root, pkg)}`);
    if (privateFiles.length) {
        const ignoreFile = path.join(root, '.gitignore');
        const rules = (await exists(ignoreFile))
            ? (await readFile(ignoreFile, 'utf8'))
                  .split(/\r?\n/)
                  .map((s) => s.trim())
                  .filter((s) => s && !s.startsWith('#'))
            : [];
        if (!rules.includes('/local/')) errors.push('缺少明确的根 local 忽略规则：.gitignore 中须有 /local/');
        let inGit = false;
        try {
            inGit =
                execFileSync('git', ['rev-parse', '--is-inside-work-tree'], {
                    cwd: root,
                    encoding: 'utf8',
                    stdio: ['pipe', 'pipe', 'pipe'],
                }).trim() === 'true';
        } catch {
            // 直接复制的 Skill 不必创建 Git 仓库；其根忽略约定仍须明确、无歧义。
        }
        if (!inGit && rules.some((s) => s.startsWith('!')))
            errors.push('非 Git 安装的根 local 忽略规则不能包含未经核对的否定规则');
        if (inGit) {
            const names = privateFiles.map((p) => path.relative(root, p));
            let output = '';
            try {
                output = execFileSync('git', ['check-ignore', '--stdin', '-z'], {
                    cwd: root,
                    input: names.join('\0') + '\0',
                    encoding: 'utf8',
                    stdio: ['pipe', 'pipe', 'pipe'],
                });
            } catch (e) {
                if (e.status !== 1) errors.push('无法检查私有文件的 Git 忽略规则');
                output = e.stdout?.toString() ?? '';
            }
            const ignored = new Set(output.split('\0').filter(Boolean));
            for (const rel of names) if (!ignored.has(rel)) errors.push(`私有文件未被 Git 忽略：${rel}`);
        }
    }
    return {
        errors,
        sharedFiles: shared.length,
        privateFiles: privateFiles.length,
        systems: systems.size,
        operations: operations.size,
    };
}
if (
    process.argv[1] &&
    (await realpath(process.argv[1]).catch(() => null)) === fileURLToPath(import.meta.url)
) {
    try {
        const r = await validateKnowledge(process.argv[2] ?? defaultRoot);
        if (r.errors.length) {
            for (const e of r.errors) console.error(e);
            process.exitCode = 1;
        } else
            console.log(
                `知识校验通过：${r.systems} 个系统，${r.operations} 个操作；${r.sharedFiles} 份公开文档，${r.privateFiles} 份私有文件；单一 local、状态、索引、链接与私有忽略规则通过。`,
            );
    } catch (e) {
        console.error(`知识校验失败：${e.message}`);
        process.exitCode = 1;
    }
}
