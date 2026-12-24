#!/usr/bin/env node

import { spawnSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  realpathSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { basename, dirname, extname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { performance } from "node:perf_hooks";

const DEFAULT_BUDGET_MS = 60_000;
const DEFAULT_ENCODE_TIMEOUT_MS = 300_000;
const DEFAULT_INPUT_FPS = 8;
const DEFAULT_OUTPUT_FPS = 30;
const DEFAULT_MIN_FRAME_MS = 120;
const DEFAULT_MAX_WAIT_MS = 1_500;
const DEFAULT_LAST_FRAME_MS = 500;

function fail(message) {
  throw new Error(message);
}

function safeRealpath(target) {
  try {
    return realpathSync(target);
  } catch {
    return resolve(target);
  }
}

export function isDirectExecution(argv1 = process.argv[1], moduleUrl = import.meta.url) {
  if (!argv1) return false;
  return safeRealpath(argv1) === safeRealpath(fileURLToPath(moduleUrl));
}

function positiveNumber(value, name) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    fail(`${name} 必须是正数`);
  }
  return parsed;
}

export function parseArgs(argv) {
  const options = {
    budgetMs: DEFAULT_BUDGET_MS,
    noBudget: false,
    outputFps: DEFAULT_OUTPUT_FPS,
    minFrameMs: DEFAULT_MIN_FRAME_MS,
    maxWaitMs: DEFAULT_MAX_WAIT_MS,
    ffmpeg: "ffmpeg",
  };
  let budgetMsSpecified = false;

  for (let index = 0; index < argv.length; index += 1) {
    const flag = argv[index];
    if (!flag.startsWith("--")) {
      fail(`无法解析参数：${flag}`);
    }
    if (flag === "--no-budget") {
      options.noBudget = true;
      continue;
    }

    const value = argv[index + 1];
    if (value === undefined) {
      fail(`无法解析参数：${flag}`);
    }
    index += 1;

    if (flag === "--frames") options.frames = value;
    else if (flag === "--frame-manifest") options.frameManifest = value;
    else if (flag === "--output") options.output = value;
    else if (flag === "--stage-timings") options.stageTimings = value;
    else if (flag === "--budget-ms") {
      options.budgetMs = positiveNumber(value, flag);
      budgetMsSpecified = true;
    } else if (flag === "--min-frame-ms") {
      options.minFrameMs = positiveNumber(value, flag);
    } else if (flag === "--max-wait-ms") {
      options.maxWaitMs = positiveNumber(value, flag);
    } else if (flag === "--input-fps") {
      options.inputFps = positiveNumber(value, flag);
    } else if (flag === "--output-fps") {
      options.outputFps = positiveNumber(value, flag);
    } else if (flag === "--ffmpeg") {
      options.ffmpeg = value;
    } else {
      fail(`未知参数：${flag}`);
    }
  }

  if (!options.frames && options.frameManifest) {
    options.frames = dirname(resolve(options.frameManifest));
  }
  if (!options.frames) fail("缺少 --frames");
  if (!options.output) fail("缺少 --output");
  if (options.noBudget && budgetMsSpecified) {
    fail("--budget-ms 与 --no-budget 不能同时使用");
  }
  if (options.frameManifest && options.inputFps !== undefined) {
    fail("--frame-manifest 与 --input-fps 不能同时使用");
  }
  if (options.minFrameMs > options.maxWaitMs) {
    fail("--min-frame-ms 不能大于 --max-wait-ms");
  }
  if (options.noBudget) {
    options.budgetMs = null;
  }
  return options;
}

export function discoverFrames(frameDirectory) {
  const directory = resolve(frameDirectory);
  if (!existsSync(directory)) fail(`帧目录不存在：${directory}`);

  const frames = readdirSync(directory)
    .map((name) => {
      const match = /^frame-(\d{6})\.(jpg|jpeg|png)$/i.exec(name);
      return match ? { name, number: Number(match[1]), extension: match[2].toLowerCase() } : null;
    })
    .filter(Boolean)
    .sort((left, right) => left.number - right.number);

  if (frames.length === 0) fail("帧目录中没有 frame-000001.jpg/png 格式的文件");
  const extension = frames[0].extension;
  for (let index = 0; index < frames.length; index += 1) {
    if (frames[index].number !== index + 1) fail(`帧编号不连续：${frames[index].name}`);
    if (frames[index].extension !== extension) fail("所有帧必须使用相同扩展名");
  }

  return { directory, frames, extension };
}

