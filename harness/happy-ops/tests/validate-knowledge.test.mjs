import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { validateKnowledge } from '../scripts/validate-knowledge.mjs';

const row = '| 发布 | [deploy](operations/deploy.md) | historical | none |';
const systemText =
    '# Web\n\n- system: web\n- aliases: browser\n\n## 系统共识\n\n浏览器入口。\n\n## 操作目录\n\n' +
    row +
    '\n\n## 共性陷阱\n\n版本需核实。\n\n## 本机环境\n\n[环境](../../../local/systems/web/environment.md)';
const operationText =
    '# 发布\n\n- system: web\n- operation: deploy\n- status: historical\n- last_verified: none\n- risk: high\n- scope: 仅历史整理。\n\n' +
    ['目标', '前置条件与授权', '入口', '步骤与检查点', '成功标准', '失败模式与恢复']
        .map((n) => '## ' + n + '\n\n具体约定。\n\n')
        .join('') +
    '## 验证证据\n\n[证据](../../../../local/systems/web/operations/deploy.md)';
async function write(root, relative, text) {
    await mkdir(path.dirname(path.join(root, relative)), { recursive: true });
    await writeFile(path.join(root, relative), text);
}
async function fixture(t) {
    const root = await mkdtemp(path.join(tmpdir(), 'happy-ops-knowledge-'));
    t.after(() => rm(root, { recursive: true, force: true }));
    execFileSync('git', ['init', '--quiet', root]);
    await write(root, 'SKILL.md', '[索引](index.md)\n[本机](local/index.md)');
    await write(root, 'index.md', '[发布](references/release.md)\n[系统](references/systems/index.md)');
    await write(root, 'references/release.md', '# 发布\n通用方法。');
    await write(root, 'references/systems/index.md', '[Web](web/index.md)');
    await write(root, 'references/systems/web/index.md', systemText);
    await write(root, 'references/systems/web/operations/deploy.md', operationText);
    return root;
}
async function privateFixture(root) {
    await write(root, '.gitignore', '/local/\n');
    await write(root, 'local/index.md', '[Web](systems/web/environment.md)');
    await write(
        root,
        'local/systems/web/environment.md',
        '[系统](../../../references/systems/web/index.md)\n[操作](operations/deploy.md)',
    );
    await write(
        root,
        'local/systems/web/operations/deploy.md',
        '[公共操作](../../../../references/systems/web/operations/deploy.md)',
    );
}
const errors = async (root) => (await validateKnowledge(root)).errors.join('\n');

