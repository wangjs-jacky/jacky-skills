#!/usr/bin/env node
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { parseArgs } from 'node:util';
import { fileURLToPath } from 'node:url';

const hash = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
const fail = message => { throw new Error(message); };
const exists = p => fs.lstat(p).then(() => true, e => e.code === 'ENOENT' ? false : Promise.reject(e));
const json = async p => JSON.parse(await fs.readFile(p, 'utf8'));
const slug = s => typeof s === 'string' && /^[a-z0-9][a-z0-9-]{0,95}$/.test(s);
const fresh = () => ({ schema_version: 1, voices: [], works: [] });
const selfReference = 'authorized-self-reference';
const audioExtension = /^[a-z0-9]{1,10}$/;
const nonempty = value => typeof value === 'string' && value.trim().length > 0;

function voiceScope(args) {
  if (args.scope === 'general') return { kind: 'general' };
  if (args.scope === 'dedicated' && slug(args.work)) return { kind: 'dedicated', work_id: args.work };
  fail('Use --scope general, or --scope dedicated with --work');
}

export function wavInfo(b) {
  if (b.toString('ascii', 0, 4) !== 'RIFF' || b.toString('ascii', 8, 12) !== 'WAVE') fail('Reference must be PCM WAV');
  let fmt, size;
  for (let i = 12; i + 8 <= b.length;) {
    const id = b.toString('ascii', i, i + 4), n = b.readUInt32LE(i + 4), start = i + 8;
    if (start + n > b.length) fail('Truncated WAV chunk');
    if (id === 'fmt ' && n >= 16) fmt = { format: b.readUInt16LE(start), channels: b.readUInt16LE(start + 2), sample_rate: b.readUInt32LE(start + 4), bits: b.readUInt16LE(start + 14) };
    if (id === 'data') size = n;
    i = start + n + n % 2;
  }
  if (!fmt || fmt.format !== 1 || fmt.bits !== 16 || !fmt.channels || !fmt.sample_rate || !size) fail('Expected nonempty PCM16 WAV');
  const samples = size / (fmt.channels * 2);
  if (!Number.isInteger(samples)) fail('WAV frame alignment invalid');
  return { ...fmt, duration_seconds: samples / fmt.sample_rate, bytes: b.length };
}

async function safeReference(root, relative) {
  if (!/^voices\/[a-z0-9-]+\/v[1-9][0-9]*\/(reference\.wav|original\.[a-z0-9]{1,10})$/.test(relative)) fail('Invalid reference path');
  const target = path.join(root, relative), actualRoot = await fs.realpath(root), actual = await fs.realpath(target);
  if (!actual.startsWith(actualRoot + path.sep) || actual !== path.join(actualRoot, relative)) fail('Reference symlink or escape rejected');
  if (!(await fs.lstat(target)).isFile()) fail('Reference must be a regular file');
  return target;
}

