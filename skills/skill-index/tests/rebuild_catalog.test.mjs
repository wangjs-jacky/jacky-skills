import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { buildCatalog } from "../scripts/rebuild_catalog.mjs";

test("buildCatalog indexes manual-only and parked skills while skipping always-on skills", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "skill-index-test-"));
  const agentsDir = path.join(tmp, "agents");
  const codexDir = path.join(tmp, "codex");
  const parkedDir = path.join(tmp, "parked");
  const outFile = path.join(tmp, "local", "catalog.md");

  // Always-on skill (should be skipped)
  fs.mkdirSync(path.join(agentsDir, "active-skill"), { recursive: true });
  fs.writeFileSync(
    path.join(agentsDir, "active-skill", "SKILL.md"),
    "---\nname: active-skill\ndescription: Always active skill\n---\n# Active\n"
  );

  // Manual-only via disable-model-invocation
  fs.mkdirSync(path.join(agentsDir, "manual-alpha"), { recursive: true });
  fs.writeFileSync(
    path.join(agentsDir, "manual-alpha", "SKILL.md"),
    "---\nname: manual-alpha\ndescription: Handle alpha tasks manually\ndisable-model-invocation: true\n---\n# Alpha\n"
  );

  // Manual-only via Codex openai.yaml only
  fs.mkdirSync(path.join(codexDir, "manual-beta", "agents"), { recursive: true });
  fs.writeFileSync(
    path.join(codexDir, "manual-beta", "SKILL.md"),
    "---\nname: manual-beta\ndescription: Handle beta tasks\n---\n# Beta\n"
  );
  fs.writeFileSync(
    path.join(codexDir, "manual-beta", "agents", "openai.yaml"),
    "policy:\n  allow_implicit_invocation: false\n"
  );

  // Parked skill
  fs.mkdirSync(path.join(parkedDir, "cloudflare", "wrangler"), { recursive: true });
  fs.writeFileSync(
    path.join(parkedDir, "cloudflare", "wrangler", "SKILL.md"),
    "---\nname: wrangler\ndescription: Cloudflare Workers CLI helper\n---\n# Wrangler\n"
  );

  const res = buildCatalog({ agentsDir, codexDir, parkedDir, outFile });
  assert.equal(res.manualCount, 2);
  assert.equal(res.parkedCount, 1);

  const content = fs.readFileSync(outFile, "utf8");
  assert.ok(content.includes("`manual-alpha`"));
  assert.ok(content.includes("`manual-beta`"));
  assert.ok(content.includes("`wrangler`"));
  assert.ok(!content.includes("`active-skill`"));

  fs.rmSync(tmp, { recursive: true, force: true });
});
