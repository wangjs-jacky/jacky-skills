import {readFile, readdir} from 'node:fs/promises';
import {basename, resolve} from 'node:path';

export const businessStates = ['network-loading', 'ai-working', 'determinate-progress', 'content-loading', 'success', 'error', 'cancelled', 'empty'];
export const motionTypes = ['spinning', 'pulsing', 'bouncing', 'orbit', 'ripple', 'sweep', 'wave', 'static'];
const shapeTypes = ['ring', 'dots', 'bars', 'grid', 'skeleton', 'progress-bar', 'text'];
const arrayFields = ['business_states', 'motions', 'shapes', 'sources', 'aliases', 'keywords', 'component_states', 'reviewed_components'];

// Maintained reference headers use flat scalars and JSON-style inline arrays.
// This deliberately does not interpret arbitrary YAML or execute metadata.
function parseHeader(content, path) {
  if (!content.startsWith('---\n')) return {};
  const header = content.match(/^---\n([\s\S]*?)\n---(?:\n|$)/)?.[1];
  if (header === undefined) throw new Error(`${path}: 元数据没有闭合`);
  const fields = {};
  for (const line of header.split('\n')) {
    if (!line.trim() || line.trimStart().startsWith('#')) continue;
    const field = line.match(/^([a-z_]+):\s*(.*)$/);
    if (!field || Object.hasOwn(fields, field[1])) throw new Error(`${path}: 元数据字段无效或重复：${line}`);
    const [, key, raw] = field;
    try {
      fields[key] = /^(?:\[|"|null$|true$|false$)/.test(raw) ? JSON.parse(raw) : raw;
    } catch {
      throw new Error(`${path}: ${key} 须使用合法 JSON 值或纯文本标量`);
    }
  }
  return fields;
}

function validateMetadata(meta, kind, id, path) {
  if (meta.kind !== kind || meta[kind] !== id) throw new Error(`${path}: kind 或 ${kind} 与文件身份不一致`);
  for (const field of ['name', 'intent', 'metadata_scope', 'status']) {
    if (typeof meta[field] !== 'string' || !meta[field].trim()) throw new Error(`${path}: 缺少 ${field}`);
  }
  for (const field of ['business_states', 'motions', 'shapes', 'keywords']) {
    if (!Array.isArray(meta[field]) || !meta[field].length) throw new Error(`${path}: 缺少非空数组 ${field}`);
  }
  for (const field of arrayFields) {
    const values = meta[field] ?? [];
    if (!Array.isArray(values) || values.some(v => typeof v !== 'string' || !v.trim()) || new Set(values).size !== values.length) {
      throw new Error(`${path}: ${field} 须为无重复的字符串数组`);
    }
  }
  for (const [field, allowed] of [['business_states', businessStates], ['motions', motionTypes], ['shapes', shapeTypes]]) {
    if (meta[field].some(value => !allowed.includes(value))) throw new Error(`${path}: ${field} 含未定义的标签`);
  }
  if (!['documented', 'partial', 'verified'].includes(meta.status)) throw new Error(`${path}: 知识 status 无效`);
  if (meta.status !== 'verified' && meta.last_verified !== null) throw new Error(`${path}: 未完整验证时 last_verified 须为 null`);
  if (meta.status === 'verified' && !/^\d{4}-\d{2}-\d{2}$/.test(meta.last_verified ?? '')) throw new Error(`${path}: verified 须填写真实验证日期`);
  const scopes = kind === 'source' ? ['source-overview', 'reviewed-components'] : ['general-guidance'];
  if (!scopes.includes(meta.metadata_scope)) throw new Error(`${path}: metadata_scope 无效`);
  if (meta.metadata_scope === 'reviewed-components' && !meta.reviewed_components?.length) throw new Error(`${path}: 组件范围须注明 reviewed_components`);
}

export async function readReferences(root, kind) {
  const directory = kind === 'source' ? 'references/sources' : 'references/adaptations';
  const legacy = kind === 'guide'
    ? JSON.parse(await readFile(resolve(root, 'references/adaptations/index.json'), 'utf8')) : [];
  const files = (await readdir(resolve(root, directory), {withFileTypes: true}))
    .filter(e => e.isFile() && e.name.endsWith('.md') && e.name !== 'index.md').sort((a, b) => a.name.localeCompare(b.name));
  const references = [];
  for (const file of files) {
    const path = `${directory}/${file.name}`, id = basename(file.name, '.md');
    const text = await readFile(resolve(root, path), 'utf8');
    const meta = parseHeader(text, path), bound = legacy.filter(entry => entry.guide === path);
    if (!meta.kind && kind === 'guide') {
      if (!bound.length) continue;
      // Existing case-bound guides retain their original effect references.
      Object.assign(meta, {kind, guide: id, name: text.match(/^# (.+)$/m)?.[1] ?? id,
        intent: bound[0].intent, keywords: [...new Set(bound.flatMap(e => e.terms))], metadata_scope: 'legacy-case-guide',
        business_states: [], motions: [], shapes: [], status: null, last_verified: null});
    } else validateMetadata(meta, kind, id, path);
    references.push({...meta, id, path,
      ...Object.fromEntries(arrayFields.map(field => [field, meta[field] ?? []])),
      related_effects: bound.map(entry => entry.id),
      useWhen: text.match(/^\*\*选用条件\*\*：(.+)$/m)?.[1]?.trim() ?? '',
      avoidWhen: text.match(/^\*\*避用条件\*\*：(.+)$/m)?.[1]?.trim() ?? ''});
  }
  return references;
}

export async function validateReferences(root) {
  const [sources, guides] = await Promise.all([readReferences(root, 'source'), readReferences(root, 'guide')]);
  const sourceIds = new Set(sources.map(entry => entry.source));
  for (const entry of [...sources, ...guides]) {
    for (const source of entry.sources) if (!sourceIds.has(source)) throw new Error(`${entry.path}: 未登记的来源 ${source}`);
  }
  return {sources: sources.length, referenceGuides: guides.length};
}
