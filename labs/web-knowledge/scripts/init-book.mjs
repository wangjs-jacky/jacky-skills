#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SKILL_ROOT = path.resolve(__dirname, '..');
const ENGINE_VERSION = '0.4.0';

export const THEMES = {
  'jacky-blog-book': {
    id: 'jacky-blog-book',
    name: '现代博客书（默认首选）',
    summary: '浅雾可折叠左目录（Ctrl+B）+ 顶部章节氛围头图 + 920px 居中纯白阅读卡 + 右下角 Lucide 6 键浮动控制列（无衬线/衬线、独立 6 档字号增减、浅暗色、快捷键面板、回顶）。',
    bestFor: '技术教程、架构拆解、方法论与带图集/交互实验室的知识书'
  },
  'oil-book-paper': {
    id: 'oil-book-paper',
    name: '暖纸书桌风（oil-book 范式）',
    summary: '暖米桌垫微网格 + 外置透明左目录（支持 Ctrl+B 折叠）+ 顶部 Lucide 6 档字号步进与字体调谐条 + 840px 严格视口居中独立暖白纸页（柔和书脊压痕）。',
    bestFor: '长文阅读、思考笔记、专栏讲义与纸书质感导向的知识书'
  }
};

function printHelp() {
  console.log([
    'Usage:',
    '  node scripts/init-book.mjs --list-themes [--json]',
    '  node scripts/init-book.mjs <target-dir> [options]',
    '',
    'Options:',
    '  --theme <id>       Theme template: jacky-blog-book (default) | oil-book-paper',
    '  --book-id <id>     Stable bookId (default: book.<dir-basename>)',
    '  --title <text>     Book title',
    '  --subtitle <text>  Book subtitle',
    '  --with-quiz        Include starter self-test quiz + open Q&A section',
    '  --build            Immediately build dev (index.html) and publish (dist/index.html)',
    '  --force            Allow writing into a non-empty target directory',
    '  --json             Output machine-readable JSON result',
    '  --help, -h         Show help'
  ].join('\n'));
}

function parseArgs(argv) {
  const opts = {
    targetDir: null,
    theme: 'jacky-blog-book',
    bookId: null,
    title: '未命名交互知识书',
    subtitle: '独立单文件离线交互知识书',
    withQuiz: false,
    build: false,
    force: false,
    json: false,
    listThemes: false,
    help: false
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--help' || a === '-h') opts.help = true;
    else if (a === '--list-themes') opts.listThemes = true;
    else if (a === '--with-quiz') opts.withQuiz = true;
    else if (a === '--build') opts.build = true;
    else if (a === '--force') opts.force = true;
    else if (a === '--json') opts.json = true;
    else if (a === '--theme' && argv[i + 1]) opts.theme = argv[++i];
    else if (a === '--book-id' && argv[i + 1]) opts.bookId = argv[++i];
    else if (a === '--title' && argv[i + 1]) opts.title = argv[++i];
    else if (a === '--subtitle' && argv[i + 1]) opts.subtitle = argv[++i];
    else if (!a.startsWith('-') && !opts.targetDir) opts.targetDir = a;
    else throw new Error(`Unknown or incomplete argument: ${a}`);
  }
  return opts;
}

function sanitizeBookId(raw) {
  const cleaned = String(raw || '')
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  if (!cleaned) return 'book.untitled';
  return cleaned.startsWith('book.') ? cleaned : `book.${cleaned}`;
}

function escapeJsStr(str) {
  return JSON.stringify(String(str ?? ''));
}

function writeFileEnsure(dest, content) {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, content, 'utf8');
}

function copyEnsure(src, dest) {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
}

