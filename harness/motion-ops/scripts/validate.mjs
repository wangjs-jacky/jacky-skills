#!/usr/bin/env node
import {readFile, readdir, realpath} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {resolve, relative, dirname, extname, isAbsolute, sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {libraryPaths, isPrivateLibraryEntry} from './library-snapshot.mjs';
import {validateReferences} from './reference-metadata.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
if (args.length > 1 || (args.length === 1 && args[0] !== '--core')) {
  console.error('Usage: node scripts/validate.mjs [--core]');
  process.exit(2);
}
const core = args[0] === '--core';
const errors = [], counts = {files: 0, links: 0, effects: 0, scenes: 0, guides: 0, snapshotFiles: 0};
const archivePaths = new Set();
const inside = p => { const r = relative(root, p); return r !== '..' && !r.startsWith('..' + sep) && !isAbsolute(r); };
async function check(from, raw, allowsArchive = false) {
  if (!raw || /^(?:https?:|data:|mailto:|tel:|#|blob:)/i.test(raw)) return;
  if (raw.includes('${')) return; // Dynamic source-demo URLs require runtime checks.
  let clean;
  try { clean = decodeURIComponent(raw.split(/[?#]/)[0]); } catch { errors.push(`Invalid URL in ${relative(root, from)}: ${raw}`); return; }
  if (!clean) return;
  const path = resolve(dirname(from), clean);
  counts.links++;
  if (!inside(path)) { errors.push(`Outside package: ${relative(root, from)} → ${raw}`); return; }
  try { if (!inside(await realpath(path))) errors.push(`External symlink: ${relative(root, path)}`); }
  catch (error) {
    if (allowsArchive && error.code === 'ENOENT' && archivePaths.has(relative(root, path))) return;
    errors.push(`Missing: ${relative(root, from)} → ${raw}`);
  }
}
async function walk(dir) {
  for (const item of await readdir(dir, {withFileTypes: true})) {
    if (isPrivateLibraryEntry(item.name)) continue;
    const path = resolve(dir, item.name);
    if (item.isSymbolicLink()) { errors.push('Unexpected symlink: ' + relative(root, path)); continue; }
    if (item.isDirectory()) { await walk(path); continue; }
    counts.files++;
    const type = extname(path);
    if (!['.md', '.html', '.css', '.js', '.mjs'].includes(type)) continue;
    const content = await readFile(path, 'utf8');
    let urls = [];
    if (type === '.md') urls = [...content.matchAll(/\]\(([^\s)]+)(?:\s+"[^"]*")?\)/g)].map(m => m[1]);
    if (type === '.html') urls = [...content.matchAll(/(?:src|href)=["']([^"']+)["']/g)].map(m => m[1]);
    if (type === '.css') urls = [...content.matchAll(/url\(["']?([^)'"\s]+)["']?\)/g)].map(m => m[1]);
    if (type === '.js' || type === '.mjs') urls = [...content.matchAll(/(?:from\s*|import\s*(?:\(\s*)?)["'](\.[^"']+)["']/g)].map(m => m[1]);
    for (const url of urls) await check(path, url, type === '.md');
  }
}
try {
  const snapshot = JSON.parse(await readFile(resolve(root, 'references/library-snapshot.json'), 'utf8'));
  if (core) {
    for (const {path} of snapshot.files) {
      if (path.startsWith('assets/demos/') && relative(root, resolve(root, path)) === path) archivePaths.add(path);
    }
  }
  const catalogue = JSON.parse(await readFile(resolve(root, 'assets/catalogue.json'), 'utf8'));
  const scenes = new Set(catalogue.scenes.map(s => s.id)), ids = new Set();
  counts.scenes = scenes.size;
  for (const e of catalogue.effects) {
    counts.effects++;
    if (ids.has(e.id)) errors.push('Duplicate case: ' + e.id);
    ids.add(e.id);
    if (!scenes.has(e.scene) || e.scenes.some(s => !scenes.has(s))) errors.push('Invalid scene: ' + e.id);
    await check(resolve(root, 'route'), e.method);
    for (const path of [e.demo, e.code, ...(e.styles ?? []), ...(e.dependencies ?? [])]) {
      await check(resolve(root, 'route'), path, true);
    }
    for (const source of e.additionalSources ?? []) {
      for (const path of [source.collection, source.demo, source.code, ...(source.styles ?? []), ...(source.dependencies ?? [])]) {
        await check(resolve(root, 'route'), path, true);
      }
    }
    const method = await readFile(resolve(root, e.method), 'utf8');
    if (!method.includes('effect: ' + e.id + '\n')) errors.push('Case identity mismatch: ' + e.id);
    for (const field of ['scene', 'effect', 'status', 'last_verified', 'verification_scope']) {
      if (!new RegExp('^' + field + ':', 'm').test(method)) errors.push(`${e.id} missing ${field}`);
    }
    await check(resolve(root, 'route'), `references/scenes/${e.scene}/operations/${e.operation}.md`);
  }
  const guides = JSON.parse(await readFile(resolve(root, 'references/adaptations/index.json'), 'utf8'));
  for (const guide of guides) {
    counts.guides++;
    if (!ids.has(guide.id)) errors.push('Guide references unknown case: ' + guide.id);
    await check(resolve(root, 'route'), guide.guide);
  }
  Object.assign(counts, await validateReferences(root));
  if (snapshot.effects !== counts.effects || snapshot.scenes !== counts.scenes) errors.push('Snapshot/catalogue counts differ');
  const expectedPaths = new Set(await libraryPaths(root));
  const savedPaths = new Set(snapshot.files.map(entry => entry.path));
  if (savedPaths.size !== snapshot.files.length || [...expectedPaths].some(path => !savedPaths.has(path))
      || [...savedPaths].some(path => !expectedPaths.has(path) && !archivePaths.has(path))) {
    errors.push('Snapshot does not cover the complete current source library');
  }
  if (core) counts.omittedDemoFiles = 0;
  for (const entry of snapshot.files) {
    const path = resolve(root, entry.path);
    if (!inside(path)) { errors.push('Snapshot path escapes package'); continue; }
    if (!expectedPaths.has(entry.path) && archivePaths.has(entry.path)) {
      counts.omittedDemoFiles++;
      continue;
    }
    const data = await readFile(path);
    if (data.length !== entry.bytes || createHash('sha256').update(data).digest('hex') !== entry.sha256) errors.push('Snapshot changed: ' + entry.path);
    counts.snapshotFiles++;
  }
  await walk(root);
  const metadata = await readFile(resolve(root, 'agents/openai.yaml'), 'utf8');
  if (!metadata.includes('display_name:') || !metadata.includes('short_description:')) errors.push('Missing UI metadata');
  const evidence = JSON.parse(await readFile(resolve(root, 'references/example-verification.json'), 'utf8'));
  for (const [name, hash] of Object.entries(evidence.implementation_sha256)) {
    const path = resolve(root, name);
    if (!inside(path)) { errors.push('Evidence path escapes package'); continue; }
    if (createHash('sha256').update(await readFile(path)).digest('hex') !== hash) errors.push('Example changed since browser verification: ' + name);
  }
} catch (error) { errors.push(error.message); }
const scope = core
  ? 'Core package links and hashes. Historical demo paths can refer to the full source library.'
  : 'Structure, local links and snapshot hashes only; no interaction or universal portability claim.';
console.log(JSON.stringify({pass: errors.length === 0, ...counts, scope, errors}, null, 2));
if (errors.length) process.exitCode = 1;
