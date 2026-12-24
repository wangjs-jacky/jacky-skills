#!/usr/bin/env node
import {execFile} from 'node:child_process';
import {cp, lstat, mkdir, mkdtemp, realpath, rename, rm, rmdir} from 'node:fs/promises';
import {basename, dirname, isAbsolute, join, relative, resolve, sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {promisify} from 'node:util';
import {isPrivateLibraryEntry} from './library-snapshot.mjs';

const usage = 'Usage: node scripts/export-core.mjs <new path ending in motion-ops>';
const run = promisify(execFile);
const root = await realpath(resolve(dirname(fileURLToPath(import.meta.url)), '..'));

// Keep the photos at the paths used by the verified offline example.
const examplePhotos = ['blue', 'rose', 'rock', 'dusk'].map(name => `assets/demos/first/assets/alpine-${name}.jpg`);
const paths = [
  '.gitignore', 'SKILL.md', 'agents/openai.yaml', 'references', 'scripts',
  'assets/catalogue.json', 'assets/adapters', 'assets/patterns',
  'assets/examples/photography', ...examplePhotos,
];

async function exportCore(requestedPath) {
  const parent = await realpath(dirname(requestedPath));
  const target = join(parent, 'motion-ops');
  const fromSource = relative(root, target);
  if (!isAbsolute(fromSource) && fromSource !== '..' && !fromSource.startsWith('..' + sep)) {
    throw new Error('Choose a destination outside the source package');
  }
  const existing = await lstat(target).catch(error => {
    if (error.code !== 'ENOENT') throw error;
  });
  if (existing) throw new Error(`Destination already exists: ${target}`);

  const staging = await mkdtemp(join(parent, '.motion-ops-core-'));
  const stagedPackage = join(staging, 'motion-ops');
  try {
    for (const path of paths) {
      const source = join(root, path);
      const destination = join(stagedPackage, path);
      await mkdir(dirname(destination), {recursive: true});
      await cp(source, destination, {
        recursive: true,
        filter: async candidate => {
          const name = basename(candidate);
          if (candidate !== source && (name.startsWith('.') || isPrivateLibraryEntry(name))) return false;
          if ((await lstat(candidate)).isSymbolicLink()) {
            throw new Error(`Unexpected symlink in source: ${relative(root, candidate)}`);
          }
          return true;
        },
      });
    }
    const {stdout} = await run(process.execPath, [join(stagedPackage, 'scripts/validate.mjs'), '--core']);
    const {files, effects, omittedDemoFiles} = JSON.parse(stdout);
    // Reserve the target before promoting the validated package.
    await mkdir(target);
    try {
      await rename(stagedPackage, target);
    } catch (error) {
      await rmdir(target).catch(() => {});
      throw error;
    }
    return {target, files, effects, omittedDemoFiles};
  } finally {
    await rm(staging, {recursive: true, force: true});
  }
}

const [input, ...extra] = process.argv.slice(2);
if (input === '--help' && !extra.length) console.log(usage);
else if (!input || extra.length || input.startsWith('--') || basename(resolve(input)) !== 'motion-ops') {
  console.error(usage);
  process.exitCode = 2;
} else {
  try {
    console.log(JSON.stringify(await exportCore(resolve(input)), null, 2));
  } catch (error) {
    console.error(error.stdout?.trim() || error.message);
    process.exitCode = 1;
  }
}
