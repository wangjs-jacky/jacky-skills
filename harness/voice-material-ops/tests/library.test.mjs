import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { run, verifyLibrary } from '../scripts/library.mjs';

function wav(seed = 1) {
  const b = Buffer.alloc(44 + 4800);b.write('RIFF');b.writeUInt32LE(b.length - 8, 4);b.write('WAVEfmt ', 8);b.writeUInt32LE(16, 16);b.writeUInt16LE(1, 20);b.writeUInt16LE(1, 22);b.writeUInt32LE(24000, 24);b.writeUInt32LE(48000, 28);b.writeUInt16LE(2, 32);b.writeUInt16LE(16, 34);b.write('data', 36);b.writeUInt32LE(4800, 40);
  for (let i = 44; i < b.length; i += 2) b.writeInt16LE(seed * 1000, i);return b;
}
async function setup(t) {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'voice-library-test-'));t.after(() => fs.rm(root, { recursive: true, force: true }));
  const source = path.join(root, 'ref.wav'), cast = path.join(root, 'cast.json'), library = path.join(root, 'library');await fs.writeFile(source, wav());
  await fs.writeFile(cast, JSON.stringify({ 主角: { id: 'v_test', has_reference: true, ref_path: source, ref_text: '这是一段测试台词。', name: '测试青年', design_prompt: '青年男声', language: 'zh', params: { temperature: 0.75 } } }));
  const imported = ['import-breezecast', '--library', library, '--cast', cast, '--work', 'test-book', '--title', '测试作品'];
  return { root, source, cast, library, imported };
}
async function catalog(root) { return JSON.parse(await fs.readFile(path.join(root, 'catalog.json'))); }

test('self-recording import retains the authorized original and transcript through backup and restore', async t => {
  const s = await setup(t);
  await run([...s.imported, '--scope', 'dedicated', '--apply']);
  const original = path.join(s.root, 'original.wav');
  const words = '这是测试逐字稿。';
  await fs.writeFile(s.source, wav(2));
  await fs.writeFile(original, wav(3));
  const args = ['import-self-recording', '--library', s.library, '--name', '测试本人', '--scope', 'general',
    '--audio', s.source, '--text', words, '--original', original, '--conversion', '测试转换',
    '--authorization-scope', '测试用途', '--authorization-evidence', '测试授权依据'];
  const preview = await run(args);
  assert.equal((await catalog(s.library)).voices.length, 1);
  const imported = await run([...args, '--apply']);
  assert.equal(imported.voice_id, preview.voice_id);
  const saved = await catalog(s.library);
  const voice = saved.voices.find(v => v.voice_id === imported.voice_id);
  const sample = voice.versions[0];
  assert.equal(sample.reference.text, words);
  assert.equal(sample.provenance.kind, 'authorized-self-reference');
  assert.deepEqual(sample.provenance.authorization, { scope: '测试用途', evidence: '测试授权依据' });
  assert.deepEqual(await run([...args, '--apply']), { applied: false, reused: true, voice_id: voice.voice_id, version: 1 });
  assert.deepEqual(await catalog(s.library), saved);

  const backup = path.join(s.root, 'backup');
  const restored = path.join(s.root, 'restored');
  await run(['backup', '--library', s.library, '--destination', backup, '--apply']);
  await run(['restore', '--library', backup, '--destination', restored, '--apply']);
  assert.ok((await fs.readFile(path.join(restored, sample.provenance.original.audio))).equals(wav(3)));
  assert.equal((await verifyLibrary(restored)).reference_versions, 2);
  await fs.appendFile(path.join(restored, sample.provenance.original.audio), 'damage');
  await assert.rejects(verifyLibrary(restored), /Original SHA-256 mismatch/);
});

test('self-recording import rejects synthetic duplicates and keeps immutable versions', async t => {
  const s = await setup(t);
  await run([...s.imported, '--apply']);
  const args = ['import-self-recording', '--library', s.library, '--name', '测试本人', '--scope', 'general',
    '--audio', s.source, '--text', '测试', '--authorization-scope', '测试用途', '--authorization-evidence', '测试证据', '--apply'];
  await assert.rejects(run(args), /different source/);
  await fs.writeFile(s.source, wav(2));
  const imported = await run(args);
  await fs.writeFile(s.source, wav(3));
  await assert.rejects(run(args), /use --voice/);
  const updated = await run([...args, '--voice', imported.voice_id]);
  assert.equal(updated.version, 2);
  const voice = (await catalog(s.library)).voices.find(v => v.voice_id === imported.voice_id);
  assert.equal(voice.versions[0].provenance.original.audio, voice.versions[0].reference.audio);
  assert.ok((await fs.readFile(path.join(s.library, voice.versions[0].reference.audio))).equals(wav(2)));
  assert.equal((await verifyLibrary(s.library)).reference_versions, 3);
});

