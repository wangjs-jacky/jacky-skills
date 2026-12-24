import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import test from 'node:test';

const script = fileURLToPath(new URL('../scripts/search.mjs', import.meta.url));
function search(...args) {
  const run = spawnSync(process.execPath, [script, ...args, '--json'], {encoding: 'utf8'});
  assert.equal(run.status, 0, run.stderr);
  return JSON.parse(run.stdout);
}

test('普通网络旋转加载能召回来源，并排除仅按 Thinking 评审的组件', () => {
  const {results} = search('--kind', 'source', '--state', 'network-loading', '--motion', 'spinning');
  assert.ok(results.some(r => r.source === 'uiball-ldrs'));
  assert.ok(!results.some(r => r.source === 'react-bits'));
  for (const r of results) {
    assert.ok(r.business_states.includes('network-loading'));
    assert.ok(r.motions.includes('spinning'));
  }
});

test('React Beats 检索兼容词召回 React Bits，并保留组件评审范围', () => {
  const {results} = search('--kind', 'source', '--query', 'React Beats', '--limit', '1');
  assert.equal(results[0]?.source, 'react-bits');
  assert.deepEqual(results[0].reviewed_components, ['Lattice Loader']);
  assert.deepEqual(results[0].component_states, ['working', 'done', 'error']);
  assert.equal(results[0].metadata_scope, 'reviewed-components');
});

test('独立加载指南能按业务状态找到，无需冒用已有 effect ID', () => {
  const {results} = search('--kind', 'guide', '--state', 'network-loading');
  const guide = results.find(r => r.guide === 'loading-feedback');
  assert.ok(guide);
  assert.ok(guide.sources.includes('uiball-ldrs'));
  assert.ok(guide.sources.includes('react-bits'));
  assert.deepEqual(guide.related_effects, []);
});

test('声明业务状态后，文字命中不能让语义不匹配的来源通过', () => {
  const {results} = search('--kind', 'source', '--state', 'ai-working', '--query', 'LDRS');
  assert.deepEqual(results, []);
});

test('元数据验证程度不能被当作业务状态筛选', () => {
  const run = spawnSync(process.execPath, [script, '--kind', 'source', '--state', 'documented'], {encoding: 'utf8'});
  assert.notEqual(run.status, 0);
  assert.match(run.stderr, /业务状态|business state/i);
});

test('已绑定案例的指南仍可按独立指南身份读取', () => {
  const {results} = search('--kind', 'guide', '--id', 'image-loading');
  assert.equal(results[0]?.guide, 'image-loading');
  assert.ok(results[0].related_effects.includes('v7684983023888092467-02'));
});

test('默认查询仍能按原 effect ID 读取已验证来源范围', () => {
  const {results} = search('--id', 'first-03');
  assert.equal(results[0]?.id, 'first-03');
  assert.ok(results[0].sourceEvidence);
});