function validate(d) {
  if (d.schema_version !== 1 || !Array.isArray(d.voices) || !Array.isArray(d.works)) fail('Unsupported catalog schema');
  const ids = new Set(), workIds = new Set();
  for (const v of d.voices) {
    if (!slug(v.voice_id) || ids.has(v.voice_id) || !v.versions?.length) fail('Invalid or duplicate voice identity');
    ids.add(v.voice_id); const versions = new Set();
    for (const x of v.versions) {
      if (!Number.isInteger(x.version) || x.version < 1 || versions.has(x.version) || !/^[a-f0-9]{64}$/.test(x.reference?.sha256)) fail('Invalid voice version');
      if (x.reference.audio !== `voices/${v.voice_id}/v${x.version}/reference.wav`) fail('Reference does not belong to voice version');
      versions.add(x.version);
      if (x.provenance?.kind === selfReference) {
        const { authorization, original, conversion } = x.provenance;
        if (!nonempty(x.reference.text) || !nonempty(authorization?.scope) || !nonempty(authorization?.evidence) ||
            !audioExtension.test(original?.format || '') || !/^[a-f0-9]{64}$/.test(original?.sha256 || '')) {
          fail('Invalid self-recording provenance');
        }
        if (original.audio === x.reference.audio) {
          if (original.sha256 !== x.reference.sha256 || original.format !== 'wav' || conversion !== null) fail('Invalid unchanged original');
        } else if (original.audio !== `voices/${v.voice_id}/v${x.version}/original.${original.format}` || !nonempty(conversion)) {
          fail('Invalid original or conversion record');
        }
      }
      if (x.engine_uses !== undefined) {
        if (!Array.isArray(x.engine_uses)) fail('Invalid engine usage history');
        const uses = new Set();
        for (const u of x.engine_uses) {
          if (!slug(u.use_id) || uses.has(u.use_id) || !slug(u.engine) || !u.model || u.reference_sha256 !== x.reference.sha256 || !/^[a-f0-9]{64}$/.test(u.evidence?.sha256 || '') || !['generated', 'failed'].includes(u.result) || !['not_reviewed', 'approved', 'rejected'].includes(u.review?.status)) fail('Invalid engine usage record');
          uses.add(u.use_id);
        }
      }
    }
  }
  for (const w of d.works) {
    if (!slug(w.work_id) || workIds.has(w.work_id) || !Array.isArray(w.characters)) fail('Invalid or duplicate work');
    workIds.add(w.work_id);const names = new Set();
    for (const c of w.characters) {
      if (!c.character_id || names.has(c.character_id)) fail('Duplicate character identity');
      names.add(c.character_id);
      if (!d.voices.find(v => v.voice_id === c.voice_id)?.versions.find(x => x.version === c.version)) fail('Dangling cast binding');
    }
  }
  for (const v of d.voices) {
    // Legacy cards remain readable until explicitly classified; never infer scope from a name.
    if (v.scope === undefined) continue;
    if (!v.scope || !['general', 'dedicated'].includes(v.scope.kind)) fail('Invalid voice scope');
    if (v.scope.kind === 'general' && v.scope.work_id !== undefined) fail('General voice cannot have a dedicated work');
    if (v.scope.kind === 'dedicated' && !workIds.has(v.scope.work_id)) fail('Dedicated voice needs an existing work');
  }
  return d;
}

async function load(root, allowMissing = false) {
  const p = path.join(root, 'catalog.json');
  if (!(await exists(p))) { if (allowMissing) return { data: fresh(), before: null }; fail('Catalog not found: ' + p); }
  const b = await fs.readFile(p); return { data: validate(JSON.parse(b)), before: hash(b) };
}

export async function verifyLibrary(root) {
  const { data } = await load(root); let count = 0;
  for (const v of data.voices) for (const x of v.versions) {
    const p = await safeReference(root, x.reference.audio), b = await fs.readFile(p);
    if (hash(b) !== x.reference.sha256) fail('Reference SHA-256 mismatch: ' + x.reference.audio);
    const info = wavInfo(b);
    if (info.bytes !== x.reference.bytes) fail('Reference size mismatch');
    const original = x.provenance?.kind === selfReference && x.provenance.original;
    if (original && original.audio !== x.reference.audio) {
      const originalBytes = await fs.readFile(await safeReference(root, original.audio));
      if (hash(originalBytes) !== original.sha256) fail('Original SHA-256 mismatch: ' + original.audio);
    }
    count++;
  }
  return { valid: true, voices: data.voices.length, reference_versions: count, works: data.works.length, characters: data.works.reduce((n, w) => n + w.characters.length, 0) };
}

async function withLock(root, action) {
  await fs.mkdir(root, { recursive: true });
  const p = path.join(root, '.catalog.lock');
  const lock = await fs.open(p, 'wx').catch(e => e.code === 'EEXIST' ? fail('Catalog busy; do not remove another writer’s lock') : Promise.reject(e));
  try { return await action(); } finally { await lock.close(); await fs.unlink(p); }
}

async function commit(root, data, before) {
  validate(data);const target = path.join(root, 'catalog.json');
  const current = await exists(target) ? hash(await fs.readFile(target)) : null;
  if (current !== before) fail('Catalog changed; reread before writing');
  if (before) {
    const history = path.join(root, 'history');await fs.mkdir(history, { recursive: true });
    await fs.copyFile(target, path.join(history, 'catalog-' + crypto.randomUUID() + '.json'), 1);
  }
  data.updated_at = new Date().toISOString();
  const tmp = target + '.' + crypto.randomUUID() + '.tmp';
  try { await fs.writeFile(tmp, JSON.stringify(data, null, 2) + '\n', { flag: 'wx' });await fs.rename(tmp, target); }
  finally { await fs.rm(tmp, { force: true }); }
}

