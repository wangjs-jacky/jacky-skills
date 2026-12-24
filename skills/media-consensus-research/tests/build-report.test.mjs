import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { buildReport } from "../scripts/build-report.mjs";

function makeFixture(overrides = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "mcr-test-"));
  fs.mkdirSync(path.join(dir, "docs"), { recursive: true });
  fs.writeFileSync(
    path.join(dir, "manifest.json"),
    JSON.stringify({
      brandMark: "测试调研",
      pageTitle: "测试调研报告 · 紙",
      eyebrow: "测试 · 2026",
      headline: "测试主标题",
      subtitle: "测试摘要",
      metrics: [{ value: "2 条", label: "样本" }],
      tabs: [
        { key: "distill", label: "精读", eyebrow: "01", title: "精读", file: "docs/distill.md", stripLeadingMeta: true },
        { key: "glossary", label: "词库", eyebrow: "02", title: "词库", type: "glossary" },
      ],
    }),
  );
  fs.writeFileSync(
    path.join(dir, "glossary.json"),
    JSON.stringify({
      categories: [{ id: "term", label: "术语", heading: "一、术语" }],
      items: [{ key: "LCE", aliases: ["LCE", "碳酸锂当量"], cat: "term", zh: "碳酸锂当量", brief: "统一折算口径。" }],
    }),
  );
  fs.writeFileSync(
    path.join(dir, "docs/distill.md"),
    overrides.distillMd ?? "# 标题\n\n> 元信息\n\n---\n\n## 一、主线\n\n全球需求折合 LCE 约 200 万吨，参考 [公开出处](https://example.com)。\n",
  );
  return dir;
}

test("buildReport generates Kami HTML with inline glossary popovers and scrollable TOC", () => {
  const dir = makeFixture();
  const out = path.join(dir, "site/index.html");
  const res = buildReport({ inputDir: dir, outputPath: out });
  assert.equal(res.glossaryCount, 1);
  assert.equal(res.inlineTerms, 1);
  const html = fs.readFileSync(out, "utf8");
  assert.match(html, /class="term-ref" data-term="LCE"/);
  assert.match(html, /overflow-y: auto/);
  assert.doesNotMatch(html, /rgba\(/);
  fs.rmSync(dir, { recursive: true, force: true });
});

test("buildReport blocks local filesystem path leaks", () => {
  const fakeLeak = ["", "Users", "demo", "secret.txt"].join("/");
  const dir = makeFixture({ distillMd: `## 泄漏测试\n\n本机路径 ${fakeLeak} 不允许流出。\n` });
  const out = path.join(dir, "site/index.html");
  assert.throws(() => buildReport({ inputDir: dir, outputPath: out }), /Local path leak/);
  fs.rmSync(dir, { recursive: true, force: true });
});
