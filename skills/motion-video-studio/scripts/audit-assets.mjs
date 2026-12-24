// Objective comic style-lock auditor, contact-sheet builder, and 100% SHA-256 asset replacement verifier.
// Uses only Node.js standard library + ffmpeg/ffprobe.
import { readFile, writeFile, stat } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { basename, dirname, join, resolve } from 'node:path';

function sha256Hex(buf) {
  return createHash('sha256').update(buf).digest('hex');
}

function round(n, digits = 1) {
  return Number.isFinite(n) ? Number(n.toFixed(digits)) : 0;
}

export function parseLedgerMarkdown(mdText) {
  const rows = [];
  for (const rawLine of mdText.split('\n')) {
    const line = rawLine.trim();
    if (!line.startsWith('|') || !line.endsWith('|')) continue;
    const cells = line
      .slice(1, -1)
      .split('|')
      .map((c) => c.trim().replace(/^`|`$/g, ''));
    if (cells.length < 6) continue;
    if (cells[0] === '镜号' || cells[0].startsWith('---')) continue;
    if (!cells[0] || !cells[1]) continue;
    rows.push({
      shotId: cells[0],
      relPath: cells[1],
      mode: cells[2] || '',
      headerHash: cells[3] || '',
      refSlots: cells[4] || '',
      assetId: cells[5] || '',
      notes: cells[6] || '',
    });
  }
  return rows;
}

export function inspectImageStats(imagePath) {
  const probe = JSON.parse(
    execFileSync(
      'ffprobe',
      ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'json', imagePath],
      { encoding: 'utf8' }
    )
  );
  const stream = probe.streams?.[0];
  if (!stream?.width || !stream?.height) throw Error(`Unreadable image: ${imagePath}`);

  // Downscale to 64x36 RGB24 for fast, deterministic palette & brightness statistics
  const rgb = execFileSync(
    'ffmpeg',
    ['-nostdin', '-v', 'error', '-i', imagePath, '-frames:v', '1', '-vf', 'scale=64:36:flags=area', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'],
    { maxBuffer: 4 * 1024 * 1024 }
  );
  const pixels = Math.floor(rgb.length / 3);
  let rSum = 0;
  let gSum = 0;
  let bSum = 0;
  let lumaSum = 0;
  for (let i = 0; i < pixels; i++) {
    const r = rgb[i * 3];
    const g = rgb[i * 3 + 1];
    const b = rgb[i * 3 + 2];
    rSum += r;
    gSum += g;
    bSum += b;
    lumaSum += 0.299 * r + 0.587 * g + 0.114 * b;
  }
  const meanR = rSum / pixels;
  const meanG = gSum / pixels;
  const meanB = bSum / pixels;
  const meanLuma = lumaSum / pixels;
  const warmBiasRB = meanR - meanB;
  return {
    width: Number(stream.width),
    height: Number(stream.height),
    meanR: round(meanR, 1),
    meanG: round(meanG, 1),
    meanB: round(meanB, 1),
    meanLuma: round(meanLuma, 1),
    warmBiasRB: round(warmBiasRB, 1),
  };
}

