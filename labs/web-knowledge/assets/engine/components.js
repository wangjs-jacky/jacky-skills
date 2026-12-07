(function () {
  'use strict';

  // Web Knowledge Reusable Interactive Components Kit v0.4.0
  // Uses official Lucide SVG icons from window.WK.icon(...) — zero Unicode/emoji UI icons.
  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function icon(name) {
    return (window.WK && typeof window.WK.icon === 'function') ? window.WK.icon(name) : '';
  }

  function copyTextRobust(text, cb) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard.writeText(text).then(function () { cb(true); }, function () { fallback(); });
      return;
    }
    fallback();
    function fallback() {
      try {
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.style.cssText = 'position:fixed;top:-9999px;left:-9999px;';
        document.body.appendChild(ta);
        ta.select();
        var ok = document.execCommand('copy');
        document.body.removeChild(ta);
        cb(Boolean(ok));
      } catch (e) {
        cb(false);
      }
    }
  }

  function hydrateImages(root) {
    var images = (window.KB_ASSETS_INLINE && window.KB_ASSETS_INLINE.images) || {};
    root.querySelectorAll('img[data-bk-img]').forEach(function (img) {
      var id = img.getAttribute('data-bk-img');
      if (id && images[id]) img.src = images[id];
    });
  }

  function bindFigures(root) {
    root.querySelectorAll('[data-wk-figure]').forEach(function (figEl) {
      if (figEl._bkFigBound) return;
      figEl._bkFigBound = true;
      var key = figEl.getAttribute('data-wk-figure');
      var zoomBtn = figEl.querySelector('[data-action="zoom"]');
      var stage = figEl.querySelector('.bk-fig-stage');
      if (zoomBtn && !zoomBtn.querySelector('svg') && icon('zoom-in')) {
        zoomBtn.innerHTML = icon('zoom-in') + '<span>' + escHtml(zoomBtn.textContent.trim() || '放大查看') + '</span>';
      }
      if (stage) {
        stage.addEventListener('click', function (e) {
          if (document.body.classList.contains('wk-wb-annotating')) return;
          if (e.target.closest('.bk-fig-btn')) return;
          if (window.WK) window.WK.openFigure(key);
        });
      }
      if (zoomBtn) {
        zoomBtn.addEventListener('click', function (e) {
          e.stopPropagation();
          if (window.WK) window.WK.openFigure(key);
        });
      }
    });
  }

  function initGlossary(root, glossaryMap) {
    var glossary = glossaryMap || (window.BK_BOOK_DATA && window.BK_BOOK_DATA.glossary) || {};
    var pop = document.getElementById('wkGlossaryPop');
    var closeBtn = document.getElementById('wkGlossaryClose');
    if (closeBtn && !closeBtn._bkBound) {
      closeBtn._bkBound = true;
      closeBtn.addEventListener('click', function () { if (pop) pop.hidden = true; });
    }
    root.querySelectorAll('.bk-term[data-term]').forEach(function (el) {
      if (el._bkTermBound) return;
      el._bkTermBound = true;
      el.setAttribute('tabindex', '0');
      function open(ev) {
        ev.stopPropagation();
        var key = el.getAttribute('data-term');
        var def = glossary[key];
        if (!def || !pop) return;
        document.getElementById('wkGlossaryTerm').textContent = key;
        document.getElementById('wkGlossaryDef').textContent = def;
        var rect = el.getBoundingClientRect();
        pop.style.left = Math.max(16, Math.min(window.innerWidth - 356, rect.left)) + 'px';
        pop.style.top = Math.min(window.innerHeight - 180, rect.bottom + 8) + 'px';
        pop.hidden = false;
      }
      el.addEventListener('click', open);
      el.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(e); }
      });
    });
  }

  function initGlossaryExplorer(root, opts) {
    opts = opts || {};
    var box = root.querySelector(opts.selector || '#labGlossary');
    if (!box || box._bkBound) return;
    box._bkBound = true;

    var glossary = opts.glossary || (window.BK_BOOK_DATA && window.BK_BOOK_DATA.glossary) || {};
    var catMap = opts.categories || (window.BK_BOOK_DATA && window.BK_BOOK_DATA.glossaryCategories) || {};
    var defaultCat = opts.defaultCategory || '核心概念';
    var input = box.querySelector('#glossSearch');
    var catBtns = box.querySelectorAll('[data-gloss-cat]');
    var countEl = box.querySelector('#glossCount');
    var grid = box.querySelector('#glossGrid');
    var activeCat = 'all';
    var allKeys = Object.keys(glossary);

    function render() {
      var kw = (input ? input.value : '').trim().toLowerCase();
      catBtns.forEach(function (b) {
        b.classList.toggle('active', b.getAttribute('data-gloss-cat') === activeCat);
      });
      var filtered = allKeys.filter(function (k) {
        var cat = catMap[k] || defaultCat;
        if (activeCat !== 'all' && cat !== activeCat) return false;
        if (!kw) return true;
        return k.toLowerCase().indexOf(kw) >= 0 || String(glossary[k] || '').toLowerCase().indexOf(kw) >= 0;
      });
      if (countEl) countEl.textContent = '共显示 ' + filtered.length + ' / ' + allKeys.length + ' 条术语';
      if (!grid) return;
      if (!filtered.length) {
        grid.innerHTML = '<div class="bk-gloss-item" style="grid-column:1/-1;">未匹配到包含 “' + escHtml(kw) + '” 的术语。</div>';
        return;
      }
      grid.innerHTML = filtered.map(function (k) {
        var cat = catMap[k] || defaultCat;
        return '<div class="bk-gloss-item">' +
          '<strong>' + escHtml(k) + '<span class="bk-gloss-tag">' + escHtml(cat) + '</span></strong>' +
          '<span>' + escHtml(glossary[k]) + '</span>' +
        '</div>';
      }).join('');
    }

    if (input) input.addEventListener('input', render);
    catBtns.forEach(function (b) {
      b.addEventListener('click', function () { activeCat = b.getAttribute('data-gloss-cat') || 'all'; render(); });
    });
    render();

    if (window.WK && opts.pageId) {
      window.WK.registerWidget({
        id: opts.widgetId || 'widget.glossary-search',
        pageId: opts.pageId,
        stateVersion: 1,
        getState: function () { return { cat: activeCat, q: input ? input.value : '' }; },
        restoreState: function (payload) {
          if (payload) {
            if (payload.cat) activeCat = String(payload.cat);
            if (input && typeof payload.q === 'string') input.value = payload.q;
            render();
          }
          return Promise.resolve();
        }
      });
    }
  }

  function initSelfTest(root, opts) {
    opts = opts || {};
    var box = root.querySelector(opts.selector || '#labSelfTest');
    if (!box || box._bkBound) return;
    box._bkBound = true;

    var quizData = opts.quiz || (window.BK_BOOK_DATA && window.BK_BOOK_DATA.quiz) || {};
    var mcQuestions = Array.isArray(quizData.mc) ? quizData.mc : [];
    var openQuestions = Array.isArray(quizData.open) ? quizData.open : [];
    var mentorRole = quizData.mentorRole || '一位严谨又通俗的学科导师';

    var mcState = {};
    var oqState = {};
    var rubricOpen = {};

    var mcHost = box.querySelector('#quizMcHost');
    var oqHost = box.querySelector('#quizOqHost');
    var scoreEl = box.querySelector('#quizScore');
    var resetMcBtn = box.querySelector('#quizResetMc');
    var copyAllBtn = box.querySelector('#quizCopyAll');
    var copyAllMsg = box.querySelector('#quizCopyAllMsg');
    var fallbackWrap = box.querySelector('#quizFallbackWrap');
    var fallbackTa = box.querySelector('#quizFallbackTa');

    if (resetMcBtn && !resetMcBtn.querySelector('svg') && icon('rotate-ccw')) {
      resetMcBtn.innerHTML = icon('rotate-ccw') + '<span>重置选择题</span>';
    }
    if (copyAllBtn && !copyAllBtn.querySelector('svg') && icon('clipboard-copy')) {
      copyAllBtn.innerHTML = icon('clipboard-copy') + '<span>复制整份答卷给 AI 批改</span>';
    }

    function renderMc() {
      if (!mcHost) return;
      var answered = 0, correct = 0;
      mcHost.innerHTML = mcQuestions.map(function (item, idx) {
        var picked = mcState[item.id];
        var hasPick = typeof picked === 'number';
        if (hasPick) { answered++; if (picked === item.ans) correct++; }
        var optsHtml = item.opts.map(function (optText, oi) {
          var cls = 'bk-quiz-opt';
          if (hasPick) {
            if (oi === item.ans) cls += ' correct';
            else if (oi === picked) cls += ' wrong';
          }
          return '<button type="button" class="' + cls + '" data-mc="' + escHtml(item.id) + '" data-oi="' + oi + '">' + escHtml(optText) + '</button>';
        }).join('');
        var expHtml = '';
        if (hasPick) {
          var isRight = picked === item.ans;
          expHtml = '<div class="bk-quiz-exp ' + (isRight ? 'ok' : 'bad') + '">' +
            '<strong>' + icon(isRight ? 'circle-check' : 'triangle-alert') + ' ' + (isRight ? '回答正确：' : '回答有误：') + '</strong>' +
            escHtml(item.exp) + '</div>';
        }
        return '<div class="bk-quiz-card"><div class="bk-quiz-q"><span>Q' + (idx + 1) + '</span>' + escHtml(item.q) + '</div><div class="bk-quiz-opts">' + optsHtml + '</div>' + expHtml + '</div>';
      }).join('');

      if (scoreEl) scoreEl.innerHTML = '选择题进度：已答 <strong>' + answered + ' / ' + mcQuestions.length + '</strong> · 答对 <strong>' + correct + '</strong> 题';
      mcHost.querySelectorAll('[data-mc]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          mcState[btn.getAttribute('data-mc')] = Number(btn.getAttribute('data-oi'));
          renderMc();
        });
      });
    }

    function buildSingleOqPrompt(item) {
      var ans = (oqState[item.id] || '').trim() || '（我暂时还没写出完整回答，请先引导我一步步思考，再给出点评）';
      return [
        '请你扮演' + mentorRole + '，结合下面的题目与参考要点点评我的作答：指出答对的核心、遗漏或偏差，并给出 0~10 分评分与一句话提炼建议。',
        '', '### 题目：' + item.title, item.prompt,
        '', '### 我的回答：', ans,
        '', '### 参考评分要点：', item.rubric
      ].join('\n');
    }

    function buildFullExamPrompt() {
      var lines = ['请你扮演' + mentorRole + '，批改这份自测答卷：先对选择题错题做一句点拨，再逐题点评开放问答题，最后给出整体掌握度评估。', ''];
      var wrongList = [], rightCount = 0, answeredCount = 0;
      mcQuestions.forEach(function (item, idx) {
        if (typeof mcState[item.id] === 'number') {
          answeredCount++;
          if (mcState[item.id] === item.ans) rightCount++;
          else wrongList.push('Q' + (idx + 1) + '：' + item.q + '\n- 我选了：' + item.opts[mcState[item.id]] + '\n- 正确答案：' + item.opts[item.ans]);
        }
      });
      lines.push('## 一、选择题（已答 ' + answeredCount + '/' + mcQuestions.length + '，答对 ' + rightCount + ' 题）');
      if (wrongList.length) lines.push(wrongList.join('\n\n'));
      else if (answeredCount > 0) lines.push('已作答选择题全部正确。');
      lines.push('', '## 二、开放问答题');
      openQuestions.forEach(function (item) {
        lines.push('### ' + item.title, '**题目**：' + item.prompt, '**我的回答**：' + ((oqState[item.id] || '').trim() || '（未作答）'), '**参考要点**：' + item.rubric, '');
      });
      return lines.join('\n');
    }

    function renderOq() {
      if (!oqHost) return;
      oqHost.innerHTML = openQuestions.map(function (item) {
        var val = oqState[item.id] || '';
        var isRubric = Boolean(rubricOpen[item.id]);
        return '<div class="bk-open-card" data-oq-card="' + escHtml(item.id) + '">' +
          '<div class="bk-quiz-q"><span>开放问答</span>' + escHtml(item.title) + '</div>' +
          '<p class="bk-p" style="margin-bottom:10px;font-size:13.8px;">' + escHtml(item.prompt) + '</p>' +
          '<textarea class="bk-open-textarea" data-oq-input="' + escHtml(item.id) + '" placeholder="写下你的思路（哪怕只写关键词，也可以复制给 AI 点评和补全）…">' + escHtml(val) + '</textarea>' +
          '<div class="bk-open-actions">' +
            '<button type="button" class="bk-open-btn primary" data-oq-copy="' + escHtml(item.id) + '">' + icon('clipboard-copy') + '<span>复制本题 + 我的回答给 AI 点评</span></button>' +
            '<button type="button" class="bk-open-btn" data-oq-rubric="' + escHtml(item.id) + '">' + icon(isRubric ? 'chevron-up' : 'chevron-down') + '<span>' + (isRubric ? '收起参考要点' : '查看参考要点') + '</span></button>' +
            '<span class="bk-copy-feedback" data-oq-msg="' + escHtml(item.id) + '"></span>' +
          '</div>' +
          (isRubric ? '<div class="bk-open-rubric">' + escHtml(item.rubric) + '</div>' : '') +
        '</div>';
      }).join('');

      oqHost.querySelectorAll('[data-oq-input]').forEach(function (ta) {
        ta.addEventListener('input', function () { oqState[ta.getAttribute('data-oq-input')] = ta.value; });
      });
      oqHost.querySelectorAll('[data-oq-rubric]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var id = btn.getAttribute('data-oq-rubric');
          rubricOpen[id] = !rubricOpen[id];
          renderOq();
        });
      });
      oqHost.querySelectorAll('[data-oq-copy]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var id = btn.getAttribute('data-oq-copy');
          var item = openQuestions.find(function (x) { return x.id === id; });
          if (!item) return;
          var text = buildSingleOqPrompt(item);
          var msgEl = oqHost.querySelector('[data-oq-msg="' + id + '"]');
          copyTextRobust(text, function (ok) {
            if (msgEl) msgEl.textContent = ok ? '已复制，直接粘贴发给 AI 即可点评' : '已生成下方可复制文本';
            if (fallbackWrap && fallbackTa) { fallbackTa.value = text; fallbackWrap.hidden = false; }
          });
        });
      });
    }

    if (resetMcBtn) resetMcBtn.addEventListener('click', function () { mcState = {}; renderMc(); });
    if (copyAllBtn) {
      copyAllBtn.addEventListener('click', function () {
        var text = buildFullExamPrompt();
        copyTextRobust(text, function (ok) {
          if (copyAllMsg) copyAllMsg.textContent = ok ? '整份答卷已复制，直接粘贴发给 AI 即可批改' : '已生成下方可复制文本';
          if (fallbackWrap && fallbackTa) { fallbackTa.value = text; fallbackWrap.hidden = false; }
        });
      });
    }

    renderMc();
    renderOq();

    if (window.WK && opts.pageId) {
      window.WK.registerWidget({
        id: opts.widgetId || 'widget.self-test',
        pageId: opts.pageId,
        stateVersion: 1,
        getState: function () { return { mc: mcState, oq: oqState }; },
        restoreState: function (payload) {
          if (payload) {
            if (payload.mc && typeof payload.mc === 'object') mcState = payload.mc;
            if (payload.oq && typeof payload.oq === 'object') oqState = payload.oq;
            renderMc(); renderOq();
          }
          return Promise.resolve();
        }
      });
    }
  }

  function renderMemorySnapshot(root, selector) {
    var host = root.querySelector(selector || '#bkMemoryHost');
    if (!host || host._bkBound) return;
    host._bkBound = true;
    var snap = window.KB_MEMORY_SNAPSHOT;
    if (!snap || !Array.isArray(snap.entries) || !snap.entries.length) {
      host.innerHTML = '<p class="bk-p">当前快照暂无公开规则条目。</p>';
      return;
    }
    var groupMap = {};
    (snap.groups || []).forEach(function (g) {
      groupMap[g.id] = g.display && g.display.title ? g.display.title : g.id;
    });
    host.innerHTML = '<div class="bk-mem-grid">' + snap.entries.map(function (entry) {
      var gNames = (entry.groupIds || []).map(function (gid) { return groupMap[gid] || gid; }).join(' · ');
      return '<div class="bk-mem-card">' +
        '<div class="bk-mem-meta"><span>' + escHtml(gNames || entry.kind) + '</span><code>' + escHtml(entry.id) + '</code></div>' +
        '<h4>' + escHtml((entry.display && entry.display.title) || entry.id) + '</h4>' +
        '<p>' + escHtml((entry.display && entry.display.summary) || '') + '</p>' +
      '</div>';
    }).join('') + '</div>';
  }

  function enhancePage(root, opts) {
    opts = opts || {};
    hydrateImages(root);
    bindFigures(root);
    initGlossary(root, opts.glossary);
    initGlossaryExplorer(root, opts.glossaryExplorer || {});
    initSelfTest(root, opts.selfTest || {});
    renderMemorySnapshot(root, opts.memorySelector);
  }

  window.WK_COMPONENTS = {
    version: '0.4.0',
    hydrateImages: hydrateImages,
    bindFigures: bindFigures,
    initGlossary: initGlossary,
    initGlossaryExplorer: initGlossaryExplorer,
    initSelfTest: initSelfTest,
    renderMemorySnapshot: renderMemorySnapshot,
    enhancePage: enhancePage,
    copyText: copyTextRobust
  };
})();