export function readFrameManifest(manifestPath, frameDirectory) {
  const resolvedManifest = resolve(manifestPath);
  if (!existsSync(resolvedManifest)) fail(`帧清单不存在：${resolvedManifest}`);
  const directory = resolve(frameDirectory ?? dirname(resolvedManifest));
  if (!existsSync(directory)) fail(`帧目录不存在：${directory}`);

  let parsed;
  try {
    parsed = JSON.parse(readFileSync(resolvedManifest, "utf8"));
  } catch (error) {
    fail(`帧清单 JSON 解析失败：${error.message}`);
  }

  const rawEntries = Array.isArray(parsed) ? parsed : parsed?.frames;
  if (!Array.isArray(rawEntries) || rawEntries.length === 0) {
    fail("帧清单必须包含至少一帧记录");
  }

  const frames = [];
  let previousTimestamp = -Infinity;
  for (let index = 0; index < rawEntries.length; index += 1) {
    const entry = rawEntries[index];
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
      fail(`帧清单第 ${index + 1} 项必须是对象`);
    }
    if (typeof entry.file !== "string" || !entry.file.trim()) {
      fail(`帧清单第 ${index + 1} 项缺少 file`);
    }
    if (/[\r\n\u0000-\u001f\u007f]/u.test(entry.file)) {
      fail(`帧清单文件名包含非法字符：${entry.file}`);
    }
    if (!/\.(?:jpg|jpeg|png)$/i.test(entry.file)) {
      fail(`帧清单文件必须是 jpg/jpeg/png：${entry.file}`);
    }
    if (
      typeof entry.capturedAtMs !== "number"
      || !Number.isFinite(entry.capturedAtMs)
      || entry.capturedAtMs < 0
    ) {
      fail(`帧清单第 ${index + 1} 项的 capturedAtMs 必须是非负数字`);
    }
    if (entry.capturedAtMs < previousTimestamp) {
      fail(`帧清单时间戳不能倒退：第 ${index + 1} 项 (${entry.capturedAtMs} < ${previousTimestamp})`);
    }
    previousTimestamp = entry.capturedAtMs;

    const fullPath = resolve(directory, entry.file);
    const rel = relative(directory, fullPath);
    if (!rel || rel === ".." || rel.startsWith(`..${sep}`) || isAbsolute(rel)) {
      fail(`帧清单包含越界路径：${entry.file}`);
    }
    if (!existsSync(fullPath) || !statSync(fullPath).isFile()) {
      fail(`帧清单引用的帧文件不存在：${entry.file}`);
    }

    frames.push({
      file: entry.file,
      fullPath,
      capturedAtMs: entry.capturedAtMs,
    });
  }

  return { manifestPath: resolvedManifest, directory, frames };
}

