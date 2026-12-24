#!/usr/bin/env node
import {access, readFile} from 'node:fs/promises';
import {dirname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {businessStates, motionTypes, readReferences} from './reference-metadata.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const catalogue = JSON.parse(await readFile(resolve(root, 'assets/catalogue.json'), 'utf8'));
const guides = JSON.parse(await readFile(resolve(root, 'references/adaptations/index.json'), 'utf8'));
const guideById = new Map(guides.map(g => [g.id, g]));
const options = {limit: 8, kind: 'effect'};
const usage = 'node search.mjs [--kind effect|guide|source] [--query 需求词] [--intent inspect|press|current|scroll|attract|compare|reorder|load|success] [--id ID] [--scene ID|别名 (effect)] [--state 业务状态 (guide/source)] [--motion 运动方式 (guide/source)] [--limit N] [--json] [--list-scenes]';
function fail(message) { console.error(message + '\n' + usage); process.exit(2); }
for (let i = 2; i < process.argv.length; i++) {
  const flag = process.argv[i];
  if (['--json', '--list-scenes', '--help'].includes(flag)) options[flag.slice(2)] = true;
  else if (['--scene', '--query', '--intent', '--id', '--limit', '--kind', '--state', '--motion'].includes(flag)) {
    const value = process.argv[++i];
    if (!value || value.startsWith('--')) fail('Missing value for ' + flag);
    options[flag.slice(2)] = value;
  } else fail('Unknown option: ' + flag);
}
if (options.help) { console.log(usage); process.exit(0); }
options.limit = Number(options.limit);
if (!Number.isInteger(options.limit) || options.limit < 1 || options.limit > 100) fail('--limit must be 1–100');
if (!['effect', 'guide', 'source'].includes(options.kind)) fail('Unknown kind: ' + options.kind);
if (options.kind === 'effect' && (options.state || options.motion)) fail('--state/--motion 用于 guide/source；既有 effect 按 scene/intent 检索');
if (options.kind !== 'effect' && (options.scene || options['list-scenes'])) fail('--scene/--list-scenes 用于 effect；来源和指南按 state/motion 筛选');
if (options.state && !businessStates.includes(options.state)) fail('未知业务状态：' + options.state + '；可选 ' + businessStates.join(', '));
if (options.motion && !motionTypes.includes(options.motion)) fail('未知运动方式：' + options.motion + '；可选 ' + motionTypes.join(', '));
const normalize = text => String(text ?? '').normalize('NFKC').toLowerCase();
if (options['list-scenes']) {
  console.log(options.json ? JSON.stringify(catalogue.scenes, null, 2) : catalogue.scenes.map(s => `${s.id}\t${s.title}\t${s.aliases.join(' / ')}`).join('\n'));
  process.exit(0);
}
if (options.scene) {
  const scene = catalogue.scenes.find(s => [s.id, s.title, ...s.aliases].some(a => normalize(a) === normalize(options.scene)));
  if (!scene) fail('Unknown scene: ' + options.scene);
  options.scene = scene.id;
}
if (options.intent && !guides.some(g => g.intent === options.intent)) fail('Unknown intent: ' + options.intent);
if (options.kind === 'effect' && options.id && !catalogue.effects.some(e => e.id === options.id)) fail('Unknown case: ' + options.id);
if (options.kind === 'effect' && !options.query && !options.id && !options.scene && !options.intent) fail('Provide a query, scene, intent or case ID');

function tokens(query) {
  const terms = normalize(query).match(/[\p{Script=Han}]+|[a-z0-9_-]+/gu) ?? [];
  const result = new Set(terms);
  for (const term of terms) if (/\p{Script=Han}/u.test(term) && term.length > 2) {
    for (let i = 0; i < term.length - 1; i++) result.add(term.slice(i, i + 2));
  }
  return [...result];
}
const queryTokens = tokens(options.query);
if (options.query && !queryTokens.length) fail('Query must contain searchable words');
if (options.kind !== 'effect') {
  const entries = await readReferences(root, options.kind);
  if (options.id && !entries.some(e => e.id === options.id)) fail('Unknown reference: ' + options.id);
  const matches = entries.filter(e => (!options.id || e.id === options.id)
    && (!options.intent || e.intent === options.intent)
    && (!options.state || e.business_states.includes(options.state))
    && (!options.motion || e.motions.includes(options.motion)))
    .map(entry => {
      const names = normalize([entry.id, entry.name, ...entry.aliases].join(' '));
      const tags = normalize([...entry.keywords, ...entry.business_states, ...entry.motions, ...entry.shapes, entry.topic].join(' '));
      const matchedTerms = queryTokens.filter(term => names.includes(term) || tags.includes(term));
      const exactName = options.query && [entry.id, entry.name, ...entry.aliases].some(name => normalize(name) === normalize(options.query));
      const rank = (exactName ? 20 : 0) + matchedTerms.reduce((n, term) => n + (names.includes(term) ? 5 : 2), 0);
      return {...entry, matchedTerms, rank};
    }).filter(entry => !queryTokens.length || entry.rank > 0)
    .sort((a, b) => b.rank - a.rank || a.id.localeCompare(b.id));
  const results = matches.slice(0, options.limit).map(({rank, ...entry}) => entry);
  const note = '按显式元数据召回；state 是业务语义，motion 是运动方式，status 是知识验证程度。标签只覆盖 metadata_scope，阅读选用/避用条件并按需查看官网后再采用。';
  if (options.json) console.log(JSON.stringify({note, totalMatches: matches.length, results}, null, 2));
  else {
    console.log(note);
    if (!results.length) console.log('无匹配的已标注参考；核对条件或按来源目录到官网补查，不放宽为语义冲突的候选。');
    for (const entry of results) console.log(`\n${entry.id} · ${entry.name}\n业务状态：${entry.business_states.join(', ') || '未标注'}\n运动：${entry.motions.join(', ') || '未标注'}\n元数据范围：${entry.metadata_scope}\n选用：${entry.useWhen}\n避用：${entry.avoidWhen}\n正文：${entry.path}`);
  }
  process.exit(0);
}
const candidates = catalogue.effects.filter(e => (!options.id || e.id === options.id)
  && (!options.scene || e.scenes.includes(options.scene))
  && (!options.intent || guideById.get(e.id)?.intent === options.intent));
const entries = await Promise.all(candidates.map(async e => {
  const text = await readFile(resolve(root, e.method), 'utf8');
  const applicable = text.match(/^适用[：:]\s*(.+)$/m)?.[1] ?? '';
  const avoidWhen = text.match(/^避用[：:][ \t]*(.+)$/m)?.[1].trim() ?? null;
  const core = text.match(/^核心不变量[：:]\s*(.+)$/m)?.[1] ?? '';
  const field = name => text.match(new RegExp('^' + name + ':\\s*(.+)$', 'm'))?.[1]?.trim() ?? null;
  const guide = guideById.get(e.id);
  const title = normalize(e.title), purpose = normalize(applicable), mechanism = normalize(core);
  const aliases = normalize(guide?.terms.join(' ') ?? '');
  let rank = 0;
  const matchedTerms = [];
  for (const term of queryTokens) {
    const score = (title.includes(term) ? 5 : 0) + (purpose.includes(term) ? 4 : 0)
      + (aliases.includes(term) ? 4 : 0) + (mechanism.includes(term) ? 1 : 0);
    if (score) { rank += score; matchedTerms.push(term); }
  }
  return {...e, applicable, avoidWhen, core, guide: guide?.guide ?? null, intent: guide?.intent ?? null,
    sourceEvidence: {status: field('status'), scope: field('verification_scope'), date: field('last_verified')},
    matchedTerms, rank};
}));
const matches = entries.filter(e => !queryTokens.length || e.rank > 0)
  .sort((a, b) => b.rank - a.rank || Number(Boolean(b.guide)) - Number(Boolean(a.guide)) || a.id.localeCompare(b.id));
const results = await Promise.all(matches.slice(0, options.limit).map(async ({rank, ...entry}) => {
  const [guide, localSourceAvailable] = await Promise.all([
    entry.guide ? readFile(resolve(root, entry.guide), 'utf8') : '',
    Promise.all([entry.code, entry.demo].map(path => {
      const pathname = decodeURIComponent(path.split(/[?#]/)[0]);
      return access(resolve(root, pathname));
    })).then(() => true, () => false),
  ]);
  const useWhen = guide.match(/^\*\*选用条件\*\*：(.+)$/m)?.[1].trim() ?? entry.applicable;
  const avoidWhen = guide.match(/^\*\*避用条件\*\*：(.+)$/m)?.[1].trim() ?? entry.avoidWhen;
  return {...entry, useWhen, avoidWhen, localSourceAvailable};
}));
const note = '词项召回；阅读适用条件和源码后再选型。sourceEvidence仅指原方法记录，不证明当前项目适用。独立指南用 --kind guide，外部来源用 --kind source；加载反馈可加 --state / --motion，字段见 references/reference-metadata.md。';
if (options.json) console.log(JSON.stringify({note, totalMatches: matches.length, results}, null, 2));
else {
  console.log(note);
  if (!results.length) console.log('未召回案例。换目的词/组件范围后仍无合适方案时，说明缺口。');
  for (const e of results) {
    console.log(`\n${e.id} · ${e.title}\n适用：${e.useWhen}\n核心：${e.core}\n方法：${e.method}`);
    if (e.avoidWhen) console.log('避用：' + e.avoidWhen);
    if (e.guide) console.log('适配说明：' + e.guide);
    console.log(`源码：${e.code}\n演示：${e.demo}\n来源范围：${e.sourceEvidence.scope} (${e.sourceEvidence.date})`);
    if (!e.localSourceAvailable) console.log('本包未带齐该案例的源码和演示入口。按案例 ID 在完整演示库定位后再复用代码。');
  }
}
