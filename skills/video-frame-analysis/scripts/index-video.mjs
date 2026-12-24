import { spawn, execFileSync } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { once } from 'node:events';

const [source, output, comparison] = process.argv.slice(2);
if (!source || !output) {
  throw new Error('Usage: node index-video.mjs VIDEO NEW_OUTPUT_DIR [COMPARISON]');
}
const width = 160;
const height = 90;
const pixels = width * height;

function probe(file, args) {
  return JSON.parse(execFileSync('ffprobe', ['-v', 'error', ...args, '-of', 'json', file], {
    maxBuffer: 128 * 1024 * 1024,
  }));
}

async function index(input, name) {
  const file = resolve(input);
  const metadata = probe(file, ['-show_streams']);
  const { frames } = probe(file, [
    '-select_streams', 'v:0', '-show_frames',
    '-show_entries', 'frame=pts,best_effort_timestamp,duration_time,key_frame',
  ]);
  if (!frames?.length) throw new Error('No video frames');
  const stream = metadata.streams.find((track) => track.codec_type === 'video');
  const [numerator, denominator] = stream.time_base.split('/').map(Number);
  const firstPts = Number(frames[0].best_effort_timestamp);
  const decoder = spawn('ffmpeg', [
    '-nostdin', '-v', 'error', '-xerror', '-i', file, '-map', '0:v:0',
    '-vf', `scale=${width}:${height},format=gray`, '-fps_mode', 'passthrough', '-f', 'rawvideo', 'pipe:1',
  ], { stdio: ['ignore', 'pipe', 'inherit'] });
  const completed = once(decoder, 'close');
  let remainder = Buffer.alloc(0);
  let previous;
  const rows = [];
  try {
    for await (const chunk of decoder.stdout) {
      const data = Buffer.concat([remainder, chunk]);
      let offset = 0;
      for (; offset + pixels <= data.length; offset += pixels) {
        const frame = frames[rows.length];
        const pts = Number(frame?.best_effort_timestamp);
        if (!Number.isSafeInteger(pts) || pts < (rows.at(-1)?.pts ?? firstPts)) {
          throw new Error(`Missing or invalid presentation timestamp at frame ${rows.length}`);
        }
        const current = data.subarray(offset, offset + pixels);
        let total = 0;
        let changed = 0;
        const regions = Array(9).fill(0);
        if (previous) {
          for (let i = 0; i < pixels; i++) {
            const delta = Math.abs(current[i] - previous[i]);
            total += delta;
            if (delta >= 12) changed++;
            const column = Math.floor((i % width) * 3 / width);
            const row = Math.floor(Math.floor(i / width) * 3 / height);
            regions[row * 3 + column] += delta;
          }
        }
        rows.push({
          frame: rows.length, pts, nativePts: frame.pts ?? null, time: (pts - firstPts) * numerator / denominator,
          duration: frame.duration_time == null ? null : Number(frame.duration_time),
          keyframe: !!frame.key_frame,
          delta: previous ? total / pixels : null,
          changedFraction: previous ? changed / pixels : null,
          regionDeltaSums: previous ? regions : null,
        });
        previous = current;
      }
      remainder = data.subarray(offset);
    }
    const [code] = await completed;
    if (code || remainder.length || rows.length !== frames.length) {
      throw new Error(`Decode/index mismatch: exit=${code}, decoded=${rows.length}, probed=${frames.length}`);
    }
  } finally {
    if (decoder.exitCode === null) decoder.kill();
  }
  await writeFile(join(output, `${name}.jsonl`), rows.map((row) => JSON.stringify(row)).join('\n') + '\n');
  return { rows, metadata: { file, timeBase: stream.time_base, frames: rows.length, tracks: metadata.streams } };
}

await mkdir(output);
const main = await index(source, 'source');
const manifest = { source: main.metadata };
if (comparison) {
  const other = await index(comparison, 'comparison');
  const pairs = [];
  let cursor = 0;
  for (const frame of main.rows) {
    while (cursor + 1 < other.rows.length && other.rows[cursor + 1].time <= frame.time) cursor++;
    const candidate = other.rows[cursor];
    const end = candidate.time + (candidate.duration ?? 0);
    const inRange = cursor + 1 < other.rows.length || frame.time < end || frame.time === candidate.time;
    pairs.push({ sourceFrame: frame.frame, comparisonFrame: inRange ? candidate.frame : null,
      timeOffset: inRange ? frame.time - candidate.time : null });
  }
  await writeFile(join(output, 'pairs.jsonl'), pairs.map((pair) => JSON.stringify(pair)).join('\n') + '\n');
  manifest.comparison = other.metadata;
  manifest.alignment = 'Elapsed time from first PTS; active comparison frame. Verify editorial alignment independently.';
}
await writeFile(join(output, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
