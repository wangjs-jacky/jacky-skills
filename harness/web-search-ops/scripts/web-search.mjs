#!/usr/bin/env node
// Documented HTTP services / official feeds. Browser work belongs to Ego.
import { execFile } from 'node:child_process';
import { constants, realpathSync } from 'node:fs';
import { access, readFile, stat } from 'node:fs/promises';
import { homedir } from 'node:os';
import * as http from 'node:http';
import { delimiter, dirname, isAbsolute, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const CONFIG_PATH = join(dirname(fileURLToPath(import.meta.url)), '..', 'config.local.json');
const MAX_OUTPUT = 2 * 1024 * 1024;
const ENDPOINTS = {
  tavily: 'https://api.tavily.com/search',
  exa: 'https://mcp.exa.ai/mcp',
  producthunt: 'https://www.producthunt.com/feed',
  modeldialOverview: 'https://modeldial.com/data/overview.json',
  modeldialSubscriptions: 'https://modeldial.com/subscriptions?period=month&view=insights&currency=USD&ranking=axis%3Doverall',
  modeldialProfiles: 'https://modeldial.com/api/v1/radar/agent-profile.json',
  modeldialChanges: 'https://modeldial.com/api/v1/radar/changes.json',
};
let environmentProxyEnabled = false;
// Python is only the existing account-pool Keychain backend; its stdout stays in process memory.
const POOL_BRIDGE = `import importlib.util, json, sys
try:
    spec = importlib.util.spec_from_file_location("account_pool", sys.argv[1])
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    pool = module.Pool()
    configured = any(row.get("enabled") for row in pool.list_entries("tavily"))
    out = {"configured": configured}
    if configured and sys.argv[2] == "secret":
        out["secret"] = pool.get_secret("tavily")
    print(json.dumps(out))
except Exception:
    print(json.dumps({"error": "ACCOUNT_POOL_UNAVAILABLE"}))
    sys.exit(1)
`;

class Failure extends Error {
  constructor(code, message) { super(message); this.code = code; }
}

export async function loadConfig(path = CONFIG_PATH) {
  let content;
  try { content = await readFile(path, 'utf8'); }
  catch (error) { if (error.code === 'ENOENT') return {}; throw new Failure('CONFIG_ERROR', 'Cannot read local configuration'); }
  let config;
  try { config = JSON.parse(content); } catch { throw new Failure('CONFIG_ERROR', 'Local configuration must be valid JSON'); }
  if (!config || typeof config !== 'object' || Array.isArray(config)) throw new Failure('CONFIG_ERROR', 'Invalid local configuration');
  for (const key of ['ghCommand', 'pythonCommand', 'accountPoolScript']) {
    if (config[key] !== undefined && (typeof config[key] !== 'string' || !config[key].trim())) throw new Failure('CONFIG_ERROR', `Invalid nonsecret field: ${key}`);
  }
  if (config.systemCaCommands !== undefined && (!Array.isArray(config.systemCaCommands) || config.systemCaCommands.some(name => name !== 'gh'))) {
    throw new Failure('CONFIG_ERROR', 'systemCaCommands accepts only gh');
  }
  if (config.useEnvironmentProxy !== undefined && typeof config.useEnvironmentProxy !== 'boolean') throw new Failure('CONFIG_ERROR', 'useEnvironmentProxy must be boolean');
  return config;
}

export function commandEnvironment(name, config = {}, env = process.env) {
  const out = { ...env };
  if (name === 'gh' && config.systemCaCommands?.includes('gh')) { delete out.SSL_CERT_FILE; delete out.SSL_CERT_DIR; }
  return out;
}

function safeMessage(value, secrets = []) {
  let out = String(value ?? '');
  for (const secret of secrets) if (secret) out = out.split(secret).join('[redacted]');
  return out.replace(/https?:\/\/[^\s/@]+:[^\s/@]+@/gi, 'https://[redacted]@')
    .replace(/([?&](?:api[_-]?key|access[_-]?token|token|password|secret|xsec_token|signature)=)[^&\s]+/gi, '$1[redacted]')
    .replace(/\b(?:tvly-[\w-]+|gh[pousr]_[\w]+)\b/g, '[redacted]')
    .replace(/\b(Bearer\s+)\S+/gi, '$1[redacted]').trim().slice(0, 500);
}

function options(input = {}) {
  const out = { config: {}, env: process.env, limit: 5, timeoutMs: 20000, transport: globalThis.fetch, ...input };
  if (!Number.isInteger(out.limit) || out.limit < 1 || out.limit > 20) throw new Failure('BAD_INPUT', 'limit must be an integer from 1 to 20');
  if (!Number.isFinite(out.timeoutMs) || out.timeoutMs <= 0 || out.timeoutMs > 60000) throw new Failure('BAD_INPUT', 'timeout must be positive and at most 60 seconds');
  if (out.maxOutput !== undefined && (!Number.isInteger(out.maxOutput) || out.maxOutput < 1 || out.maxOutput > 8 * 1024 * 1024)) throw new Failure('BAD_INPUT', 'maxOutput must be an integer from 1 byte to 8 MiB');
  return out;
}

function runCommand(name, args, opts) {
  const executable = opts.config[name === 'gh' ? 'ghCommand' : 'pythonCommand'] || name;
  return new Promise(resolveRun => execFile(executable, args, {
    env: commandEnvironment(name, opts.config, opts.env), shell: false, timeout: opts.timeoutMs,
    killSignal: 'SIGKILL', maxBuffer: MAX_OUTPUT, encoding: 'utf8',
  }, (error, stdout, stderr) => {
    const failure = !error ? null : error.code === 'ENOENT' ? new Failure('UNAVAILABLE', `${name} is not available`)
      : error.killed ? new Failure('TIMEOUT', 'Subprocess timed out')
      : new Failure('COMMAND_FAILED', name === 'gh' ? safeMessage(stderr) || 'gh failed' : 'Secure credential lookup failed');
    resolveRun({ stdout, error: failure });
  }));
}

async function executablePath(command, env) {
  const candidates = command.includes('/') ? [isAbsolute(command) ? command : resolve(command)]
    : (env.PATH || '').split(delimiter).filter(Boolean).map(dir => join(dir, command));
  for (const path of candidates) { try { await access(path, constants.X_OK); if ((await stat(path)).isFile()) return path; } catch {} }
  return null;
}

async function accountPoolPath(opts) {
  const candidates = opts.config.accountPoolScript ? [opts.config.accountPoolScript] : [
    join(opts.env.CODEX_HOME || join(homedir(), '.codex'), 'skills/account-pool-ops/scripts/account_pool.py'),
    join(homedir(), '.agents/skills/account-pool-ops/scripts/account_pool.py'),
    join(homedir(), '.claude/skills/account-pool-ops/scripts/account_pool.py'),
  ];
  for (const path of candidates) { try { if ((await stat(path)).isFile()) return path; } catch {} }
  return null;
}

async function lookupTavily(opts, mode = 'secret') {
  if (mode === 'secret' && opts.getCredential) return await opts.getCredential();
  const path = await accountPoolPath(opts);
  if (!path) return null;
  const run = await runCommand('python3', ['-c', POOL_BRIDGE, path, mode], opts);
  if (run.error) throw new Failure(run.error.code, 'Secure credential lookup unavailable');
  let value;
  try { value = JSON.parse(run.stdout); } catch { throw new Failure('ACCOUNT_POOL_UNAVAILABLE', 'Secure credential lookup returned invalid metadata'); }
  if (value.error) throw new Failure('ACCOUNT_POOL_UNAVAILABLE', 'Secure credential lookup unavailable');
  return mode === 'probe' ? value.configured === true : value.configured === true && typeof value.secret === 'string' ? value.secret : null;
}

export function normalizeSourceUrl(value) {
  if (typeof value !== 'string' || !value.trim()) return null;
  try {
    const url = new URL(value);
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) return null;
    const host = url.hostname.toLowerCase();
    if (/^(?:localhost|0\.0\.0\.0|127\.|10\.|192\.168\.|169\.254\.|172\.(?:1[6-9]|2\d|3[01])\.)/.test(host)
      || /(?:\.localhost|\.local|\.internal)$/.test(host) || host.startsWith('[')) return null;
    if ([...url.searchParams.keys()].some(key => /^(?:api[_-]?key|access[_-]?token|token|password|secret|xsec_token|signature)$/i.test(key))) return null;
    url.hash = '';
    return url.href;
  } catch { return null; }
}

