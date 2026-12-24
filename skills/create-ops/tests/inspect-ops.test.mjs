import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  parseFrontmatter,
  parseWkProjectBlock,
  renderOpsReportHtml,
  scanOpsDirectory
} from '../scripts/inspect-ops.mjs';

const SCRIPT_PATH = fileURLToPath(new URL('../scripts/inspect-ops.mjs', import.meta.url));

function makeTempDir(prefix) {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

function writeFile(filePath, content) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, 'utf8');
}

test('parseFrontmatter parses scalars, inline arrays, block lists, and nulls', () => {
  const md = `---
id: demo.workers.deploy
title: "Deploy Worker"
status: verified
last_verified: 2026-11-20
empty_field: null
tags: [edge, wrangler]
use_when:
  - "需要发布 Worker 脚本"
  - 需要核对活动版本
avoid_when:
  - 仅修改前端静态文案时不需要走全量部署
---

# Deploy Worker

正文说明。
`;
  const { data, body, hasFrontmatter } = parseFrontmatter(md);
  assert.equal(hasFrontmatter, true);
  assert.equal(data.id, 'demo.workers.deploy');
  assert.equal(data.title, 'Deploy Worker');
  assert.equal(data.status, 'verified');
  assert.equal(data.last_verified, '2026-11-20');
  assert.equal(data.empty_field, null);
  assert.deepEqual(data.tags, ['edge', 'wrangler']);
  assert.deepEqual(data.use_when, ['需要发布 Worker 脚本', '需要核对活动版本']);
  assert.deepEqual(data.avoid_when, ['仅修改前端静态文案时不需要走全量部署']);
  assert.match(body, /正文说明/);
});

test('parseWkProjectBlock extracts JSON block and handles missing blocks', () => {
  const md = `# My Book

\`\`\`wk-project
{
  "schemaVersion": 1,
  "project": "sample-book",
  "bookId": "book.sample-book",
  "title": "样例知识书",
  "bookTypes": ["methodology", "visual"],
  "updatedAt": "2026-12-01T08:00:00.000Z"
}
\`\`\`

## 背景与目标

- 用于验证 wk-project 块解析。
`;
  const parsed = parseWkProjectBlock(md);
  assert.equal(parsed.bookId, 'book.sample-book');
  assert.deepEqual(parsed.bookTypes, ['methodology', 'visual']);
  assert.equal(parseWkProjectBlock('# No block here'), null);
});

