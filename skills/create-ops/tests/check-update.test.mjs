import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const run = promisify(execFile);
const script = path.resolve(import.meta.dirname, '../scripts/check-update.sh');

async function check(home, updateFile) {
  const env = {
    ...process.env,
    HOME: home,
    XDG_CACHE_HOME: path.join(home, '.cache'),
    CREATE_OPS_UPDATE_URL: `file://${updateFile}`,
  };
  const result = await run('bash', [script], { env });
  return result.stdout.trim();
}

const home = await mkdtemp(path.join(os.tmpdir(), 'create-ops-update-'));
const updateFile = path.join(home, 'latest-version');
await writeFile(updateFile, '1.0.1\n');
try {
  assert.match(await check(home, updateFile), /create-ops 1\.0\.1 is available/);
  const marker = path.join(home, '.cache', 'create-ops', 'update-checked');
  assert.equal((await readFile(marker, 'utf8')).trim().length, 10);
  await writeFile(updateFile, '1.0.2\n');
  assert.equal(await check(home, updateFile), '', 'the daily marker must throttle checks');

  const secondHome = await mkdtemp(path.join(os.tmpdir(), 'create-ops-update-'));
  try {
    await writeFile(updateFile, '0.9.9\n');
    assert.equal(await check(secondHome, updateFile), '');
    const thirdHome = await mkdtemp(path.join(os.tmpdir(), 'create-ops-update-'));
    try {
      await writeFile(updateFile, 'not-semver\n');
      assert.equal(await check(thirdHome, updateFile), '', 'invalid versions stay silent');
    } finally {
      await rm(thirdHome, { recursive: true, force: true });
    }
  } finally {
    await rm(secondHome, { recursive: true, force: true });
  }
} finally {
  await rm(home, { recursive: true, force: true });
}

console.log('check-update tests passed');