async function request(url, init, opts) {
  if (opts.config.useEnvironmentProxy && opts.transport === globalThis.fetch && !environmentProxyEnabled) {
    if (typeof http.setGlobalProxyFromEnv !== 'function') throw new Failure('UNSUPPORTED_RUNTIME', 'This proxy opt-in requires a Node runtime with setGlobalProxyFromEnv');
    http.setGlobalProxyFromEnv();
    environmentProxyEnabled = true;
  }
  const controller = new AbortController();
  let timer;
  const operation = async () => {
    const response = await opts.transport(url, { ...init, signal: controller.signal, redirect: 'error' });
    if (!response.ok) throw new Failure(`HTTP_${response.status}`, `Service returned HTTP ${response.status}`);
    const outputLimit = Number.isFinite(opts.maxOutput) ? opts.maxOutput : MAX_OUTPUT;
    if (Number(response.headers?.get('content-length')) > outputLimit) throw new Failure('OUTPUT_LIMIT', 'Response is too large');
    const reader = response.body?.getReader();
    if (!reader) return '';
    const chunks = []; let length = 0;
    for (;;) {
      const part = await reader.read();
      if (part.done) break;
      length += part.value.length;
      if (length > outputLimit) { await reader.cancel(); throw new Failure('OUTPUT_LIMIT', 'Response is too large'); }
      chunks.push(Buffer.from(part.value));
    }
    return Buffer.concat(chunks).toString('utf8');
  };
  try {
    return await Promise.race([operation(), new Promise((_, reject) => {
      timer = setTimeout(() => { controller.abort(); reject(new Failure('TIMEOUT', 'HTTP request timed out')); }, opts.timeoutMs);
    })]);
  } finally { clearTimeout(timer); }
}