async function storeAudio(root, relative, bytes) {
  const target = path.join(root, relative);await fs.mkdir(path.dirname(target), { recursive: true });
  if (await exists(target)) {
    const p = await safeReference(root, relative);
    if (hash(await fs.readFile(p)) !== hash(bytes)) fail('Existing audio differs; refusing overwrite');
    return;
  }
  const parent = path.dirname(target), actualRoot = await fs.realpath(root);
  if (await fs.realpath(parent) !== path.dirname(path.join(actualRoot, relative))) fail('Audio directory symlink or escape rejected');
  const staged = path.join(parent, '.' + crypto.randomUUID() + '.tmp');
  try {
    await fs.writeFile(staged, bytes, { flag: 'wx' });
    try {
      await fs.link(staged, target);
    } catch (error) {
      if (!['ENOTSUP', 'EOPNOTSUPP', 'ENOSYS', 'EPERM'].includes(error.code)) throw error;
      await fs.copyFile(staged, target, fs.constants.COPYFILE_EXCL);
    }
  } finally {
    await fs.rm(staged, { force: true });
  }
}

async function imported(root, args, apply) {
  if (!slug(args.work) || !args.title || !args.cast) fail('import-breezecast requires --work, --title and --cast');
  const scope = args.scope === undefined ? undefined : voiceScope(args);
  const sourceBytes = await fs.readFile(args.cast), cast = JSON.parse(sourceBytes);
  const samples = [];
  for (const [name, source] of Object.entries(cast)) {
    if (!source.has_reference || !source.ref_path || !source.ref_text || !source.id) fail('Incomplete source voice: ' + name);
    const bytes = await fs.readFile(source.ref_path), info = wavInfo(bytes);
    samples.push({ name, source, bytes, info, sha: hash(bytes) });
  }
  if (!samples.length) fail('Empty source cast');
  const execute = async () => {
    const { data, before } = await load(root, true);const writes = [];
    let work = data.works.find(w => w.work_id === args.work);
    if (!work) { work = { work_id: args.work, title: args.title, source_task: args.task || null, characters: [] };data.works.push(work); }
    for (const s of samples) {
      let voice, version;
      for (const v of data.voices) { const x = v.versions.find(x => x.reference.sha256 === s.sha); if (x) { voice = v; version = x; break; } }
      if (!voice) {
        const id = 'voice-' + s.sha.slice(0, 20);if (data.voices.some(v => v.voice_id === id)) fail('Voice identity collision');
        const audio = `voices/${id}/v1/reference.wav`;
        version = { version: 1, reference: { audio, text: s.source.ref_text, sha256: s.sha, ...s.info }, design_prompt: s.source.design_prompt || s.source.description || '', engine_bindings: { breezecast: { voice_id: s.source.id, language: s.source.language, params: s.source.params } }, approval: { status: 'not_reviewed' }, provenance: { kind: 'synthetic', imported_at: new Date().toISOString(), source_task: args.task || null, cast_sha256: hash(sourceBytes) } };
        voice = { voice_id: id, name: s.source.name || s.name, tags: [], ...(scope ? { scope } : {}), versions: [version] };data.voices.push(voice);writes.push({ audio, bytes: s.bytes });
      }
      const existing = work.characters.find(c => c.character_id === s.name);
      if (existing && (existing.voice_id !== voice.voice_id || existing.version !== version.version)) fail('Character already bound differently: ' + s.name);
      if (!existing) work.characters.push({ character_id: s.name, name: s.name, aliases: [], voice_id: voice.voice_id, version: version.version, casting_notes: s.source.design_prompt || s.source.description || '', approval: 'not_reviewed' });
    }
    validate(data);
    if (apply) { for (const w of writes) await storeAudio(root, w.audio, w.bytes);await commit(root, data, before); }
    return { applied: apply, new_references: writes.length, imported_characters: samples.length, voices: data.voices.length, work: args.work };
  };
  return apply ? withLock(root, execute) : execute();
}

