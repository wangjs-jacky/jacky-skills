// Prepare a fresh native Pro project from the director's timed-by-audio shot plan.
import { readFile, writeFile, mkdir, copyFile, access } from 'node:fs/promises';
import { dirname, extname, resolve, join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const [planFile, destination] = process.argv.slice(2);
if (!destination) throw Error('Usage: node build.mjs PLAN.json NEW_EDITION_DIRECTORY');
const settings = await readFile(new URL('../studio.local.json', import.meta.url), 'utf8').catch((error) => {
  if (error.code !== 'ENOENT') throw error;
  return '{}';
});
const local = JSON.parse(settings);
const render = process.env.MH_BIN || local.mhBin || 'mh';
const call = (bin, args) => execFileSync(bin, args, { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 });
const plan = JSON.parse(await readFile(planFile, 'utf8'));
const fps = plan.fps ?? 30;
if (!Number.isInteger(fps) || fps < 1 || fps > 60 || !plan.title?.trim() || !Array.isArray(plan.shots) || !plan.shots.length) {
  throw Error('Expected title, shots and frame rate 1–60');
}
const inputs = dirname(resolve(planFile));
const out = resolve(destination);
const project = join(out, 'project');
const template = fileURLToPath(new URL('../assets/', import.meta.url));
const ids = new Set();
const shots = [];
const media = [];
const imports = [];
const literals = [];
const images = ['.jpg', '.jpeg', '.png', '.webp', '.avif'];
const videos = ['.mp4', '.webm'];
const fontsExts = ['.ttf', '.otf', '.woff2', '.woff'];

async function source(path, formats, localName) {
  if (typeof path !== 'string') throw Error('Missing media path: ' + localName);
  const file = resolve(inputs, path);
  const ext = extname(file).toLowerCase();
  if (!formats.includes(ext)) throw Error('Unsupported format: ' + file);
  await access(file);
  const name = localName + ext;
  media.push({ file, name });
  imports.push('import ' + localName + ' from ' + JSON.stringify('../media/' + name) + ';');
  return file;
}

// Optional font bindings so adopted display/body fonts never silently fall back to PingFang SC.
const fontRules = [];
const fontMeta = {};
if (plan.fonts && typeof plan.fonts === 'object') {
  for (const [role, fontRel] of Object.entries(plan.fonts)) {
    if (!fontRel || !['display', 'body'].includes(role)) continue;
    const fontAbs = resolve(inputs, fontRel);
    const ext = extname(fontAbs).toLowerCase();
    if (!fontsExts.includes(ext)) throw Error('Unsupported font format: ' + fontAbs);
    await access(fontAbs);
    const localName = `font_${role}${ext}`;
    media.push({ file: fontAbs, name: localName });
    const family = role === 'display' ? 'StudioDisplay' : 'StudioBody';
    fontMeta[role] = { family, file: 'media/' + localName };
    fontRules.push(`@font-face { font-family: "${family}"; src: url("../media/${localName}"); font-display: block; }`);
  }
}

// Optional persistent corner talking avatar (Q-bounce on B-roll / non-portrait shots)
let hasCornerAvatar = false;
if (plan.avatar) {
  await source(plan.avatar, images, 'cornerAvatarAsset');
  hasCornerAvatar = true;
}

let patterns;
let cursor = 0;
for (const [i, shot] of plan.shots.entries()) {
  if (typeof shot?.id !== 'string' || !/^[A-Za-z][\w-]*$/.test(shot.id) || ids.has(shot.id) || !shot.text?.trim() || !shot.title?.trim()) {
    throw Error('Invalid id, title or text in shot ' + (i + 1));
  }
  ids.add(shot.id);
  if (shot.cards !== undefined && (!Array.isArray(shot.cards) || shot.cards.some((id) => typeof id !== 'string' || !id))) {
    throw Error('Invalid referenced card IDs');
  }
  if (shot.cards?.length) {
    const series = plan.seriesDir ? resolve(inputs, plan.seriesDir) : process.env.MOTION_VIDEO_SERIES || local.seriesDir;
    if (!series) throw Error('Provide the series directory for the referenced cards');
    if (!patterns) {
      patterns = new Set(JSON.parse(await readFile(join(series, 'series.canvas'), 'utf8')).nodes.filter((n) => n.type === 'text').map((n) => n.id));
    }
    for (const id of shot.cards) if (!patterns.has(id)) throw Error('Unknown series card: ' + id);
  }
  const sound = 'sound' + i;
  const visual = 'visual' + i;
  const voice = await source(shot.audio, ['.wav', '.mp3', '.m4a', '.aac'], sound);
  const manifest = await readFile(join(dirname(voice), 'voices.json'), 'utf8').catch((error) => {
    if (error.code !== 'ENOENT') throw error;
    return null;
  });
  if (manifest) {
    const parsedManifest = JSON.parse(manifest);
    const clip = parsedManifest.clips.find((x) => x.id === shot.id);
    const actualHash = createHash('sha256').update(await readFile(voice)).digest('hex');
    if (!clip || clip.text !== shot.text || clip.sha256 !== actualHash) throw Error('Narration/text mismatch: ' + shot.id);
  }
  let itemLiterals = null;
  if (shot.kind === 'flow') {
    if (!Array.isArray(shot.labels) || shot.labels.length < 2 || shot.labels.length > 4 || shot.labels.some((x) => typeof x !== 'string' || !x.trim()) || !shot.result?.trim()) {
      throw Error('Flow needs 2–4 input labels and a result: ' + shot.id);
    }
  } else if (['chapter', 'compare', 'prompt-card', 'scroll-doc', 'card-reject', 'spotlight-punch', 'rhythm-meter', 'waveform-duck', 'step-gates', 'font-showcase'].includes(shot.kind)) {
    // Code-rendered B-roll component — no visual file required.
  } else if (shot.kind === 'card-fan') {
    if (!Array.isArray(shot.items) || shot.items.length < 2 || shot.items.length > 6) {
      throw Error('card-fan needs 2–6 items with image paths: ' + shot.id);
    }
    itemLiterals = [];
    for (const [j, item] of shot.items.entries()) {
      const key = `cardItem_${i}_${j}`;
      await source(item.image, images, key);
      itemLiterals.push(`{image:${key},label:${JSON.stringify(item.label || '')}}`);
    }
  } else if (['portrait', 'still', 'recording', 'hero-equation', 'loupe-zoom'].includes(shot.kind)) {
    await source(shot.kind === 'recording' ? shot.video : shot.image, shot.kind === 'recording' ? videos : images, visual);
  } else {
    throw Error('Unimplemented shot kind: ' + shot.kind);
  }
  const probe = JSON.parse(call('ffprobe', ['-v', 'error', '-show_entries', 'stream=codec_type:format=duration', '-of', 'json', voice]));
  const audioSeconds = Number(probe.format.duration);
  if (!probe.streams.some((x) => x.codec_type === 'audio') || !(audioSeconds > 0 && Number.isFinite(audioSeconds))) {
    throw Error('Unreadable narration: ' + voice);
  }
  const frames = Math.ceil(audioSeconds * fps - 1e-7);
  const hasVisual = ['portrait', 'still', 'recording', 'hero-equation', 'loupe-zoom'].includes(shot.kind);
  const row = {
    id: shot.id,
    kind: shot.kind,
    text: shot.text,
    title: shot.title,
    step: shot.step || '',
    badge: shot.badge || '',
    showTitle: shot.showTitle,
    labels: shot.labels,
    result: shot.result,
    leftTitle: shot.leftTitle,
    leftLabel: shot.leftLabel,
    leftItems: shot.leftItems,
    rightTitle: shot.rightTitle,
    rightSub: shot.rightSub,
    rightItems: shot.rightItems,
    symbol: shot.symbol,
    lines: shot.lines,
    heroText: shot.heroText,
    heroSub: shot.heroSub,
    crossText: shot.crossText,
    punchText: shot.punchText,
    beats: shot.beats,
    leftValue: shot.leftValue,
    leftNote: shot.leftNote,
    rightValue: shot.rightValue,
    rightNote: shot.rightNote,
    waveMode: shot.waveMode,
    gates: shot.gates,
    fullBleed: shot.fullBleed,
    callout: shot.callout,
    focusX: shot.focusX,
    focusY: shot.focusY,
    zoom: shot.zoom,
    aspect: shot.aspect,
    backdrop: shot.backdrop,
    cornerAvatar: shot.cornerAvatar,
    startFrame: cursor,
    endFrame: cursor + frames,
    start: cursor / fps,
    duration: frames / fps,
    audioSeconds,
    cards: shot.cards ?? [],
  };
  const relativeMedia = (key) => 'media/' + media.find((m) => m.name.startsWith(key + '.')).name;
  shots.push({ ...row, audio: relativeMedia(sound), ...(hasVisual ? { visual: relativeMedia(visual) } : {}) });
  const extraItems = itemLiterals ? ', items:[' + itemLiterals.join(',') + ']' : '';
  literals.push('{...' + JSON.stringify(row) + ', sound:' + sound + ', visual:' + (hasVisual ? visual : 'null') + extraItems + '}');
  cursor += frames;
}

call(render, ['--version']);
await mkdir(out);
await writeFile(join(out, 'input-plan.json'), JSON.stringify(plan, null, 2));
call(render, ['new', '--type', 'pro', project]);
const mediaDir = join(project, 'media');
await mkdir(mediaDir);
for (const item of media) await copyFile(item.file, join(mediaDir, item.name));

let src = await readFile(join(template, 'episode.tsx'), 'utf8');
src = src
  .replace('/* MEDIA_IMPORTS */', () => imports.join('\n'))
  .replace(
    '/* EPISODE_DATA */',
    () =>
      'const fps=' +
      fps +
      ', duration=' +
      cursor / fps +
      ';\nconst watermarkText: string = ' +
      JSON.stringify(typeof plan.watermark === 'string' ? plan.watermark : '') +
      ';\nconst defaultBackdrop: string = ' +
      JSON.stringify(typeof plan.backdrop === 'string' ? plan.backdrop : '') +
      ';\nconst cornerAvatar: AssetReference<\'image\'> | null = ' +
      (hasCornerAvatar ? 'cornerAvatarAsset' : 'null') +
      ';\nconst shots: Shot[]=[' +
      literals.join(',\n') +
      '];'
  );
await writeFile(join(project, 'src', 'episode.tsx'), src);

let css = await readFile(join(template, 'episode.css'), 'utf8');
if (fontRules.length) {
  const vars = [
    ':root {',
    fontMeta.display ? '  --font-display: "StudioDisplay", "PingFang SC", "Noto Sans CJK SC", system-ui, sans-serif;' : '',
    fontMeta.body ? '  --font-body: "StudioBody", "PingFang SC", "Noto Sans CJK SC", system-ui, sans-serif;' : '',
    '}',
  ]
    .filter(Boolean)
    .join('\n');
  css = fontRules.join('\n') + '\n' + css + '\n' + vars + '\n';
}
await writeFile(join(project, 'src', 'episode.css'), css);
await writeFile(join(project, 'src', 'project.ts'), "export { default } from './episode';\n");

const timeline = { title: plan.title, fps, totalFrames: cursor, fonts: fontMeta, shots };
await writeFile(join(project, 'timeline.json'), JSON.stringify(timeline, null, 2));
function timestamp(seconds) {
  const ms = Math.round(seconds * 1000);
  const str = (n) => String(n).padStart(2, '0');
  return str(Math.floor(ms / 3600000)) + ':' + str(Math.floor(ms / 60000) % 60) + ':' + str(Math.floor(ms / 1000) % 60) + ',' + String(ms % 1000).padStart(3, '0');
}
await writeFile(
  join(out, 'captions.srt'),
  shots.map((s, i) => i + 1 + '\n' + timestamp(s.start) + ' --> ' + timestamp(s.endFrame / fps) + '\n' + s.text + '\n').join('\n')
);
const mp4 = join(out, 'episode.mp4');
const receipt = JSON.parse(call(render, ['render', mp4, '--project', project, '--json', JSON.stringify({ fps, quality: 'high' })]));
if (!receipt.saved) throw Error('MotionHarness did not confirm save');
const actual = JSON.parse(call('ffprobe', ['-v', 'error', '-show_entries', 'stream=codec_type,codec_name,nb_frames,width,height:format=duration', '-of', 'json', mp4]));
if (Number(actual.streams.find((s) => s.codec_type === 'video')?.nb_frames) !== cursor || !actual.streams.some((s) => s.codec_type === 'audio')) {
  throw Error('Unexpected frame or audio stream count');
}
call('ffmpeg', ['-nostdin', '-v', 'error', '-xerror', '-i', mp4, '-map', '0:v', '-map', '0:a', '-f', 'null', '-']);
await writeFile(
  join(out, 'render.json'),
  JSON.stringify({ receipt, actual, fonts: fontMeta, planSHA256: createHash('sha256').update(await readFile(planFile)).digest('hex') }, null, 2)
);
console.log(mp4);