function normalizedItems(rows, source, limit) {
  if (!Array.isArray(rows)) throw new Failure('INVALID_PAYLOAD', 'Provider did not return a results array');
  const seen = new Set(); const items = [];
  for (const row of rows) {
    const url = normalizeSourceUrl(row?.url);
    const title = typeof row?.title === 'string' ? row.title.trim() : '';
    const text = typeof row?.text === 'string' ? row.text.trim() : '';
    if (!url || seen.has(url) || (!title && !text)) continue;
    seen.add(url); items.push({ title: title || null, url, text: text || null, source });
    if (items.length >= limit) break;
  }
  if (!items.length) throw new Failure('EMPTY_RESULTS', 'Provider returned no usable results with public source URLs');
  return items;
}

function exaText(body) {
  let payload;
  try {
    const messages = body.includes('\ndata:') || body.startsWith('data:')
      ? body.split(/\r?\n\r?\n/).map(event => event.split(/\r?\n/).filter(line => line.startsWith('data:')).map(line => line.slice(5).trim()).join('\n')).filter(Boolean).filter(text => text !== '[DONE]').map(text => JSON.parse(text))
      : [JSON.parse(body)];
    payload = messages.findLast(message => message?.result || message?.error);
  } catch { throw new Failure('MALFORMED_JSON', 'Exa returned malformed JSON/MCP events'); }
  if (!payload || payload.error || payload.result?.isError) throw new Failure('UPSTREAM_ERROR', 'Exa reported an MCP error');
  return (payload.result.content || []).filter(block => block.type === 'text').map(block => block.text || '').join('\n');
}

export function parseExaResponse(body, limit = 5) {
  const text = exaText(body);
  const rows = text.split(/\n(?=Title:)/).map(block => {
    const title = block.match(/^Title:\s*(.*)$/m)?.[1];
    const url = block.match(/^URL:\s*(.*)$/m)?.[1];
    const excerpt = block.replace(/^(?:Title|URL|Published|Author):.*$/gm, '').replace(/^(?:Text|Highlights):\s*$/gm, '').trim();
    return { title, url, text: excerpt };
  });
  return normalizedItems(rows, 'exa', limit);
}

const MODELDIAL_EXPLICIT_SITE = /\bmodeldial\b/i;
const MODELDIAL_NON_TARGET = /(?:^|\s)site:\S+|\bgithub\b|开源仓库|开源项目/i;
const MODELDIAL_ENTITY = /(?:modeldial|\b(?:openai|anthropic|claude(?:\s*code)?|codex|gpt(?:[-.\s]?\d[\w.-]*)?|chatgpt|kimi|moonshot|gemini|qwen|deepseek|glm(?:[-.\s]?\d[\w.-]*)?|grok|minimax|mimo|opus|sonnet|haiku|fable|astra|llm)\b|大模型|ai\s*模型|编程模型|代码模型|语言模型|ai\s*套餐|模型套餐|订阅套餐)/i;
const MODELDIAL_EVAL_TERMS = /(?:modeldial|榜单|排行|评测|实测|基准|\b(?:benchmark|leaderboard)\b|综合分|分项|评分|分数|表现|怎么样|对比|比较|哪个好|哪个强|强不强|reasoning[_\s-]?effort|思考档位)/i;
const MODELDIAL_SUBSCRIPTION_TERMS = /(?:套餐|月费|api\s*等值|token\s*额度|额度|费用|价格|多少钱|性价比|划算|值不值|\b(?:subscription|pricing|price|cost|quota|plans?)\b|(?<!rss\s*|邮件|日历|节点|机场|clash\s*|发布)订阅(?!博主|up主?|频道|主播|账号|号|动态|更新|推送|通知|消息|事件|列表|源|规则|链接))/i;
const MODELDIAL_STANDALONE_PLAN = /^(?:我?(?:应该|要|该|想)?买什么套餐|推荐(?:一个|一下)?(?:什么)?套餐|哪[个款]套餐(?:好|划算|性价比高)|(?:当前|现在)?有哪些套餐)[？?。!！\s]*$/;
const MODELDIAL_CHANGE_TERMS = /(?:掉分|退步|回退|降级|可比变化|分数变化|排名变化|模型变化|变化|\b(?:regression|degradation|changes?)\b)/i;
const MODELDIAL_PROFILE_TERMS = /(?:主代理|执行代理|工作代理|代理配置|agent\s*profile|main\s*agent|worker\s*agent|主从(?:模型|代理)|模型搭配)/i;