async function importSelfRecording(root, args) {
  if (![args.audio, args.text, args['authorization-scope'], args['authorization-evidence']].every(nonempty)) {
    fail('Self-recording import needs --audio, --text, --authorization-scope and --authorization-evidence');
  }
  if (!args.voice && !nonempty(args.name)) fail('A new self-recording needs --name and --scope');
  const scope = args.voice ? undefined : voiceScope(args);
  const bytes = await fs.readFile(args.audio);
  const info = wavInfo(bytes);
  const sha = hash(bytes);
  const original = args.original ? await fs.readFile(args.original) : bytes;
  if (!original.length) fail('Original audio is empty');
  const originalSha = hash(original);
  const converted = originalSha !== sha;
  const format = converted ? path.extname(args.original).slice(1).toLowerCase() : 'wav';
  if (!audioExtension.test(format) || converted !== nonempty(args.conversion)) {
    fail('A separate original needs a file extension and --conversion');
  }

  const execute = async () => {
    const { data, before } = await load(root, !args.voice);
    for (const voice of data.voices) {
      const match = voice.versions.find(v => v.reference.sha256 === sha || v.provenance?.original?.sha256 === originalSha);
      if (!match) continue;
      if (match.provenance?.kind !== selfReference || match.provenance.original.sha256 !== originalSha ||
          match.reference.text !== args.text || (args.voice && args.voice !== voice.voice_id)) {
        fail('Recording matches a version with different source, text, or voice identity');
      }
      return { applied: false, reused: true, voice_id: voice.voice_id, version: match.version };
    }

    let voice = data.voices.find(v => v.voice_id === args.voice);
    if (args.voice && !voice?.versions.every(v => v.provenance?.kind === selfReference)) {
      fail('--voice must identify an existing self-recorded voice');
    }
    if (!voice) {
      const id = 'voice-' + sha.slice(0, 20);
      if (data.voices.some(v => v.voice_id === id || v.name?.trim() === args.name.trim())) {
        fail('Voice name or identity already exists; use --voice for a new version');
      }
      voice = { voice_id: id, name: args.name.trim(), tags: [], scope, versions: [] };
      data.voices.push(voice);
    }
    const version = Math.max(0, ...voice.versions.map(v => v.version)) + 1;
    const directory = `voices/${voice.voice_id}/v${version}`;
    const audio = directory + '/reference.wav';
    const originalAudio = converted ? directory + '/original.' + format : audio;
    voice.versions.push({
      version,
      reference: { audio, text: args.text, sha256: sha, ...info },
      design_prompt: args.prompt || '',
      engine_bindings: {},
      approval: { status: 'not_reviewed' },
      provenance: {
        kind: selfReference,
        imported_at: new Date().toISOString(),
        authorization: { scope: args['authorization-scope'], evidence: args['authorization-evidence'] },
        original: { audio: originalAudio, format, sha256: originalSha },
        conversion: converted ? args.conversion : null,
      },
    });
    validate(data);
    if (args.apply) {
      await storeAudio(root, audio, bytes);
      if (converted) await storeAudio(root, originalAudio, original);
      await commit(root, data, before);
    }
    return { applied: !!args.apply, reused: false, voice_id: voice.voice_id, version };
  };
  return args.apply ? withLock(root, execute) : execute();
}

async function engineUsage(root, args, command) {
  const execute = async () => {
    const { data, before } = await load(root);
    const voice = data.voices.find(v => v.voice_id === args.voice);
    const version = voice?.versions.find(v => v.version === Number(args.version));
    if (!version || !args.reason) fail('Engine usage needs existing --voice, explicit --version and --reason');
    const reference = await safeReference(root, version.reference.audio);
    if (hash(await fs.readFile(reference)) !== version.reference.sha256) fail('Reference SHA-256 mismatch');
    let use;
    if (command === 'record-engine-use') {
      if (!slug(args.engine) || !args.model?.trim() || !args.deployment?.trim() || args['reference-sha256'] !== version.reference.sha256 || !args.evidence || !path.isAbsolute(args.evidence) || !['generated', 'failed'].includes(args.result)) fail('record-engine-use needs --engine, --model, --deployment, matching --reference-sha256, absolute --evidence and --result generated|failed');
      const evidencePath = await fs.realpath(args.evidence);
      if (!(await fs.stat(evidencePath)).isFile()) fail('Evidence must be a file');
      const bytes = await fs.readFile(evidencePath);
      if (!bytes.length) fail('Evidence is empty');
      const identity = { engine: args.engine, model: args.model, deployment: args.deployment, reference_sha256: version.reference.sha256, evidence: { path: evidencePath, sha256: hash(bytes) }, result: args.result, ...(args['engine-voice-id'] ? { engine_voice_id: args['engine-voice-id'] } : {}) };
      const use_id = 'use-' + hash(JSON.stringify(identity)).slice(0, 24);
      const existing = version.engine_uses?.find(u => u.use_id === use_id);
      if (existing) return { applied: !!args.apply, changed: false, use_id, voice_id: voice.voice_id, version: version.version };
      use = { use_id, ...identity, recorded_at: new Date().toISOString(), source: args.reason, review: { status: 'not_reviewed' } };
      if (args['engine-voice-id']) {
        version.engine_bindings ||= {};
        const binding = version.engine_bindings[args.engine];
        if (binding && (binding.voice_id !== args['engine-voice-id'] || binding.model !== args.model || binding.deployment !== args.deployment) && !args.replace) fail('Changing an existing engine binding requires --replace');
        version.engine_bindings[args.engine] = { ...binding, voice_id: args['engine-voice-id'], model: args.model, deployment: args.deployment };
      }
      (version.engine_uses ||= []).push(use);
    } else {
      use = version.engine_uses?.find(u => u.use_id === args.use);
      if (!use || !['approved', 'rejected', 'not_reviewed'].includes(args.review)) fail('review-engine-use needs existing --use and --review approved|rejected|not_reviewed');
      if (use.result !== 'generated' && args.review === 'approved') fail('Failed generation cannot receive listening approval');
      use.review = { status: args.review, source: args.reason, reviewed_at: new Date().toISOString() };
    }
    validate(data);
    if (args.apply) await commit(root, data, before);
    return { applied: !!args.apply, changed: true, use_id: use.use_id, voice_id: voice.voice_id, version: version.version, review: use.review, reference_or_cast_changed: false };
  };
  return args.apply ? withLock(root, execute) : execute();
}

