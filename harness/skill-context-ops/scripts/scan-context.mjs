#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { fileURLToPath } from "node:url";

export function estimateTokens(text, mode = "mid") {
  let cjk = 0;
  let asciiWord = 0;
  let other = 0;
  for (const ch of text || "") {
    const cp = ch.codePointAt(0);
    if (
      (cp >= 0x4e00 && cp <= 0x9fff) ||
      (cp >= 0x3400 && cp <= 0x4dbf) ||
      (cp >= 0x3000 && cp <= 0x303f) ||
      (cp >= 0xff00 && cp <= 0xffef)
    ) {
      cjk++;
    } else if ((cp >= 0x30 && cp <= 0x39) || (cp >= 0x41 && cp <= 0x5a) || (cp >= 0x61 && cp <= 0x7a)) {
      asciiWord++;
    } else {
      other++;
    }
  }
  const cjkMul = mode === "claude" ? 1.4 : mode === "o200k" ? 0.95 : 1.15;
  return Math.round(cjk * cjkMul + asciiWord * 0.25 + other * 0.38);
}

export function parseFrontmatter(content) {
  const m = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!m) return { name: "", description: "", disableModelInvocation: false };
  const lines = m[1].split(/\r?\n/);
  const data = {};
  let currentKey = null;
  let mode = null;
  let buf = [];
  const flush = () => {
    if (currentKey !== null) {
      data[currentKey] = buf.join(mode === ">" ? " " : "\n").trim();
      currentKey = null;
      mode = null;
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
      mode = val[0];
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

function hasCodexExplicitOnly(realDir) {
  const oai = path.join(realDir, "agents", "openai.yaml");
  if (!fs.existsSync(oai)) return false;
  try {
    return /^\s*allow_implicit_invocation\s*:\s*false\s*$/m.test(fs.readFileSync(oai, "utf8"));
  } catch {
    return false;
  }
}

function scanRoot(rootDir) {
  const map = new Map();
  if (!rootDir || !fs.existsSync(rootDir)) return map;
  for (const entry of fs.readdirSync(rootDir).sort()) {
    if (entry.startsWith(".")) continue;
    const fullPath = path.join(rootDir, entry);
    let broken = false;
    let realPath = fullPath;
    try {
      realPath = fs.realpathSync(fullPath);
      if (!fs.statSync(realPath).isDirectory()) continue;
    } catch {
      broken = true;
    }
    const skillMd = path.join(fullPath, "SKILL.md");
    const hasSkillMd = !broken && fs.existsSync(skillMd);
    let fm = { name: "", description: "", disableModelInvocation: false };
    let bodyLines = 0;
    let bodyTokens = 0;
    if (hasSkillMd) {
      const content = fs.readFileSync(skillMd, "utf8");
      fm = parseFrontmatter(content);
      bodyLines = content.split(/\r?\n/).length;
      bodyTokens = estimateTokens(content);
    }
    const codexExplicitOnly = !broken && hasCodexExplicitOnly(realPath);
    const catalogLine = `- ${fm.name || entry} (${skillMd}): ${fm.description}`;
    map.set(entry, {
      id: entry,
      name: fm.name || entry,
      broken,
      hasSkillMd,
      realPath,
      disableModelInvocation: fm.disableModelInvocation,
      codexExplicitOnly,
      descChars: fm.description.length,
      catalogLineChars: catalogLine.length,
      catalogLineTokens: estimateTokens(catalogLine),
      catalogLineTokensClaude: estimateTokens(catalogLine, "claude"),
      catalogLineTokensO200k: estimateTokens(catalogLine, "o200k"),
      bodyLines,
      bodyTokens,
    });
  }
  return map;
}

function measureMarkdownFile(filePath) {
  if (!filePath || !fs.existsSync(filePath)) return { exists: false, lines: 0, chars: 0, tokens: 0, tokensClaude: 0 };
  const text = fs.readFileSync(filePath, "utf8");
  return {
    exists: true,
    lines: text.split(/\r?\n/).length,
    chars: text.length,
    tokens: estimateTokens(text),
    tokensClaude: estimateTokens(text, "claude"),
  };
}

function parseCodexConfigToggles(configPath) {
  const out = { exists: false, enabledMcps: [], disabledMcps: [], enabledPlugins: [], disabledPlugins: [] };
  if (!configPath || !fs.existsSync(configPath)) return out;
  out.exists = true;
  const text = fs.readFileSync(configPath, "utf8");
  const blocks = text.split(/\r?\n(?=\[)/);
  for (const block of blocks) {
    const first = block.split(/\r?\n/)[0].trim();
    const enabledMatch = block.match(/^\s*enabled\s*=\s*(true|false)/m);
    const isEnabled = enabledMatch ? enabledMatch[1] === "true" : true;
    const mcpMatch = first.match(/^\[mcp_servers\.([A-Za-z0-9_-]+)\]$/);
    if (mcpMatch) {
      (isEnabled ? out.enabledMcps : out.disabledMcps).push(mcpMatch[1]);
      continue;
    }
    const plugMatch = first.match(/^\[plugins\."([^"]+)"\]$/);
    if (plugMatch) {
      (isEnabled ? out.enabledPlugins : out.disabledPlugins).push(plugMatch[1]);
    }
  }
  return out;
}

export function scanContext({
  agentsDir = path.join(os.homedir(), ".agents", "skills"),
  codexDir = path.join(os.homedir(), ".codex", "skills"),
  claudeMd = path.join(os.homedir(), ".claude", "CLAUDE.md"),
  codexMd = path.join(os.homedir(), ".codex", "AGENTS.md"),
  codexConfig = path.join(os.homedir(), ".codex", "config.toml"),
} = {}) {
  const agents = scanRoot(agentsDir);
  const codex = scanRoot(codexDir);

  const agentsActive = [...agents.values()].filter((s) => !s.broken && s.hasSkillMd && !s.disableModelInvocation);
  const agentsManual = [...agents.values()].filter((s) => !s.broken && s.hasSkillMd && s.disableModelInvocation);
  const agentsBroken = [...agents.values()].filter((s) => s.broken).map((s) => s.id);

  const codexActive = [...codex.values()].filter((s) => !s.broken && s.hasSkillMd && !s.codexExplicitOnly);
  const codexManual = [...codex.values()].filter((s) => !s.broken && s.hasSkillMd && s.codexExplicitOnly);
  const codexBroken = [...codex.values()].filter((s) => s.broken).map((s) => s.id);

  const crossRootDuplicates = [];
  const halfConfigured = [];
  for (const [id, a] of agents.entries()) {
    if (!a.broken && a.hasSkillMd && a.disableModelInvocation !== a.codexExplicitOnly) {
      halfConfigured.push({ id, disableModelInvocation: a.disableModelInvocation, codexExplicitOnly: a.codexExplicitOnly });
    }
    const c = codex.get(id);
    if (c && !a.broken && !c.broken && a.realPath !== c.realPath) {
      crossRootDuplicates.push(id);
    }
  }

  const verboseDescriptions = [...agentsActive]
    .filter((s) => s.catalogLineTokens > 105)
    .sort((a, b) => b.catalogLineTokens - a.catalogLineTokens)
    .map((s) => ({ id: s.id, tokens: s.catalogLineTokens, descChars: s.descChars }));

  const heavyBodies = [...agentsActive]
    .filter((s) => s.bodyLines > 400)
    .sort((a, b) => b.bodyLines - a.bodyLines)
    .map((s) => ({ id: s.id, bodyLines: s.bodyLines, bodyTokens: s.bodyTokens }));

  return {
    scannedAt: new Date().toLocaleDateString("sv-SE"),
    agents: {
      activeCount: agentsActive.length,
      manualCount: agentsManual.length,
      brokenCount: agentsBroken.length,
      broken: agentsBroken,
      activeChars: agentsActive.reduce((acc, s) => acc + s.catalogLineChars, 0),
      activeTokens: agentsActive.reduce((acc, s) => acc + s.catalogLineTokens, 0),
      activeTokensClaude: agentsActive.reduce((acc, s) => acc + s.catalogLineTokensClaude, 0),
      activeTokensO200k: agentsActive.reduce((acc, s) => acc + s.catalogLineTokensO200k, 0),
    },
    codex: {
      activeCount: codexActive.length,
      manualCount: codexManual.length,
      brokenCount: codexBroken.length,
      broken: codexBroken,
      activeChars: codexActive.reduce((acc, s) => acc + s.catalogLineChars, 0),
      activeTokens: codexActive.reduce((acc, s) => acc + s.catalogLineTokens, 0),
    },
    globalInstructions: {
      claudeMd: measureMarkdownFile(claudeMd),
      codexMd: measureMarkdownFile(codexMd),
    },
    codexConfig: parseCodexConfigToggles(codexConfig),
    diagnostics: {
      crossRootDuplicates,
      halfConfigured,
      verboseDescriptions,
      heavyBodies,
    },
  };
}

function parseArgs(argv) {
  const opts = { json: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--json") opts.json = true;
    else if (a === "--agents-dir") opts.agentsDir = argv[++i];
    else if (a === "--codex-dir") opts.codexDir = argv[++i];
    else if (a === "--claude-md") opts.claudeMd = argv[++i];
    else if (a === "--codex-md") opts.codexMd = argv[++i];
    else if (a === "--codex-config") opts.codexConfig = argv[++i];
  }
  return opts;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const opts = parseArgs(process.argv.slice(2));
  const res = scanContext(opts);
  if (opts.json) {
    console.log(JSON.stringify(res, null, 2));
  } else {
    console.log(`Context Audit (${res.scannedAt})`);
    console.log(`- ~/.agents/skills: ${res.agents.activeCount} active (~${res.agents.activeTokens} tok | Claude ~${res.agents.activeTokensClaude} | o200k ~${res.agents.activeTokensO200k}), ${res.agents.manualCount} manual, ${res.agents.brokenCount} broken`);
    console.log(`- ~/.codex/skills : ${res.codex.activeCount} active (~${res.codex.activeTokens} tok), ${res.codex.manualCount} manual, ${res.codex.brokenCount} broken`);
    console.log(`- Global MDs      : AGENTS.md ${res.globalInstructions.codexMd.lines}L (~${res.globalInstructions.codexMd.tokens} tok) | CLAUDE.md ${res.globalInstructions.claudeMd.lines}L (~${res.globalInstructions.claudeMd.tokens} tok)`);
    console.log(`- Codex Toggles   : MCP on=${res.codexConfig.enabledMcps.length} off=${res.codexConfig.disabledMcps.length} | Plugins on=${res.codexConfig.enabledPlugins.length} off=${res.codexConfig.disabledPlugins.length}`);
    console.log(`- Diagnostics     : crossRootDups=${res.diagnostics.crossRootDuplicates.length}, halfConfigured=${res.diagnostics.halfConfigured.length}, verboseDesc(>105t)=${res.diagnostics.verboseDescriptions.length}, heavyBodies(>400L)=${res.diagnostics.heavyBodies.length}`);
  }
}
