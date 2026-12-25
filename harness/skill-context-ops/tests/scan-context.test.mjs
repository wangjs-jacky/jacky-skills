import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { scanContext } from "../scripts/scan-context.mjs";

test("scanContext detects active, dual-written manual, half-configured, broken links, cross-root dups, and config toggles", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "skill-context-ops-test-"));
  const agentsDir = path.join(tmp, "agents");
  const codexDir = path.join(tmp, "codex");
  fs.mkdirSync(agentsDir, { recursive: true });
  fs.mkdirSync(codexDir, { recursive: true });

  // 1. Active skill shared via symlink
  const realActive = path.join(tmp, "repo", "active-ops");
  fs.mkdirSync(realActive, { recursive: true });
  fs.writeFileSync(path.join(realActive, "SKILL.md"), "---\nname: active-ops\ndescription: Short active OPS\n---\n# Active\n");
  fs.symlinkSync(realActive, path.join(agentsDir, "active-ops"));
  fs.symlinkSync(realActive, path.join(codexDir, "active-ops"));

  // 2. Properly dual-written manual skill
  const realManual = path.join(tmp, "repo", "manual-tool");
  fs.mkdirSync(path.join(realManual, "agents"), { recursive: true });
  fs.writeFileSync(path.join(realManual, "SKILL.md"), "---\nname: manual-tool\ndescription: Manual tool\ndisable-model-invocation: true\n---\n# Manual\n");
  fs.writeFileSync(path.join(realManual, "agents", "openai.yaml"), "policy:\n  allow_implicit_invocation: false\n");
  fs.symlinkSync(realManual, path.join(agentsDir, "manual-tool"));
  fs.symlinkSync(realManual, path.join(codexDir, "manual-tool"));

  // 3. Half-configured skill (only disable-model-invocation, missing openai.yaml)
  const halfDir = path.join(agentsDir, "half-manual");
  fs.mkdirSync(halfDir, { recursive: true });
  fs.writeFileSync(path.join(halfDir, "SKILL.md"), "---\nname: half-manual\ndescription: Half\ndisable-model-invocation: true\n---\n# Half\n");

  // 4. Cross-root independent duplicate directories
  fs.mkdirSync(path.join(agentsDir, "dup-skill"), { recursive: true });
  fs.writeFileSync(path.join(agentsDir, "dup-skill", "SKILL.md"), "---\nname: dup-skill\ndescription: Dup\n---\n# Dup\n");
  fs.mkdirSync(path.join(codexDir, "dup-skill"), { recursive: true });
  fs.writeFileSync(path.join(codexDir, "dup-skill", "SKILL.md"), "---\nname: dup-skill\ndescription: Dup\n---\n# Dup\n");

  // 5. Broken symlink in codex
  fs.symlinkSync(path.join(tmp, "does-not-exist"), path.join(codexDir, "dead-link"));

  // 6. Global MDs & Codex config.toml
  const claudeMd = path.join(tmp, "CLAUDE.md");
  const codexMd = path.join(tmp, "AGENTS.md");
  const codexConfig = path.join(tmp, "config.toml");
  fs.writeFileSync(claudeMd, "# Claude\nRule 1\n");
  fs.writeFileSync(codexMd, "# Codex\nRule 1\nRule 2\n");
  fs.writeFileSync(
    codexConfig,
    `[plugins."browser@openai-bundled"]\nenabled = false\n\n[plugins."plan@openai-bundled"]\nenabled = true\n\n[mcp_servers.cloudflare]\nurl = "https://example.com"\nenabled = false\n\n[mcp_servers.paws_desktop]\ncommand = "paws"\nenabled = true\n`
  );

  const res = scanContext({ agentsDir, codexDir, claudeMd, codexMd, codexConfig });
  assert.equal(res.agents.activeCount, 2);
  assert.equal(res.agents.manualCount, 2);
  assert.equal(res.codex.activeCount, 2);
  assert.equal(res.codex.manualCount, 1);
  assert.deepEqual(res.codex.broken, ["dead-link"]);
  assert.deepEqual(res.diagnostics.crossRootDuplicates, ["dup-skill"]);
  assert.equal(res.diagnostics.halfConfigured.length, 1);
  assert.equal(res.diagnostics.halfConfigured[0].id, "half-manual");
  assert.deepEqual(res.codexConfig.disabledMcps, ["cloudflare"]);
  assert.deepEqual(res.codexConfig.enabledMcps, ["paws_desktop"]);
  assert.deepEqual(res.codexConfig.disabledPlugins, ["browser@openai-bundled"]);
  assert.deepEqual(res.codexConfig.enabledPlugins, ["plan@openai-bundled"]);

  fs.rmSync(tmp, { recursive: true, force: true });
});
