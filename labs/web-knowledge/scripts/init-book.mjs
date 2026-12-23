#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { extractBookStyle, findStyle, listStyles, normalizeStyleRecipe } from './styles.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SKILL_ROOT = path.resolve(__dirname, '..');
const ENGINE_VERSION = '0.5.0';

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
    '  node scripts/init-book.mjs --list-styles [--ops-root <dir>] [--json]',
    '  node scripts/init-book.mjs <target-dir> [options]',
    '',
    'Options:',
    '  --theme <id>           Theme template: jacky-blog-book (default) | oil-book-paper',
    '  --p, --style <ref>     Inherit a frozen Writing Style Profile by WKP-<8> code or slug (MJ --p style)',
    '  --from-book <ref>      Inherit portable style & recipe from a past book (project key, bookId, or dir)',
    '  --rev <git-rev>        Optional Git commit/tag/ref to read when using --from-book',
    '  --include-unclassified Include legacy source rules without styleScope (opt-in; skipped by default)',
    '  --ops-root <dir>       Optional explicit web-knowledge-ops root for resolving styles/projects',
    '  --book-id <id>         Stable bookId (default: book.<dir-basename>)',
    '  --title <text>         Book title',
    '  --subtitle <text>      Book subtitle',
    '  --with-quiz            Include starter self-test quiz + AI grading Q&A page',
    '  --no-quiz              Omit starter self-test page even if inherited style recommends it',
    '  --with-faq             Include starter interactive FAQ accordion page',
    '  --no-faq               Omit starter FAQ page even if inherited style recommends it',
    '  --build                Immediately build dev (index.html) and publish (dist/index.html)',
    '  --force                Allow writing into a non-empty target directory',
    '  --json                 Output machine-readable JSON result',
    '  --help, -h             Show help'
  ].join('\n'));
}