export function classifyModelDialQuery(query, { explicit = false } = {}) {
  const value = typeof query === 'string' ? query.trim() : '';
  if (!value) return null;
  const mentionsSite = MODELDIAL_EXPLICIT_SITE.test(value);
  if (!explicit && !mentionsSite && MODELDIAL_NON_TARGET.test(value)) return null;
  const hasEntity = MODELDIAL_ENTITY.test(value);
  const hasModelWord = hasEntity || /(?:模型|\bmodels?\b)/i.test(value);
  if (MODELDIAL_STANDALONE_PLAN.test(value)) return 'subscriptions';
  if ((explicit || hasEntity) && MODELDIAL_SUBSCRIPTION_TERMS.test(value)) return 'subscriptions';
  if ((explicit || hasEntity) && (MODELDIAL_CHANGE_TERMS.test(value) || (mentionsSite && /(?:趋势|历史|\b(?:trend|history)\b)/i.test(value)))) return 'changes';
  if (MODELDIAL_PROFILE_TERMS.test(value) && (explicit || hasModelWord || /(?:主代理|执行代理|工作代理|代理配置|agent\s*profile|主从(?:模型|代理)|模型搭配)/i.test(value))) return 'profiles';
  if (mentionsSite || (explicit && hasModelWord) || (hasEntity && MODELDIAL_EVAL_TERMS.test(value))) return 'models';
  return null;
}

