#!/usr/bin/env node
import { createHash, randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';
import { copyFile, mkdir, readdir, readFile, realpath, stat, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { basename, dirname, extname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const SKILL_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SEARCH_LIMIT = 20;

const ALLOWED_USES = new Set(['video', 'article', 'cover', 'poster', 'card', 'test', 'reference']);

const ROLE_ALIASES = Object.freeze({
  jacky: 'role:jacky',
  jackie: 'role:jacky',
  'character:jacky': 'role:jacky',
  'character:jackie': 'role:jacky',
  'character:jackie-chibi-b': 'role:jacky',
  'brand:jacky': 'role:jacky',
  'role:jacky': 'role:jacky',
  'role:jackie': 'role:jacky',
  小黑: 'role:xiaohei',
  xiaohei: 'role:xiaohei',
  'character:xiaohei': 'role:xiaohei',
  'role:xiaohei': 'role:xiaohei',
  'astro-cat': 'role:astro-cat',
  'role:astro-cat': 'role:astro-cat',
  'character:cozy-cat': 'role:cozy-cat',
});

const NOISE_TAG_PATTERNS = [
  /^(?:niji[- ]?8|midjourney(?:-niji8)?|bblabu|seedream[\d.]*|nano-banana.*|video-to-cards|webgl2?|kling\d*.*|host-image.*|gpt-image.*|ffmpeg|canvas)$/i,
  /^(?:gft-[a-z0-9]+|project:.*|series:.*|source:.*|task\s*\d+|wk-.*)$/i,
  /^(?:待核对|待审|review|draft|article-test|douyin-test|asset:.*|palette:.*|kind:.*|v\d+(?:\.\d+)?|shot[-:]?.*|stage[-:]?.*|frame[-:]?.*|time-[\d.]+s|round-.*|pdf-v\d+|full-cut-.*|recut-.*)$/i,
];

const MIME_BY_EXT = Object.freeze({
  '.png': { format: 'png', ext: 'png' },
  '.jpg': { format: 'jpeg', ext: 'jpg' },
  '.jpeg': { format: 'jpeg', ext: 'jpg' },
  '.webp': { format: 'webp', ext: 'webp' },
});

function isWithinRoot(root, candidate) {
  const rel = relative(root, candidate);
  return rel === '' || (!rel.startsWith(`..${sep}`) && rel !== '..' && !isAbsolute(rel));
}

export function normalizeStandardTags(rawTags = []) {
  if (!Array.isArray(rawTags)) throw new Error('tags must be an array');
  const structured = [];
  const topics = [];
  const seen = new Set();

  const pushUnique = (target, value) => {
    if (!seen.has(value)) {
      seen.add(value);
      target.push(value);
    }
  };

  for (const raw of rawTags) {
    if (typeof raw !== 'string') continue;
    const trimmed = raw.trim();
    if (!trimmed || trimmed.length > 80) continue;
    const low = trimmed.toLowerCase();

    if (ROLE_ALIASES[low] || ROLE_ALIASES[trimmed]) {
      pushUnique(structured, ROLE_ALIASES[low] ?? ROLE_ALIASES[trimmed]);
      continue;
    }

    if (NOISE_TAG_PATTERNS.some((re) => re.test(trimmed))) {
      continue;
    }

    if (low.startsWith('style:')) {
      const slug = low.slice(6).trim();
      if (slug) pushUnique(structured, `style:${slug}`);
      continue;
    }

    if (low.startsWith('use:')) {
      const slug = low.slice(4).trim();
      if (ALLOWED_USES.has(slug)) pushUnique(structured, `use:${slug}`);
      continue;
    }

    if (low.startsWith('artifact:')) {
      const slug = low.slice(9).trim();
      if (slug === 'poster' || slug === 'cover') pushUnique(structured, `use:${slug}`);
      continue;
    }

    if (low.startsWith('role:') || low.startsWith('character:')) {
      const slug = low.split(':')[1]?.trim();
      if (slug) pushUnique(structured, ROLE_ALIASES[`role:${slug}`] ?? `role:${slug}`);
      continue;
    }

    if (low.startsWith('subject:')) {
      continue;
    }

    if (topics.length < 3) {
      pushUnique(topics, trimmed);
    }
  }

  return [...structured, ...topics];
}

function readImageDimensions(buffer, format) {
  if (format === 'png' && buffer.length >= 24) {
    if (buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) {
      return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
    }
  }
  if (format === 'jpeg' && buffer.length >= 4 && buffer[0] === 0xff && buffer[1] === 0xd8) {
    let offset = 2;
    while (offset + 8 < buffer.length) {
      if (buffer[offset] !== 0xff) {
        offset += 1;
        continue;
      }
      const marker = buffer[offset + 1];
      if (marker === 0xd9 || marker === 0xda) break;
      const len = buffer.readUInt16BE(offset + 2);
      if (
        (marker >= 0xc0 && marker <= 0xc3) ||
        (marker >= 0xc5 && marker <= 0xc7) ||
        (marker >= 0xc9 && marker <= 0xcb) ||
        (marker >= 0xcd && marker <= 0xcf)
      ) {
        if (offset + 9 <= buffer.length) {
          return { height: buffer.readUInt16BE(offset + 5), width: buffer.readUInt16BE(offset + 7) };
        }
      }
      if (len < 2) break;
      offset += 2 + len;
    }
  }
  return { width: null, height: null };
}

export function resolveLibraryRoot(options = {}) {
  const env = options.env ?? process.env;
  const skillRoot = options.skillRoot ?? SKILL_ROOT;

  if (env.IMAGE_OPS_HOME && env.IMAGE_OPS_HOME.trim()) {
    return resolve(env.IMAGE_OPS_HOME.trim());
  }
  const localDir = join(skillRoot, 'local');
  if (existsSync(localDir) || existsSync(join(skillRoot, '.gitignore'))) {
    return localDir;
  }
  return join(homedir(), '.local', 'share', 'image-ops');
}

function parseFrontmatter(markdown) {
  const match = markdown.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match) return {};
  const meta = {};
  for (const line of match[1].split(/\r?\n/)) {
    const idx = line.indexOf(':');
    if (idx <= 0) continue;
    const key = line.slice(0, idx).trim();
    const val = line.slice(idx + 1).trim().replace(/^["']|["']$/g, '');
    meta[key] = val;
  }
  return meta;
}

async function listStyles(skillRoot = SKILL_ROOT) {
  const stylesDir = join(skillRoot, 'references', 'styles');
  if (!existsSync(stylesDir)) return [];
  const entries = await readdir(stylesDir, { withFileTypes: true });
  const results = [];

  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const styleDir = join(stylesDir, entry.name);
    const indexPath = join(styleDir, 'index.md');
    if (!existsSync(indexPath)) continue;
    const indexMd = await readFile(indexPath, 'utf8');
    const meta = parseFrontmatter(indexMd);
    const uses = (meta.uses ?? '').split(',').map((s) => s.trim()).filter(Boolean);
    const operations = [];
    const opsDir = join(styleDir, 'operations');
    if (existsSync(opsDir)) {
      const opFiles = (await readdir(opsDir)).filter((f) => f.endsWith('.md')).sort();
      for (const opFile of opFiles) {
        const opPath = join(opsDir, opFile);
        const opMd = await readFile(opPath, 'utf8');
        const opMeta = parseFrontmatter(opMd);
        operations.push({
          id: opMeta.id ?? `${entry.name}.${opFile.slice(0, -3)}`,
          operation: opMeta.operation ?? opFile.slice(0, -3),
          use: opMeta.use ?? '',
          archiveAssets: opMeta.archive_assets !== 'false',
          path: relative(skillRoot, opPath),
        });
      }
    }

    results.push({
      id: meta.id ?? entry.name,
      title: meta.title ?? entry.name,
      archiveAssets: meta.archive_assets !== 'false',
      execution: meta.execution ?? 'host-image-generation',
      uses,
      lastVerified: meta.last_verified ?? '',
      path: relative(skillRoot, indexPath),
      operations,
    });
  }
  return results.sort((a, b) => a.id.localeCompare(b.id));
}

async function readCuration(root) {
  const curationPath = join(root, 'studio', 'curation.json');
  if (!existsSync(curationPath)) return null;
  try {
    return JSON.parse(await readFile(curationPath, 'utf8'));
  } catch {
    return null;
  }
}

async function readAllRuns(root) {
  const runsDir = join(root, 'runs');
  if (!existsSync(runsDir)) return [];
  const files = (await readdir(runsDir)).filter((f) => f.endsWith('.json')).sort();
  const runs = [];
  for (const file of files) {
    try {
      const data = JSON.parse(await readFile(join(runsDir, file), 'utf8'));
      runs.push(data);
    } catch {
      // Skip malformed JSON files.
    }
  }
  runs.sort((a, b) => String(b.recordedAt ?? '').localeCompare(String(a.recordedAt ?? '')));
  return runs;
}

async function readStdinJson() {
  const chunks = [];
  for await (const chunk of process.stdin) chunks.push(chunk);
  const text = Buffer.concat(chunks).toString('utf8').trim();
  if (!text) throw new Error('Expected JSON on stdin');
  return JSON.parse(text);
}

async function cmdArchive(root, sourceFile, input, skillRoot = SKILL_ROOT) {
  if (!sourceFile || !isAbsolute(sourceFile)) {
    throw new Error('archive requires an absolute path to the image file');
  }
  const ext = extname(sourceFile).toLowerCase();
  const info = MIME_BY_EXT[ext];
  if (!info) throw new Error(`Unsupported image extension: ${ext}`);

  const styles = await listStyles(skillRoot);
  const styleRef = String(input.styleRef ?? input.effectRef ?? 'general@1.0.0').trim();
  const baseStyleId = styleRef.replace(/@[\d.]+$/, '');
  const matchedStyle = styles.find((s) => s.id === baseStyleId);
  if (matchedStyle && matchedStyle.archiveAssets === false && input.forceArchive !== true) {
    throw new Error(
      `Style "${matchedStyle.id}" has archive_assets: false. Use record-run instead, or pass forceArchive: true explicitly.`,
    );
  }

  const buffer = await readFile(sourceFile);
  const sha256 = createHash('sha256').update(buffer).digest('hex');
  const assetId = `img-${sha256}`;
  const filename = `${assetId}.${info.ext}`;
  const assetsDir = join(root, 'assets');
  const runsDir = join(root, 'runs');
  await mkdir(assetsDir, { recursive: true });
  await mkdir(runsDir, { recursive: true });

  const destPath = join(assetsDir, filename);
  if (!existsSync(destPath)) {
    await copyFile(sourceFile, destPath);
  }

  const dims = readImageDimensions(buffer, info.format);
  const runId = typeof input.runId === 'string' && input.runId.trim()
    ? input.runId.trim()
    : `run-${randomUUID()}`;

  const runRecord = {
    id: runId,
    status: 'succeeded',
    effectRef: styleRef,
    ...(input.presetRef ? { presetRef: String(input.presetRef) } : {}),
    parameters: input.parameters && typeof input.parameters === 'object' ? input.parameters : {},
    tags: normalizeStandardTags(input.tags ?? []),
    ...(input.facets && typeof input.facets === 'object' ? { facets: input.facets } : {}),
    prompt: typeof input.prompt === 'string' ? input.prompt : '',
    ...(input.title ? { title: String(input.title).trim() } : {}),
    ...(input.executor ? { executor: String(input.executor).trim() } : {}),
    ...(input.note ? { note: String(input.note).trim() } : {}),
    ...(input.parentAssetId ? { parentAssetId: String(input.parentAssetId).trim() } : {}),
    image: {
      id: assetId,
      sha256,
      byteLength: buffer.length,
      format: info.format,
      extension: info.ext,
      ...(dims.width ? { width: dims.width } : {}),
      ...(dims.height ? { height: dims.height } : {}),
    },
    recordedAt: new Date().toISOString(),
  };

  await writeFile(join(runsDir, `${runId}.json`), `${JSON.stringify(runRecord, null, 2)}\n`, 'utf8');
  return { assetId, runId, filename, path: destPath, tags: runRecord.tags };
}

async function cmdRecordRun(root, input) {
  const status = input.status ?? 'recorded';
  if (!['failed', 'interrupted', 'recorded', 'succeeded'].includes(status)) {
    throw new Error(`Invalid status for record-run: ${status}`);
  }
  const runsDir = join(root, 'runs');
  await mkdir(runsDir, { recursive: true });
  const runId = typeof input.runId === 'string' && input.runId.trim()
    ? input.runId.trim()
    : `run-${randomUUID()}`;

  const record = {
    id: runId,
    status,
    effectRef: String(input.styleRef ?? input.effectRef ?? 'general@1.0.0').trim(),
    ...(input.presetRef ? { presetRef: String(input.presetRef) } : {}),
    parameters: input.parameters && typeof input.parameters === 'object' ? input.parameters : {},
    tags: normalizeStandardTags(input.tags ?? []),
    prompt: typeof input.prompt === 'string' ? input.prompt : '',
    ...(input.title ? { title: String(input.title).trim() } : {}),
    ...(input.executor ? { executor: String(input.executor).trim() } : {}),
    ...(input.note ? { note: String(input.note).trim() } : {}),
    recordedAt: new Date().toISOString(),
  };

  await writeFile(join(runsDir, `${runId}.json`), `${JSON.stringify(record, null, 2)}\n`, 'utf8');
  return { runId, status, tags: record.tags };
}

async function cmdAssetGet(root, idOrFilename) {
  if (!idOrFilename || basename(idOrFilename) !== idOrFilename) {
    throw new Error('Invalid asset ID');
  }
  const assetsDir = join(root, 'assets');
  if (!existsSync(assetsDir)) throw new Error('Assets directory not found');
  const resolvedRoot = await realpath(assetsDir);

  const candidates = extname(idOrFilename)
    ? [idOrFilename]
    : ['png', 'jpg', 'jpeg', 'webp'].map((ext) => `${idOrFilename}.${ext}`);

  for (const cand of candidates) {
    const full = join(resolvedRoot, cand);
    if (!existsSync(full)) continue;
    const real = await realpath(full);
    if (!isWithinRoot(resolvedRoot, real)) continue;
    const info = await stat(real);
    if (!info.isFile()) continue;
    return {
      id: cand.slice(0, -extname(cand).length),
      filename: cand,
      path: real,
      byteLength: info.size,
    };
  }
  throw new Error(`Asset not found: ${idOrFilename}`);
}

async function cmdAssetSearch(root, filters) {
  const [runs, curation] = await Promise.all([readAllRuns(root), readCuration(root)]);
  const trashed = new Set(curation?.trashed ?? []);
  const hidden = new Set(Object.keys(curation?.hidden ?? {}));
  const seen = new Set();
  const hits = [];

  for (const run of runs) {
    const assetId = run.image?.id;
    if (!assetId || seen.has(assetId)) continue;
    if (!filters.includeHidden && (trashed.has(assetId) || hidden.has(assetId))) continue;

    const normalized = normalizeStandardTags(run.tags ?? []);
    const customTags = curation?.assetTags?.[assetId];
    const effectiveTags = Array.isArray(customTags) ? customTags : normalized;
    const tagSet = new Set(effectiveTags.map((t) => t.toLowerCase()));

    if (filters.role) {
      const want = `role:${filters.role.toLowerCase().replace(/^role:/, '')}`;
      if (!tagSet.has(want) && !tagSet.has(filters.role.toLowerCase())) continue;
    }
    if (filters.use) {
      const want = `use:${filters.use.toLowerCase().replace(/^use:/, '')}`;
      if (!tagSet.has(want)) continue;
    }
    if (filters.style) {
      const want = `style:${filters.style.toLowerCase().replace(/^style:/, '')}`;
      const eff = String(run.effectRef ?? '').toLowerCase();
      if (!tagSet.has(want) && !eff.includes(filters.style.toLowerCase())) continue;
    }
    if (filters.tags.length > 0) {
      const rawSet = new Set((run.tags ?? []).map((t) => t.toLowerCase()));
      if (!filters.tags.every((t) => tagSet.has(t.toLowerCase()) || rawSet.has(t.toLowerCase()))) continue;
    }
    if (filters.query) {
      const hay = [assetId, run.title, run.effectRef, ...effectiveTags, ...(run.tags ?? [])].join(' ').toLowerCase();
      if (!filters.query.toLowerCase().split(/\s+/).every((term) => hay.includes(term))) continue;
    }

    seen.add(assetId);
    hits.push({
      id: assetId,
      title: run.title ?? assetId,
      effectRef: run.effectRef ?? '',
      tags: effectiveTags,
      runId: run.id,
      recordedAt: run.recordedAt ?? '',
      width: run.image?.width ?? null,
      height: run.image?.height ?? null,
    });
    if (hits.length >= SEARCH_LIMIT) break;
  }
  return hits;
}

async function cmdPresetSearch(root, query) {
  const dir = join(root, 'presets');
  if (!existsSync(dir)) return [];
  const files = (await readdir(dir)).filter((f) => f.endsWith('.json')).sort();
  const out = [];
  for (const file of files) {
    try {
      const data = JSON.parse(await readFile(join(dir, file), 'utf8'));
      if (query) {
        const hay = [data.ref, data.id, data.name, data.effectRef, ...(data.tags ?? []), data.description].join(' ').toLowerCase();
        if (!query.toLowerCase().split(/\s+/).every((term) => hay.includes(term))) continue;
      }
      out.push({
        ref: data.ref ?? file.slice(0, -5),
        name: data.name ?? data.id ?? file.slice(0, -5),
        effectRef: data.effectRef ?? '',
        description: data.description ?? '',
      });
    } catch {
      // Skip invalid preset file.
    }
  }
  return out.slice(0, SEARCH_LIMIT);
}

async function cmdPresetGet(root, ref) {
  if (!ref || basename(ref) !== ref) throw new Error('Invalid preset ref');
  const file = join(root, 'presets', ref.endsWith('.json') ? ref : `${ref}.json`);
  if (!existsSync(file)) throw new Error(`Preset not found: ${ref}`);
  return JSON.parse(await readFile(file, 'utf8'));
}

async function cmdPresetSave(root, input) {
  if (!input.id || !input.version) throw new Error('Preset requires id and version');
  const ref = `${input.id}@${input.version}`;
  if (basename(ref) !== ref) throw new Error('Invalid preset ref');
  const dir = join(root, 'presets');
  await mkdir(dir, { recursive: true });
  const record = {
    ref,
    id: input.id,
    version: input.version,
    name: input.name ?? ref,
    effectRef: input.effectRef ?? 'general@1.0.0',
    parameters: input.parameters && typeof input.parameters === 'object' ? input.parameters : {},
    tags: normalizeStandardTags(input.tags ?? []),
    description: input.description ?? '',
    recordedAt: new Date().toISOString(),
  };
  await writeFile(join(dir, `${ref}.json`), `${JSON.stringify(record, null, 2)}\n`, 'utf8');
  return { ref, tags: record.tags };
}

const usage = `Usage: local-library.mjs <command> [args]

Commands:
  library-root                          Show resolved local library directory
  style-search [--use <use>] [query]    Search styles & operations (alias: effect-search)
  asset-search [--role --use --style --tag --include-hidden] [query]
  asset-get <assetId|filename>          Resolve verified local asset path
  run-search [query]                    Search recent run records
  run-get <runId>                       Read full run JSON
  preset-search [query]                 Search named character/style presets
  preset-get <id@version>               Read a preset JSON
  preset-save                           Save preset JSON from stdin
  archive <absolute-image-path>         Archive final image & run JSON from stdin
  record-run                            Record run JSON from stdin without archiving image
`;

async function main() {
  const [command, ...rest] = process.argv.slice(2);
  if (!command || command === '--help' || command === '-h') {
    console.log(usage);
    return;
  }

  const root = resolveLibraryRoot();
  let output;

  switch (command) {
    case 'library-root':
      output = { libraryRoot: root, exists: existsSync(root) };
      break;

    case 'style-search':
    case 'effect-search': {
      const { values, positionals } = parseArgs({
        args: rest,
        allowPositionals: true,
        options: {
          use: { type: 'string' },
          style: { type: 'string' },
          scope: { type: 'string' },
          artifact: { type: 'string' },
          subject: { type: 'string' },
        },
      });
      const styles = await listStyles();
      const query = positionals.join(' ').trim().toLowerCase();
      const useFilter = (values.use ?? values.artifact ?? '').trim().toLowerCase();
      const styleFilter = (values.style ?? '').trim().toLowerCase();
      output = styles.filter((s) => {
        if (useFilter && !s.uses.includes(useFilter) && !s.operations.some((o) => o.use === useFilter)) return false;
        if (styleFilter && !s.id.toLowerCase().includes(styleFilter) && !s.title.toLowerCase().includes(styleFilter)) return false;
        if (query) {
          const hay = [s.id, s.title, ...s.uses, ...s.operations.map((o) => `${o.id} ${o.operation}`)].join(' ').toLowerCase();
          if (!query.split(/\s+/).every((term) => hay.includes(term))) return false;
        }
        return true;
      });
      break;
    }

    case 'asset-get':
      output = await cmdAssetGet(root, rest[0]);
      break;

    case 'asset-search': {
      const { values, positionals } = parseArgs({
        args: rest,
        allowPositionals: true,
        options: {
          role: { type: 'string' },
          use: { type: 'string' },
          style: { type: 'string' },
          tag: { type: 'string', multiple: true },
          'include-hidden': { type: 'boolean' },
        },
      });
      output = await cmdAssetSearch(root, {
        role: values.role ?? '',
        use: values.use ?? '',
        style: values.style ?? '',
        tags: values.tag ?? [],
        includeHidden: Boolean(values['include-hidden']),
        query: positionals.join(' ').trim(),
      });
      break;
    }

    case 'run-search': {
      const query = rest.join(' ').trim().toLowerCase();
      const runs = await readAllRuns(root);
      output = runs
        .filter((r) => {
          if (!query) return true;
          const hay = [r.id, r.title, r.effectRef, r.status, ...(r.tags ?? []), r.note].join(' ').toLowerCase();
          return query.split(/\s+/).every((term) => hay.includes(term));
        })
        .slice(0, SEARCH_LIMIT)
        .map(({ id, status, effectRef, title, tags, recordedAt, image }) => ({
          id,
          status,
          effectRef,
          title: title ?? '',
          tags: tags ?? [],
          assetId: image?.id ?? null,
          recordedAt: recordedAt ?? '',
        }));
      break;
    }

    case 'run-get': {
      const id = rest[0];
      if (!id || basename(id) !== id) throw new Error('Invalid runId');
      const file = join(root, 'runs', id.endsWith('.json') ? id : `${id}.json`);
      if (!existsSync(file)) throw new Error(`Run not found: ${id}`);
      output = JSON.parse(await readFile(file, 'utf8'));
      break;
    }

    case 'preset-search':
      output = await cmdPresetSearch(root, rest.join(' ').trim());
      break;

    case 'preset-get':
      output = await cmdPresetGet(root, rest[0]);
      break;

    case 'preset-save':
      output = await cmdPresetSave(root, await readStdinJson());
      break;

    case 'archive':
      output = await cmdArchive(root, rest[0], await readStdinJson());
      break;

    case 'record-run':
      output = await cmdRecordRun(root, await readStdinJson());
      break;

    default:
      throw new Error(`Unknown command: ${command}`);
  }

  console.log(JSON.stringify(output, null, 2));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((err) => {
    console.error(err instanceof Error ? err.message : String(err));
    process.exit(1);
  });
}