async function mutate(root, args, command) {
  const execute = async () => {
    const { data, before } = await load(root);let pending;
    if (command === 'classify') {
      const voice = data.voices.find(v => v.voice_id === args.voice);
      if (!voice || !args.reason) fail('classify needs existing --voice and --reason');
      voice.scope = { ...voiceScope(args), reason: args.reason };
    } else if (command === 'bind') {
      const v = data.voices.find(v => v.voice_id === args.voice), version = Number(args.version);
      if (!v?.versions.some(x => x.version === version) || !args.character || !args.reason) fail('bind needs existing --voice, explicit --version, --character and --reason');
      let work = data.works.find(w => w.work_id === args.work);
      if (!work) { if (!slug(args.work) || !args.title) fail('New work needs --work slug and --title');work = { work_id: args.work, title: args.title, characters: [] };data.works.push(work); }
      const existing = work.characters.find(c => c.character_id === args.character);
      if (existing && (existing.voice_id !== v.voice_id || existing.version !== version) && !args.replace) fail('Changing existing binding requires --replace');
      const next = { character_id: args.character, name: args.name || existing?.name || args.character, aliases: existing?.aliases || [], voice_id: v.voice_id, version, casting_notes: args.reason, approval: 'not_reviewed' };
      if (existing) Object.assign(existing, next);else work.characters.push(next);
    } else {
      const v = data.voices.find(v => v.voice_id === args.voice);
      if (!v || !args.audio || !args.text || !args.reason) fail('add-version needs --voice, --audio, --text and --reason');
      if (v.versions.some(x => x.provenance?.kind === selfReference)) fail('Use import-self-recording --voice for a self-recorded version');
      const bytes = await fs.readFile(args.audio), info = wavInfo(bytes), version = Math.max(...v.versions.map(x => x.version)) + 1;
      const audio = `voices/${v.voice_id}/v${version}/reference.wav`;
      v.versions.push({ version, reference: { audio, text: args.text, sha256: hash(bytes), ...info }, design_prompt: args.prompt || '', engine_bindings: args['engine-voice-id'] ? { breezecast: { voice_id: args['engine-voice-id'] } } : {}, approval: { status: 'not_reviewed' }, provenance: { reason: args.reason, created_at: new Date().toISOString() } });pending = { audio, bytes };
    }
    validate(data);
    if (args.apply) { if (pending) await storeAudio(root, pending.audio, pending.bytes);await commit(root, data, before); }
    return { applied: !!args.apply, command, existing_casts_automatically_updated: false };
  };
  return args.apply ? withLock(root, execute) : execute();
}

