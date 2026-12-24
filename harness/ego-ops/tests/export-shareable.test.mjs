import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
    cpSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync,
    realpathSync, rmSync, symlinkSync, writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve, sep } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const SKILL_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

function run(script, args = []) {
    return spawnSync(process.execPath, [script, ...args], { encoding: 'utf8' });
}

function exportSkill(source, target, args = []) {
    return run(join(source, 'scripts/export-shareable.mjs'), ['--target', target, ...args]);
}

function write(root, path, value) {
    const target = join(root, path);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, value);
}

function files(root, prefix = '') {
    return readdirSync(join(root, prefix), { withFileTypes: true }).flatMap((entry) => {
        const path = prefix ? `${prefix}/${entry.name}` : entry.name;
        return entry.isDirectory() ? files(root, path) : [path];
    }).sort();
}

function snapshot(root) {
    return Object.fromEntries(files(root).map((path) => [path, readFileSync(join(root, path), 'utf8')]));
}

function fixture(t) {
    const sandbox = realpathSync(mkdtempSync(join(tmpdir(), 'ego-shareable-test-')));
    t.after(() => rmSync(sandbox, { recursive: true, force: true }));
    const source = join(sandbox, 'source');
    cpSync(SKILL_ROOT, source, {
        recursive: true,
        filter(path) {
            const rel = relative(SKILL_ROOT, path);
            if (!rel) return true;
            const parts = rel.split(sep);
            return !parts.includes('local') && !parts.some((part) => part.includes('.local.'))
                && !(parts[0] === 'references' && parts[1] === 'sites');
        },
    });
    return { sandbox, source, target: join(sandbox, 'export') };
}

function addSite(source, site, date = '2026-01-02') {
    const result = run(join(source, 'scripts/scaffold-operation.mjs'), [
        '--site', site, '--domain', `${site}.example.test`, '--alias', '演示站点',
        '--operation', 'inspect-entry', '--title', '检查入口', '--intent', '检查演示入口的可见状态',
        '--risk', 'low', '--date', date, '--entry', '从公开首页进入导航',
        '--step', '观察导航并打开目标入口后重新观察', '--checkpoint', '入口标题与目标一致',
        '--success', '目标页面标题可见', '--evidence', '测试夹具中的标题观察结果',
    ]);
    assert.equal(result.status, 0, result.stderr);
}

test('默认 core 导出空经验且保留独立脚手架、校验和再次导出能力', (t) => {
    const { sandbox, source, target } = fixture(t);
    addSite(source, 'private-demo');
    const privateValue = ['PRIVATE', 'PAYLOAD', '74a'].join('_');
    write(source, 'experience.local.md', privateValue);
    write(source, 'references/sites/private-demo/local/receipt.md', privateValue);
    write(source, 'scripts/not-a-core-tool.mjs', privateValue);
    write(source, 'references/not-a-core-document.md', privateValue);
    const before = snapshot(source);
    const result = exportSkill(source, target);
    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(snapshot(source), before, '导出不能修改来源');
    assert.deepEqual(readdirSync(join(target, 'references/sites')), ['index.md']);
    assert.equal(files(target).some((path) => path.split('/').includes('local') || /\.local\.|not-a-core/u.test(path)), false);
    const manifest = JSON.parse(readFileSync(join(target, 'shareable-manifest.json'), 'utf8'));
    assert.equal(manifest.mode, 'core');
    assert.deepEqual(manifest.sites, []);
    assert.deepEqual(manifest.files.map((entry) => entry.path), files(target).filter((path) => path !== 'shareable-manifest.json'));
    for (const entry of manifest.files) {
        assert.equal(entry.sha256, createHash('sha256').update(readFileSync(join(target, entry.path))).digest('hex'));
        assert.equal(entry.path.startsWith('/'), false);
        assert.equal(lstatSync(join(target, entry.path)).isSymbolicLink(), false);
    }
    assert.equal(JSON.stringify(manifest).includes(sandbox), false);
    for (const text of Object.values(snapshot(target))) {
        assert.equal(text.includes(privateValue), false);
        assert.equal(text.includes(source), false);
    }
    rmSync(source, { recursive: true });
    assert.equal(run(join(target, 'scripts/validate-knowledge.mjs')).status, 0);
    addSite(target, 'new-learning');
    assert.equal(run(join(target, 'scripts/validate-knowledge.mjs')).status, 0);
    const again = exportSkill(target, join(sandbox, 'again'));
    assert.equal(again.status, 0, again.stderr);
    assert.deepEqual(readdirSync(join(sandbox, 'again/references/sites')), ['index.md']);
});

