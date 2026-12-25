#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SKILL_ROOT = path.resolve(__dirname, "..");

export function parseFrontmatter(content) {
  const m = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!m) return { name: "", description: "", disableModelInvocation: false };
  const lines = m[1].split(/\r?\n/);
  const data = {};
  let currentKey = null;
  let multilineMode = null;
  let buf = [];

  const flush = () => {
    if (currentKey !== null) {
      data[currentKey] = buf.join(multilineMode === ">" ? " " : "\n").trim();
      currentKey = null;
      multilineMode = null;
      buf = [];
    }
  };

  for (const line of lines) {
    if (currentKey !== null) {
      if (/^\s+/.test(line) || line.trim() === "") {
        buf.push(line.replace(/^\s{2}/, "").trim());
        continue;
      }
      flush();
    }
    const kv = line.match(/^([A-Za-z0-9_-]+)\s*:\s*(.*)$/);
    if (!kv) continue;
    const key = kv[1];
    let val = kv[2].trim();
    if (val === "|" || val === ">" || val === "|-" || val === ">-") {
      currentKey = key;
      multilineMode = val[0];
      buf = [];
    } else {
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      data[key] = val;
    }
  }
  flush();

  return {
    name: data.name || "",
    description: data.description || "",
    disableModelInvocation: String(data["disable-model-invocation"] || "").toLowerCase() === "true",
  };
}

function hasCodexExplicitOnly(skillDir) {
  const yamlPath = path.join(skillDir, "agents", "openai.yaml");
  if (!fs.existsSync(yamlPath)) return false;
  try {
    const raw = fs.readFileSync(yamlPath, "utf8");
    return /^\s*allow_implicit_invocation\s*:\s*false\s*$/m.test(raw);
  } catch {
    return false;
  }
}

function summarize(desc, maxLen = 78) {
  const clean = (desc || "").replace(/\s+/g, " ").replace(/\|/g, "／").trim();
  if (clean.length <= maxLen) return clean;
  return clean.slice(0, maxLen - 1).trimEnd() + "…";
}

function scanManualRoot(rootDir, seenRealPaths) {
  const items = [];
  if (!rootDir || !fs.existsSync(rootDir)) return items;
  for (const entry of fs.readdirSync(rootDir).sort()) {
    if (entry.startsWith(".")) continue;
    const fullPath = path.join(rootDir, entry);
    let realDir;
    try {
      realDir = fs.realpathSync(fullPath);
      if (!fs.statSync(realDir).isDirectory()) continue;
    } catch {
      continue;
    }
    const skillMd = path.join(fullPath, "SKILL.md");
    if (!fs.existsSync(skillMd)) continue;
    const fm = parseFrontmatter(fs.readFileSync(skillMd, "utf8"));
    const codexManual = hasCodexExplicitOnly(realDir);
    if (!fm.disableModelInvocation && !codexManual) continue;
    if (seenRealPaths.has(realDir)) continue;
    seenRealPaths.add(realDir);
    items.push({
      id: fm.name || entry,
      trigger: `/${fm.name || entry} · $${fm.name || entry}`,
      summary: summarize(fm.description),
      skillMdPath: skillMd,
    });
  }
  return items;
}

function scanParkedRoot(parkedDir) {
  const groups = new Map();
  if (!parkedDir || !fs.existsSync(parkedDir)) return groups;
  const walk = (dir, groupName, depth = 0) => {
    if (depth > 3) return;
    let entries;
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
    } catch {
      return;
    }
    for (const e of entries) {
      if (e.name.startsWith(".")) continue;
      const p = path.join(dir, e.name);
      if (!e.isDirectory()) continue;
      const skillMd = path.join(p, "SKILL.md");
      if (fs.existsSync(skillMd)) {
        const fm = parseFrontmatter(fs.readFileSync(skillMd, "utf8"));
        const bucket = groupName || "general";
        if (!groups.has(bucket)) groups.set(bucket, []);
        groups.get(bucket).push({
          id: fm.name || e.name,
          summary: summarize(fm.description),
          skillMdPath: skillMd,
        });
      } else {
        walk(p, groupName ? `${groupName}/${e.name}` : e.name, depth + 1);
      }
    }
  };
  walk(parkedDir, "");
  return groups;
}

export function buildCatalog({
  agentsDir = path.join(os.homedir(), ".agents", "skills"),
  codexDir = path.join(os.homedir(), ".codex", "skills"),
  parkedDir = path.join(os.homedir(), ".agents", "skills-parked"),
  outFile = path.join(SKILL_ROOT, "local", "catalog.md"),
} = {}) {
  const seen = new Set();
  const manual = [
    ...scanManualRoot(agentsDir, seen),
    ...scanManualRoot(codexDir, seen),
  ].sort((a, b) => a.id.localeCompare(b.id));
  const parkedGroups = scanParkedRoot(parkedDir);
  const parkedTotal = [...parkedGroups.values()].reduce((s, arr) => s + arr.length, 0);

  const today = new Date().toLocaleDateString("sv-SE");
  const lines = [
    "# 本机按需 Skill 索引（自动生成）",
    "",
    `> 更新日期：${today} · 手动触发：${manual.length} 个 · 已封存按需：${parkedTotal} 个 · 刷新命令：\`node scripts/rebuild_catalog.mjs\``,
    "",
    "## 1. 手动触发 Skills（仅按需读取，不常驻系统提示词）",
    "",
    "| Skill | 命令 | 用途摘要 | SKILL.md |",
    "| --- | --- | --- | --- |",
    ...manual.map((m) => `| \`${m.id}\` | \`${m.trigger}\` | ${m.summary} | \`${m.skillMdPath}\` |`),
    "",
  ];

  if (parkedTotal > 0) {
    lines.push("## 2. 已封存按需 Skills（skills-parked）", "");
    for (const [group, items] of parkedGroups.entries()) {
      lines.push(`### ${group} (${items.length})`, "");
      lines.push("| Skill | 用途摘要 | SKILL.md |", "| --- | --- | --- |");
      for (const it of items) {
        lines.push(`| \`${it.id}\` | ${it.summary} | \`${it.skillMdPath}\` |`);
      }
      lines.push("");
    }
  }

  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  fs.writeFileSync(outFile, lines.join("\n"), "utf8");
  return { outFile, manualCount: manual.length, parkedCount: parkedTotal };
}

function parseCliArgs(argv) {
  const opts = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--agents-dir") opts.agentsDir = argv[++i];
    else if (a === "--codex-dir") opts.codexDir = argv[++i];
    else if (a === "--parked-dir") opts.parkedDir = argv[++i];
    else if (a === "--out") opts.outFile = argv[++i];
  }
  return opts;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const res = buildCatalog(parseCliArgs(process.argv.slice(2)));
  console.log(JSON.stringify(res, null, 2));
}