function queryTerms(query) {
  const stop = new Set(['model', 'models', '模型', '比较', '一下', '怎么样', '如何', '现在', '当前', '哪个', '推荐', '有没有', 'please', 'show', 'the', 'and', 'with', 'for']);
  return [...new Set(String(query).toLowerCase().replace(/[^\p{L}\p{N}.+#-]+/gu, ' ').split(/\s+/).filter(term => term && term.length > 1 && !stop.has(term)))];
}

function htmlText(value = '') {
  return String(value).replace(/<!--[\s\S]*?-->/g, '').replace(/<[^>]*>/g, '').replace(/&(?:amp|lt|gt|quot|apos|#\d+|#x[\da-f]+);/gi, entity => {
    const named = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&apos;': "'" };
    if (named[entity]) return named[entity];
    const number = entity.toLowerCase().startsWith('&#x') ? parseInt(entity.slice(3, -1), 16) : Number(entity.slice(2, -1));
    return number > 0 && number <= 0x10ffff ? String.fromCodePoint(number) : '';
  }).replace(/\s+/g, ' ').trim();
}

function modeldialSourceText({ row, overview, extra = '' }) {
  const score = Number.isFinite(row.overall_score) ? `综合分 ${row.overall_score.toFixed(2)}` : '综合分未发布';
  const axes = [['backend_score', '后端'], ['frontend_score', '前端'], ['knowledge_score', '知识'], ['aesthetic_score', '审美'], ['maintainability_score', '可维护性']]
    .filter(([key]) => Number.isFinite(row[key])).map(([key, label]) => `${label} ${Number(row[key]).toFixed(2)}`).join('，');
  const policy = row.score_policy || overview.qualityScores?.policy_id || overview.qualityPolicy || '未标注';
  const published = overview.snapshot?.published_at || overview.qualityPublication?.published_at || '未标注';
  return `ModelDial 已发布实测证据：精确配置 model=${row.model_id || 'unknown'}，reasoning_effort=${row.reasoning_effort || 'unknown'}，candidate=${row.candidate_id || 'unknown'}；${score}${axes ? `（${axes}）` : ''}。评测发布于 ${published}，评分口径 ${policy}。overview.entries 未按发布排名排序，本条不能单独证明当前名次；候选 ID 也不能推导真实路由。${extra ? ` ${extra}` : ''} 来源：https://modeldial.com/leaderboard/coding 。数据按 CC BY 4.0 发布。`;
}

export function parseModelDialOverview(body, query, limit = 5) {
  let payload;
  try { payload = typeof body === 'string' ? JSON.parse(body) : body; } catch { throw new Failure('MALFORMED_JSON', 'ModelDial overview returned malformed JSON'); }
  if (!payload || !Array.isArray(payload.snapshot?.entries)) throw new Failure('INVALID_PAYLOAD', 'ModelDial overview is missing snapshot.entries');
  const terms = queryTerms(query);
  if (!terms.length) throw new Failure('NO_MODEL_MATCH', 'Query does not identify a ModelDial configuration');
  const hidden = new Set(Array.isArray(payload.hiddenModelIds) ? payload.hiddenModelIds.map(String) : []);
  const displayNames = payload.displayNames && typeof payload.displayNames === 'object' ? payload.displayNames : {};
  const scored = payload.snapshot.entries.map(row => {
    if (!row || hidden.has(String(row.model_id)) || hidden.has(String(row.candidate_id))) return false;
    const corpus = [row.model_id, row.candidate_id, row.reasoning_effort, displayNames[row.model_id]].filter(Boolean).join(' ').toLowerCase();
    const score = terms.reduce((total, term) => total + (corpus.includes(term) ? 1 : 0), 0);
    return score ? { row, score } : false;
  }).filter(Boolean);
  const maxScore = Math.max(...scored.map(item => item.score), 0);
  const rows = scored.filter(item => item.score === maxScore).map(item => item.row).slice(0, limit);
  if (!rows.length) throw new Failure('NO_MODEL_MATCH', 'ModelDial has no exact published configuration matching the query');
  return rows.map(row => ({
    title: `ModelDial：${displayNames[row.model_id] || row.model_id || '未知模型'}（${row.reasoning_effort || 'unknown'}）`,
    url: 'https://modeldial.com/leaderboard/coding',
    text: modeldialSourceText({ row, overview: payload }),
    source: 'modeldial-api',
  }));
}

export function parseModelDialSubscriptions(body, query, limit = 5) {
  const terms = queryTerms(query);
  const brandTerms = terms.filter(term => /^(?:claude|anthropic|kimi|moonshot|openai|codex|gpt|google|gemini|glm|grok|minimax|mimo|qwen|deepseek)$/.test(term));
  const rows = [];
  const articleRe = /<article\b([^>]*)>([\s\S]*?)<\/article>/gi;
  let match;
  while ((match = articleRe.exec(String(body)))) {
    const attrs = match[1]; const article = match[0];
    if (!/\bid=["']plan-[^"']+["']/i.test(attrs)) continue;
    const label = htmlText(attrs.match(/\baria-label=["']([^"']+)["']/i)?.[1] || '');
    if (!label || (brandTerms.length && !brandTerms.some(term => label.toLowerCase().includes(term)))) continue;
    const pick = className => htmlText(article.match(new RegExp(`<(?:span|div)[^>]*class=["'][^"']*${className}[^"']*["'][^>]*>([\\s\\S]*?)<\\/(?:span|div)>`, 'i'))?.[1] || '');
    const price = pick('price'); const amount = pick('amount'); const secondary = pick('secondary'); const meta = pick('meta');
    rows.push({ title: `ModelDial：${label}`, url: ENDPOINTS.modeldialSubscriptions, text: `ModelDial 订阅实测：${label}，公开月费 ${price || '未标注'}；月度 API 等值 ${amount || '未标注'}；${secondary || 'Token 额度未标注'}；${meta || '主力模型与综合分未标注'}。这是满额使用的参考等值，不是账单或官方承诺，数据来自 ModelDial 订阅页（页面发布口径可能变化）。来源：${ENDPOINTS.modeldialSubscriptions} 。数据按 CC BY 4.0 发布。`, source: 'modeldial-web' });
    if (rows.length >= limit) break;
  }
  if (!rows.length) throw new Failure('NO_SUBSCRIPTION_MATCH', 'ModelDial subscription page has no matching public plans');
  return rows;
}

function parseModelDialJsonRows(body, kind, query, limit = 5) {
  let payload;
  try { payload = typeof body === 'string' ? JSON.parse(body) : body; } catch { throw new Failure('MALFORMED_JSON', 'ModelDial endpoint returned malformed JSON'); }
  const terms = queryTerms(query);
  const matches = value => !terms.length || terms.some(term => String(value || '').toLowerCase().includes(term));
  if (kind === 'profiles') {
    const profileTerms = terms.filter(term => /^(?:balanced|quality|value)$/.test(term) || (/[a-z0-9]/i.test(term) && !/^(?:worker|agent|profile|main|role)$/.test(term)));
    const rows = (Array.isArray(payload.profiles) ? payload.profiles : []).filter(row => !profileTerms.length || profileTerms.some(term => `${row.id} ${row.mainAgent?.displayName} ${row.workerAgent?.displayName}`.toLowerCase().includes(term))).slice(0, limit);
    if (!rows.length) throw new Failure('NO_PROFILE_MATCH', 'ModelDial has no matching agent profile');
    return rows.map(row => ({ title: `ModelDial 代理配置：${row.id}`, url: ENDPOINTS.modeldialProfiles, text: `ModelDial ${row.id} 配置建议（旧三轴口径）：主代理 ${row.mainAgent?.displayName || 'unknown'}，worker ${row.workerAgent?.displayName || 'unknown'}；主代理得分 ${row.mainAgent?.overallScore ?? 'unknown'}，worker 得分 ${row.workerAgent?.overallScore ?? 'unknown'}。${row.selection?.workerAgent?.usedFallback ? 'worker 选择使用了 fallback。' : ''} 两个角色是独立评测，不代表成对实测；仅作参考，不自动修改本地配置。来源：${ENDPOINTS.modeldialProfiles} 。数据按 CC BY 4.0 发布。`, source: 'modeldial-api' }));
  }
  if (kind === 'changes') {
    const rows = (Array.isArray(payload.changes) ? payload.changes : []).filter(row => matches(`${row.id} ${row.model} ${row.displayName} ${row.reasoningEffort}`)).slice(0, limit);
    if (!rows.length) throw new Failure('NO_CHANGE_MATCH', 'ModelDial has no matching comparable change');
    const comparable = payload.comparison?.comparable === true;
    return rows.map(row => ({ title: `ModelDial 变化：${row.displayName || row.model || row.id}`, url: ENDPOINTS.modeldialChanges, text: `ModelDial 后端可比变化：${row.displayName || row.model || row.id}，状态 ${row.status || 'unknown'}；排名变化 ${row.delta?.rank ?? 'unknown'}，得分变化 ${row.delta?.score ?? 'unknown'}，耗时变化 ${row.delta?.elapsedMs ?? 'unknown'} ms，参考成本变化 ${row.delta?.estimatedReferenceCostUsd ?? 'unknown'}。comparison.comparable=${comparable}；${comparable ? '可按同协议解释这些变化。' : `不可把它称为模型回归或提升：${payload.comparison?.reason || '比较协议不完整'}。`} 当前接口仅表示后端变化，不是综合榜历史。来源：${ENDPOINTS.modeldialChanges} 。数据按 CC BY 4.0 发布。`, source: 'modeldial-api' }));
  }
  throw new Failure('INVALID_PAYLOAD', 'Unsupported ModelDial JSON operation');
}

export async function modeldial(query, input = {}) {
  if (typeof query !== 'string' || !query.trim()) throw new Failure('BAD_INPUT', 'A nonempty ModelDial query is required');
  const opts = options(input); const intent = input.intent ?? classifyModelDialQuery(query, { explicit: true }); const started = performance.now();
  if (!intent) return result('modeldial', started, [{ backend: 'modeldial', ok: false, elapsed_ms: 0, error: { code: 'NOT_APPLICABLE', message: 'Query is outside ModelDial intent' } }], null, { intent: null });
  const out = await attempt('modeldial', async () => {
    if (intent === 'subscriptions') return parseModelDialSubscriptions(await request(ENDPOINTS.modeldialSubscriptions, { headers: { Accept: 'text/html', 'User-Agent': 'web-search-ops/1.0 (+https://modeldial.com/agent)' } }, opts), query, opts.limit);
    if (intent === 'profiles') return parseModelDialJsonRows(await request(ENDPOINTS.modeldialProfiles, { headers: { Accept: 'application/json' } }, opts), intent, query, opts.limit);
    if (intent === 'changes') return parseModelDialJsonRows(await request(ENDPOINTS.modeldialChanges, { headers: { Accept: 'application/json' } }, opts), intent, query, opts.limit);
    return parseModelDialOverview(await request(ENDPOINTS.modeldialOverview, { headers: { Accept: 'application/json' } }, { ...opts, maxOutput: 4 * 1024 * 1024 }), query, opts.limit);
  });
  return result('modeldial', started, [out.attempt], out.attempt.ok ? out : null, { intent, source: intent === 'subscriptions' ? ENDPOINTS.modeldialSubscriptions : intent === 'profiles' ? ENDPOINTS.modeldialProfiles : intent === 'changes' ? ENDPOINTS.modeldialChanges : ENDPOINTS.modeldialOverview });
}

function result(action, started, attempts, success = null, extra = {}) {
  return { ok: Boolean(success), action, backend: success?.backend ?? null, items: success?.items ?? [],
    meta: { elapsed_ms: Math.round(performance.now() - started), attempts, ...extra },
    error: success ? null : { code: 'NO_USABLE_RESULT', message: 'No usable result; inspect meta.attempts' } };
}

async function attempt(backend, action, secrets = []) {
  const started = performance.now();
  try { return { backend, items: await action(), attempt: { backend, ok: true, elapsed_ms: Math.round(performance.now() - started) } }; }
  catch (error) { return { attempt: { backend, ok: false, elapsed_ms: Math.round(performance.now() - started), error: { code: safeMessage(error.code || error.cause?.code || 'REQUEST_FAILED'), message: safeMessage(error.message, secrets) } } }; }
}

export async function search(query, input = {}) {
  if (typeof query !== 'string' || !query.trim()) throw new Failure('BAD_INPUT', 'A nonempty search query is required');
  const opts = options(input); const started = performance.now(); const attempts = []; const secrets = [];
  const modeldialIntent = classifyModelDialQuery(query);
  if (modeldialIntent) {
    const modeldialOut = await modeldial(query, { ...opts, intent: modeldialIntent });
    attempts.push(...(modeldialOut.meta?.attempts || []));
    if (modeldialOut.ok) return result('search', started, attempts, { backend: 'modeldial', items: modeldialOut.items }, { modeldial_intent: modeldialIntent });
  }
  const tavily = await attempt('tavily', async () => {
    const secret = await lookupTavily(opts);
    if (!secret) throw new Failure('NOT_CONFIGURED', 'Tavily has no usable account-pool entry');
    secrets.push(secret);
    const body = await request(ENDPOINTS.tavily, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${secret}` },
      body: JSON.stringify({ query, max_results: opts.limit, search_depth: 'basic', include_answer: false }) }, opts);
    let payload;
    try { payload = JSON.parse(body); } catch { throw new Failure('MALFORMED_JSON', 'Tavily returned malformed JSON'); }
    if (payload.error || payload.ok === false) throw new Failure('UPSTREAM_ERROR', 'Tavily reported a search error');
    return normalizedItems(payload.results?.map(row => ({ title: row.title, url: row.url, text: row.content })), 'tavily', opts.limit);
  }, secrets);
  attempts.push(tavily.attempt);
  if (tavily.attempt.ok) return result('search', started, attempts, tavily);
  const exa = await attempt('exa', async () => parseExaResponse(await request(ENDPOINTS.exa, {
    method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'web_search_exa', arguments: { query, numResults: opts.limit } } }),
  }, opts), opts.limit), secrets);
  attempts.push(exa.attempt);
  return result('search', started, attempts, exa.attempt.ok ? exa : null);
}

export async function read(target, input = {}) {
  let host;
  try { host = new URL(target).hostname; } catch { throw new Failure('BAD_INPUT', 'A public HTTP(S) URL is required'); }
  if (['douyin.com', 'iesdouyin.com', 'xiaohongshu.com', 'xhslink.com', 'bilibili.com', 'b23.tv'].some(domain => host === domain || host.endsWith('.' + domain))) {
    throw new Failure('EGO_REQUIRED', 'This site must be read in the existing Ego Page');
  }
  if (host === 'linkedin.com' || host.endsWith('.linkedin.com')) throw new Failure('UNSUPPORTED_SITE', 'LinkedIn is outside the supported scope');
  const url = normalizeSourceUrl(target);
  if (!url) throw new Failure('BAD_INPUT', 'A public HTTP(S) URL without credentials is required');
  const opts = options(input); const started = performance.now(); const attempts = [];
  const readable = (title, text) => {
    if (!text || /^(?:just a moment|attention required|access denied|security verification|sign in|log in|登录|安全验证)[.!…\s|-]*(?:cloudflare)?$/i.test(title || '')
      || /requiring captcha|performing security verification|\/cdn-cgi\/challenge-platform\//i.test(text.slice(0, 3000))
      || /^(?:(?:please\s+)?(?:sign in|log in)(?: to continue)?[.!\s]*|请?登录后继续[。\s]*)+$/i.test(text)) {
      throw new Failure('CONTENT_BLOCKED', 'Reader returned empty content or a login/challenge page');
    }
    return [{ title, url, text, source: 'jina' }];
  };
  const out = await attempt('jina', async () => {
    const body = await request(`https://r.jina.ai/${url}`, { headers: { Accept: 'text/plain' } }, opts);
    const title = body.match(/^Title:\s*(.*)$/m)?.[1]?.trim() || null;
    const text = (body.includes('Markdown Content:') ? body.split('Markdown Content:').slice(1).join('Markdown Content:')
      : body.replace(/^(?:Title|URL Source|Published Time):.*$/gm, '')).trim();
    return readable(title, text);
  });
  attempts.push(out.attempt);
  if (out.attempt.ok) return result('read', started, attempts, out);
  const exa = await attempt('exa', async () => {
    const body = await request(ENDPOINTS.exa, {
      method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'web_fetch_exa', arguments: { urls: [url], maxCharacters: 20000 } } }),
    }, opts);
    const text = exaText(body).trim();
    let item;
    try { item = parseExaResponse(body, 1)[0]; }
    catch (error) { if (error.code !== 'EMPTY_RESULTS') throw error; }
    const content = item?.text || text.replace(/^#{1,2}\s+.*$/m, '').replace(/^URL:.*$/gm, '').trim();
    const rows = readable(item?.title || text.match(/^#{1,2}\s+(.*)$/m)?.[1]?.trim() || null, content);
    return rows.map(row => ({ ...row, source: 'exa' }));
  });
  attempts.push(exa.attempt);
  return result('read', started, attempts, exa.attempt.ok ? exa : null);
}

function xmlText(value = '') {
  return value.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/&(?:amp|lt|gt|quot|apos|#\d+|#x[\da-f]+);/gi, entity => {
    const named = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&apos;': "'" };
    if (named[entity]) return named[entity];
    const number = entity.startsWith('&#x') ? parseInt(entity.slice(3, -1), 16) : Number(entity.slice(2, -1));
    return number > 0 && number <= 0x10ffff ? String.fromCodePoint(number) : '';
  }).replace(/<[^>]*>/g, '').trim();
}

export function parseProductHuntFeed(body, limit = 5) {
  if (!/<feed\b/i.test(body) || /<!DOCTYPE|<!ENTITY/i.test(body)) throw new Failure('INVALID_FEED', 'Product Hunt did not return an Atom feed');
  const entries = [...body.matchAll(/<entry\b[^>]*>([\s\S]*?)<\/entry>/gi)];
  const items = [];
  for (let index = 0; index < entries.length; index++) {
    const entry = entries[index][1];
    const field = name => entry.match(new RegExp(`<${name}\\b[^>]*>([\\s\\S]*?)<\\/${name}>`, 'i'))?.[1] || '';
    const links = [...entry.matchAll(/<link\b([^>]+)\/?\s*>/gi)].map(match => match[1]);
    const link = links.find(value => /\brel=["']alternate["']/i.test(value)) || links[0] || '';
    const url = normalizeSourceUrl(xmlText(link.match(/\bhref=["']([^"']+)["']/i)?.[1] || field('id')));
    const title = xmlText(field('title'));
    if (!url || !title || !/(^|\.)producthunt\.com$/.test(new URL(url).hostname)) continue;
    items.push({ title, url, text: xmlText(field('content') || field('summary')) || null,
      author: xmlText(field('author').match(/<name\b[^>]*>([\s\S]*?)<\/name>/i)?.[1]) || null,
      published_at: xmlText(field('published')) || null, updated_at: xmlText(field('updated')) || null,
      rank: index + 1, source: 'producthunt-feed' });
    if (items.length >= limit) break;
  }
  if (!items.length) throw new Failure('EMPTY_RESULTS', 'Official feed returned no usable entries');
  return items;
}

export async function feed(provider, input = {}) {
  if (provider !== 'producthunt') throw new Failure('BAD_INPUT', 'Supported official feed: producthunt');
  const opts = options(input); const started = performance.now();
  const out = await attempt('producthunt-feed', async () => parseProductHuntFeed(await request(ENDPOINTS.producthunt, { headers: { Accept: 'application/atom+xml, application/xml' } }, opts), opts.limit));
  return result('feed', started, [out.attempt], out.attempt.ok ? out : null, { feed_url: ENDPOINTS.producthunt, ranking: 'feed_order' });
}

export async function gh(args, input = {}) {
  if (!Array.isArray(args) || !args.length || args.some(arg => typeof arg !== 'string')) throw new Failure('BAD_INPUT', 'Native gh arguments are required after --');
  const opts = options(input); const started = performance.now();
  const run = await runCommand('gh', args, opts);
  const row = { backend: 'gh', ok: !run.error, elapsed_ms: Math.round(performance.now() - started), ...(run.error ? { error: { code: run.error.code, message: safeMessage(run.error.message) } } : {}) };
  const out = result('gh', started, [row], !run.error ? { backend: 'gh', items: [] } : null);
  if (!run.error) { try { out.data = JSON.parse(run.stdout); } catch { out.data = run.stdout.trim(); } }
  return out;
}

export async function doctor(input = {}) {
  const opts = options(input); const started = performance.now();
  const ghPath = await executablePath(opts.config.ghCommand || 'gh', opts.env);
  const poolPath = await accountPoolPath(opts); let configured = false; let warning;
  try { configured = await lookupTavily(opts, 'probe') === true; } catch (error) { warning = { code: error.code, message: 'Secure credential metadata lookup unavailable' }; }
  return { ok: true, action: 'doctor', items: [{ capability: 'gh', available: Boolean(ghPath), path: ghPath },
    { capability: 'account-pool', available: Boolean(poolPath) }, { capability: 'tavily', configured },
    { capability: 'exa/jina/producthunt-feed', available: typeof opts.transport === 'function', network_verified: false },
    { capability: 'modeldial', available: typeof opts.transport === 'function', endpoints: Object.values(ENDPOINTS).filter(url => url.includes('modeldial.com')).length, network_verified: false }],
    meta: { elapsed_ms: Math.round(performance.now() - started), network_checked: false }, ...(warning ? { warnings: [warning] } : {}) };
}

function parseOptions(args) {
  const out = { positional: [], limit: 5, timeoutMs: 20000 };
  for (let index = 0; index < args.length; index++) {
    const arg = args[index];
    if (arg === '--') { out.positional.push(...args.slice(index + 1)); break; }
    if (arg === '--limit' || arg === '--timeout') { const value = Number(args[++index]); out[arg === '--limit' ? 'limit' : 'timeoutMs'] = arg === '--limit' ? value : value * 1000; }
    else if (arg.startsWith('--')) throw new Failure('BAD_INPUT', 'Unknown helper option');
    else out.positional.push(arg);
  }
  return out;
}

async function main(args) {
  const [action, ...rest] = args; const config = await loadConfig();
  if (action === 'gh') {
    const index = rest.indexOf('--');
    if (index < 0) throw new Failure('BAD_INPUT', 'Usage: web-search.mjs gh [--timeout 20] -- native arguments');
    const parsed = parseOptions(rest.slice(0, index));
    if (parsed.positional.length) throw new Failure('BAD_INPUT', 'Unexpected helper argument');
    return gh(rest.slice(index + 1), { config, ...parsed });
  }
  const parsed = parseOptions(rest); const opts = { config, ...parsed };
  if (action === 'doctor' && !parsed.positional.length) return doctor(opts);
  if (action === 'modeldial') return modeldial(parsed.positional.join(' '), opts);
  if (action === 'search') return search(parsed.positional.join(' '), opts);
  if (action === 'read' && parsed.positional.length === 1) return read(parsed.positional[0], opts);
  if (action === 'feed' && parsed.positional.length === 1) return feed(parsed.positional[0], opts);
  throw new Failure('BAD_INPUT', 'Usage: search QUERY | modeldial QUERY | read URL | feed producthunt | gh -- ARGS | doctor');
}

if (process.argv[1] && fileURLToPath(import.meta.url) === realpathSync(process.argv[1])) {
  try { const out = await main(process.argv.slice(2)); process.stdout.write(JSON.stringify(out, null, 2) + '\n'); process.exitCode = out.ok ? 0 : 1; }
  catch (error) { process.stdout.write(JSON.stringify({ ok: false, error: { code: error.code || 'BAD_INPUT', message: safeMessage(error.message) } }, null, 2) + '\n'); process.exitCode = 2; }
}