async function snapshot(source, destination, apply) {
  source = path.resolve(source);destination = path.resolve(destination);
  const realSource = await fs.realpath(source);
  if (destination === source || destination.startsWith(source + path.sep)) fail('Snapshot destination must be outside library');
  if (await exists(destination)) fail('Destination already exists; refusing overwrite');
  let ancestor = path.dirname(destination);
  while (!(await exists(ancestor))) { const parent = path.dirname(ancestor);if (parent === ancestor) fail('No existing destination ancestor');ancestor = parent; }
  const realAncestor = await fs.realpath(ancestor);
  if (realAncestor === realSource || realAncestor.startsWith(realSource + path.sep)) fail('Snapshot parent resolves inside source');
  const result = await verifyLibrary(source);
  if (!apply) return { applied: false, destination, source: result };
  return withLock(source, async () => {
    await fs.mkdir(path.dirname(destination), { recursive: true });
    const staged = destination + '.' + crypto.randomUUID() + '.staging';
    try {
      const { data } = await load(source);await fs.mkdir(staged);
      await fs.copyFile(path.join(source, 'catalog.json'), path.join(staged, 'catalog.json'), 1);
      for (const voice of data.voices) for (const version of voice.versions) {
        const audio = version.reference.audio;
        await storeAudio(staged, audio, await fs.readFile(await safeReference(source, audio)));
        const original = version.provenance?.kind === selfReference && version.provenance.original.audio;
        if (original && original !== audio) await storeAudio(staged, original, await fs.readFile(await safeReference(source, original)));
      }
      if (await exists(path.join(source, 'history'))) await fs.cp(path.join(source, 'history'), path.join(staged, 'history'), { recursive: true, errorOnExist: true, force: false });
      const verified = await verifyLibrary(staged);
      await fs.rename(staged, destination);
      return { applied: true, destination, verified };
    } finally { await fs.rm(staged, { recursive: true, force: true }); }
  });
}

export async function run(argv) {
  const { values: args, positionals } = parseArgs({ args: argv, allowPositionals: true, options: Object.fromEntries(['library','cast','work','title','task','query','scope','voice','version','character','name','reason','audio','text','prompt','engine-voice-id','destination','config','engine','model','deployment','reference-sha256','evidence','result','use','review','original','conversion','authorization-scope','authorization-evidence'].map(k => [k, { type: 'string' }]).concat(['apply','replace','help'].map(k => [k, { type: 'boolean' }]))) });
  const command = positionals[0];
  if (args.help || !command) return { commands: ['import-breezecast','import-self-recording','list','cast','verify','classify','bind','add-version','record-engine-use','review-engine-use','backup','restore'], usage: 'node library.mjs COMMAND --library PATH [options] [--apply]', scope: 'list --scope general|dedicated|unclassified [--work ID]; classify --voice ID --scope general|dedicated [--work ID] --reason TEXT', writes: 'No catalog/audio changes without --apply; backup/restore require a new destination', config: '--config JSON with library_root; defaults to skill local/library.json when --library is omitted' };
  let root = args.library;
  if (!root) { const config = args.config || fileURLToPath(new URL('../local/library.json', import.meta.url));root = (await json(config)).library_root; }
  if (typeof root !== 'string' || !path.isAbsolute(root)) fail('Absolute --library path required');
  if (command === 'verify') return verifyLibrary(root);
  if (command === 'import-breezecast') return imported(root, args, !!args.apply);
  if (command === 'import-self-recording') return importSelfRecording(root, args);
  if (['record-engine-use', 'review-engine-use'].includes(command)) return engineUsage(root, args, command);
  if (['classify', 'bind', 'add-version'].includes(command)) return mutate(root, args, command);
  if (command === 'backup' || command === 'restore') { if (!args.destination || !path.isAbsolute(args.destination)) fail('Absolute --destination required');return snapshot(root, args.destination, !!args.apply); }
  const { data } = await load(root);
  if (command === 'list') {
    if (args.scope && !['general', 'dedicated', 'unclassified'].includes(args.scope)) fail('Invalid --scope filter');
    if (args.work && !data.works.some(w => w.work_id === args.work)) fail('Work not found');
    return data.voices.filter(v =>
      (!args.scope || (v.scope?.kind || 'unclassified') === args.scope) &&
      (!args.work || v.scope?.kind === 'general' || v.scope?.work_id === args.work) &&
      (!args.query || JSON.stringify(v).toLowerCase().includes(args.query.toLowerCase())));
  }
  if (command === 'cast') {
    const work = data.works.find(w => w.work_id === args.work);if (!work) fail('Work not found');
    return Promise.all(work.characters.map(async c => {const voice = data.voices.find(v => v.voice_id === c.voice_id), v = voice.versions.find(x => x.version === c.version);return { ...c, reference_path: await safeReference(root, v.reference.audio), reference_text: v.reference.text, engine_bindings: v.engine_bindings, engine_uses: v.engine_uses || [] };}));
  }
  fail('Unknown command: ' + command);
}

if (process.argv[1] && await fs.realpath(process.argv[1]).catch(() => path.resolve(process.argv[1])) === fileURLToPath(import.meta.url)) {
  try { console.log(JSON.stringify(await run(process.argv.slice(2)), null, 2)); }
  catch (e) { console.error(e.message);process.exitCode = 1; }
}