test('scanOpsDirectory scans standard OPS, computes health/staleness/density, and isolates local/', () => {
  const tmp = makeTempDir('ops-std-');
  try {
    writeFile(path.join(tmp, '.gitignore'), 'local/\n*.local.*\n');
    writeFile(
      path.join(tmp, 'SKILL.md'),
      `---
name: sample-ops
description: "用于验证通用 OPS 扫描器的样例经验库"
---
# Sample OPS
`
    );
    writeFile(
      path.join(tmp, 'references/ops-model.md'),
      `# 分类模型

按平台能力分目录，不按临时项目拆分类。

- 主键：capability
- 扩展规则：仅在真实使用后新增 operation
`
    );
    writeFile(
      path.join(tmp, 'references/capabilities/index.md'),
      `# 能力清单

| capability | 说明 |
| --- | --- |
| workers | 边缘脚本 |
| r2 | 对象存储 |
| queues | 尚未落地的空分类 |
`
    );
    writeFile(
      path.join(tmp, 'references/capabilities/workers/index.md'),
      `---
capability: workers
updated: 2026-11-30
---
# Workers

## 能力与边界

边缘请求入口。
`
    );

    // Create 6 operations under workers (triggers bloated density when r2 has 1 and queues has 0)
    for (let i = 1; i <= 6; i++) {
      const status = i <= 4 ? 'verified' : i === 5 ? 'partial' : 'documented';
      const lastVerified = i === 1 ? '2026-09-01' : i <= 4 ? '2026-11-28' : 'null';
      writeFile(
        path.join(tmp, `references/capabilities/workers/operations/op-${i}.md`),
        `---
id: sample.workers.op-${i}
status: ${status}
last_verified: ${lastVerified}
use_when:
  - 场景 ${i}
avoid_when:
  - 避坑 ${i}
---
# Worker Operation ${i}

## 目标

执行第 ${i} 个边缘任务。
`
      );
    }

    writeFile(
      path.join(tmp, 'references/capabilities/r2/index.md'),
      `# R2\n\n对象存储边界。\n`
    );
    writeFile(
      path.join(tmp, 'references/capabilities/r2/operations/upload.md'),
      `---
status: verified
last_verified: 2026-12-01
---
# 上传私有对象

## 目标

安全上传原件。
`
    );

    // Private local files MUST NOT leak into entries
    writeFile(path.join(tmp, 'local/secret-account.md'), '# TOP_SECRET_TOKEN_XYZ\n');
    writeFile(path.join(tmp, 'references/capabilities/workers/private.local.md'), '# LOCAL_SECRET_ABC\n');

    // Consumption receipt file
    writeFile(
      path.join(tmp, 'local/calibration-receipts.json'),
      JSON.stringify([
        {
          opsId: 'sample-ops',
          calibrationId: 'cal-1',
          revision: 1,
          contentHash: 'abc123',
          resolution: '已更新 ops-model.md'
        }
      ])
    );

    const report = scanOpsDirectory(tmp, { today: '2026-12-04', staleDays: 45 });
    assert.equal(report.ops.name, 'sample-ops');
    assert.equal(report.ops.localIgnored, true);
    assert.equal(report.ops.localFileCount, 3);
    assert.equal(report.opsModel.present, true);
    assert.equal(report.health.operationCount, 7);
    assert.equal(report.health.counts.verified, 5);
    assert.equal(report.health.counts.partial, 1);
    assert.equal(report.health.counts.documented, 1);
    assert.equal(report.health.staleCount, 1); // op-1 verified 2026-09-01 (>45d before 2026-12-04)
    assert.equal(report.receipts.length, 1);

    // Verify private local content never appears in entries
    const serialized = JSON.stringify(report.entries);
    assert.equal(serialized.includes('TOP_SECRET_TOKEN_XYZ'), false);
    assert.equal(serialized.includes('LOCAL_SECRET_ABC'), false);

    // Density checks: workers bloated, r2 sparse, queues empty
    const byKey = Object.fromEntries(report.density.map((d) => [d.key, d]));
    assert.equal(byKey.workers.densityLevel, 'bloated');
    assert.equal(byKey.r2.densityLevel, 'sparse');
    assert.equal(byKey.queues.densityLevel, 'empty');
    assert.equal(byKey.queues.count, 0);

    // Render HTML and assert design & functional invariants
    const html = renderOpsReportHtml(report);
    assert.match(html, /🧭 方向偏了 \/ 别往这沉淀/);
    assert.match(html, /✂️ 太死板 \/ 降级或删掉/);
    assert.match(html, /🧩 缺关键场景 \/ 补 operation/);
    assert.match(html, /📌 很准 \/ 升为长期红线/);
    assert.match(html, /function sha256Hex/);
    assert.match(html, /glass-calibrator/);
    assert.equal(html.includes('TOP_SECRET_TOKEN_XYZ'), false);
    // Reject external CDN dependencies and yellow sticky-note palette
    assert.equal(/<script[^>]+src="https?:\/\//i.test(html), false);
    assert.equal(/<link[^>]+href="https?:\/\//i.test(html), false);
    assert.equal(html.includes('#fffdf4'), false);
    assert.equal(html.includes('#fef3c7'), false);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('scanOpsDirectory supports wk-project catalog OPS without fabricating verified status', () => {
  const tmp = makeTempDir('ops-wk-');
  try {
    writeFile(
      path.join(tmp, 'SKILL.md'),
      `---
name: sample-wk-ops
description: "知识书档案测试"
---
# Sample WK OPS
`
    );
    writeFile(path.join(tmp, 'references/ops-model.md'), '# 组织模型\n\nproject 对应一本知识书。\n');
    writeFile(path.join(tmp, 'projects/index.md'), '# 知识书\n\n- [书 A](book-a/index.md)\n');
    writeFile(
      path.join(tmp, 'projects/book-a/index.md'),
      `# 书 A

\`\`\`wk-project
{
  "schemaVersion": 1,
  "project": "book-a",
  "bookId": "book.book-a",
  "title": "知识书甲",
  "bookTypes": ["craft", "notes"],
  "bookVersion": "v1.0",
  "updatedAt": "2026-12-03T10:00:00.000Z"
}
\`\`\`

## 背景与目标

- 沉淀一本书的核心方法论。
`
    );

    const report = scanOpsDirectory(tmp, { today: '2026-12-04' });
    assert.equal(report.ops.collections.includes('projects'), true);
    assert.equal(report.health.primaryTotal, 1);
    assert.equal(report.health.counts.verified, 0);
    assert.equal(report.health.counts.documented, 1);
    assert.equal(report.entries[0].id, 'book.book-a');
    assert.equal(report.entries[0].isWkProject, true);
    assert.equal(report.entries[0].updated, '2026-12-03');
    assert.deepEqual(report.entries[0].tags, ['craft', 'notes', 'v1.0']);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('CLI defaults to <target>/local/ops-report.html, supports --output and --json without modifying tracked files', () => {
  const tmp = makeTempDir('ops-cli-');
  try {
    writeFile(path.join(tmp, 'SKILL.md'), '---\nname: cli-ops\ndescription: "CLI test"\n---\n# CLI OPS\n');
    writeFile(path.join(tmp, 'references/sites/example/index.md'), '# Example\n\n站点说明。\n');
    writeFile(
      path.join(tmp, 'references/sites/example/operations/login.md'),
      '---\nstatus: verified\nlast_verified: 2026-12-01\n---\n# 登录检查\n\n检查登录态。\n'
    );

    // 1. --json mode does not create local/ops-report.html
    const jsonOut = execFileSync(process.execPath, [SCRIPT_PATH, tmp, '--json', '--today', '2026-12-04'], {
      encoding: 'utf8'
    });
    const parsed = JSON.parse(jsonOut);
    assert.equal(parsed.ops.name, 'cli-ops');
    assert.equal(fs.existsSync(path.join(tmp, 'local', 'ops-report.html')), false);

    // 2. Default mode creates <target>/local/ops-report.html automatically
    const defaultOut = execFileSync(process.execPath, [SCRIPT_PATH, tmp, '--today', '2026-12-04'], {
      encoding: 'utf8'
    });
    const summary = JSON.parse(defaultOut);
    assert.equal(summary.ok, true);
    assert.equal(summary.outputPath, path.join(tmp, 'local', 'ops-report.html'));
    assert.equal(fs.existsSync(summary.outputPath), true);
    // Ensure .gitignore was NOT created or mutated
    assert.equal(fs.existsSync(path.join(tmp, '.gitignore')), false);

    // 3. --output custom path
    const customHtml = path.join(tmp, 'custom-dir', 'custom.html');
    execFileSync(process.execPath, [SCRIPT_PATH, tmp, '--output', customHtml], { encoding: 'utf8' });
    assert.equal(fs.existsSync(customHtml), true);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