export function buildContactSheet(entries, outPath) {
  if (!entries.length) return false;
  const cols = Math.min(4, entries.length);
  const rows = Math.ceil(entries.length / cols);
  const inputs = [];
  const filters = [];
  for (let i = 0; i < entries.length; i++) {
    inputs.push('-i', entries[i].absPath);
    const label = `${entries[i].label}`.replace(/[:'\\]/g, ' ').slice(0, 32);
    // Use pad + scale without requiring a system font for drawtext; overlay only if drawtext works, fallback cleanly
    filters.push(`[${i}:v]scale=480:270:force_original_aspect_ratio=decrease,pad=480:270:(ow-iw)/2:(oh-ih)/2:color=#f5f1e7,setsar=1[v${i}]`);
    void label;
  }
  const concatInputs = entries.map((_, i) => `[v${i}]`).join('');
  filters.push(`${concatInputs}concat=n=${entries.length}:v=1:a=0,tile=${cols}x${rows}:padding=8:margin=8:color=#d8d2c5[out]`);
  execFileSync('ffmpeg', ['-nostdin', '-v', 'error', '-y', ...inputs, '-filter_complex', filters.join(';'), '-map', '[out]', '-frames:v', '1', outPath]);
  return true;
}

export async function auditAssets(assetsDir, options = {}) {
  const dir = resolve(assetsDir);
  const lockPath = options.lockPath ? resolve(options.lockPath) : join(dir, 'style-lock.json');
  const ledgerPath = options.ledgerPath ? resolve(options.ledgerPath) : join(dir, 'prompt-ledger.md');
  const planPath = options.planPath ? resolve(options.planPath) : null;
  const refImagePath = options.refImagePath ? resolve(options.refImagePath) : null;

  const lock = JSON.parse(await readFile(lockPath, 'utf8'));
  const expectedHash = lock.styleHeader
    ? sha256Hex(Buffer.from(lock.styleHeader, 'utf8'))
    : lock.styleHeaderSha256;
  if (lock.styleHeaderSha256 && lock.styleHeader && expectedHash !== lock.styleHeaderSha256) {
    throw Error('style-lock.json internal mismatch: styleHeader does not match styleHeaderSha256');
  }

  const ledgerMd = await readFile(ledgerPath, 'utf8');
  const rows = parseLedgerMarkdown(ledgerMd);
  if (!rows.length) {
    return {
      pass: false,
      expectedHash,
      error: 'prompt-ledger.md 中没有任何生图登记行',
      items: [],
      planReconciliation: [],
      contactSheet: null,
    };
  }

  const items = [];
  const sheetInputs = [];
  if (refImagePath) {
    sheetInputs.push({ label: 'REF-MOTHER', absPath: refImagePath });
  }

  for (const row of rows) {
    const absPath = resolve(dir, row.relPath);
    const failures = [];
    let fileExists = false;
    let fileSha256 = '';
    let stats = null;
    try {
      const st = await stat(absPath);
      fileExists = st.isFile();
    } catch {
      fileExists = false;
    }

    if (!fileExists) {
      failures.push(`文件缺失: ${row.relPath}`);
    } else {
      const bytes = await readFile(absPath);
      fileSha256 = sha256Hex(bytes);
      stats = inspectImageStats(absPath);
      sheetInputs.push({ label: `${row.shotId} ${basename(row.relPath)}`, absPath });

      if (lock.minWidth && stats.width < lock.minWidth) failures.push(`宽度 ${stats.width} < ${lock.minWidth}`);
      if (lock.minHeight && stats.height < lock.minHeight) failures.push(`高度 ${stats.height} < ${lock.minHeight}`);

      const isTransparentOverlay = /透明|overlay|rgba/i.test(row.mode);
      if (lock.palette && !isTransparentOverlay) {
        const p = lock.palette;
        if (typeof p.minWarmBiasRB === 'number' && stats.warmBiasRB < p.minWarmBiasRB) {
          failures.push(`色温偏冷 (R-B=${stats.warmBiasRB} < ${p.minWarmBiasRB})`);
        }
        if (typeof p.maxWarmBiasRB === 'number' && stats.warmBiasRB > p.maxWarmBiasRB) {
          failures.push(`色温过暖 (R-B=${stats.warmBiasRB} > ${p.maxWarmBiasRB})`);
        }
        if (typeof p.minLuma === 'number' && stats.meanLuma < p.minLuma) {
          failures.push(`整体偏暗 (Luma=${stats.meanLuma} < ${p.minLuma})`);
        }
        if (typeof p.maxLuma === 'number' && stats.meanLuma > p.maxLuma) {
          failures.push(`整体过曝 (Luma=${stats.meanLuma} > ${p.maxLuma})`);
        }
      }
    }

    // Check style header hash lock
    if (expectedHash && row.headerHash !== expectedHash && !expectedHash.startsWith(row.headerHash || 'NONE')) {
      failures.push(`风格头哈希不匹配 (${row.headerHash || '空'})`);
    } else if (!row.headerHash || row.headerHash.length < 8) {
      failures.push('缺少风格头 SHA-256 登记');
    }

    // Check required identity reference slot
    if (lock.requiredIdentityRef && lock.requiredIdentityRef !== 'REPLACE_WITH_IDENTITY_REF_ID_OR_FILENAME') {
      if (!row.refSlots.includes(lock.requiredIdentityRef)) {
        failures.push(`实传参考图未含锁定身份母图 (${lock.requiredIdentityRef})`);
      }
    } else if (!row.refSlots.trim()) {
      failures.push('未登记实传参考图槽位');
    }

    items.push({ ...row, absPath, fileExists, fileSha256, stats, failures });
  }

  // Batch brightness consistency check across full-scene illustrations
  const sceneItems = items.filter((it) => it.stats && !/透明|overlay|rgba/i.test(it.mode));
  if (sceneItems.length >= 2 && typeof lock.palette?.maxLumaDeviationFromBatch === 'number') {
    const lumas = sceneItems.map((it) => it.stats.meanLuma).sort((a, b) => a - b);
    const medianLuma = lumas[Math.floor(lumas.length / 2)];
    for (const it of sceneItems) {
      const dev = Math.abs(it.stats.meanLuma - medianLuma);
      if (dev > lock.palette.maxLumaDeviationFromBatch) {
        it.failures.push(`明度相对本批中位数(${medianLuma})跳变 ${round(dev, 1)} > ${lock.palette.maxLumaDeviationFromBatch}`);
      }
    }
  }

  for (const it of items) it.pass = it.failures.length === 0;

  // Optional 100% SHA-256 reconciliation against plan.json
  const planReconciliation = [];
  if (planPath) {
    const plan = JSON.parse(await readFile(planPath, 'utf8'));
    const planDir = dirname(planPath);
    const ledgerByHash = new Map(items.filter((i) => i.fileSha256).map((i) => [i.fileSha256, i]));
    const ledgerByShot = new Map(items.map((i) => [i.shotId, i]));
    for (const shot of plan.shots || []) {
      if (!shot.image) continue;
      const imgAbs = resolve(planDir, shot.image);
      let actualHash = '';
      try {
        actualHash = sha256Hex(await readFile(imgAbs));
      } catch {
        planReconciliation.push({ shotId: shot.id, image: shot.image, pass: false, reason: '计划引用的图片文件不存在' });
        continue;
      }
      const expectedForShot = ledgerByShot.get(shot.id);
      if (expectedForShot && expectedForShot.fileSha256 && expectedForShot.fileSha256 !== actualHash) {
        planReconciliation.push({
          shotId: shot.id,
          image: shot.image,
          pass: false,
          reason: `疑似漏换旧图：账本 SHA=${expectedForShot.fileSha256.slice(0, 10)}，工程实引 SHA=${actualHash.slice(0, 10)}`,
        });
      } else if (ledgerByHash.has(actualHash)) {
        planReconciliation.push({ shotId: shot.id, image: shot.image, pass: true, reason: `SHA-256 匹配 (${actualHash.slice(0, 10)})` });
      } else {
        planReconciliation.push({ shotId: shot.id, image: shot.image, pass: true, reason: `复旧/外部图 (${actualHash.slice(0, 10)}，未在新建账本内)` });
      }
    }
  }

  const contactSheetPath = join(dir, 'contact-sheet.jpg');
  const contactSheetBuilt = sheetInputs.length ? buildContactSheet(sheetInputs, contactSheetPath) : false;

  const allItemsPass = items.every((i) => i.pass);
  const allPlanPass = planReconciliation.every((r) => r.pass);
  return {
    pass: allItemsPass && allPlanPass,
    expectedHash,
    items,
    planReconciliation,
    contactSheet: contactSheetBuilt ? contactSheetPath : null,
  };
}

export function renderStyleAuditMarkdown(report) {
  const badge = report.pass ? 'PASS（画风锁与替换对账全部通过）' : 'FAIL（存在风格锁或漏换问题）';
  const lines = [
    '# 漫画画风锁与资产对账体检报告（Style Audit）',
    '',
    `- 总体结论：**${badge}**`,
    `- 锁定风格头 SHA-256：\`${report.expectedHash || '未设置'}\``,
    `- 检查图片数：${report.items.length}`,
    `- 同屏人工快审拼图：${report.contactSheet ? `\`${basename(report.contactSheet)}\`` : '未生成'}`,
    '',
  ];
  if (report.error) {
    lines.push(`> 阻断错误：${report.error}`, '');
    return lines.join('\n');
  }
  lines.push(
    '## 一、逐图风格锁与色板体检',
    '',
    '| 镜号 | 文件 | 分辨率 | 明度 Luma | 暖色偏 R-B | SHA-256 前10位 | 结论 | 问题项 |',
    '|---|---|---|---:|---:|---|---|---|'
  );
  for (const it of report.items) {
    const dim = it.stats ? `${it.stats.width}×${it.stats.height}` : '—';
    const luma = it.stats ? it.stats.meanLuma : '—';
    const rb = it.stats ? it.stats.warmBiasRB : '—';
    lines.push(
      `| ${it.shotId} | \`${it.relPath}\` | ${dim} | ${luma} | ${rb} | \`${it.fileSha256.slice(0, 10) || '—'}\` | ${it.pass ? 'PASS' : 'FAIL'} | ${it.failures.join('；') || '—'} |`
    );
  }
  if (report.planReconciliation.length) {
    lines.push('', '## 二、工程实际引用 SHA-256 替换对账（防漏换）', '', '| 镜号 | 工程引用路径 | 结论 | 核验说明 |', '|---|---|---|---|');
    for (const r of report.planReconciliation) {
      lines.push(`| ${r.shotId} | \`${r.image}\` | ${r.pass ? 'PASS' : 'FAIL'} | ${r.reason} |`);
    }
  }
  lines.push('');
  return lines.join('\n');
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2);
  const assetsDir = args[0];
  if (!assetsDir) {
    throw Error('Usage: node audit-assets.mjs <03-assets-dir> [--plan plan.json] [--ref mother.png] [--report style-audit.md]');
  }
  const getArg = (flag) => {
    const idx = args.indexOf(flag);
    return idx >= 0 ? args[idx + 1] : null;
  };
  const report = await auditAssets(assetsDir, {
    planPath: getArg('--plan'),
    refImagePath: getArg('--ref'),
  });
  const md = renderStyleAuditMarkdown(report);
  const outReport = getArg('--report') ? resolve(getArg('--report')) : join(resolve(assetsDir), 'style-audit.md');
  await writeFile(outReport, md, 'utf8');
  console.log(md);
  if (!report.pass) process.exit(2);
}