function parseArgs(argv) {
  const opts = {
    targetDir: null,
    theme: null,
    style: null,
    fromBook: null,
    rev: null,
    includeUnclassified: false,
    opsRoot: null,
    bookId: null,
    title: '未命名交互知识书',
    subtitle: '独立单文件离线交互知识书',
    withQuiz: null,
    withFaq: null,
    build: false,
    force: false,
    json: false,
    listThemes: false,
    listStyles: false,
    help: false
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--help' || a === '-h') opts.help = true;
    else if (a === '--list-themes') opts.listThemes = true;
    else if (a === '--list-styles') opts.listStyles = true;
    else if (a === '--with-quiz') opts.withQuiz = true;
    else if (a === '--no-quiz') opts.withQuiz = false;
    else if (a === '--with-faq') opts.withFaq = true;
    else if (a === '--no-faq') opts.withFaq = false;
    else if (a === '--build') opts.build = true;
    else if (a === '--force') opts.force = true;
    else if (a === '--include-unclassified') opts.includeUnclassified = true;
    else if (a === '--json') opts.json = true;
    else if (a === '--theme' && argv[i + 1]) opts.theme = argv[++i];
    else if ((a === '--style' || a === '--p') && argv[i + 1]) opts.style = argv[++i];
    else if (a === '--from-book' && argv[i + 1]) opts.fromBook = argv[++i];
    else if (a === '--rev' && argv[i + 1]) opts.rev = argv[++i];
    else if (a === '--ops-root' && argv[i + 1]) opts.opsRoot = argv[++i];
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

function sanitizeFileSlug(raw) {
  return String(raw || 'rule')
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'rule';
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

function buildFaqPageBlock() {
  return `,
      {
        id: 'page.faq',
        group: '常见问题',
        title: 'FAQ：高频追问与边界答疑',
        sections: [
          { id: 'sec.faq-main', title: '常见问题与定位答疑', searchText: 'FAQ 常见问题 追问 答疑 对比 边界' }
        ],
        render: function () {
          return (
            '<section data-wk-content="sec.faq-main">' +
              '<div class="bk-eyebrow">FAQ · 常见问题答疑</div>' +
              '<h1 class="bk-h1">高频追问与边界答疑</h1>' +
              '<p class="bk-lead">把读者最容易卡住的定位对比、使用边界和常见误区收在这里——支持关键词检索、按主题筛选和一键复制追问给 AI。</p>' +
              '<div class="bk-lab" id="labFaq" data-wk-widget="widget.faq-accordion">' +
                '<div class="bk-lab-head">' +
                  '<div class="bk-lab-title"><span class="bk-lab-badge">FAQ</span>交互式常见问题检索</div>' +
                  '<div class="wk-faq-head-actions"><span id="faqCount" style="font-size:12px;color:var(--text-3);"></span><button type="button" class="bk-open-btn" id="faqToggleAll">展开全部</button></div>' +
                '</div>' +
                '<div class="bk-lab-body">' +
                  '<div class="bk-gloss-bar">' +
                    '<input type="search" id="faqSearch" class="bk-gloss-input" placeholder="搜索问题或关键词…" />' +
                    '<div class="wk-pill-tabs" id="faqCatTabs"></div>' +
                  '</div>' +
                  '<div class="wk-acc-list" id="faqListHost"></div>' +
                '</div>' +
              '</div>' +
            '</section>'
          );
        }
      }`;
}

function buildQuizPageBlock() {
  return `,
      {
        id: 'page.quiz',
        group: '检验与内化',
        title: '考题与答疑：选择题与开放问答',
        sections: [
          { id: 'sec.quiz-main', title: '考题自测与 AI 答疑导出', searchText: '考题 自测 选择题 开放问答 AI 点评 答疑' }
        ],
        render: function () {
          return (
            '<section data-wk-content="sec.quiz-main">' +
              '<div class="bk-eyebrow">SELF-TEST · 考题与答疑</div>' +
              '<h1 class="bk-h1">考题自测与 AI 点评答疑</h1>' +
              '<p class="bk-lead">选择题实时判分并支持回看对应正文小节；开放问答写下思路后，可一键复制给任意 AI 逐题点评答疑。</p>' +
              '<div class="bk-lab" id="labSelfTest" data-wk-widget="widget.self-test">' +
                '<div class="bk-lab-head">' +
                  '<div class="bk-lab-title"><span class="bk-lab-badge">QUIZ</span>核心概念掌握度检测</div>' +
                  '<div style="display:flex;gap:8px;flex-wrap:wrap;"><button type="button" class="bk-open-btn" id="quizFilterWrong">只看错题</button><button type="button" class="bk-open-btn" id="quizResetMc">重置选择题</button></div>' +
                '</div>' +
                '<div class="bk-lab-body">' +
                  '<div class="bk-quiz-toolbar"><span id="quizScore"></span></div>' +
                  '<div id="quizMcHost"></div>' +
                  '<h3 class="bk-h3">开放问答题（支持一键复制给 AI 点评答疑）</h3>' +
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
      }`;
}

export async function initBook(options) {
  if (options.style && options.fromBook) {
    throw new Error('Pass either --style/--p or --from-book, not both at the same time.');
  }
  if (options.rev && !options.fromBook) {
    throw new Error('--rev can only be used together with --from-book.');
  }
  if (!options.targetDir) {
    throw new Error('Missing <target-dir>. Run with --help for usage.');
  }

  let resolvedStyle = null;
  let resolvedSourceBook = null;
  if (options.style) {
    resolvedStyle = findStyle(options.style, { opsRoot: options.opsRoot });
  } else if (options.fromBook) {
    resolvedSourceBook = extractBookStyle(options.fromBook, { opsRoot: options.opsRoot, rev: options.rev || null });
  }

  const themeId = options.theme
    || resolvedStyle?.defaultTheme
    || resolvedSourceBook?.styleRecipe?.defaultTheme
    || resolvedSourceBook?.themePreset
    || 'jacky-blog-book';

  if (!Object.prototype.hasOwnProperty.call(THEMES, themeId)) {
    throw new Error(`Unknown theme "${themeId}". Available themes: ${Object.keys(THEMES).join(', ')}`);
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
  const inheritedAt = new Date().toISOString().slice(0, 10);

  let styleOrigin;
  if (resolvedStyle) {
    styleOrigin = {
      mode: 'style',
      styleId: resolvedStyle.styleId,
      styleSlug: resolvedStyle.slug,
      styleVersion: resolvedStyle.version,
      ...(resolvedStyle.contentHash ? { styleContentHash: resolvedStyle.contentHash } : {}),
      inheritedAt
    };
  } else if (resolvedSourceBook) {
    styleOrigin = {
      mode: 'book',
      ...(resolvedSourceBook.sourceProject ? { sourceProject: resolvedSourceBook.sourceProject } : {}),
      sourceBookId: resolvedSourceBook.bookId,
      sourceBookVersion: resolvedSourceBook.version,
      sourceMode: resolvedSourceBook.sourceMode,
      ...(resolvedSourceBook.sourceGitRev ? { sourceGitRev: resolvedSourceBook.sourceGitRev } : {}),
      ...(resolvedSourceBook.workingTreeDirty === true ? { sourceWorkingTreeDirty: true } : {}),
      inheritedAt
    };
  } else {
    styleOrigin = {
      mode: 'default',
      inheritedAt
    };
  }

  const baseModules = resolvedStyle?.recommendedModules
    || resolvedSourceBook?.styleRecipe?.recommendedModules
    || resolvedSourceBook?.detectedModules
    || ['glossary', 'memory-snapshot'];
  const styleRecMods = new Set(baseModules);
  const includeQuiz = options.withQuiz !== null && options.withQuiz !== undefined
    ? Boolean(options.withQuiz)
    : Boolean((resolvedStyle || resolvedSourceBook) && styleRecMods.has('self-test'));
  const includeFaq = options.withFaq !== null && options.withFaq !== undefined
    ? Boolean(options.withFaq)
    : Boolean((resolvedStyle || resolvedSourceBook) && styleRecMods.has('faq'));

  const resolvedModules = [...baseModules].filter((m) => (m !== 'faq' || includeFaq) && (m !== 'self-test' || includeQuiz));
  if (includeFaq && !resolvedModules.includes('faq')) resolvedModules.push('faq');
  if (includeQuiz && !resolvedModules.includes('self-test')) resolvedModules.push('self-test');

  const styleRecipe = resolvedStyle
    ? normalizeStyleRecipe({
        defaultTheme: themeId,
        recommendedModules: resolvedModules,
        recommendedComponents: resolvedStyle.recommendedComponents,
        visualPolicy: resolvedStyle.visualPolicy,
        referenceSkills: resolvedStyle.referenceSkills
      }, themeId)
    : resolvedSourceBook
      ? normalizeStyleRecipe({
          defaultTheme: themeId,
          recommendedModules: resolvedModules,
          recommendedComponents: resolvedSourceBook.styleRecipe.recommendedComponents,
          visualPolicy: resolvedSourceBook.styleRecipe.visualPolicy,
          referenceSkills: resolvedSourceBook.styleRecipe.referenceSkills
        }, themeId)
      : normalizeStyleRecipe({
          defaultTheme: themeId,
          recommendedModules: resolvedModules,
          recommendedComponents: [],
          visualPolicy: { forbidCodeFallbackDiagrams: true },
          referenceSkills: []
        }, themeId);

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

  // 1b. Copy bundled theme fallback hero covers (keeps generated book 100% self-contained)
  const themeHeroesDir = path.join(themeDir, 'heroes');
  const starterAssets = [];
  if (fs.existsSync(themeHeroesDir)) {
    const heroFiles = fs.readdirSync(themeHeroesDir)
      .filter((name) => /\.(?:webp|jpe?g|png)$/iu.test(name))
      .sort();
    for (const fileName of heroFiles) {
      copyEnsure(path.join(themeHeroesDir, fileName), path.join(targetRoot, 'assets/heroes', fileName));
      const assetId = path.basename(fileName, path.extname(fileName));
      starterAssets.push({ id: assetId, path: `assets/heroes/${fileName}` });
    }
  }

  // 2. Book-owned shell, theme tokens & starter extension script
  const shellRaw = fs.readFileSync(path.join(themeDir, 'shell.html'), 'utf8');
  const pageTotal = 2 + (includeFaq ? 1 : 0) + (includeQuiz ? 1 : 0);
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
        faq: { pageId: 'page.faq', widgetId: 'widget.faq-accordion' },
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
    styleOrigin,
    styleRecipe,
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
    assets: starterAssets,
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

  const faqPageBlock = includeFaq ? buildFaqPageBlock() : '';
  const quizPageBlock = includeQuiz ? buildQuizPageBlock() : '';

  const contentJs = `(function () {
  'use strict';

  function term(key, label) {
    return '<span class="bk-term" data-term="' + key + '">' + (label || key) + '</span>';
  }

  var GLOSSARY = {
    'Web Knowledge': '独立 Git 管理的离线单文件交互知识书形态：本地写作版（dev）内置页边批注与回执闭环，分享版（publish）彻底剥离为纯净阅读成品。',
    '双目标构建': '同一套源码通过 node rebuild.mjs --target all 同时产出本地写作版 index.html 与纯净分享版 dist/index.html。',
    '风格码（WKP）': '类似 Midjourney --p 的不可变风格快照码：WKP-xxxxxxxx 经 draft → seal 冻结签发，可跨书稳定继承与按血缘演化。'
  };

  window.BK_BOOK_DATA = {
    glossary: GLOSSARY,
    glossaryCategories: {
      'Web Knowledge': '基础架构',
      '双目标构建': '构建与发布',
      '风格码（WKP）': '风格沉淀'
    },
    faq: {
      categories: ['定位与边界', '写作与构建'],
      items: [
        {
          id: 'faq-1',
          category: '定位与边界',
          q: '这本交互知识书和普通静态文档有什么区别？',
          a: '它把离线单文件 HTML、可交互体验积木、原地划词批注闭环与书内记忆规则合为一体：写作期用 dev 版边读边改，分享时用 publish 版一键剥离所有开发态工具。',
          sourceRef: { pageId: 'page.intro', contentId: 'sec.intro-start', label: '回看导读开篇' }
        },
        {
          id: 'faq-2',
          category: '写作与构建',
          q: '如何把本书打磨出来的写作风格沉淀给下一本书复用？',
          a: '完成多轮批注迭代后，先运行 styles.mjs draft --from-book <项目名> 生成可审阅草稿，清理旧书题材并补齐金标准语感样本，再运行 styles.mjs seal 冻结签发不可变 WKP-xxxxxxxx 风格码，下本书传 --p 即可精确继承。'
        }
      ]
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
          exp: 'publish 产物会彻底剥离批注工作台、私有回执与开发态脚本，只保留纯净离线阅读体验。',
          sourceRef: { pageId: 'page.intro', contentId: 'sec.intro-start', label: '回看双目标构建说明' }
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
          { id: 'sec.intro-start', title: '开篇与阅读方式', searchText: '导读 阅读 快捷键 字号 模板 Web Knowledge 双目标构建 风格码' }
        ],
        render: function () {
          return (
            '<section data-wk-content="sec.intro-start">' +
              '<div class="bk-eyebrow">OVERVIEW · 模板起步页' + ${escapeJsStr(styleOrigin.styleId ? (' · ' + styleOrigin.styleId) : '')} + '</div>' +
              '<h1 class="bk-h1">' + ${escapeJsStr(title)} + '</h1>' +
              '<p class="bk-lead">' + ${escapeJsStr(subtitle)} + '。本书基于 ' + term('Web Knowledge') + ' 的 <code>' + ${escapeJsStr(themeId)} + '</code> 模板构建，支持 ' + term('双目标构建') + '、' + term('风格码（WKP）') + ' 与原地批注闭环。</p>' +
              '<div class="bk-callout info">' +
                '<div class="bk-callout-title">内置阅读快捷键一览</div>' +
                '<p class="bk-p" style="margin:0;">按 <code>Ctrl+B</code> / <code>⌘B</code> 收起或展开目录，按 <code>+</code> / <code>-</code> / <code>0</code> 调节 6 档字号，按 <code>/</code> 或 <code>⌘K</code> 全局搜索，按 <code>Shift+D</code> 切换浅暗色，按 <code>?</code> 打开完整快捷键面板。</p>' +
              '</div>' +
              '<div class="bk-grid-2">' +
                '<div class="bk-card wk-spotlight"><div class="bk-card-kicker">COMPONENT 01</div><h4>触感微交互与积木库</h4><p>内置 FAQ 手风琴、考题答疑、轻量产品演示台、多场景切换、翻面卡、时间线步进器与决策树，浅暗色自动适配。</p></div>' +
                '<div class="bk-card wk-spotlight"><div class="bk-card-kicker">COMPONENT 02</div><h4>页边批注与零丢字保护</h4><p>本地 <code>dev</code> 版支持划词高亮沉淀到页边、单卡折叠、回收站撤销恢复与未保存草稿保护，<code>publish</code> 版零残留。</p></div>' +
              '</div>' +
            '</section>'
          );
        }
      }${faqPageBlock}${quizPageBlock},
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
                    '<div class="wk-pill-tabs">' +
                      '<button type="button" class="bk-seg-btn active" data-gloss-cat="all">全部</button>' +
                      '<button type="button" class="bk-seg-btn" data-gloss-cat="基础架构">基础架构</button>' +
                      '<button type="button" class="bk-seg-btn" data-gloss-cat="构建与发布">构建与发布</button>' +
                      '<button type="button" class="bk-seg-btn" data-gloss-cat="风格沉淀">风格沉淀</button>' +
                    '</div>' +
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

  // 5. References index & baseline/inherited writing style rules
  const indexEntries = [];
  const inheritedRuleIds = [];
  const warnings = [];
  const skippedRules = { bookOnly: [], unclassified: [] };

  const writeBaselinePortableRule = () => {
    const baselineRule = `# 界面图标与写作红线

\`\`\`kb-record
${JSON.stringify({
      protocolVersion: 1,
      id: 'rule.ui-and-writing-redlines',
      kind: 'writing-style',
      styleScope: 'portable',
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
    indexEntries.push({
      id: 'rule.ui-and-writing-redlines',
      path: 'rules/ui-and-writing-redlines.md',
      groupIds: ['group.writing-style'],
      summary: '严禁使用 Unicode 符号或 Emoji 充当 UI 图标，一律使用内联 Lucide 专业矢量图标库；保持问题先行、图文一一对应与克制有效的交互设计。',
      readWhen: ['新增页面、编写交互组件、绘制配图或修订本书时']
    });
    inheritedRuleIds.push('rule.ui-and-writing-redlines');
  };

  if (resolvedStyle) {
    const styleRuleId = 'rule.inherited-style-profile';
    const styleRuleRel = 'rules/inherited-style-profile.md';
    const styleRuleRecord = {
      protocolVersion: 1,
      id: styleRuleId,
      kind: 'writing-style',
      styleScope: 'portable',
      visibility: 'shareable',
      evidence: { status: 'documented', lastVerified: null },
      display: {
        title: `继承写作风格：${resolvedStyle.title} (${resolvedStyle.styleId})`,
        summary: `继承自不可变风格快照 ${resolvedStyle.styleId}（${resolvedStyle.slug} v${resolvedStyle.version}）：含表述口吻、叙事推进、配图密度与工具链绑定、交互偏好及金标准语感样本。`
      }
    };
    const styleRuleDoc = [
      `# 继承写作风格：${resolvedStyle.title}`,
      '',
      `> 继承来源：\`${resolvedStyle.styleId}\`（\`${resolvedStyle.slug}\` v${resolvedStyle.version}，scope: ${resolvedStyle.scope}）。本文件为本书可跨书复用的风格副本（\`styleScope: "portable"\`），后续本书专属题材要求请另建 \`styleScope: "book-only"\` 规则，不要混写进本文件；修订也不会反向修改源 \`WKP-\` 快照。`,
      '',
      '```kb-record',
      JSON.stringify(styleRuleRecord, null, 2),
      '```',
      '',
      resolvedStyle.markdownBody,
      ''
    ].join('\n');
    writeFileEnsure(path.join(targetRoot, 'references', styleRuleRel), styleRuleDoc);
    indexEntries.push({
      id: styleRuleId,
      path: styleRuleRel,
      groupIds: ['group.writing-style'],
      summary: styleRuleRecord.display.summary,
      readWhen: ['构思大纲、撰写正文、规划配图、设计交互组件或按批注修订本书时']
    });
    inheritedRuleIds.push(styleRuleId);
  } else if (resolvedSourceBook) {
    skippedRules.bookOnly = resolvedSourceBook.bookOnlyRules.map((r) => r.id);
    if (!options.includeUnclassified && resolvedSourceBook.unclassifiedRules.length > 0) {
      skippedRules.unclassified = resolvedSourceBook.unclassifiedRules.map((r) => r.id);
      warnings.push(
        `源书 ${resolvedSourceBook.bookId} 含 ${resolvedSourceBook.unclassifiedRules.length} 条未标注 styleScope 的旧版规则（${skippedRules.unclassified.join(', ')}），已默认跳过以防旧书题材/章节要求串入新书。如需提炼其通用风格，请先运行 styles.mjs draft --from-book <源书> 去题材化并 seal 成不可变 WKP- 风格码。`
      );
    }

    const rulesToCopy = options.includeUnclassified
      ? [...resolvedSourceBook.portableRules, ...resolvedSourceBook.unclassifiedRules]
      : [...resolvedSourceBook.portableRules];

    if (rulesToCopy.length > 0) {
      const usedFiles = new Set();
      for (const srcRule of rulesToCopy) {
        let base = sanitizeFileSlug(srcRule.id.replace(/^rule\./, ''));
        let rel = `rules/${base}.md`;
        let n = 2;
        while (usedFiles.has(rel)) {
          rel = `rules/${base}-${n++}.md`;
        }
        usedFiles.add(rel);
        const record = {
          protocolVersion: 1,
          id: srcRule.id,
          kind: srcRule.kind || 'writing-style',
          ...(srcRule.styleScope === 'portable' ? { styleScope: 'portable' } : {}),
          visibility: 'shareable',
          evidence: { status: 'documented', lastVerified: null },
          display: {
            title: srcRule.title,
            summary: srcRule.summary
          }
        };
        const revLabel = resolvedSourceBook.sourceGitRev
          ? `（${resolvedSourceBook.sourceMode} · commit \`${resolvedSourceBook.sourceGitRev.slice(0, 12)}\`）`
          : `（${resolvedSourceBook.sourceMode}）`;
        const doc = [
          `# ${srcRule.title}`,
          '',
          `> 继承自历史知识书 \`${resolvedSourceBook.bookId}@${resolvedSourceBook.version}\`${revLabel}。本书专属题材要求请另建 \`styleScope: "book-only"\` 规则，避免污染跨书风格层。`,
          '',
          '```kb-record',
          JSON.stringify(record, null, 2),
          '```',
          '',
          srcRule.markdownBody,
          ''
        ].join('\n');
        writeFileEnsure(path.join(targetRoot, 'references', rel), doc);
        indexEntries.push({
          id: srcRule.id,
          path: rel,
          groupIds: ['group.writing-style'],
          summary: srcRule.summary,
          readWhen: srcRule.readWhen.length ? srcRule.readWhen : ['撰写正文、绘制配图或修订本书时']
        });
        inheritedRuleIds.push(srcRule.id);
      }
    } else {
      writeBaselinePortableRule();
    }
  } else {
    writeBaselinePortableRule();
  }

  const refIndex = `# 本书权威记忆与规则索引

本文件登记《${title}》的权威规则与反馈消费回执。

\`\`\`kb-index
${JSON.stringify({
    protocolVersion: 1,
    bookId,
    title,
    version: 'v1.0',
    bookTypes: ['interactive-book'],
    styleOrigin,
    groups: [
      {
        id: 'group.writing-style',
        parentId: null,
        visibility: 'shareable',
        display: { title: '本书写作与界面红线' }
      }
    ],
    entries: indexEntries,
    migrations: []
  }, null, 2)}
\`\`\`
`;
  writeFileEnsure(path.join(targetRoot, 'references/index.md'), refIndex);

  // 6. .gitignore & README.md
  writeFileEnsure(path.join(targetRoot, '.gitignore'), '.DS_Store\n*.tmp\n.rebuild-*.tmp\n');

  const styleOriginText = styleOrigin.mode === 'style'
    ? `不可变风格码 \`${styleOrigin.styleId}\`（${styleOrigin.styleSlug} v${styleOrigin.styleVersion}）`
    : styleOrigin.mode === 'book'
      ? `历史书 \`${styleOrigin.sourceBookId}@${styleOrigin.sourceBookVersion}\`${styleOrigin.sourceGitRev ? `（${styleOrigin.sourceMode} · \`${styleOrigin.sourceGitRev.slice(0, 12)}\`）` : `（${styleOrigin.sourceMode}）`}`
      : '默认基线';

  const readme = `# ${title}

${subtitle}

- **Book ID**: \`${bookId}\`
- **Style Origin**: ${styleOriginText}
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
    styleOrigin,
    styleRecipe,
    inheritedRuleIds,
    skippedRules,
    warnings,
    title,
    theme: themeId,
    engineVersion: ENGINE_VERSION,
    withFaq: includeFaq,
    withQuiz: includeQuiz,
    built
  };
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
    if (opts.listStyles) {
      const styles = listStyles({ opsRoot: opts.opsRoot });
      if (opts.json) {
        console.log(JSON.stringify({ ok: true, count: styles.length, styles }, null, 2));
      } else {
        console.log(`Available Writing Style Profiles (${styles.length}):\n`);
        for (const s of styles) {
          console.log(`- ${s.styleId}  [${s.scope}]  slug=${s.slug}  v${s.version}  theme=${s.defaultTheme}\n  ${s.title}\n`);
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
      console.log(`  styleOrigin: ${JSON.stringify(result.styleOrigin)}`);
      if (result.warnings?.length) {
        for (const w of result.warnings) console.warn(`  Warning: ${w}`);
      }
      if (!opts.build) console.log('  Next: cd <dir> && node rebuild.mjs --target all');
    }
  } catch (err) {
    console.error(`[init-book] ${err.message}`);
    process.exit(1);
  }
}
