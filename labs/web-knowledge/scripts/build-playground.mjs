#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { discoverOpsRoot } from './styles.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SKILL_ROOT = path.resolve(__dirname, '..');

function parseArgs(argv) {
  const opts = { theme: 'jacky-blog-book', output: null, json: false, help: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--help' || a === '-h') opts.help = true;
    else if (a === '--json') opts.json = true;
    else if (a === '--theme' && argv[i + 1]) opts.theme = argv[++i];
    else if ((a === '--output' || a === '-o') && argv[i + 1]) opts.output = argv[++i];
    else throw new Error(`Unknown option: ${a}`);
  }
  return opts;
}

function buildPlaygroundContentJs() {
  return `(function () {
  'use strict';

  function term(key, label) {
    return '<span class="bk-term" data-term="' + key + '">' + (label || key) + '</span>';
  }

  window.BK_BOOK_DATA = {
    glossary: {
      'WKP 风格码': 'Web Knowledge Profile ID（格式 WKP-xxxxxxxx），类似 Midjourney --p 参数，经 draft → seal 冻结签发，唯一指向一份带 contentHash 的不可变写作/作图/交互风格配方。',
      'styleScope': '书内规则的作用域标记：portable 表示可跨书继承的通用风格偏好，book-only 表示仅本书适用的主题或章节要求，跨书继承时自动隔离。',
      '同视口即时反馈': '点击交互控件后，变化必须发生在按钮紧邻区域或同一视口内，严禁藏在屏幕外底部导致“点了像没反应”。',
      '触感微交互': '零外部依赖、借鉴 React Bits 交互机制的原生 CSS/JS 微反馈：光标聚光灯卡片、流体滑动胶囊 Tab、弹性手风琴、3x3 微点阵工作态与 3D 翻面卡。'
    },
    glossaryCategories: {
      'WKP 风格码': '风格沉淀',
      'styleScope': '风格沉淀',
      '同视口即时反馈': '交互规范',
      '触感微交互': '交互规范'
    },
    faq: {
      categories: ['风格沉淀', '交互组件', '构建与隐私'],
      items: [
        {
          id: 'faq-p-code',
          category: '风格沉淀',
          q: 'WKP 风格码和普通主题模板（--theme）有什么区别？',
          a: '--theme 只决定阅读壳的版式、字体和快捷键；--p / --style 绑定的 WKP 风格码沉淀的是写作口吻、叙事推进逻辑、配图密度与工具链绑定（如小黑手绘 Skill）以及推荐交互组件。',
          sourceRef: { pageId: 'page.overview', contentId: 'sec.overview', label: '回看组件展台总览' }
        },
        {
          id: 'faq-demo-shell',
          category: '交互组件',
          q: '迷你产品演示台（interactive-demo-stage）需要每本书重写 JS 吗？',
          a: '不需要。窗口外壳、触发按钮、3x3 微点阵加载态、分隔条与底层 Prompt 对比折叠都已固化在公共组件里，写新书只需填一份剧本 JSON。',
          sourceRef: { pageId: 'page.labs', contentId: 'sec.demo-stage', label: '跳去试玩产品演示台' }
        },
        {
          id: 'faq-react-bits',
          category: '交互组件',
          q: '为什么微交互不直接引入 React Bits 源码包？',
          a: '一是离线单文件知识书坚持零 React、零 CDN 外链；二是 React Bits 许可含 Commons Clause 限制。本组件库用纯原生 CSS/JS 独立实现相近的触感体验，并附带 prefers-reduced-motion 无障碍兜底。'
        },
        {
          id: 'faq-privacy',
          category: '构建与隐私',
          q: '个人沉淀的风格档案会随共享 Skill 泄露吗？',
          a: '不会。web-knowledge/assets/styles/ 只放脱敏示范架构；个人持续进化的风格档案存于 web-knowledge-ops/styles/（由 .gitignore 物理忽略），分享 Skill 时互不污染。'
        }
      ]
    },
    quiz: {
      mentorRole: '一位擅长交互式知识书与 Agent Skill 设计的导师',
      mc: [
        {
          id: 'q1',
          q: '你想按历史书 coding-agent-handoff 的写作与作图风格开一本新书，哪种做法最规范？',
          opts: [
            'A. 手动把旧书的整个 references/ 文件夹原封不动拷过来（包含私有消费回执与本书专属规则）',
            'B. 先用 styles.mjs draft 去题材化并 seal 成不可变 WKP 风格码后传 --p，或用 --from-book [--rev] 继承 portable 规则与完整配方',
            'C. 在新书里硬编码绝对路径引用旧书文件'
          ],
          ans: 1,
          exp: 'WKP 风格码是唯一不可变快照；通过 --p 或 --from-book [--rev] 继承会自动隔离 book-only 规则与私有回执，并把完整 styleRecipe 持久化进新书的 book.build.json。',
          sourceRef: { pageId: 'page.overview', contentId: 'sec.overview', label: '回看总览说明' }
        },
        {
          id: 'q2',
          q: '在知识书里展示某个软件产品的切换/接力交互体验时，下面哪种呈现更符合风格红线？',
          opts: [
            'A. 贴 5 张静态截图，再写 800 字逐步文字说明',
            'B. 硬造 4 个复杂滑块让读者自己调底层参数',
            'C. 直接使用 interactive-demo-stage 轻量产品演示台，填好触发剧本让读者原地亲手点一遍'
          ],
          ans: 2,
          exp: '核心产品交互直接做成原地可动手体验台，并可展开对比底层真实 Prompt/载荷，比死截图和难懂滑块直观得多。',
          sourceRef: { pageId: 'page.labs', contentId: 'sec.demo-stage', label: '去试玩产品演示台' }
        }
      ],
      open: [
        {
          id: 'oq1',
          title: '实操思考 · 为你的下一本知识书挑 2 个最合适的交互组件',
          prompt: '假设你要写一本拆解某个复杂 AI 工作流的知识书，你会把哪 2 个积木组件放在哪一章？为什么不用纯文字？',
          rubric: '紧扣读者的具体理解卡点选组件（例如用分层渐进浏览器讲目录读取、用产品演示台讲交互流、用决策树讲架构选型），做到克制有效、同视口即时反馈。'
        }
      ]
    },
    demos: {
      relay: {
        appTitle: '迷你产品演示台 · 跨引擎接力剧本',
        idleStatus: '当前：Engine A',
        initialMeta: 'Engine A · 上一轮回复',
        initialMessage: '我建议将单次上下文交接预算控制在 64 KB，保住最早需求与最近两轮原文，超预算条目通过 MCP 工具按需翻查。',
        draftText: '下一步帮我把并发队列的单测补全…',
        draftPreservedLabel: '接力未清空底部草稿',
        actions: [
          {
            id: 'codex',
            label: '请 Engine B 接着挑刺',
            icon: 'sparkles',
            userBubble: '接着上面的回复，你怎么看？',
            loadingStatus: '正在启动 Engine B…',
            loadingText: '正在启动 Engine B · 解密 64 KB 上下文快照并挂载按需回查工具…',
            doneStatus: '当前：Engine B',
            dividerText: '上下文交接 · Engine A -> Engine B',
            resultMeta: 'Engine B · 已携带 64 KB 上下文与回查工具',
            resultBody: '方向成立，但补两个容易忽略的盲点：1）历史图片若走纯文本通道会丢失细节，需要挂附件按需解密工具；2）被省略条目建议带前 160 字预览，避免新引擎盲猜 ID。',
            rawLabel: '展开对比底层真实载荷（replyRelayInstruction）',
            rawPayload: 'Continue the conversation by responding to the preceding answer.\\nIdentify blind spots or develop ideas further without repeating generic agreement.\\n<preceding-answer>\\n我建议将单次上下文交接预算控制在 64 KB...\\n</preceding-answer>',
            delayMs: 650
          },
          {
            id: 'fresh',
            label: '另起干净空白会话',
            icon: 'rotate-ccw',
            userBubble: '我想从零开一个新任务，不带历史包袱。',
            loadingStatus: '创建空白会话…',
            loadingText: '正在初始化独立空白会话并保持原会话历史完整…',
            doneStatus: '新会话：sess_fresh_02',
            dividerText: '路径 A · 独立空白会话（0 历史包袱）',
            resultMeta: 'Engine B · 全新空白上下文',
            resultBody: '已另起干净会话 sess_fresh_02，不携带任何旧上下文噪音；原会话历史仍在侧栏完整保留，随时可切回。',
            delayMs: 420
          }
        ]
      }
    },
    scenarios: {
      budget: {
        defaultId: 'long',
        items: [
          {
            id: 'short',
            label: '场景 1 · 短对话全搬',
            meterLabel: '本轮总历史 28.4 KB / 64 KB 上限',
            meterPct: 44,
            tone: 'ok',
            verdict: '历史总量远低于 64 KB：全部对话原文按时间顺序一字不差直传，0 条省略。',
            rows: [
              { id: 'it_01', tone: 'ok', text: '第 1 轮 · 初始约束：不动表结构，只做兼容层 (4.2 KB)', tag: '完整直传' },
              { id: 'it_02', tone: 'ok', text: '第 2 轮 · 文件变更：src/auth.ts, src/store.ts (1.1 KB)', tag: '只传路径' },
              { id: 'it_03', tone: 'ok', text: '第 3 轮 · 最新问答与边界确认 (23.1 KB)', tag: '最新问答必保' }
            ],
            preview: 'Selected 3 intact items; omitted 0 items.\\n[Historical user; run=1; item=it_01] 不动表结构，只做兼容层'
          },
          {
            id: 'long',
            label: '场景 2 · 超 64 KB 裁剪',
            meterLabel: '原始 105.8 KB -> 精选 60.8 KB / 64 KB 硬顶',
            meterPct: 95,
            tone: 'warn',
            verdict: '绝不把单条消息拦腰截成半句话：按「最新问答 -> 最早初始需求 -> 从新往旧补齐」挑满 64 KB，中间超长日志整条省略并留回查编号。',
            rows: [
              { id: 'it_01', tone: 'ok', text: '第 1 轮 · 初始约束与目标定义 (6.4 KB)', tag: '最早需求必保' },
              { id: 'it_02', tone: 'bad', text: '第 2 轮 · 测试报错完整堆栈输出 (24.8 KB)', tag: '整条省略 -> 留 ID' },
              { id: 'it_03', tone: 'ok', text: '第 5-6 轮 · 近期方案决策与最新问答 (54.4 KB)', tag: '最新问答必保' }
            ],
            preview: 'Selected 2 intact items; omitted 1 long log item.\\nOmitted IDs: it_02 (recover via thread_read when needed)'
          },
          {
            id: 'overflow',
            label: '场景 3 · 旧窗口已满',
            meterLabel: '旧会话已占 88% + 本轮新贴图 -> 触发自动开新',
            meterPct: 100,
            tone: 'bad',
            verdict: '切回旧引擎发现窗口装不下本轮新消息时，永不截短用户本轮新提问，自动新开空白会话重做预算交接。',
            rows: [
              { id: 'old', tone: 'bad', text: '原旧本地会话（剩余空间不足）', tag: '自动放弃续用' },
              { id: 'new', tone: 'info', text: '自动新开干净原生会话并按 64 KB 重新精选前情', tag: '自动恢复' },
              { id: 'cur', tone: 'ok', text: '用户本轮新消息与新贴图', tag: '永不截短' }
            ],
            preview: 'Fallback -> fresh_provider_session\\nKeep current turn + new attachments intact.'
          }
        ]
      }
    },
    xrays: {
      handoff: {
        columns: ['1. 原会话里长什么样', '2. 交接包里怎么处理', '3. 新引擎如何补齐边界'],
        items: [
          {
            id: 'file',
            label: '文件改动',
            sourceDesc: '旧引擎调用 Edit 修改了样式和组件代码，底层留有完整 diff。',
            sourceCode: 'Edit(components.css)\\n+ .wk-spotlight:hover::before { opacity: 1; }',
            transformedDesc: '绝不塞整份文件源码，只压成一行文件路径提示，省下宝贵预算。',
            transformedCode: '[Historical assistant; file_change]\\nFile change: components.css',
            recoveryDesc: '新旧引擎共享同一磁盘工作目录，新引擎直接读最新文件或跑 git diff 即可。'
          },
          {
            id: 'image',
            label: '历史截图',
            sourceDesc: '前几轮贴过一张 1.4 MB 的页面报错设计图。',
            sourceCode: 'attachment: bug-screenshot.png (1.4 MB)',
            transformedDesc: '纯文本交接通道默认不复制历史图片，只保留文字描述。',
            transformedCode: '(Not inlined in plain-text handoff)',
            recoveryDesc: '带附件回查工具的平台按需拉回本地临时解密；<= 2 MB 直接视觉回传，大图仅返路径。'
          },
          {
            id: 'thinking',
            label: '思考链状态',
            sourceDesc: '闭源推理模型带防篡改 signature 或加密密文。',
            sourceCode: 'encrypted_content: "eyJhbGci..."',
            transformedDesc: '跨厂商不可重放，交接时直接跳过，避免触发接口协议报错。',
            transformedCode: '(Skipped — vendor-locked reasoning state)',
            recoveryDesc: '关键判断已体现在最终回复与代码变更里，必要时可查文本摘要记录。'
          }
        ]
      }
    },
    progressiveDocs: {
      ops: {
        totalKb: 1820,
        defaultIndex: 3,
        layers: [
          {
            tab: '1. SKILL.md',
            file: 'ego-ops / SKILL.md',
            kb: 4.2,
            yaml: '---\\nname: ego-ops\\nrule: progressive-disclosure\\n---',
            lines: [
              { text: '先读总表 references/sites/index.md，仅按域名命中 1 个站点。', cls: 'focus' },
              { text: '只读该站点 index.md 与目标 operation，禁止全库扫描。', cls: '' }
            ],
            note: '入口文件只定规矩和路由，不塞具体站点细节。'
          },
          {
            tab: '2. sites/index.md',
            file: 'references/sites/index.md',
            kb: 12.9,
            yaml: '---\\nformat: site-index\\nsites: 95\\n---',
            lines: [
              { text: '| hotrepo | hotrepo.ai | 开源项目发现与对比 | 2026-12-08 |', cls: 'focus' },
              { text: '其余 94 个无关站点全部跳过不读。', cls: '' }
            ],
            note: '第一层路由按域名确定性命中唯一主键，无需模糊检索。'
          },
          {
            tab: '3. hotrepo/index.md',
            file: 'references/sites/hotrepo/index.md',
            kb: 16.4,
            yaml: '---\\nsite: hotrepo\\ndomains: [hotrepo.ai]\\n---',
            lines: [
              { text: '平台陷阱：Vue SSR 首次水合有短暂延迟，需确认按钮事件就绪。', cls: 'focus' },
              { text: '命中动作：operations/search-and-read-repo.md', cls: 'focus-ok' }
            ],
            note: '复用跨操作共享的站点陷阱，再精准点进唯一原子文档。'
          },
          {
            tab: '4. operation.md',
            file: 'hotrepo/operations/search-and-read-repo.md',
            kb: 19.7,
            yaml: '---\\nsite: hotrepo\\noperation: search-and-read-repo\\nrisk: low\\nlast_verified: 2026-12-08\\n---',
            lines: [
              { text: '1. 等待搜索弹窗 dialog.open === true 后再读取结果列表。', cls: 'focus-ok' },
              { text: '2. 仅读 section.similar-wide 去重提取同类竞品（实测 10 -> 5）。', cls: 'focus-ok' }
            ],
            note: '浓缩 4 次实战踩坑进化，全程仅占用全库 1.08% 上下文。'
          }
        ]
      }
    },
    traceLists: {
      retrieval: {
        defaultQuery: '按钮',
        defaultExpandedId: 'rec-1',
        placeholder: '输入关键词实时过滤并高亮…',
        chips: [
          { label: '搜「按钮」', query: '按钮' },
          { label: '搜「超时」', query: '超时' },
          { label: '全部目录', query: '' }
        ],
        records: [
          {
            id: 'rec-1',
            meta: 'user · sess_a/12/0',
            badge: '附件 1 · <= 2 MB',
            text: '帮我把登录页的主按钮改成深蓝色 #1D4ED8，圆角 10px，参考我贴的设计稿截图。',
            actionLabel: '原地展开 thread_attachment 返回轨迹',
            trace: '1. 调用 thread_attachment({ attachmentId: "sess_a/12/0/att" })\\n2. 拉回密文并解密到临时路径\\n3. 体积 1.2 MB <= 2 MB -> 直接附带图片画面给模型查看'
          },
          {
            id: 'rec-2',
            meta: 'user · sess_a/24/0',
            badge: '附件 1 · > 2 MB 超大图',
            text: '排查一下为什么刷新 token 时偶发 401 超时，我传了 4.8 MB 的高精度火焰图。',
            actionLabel: '原地展开超大图保护策略',
            trace: '1. 调用 thread_attachment({ attachmentId: "sess_a/24/0/att" })\\n2. 本地解密到 /tmp/.../flamegraph-4k.png\\n3. 超过 2 MB -> 仅返回本地路径 path，防撑爆上下文'
          }
        ]
      }
    },
    cardGrids: {
      ecosystem: {
        categories: ['核心写作', '视觉媒体', '交互组件'],
        items: [
          { name: 'WKP-ex01wk8a', category: '核心写作', desc: '官方示范写作配方：去学术腔、先抛问题淘汰错解、一手实证与金标准样本。', featured: true },
          { name: 'essay-polish', category: '核心写作', desc: '按理解障碍拆解文章，校验前置依赖与因果衔接。' },
          { name: 'ian-xiaohei-illustrations', category: '视觉媒体', desc: '纯白底手绘小黑概念隐喻图，35%+ 留白与克制红橙蓝批注。', featured: true },
          { name: 'image-ops', category: '视觉媒体', desc: '章节氛围头图、版本化效果卡与素材资产库。' },
          { name: 'interactive-demo-stage', category: '交互组件', desc: '填剧本 JSON 即可运行的轻量产品交互体验台。', featured: true },
          { name: 'faq-accordion', category: '交互组件', desc: '支持搜索、分类滑动胶囊、平滑展开与复制追问的 FAQ 模块。' }
        ]
      }
    },
    flipCards: {
      myths: [
        {
          id: 'fc-1',
          frontTag: '直觉误区 01',
          frontTitle: '“写作风格就是几句抽象形容词”',
          frontBody: '比如写“语言生动、逻辑清晰、娓娓道来”。',
          backTag: '可落地真相',
          backTitle: '风格 = 反例红线 + 创作配方 + 金标准段落',
          backBody: 'AI 听不懂形容词，但对“禁 A->B 代号、每 400 字 1 张小黑图、照这 2 段语感写”几乎 100% 听话。'
        },
        {
          id: 'fc-2',
          frontTag: '直觉误区 02',
          frontTitle: '“交互越花哨、滑块越多越高级”',
          frontBody: '堆 4 个底层参数滑块，或者点完按钮变化藏在屏幕底部。',
          backTag: '可落地真相',
          backTitle: '克制场景卡 + 同视口即时触感反馈',
          backBody: '用一键场景切换讲透算法，用聚光灯/流体胶囊/丝滑手风琴拉满精致感，绝不干扰正文阅读。'
        },
        {
          id: 'fc-3',
          frontTag: '直觉误区 03',
          frontTitle: '“每次反馈都该自动改写全局画像”',
          frontBody: '单书里的一句临时意见静默污染后面所有题材的书。',
          backTag: '可落地真相',
          backTitle: '单书演化 -> 显式蒸馏 WKP 码 -> 按 --p 继承',
          backBody: '像 Midjourney --p 一样：每套风格有不可变短码和血缘链，新书显式点名继承，零意外污染。'
        }
      ]
    },
    steppers: {
      lifecycle: [
        {
          badge: 'STEP 01',
          label: '选风格码开书',
          title: '用 --p WKP-xxxx 或 --from-book [--rev] 初始化新书',
          desc: '新书在 book.build.json 持久化完整 styleRecipe 与 styleOrigin，并将跨书风格写入 styleScope: "portable" 的独立副本。',
          code: 'node scripts/init-book.mjs ~/wk-new-book \\\\\\n  --p WKP-ex01wk8a --title "我的新知识书" --build'
        },
        {
          badge: 'STEP 02',
          label: '写正文配积木',
          title: '按配方密度配图 + 从积木菜单填 JSON',
          desc: '正文概念图调用小黑 Skill，交互模块只需在 data/content.js 填数据即可启用 FAQ、考题、演示台与决策树。',
          code: '<div class="bk-lab" data-wk-comp="decision-tree" data-wk-data-key="pickStyle"></div>'
        },
        {
          badge: 'STEP 03',
          label: '批注闭环打磨',
          title: '在 dev 版原地划词/标图批注，逐轮迭代',
          desc: '每一轮批注消费写入精准四元组回执，沉淀为本书最新的写作与作图规则。'
        },
        {
          badge: 'STEP 04',
          label: '草稿提炼并冻结 --p 码',
          title: '满意后通过 styles.mjs draft → seal 演化个人风格库',
          desc: '先 draft 生成可审阅草稿（去旧书题材、补齐金标准语感样本），确认后 seal 冻结签发带 contentHash 的不可变 WKP-xxxxxxxx 风格码，存入 web-knowledge-ops/styles/。',
          code: 'node scripts/styles.mjs draft --from-book coding-agent-handoff --slug jacky-tech\\n# 整理草稿并补齐金标准样本后冻结签发：\\nnode scripts/styles.mjs seal <draft-file>'
        }
      ]
    },
    decisionTrees: {
      pickComp: {
        startId: 'q-goal',
        nodes: {
          'q-goal': {
            prompt: '你在这一节最想帮读者跨过哪一类理解障碍？',
            choices: [
              { label: '看懂一个产品/工具怎么交互操作', desc: '比如按钮怎么切换、触发后系统发生了什么', next: 'r-demo' },
              { label: '对比几种场景或数据在流转中的变化', desc: '比如长短预算、不同对象被怎么处理', next: 'q-compare' },
              { label: '沉淀答疑、纠偏误区或检验掌握度', desc: '比如 FAQ、常见误区翻面、随堂自测', next: 'r-qa' }
            ]
          },
          'q-compare': {
            prompt: '重点是“不同条件下的结果对比”，还是“同一对象跨 3 个阶段的变化”？',
            choices: [
              { label: '不同条件下的结果与指标对比', desc: '带占比进度条、状态列表和载荷预览', next: 'r-scenario' },
              { label: '同一对象跨三栏的解剖映射', desc: '原始态 -> 转换后 -> 恢复策略', next: 'r-xray' }
            ]
          },
          'r-demo': {
            result: {
              title: '推荐积木：interactive-demo-stage（轻量产品演示台）',
              body: '把产品交互写成 2~3 个可点动作剧本，内置 3x3 微点阵加载态与底层真实载荷折叠对比，读者点一遍就秒懂。',
              tip: '再也不用贴 5 张静态截图硬解释交互状态变化。'
            }
          },
          'r-scenario': {
            result: {
              title: '推荐积木：scenario-switcher（多场景切换对比台）',
              body: '用流体滑动胶囊一键切 2~4 个典型情景，同视口联动进度条、判定结论和真实输出片段，彻底淘汰难懂滑块。',
              tip: '情景控制在 2~4 个最清晰。'
            }
          },
          'r-xray': {
            result: {
              title: '推荐积木：xray-compare（三栏 X 光解剖台）',
              body: '按对象类型切换，三栏横向对照“原来怎样 -> 经过系统变成怎样 -> 边界怎么兜底”，专治抽象机制说不清。'
            }
          },
          'r-qa': {
            result: {
              title: '推荐组合：faq-accordion + flip-cards + self-test',
              body: '正文纠偏用 3D 翻面卡，高频追问用可搜索手风琴 FAQ，收官检验用带“只看错题 + 回跳正文 + 一键复制给 AI 批改”的考题答疑页。'
            }
          }
        }
      }
    },
    sliders: {
      rewrite: {
        initialPct: 48,
        before: {
          label: '改写前（学术说明书腔）',
          kicker: 'BEFORE · 读者划词吐槽',
          title: '基于多代理异构架构的双向对称流转与状态持久化范式演进',
          body: '在本节中，我们将深入探讨系统 A 到系统 B 再返回系统 A 的底层抽象机制。值得注意的是，该方案本质上是一种赋能开发者的高效范式，下面通过四个痛点卡片展开说明……'
        },
        after: {
          label: '改写后（WKP-ex01wk8a 风格）',
          kicker: 'AFTER · 大白话 + 问题先行',
          title: '别被一个 Coding Agent 锁死：切来切去到底怎么交接？',
          body: 'Claude Code 和 Codex 各自的本地 JSONL 互不相认。换作你来写编排器，第一步怎么接？两两硬转会按 N*(N-1) 爆炸，所以下面先用一张小黑图看懂星型中枢怎么把复杂度压回线性。'
        }
      }
    },
    figures: [],
    pages: [
      {
        id: 'page.overview',
        group: '展台总览',
        title: 'Web Knowledge v0.5.0 交互组件展台',
        sections: [
          { id: 'sec.overview', title: '触感微交互与 WKP 风格体系总览', searchText: 'React Bits 聚光灯 流体胶囊 手风琴 WKP styleScope 展台' }
        ],
        render: function () {
          return (
            '<section data-wk-content="sec.overview">' +
              '<div class="bk-eyebrow">COMPONENT PLAYGROUND · ENGINE v0.5.0 · ZERO EXTERNAL DEPS</div>' +
              '<h1 class="bk-h1">交互组件展台 &amp; 触感微交互体验</h1>' +
              '<p class="bk-lead">这里集中展示了 <code>components.{js,css} v0.5.0</code> 的全部可复用积木。你可以直接动手点选、悬停体验 ' + term('触感微交互') + '、按 <code>Shift+D</code> 切换浅/暗色主题，验收手感后再用于新书或 ' + term('WKP 风格码') + ' 继承。</p>' +
              '<div class="bk-grid-2">' +
                '<div class="bk-card wk-spotlight"><div class="bk-card-kicker">POLISH 01 · SPOTLIGHT</div><h4>光标聚光灯卡片</h4><p>把鼠标移到这张卡片上缓慢滑动——表面与边框会泛起跟随指针的克制柔光，浅暗双主题自动适配。</p></div>' +
                '<div class="bk-card wk-spotlight"><div class="bk-card-kicker">POLISH 02 · FLUID PILLS &amp; SPRING</div><h4>流体滑动胶囊 &amp; 弹性手风琴</h4><p>所有分类与场景 Tab 均带弹簧滑动指示器；FAQ、翻面卡、决策树与 3×3 微点阵工作态均为纯原生零依赖实现。</p></div>' +
              '</div>' +
              '<div class="bk-callout info">' +
                '<div class="bk-callout-title">快捷试用导览（4 页全覆盖）</div>' +
                '<p class="bk-p" style="margin:0;">用左侧目录或按 <code>[</code> / <code>]</code> 翻页：<strong>第 2 页</strong> 试玩产品演示台 / 场景切换 / X 光解剖 / 渐进文档 / 原地轨迹；<strong>第 3 页</strong> 试玩 3D 翻面卡 / 时间线 / 决策树 / 前后滑块 / 卡片墙；<strong>第 4 页</strong> 试玩交互式 FAQ / 考题与 AI 答疑 / 术语检索。</p>' +
              '</div>' +
            '</section>'
          );
        }
      },
      {
        id: 'page.labs',
        group: '核心演示积木',
        title: '核心演示台：产品沙盒、场景切换与文档解剖',
        sections: [
          { id: 'sec.demo-stage', title: '1. 通用轻量产品演示台（interactive-demo-stage）', searchText: '产品演示台 沙盒 点阵 加载 底层 Prompt' },
          { id: 'sec.scenario', title: '2. 多场景一键切换对比台（scenario-switcher）', searchText: '场景切换 预算 进度条 替代滑块' },
          { id: 'sec.xray', title: '3. 三栏 X 光解剖台（xray-compare）', searchText: 'X光 三栏 解剖 对比' },
          { id: 'sec.progressive', title: '4. 分层渐进文档浏览器（progressive-doc-viewer）', searchText: '渐进读取 YAML MD 上下文占比' },
          { id: 'sec.trace', title: '5. 关键词检索与原地展开轨迹（searchable-trace-list）', searchText: '检索 高亮 原地展开 轨迹' }
        ],
        render: function () {
          return (
            '<section data-wk-content="sec.demo-stage">' +
              '<div class="bk-eyebrow">LABS 01-05 · PROVEN IN PRODUCTION BOOKS</div>' +
              '<h1 class="bk-h1">核心演示积木（填 JSON 即用）</h1>' +
              '<h2 class="bk-h2">1. 通用轻量产品演示台（<code>interactive-demo-stage</code>）</h2>' +
              '<p class="bk-p">沉淀为通用交互壳层：点下方按钮体验用户气泡、3×3 微点阵工作态、交接分隔条、底层真实 Prompt 折叠对比与草稿保护徽章。</p>' +
              '<div class="bk-lab"><div class="bk-lab-head"><div class="bk-lab-title"><span class="bk-lab-badge">DEMO STAGE</span>轻量产品交互模拟台</div></div><div class="bk-lab-body"><div data-wk-comp="interactive-demo-stage" data-wk-data-key="relay" data-wk-page-id="page.labs"></div></div></div>' +
            '</section>' +
            '<section data-wk-content="sec.scenario">' +
              '<h2 class="bk-h2">2. 多场景一键切换对比台（<code>scenario-switcher</code>）</h2>' +
              '<div class="bk-lab"><div class="bk-lab-head"><div class="bk-lab-title"><span class="bk-lab-badge">SCENARIO</span>替代多滑块的零门槛情景演练</div></div><div class="bk-lab-body"><div data-wk-comp="scenario-switcher" data-wk-data-key="budget" data-wk-page-id="page.labs"></div></div></div>' +
            '</section>' +
            '<section data-wk-content="sec.xray">' +
              '<h2 class="bk-h2">3. 三栏 X 光解剖对比台（<code>xray-compare</code>）</h2>' +
              '<div class="bk-lab"><div class="bk-lab-head"><div class="bk-lab-title"><span class="bk-lab-badge">X-RAY</span>原始态 -> 处理后 -> 恢复策略</div></div><div class="bk-lab-body"><div data-wk-comp="xray-compare" data-wk-data-key="handoff"></div></div></div>' +
            '</section>' +
            '<section data-wk-content="sec.progressive">' +
              '<h2 class="bk-h2">4. 分层渐进文档浏览器（<code>progressive-doc-viewer</code>）</h2>' +
              '<div class="bk-lab"><div class="bk-lab-head"><div class="bk-lab-title"><span class="bk-lab-badge">PROGRESSIVE</span>逐层点开 MD + YAML 与上下文占比</div></div><div class="bk-lab-body"><div data-wk-comp="progressive-doc-viewer" data-wk-data-key="ops"></div></div></div>' +
            '</section>' +
            '<section data-wk-content="sec.trace">' +
              '<h2 class="bk-h2">5. 关键词检索 + 原地展开轨迹（<code>searchable-trace-list</code>）</h2>' +
              '<div class="bk-lab"><div class="bk-lab-head"><div class="bk-lab-title"><span class="bk-lab-badge">TRACE</span>同视口即时高亮与卡片内展开</div></div><div class="bk-lab-body"><div data-wk-comp="searchable-trace-list" data-wk-data-key="retrieval"></div></div></div>' +
            '</section>'
          );
        }
      },
      {
        id: 'page.tactile',
        group: '新型互动积木',
        title: '新型互动：翻面卡、时间线、决策树与前后滑块',
        sections: [
          { id: 'sec.flip', title: '6. 3D 翻面对比卡（flip-cards）', searchText: '翻面卡 3D 误区 真相' },
          { id: 'sec.stepper', title: '7. 可点击推演时间线（interactive-stepper）', searchText: '时间线 步骤器 推演' },
          { id: 'sec.decision', title: '8. 交互式分流决策树（decision-tree）', searchText: '决策树 选型 分流' },
          { id: 'sec.slider', title: '9. 前后拖动对比滑块（before-after-slider）', searchText: '滑块 对比 改写前后' },
          { id: 'sec.grid', title: '10. 分类筛选卡片生态墙（filterable-card-grid）', searchText: '生态墙 分类筛选 卡片' }
        ],
        render: function () {
          return (
            '<section data-wk-content="sec.flip">' +
              '<div class="bk-eyebrow">INTERACTIVE PRIMITIVES · v0.5.0 NEW</div>' +
              '<h1 class="bk-h1">新型互动积木（翻面 / 推演 / 决策 / 对比）</h1>' +
              '<h2 class="bk-h2">6. 3D 翻面对比卡（<code>flip-cards</code>）</h2>' +
              '<div class="bk-lab"><div class="bk-lab-head"><div class="bk-lab-title"><span class="bk-lab-badge">FLIP</span>点击卡片翻面破除直觉误区</div></div><div class="bk-lab-body"><div data-wk-comp="flip-cards" data-wk-data-key="myths"></div></div></div>' +
            '</section>' +
            '<section data-wk-content="sec.stepper">' +
              '<h2 class="bk-h2">7. 可点击推演时间线（<code>interactive-stepper</code>）</h2>' +
              '<div class="bk-lab"><div class="bk-lab-head"><div class="bk-lab-title"><span class="bk-lab-badge">STEPPER</span>风格沉淀与 --p 继承 4 步闭环</div></div><div class="bk-lab-body"><div data-wk-comp="interactive-stepper" data-wk-data-key="lifecycle"></div></div></div>' +
            '</section>' +
            '<section data-wk-content="sec.decision">' +
              '<h2 class="bk-h2">8. 交互式分流决策树（<code>decision-tree</code>）</h2>' +
              '<div class="bk-lab"><div class="bk-lab-head"><div class="bk-lab-title"><span class="bk-lab-badge">DECISION</span>30 秒选出这一节最合适的交互组件</div></div><div class="bk-lab-body"><div data-wk-comp="decision-tree" data-wk-data-key="pickComp"></div></div></div>' +
            '</section>' +
            '<section data-wk-content="sec.slider">' +
              '<h2 class="bk-h2">9. 前后拖动对比滑块（<code>before-after-slider</code>）</h2>' +
              '<div class="bk-lab"><div class="bk-lab-head"><div class="bk-lab-title"><span class="bk-lab-badge">COMPARE</span>左右拖动对比：学术说明书腔 vs WKP-ex01wk8a</div></div><div class="bk-lab-body"><div data-wk-comp="before-after-slider" data-wk-data-key="rewrite"></div></div></div>' +
            '</section>' +
            '<section data-wk-content="sec.grid">' +
              '<h2 class="bk-h2">10. 分类筛选卡片生态墙（<code>filterable-card-grid</code>）</h2>' +
              '<div class="bk-lab"><div class="bk-lab-head"><div class="bk-lab-title"><span class="bk-lab-badge">ECOSYSTEM</span>滑动分类胶囊 + 聚光灯网格</div></div><div class="bk-lab-body"><div data-wk-comp="filterable-card-grid" data-wk-data-key="ecosystem"></div></div></div>' +
            '</section>'
          );
        }
      },
      {
        id: 'page.qa',
        group: '内容闭环模块',
        title: 'FAQ 答疑、考题自测与术语检索',
        sections: [
          { id: 'sec.faq', title: '11. 交互式 FAQ 手风琴（faq-accordion）', searchText: 'FAQ 问答 搜索 分类 追问' },
          { id: 'sec.quiz', title: '12. 考题与 AI 答疑台（self-test）', searchText: '考题 自测 错题 回看正文 AI 批改' },
          { id: 'sec.glossary', title: '13. 术语实时检索（glossary-explorer）', searchText: '术语 检索 附录' }
        ],
        render: function () {
          return (
            '<section data-wk-content="sec.faq">' +
              '<div class="bk-eyebrow">CONTENT MODULES · FAQ &amp; SELF-TEST</div>' +
              '<h1 class="bk-h1">内容收官闭环：FAQ + 考题答疑 + 术语检索</h1>' +
              '<h2 class="bk-h2">11. 交互式 FAQ 手风琴（<code>faq-accordion</code>）</h2>' +
              '<div class="bk-lab" id="labFaq" data-wk-widget="widget.faq-accordion">' +
                '<div class="bk-lab-head"><div class="bk-lab-title"><span class="bk-lab-badge">FAQ</span>常见问题与边界答疑</div><div class="wk-faq-head-actions"><span id="faqCount" style="font-size:12px;color:var(--text-3);"></span><button type="button" class="bk-open-btn" id="faqToggleAll">展开全部</button></div></div>' +
                '<div class="bk-lab-body"><div class="bk-gloss-bar"><input type="search" id="faqSearch" class="bk-gloss-input" placeholder="输入关键词搜索 FAQ…" /><div class="wk-pill-tabs" id="faqCatTabs"></div></div><div class="wk-acc-list" id="faqListHost"></div></div>' +
              '</div>' +
            '</section>' +
            '<section data-wk-content="sec.quiz">' +
              '<h2 class="bk-h2">12. 考题与 AI 答疑台（<code>self-test</code> 升级版）</h2>' +
              '<div class="bk-lab" id="labSelfTest" data-wk-widget="widget.self-test">' +
                '<div class="bk-lab-head"><div class="bk-lab-title"><span class="bk-lab-badge">QUIZ</span>即时判分 + 只看错题 + 回看正文 + AI 批改</div><div style="display:flex;gap:8px;flex-wrap:wrap;"><button type="button" class="bk-open-btn" id="quizFilterWrong">只看错题</button><button type="button" class="bk-open-btn" id="quizResetMc">重置选择题</button></div></div>' +
                '<div class="bk-lab-body"><div class="bk-quiz-toolbar"><span id="quizScore"></span></div><div id="quizMcHost"></div><h3 class="bk-h3">开放问答题（一键复制发给 AI 批改答疑）</h3><div id="quizOqHost"></div><div class="bk-open-actions" style="margin-top:14px;"><button type="button" class="bk-open-btn primary" id="quizCopyAll">复制整份答卷给 AI 批改</button><span class="bk-copy-feedback" id="quizCopyAllMsg"></span></div><div id="quizFallbackWrap" hidden style="margin-top:10px;"><textarea class="bk-open-textarea" id="quizFallbackTa" readonly></textarea></div></div>' +
              '</div>' +
            '</section>' +
            '<section data-wk-content="sec.glossary">' +
              '<h2 class="bk-h2">13. 术语实时检索（<code>glossary-explorer</code>）</h2>' +
              '<div class="bk-lab" id="labGlossary" data-wk-widget="widget.glossary-search">' +
                '<div class="bk-lab-head"><div class="bk-lab-title"><span class="bk-lab-badge">GLOSSARY</span>全书术语速查</div><span id="glossCount" style="font-size:12px;color:var(--text-3);"></span></div>' +
                '<div class="bk-lab-body"><div class="bk-gloss-bar"><input type="search" id="glossSearch" class="bk-gloss-input" placeholder="输入关键词过滤术语…" /><div class="wk-pill-tabs"><button type="button" class="bk-seg-btn active" data-gloss-cat="all">全部</button><button type="button" class="bk-seg-btn" data-gloss-cat="风格沉淀">风格沉淀</button><button type="button" class="bk-seg-btn" data-gloss-cat="交互规范">交互规范</button></div></div><div class="bk-gloss-grid" id="glossGrid"></div></div>' +
              '</div>' +
            '</section>'
          );
        }
      }
    ]
  };
})();
`;
}