test('可分享安装没有任何私有文件也能通过', async (t) => {
    const root = await fixture(t);
    assert.deepEqual((await validateKnowledge(root)).errors, []);
});
test('本机只需环境和对应操作，私有目录不复制状态表', async (t) => {
    const root = await fixture(t);
    await privateFixture(root);
    assert.deepEqual((await validateKnowledge(root)).errors, []);
});
test('拒绝公共断链、孤立文档与越界链接', async (t) => {
    const root = await fixture(t);
    await write(root, 'references/release.md', '[缺失](missing.md)\n[越界](../../outside.md)');
    await write(root, 'references/orphan.md', '# 未路由');
    const text = await errors(root);
    assert.match(text, /断链/);
    assert.match(text, /未从入口可达/);
    assert.match(text, /无效文件链接/);
});
test('拒绝共享文件中的本机路径', async (t) => {
    const root = await fixture(t);
    await write(root, 'references/release.md', ['/', 'Users', '/', 'private-example', '/release'].join(''));
    assert.match(await errors(root), /疑似私有值/);
});
test('根 local 的报告和二进制附件都必须被 Git 忽略', async (t) => {
    const root = await fixture(t);
    await privateFixture(root);
    await write(
        root,
        'local/systems/web/operations/deploy.md',
        '[公共操作](../../../../references/systems/web/operations/deploy.md)\n[任务](../../../records/case.md)',
    );
    await write(root, 'local/records/case.md', '# 案例\n[截图](case/screenshot.png)');
    await write(root, 'local/records/case/screenshot.png', Buffer.from([137, 80, 78, 71]));
    let result = await validateKnowledge(root);
    assert.deepEqual(result.errors, []);
    assert.equal(result.privateFiles, 5);
    await write(root, '.gitignore', '');
    assert.match(await errors(root), /未被 Git 忽略/);
});
test('拒绝操作身份错配、无效日期和缺失验证范围', async (t) => {
    const root = await fixture(t);
    await write(
        root,
        'references/systems/web/operations/deploy.md',
        operationText
            .replace('operation: deploy', 'operation: wrong')
            .replace('last_verified: none', 'last_verified: 2026-02-30')
            .replace('- scope: 仅历史整理。', ''),
    );
    const text = await errors(root);
    assert.match(text, /操作身份不匹配/);
    assert.match(text, /无效验证日期/);
    assert.match(text, /缺失风险或验证范围/);
});
test('已验证操作需要成功日期，公共索引必须同步状态', async (t) => {
    const root = await fixture(t);
    await write(
        root,
        'references/systems/web/operations/deploy.md',
        operationText.replace('status: historical', 'status: verified'),
    );
    let text = await errors(root);
    assert.match(text, /已验证操作缺少成功日期/);
    assert.match(text, /操作索引状态\/日期不一致/);
    await write(
        root,
        'references/systems/web/operations/deploy.md',
        operationText
            .replace('status: historical', 'status: verified')
            .replace('last_verified: none', 'last_verified: 2026-10-03'),
    );
    await write(
        root,
        'references/systems/web/index.md',
        systemText.replace('| historical | none |', '| verified | 2026-10-03 |'),
    );
    assert.deepEqual((await validateKnowledge(root)).errors, []);
});
test('拒绝空成功标准或缺少证据链接', async (t) => {
    const root = await fixture(t);
    await write(
        root,
        'references/systems/web/operations/deploy.md',
        operationText
            .replace('## 成功标准\n\n具体约定。', '## 成功标准\n')
            .replace(/\[证据\]\([^)]+\)/, '尚无证据'),
    );
    const text = await errors(root);
    assert.match(text, /空章节/);
    assert.match(text, /操作缺少证据链接/);
});
test('本机已登记的操作和任务入口丢失不能静默通过', async (t) => {
    const root = await fixture(t);
    await privateFixture(root);
    await rm(path.join(root, 'local/systems/web/operations/deploy.md'));
    assert.match(await errors(root), /断链/);
});
test('替代操作不能指向自身', async (t) => {
    const root = await fixture(t);
    await write(
        root,
        'references/systems/web/operations/deploy.md',
        operationText.replace('status: historical', 'status: superseded\n- replacement: [替代](deploy.md)'),
    );
    assert.match(await errors(root), /替代操作无效/);
});
test('新版拒绝 references 中的私有 local，避免分享时混入任务资料', async (t) => {
    const root = await fixture(t);
    await write(root, 'references/systems/web/operations/local/report.md', '# 本机任务资料');
    assert.match(await errors(root), /私有资料只能放在根 local/);
});
test('旧兼容入口与迁移台账不能重新进入运行目录', async (t) => {
    const root = await fixture(t);
    await write(root, 'experience.local.md', '# 旧入口');
    await write(root, 'local/migration.json', '{}');
    const text = await errors(root);
    assert.match(text, /不再使用兼容入口或迁移目录/);
    assert.match(text, /私有资料只能放在根 local/);
});
test('孤立任务记录必须挂到对应操作或环境', async (t) => {
    const root = await fixture(t);
    await privateFixture(root);
    await write(root, 'local/records/orphan.md', '# 未登记');
    assert.match(await errors(root), /任务记录缺少操作或环境入口/);
});
test('任务正文可保留外部证据，校验不伪装为业务成功', async (t) => {
    const root = await fixture(t);
    await privateFixture(root);
    await write(
        root,
        'local/systems/web/operations/deploy.md',
        '[公共操作](../../../../references/systems/web/operations/deploy.md)\n[任务](../../../records/case.md)',
    );
    await write(root, 'local/records/case.md', '历史示例或外部证据：[产物](outside-original-task.md)');
    assert.deepEqual((await validateKnowledge(root)).errors, []);
});
test('通过安装符号链接运行 CLI 也必须真正执行校验', async (t) => {
    const root = await fixture(t);
    const install = await mkdtemp(path.join(tmpdir(), 'happy-ops-install-'));
    t.after(() => rm(install, { recursive: true, force: true }));
    const entry = path.join(install, 'check.mjs');
    await symlink(fileURLToPath(new URL('../scripts/validate-knowledge.mjs', import.meta.url)), entry);
    const text = execFileSync(process.execPath, [entry, root], { encoding: 'utf8' });
    assert.match(text, /知识校验通过/);
});

test('目录型任务也必须有入口，不能只检查 records 根层文件', async (t) => {
    const root = await fixture(t);
    await privateFixture(root);
    await write(root, 'local/records/lost-case/REPORT.md', '# 丢失的目录案例');
    await write(root, 'local/records/lost-case/screenshot.png', Buffer.from([137, 80, 78, 71]));
    assert.match(await errors(root), /任务记录目录缺少操作或环境入口/);
});

test('references 中的 JSON 和媒体不能绕过共享边界检查', async (t) => {
    const root = await fixture(t);
    await write(
        root,
        'references/ticket.json',
        JSON.stringify({ path: '/Volumes/CustomerSSD/private-note' }),
    );
    await write(root, 'references/screenshot.png', Buffer.from([137, 80, 78, 71]));
    assert.match(await errors(root), /references 只保存 Markdown 知识/);
});

test('共享文档也拒绝外盘绝对路径', async (t) => {
    const root = await fixture(t);
    await write(root, 'references/release.md', '/Volumes/CustomerSSD/private-customer-data');
    assert.match(await errors(root), /疑似私有值/);
});

test('共享安装在非 Git 目录首次写回也可检查根 local 忽略约定', async (t) => {
    const root = await fixture(t);
    await privateFixture(root);
    await rm(path.join(root, '.git'), { recursive: true });
    assert.deepEqual((await validateKnowledge(root)).errors, []);
    await write(root, '.gitignore', '');
    assert.match(await errors(root), /根 local 忽略规则/);
});

test('历史任务可链接到另一案例，导航可达性会继续传递', async (t) => {
    const root = await fixture(t);
    await privateFixture(root);
    await write(
        root,
        'local/systems/web/operations/deploy.md',
        '[公共操作](../../../../references/systems/web/operations/deploy.md)\n[任务](../../../records/case.md)',
    );
    await write(root, 'local/records/case.md', '[相关任务](related.md)');
    await write(root, 'local/records/related.md', '# 相关记录');
    assert.deepEqual((await validateKnowledge(root)).errors, []);
});