test('import preview writes no library, actual import is portable and repeat import deduplicates', async t => {
  const s = await setup(t);assert.equal((await run(s.imported)).applied, false);await assert.rejects(fs.stat(s.library), { code: 'ENOENT' });
  await run([...s.imported, '--apply']);assert.deepEqual(await verifyLibrary(s.library), { valid: true, voices: 1, reference_versions: 1, works: 1, characters: 1 });
  assert.equal((await run([...s.imported, '--apply'])).new_references, 0);assert.equal((await catalog(s.library)).works[0].characters.length, 1);
  await fs.rm(s.source);const result = await run(['cast', '--library', s.library, '--work', 'test-book']);assert.equal(result[0].engine_bindings.breezecast.voice_id, 'v_test');assert.ok((await fs.readFile(result[0].reference_path)).equals(wav()));
});

test('damaged references and missing audio fail verification', async t => {
  const s = await setup(t);await run([...s.imported, '--apply']);const c = await catalog(s.library), p = path.join(s.library, c.voices[0].versions[0].reference.audio);await fs.appendFile(p, 'damage');await assert.rejects(verifyLibrary(s.library), /SHA-256/);await fs.rm(p);await assert.rejects(verifyLibrary(s.library), /ENOENT/);
});

test('new voice versions preserve previous cast bindings and old samples', async t => {
  const s = await setup(t);await run([...s.imported, '--apply']);const c = await catalog(s.library), id = c.voices[0].voice_id;await fs.writeFile(s.source, wav(2));
  const args = ['add-version', '--library', s.library, '--voice', id, '--audio', s.source, '--text', '新试读', '--reason', '测试新版本'];await run(args);assert.equal((await catalog(s.library)).voices[0].versions.length, 1);await run([...args, '--apply']);
  const after = await catalog(s.library);assert.equal(after.voices[0].versions.length, 2);assert.equal(after.works[0].characters[0].version, 1);assert.deepEqual(after.voices[0].versions[1].engine_bindings, {});assert.equal((await verifyLibrary(s.library)).reference_versions, 2);
});

test('rebind needs explicit replacement, supports reverting to old version', async t => {
  const s = await setup(t);await run([...s.imported, '--apply']);const id = (await catalog(s.library)).voices[0].voice_id;
  await run(['add-version', '--library', s.library, '--voice', id, '--audio', s.source, '--text', '新试读', '--reason', '新版本', '--apply']);
  const bind = ['bind', '--library', s.library, '--work', 'test-book', '--character', '主角', '--voice', id, '--version', '2', '--reason', '测试替换', '--apply'];await assert.rejects(run(bind), /--replace/);await run([...bind, '--replace']);assert.equal((await catalog(s.library)).works[0].characters[0].version, 2);
  bind[bind.indexOf('--version') + 1] = '1';await run([...bind, '--replace']);assert.equal((await catalog(s.library)).works[0].characters[0].version, 1);
});

test('snapshot and restore preserve references after original library disappears', async t => {
  const s = await setup(t);await run([...s.imported, '--apply']);const backup = path.join(s.root, 'backup'), restored = path.join(s.root, 'restored');
  await run(['backup', '--library', s.library, '--destination', backup, '--apply']);await fs.rm(s.library, { recursive: true });await fs.rm(s.source);
  await run(['restore', '--library', backup, '--destination', restored, '--apply']);assert.equal((await verifyLibrary(restored)).voices, 1);
  await assert.rejects(run(['restore', '--library', backup, '--destination', restored, '--apply']), /already exists/);
});

test('snapshots into source or a symlink to its child are rejected', async t => {
  const s = await setup(t);await run([...s.imported, '--apply']);await assert.rejects(run(['backup', '--library', s.library, '--destination', path.join(s.library, 'nested'), '--apply']), /outside/);
  const alias = path.join(s.root, 'alias');await fs.symlink(s.library, alias);await assert.rejects(run(['backup', '--library', s.library, '--destination', path.join(alias, 'nested'), '--apply']), /inside source/);
});

test('catalog cannot reference outside root; unknown cast versions rejected', async t => {
  const s = await setup(t);await run([...s.imported, '--apply']);const p = path.join(s.library, 'catalog.json'), c = await catalog(s.library);c.voices[0].versions[0].reference.audio = '../ref.wav';await fs.writeFile(p, JSON.stringify(c));await assert.rejects(verifyLibrary(s.library), /does not belong/);
});

test('external reference symlinks and concurrent writers are rejected', async t => {
  const s = await setup(t);await run([...s.imported, '--apply']);const c = await catalog(s.library), p = path.join(s.library, c.voices[0].versions[0].reference.audio);await fs.rm(p);await fs.symlink(s.source, p);await assert.rejects(verifyLibrary(s.library), /symlink or escape/);
  await fs.writeFile(path.join(s.library, '.catalog.lock'), 'busy');await assert.rejects(run([...s.imported, '--apply']), /Catalog busy/);
});

