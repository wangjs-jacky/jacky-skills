import { readFile } from 'node:fs/promises';

const [file, deltaArg = '2', gapArg = '1', regionArg] = process.argv.slice(2);
const minDelta = Number(deltaArg);
const maxGap = Number(gapArg);
const region = regionArg == null ? null : Number(regionArg);
const validRegion = region === null || (Number.isInteger(region) && region >= 1 && region <= 9);
if (!validRegion || !file || !Number.isFinite(minDelta) || minDelta <= 0 || !Number.isInteger(maxGap) || maxGap < 0) {
  throw new Error('Usage: node group-motion.mjs FRAME_INDEX_JSONL [MIN_DELTA] [MAX_GAP_FRAMES] [REGION_1_TO_9]');
}

const rows = (await readFile(file, 'utf8')).trim().split('\n').map(JSON.parse);
const events = [];
// The 160×90 index divides columns into 54, 53, 53 pixels, with 30 pixels per row.
const regionArea = region === null ? null : 30 * ([54, 53, 53][(region - 1) % 3]);
let current;
for (const row of rows) {
  if (row.delta === null) continue;
  const delta = region === null ? row.delta : row.regionDeltaSums[region - 1] / regionArea;
  if (delta < minDelta) continue;
  if (!current || row.frame - current.lastFrame > maxGap + 1) {
    current = {
      status: 'candidate',
      firstFrame: row.frame,
      firstPts: row.pts,
      beforeFrame: row.frame - 1,
      lastFrame: row.frame,
      lastPts: row.pts,
      peakFrame: row.frame,
      peakDelta: delta,
      framesAboveThreshold: 0,
    };
    events.push(current);
  }
  current.lastFrame = row.frame;
  current.lastPts = row.pts;
  current.framesAboveThreshold++;
  if (delta > current.peakDelta) {
    current.peakFrame = row.frame;
    current.peakDelta = delta;
  }
}
for (const event of events) {
  event.afterFrame = event.lastFrame + 1 < rows.length ? event.lastFrame + 1 : null;
}
console.log(JSON.stringify({ minDelta, maxGap, region, events }, null, 2));