test('core 保留可独立读取的 Hook 声明与安装入口，不携带运行时或私有日志', (t) => {
    const { source, target } = fixture(t);
    const privateValue = ['PRIVATE', 'HOOK', 'OBSERVATION', 'SENTINEL'].join('-');
    write(source, 'local/ops-runtime/events/private.jsonl', privateValue);
    write(source, 'runtime/ops-hook.mjs', privateValue);
    write(source, 'node_modules/j-skills/private.json', privateValue);
    const result = exportSkill(source, target);
    assert.equal(result.status, 0, result.stderr);
    rmSync(source, { recursive: true });
    const declaration = JSON.parse(readFileSync(join(target, 'ops-hooks.json'), 'utf8'));
    assert.equal(declaration.ops, 'ego-ops');
    assert.equal(declaration.version, 1);
    assert.ok(existsSync(resolve(target, declaration.requireRead)));
    const skill = readFileSync(join(target, 'SKILL.md'), 'utf8');
    const hookLink = [...skill.matchAll(/\[[^\]]+\]\(([^)]+)\)/gu)].find(([, href]) => href === 'references/hook-installation.md');
    assert.ok(hookLink, '安装说明必须可从接收方 SKILL.md 定位');
    assert.ok(readFileSync(resolve(target, hookLink[1]), 'utf8').length > 0);
    assert.equal(existsSync(join(target, 'runtime')), false);
    assert.equal(existsSync(join(target, 'node_modules')), false);
    assert.equal(files(target).some((file) => /ops-hook\.mjs|install-hooks\.mjs|\.jsonl$/u.test(file)), false);
    assert.equal(Object.values(snapshot(target)).some((text) => text.includes(privateValue)), false);
    assert.equal(run(join(target, 'scripts/validate-knowledge.mjs')).status, 0);
});

test('curated 仅导出显式站点，重建根索引并保留来源验证日期', (t) => {
    const { source, target } = fixture(t);
    addSite(source, 'selected-demo');
    addSite(source, 'unselected-demo', '2026-02-03');
    write(source, 'references/sites/selected-demo/local/receipt.md', 'PRIVATE_RECEIPT');
    write(source, 'references/sites/selected-demo/operations/screenshot.png', 'PRIVATE_SCREENSHOT');
    write(source, 'references/sites/selected-demo/operations/index.md', 'PRIVATE_LOCAL_NAVIGATION');
    const before = snapshot(join(source, 'references/sites'));
    const result = exportSkill(source, target, ['--mode', 'curated', '--site', 'selected-demo']);
    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(snapshot(join(source, 'references/sites')), before);
    assert.deepEqual(readdirSync(join(target, 'references/sites')).sort(), ['index.md', 'selected-demo']);
    assert.deepEqual(files(join(target, 'references/sites/selected-demo')), ['index.md', 'operations/inspect-entry.md']);
    const index = readFileSync(join(target, 'references/sites/index.md'), 'utf8');
    assert.match(index, /selected-demo\/index\.md/u);
    assert.doesNotMatch(index, /unselected-demo/u);
    assert.match(index, /2026-01-02/u);
    assert.equal(readFileSync(join(target, 'references/sites/selected-demo/index.md'), 'utf8'), before['selected-demo/index.md']);
    assert.equal(readFileSync(join(target, 'references/sites/selected-demo/operations/inspect-entry.md'), 'utf8'), before['selected-demo/operations/inspect-entry.md']);
    assert.equal(run(join(target, 'scripts/validate-knowledge.mjs')).status, 0);
});

test('导出包离开原仓库后全部既有测试仍可运行', (t) => {
    const { source, target } = fixture(t);
    const exported = exportSkill(source, target);
    assert.equal(exported.status, 0, exported.stderr);
    rmSync(source, { recursive: true });
    const env = { ...process.env };
    delete env.NODE_TEST_CONTEXT;
    const suite = spawnSync(process.execPath, [
        '--test', 'tests/scaffold-operation.test.mjs', 'tests/validate-knowledge.test.mjs',
        'tests/knowledge-tools.test.mjs',
    ], { cwd: target, encoding: 'utf8', env });
    assert.equal(suite.status, 0, `${suite.stdout}${suite.stderr}`);
    assert.match(suite.stdout, /脚手架生成可索引且可校验的 operation 知识/u);
});

test('模式与名单必须明确且目标必须是绝对新路径', (t) => {
    const { source, target } = fixture(t);
    for (const args of [
        ['--mode', 'curated'], ['--site', 'selected-demo'], ['--mode', 'everything'],
        ['--mode', 'curated', '--site', '../escape'], ['--target', target],
    ]) {
        const result = exportSkill(source, target, args);
        assert.notEqual(result.status, 0, `应拒绝：${args.join(' ')}`);
        assert.match(result.stderr, /导出失败/u);
        assert.equal(existsSync(target), false);
    }
    const relativeTarget = run(join(source, 'scripts/export-shareable.mjs'), ['--target', './relative-export']);
    assert.notEqual(relativeTarget.status, 0);
    assert.match(relativeTarget.stderr, /导出失败/u);
});