test('incomplete cast fails before writes; changed role binding never silently replaces', async t => {
  const s = await setup(t);await run([...s.imported, '--apply']);await fs.writeFile(s.source, wav(2));await assert.rejects(run([...s.imported, '--apply']), /already bound differently/);assert.equal((await verifyLibrary(s.library)).voices, 1);
  await fs.writeFile(s.cast, JSON.stringify({ 无效: { has_reference: true } }));await assert.rejects(run([...s.imported, '--apply']), /Incomplete/);
});

test('CLI executes through an installed symlink, not only direct source path', async t => {
  const s = await setup(t);await run([...s.imported, '--apply']);
  const { fileURLToPath } = await import('node:url');const { execFile } = await import('node:child_process');const { promisify } = await import('node:util');
  const alias = path.join(s.root, 'installed-library.mjs');await fs.symlink(fileURLToPath(new URL('../scripts/library.mjs', import.meta.url)), alias);
  const { stdout } = await promisify(execFile)(process.execPath, [alias, 'verify', '--library', s.library]);assert.equal(JSON.parse(stdout).voices, 1);
});

test('classification preserves references and bindings, and filters cards available to each work', async t => {
  const s = await setup(t);await run([...s.imported, '--scope', 'dedicated', '--apply']);
  const before = await catalog(s.library), voice = before.voices[0];
  await run(['bind', '--library', s.library, '--work', 'other-book', '--title', '另一本书', '--character', '新角色', '--voice', voice.voice_id, '--version', '1', '--reason', '用户指定复用', '--apply']);
  assert.equal((await run(['list', '--library', s.library, '--work', 'other-book'])).length, 0);
  assert.equal((await run(['cast', '--library', s.library, '--work', 'other-book'])).length, 1);
  const change = ['classify', '--library', s.library, '--voice', voice.voice_id, '--scope', 'general', '--reason', '用户指定通用'];
  const bytesBefore = await fs.readFile(path.join(s.library, 'catalog.json'));
  await run(change);assert.deepEqual(await fs.readFile(path.join(s.library, 'catalog.json')), bytesBefore);
  await run([...change, '--apply']);
  const after = await catalog(s.library);
  assert.deepEqual(after.voices[0].versions, voice.versions);
  assert.deepEqual(after.works[0], before.works[0]);
  assert.equal((await run(['list', '--library', s.library, '--scope', 'general', '--work', 'other-book'])).length, 1);
  assert.equal((await run(['list', '--library', s.library, '--scope', 'dedicated'])).length, 0);
  assert.equal((await verifyLibrary(s.library)).reference_versions, 1);
  const history = await fs.readdir(path.join(s.library, 'history'));
  const snapshots = await Promise.all(history.map(p => fs.readFile(path.join(s.library, 'history', p))));
  assert.ok(snapshots.some(b => b.equals(bytesBefore)));
  const backup = path.join(s.root, 'classified-backup');
  await run(['backup', '--library', s.library, '--destination', backup, '--apply']);
  assert.deepEqual((await catalog(backup)).voices[0].scope, after.voices[0].scope);
});

test('legacy cards stay unclassified; invalid scope writes are rejected without changing catalog', async t => {
  const s = await setup(t);await run([...s.imported, '--apply']);
  const id = (await catalog(s.library)).voices[0].voice_id;
  assert.equal((await run(['list', '--library', s.library, '--scope', 'unclassified'])).length, 1);
  const classify = ['classify', '--library', s.library, '--voice', id, '--reason', '测试分类', '--apply'];
  const before = await fs.readFile(path.join(s.library, 'catalog.json'));
  await assert.rejects(run([...classify, '--scope', 'dedicated']), /--work/);
  await assert.rejects(run([...classify, '--scope', 'dedicated', '--work', 'missing-book']), /existing work/);
  await assert.rejects(run([...classify, '--scope', 'other']), /--scope/);
  await assert.rejects(run(['list', '--library', s.library, '--scope', 'other']), /--scope/);
  assert.deepEqual(await fs.readFile(path.join(s.library, 'catalog.json')), before);
  await fs.writeFile(path.join(s.library, '.catalog.lock'), 'busy');
  await assert.rejects(run([...classify, '--scope', 'general']), /Catalog busy/);
  assert.deepEqual(await fs.readFile(path.join(s.library, 'catalog.json')), before);
});