export function buildPlayground({ theme = 'jacky-blog-book', output = null } = {}) {
  const themeDir = path.join(SKILL_ROOT, 'assets', 'themes', theme);
  const engineDir = path.join(SKILL_ROOT, 'assets', 'engine');
  if (!fs.existsSync(themeDir)) throw new Error(`Unknown theme: ${theme}`);

  const shellRaw = fs.readFileSync(path.join(themeDir, 'shell.html'), 'utf8')
    .replace(/<!-- WK_DEV_ONLY_START -->[\s\S]*?<!-- WK_DEV_ONLY_END -->/g, '')
    .replaceAll('{{BOOK_TITLE}}', 'Web Knowledge v0.5.0 交互组件展台')
    .replaceAll('{{BOOK_SUBTITLE}}', '离线单文件可点击试玩 · 触感微交互与积木全集')
    .replace('章节 1 / 1', '章节 1 / 4')
    .replace('已掌握 1 / 1 篇', '已掌握 1 / 4 篇')
    .replace('1 / 1', '1 / 4');

  const css = [
    fs.readFileSync(path.join(themeDir, 'base.css'), 'utf8'),
    fs.readFileSync(path.join(engineDir, 'components.css'), 'utf8'),
    fs.readFileSync(path.join(themeDir, 'theme.css'), 'utf8')
  ].join('\n\n');

  const bookJs = `(function () {
  'use strict';
  window.BK_ENHANCE_PAGE = function (pageRoot) {
    if (window.WK_COMPONENTS && typeof window.WK_COMPONENTS.enhancePage === 'function') {
      window.WK_COMPONENTS.enhancePage(pageRoot, {
        glossaryExplorer: { pageId: 'page.qa', widgetId: 'widget.glossary-search' },
        faq: { pageId: 'page.qa', widgetId: 'widget.faq-accordion' },
        selfTest: { pageId: 'page.qa', widgetId: 'widget.self-test' }
      });
    }
  };
})();`;

  const registryJs = `(function () {
  'use strict';
  var WK = window.WK, DATA = window.BK_BOOK_DATA;
  if (!WK || !DATA) return;
  var host = document.getElementById('wkPagesHost');
  (DATA.pages || []).forEach(function (pageSpec, idx) {
    var mountedEl = null;
    WK.registerPage({
      id: pageSpec.id, title: pageSpec.title, group: pageSpec.group, order: idx,
      prepare: function () {
        if (!mountedEl) {
          mountedEl = document.createElement('article');
          mountedEl.className = 'wk-page';
          mountedEl.setAttribute('data-wk-page', pageSpec.id);
          mountedEl.innerHTML = pageSpec.render();
          host.appendChild(mountedEl);
          if (typeof window.BK_ENHANCE_PAGE === 'function') window.BK_ENHANCE_PAGE(mountedEl);
        }
        return { root: mountedEl, ready: Promise.resolve() };
      }
    });
    (pageSpec.sections || []).forEach(function (sec) {
      WK.registerContent({ id: sec.id, pageId: pageSpec.id, title: sec.title, searchText: sec.searchText || '' });
    });
  });
})();`;

  const scripts = [
    'window.WK_BUILD_TARGET = "publish";',
    'window.KB_ASSETS_INLINE = { images: {}, figureRevisions: {} };',
    'window.KB_MEMORY_SNAPSHOT = { protocolVersion: 1, buildTarget: "publish", bookId: "book.wk-component-playground", version: "v0.5.0", entries: [], migrations: [], consumptions: [] };',
    fs.readFileSync(path.join(themeDir, 'runtime.js'), 'utf8'),
    fs.readFileSync(path.join(engineDir, 'components.js'), 'utf8'),
    bookJs,
    buildPlaygroundContentJs(),
    registryJs,
    'if (window.WK && typeof window.WK.start === "function") { window.WK.start(); }'
  ].join('\n\n');

  const html = shellRaw
    .replace('<!-- WK_STYLES_SLOT -->', `<style>\n${css}\n</style>`)
    .replace(
      /<!-- KB_DATA_START -->[\s\S]*?<!-- KB_DATA_END -->/,
      `<!-- KB_DATA_START -->\n<script>\n${scripts}\n</script>\n<!-- KB_DATA_END -->`
    );

  let dest = output;
  if (!dest) {
    const opsRoot = discoverOpsRoot();
    dest = opsRoot
      ? path.join(opsRoot, 'local', 'components-playground.html')
      : path.join(SKILL_ROOT, 'local', 'components-playground.html');
  }
  dest = path.resolve(dest);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, html, 'utf8');
  return { ok: true, theme, output: dest, bytes: Buffer.byteLength(html, 'utf8') };
}

function resolveRealPath(targetPath) {
  try { return fs.realpathSync(targetPath); } catch { return path.resolve(targetPath); }
}

function isMain() {
  if (!process.argv[1]) return false;
  return resolveRealPath(process.argv[1]) === resolveRealPath(__filename);
}

if (isMain()) {
  try {
    const opts = parseArgs(process.argv.slice(2));
    if (opts.help) {
      console.log('Usage: node scripts/build-playground.mjs [--theme jacky-blog-book|oil-book-paper] [--output <path>] [--json]');
      process.exit(0);
    }
    const res = buildPlayground(opts);
    if (opts.json) console.log(JSON.stringify(res, null, 2));
    else console.log(`Built component playground (${(res.bytes / 1024).toFixed(1)} KB) -> ${res.output}`);
  } catch (err) {
    console.error(`[build-playground] ${err.message}`);
    process.exit(1);
  }
}