test('现有空目录、文件、符号链接及源目标重叠均不写入', (t) => {
    const { sandbox, source } = fixture(t);
    const empty = join(sandbox, 'empty');
    const file = join(sandbox, 'file');
    const link = join(sandbox, 'link');
    mkdirSync(empty);
    writeFileSync(file, 'KEEP');
    symlinkSync(empty, link);
    for (const target of [empty, file, link, source, join(source, 'nested-export'), sandbox]) {
        const result = exportSkill(source, target);
        assert.notEqual(result.status, 0);
        assert.match(result.stderr, /导出失败/u);
    }
    assert.deepEqual(readdirSync(empty), []);
    assert.equal(readFileSync(file, 'utf8'), 'KEEP');
    assert.equal(existsSync(join(source, 'nested-export')), false);
});

test('curated 拒绝机器路径、认证材料和任务证据引用且不回显内容', (t) => {
    const { source, target } = fixture(t);
    addSite(source, 'selected-demo');
    const operation = join(source, 'references/sites/selected-demo/operations/inspect-entry.md');
    const clean = readFileSync(operation, 'utf8');
    const unsafe = [
        join('/', 'Users', 'demo-person', 'private.txt'),
        'Bearer SENSITIVE_VALUE',
        'password=PRIVATE_SECRET',
        '[任务截图](screenshots/task-receipt.png)',
        '[本机导航](local/receipt.md)',
        '[任务证据](https://example.test/evidence/task-receipt.png)',
    ];
    for (const content of unsafe) {
        writeFileSync(operation, `${clean}\n${content}\n`);
        const result = exportSkill(source, target, ['--mode', 'curated', '--site', 'selected-demo']);
        assert.notEqual(result.status, 0, content);
        assert.match(result.stderr, /导出失败/u);
        assert.equal(existsSync(target), false);
        assert.equal(`${result.stdout}${result.stderr}`.includes(content), false, '错误不能回显私有值');
    }
});

test('curated 在链接依赖缺失或知识未通过校验时删除不完整导出', (t) => {
    const { source, target } = fixture(t);
    addSite(source, 'selected-demo');
    write(source, 'references/sites/selected-demo/operations/inspect-entry.md', '# 未完成的知识');
    const invalid = exportSkill(source, target, ['--mode', 'curated', '--site', 'selected-demo']);
    assert.notEqual(invalid.status, 0);
    assert.match(invalid.stderr, /导出失败/u);
    assert.equal(existsSync(target), false);
    addSite(source, 'other-demo');
    rmSync(join(source, 'references/sites/selected-demo'), { recursive: true });
    addSite(source, 'selected-demo');
    const index = join(source, 'references/sites/selected-demo/index.md');
    writeFileSync(index, `${readFileSync(index, 'utf8')}\n[其他站点](../other-demo/index.md)\n`);
    const missing = exportSkill(source, target, ['--mode', 'curated', '--site', 'selected-demo']);
    assert.notEqual(missing.status, 0);
    assert.match(missing.stderr, /导出失败/u);
    assert.equal(existsSync(target), false);
});

test('拒绝来源子项与目标父级的符号链接逃逸', (t) => {
    const { sandbox, source, target } = fixture(t);
    addSite(source, 'selected-demo');
    const operation = join(source, 'references/sites/selected-demo/operations/inspect-entry.md');
    const outside = join(sandbox, 'outside');
    mkdirSync(outside);
    const outsideFile = join(outside, 'private.md');
    writeFileSync(outsideFile, readFileSync(operation));
    rmSync(operation);
    symlinkSync(outsideFile, operation);
    const escapedSource = exportSkill(source, target, ['--mode', 'curated', '--site', 'selected-demo']);
    assert.notEqual(escapedSource.status, 0);
    assert.match(escapedSource.stderr, /导出失败/u);
    assert.equal(existsSync(target), false);
    const linkedParent = join(sandbox, 'linked-parent');
    symlinkSync(outside, linkedParent);
    const escapedTarget = exportSkill(source, join(linkedParent, 'new-export'));
    assert.notEqual(escapedTarget.status, 0);
    assert.match(escapedTarget.stderr, /导出失败/u);
    assert.equal(existsSync(join(outside, 'new-export')), false);
    const schema = join(source, 'references/schemas/operation.md');
    rmSync(schema);
    symlinkSync(outsideFile, schema);
    assert.notEqual(exportSkill(source, target).status, 0);
    assert.equal(existsSync(target), false);
});

test('通过符号链接 Skill 入口或脚本入口调用仍能找到真实来源', (t) => {
    const { sandbox, source, target } = fixture(t);
    const linkedSkill = join(sandbox, 'linked-skill');
    symlinkSync(source, linkedSkill);
    const fromSkill = exportSkill(linkedSkill, target);
    assert.equal(fromSkill.status, 0, fromSkill.stderr);
    const linkedScript = join(sandbox, 'export-via-link.mjs');
    symlinkSync(join(source, 'scripts/export-shareable.mjs'), linkedScript);
    const fromScript = run(linkedScript, ['--target', join(sandbox, 'via-script')]);
    assert.equal(fromScript.status, 0, fromScript.stderr);
    assert.ok(existsSync(join(sandbox, 'via-script/SKILL.md')));
});