export async function initBook(options) {
  const themeId = options.theme || 'jacky-blog-book';
  if (!Object.prototype.hasOwnProperty.call(THEMES, themeId)) {
    throw new Error(`Unknown theme "${themeId}". Available themes: ${Object.keys(THEMES).join(', ')}`);
  }
  if (!options.targetDir) {
    throw new Error('Missing <target-dir>. Run with --help for usage.');
  }

  const targetRoot = path.resolve(options.targetDir);
  if (fs.existsSync(targetRoot)) {
    const existing = fs.readdirSync(targetRoot).filter((f) => f !== '.DS_Store');
    if (existing.length > 0 && !options.force) {
      throw new Error(`Target directory is not empty: ${targetRoot} (pass --force to overwrite)`);
    }
  } else {
    fs.mkdirSync(targetRoot, { recursive: true });
  }

  const bookId = sanitizeBookId(options.bookId || path.basename(targetRoot));
  const title = String(options.title || '未命名交互知识书').trim();
  const subtitle = String(options.subtitle || '独立单文件离线交互知识书').trim();
  const themeDir = path.join(SKILL_ROOT, 'assets', 'themes', themeId);
  const engineDir = path.join(SKILL_ROOT, 'assets', 'engine');
  const scriptsDir = path.join(SKILL_ROOT, 'scripts');

  // 1. Copy fixed-version engine & theme shell assets (zero Skill-path runtime dependency)
  copyEnsure(path.join(themeDir, 'base.css'), path.join(targetRoot, 'source/engine/base.css'));
  copyEnsure(path.join(themeDir, 'runtime.js'), path.join(targetRoot, 'source/engine/runtime.js'));
  copyEnsure(path.join(engineDir, 'components.css'), path.join(targetRoot, 'source/engine/components.css'));
  copyEnsure(path.join(engineDir, 'components.js'), path.join(targetRoot, 'source/engine/components.js'));
  copyEnsure(path.join(engineDir, 'workbench.css'), path.join(targetRoot, 'source/engine/workbench.css'));
  copyEnsure(path.join(engineDir, 'workbench.js'), path.join(targetRoot, 'source/engine/workbench.js'));
  copyEnsure(path.join(engineDir, 'build.mjs'), path.join(targetRoot, 'source/engine/build.mjs'));
  copyEnsure(path.join(scriptsDir, 'records.mjs'), path.join(targetRoot, 'source/engine/records.mjs'));
  copyEnsure(path.join(scriptsDir, 'snapshot.mjs'), path.join(targetRoot, 'source/engine/snapshot.mjs'));

  // 2. Book-owned shell, theme tokens & starter extension script
  const shellRaw = fs.readFileSync(path.join(themeDir, 'shell.html'), 'utf8');
  const pageTotal = options.withQuiz ? 3 : 2;
  const shellHtml = shellRaw
    .replaceAll('{{BOOK_TITLE}}', title)
    .replaceAll('{{BOOK_SUBTITLE}}', subtitle)
    .replace('章节 1 / 1', `章节 1 / ${pageTotal}`)
    .replace('已掌握 1 / 1 篇', `已掌握 1 / ${pageTotal} 篇`)
    .replace('1 / 1', `1 / ${pageTotal}`);
  writeFileEnsure(path.join(targetRoot, 'source/book.html'), shellHtml);

  copyEnsure(path.join(themeDir, 'theme.css'), path.join(targetRoot, 'source/book.css'));

  const bookJs = `(function () {
  'use strict';

  window.BK_ENHANCE_PAGE = function (pageRoot) {
    if (window.WK_COMPONENTS && typeof window.WK_COMPONENTS.enhancePage === 'function') {
      window.WK_COMPONENTS.enhancePage(pageRoot, {
        glossaryExplorer: { pageId: 'page.appendix', widgetId: 'widget.glossary-search' },
        selfTest: { pageId: 'page.quiz', widgetId: 'widget.self-test' }
      });
    }
  };
})();
`;
  writeFileEnsure(path.join(targetRoot, 'source/book.js'), bookJs);

  // 3. Build manifest & native Node ESM rebuild entrypoint
  const manifest = {
    manifestVersion: 1,
    engineVersion: ENGINE_VERSION,
    themePreset: themeId,
    template: 'source/book.html',
    engineStyles: [
      'source/engine/base.css',
      'source/engine/components.css'
    ],
    devStyles: [
      'source/engine/workbench.css'
    ],
    bookStyles: [
      'source/book.css'
    ],
    engineScripts: [
      'source/engine/runtime.js',
      'source/engine/components.js'
    ],
    devScripts: [
      'source/engine/workbench.js'
    ],
    engineTools: [
      'source/engine/records.mjs',
      'source/engine/snapshot.mjs',
      'source/engine/build.mjs',
      'rebuild.mjs'
    ],
    bookScripts: [
      'source/book.js'
    ],
    dataScripts: [
      'data/content.js',
      'data/kb-registry.js'
    ],
    assets: [],
    figures: [],
    referencesIndex: 'references/index.md',
    output: 'index.html',
    publishOutput: 'dist/index.html'
  };
  writeFileEnsure(path.join(targetRoot, 'book.build.json'), JSON.stringify(manifest, null, 2) + '\n');

  const rebuildMjs = `import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { runBuildCli } from './source/engine/build.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
runBuildCli(__dirname, process.argv.slice(2));
`;
  writeFileEnsure(path.join(targetRoot, 'rebuild.mjs'), rebuildMjs);

  // 4. Data registry bridge & starter content
  const kbRegistryJs = `(function () {
  'use strict';

  var WK = window.WK;
  var DATA = window.BK_BOOK_DATA;
  var ASSETS = window.KB_ASSETS_INLINE || { images: {}, figureRevisions: {} };
  if (!WK || !DATA) return;

  var host = document.getElementById('wkPagesHost');

  (DATA.pages || []).forEach(function (pageSpec, idx) {
    var mountedEl = null;

    WK.registerPage({
      id: pageSpec.id,
      title: pageSpec.title,
      group: pageSpec.group,
      heroImage: pageSpec.heroImage || null,
      order: idx,
      prepare: function () {
        if (!mountedEl) {
          mountedEl = document.createElement('article');
          mountedEl.className = 'wk-page';
          mountedEl.setAttribute('data-wk-page', pageSpec.id);
          mountedEl.innerHTML = pageSpec.render();
          host.appendChild(mountedEl);
          if (typeof window.BK_ENHANCE_PAGE === 'function') {
            window.BK_ENHANCE_PAGE(mountedEl);
          }
        }
        return { root: mountedEl, ready: Promise.resolve() };
      }
    });

    (pageSpec.sections || []).forEach(function (sec) {
      WK.registerContent({
        id: sec.id,
        pageId: pageSpec.id,
        title: sec.title,
        searchText: sec.searchText || ''
      });
    });
  });

  (DATA.figures || []).forEach(function (f) {
    WK.registerFigure({
      id: f.id,
      targetKey: f.targetKey,
      pageId: f.pageId,
      contentId: f.contentId,
      title: f.title,
      src: ASSETS.images[f.imgId] || '',
      figureRevision: ASSETS.figureRevisions[f.targetKey] || 'untracked'
    });
  });
})();
`;
  writeFileEnsure(path.join(targetRoot, 'data/kb-registry.js'), kbRegistryJs);

  const quizPageBlock = options.withQuiz
    ? `,
      {
        id: 'page.quiz',
        group: '检验与内化',
        title: '随堂自测：选择题与开放问答',
        sections: [
          { id: 'sec.quiz-main', title: '自测题与 AI 点评导出', searchText: '自测 选择题 开放问答 AI 点评' }
        ],
        render: function () {
          return (
            '<section data-wk-content="sec.quiz-main">' +
              '<div class="bk-eyebrow">SELF-TEST · 检验与内化</div>' +
              '<h1 class="bk-h1">随堂自测：选择题与开放问答</h1>' +
              '<p class="bk-lead">选择题实时判分并给出解析；开放问答写下思路后，可一键复制给任意 AI 帮你逐题点评。</p>' +
              '<div class="bk-lab" id="labSelfTest" data-wk-widget="widget.self-test">' +
                '<div class="bk-lab-head">' +
                  '<div class="bk-lab-title"><span class="bk-lab-badge">QUIZ</span>核心概念掌握度检测</div>' +
                  '<button type="button" class="bk-open-btn" id="quizResetMc">重置选择题</button>' +
                '</div>' +
                '<div class="bk-lab-body">' +
                  '<div class="bk-quiz-toolbar"><span id="quizScore"></span></div>' +
                  '<div id="quizMcHost"></div>' +
                  '<h3 class="bk-h3">开放问答题（支持一键复制给 AI 点评）</h3>' +
                  '<div id="quizOqHost"></div>' +
                  '<div class="bk-open-actions" style="margin-top:14px;">' +
                    '<button type="button" class="bk-open-btn primary" id="quizCopyAll">复制整份答卷给 AI 批改</button>' +
                    '<span class="bk-copy-feedback" id="quizCopyAllMsg"></span>' +
                  '</div>' +
                  '<div id="quizFallbackWrap" hidden style="margin-top:10px;"><textarea class="bk-open-textarea" id="quizFallbackTa" readonly></textarea></div>' +
                '</div>' +
              '</div>' +
            '</section>'
          );
        }
      }`
    : '';

  const contentJs = `(function () {
  'use strict';

  function term(key, label) {
    return '<span class="bk-term" data-term="' + key + '">' + (label || key) + '</span>';
  }

  var GLOSSARY = {
    'Web Knowledge': '独立 Git 管理的离线单文件交互知识书形态：本地写作版（dev）内置页边批注与回执闭环，分享版（publish）彻底剥离为纯净阅读成品。',
    '双目标构建': '同一套源码通过 node rebuild.mjs --target all 同时产出本地写作版 index.html 与纯净分享版 dist/index.html。'
  };

  window.BK_BOOK_DATA = {
    glossary: GLOSSARY,
    glossaryCategories: {
      'Web Knowledge': '基础架构',
      '双目标构建': '构建与发布'
    },
    quiz: {
      mentorRole: '一位严谨又通俗的学科导师',
      mc: [
        {
          id: 'q1',
          q: '对外分享或公开发布一本 Web Knowledge 知识书时，应该使用哪一个构建产物？',
          opts: [
            'A. 直接分享根目录的 dev 写作版 index.html',
            'B. 使用 --target publish 构建并经静态校验通过的 dist/index.html',
            'C. 只分享 data/content.js 源码文件'
          ],
          ans: 1,
          exp: 'publish 产物会彻底剥离批注工作台、私有回执与开发态脚本，只保留纯净离线阅读体验。'
        }
      ],
      open: [
        {
          id: 'oq1',
          title: '思考题 · 你希望用这本书彻底弄懂哪一个核心问题？',
          prompt: '用三句话写下你写这本书最想解决的困惑、目标读者以及你希望保留的关键案例。',
          rubric: '清晰界定目标读者起点、核心矛盾与可验证的实战案例。'
        }
      ]
    },
    figures: [],
    pages: [
      {
        id: 'page.intro',
        group: '导读',
        title: '导读：' + ${escapeJsStr(title)},
        sections: [
          { id: 'sec.intro-start', title: '开篇与阅读方式', searchText: '导读 阅读 快捷键 字号 模板 Web Knowledge 双目标构建' }
        ],
        render: function () {
          return (
            '<section data-wk-content="sec.intro-start">' +
              '<div class="bk-eyebrow">OVERVIEW · 模板起步页</div>' +
              '<h1 class="bk-h1">' + ${escapeJsStr(title)} + '</h1>' +
              '<p class="bk-lead">' + ${escapeJsStr(subtitle)} + '。本书基于 ' + term('Web Knowledge') + ' 的 <code>' + ${escapeJsStr(themeId)} + '</code> 模板构建，支持 ' + term('双目标构建') + '、6 档字号调节、键盘快捷键与页边闭环批注。</p>' +
              '<div class="bk-callout info">' +
                '<div class="bk-callout-title">内置阅读快捷键一览</div>' +
                '<p class="bk-p" style="margin:0;">按 <code>Ctrl+B</code> / <code>⌘B</code> 收起或展开目录，按 <code>+</code> / <code>-</code> / <code>0</code> 调节 6 档字号，按 <code>/</code> 或 <code>⌘K</code> 全局搜索，按 <code>Shift+D</code> 切换浅暗色，按 <code>?</code> 打开完整快捷键面板。</p>' +
              '</div>' +
              '<div class="bk-grid-2">' +
                '<div class="bk-card"><div class="bk-card-kicker">COMPONENT 01</div><h4>语义提示框与问答卡</h4><p>内置 <code>info / warn / ok / bad</code> 提示框、<code>.bk-qa</code> 追问卡片与响应式对照表，浅暗色自动适配。</p></div>' +
                '<div class="bk-card"><div class="bk-card-kicker">COMPONENT 02</div><h4>页边批注与零丢字保护</h4><p>本地 <code>dev</code> 版支持划词高亮沉淀到页边、单卡折叠、回收站撤销恢复与未保存草稿保护，<code>publish</code> 版零残留。</p></div>' +
              '</div>' +
            '</section>'
          );
        }
      }${quizPageBlock},
      {
        id: 'page.appendix',
        group: '附录与记忆',
        title: '附录：术语速查与本书权威规则',
        sections: [
          { id: 'sec.glossary-explorer', title: '全书术语速查表', searchText: '术语 速查 检索 Glossary' },
          { id: 'sec.memory-rules', title: '本书沉淀规则快照', searchText: '规则 记忆快照 references' }
        ],
        render: function () {
          return (
            '<section data-wk-content="sec.glossary-explorer">' +
              '<div class="bk-eyebrow">APPENDIX · 术语与记忆层</div>' +
              '<h1 class="bk-h1">术语速查与本书权威规则</h1>' +
              '<div class="bk-lab" id="labGlossary" data-wk-widget="widget.glossary-search">' +
                '<div class="bk-lab-head"><div class="bk-lab-title"><span class="bk-lab-badge">GLOSSARY</span>全书术语实时检索</div><span id="glossCount" style="font-size:12px;color:var(--text-3);"></span></div>' +
                '<div class="bk-lab-body">' +
                  '<div class="bk-gloss-bar">' +
                    '<input type="search" id="glossSearch" class="bk-gloss-input" placeholder="输入关键词过滤术语…" />' +
                    '<button type="button" class="bk-seg-btn active" data-gloss-cat="all">全部</button>' +
                    '<button type="button" class="bk-seg-btn" data-gloss-cat="基础架构">基础架构</button>' +
                    '<button type="button" class="bk-seg-btn" data-gloss-cat="构建与发布">构建与发布</button>' +
                  '</div>' +
                  '<div class="bk-gloss-grid" id="glossGrid"></div>' +
                '</div>' +
              '</div>' +
            '</section>' +
            '<section data-wk-content="sec.memory-rules">' +
              '<h2 class="bk-h2">本书权威规则快照（源自 references/）</h2>' +
              '<div id="bkMemoryHost"></div>' +
            '</section>'
          );
        }
      }
    ]
  };
})();
`;
  writeFileEnsure(path.join(targetRoot, 'data/content.js'), contentJs);

  // 5. References index & baseline writing/UI redlines
  const refIndex = `# 本书权威记忆与规则索引

本文件登记《${title}》的权威规则与反馈消费回执。

\`\`\`kb-index
${JSON.stringify({
    protocolVersion: 1,
    bookId,
    title,
    version: 'v1.0',
    bookTypes: ['interactive-book'],
    groups: [
      {
        id: 'group.writing-style',
        parentId: null,
        visibility: 'shareable',
        display: { title: '本书写作与界面红线' }
      }
    ],
    entries: [
      {
        id: 'rule.ui-and-writing-redlines',
        path: 'rules/ui-and-writing-redlines.md',
        groupIds: ['group.writing-style'],
        summary: '严禁使用 Unicode 符号或 Emoji 充当 UI 图标，一律使用内联 Lucide 专业矢量图标库；保持问题先行、图文一一对应与克制有效的交互设计。',
        readWhen: ['新增页面、编写交互组件、绘制配图或修订本书时']
      }
    ],
    migrations: []
  }, null, 2)}
\`\`\`
`;
  writeFileEnsure(path.join(targetRoot, 'references/index.md'), refIndex);

  const baselineRule = `# 界面图标与写作红线

\`\`\`kb-record
${JSON.stringify({
    protocolVersion: 1,
    id: 'rule.ui-and-writing-redlines',
    kind: 'writing-style',
    visibility: 'shareable',
    evidence: { status: 'documented', lastVerified: null },
    display: {
      title: '专业矢量图标库 + 问题先行 + 图文严格对应',
      summary: '严禁使用 Unicode 符号或 Emoji 充当 UI 图标，统一采用内联 Lucide SVG；每张配图只讲紧邻正文的一个核心结构，交互控件必须同视口即时反馈。'
    }
  }, null, 2)}
\`\`\`

## 固化准则

1. **禁止符号与 Emoji 充当 UI 图标**：所有壳层按钮、工具栏与交互实验室图标统一使用 \`window.WK.icon(...)\` 提供的内联 Lucide SVG，离线单文件零外链。
2. **图文一一对应、拒绝图内文字墙**：配图只讲紧邻段落的核心结构，不把大段解释硬塞进图框。
3. **同视口即时反馈**：交互控件操作结果必须在当前点击位置附近或同一视口内即时呈现，不藏在屏幕外底部。
`;
  writeFileEnsure(path.join(targetRoot, 'references/rules/ui-and-writing-redlines.md'), baselineRule);

  // 6. .gitignore & README.md
  writeFileEnsure(path.join(targetRoot, '.gitignore'), '.DS_Store\n*.tmp\n.rebuild-*.tmp\n');

  const readme = `# ${title}

${subtitle}

- **Book ID**: \`${bookId}\`
- **Theme Preset**: \`${themeId}\`（${THEMES[themeId].name}）
- **Engine Version**: \`${ENGINE_VERSION}\`（独立自包含，零外部 Skill 路径依赖）

## 构建与校验

\`\`\`bash
# 同时构建本地写作版（index.html）与纯净分享版（dist/index.html）
node rebuild.mjs --target all
\`\`\`

## 阅读快捷键

- \`Ctrl+B\` / \`⌘B\`：收起 / 展开左侧目录
- \`/\` 或 \`⌘K\`：聚焦全局搜索
- \`+\` / \`-\` / \`0\`：6 档字号放大 / 缩小 / 重置（85%–126%）
- \`Shift+D\`：切换浅色 / 暗色主题
- \`[\` / \`]\`：上一篇 / 下一篇
- \`?\`：查看完整快捷键面板
`;
  writeFileEnsure(path.join(targetRoot, 'README.md'), readme);

  const built = [];
  if (options.build) {
    const { buildTarget } = await import(path.join(targetRoot, 'source/engine/build.mjs'));
    built.push(buildTarget(targetRoot, { target: 'dev' }));
    built.push(buildTarget(targetRoot, { target: 'publish' }));
  }

  return {
    ok: true,
    targetRoot,
    bookId,
    title,
    theme: themeId,
    engineVersion: ENGINE_VERSION,
    withQuiz: Boolean(options.withQuiz),
    built
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  try {
    const opts = parseArgs(process.argv.slice(2));
    if (opts.help) {
      printHelp();
      process.exit(0);
    }
    if (opts.listThemes) {
      const list = Object.values(THEMES);
      if (opts.json) {
        console.log(JSON.stringify({ ok: true, engineVersion: ENGINE_VERSION, count: list.length, themes: list }, null, 2));
      } else {
        console.log(`Available Web Knowledge themes (${list.length}) — Engine v${ENGINE_VERSION}:\n`);
        for (const t of list) {
          console.log(`- ${t.id} (${t.name})\n  ${t.summary}\n  适用：${t.bestFor}\n`);
        }
      }
      process.exit(0);
    }
    const result = await initBook(opts);
    if (opts.json) {
      console.log(JSON.stringify(result, null, 2));
    } else {
      console.log(`Initialized Web Knowledge book at ${result.targetRoot}`);
      console.log(`  bookId: ${result.bookId} | theme: ${result.theme} | engine: v${result.engineVersion}`);
      if (!opts.build) console.log('  Next: cd <dir> && node rebuild.mjs --target all');
    }
  } catch (err) {
    console.error(`[init-book] ${err.message}`);
    process.exit(1);
  }
}
