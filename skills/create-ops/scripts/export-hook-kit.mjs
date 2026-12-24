#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { PROTOCOL_VERSION, RUNTIME_VERSION } from '../assets/ops-hook.mjs';

const args = process.argv.slice(2);
try {
  if (args.length !== 2 || args[0] !== '--output' || !args[1]) throw new Error('Usage: node export-hook-kit.mjs --output NEW_DIRECTORY');
  const output = path.resolve(args[1]);
  if (fs.existsSync(output)) throw new Error('Destination already exists; choose a new directory');
  const root = fileURLToPath(new URL('../', import.meta.url));
  const files = ['assets/ops-hook.mjs', 'scripts/install-hooks.mjs'];
  const entries = files.map(name => ({ path: name, bytes: fs.readFileSync(path.join(root, name)) }));
  const readme = `# OPS Hook Kit ${RUNTIME_VERSION}

Optional shared Hook enhancement for ordinary OPS Skills. Requires Node.js 20+;
installation currently supports macOS/Linux POSIX shells. No j-skills, plugin,
npm package, network, API key or create-ops installation is required.

Install each OPS Skill normally (including its ops-hooks.json). Then, from this
kit, preview the exact user-level changes for the current host:

    node scripts/install-hooks.mjs --host codex
    node scripts/install-hooks.mjs --host claude-code

Run only the relevant host command. Review the displayed targets and hooks;
after the user's approval append --apply to that command. Existing equivalent
authorization can be reused. Default behavior is observe: no blocking/context
injection. The dispatcher is copied once to ~/.ops-runtime/ops-hook.mjs; all
events call it and new declarations are discovered automatically. Standard user
Skill directories are scanned. Use --skill-root PATH for another explicit root.
Project discovery is off by default.

Writing configuration is separate from host activation. Codex requires exact
Hook hash review/trust via /hooks. Do not edit internal trust records. Verify a
real hook event before claiming activation. Existing global OPS rules remain.

Inspect observations:

    node ~/.ops-runtime/ops-hook.mjs report
    node ~/.ops-runtime/ops-hook.mjs discover

Read/write signals are observations, not proof of comprehension or knowledge
quality. Shell reads are candidates, not confirmed reads. Unsupported tools,
composed code and Bash writes may be unobserved. Event files contain hashed
identifiers and signal types, never raw commands/prompts/responses or file paths.
Logs are local, owner-only and are not uploaded. Reports flag bounded log tails.

Remove only this kit's Hook registrations (runtime/logs/backups remain):

    node scripts/install-hooks.mjs --host codex --uninstall

Review, then append --apply. Use the original --runtime-dir if customized.
Runtime changes require --update-runtime and renewed host trust review; a newer
installed runtime or incompatible protocol is never silently overwritten.

manifest.json lists SHA-256 digests of this kit's files. These verify accidental
corruption, not publisher authenticity; obtain the kit from a trusted source.
`;
  entries.push({ path: 'README.md', bytes: Buffer.from(readme) });
  const manifest = { protocolVersion: PROTOCOL_VERSION, runtimeVersion: RUNTIME_VERSION,
    files: entries.map(item => ({ path: item.path, sha256: createHash('sha256').update(item.bytes).digest('hex') })) };
  // Exclusive creation prevents accidentally exporting over a source Skill.
  fs.mkdirSync(output, { mode: 0o700 });
  for (const item of entries) {
    const destination = path.join(output, item.path);
    fs.mkdirSync(path.dirname(destination), { recursive: true, mode: 0o700 });
    fs.writeFileSync(destination, item.bytes, { flag: 'wx', mode: 0o600 });
  }
  fs.writeFileSync(path.join(output, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n', { flag: 'wx', mode: 0o600 });
  process.stdout.write(JSON.stringify({ output, ...manifest }, null, 2) + '\n');
} catch (error) { process.stderr.write(`OPS Hook kit: ${error.message}\n`); process.exitCode = 1; }
