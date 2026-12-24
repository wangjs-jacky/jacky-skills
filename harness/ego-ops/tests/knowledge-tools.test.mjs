import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import {
  appendFileSync,
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { isDirectExecution } from "../scripts/render-regression-video.mjs";

const testDir = resolve(fileURLToPath(new URL(".", import.meta.url)));
const skillDir = resolve(testDir, "..");
const scaffold = join(skillDir, "scripts", "scaffold-operation.mjs");
const validate = join(skillDir, "scripts", "validate-knowledge.mjs");
const renderVideo = join(skillDir, "scripts", "render-regression-video.mjs");

function fixtureArgs(root) {
  return [
    scaffold,
    "--root", root,
    "--site", "demo-console",
    "--domain", "console.example.test",
    "--alias", "演示控制台",
    "--operation", "create-review",
    "--title", "创建待审对象",
    "--intent", "在已授权范围内创建一个待审对象",
    "--risk", "medium",
    "--date", "2026-08-23",
    "--entry", "从控制台的对象列表进入创建入口",
    "--step", "确认目标范围后选择创建入口",
    "--step", "提交待审对象后重新观察列表状态",
    "--checkpoint", "对象名称或目标范围不唯一时停止",
    "--success", "列表出现新对象且状态为待审",
    "--evidence", "对象列表可见新条目和待审状态",
  ];
}

test("脚手架生成可索引且可校验的 operation 知识", () => {
  const root = mkdtempSync(join(tmpdir(), "ego-ops-"));
  try {
    execFileSync(process.execPath, fixtureArgs(root), { encoding: "utf8" });
    const output = execFileSync(process.execPath, [validate, "--root", root], { encoding: "utf8" });
    assert.match(output, /知识库校验通过/);
    const operation = readFileSync(join(root, "references/sites/demo-console/operations/create-review.md"), "utf8");
    assert.match(operation, /## 验证证据/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("校验器阻止疑似认证材料进入知识库", () => {
  const root = mkdtempSync(join(tmpdir(), "ego-ops-"));
  try {
    execFileSync(process.execPath, fixtureArgs(root), { encoding: "utf8" });
    appendFileSync(join(root, "references/sites/demo-console/operations/create-review.md"), "\nprivate_key: leaked\n");
    assert.throws(
      () => execFileSync(process.execPath, [validate, "--root", root], { encoding: "utf8", stdio: "pipe" }),
      /知识库校验失败/,
    );
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("快速回归脚本把连续帧编码为 H.264 并汇总全流程耗时", () => {
  const root = mkdtempSync(join(tmpdir(), "ego-ops-video-"));
  try {
    const frames = join(root, "frames");
    const output = join(root, "regression.mp4");
    const timings = join(root, "timings.json");
    const mockFfmpeg = join(root, "mock-ffmpeg.mjs");
    const capturedArgs = join(root, "ffmpeg-args.json");
    mkdirSync(frames);
    for (let index = 1; index <= 3; index += 1) {
      writeFileSync(join(frames, `frame-${String(index).padStart(6, "0")}.jpg`), `frame-${index}`);
    }
    writeFileSync(timings, JSON.stringify({ stages: { navigate: 1200, verify: 800 }, totalMs: 2000 }));
    writeFileSync(
      mockFfmpeg,
      `#!/usr/bin/env node\nimport { writeFileSync } from "node:fs";\nwriteFileSync(process.env.CAPTURED_ARGS, JSON.stringify(process.argv.slice(2)));\nwriteFileSync(process.argv.at(-1), "mock h264 video");\n`,
    );
    chmodSync(mockFfmpeg, 0o755);

    const stdout = execFileSync(process.execPath, [
      renderVideo,
      "--frames", frames,
      "--stage-timings", timings,
      "--output", output,
      "--budget-ms", "60000",
      "--ffmpeg", mockFfmpeg,
    ], { encoding: "utf8", env: { ...process.env, CAPTURED_ARGS: capturedArgs } });

    const report = JSON.parse(stdout);
    const ffmpegArgs = JSON.parse(readFileSync(capturedArgs, "utf8"));
    assert.equal(report.status, "ok");
    assert.equal(report.codec, "h264");
    assert.equal(report.frameCount, 3);
    assert.equal(report.timings.browserTotalMs, 2000);
    assert.equal(report.budget.withinBudget, true);
    assert.ok(report.timings.workflowTotalMs < 60000);
    assert.ok(existsSync(output));
    assert.ok(ffmpegArgs.includes("libx264"));
    assert.ok(ffmpegArgs.includes("veryfast"));
    assert.ok(ffmpegArgs.includes("1.5"));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("快速回归脚本在浏览器阶段耗尽预算后不启动编码", () => {
  const root = mkdtempSync(join(tmpdir(), "ego-ops-budget-"));
  try {
    const frames = join(root, "frames");
    const output = join(root, "regression.mp4");
    const timings = join(root, "timings.json");
    const marker = join(root, "ffmpeg-started");
    const mockFfmpeg = join(root, "mock-ffmpeg.mjs");
    mkdirSync(frames);
    writeFileSync(join(frames, "frame-000001.jpg"), "frame");
    writeFileSync(timings, JSON.stringify({ stages: { browser: 61000 }, totalMs: 61000 }));
    writeFileSync(mockFfmpeg, `#!/usr/bin/env node\nimport { writeFileSync } from "node:fs";\nwriteFileSync(process.env.MARKER, "started");\n`,);
    chmodSync(mockFfmpeg, 0o755);

    assert.throws(
      () => execFileSync(process.execPath, [
        renderVideo,
        "--frames", frames,
        "--stage-timings", timings,
        "--output", output,
        "--budget-ms", "60000",
        "--ffmpeg", mockFfmpeg,
      ], { encoding: "utf8", env: { ...process.env, MARKER: marker }, stdio: "pipe" }),
      /Command failed/,
    );
    assert.equal(existsSync(marker), false);
    assert.equal(existsSync(output), false);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("快速回归脚本拒绝缺号帧，避免静默截断视频", () => {
  const root = mkdtempSync(join(tmpdir(), "ego-ops-gap-"));
  try {
    const frames = join(root, "frames");
    mkdirSync(frames);
    writeFileSync(join(frames, "frame-000001.jpg"), "frame-1");
    writeFileSync(join(frames, "frame-000003.jpg"), "frame-3");
    assert.throws(
      () => execFileSync(process.execPath, [renderVideo, "--frames", frames, "--output", join(root, "out.mp4")], {
        encoding: "utf8",
        stdio: "pipe",
      }),
      /Command failed/,
    );
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("快速回归脚本通过软链入口调用稳定执行且不存在路径时安全回退", () => {
  const root = mkdtempSync(join(tmpdir(), "ego-ops-symlink-render-"));
  try {
    const linkedSkill = join(root, "linked-skill");
    const linkedScript = join(root, "render-via-link.mjs");
    symlinkSync(skillDir, linkedSkill);
    symlinkSync(renderVideo, linkedScript);

    assert.equal(isDirectExecution(join(root, "does-not-exist.mjs")), false);

    const frames = join(root, "frames");
    const mockFfmpeg = join(root, "mock-ffmpeg.mjs");
    mkdirSync(frames);
    writeFileSync(join(frames, "frame-000001.jpg"), "frame-1");
    writeFileSync(
      mockFfmpeg,
      `#!/usr/bin/env node\nimport { writeFileSync } from "node:fs";\nwriteFileSync(process.argv.at(-1), "mock h264 video");\n`,
    );
    chmodSync(mockFfmpeg, 0o755);

    for (const [label, entry] of [
      ["dir-link", join(linkedSkill, "scripts", "render-regression-video.mjs")],
      ["file-link", linkedScript],
    ]) {
      const output = join(root, `${label}.mp4`);
      const stdout = execFileSync(process.execPath, [
        entry,
        "--frames", frames,
        "--output", output,
        "--ffmpeg", mockFfmpeg,
      ], { encoding: "utf8" });
      const report = JSON.parse(stdout);
      assert.equal(report.status, "ok", label);
      assert.equal(report.mode, "fixed-fps", label);
      assert.ok(existsSync(output), label);
    }
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("帧清单模式按真实时间戳合成 concat 并自动限幅超长等待", () => {
  const root = mkdtempSync(join(tmpdir(), "ego-ops-manifest-"));
  try {
    const frames = join(root, "frames");
    const manifestPath = join(frames, "frame-manifest.json");
    const output = join(root, "workflow.mp4");
    const mockFfmpeg = join(root, "mock-ffmpeg.mjs");
    const capturedArgs = join(root, "ffmpeg-args.json");
    const capturedConcat = join(root, "captured.ffconcat");
    mkdirSync(frames);

    const baseTime = 1_700_000_000_000;
    const records = [
      { file: "frame-000001.jpg", capturedAtMs: baseTime },
      { file: "frame-000002.jpg", capturedAtMs: baseTime + 40 },
      { file: "frame-000003.jpg", capturedAtMs: baseTime + 460 },
      { file: "frame-000004.jpg", capturedAtMs: baseTime + 25_460 },
    ];
    for (const record of records) {
      writeFileSync(join(frames, record.file), record.file);
    }
    writeFileSync(manifestPath, JSON.stringify({ frames: records }, null, 2));
    writeFileSync(
      mockFfmpeg,
      `#!/usr/bin/env node\nimport { readFileSync, writeFileSync } from "node:fs";\nconst args = process.argv.slice(2);\nwriteFileSync(process.env.CAPTURED_ARGS, JSON.stringify(args));\nconst inputIndex = args.indexOf("-i");\nwriteFileSync(process.env.CAPTURED_CONCAT, readFileSync(args[inputIndex + 1], "utf8"));\nwriteFileSync(args.at(-1), "mock h264 video");\n`,
    );
    chmodSync(mockFfmpeg, 0o755);

    const stdout = execFileSync(process.execPath, [
      renderVideo,
      "--frames", frames,
      "--frame-manifest", manifestPath,
      "--min-frame-ms", "120",
      "--max-wait-ms", "1500",
      "--output", output,
      "--ffmpeg", mockFfmpeg,
    ], {
      encoding: "utf8",
      env: { ...process.env, CAPTURED_ARGS: capturedArgs, CAPTURED_CONCAT: capturedConcat },
    });

    const report = JSON.parse(stdout);
    const ffmpegArgs = JSON.parse(readFileSync(capturedArgs, "utf8"));
    const concatText = readFileSync(capturedConcat, "utf8");
    const concatFileArg = ffmpegArgs[ffmpegArgs.indexOf("-i") + 1];

    assert.equal(report.status, "ok");
    assert.equal(report.mode, "frame-manifest");
    assert.equal(report.frameCount, 4);
    assert.equal(report.manifest.rawSpanMs, 25_460);
    assert.equal(report.manifest.renderedDurationMs, 2_540);
    assert.equal(report.manifest.cappedWaitCount, 1);
    assert.equal(report.manifest.trimmedWaitMs, 23_500);
    assert.equal(report.estimatedDurationSeconds, 2.54);
    assert.equal(report.budget.mode, "encode-only");
    assert.equal(report.budget.withinBudget, true);
    assert.ok(existsSync(output));
    assert.equal(existsSync(concatFileArg), false, "临时 concat 清单应在编码后清理");

    assert.ok(ffmpegArgs.includes("concat"));
    assert.ok(ffmpegArgs.includes("-t"));
    assert.equal(ffmpegArgs[ffmpegArgs.indexOf("-t") + 1], "2.540");
    assert.match(concatText, /^ffconcat version 1\.0\n/u);
    assert.match(concatText, /frame-000001\.jpg'\nduration 0\.120\n/u);
    assert.match(concatText, /frame-000002\.jpg'\nduration 0\.420\n/u);
    assert.match(concatText, /frame-000003\.jpg'\nduration 1\.500\n/u);
    assert.match(concatText, /frame-000004\.jpg'\nduration 0\.500\nfile '.*frame-000004\.jpg'\n$/u);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("普通操作录屏支持 --no-budget 跳过总时长限制并兼容超长阶段耗时", () => {
  const root = mkdtempSync(join(tmpdir(), "ego-ops-no-budget-"));
  try {
    const frames = join(root, "frames");
    const manifestPath = join(frames, "frame-manifest.json");
    const timings = join(root, "timings.json");
    const output = join(root, "long-operation.mp4");
    const mockFfmpeg = join(root, "mock-ffmpeg.mjs");
    mkdirSync(frames);

    writeFileSync(join(frames, "frame-000001.jpg"), "frame-1");
    writeFileSync(join(frames, "frame-000002.jpg"), "frame-2");
    writeFileSync(manifestPath, JSON.stringify([
      { file: "frame-000001.jpg", capturedAtMs: 1_000 },
      { file: "frame-000002.jpg", capturedAtMs: 186_000 },
    ]));
    writeFileSync(timings, JSON.stringify({
      stages: { submit: 5_000, waitApprovalAndBuild: 180_000 },
      totalMs: 185_000,
    }));
    writeFileSync(
      mockFfmpeg,
      `#!/usr/bin/env node\nimport { writeFileSync } from "node:fs";\nwriteFileSync(process.argv.at(-1), "mock h264 video");\n`,
    );
    chmodSync(mockFfmpeg, 0o755);

    const stdout = execFileSync(process.execPath, [
      renderVideo,
      "--frame-manifest", manifestPath,
      "--stage-timings", timings,
      "--no-budget",
      "--output", output,
      "--ffmpeg", mockFfmpeg,
    ], { encoding: "utf8" });

    const report = JSON.parse(stdout);
    assert.equal(report.status, "ok");
    assert.equal(report.mode, "frame-manifest");
    assert.equal(report.timings.browserTotalMs, 185_000);
    assert.equal(report.budget.mode, "disabled");
    assert.equal(report.budget.enforced, false);
    assert.equal(report.budget.limitMs, null);
    assert.equal(report.manifest.cappedWaitCount, 1);
    assert.equal(report.manifest.trimmedWaitMs, 183_500);
    assert.ok(existsSync(output));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("参数冲突与非法帧清单会被明确拒绝", () => {
  const root = mkdtempSync(join(tmpdir(), "ego-ops-manifest-invalid-"));
  try {
    const frames = join(root, "frames");
    const output = join(root, "out.mp4");
    mkdirSync(frames);
    writeFileSync(join(frames, "frame-000001.jpg"), "frame-1");
    writeFileSync(join(frames, "frame-000002.jpg"), "frame-2");

    const backwardManifest = join(root, "backward.json");
    writeFileSync(backwardManifest, JSON.stringify([
      { file: "frame-000001.jpg", capturedAtMs: 2000 },
      { file: "frame-000002.jpg", capturedAtMs: 1000 },
    ]));

    const escapeManifest = join(root, "escape.json");
    writeFileSync(escapeManifest, JSON.stringify([
      { file: "../outside.jpg", capturedAtMs: 1000 },
    ]));

    const validManifest = join(frames, "valid.json");
    writeFileSync(validManifest, JSON.stringify([
      { file: "frame-000001.jpg", capturedAtMs: 1000 },
    ]));

    for (const [args, pattern] of [
      [["--frames", frames, "--output", output, "--budget-ms", "60000", "--no-budget"], /--budget-ms 与 --no-budget/u],
      [["--frames", frames, "--frame-manifest", validManifest, "--input-fps", "8", "--output", output], /--frame-manifest 与 --input-fps/u],
      [["--frames", frames, "--frame-manifest", validManifest, "--min-frame-ms", "2000", "--max-wait-ms", "500", "--output", output], /--min-frame-ms 不能大于 --max-wait-ms/u],
      [["--frames", frames, "--frame-manifest", backwardManifest, "--output", output], /时间戳不能倒退/u],
      [["--frames", frames, "--frame-manifest", escapeManifest, "--output", output], /越界路径/u],
    ]) {
      const result = spawnSync(process.execPath, [renderVideo, ...args], { encoding: "utf8" });
      assert.notEqual(result.status, 0, args.join(" "));
      assert.match(result.stderr, pattern, args.join(" "));
    }
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