export function computeFrameDurations(
  entries,
  { minFrameMs = DEFAULT_MIN_FRAME_MS, maxWaitMs = DEFAULT_MAX_WAIT_MS } = {},
) {
  if (!Array.isArray(entries) || entries.length === 0) {
    fail("帧清单不能为空");
  }
  if (!Number.isFinite(minFrameMs) || minFrameMs <= 0) fail("--min-frame-ms 必须是正数");
  if (!Number.isFinite(maxWaitMs) || maxWaitMs <= 0) fail("--max-wait-ms 必须是正数");
  if (minFrameMs > maxWaitMs) fail("--min-frame-ms 不能大于 --max-wait-ms");

  let cappedWaitCount = 0;
  let trimmedWaitMs = 0;
  let clampedMinCount = 0;
  const scheduledFrames = [];

  for (let index = 0; index < entries.length; index += 1) {
    const entry = entries[index];
    let rawDeltaMs = null;
    let durationMs;
    if (index < entries.length - 1) {
      rawDeltaMs = entries[index + 1].capturedAtMs - entry.capturedAtMs;
      if (rawDeltaMs < minFrameMs) {
        durationMs = minFrameMs;
        clampedMinCount += 1;
      } else if (rawDeltaMs > maxWaitMs) {
        durationMs = maxWaitMs;
        cappedWaitCount += 1;
        trimmedWaitMs += rawDeltaMs - maxWaitMs;
      } else {
        durationMs = rawDeltaMs;
      }
    } else {
      durationMs = Math.min(maxWaitMs, Math.max(minFrameMs, DEFAULT_LAST_FRAME_MS));
    }

    scheduledFrames.push({
      ...entry,
      rawDeltaMs,
      durationMs,
    });
  }

  const rawSpanMs = entries.length > 1
    ? entries.at(-1).capturedAtMs - entries[0].capturedAtMs
    : 0;
  const totalDurationMs = scheduledFrames.reduce((sum, frame) => sum + frame.durationMs, 0);

  return {
    frames: scheduledFrames,
    totalDurationMs,
    rawSpanMs,
    cappedWaitCount,
    trimmedWaitMs,
    clampedMinCount,
  };
}

function escapeConcatPath(filePath) {
  return `'${filePath.replaceAll("'", "'\\''")}'`;
}

export function buildConcatScript(scheduledFrames) {
  if (!Array.isArray(scheduledFrames) || scheduledFrames.length === 0) {
    fail("无法生成空 concat 清单");
  }
  const lines = ["ffconcat version 1.0"];
  for (const frame of scheduledFrames) {
    lines.push(`file ${escapeConcatPath(frame.fullPath)}`);
    lines.push(`duration ${(frame.durationMs / 1000).toFixed(3)}`);
  }
  lines.push(`file ${escapeConcatPath(scheduledFrames.at(-1).fullPath)}`);
  return `${lines.join("\n")}\n`;
}

export function readStageTimings(path) {
  if (!path) return { stages: {}, totalMs: 0 };
  const raw = JSON.parse(readFileSync(resolve(path), "utf8"));
  const stages = raw.stages ?? {};
  if (typeof stages !== "object" || Array.isArray(stages) || stages === null) {
    fail("阶段耗时的 stages 必须是对象");
  }

  let sum = 0;
  for (const [name, value] of Object.entries(stages)) {
    if (!Number.isFinite(value) || value < 0) fail(`阶段耗时无效：${name}`);
    sum += value;
  }
  const totalMs = raw.totalMs ?? sum;
  if (!Number.isFinite(totalMs) || totalMs < 0) fail("阶段总耗时必须是非负数");
  return { stages, totalMs };
}

export function buildFfmpegArgs({ inputPattern, inputFps, outputFps, temporaryOutput }) {
  return [
    "-hide_banner",
    "-loglevel",
    "error",
    "-y",
    "-framerate",
    String(inputFps),
    "-start_number",
    "1",
    "-i",
    inputPattern,
    "-vf",
    `fps=${outputFps},scale=trunc(iw/2)*2:trunc(ih/2)*2:flags=lanczos:in_range=full:out_range=tv,format=yuv420p`,
    "-an",
    "-c:v",
    "libx264",
    "-preset",
    "veryfast",
    "-crf",
    "24",
    "-movflags",
    "+faststart",
    temporaryOutput,
  ];
}

export function buildConcatFfmpegArgs({
  concatFile,
  outputFps,
  totalDurationSeconds,
  temporaryOutput,
}) {
  return [
    "-hide_banner",
    "-loglevel",
    "error",
    "-y",
    "-f",
    "concat",
    "-safe",
    "0",
    "-i",
    concatFile,
    "-vf",
    `fps=${outputFps},scale=trunc(iw/2)*2:trunc(ih/2)*2:flags=lanczos:in_range=full:out_range=tv,format=yuv420p`,
    "-t",
    totalDurationSeconds.toFixed(3),
    "-an",
    "-c:v",
    "libx264",
    "-preset",
    "veryfast",
    "-crf",
    "24",
    "-movflags",
    "+faststart",
    temporaryOutput,
  ];
}