test('importing an existing dedicated sample into another work does not silently reclassify it', async t => {
  const s = await setup(t);await run([...s.imported, '--scope', 'dedicated', '--apply']);
  const voice = (await catalog(s.library)).voices[0];
  const other = [...s.imported];other[other.indexOf('--work') + 1] = 'other-book';
  await run([...other, '--scope', 'general', '--apply']);
  const after = await catalog(s.library);
  assert.equal(after.voices.length, 1);assert.deepEqual(after.voices[0], voice);
  assert.equal(after.works[1].characters[0].voice_id, voice.voice_id);
  assert.equal((await run(['list', '--library', s.library, '--scope', 'dedicated', '--work', 'test-book'])).length, 1);
  assert.equal((await run(['list', '--library', s.library, '--scope', 'dedicated', '--work', 'other-book'])).length, 0);
});

test('new engine usage keeps voice version, original approval and cast; records are idempotent', async t => {
  const s = await setup(t);await run([...s.imported, '--apply']);
  const initial = await catalog(s.library), voice = initial.voices[0], version = voice.versions[0];
  const args = ['record-engine-use','--library',s.library,'--voice',voice.voice_id,'--version','1','--engine','mlx-audio','--model','qwen3-tts','--deployment','test-runtime','--reference-sha256',version.reference.sha256,'--evidence',s.source,'--result','generated','--reason','模型接入测试'];
  const before = await fs.readFile(path.join(s.library,'catalog.json'));
  await run(args);assert.deepEqual(await fs.readFile(path.join(s.library,'catalog.json')),before);
  const receipt = await run([...args,'--apply']);
  const after = await catalog(s.library), changed = after.voices[0].versions[0];
  assert.equal(after.voices[0].versions.length,1);assert.deepEqual(changed.reference,version.reference);assert.deepEqual(changed.approval,version.approval);assert.deepEqual(after.works,initial.works);
  assert.equal(changed.engine_uses[0].review.status,'not_reviewed');assert.equal(changed.engine_uses[0].use_id,receipt.use_id);
  const committed = await fs.readFile(path.join(s.library,'catalog.json'));
  assert.equal((await run([...args,'--apply'])).changed,false);assert.deepEqual(await fs.readFile(path.join(s.library,'catalog.json')),committed);
  await run(['review-engine-use','--library',s.library,'--voice',voice.voice_id,'--version','1','--use',receipt.use_id,'--review','approved','--reason','用户明确认可本次模型样音','--apply']);
  const reviewed = (await catalog(s.library)).voices[0].versions[0];
  assert.equal(reviewed.engine_uses[0].review.status,'approved');assert.deepEqual(reviewed.approval,version.approval);
  assert.equal((await run(['cast','--library',s.library,'--work','test-book']))[0].engine_uses.length,1);
  assert.equal((await verifyLibrary(s.library)).reference_versions,1);
});

test('engine usage rejects stale reference, missing evidence, conflicting mappings and busy writes', async t => {
  const s = await setup(t);await run([...s.imported,'--apply']);
  const c = await catalog(s.library), v=c.voices[0], ref=v.versions[0].reference;
  const base=['record-engine-use','--library',s.library,'--voice',v.voice_id,'--version','1','--engine','breezecast','--model','test-model','--deployment','test-runtime','--reference-sha256',ref.sha256,'--evidence',s.source,'--result','generated','--reason','测试','--apply'];
  const before=await fs.readFile(path.join(s.library,'catalog.json'));
  const stale=[...base];stale[stale.indexOf('--reference-sha256')+1]='0'.repeat(64);await assert.rejects(run(stale),/matching/);
  const missing=[...base];missing[missing.indexOf('--evidence')+1]=path.join(s.root,'missing.wav');await assert.rejects(run(missing),/ENOENT/);
  await assert.rejects(run([...base,'--engine-voice-id','different-native-id']),/--replace/);
  await fs.writeFile(path.join(s.library,'.catalog.lock'),'busy');await assert.rejects(run(base),/Catalog busy/);
  assert.deepEqual(await fs.readFile(path.join(s.library,'catalog.json')),before);
});

test('same native id cannot silently move an existing engine mapping to another model or deployment', async t => {
  const s = await setup(t);await run([...s.imported,'--apply']);
  const c=await catalog(s.library),v=c.voices[0],ref=v.versions[0].reference;
  const args=['record-engine-use','--library',s.library,'--voice',v.voice_id,'--version','1','--engine','new-engine','--engine-voice-id','same-id','--model','model-a','--deployment','runtime-a','--reference-sha256',ref.sha256,'--evidence',s.source,'--result','generated','--reason','测试初次映射','--apply'];
  await run(args);
  const before=await fs.readFile(path.join(s.library,'catalog.json'));
  for (const flag of ['--model','--deployment']) {
    const changed=[...args];changed[changed.indexOf(flag)+1]='different-value';
    await assert.rejects(run(changed),/--replace/);
    assert.deepEqual(await fs.readFile(path.join(s.library,'catalog.json')),before);
  }
});
