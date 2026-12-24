#!/usr/bin/env node
import {readFile, readdir, writeFile, realpath} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {dirname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const sourceTrees = ['assets/demos', 'assets/patterns', 'references/scenes', 'references/sources', 'references/adaptations'];

export const isPrivateLibraryEntry = name => ['.git', 'local', 'experience.local.md'].includes(name) || name.includes('.local.');

export async function libraryPaths(root) {
  const files = ['assets/catalogue.json'];
  async function walk(folder) {
    for (const entry of await readdir(resolve(root, folder), {withFileTypes: true})) {
      if (isPrivateLibraryEntry(entry.name)) continue;
      const path = folder + '/' + entry.name;
      if (entry.isSymbolicLink()) throw new Error('Source library must not contain symlinks: ' + path);
      if (entry.isDirectory()) await walk(path);
      else if (entry.isFile()) files.push(path);
    }
  }
  for (const tree of sourceTrees) await walk(tree);
  return files.sort();
}

export async function collectSnapshot(root) {
  const catalogue = JSON.parse(await readFile(resolve(root, 'assets/catalogue.json'), 'utf8'));
  const files = [];
  for (const path of await libraryPaths(root)) {
    const bytes = await readFile(resolve(root, path));
    files.push({path, bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex')});
  }
  return {
    source: 'motion-ops maintained source library', migrated_from: 'interaction-reproduction-ops',
    captured_at: new Date().toISOString(),
    scope: 'Source methods, self-authored demos, necessary assets and prior reuse modules',
    note: 'Current integrity manifest. Rebuilding it does not verify interactions or change source evidence dates.',
    effects: catalogue.effects.length, scenes: catalogue.scenes.length, files,
  };
}

const invoked = process.argv[1] && await realpath(process.argv[1]).catch(() => null);
if (invoked === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  if (args.length > 1 || (args.length === 1 && !['--write', '--help'].includes(args[0]))) {
    throw new Error('Usage: node library-snapshot.mjs [--write|--help]');
  }
  if (args[0] === '--help') console.log('Generate a read-only source inventory; --write explicitly updates references/library-snapshot.json.');
  else {
    const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
    const snapshot = await collectSnapshot(root);
    if (args[0] === '--write') await writeFile(resolve(root, 'references/library-snapshot.json'), JSON.stringify(snapshot, null, 2) + '\n');
    console.log(JSON.stringify({written: args[0] === '--write', effects: snapshot.effects, scenes: snapshot.scenes, files: snapshot.files.length}));
  }
}