export function renderRegressionVideo(options) {
  const encoderStartedAt = performance.now();
  const outputFps = options.outputFps ?? DEFAULT_OUTPUT_FPS;
  const ffmpegBin = options.ffmpeg ?? "ffmpeg";
  const minFrameMs = options.minFrameMs ?? DEFAULT_MIN_FRAME_MS;
  const maxWaitMs = options.maxWaitMs ?? DEFAULT_MAX_WAIT_MS;
  const noBudget = Boolean(options.noBudget);
  const hasStageTimings = Boolean(options.stageTimings);
  const budgetMode = noBudget ? "disabled" : (hasStageTimings ? "workflow" : "encode-only");
  const budgetLimitMs = noBudget ? null : (options.budgetMs ?? DEFAULT_BUDGET_MS);

  const browserTimings = readStageTimings(options.stageTimings);
  const output = resolve(options.output);
  if (extname(output).toLowerCase() !== ".mp4") fail("--output 必须是 .mp4 文件");

  let mode;
  let frameCount;
  let estimatedDurationSeconds;
  let manifestReport;
  let concatScriptContent = null;
  let fixedInputSpec = null;

  if (options.frameManifest) {
    mode = "frame-manifest";
    const manifest = readFrameManifest(options.frameManifest, options.frames);
    const schedule = computeFrameDurations(manifest.frames, { minFrameMs, maxWaitMs });
    frameCount = schedule.frames.length;
    estimatedDurationSeconds = Number((schedule.totalDurationMs / 1000).toFixed(3));
    concatScriptContent = buildConcatScript(schedule.frames);
    manifestReport = {
      path: manifest.manifestPath,
      minFrameMs,
      maxWaitMs,
      rawSpanMs: Math.round(schedule.rawSpanMs),
      renderedDurationMs: Math.round(schedule.totalDurationMs),
      cappedWaitCount: schedule.cappedWaitCount,
      trimmedWaitMs: Math.round(schedule.trimmedWaitMs),
    };
  } else {
    mode = "fixed-fps";
    const discovered = discoverFrames(options.frames);
    frameCount = discovered.frames.length;
    const derivedInputFps = browserTimings.totalMs > 0
      ? frameCount / (browserTimings.totalMs / 1000)
      : DEFAULT_INPUT_FPS;
    const inputFps = options.inputFps ?? Math.max(1, Math.min(30, derivedInputFps));
    estimatedDurationSeconds = Number((frameCount / inputFps).toFixed(3));
    fixedInputSpec = {
      inputPattern: join(discovered.directory, `frame-%06d.${discovered.extension}`),
      inputFps: Number(inputFps.toFixed(6)),
    };
  }

  const elapsedBeforeEncodeMs = performance.now() - encoderStartedAt;
  let encodeTimeoutMs;
  if (budgetMode === "workflow") {
    const remainingBudgetMs = budgetLimitMs - browserTimings.totalMs - elapsedBeforeEncodeMs;
    if (remainingBudgetMs <= 0) fail("浏览器阶段已经耗尽总时间预算，跳过编码");
    encodeTimeoutMs = Math.max(1, Math.floor(remainingBudgetMs));
  } else if (budgetMode === "encode-only") {
    const remainingEncodeMs = budgetLimitMs - elapsedBeforeEncodeMs;
    if (remainingEncodeMs <= 0) fail("编码准备阶段已耗尽编码超时限制，跳过编码");
    encodeTimeoutMs = Math.max(1, Math.floor(remainingEncodeMs));
  } else {
    encodeTimeoutMs = DEFAULT_ENCODE_TIMEOUT_MS;
  }

  const runToken = `${process.pid}-${Date.now()}`;
  const temporaryOutput = join(
    dirname(output),
    `.${basename(output)}.partial-${runToken}.mp4`,
  );
  const temporaryConcatFile = concatScriptContent === null
    ? null
    : join(dirname(output), `.${basename(output)}.concat-${runToken}.txt`);
  mkdirSync(dirname(output), { recursive: true });

  try {
    let ffmpegArgs;
    if (temporaryConcatFile !== null) {
      writeFileSync(temporaryConcatFile, concatScriptContent, "utf8");
      ffmpegArgs = buildConcatFfmpegArgs({
        concatFile: temporaryConcatFile,
        outputFps,
        totalDurationSeconds: estimatedDurationSeconds,
        temporaryOutput,
      });
    } else {
      ffmpegArgs = buildFfmpegArgs({
        inputPattern: fixedInputSpec.inputPattern,
        inputFps: fixedInputSpec.inputFps,
        outputFps,
        temporaryOutput,
      });
    }

    const encodeStartedAt = performance.now();
    const result = spawnSync(ffmpegBin, ffmpegArgs, {
      encoding: "utf8",
      timeout: encodeTimeoutMs,
    });
    const encodeMs = performance.now() - encodeStartedAt;

    if (result.error) {
      if (result.error.code === "ETIMEDOUT") {
        fail(`ffmpeg 编码超时（超过 ${encodeTimeoutMs}ms）`);
      }
      fail(`ffmpeg 执行失败：${result.error.message}`);
    }
    if (result.status !== 0) {
      fail(`ffmpeg 编码失败：${result.stderr.trim() || `退出码 ${result.status}`}`);
    }
    if (!existsSync(temporaryOutput) || statSync(temporaryOutput).size === 0) {
      fail("ffmpeg 未生成有效视频文件");
    }

    const encoderTotalMs = performance.now() - encoderStartedAt;
    const workflowTotalMs = browserTimings.totalMs + encoderTotalMs;
    if (budgetMode === "workflow" && workflowTotalMs > budgetLimitMs) {
      fail(`总耗时 ${Math.round(workflowTotalMs)}ms 超过预算 ${budgetLimitMs}ms`);
    }
    if (budgetMode === "encode-only" && encoderTotalMs > budgetLimitMs) {
      fail(`编码耗时 ${Math.round(encoderTotalMs)}ms 超过编码超时限制 ${budgetLimitMs}ms`);
    }
    renameSync(temporaryOutput, output);

    const budget = budgetMode === "workflow"
      ? {
          mode: "workflow",
          enforced: true,
          limitMs: budgetLimitMs,
          remainingMs: Math.max(0, Math.round(budgetLimitMs - workflowTotalMs)),
          withinBudget: true,
        }
      : budgetMode === "encode-only"
        ? {
            mode: "encode-only",
            enforced: true,
            limitMs: budgetLimitMs,
            remainingMs: Math.max(0, Math.round(budgetLimitMs - encoderTotalMs)),
            withinBudget: true,
          }
        : {
            mode: "disabled",
            enforced: false,
            limitMs: null,
            encodeTimeoutMs,
            remainingMs: null,
            withinBudget: null,
          };

    return {
      status: "ok",
      mode,
      output,
      codec: "h264",
      frameCount,
      estimatedDurationSeconds,
      ...(manifestReport ? { manifest: manifestReport } : {}),
      timings: {
        browserStages: browserTimings.stages,
        browserTotalMs: Math.round(browserTimings.totalMs),
        encoderPreflightMs: Math.round(elapsedBeforeEncodeMs),
        encodeMs: Math.round(encodeMs),
        encoderTotalMs: Math.round(encoderTotalMs),
        workflowTotalMs: Math.round(workflowTotalMs),
      },
      budget,
    };
  } finally {
    if (existsSync(temporaryOutput)) rmSync(temporaryOutput, { force: true });
    if (temporaryConcatFile && existsSync(temporaryConcatFile)) {
      rmSync(temporaryConcatFile, { force: true });
    }
  }
}

function main() {
  try {
    const options = parseArgs(process.argv.slice(2));
    console.log(JSON.stringify(renderRegressionVideo(options), null, 2));
  } catch (error) {
    console.error(JSON.stringify({ status: "error", message: error.message }));
    process.exitCode = 1;
  }
}

if (isDirectExecution()) {
  main();
}
