(function () {
  'use strict';

  // Web Knowledge Reusable Interactive Components Kit v0.5.0
  // Uses official Lucide SVG icons from window.WK.icon(...) with local fallback — zero Unicode/emoji UI icons.
  var FALLBACK_ICONS = {
    'chevron-down': '<path d="m6 9 6 6 6-6"/>',
    'chevron-up': '<path d="m18 15-6-6-6 6"/>',
    'clipboard-copy': '<rect width="8" height="4" x="8" y="2" rx="1" ry="1"/><path d="M8 4H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/><path d="M16 4h2a2 2 0 0 1 2 2v4"/><path d="M21 14H11"/><path d="m15 10-4 4 4 4"/>',
    'circle-check': '<circle cx="12" cy="12" r="10"/><path d="m16 9-5.5 5.5L8 12"/>',
    'triangle-alert': '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
    'rotate-ccw': '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
    'zoom-in': '<circle cx="11" cy="11" r="8"/><line x1="21" x2="16.65" y1="21" y2="16.65"/><line x1="11" x2="11" y1="8" y2="14"/><line x1="8" x2="14" y1="11" y2="11"/>',
    'paperclip': '<path d="m16 6-8.414 8.586a2 2 0 0 0 2.829 2.829l8.414-8.586a4 4 0 1 0-5.657-5.657l-8.379 8.551a6 6 0 1 0 8.485 8.485l8.379-8.551"/>',
    'book-open': '<path d="M12 7v14"/><path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z"/>',
    'arrow-left': '<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>',
    'arrow-right': '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
    'arrow-left-right': '<path d="M8 3 4 7l4 4"/><path d="M4 7h16"/><path d="m16 21 4-4-4-4"/><path d="M20 17H4"/>',
    'code-2': '<path d="m18 16 4-4-4-4"/><path d="m6 8-4 4 4 4"/><path d="m14.5 4-5 16"/>',
    'sparkles': '<path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"/>',
    'flip': '<path d="M8 3H5a2 2 0 0 0-2 2v14c0 1.1.9 2 2 2h3"/><path d="M16 3h3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-3"/><path d="M12 20v2"/><path d="M12 14v2"/><path d="M12 8v2"/><path d="M12 2v2"/>'
  };

  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function icon(name) {
    if (window.WK && typeof window.WK.icon === 'function') {
      var out = window.WK.icon(name);
      if (out && out.indexOf('><') < 0) return out;
    }
    var inner = FALLBACK_ICONS[name] || '';
    return inner ? ('<svg class="wk-ico" viewBox="0 0 24 24" aria-hidden="true">' + inner + '</svg>') : '';
  }

  function latticeHtml() {
    return '<span class="wk-lattice" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span>';
  }

  function copyTextRobust(text, cb) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function' && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(function () { cb(true); }, function () { fallback(); });
      return;
    }
    fallback();
    function fallback() {
      try {
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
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

  /* ================= Micro-Interaction Helpers ================= */
  function bindSpotlights(root) {
    if (!root) return;
    root.querySelectorAll('.wk-spotlight').forEach(function (el) {
      if (el._wkSpotBound) return;
      el._wkSpotBound = true;
      el.addEventListener('pointermove', function (ev) {
        if (ev.pointerType === 'touch') return;
        var rect = el.getBoundingClientRect();
        el.style.setProperty('--wk-mx', Math.round(ev.clientX - rect.left) + 'px');
        el.style.setProperty('--wk-my', Math.round(ev.clientY - rect.top) + 'px');
      });
    });
  }

  function syncPillTabs(container) {
    if (!container) return;
    var active = container.querySelector('.bk-seg-btn.active');
    var ind = container.querySelector('.wk-pill-indicator');
    if (!ind) {
      ind = document.createElement('span');
      ind.className = 'wk-pill-indicator';
      container.insertBefore(ind, container.firstChild);
    }
    if (!active) {
      ind.style.opacity = '0';
      return;
    }
    var left = active.offsetLeft;
    var top = active.offsetTop;
    var w = active.offsetWidth;
    var h = active.offsetHeight;
    if (w > 0 && h > 0) {
      container.classList.add('wk-pill-ready');
      ind.style.width = w + 'px';
      ind.style.height = h + 'px';
      ind.style.transform = 'translate(' + left + 'px,' + top + 'px)';
      ind.style.opacity = '1';
    }
  }

  function bindAllPillTabs(root) {
    if (!root) return;
    root.querySelectorAll('.wk-pill-tabs').forEach(function (bar) {
      syncPillTabs(bar);
      if (!bar._wkResizeBound && typeof window !== 'undefined') {
        bar._wkResizeBound = true;
        window.addEventListener('resize', function () { syncPillTabs(bar); });
      }
    });
  }

  function navigateSourceRef(ref) {
    if (!ref || !window.WK || typeof window.WK.navigate !== 'function') return;
    window.WK.navigate({ pageId: ref.pageId, contentId: ref.contentId || undefined });
  }

  /* ================= Base Image / Figure / Inline Glossary ================= */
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

  /* ================= Glossary Explorer ================= */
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
    var pillBar = box.querySelector('.wk-pill-tabs');
    var countEl = box.querySelector('#glossCount');
    var grid = box.querySelector('#glossGrid');
    var activeCat = 'all';
    var allKeys = Object.keys(glossary);

    function render() {
      var kw = (input ? input.value : '').trim().toLowerCase();
      catBtns.forEach(function (b) {
        b.classList.toggle('active', b.getAttribute('data-gloss-cat') === activeCat);
      });
      if (pillBar) syncPillTabs(pillBar);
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
        return '<div class="bk-gloss-item wk-spotlight wk-stagger-in">' +
          '<strong>' + escHtml(k) + '<span class="bk-gloss-tag">' + escHtml(cat) + '</span></strong>' +
          '<span>' + escHtml(glossary[k]) + '</span>' +
        '</div>';
      }).join('');
      bindSpotlights(grid);
    }

    if (input) input.addEventListener('input', render);
    catBtns.forEach(function (b) {
      b.addEventListener('click', function () { activeCat = b.getAttribute('data-gloss-cat') || 'all'; render(); });
    });
    render();
    if (pillBar) setTimeout(function () { syncPillTabs(pillBar); }, 40);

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

  /* ================= 1. Interactive FAQ Accordion ================= */
  function initFaqAccordion(root, opts) {
    opts = opts || {};
    var box = opts.element || root.querySelector(opts.selector || '#labFaq');
    if (!box || box._bkBound) return;
    box._bkBound = true;

    var faqData = opts.data || (window.BK_BOOK_DATA && window.BK_BOOK_DATA.faq) || {};
    var items = Array.isArray(faqData.items) ? faqData.items : (Array.isArray(faqData) ? faqData : []);
    var categories = Array.isArray(faqData.categories) && faqData.categories.length
      ? faqData.categories
      : items.reduce(function (acc, it) {
          if (it.category && acc.indexOf(it.category) < 0) acc.push(it.category);
          return acc;
        }, []);

    var input = box.querySelector('#faqSearch') || box.querySelector('[data-faq-search]');
    var catTabs = box.querySelector('#faqCatTabs') || box.querySelector('[data-faq-cats]');
    var listHost = box.querySelector('#faqListHost') || box.querySelector('[data-faq-list]');
    var countEl = box.querySelector('#faqCount') || box.querySelector('[data-faq-count]');
    var toggleAllBtn = box.querySelector('#faqToggleAll') || box.querySelector('[data-faq-toggle-all]');

    var activeCat = 'all';
    var openIds = {};
    if (items.length) openIds[items[0].id || 'faq-0'] = true;

    function buildCatButtons() {
      if (!catTabs) return;
      var list = ['all'].concat(categories);
      catTabs.innerHTML = list.map(function (c) {
        return '<button type="button" class="bk-seg-btn' + (c === activeCat ? ' active' : '') + '" data-faq-cat="' + escHtml(c) + '">' +
          escHtml(c === 'all' ? '全部' : c) + '</button>';
      }).join('');
      catTabs.querySelectorAll('[data-faq-cat]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          activeCat = btn.getAttribute('data-faq-cat') || 'all';
          render();
        });
      });
      syncPillTabs(catTabs);
    }

    function render() {
      var kw = (input ? input.value : '').trim().toLowerCase();
      if (catTabs) {
        catTabs.querySelectorAll('[data-faq-cat]').forEach(function (b) {
          b.classList.toggle('active', b.getAttribute('data-faq-cat') === activeCat);
        });
        syncPillTabs(catTabs);
      }
      var filtered = items.filter(function (it) {
        if (activeCat !== 'all' && it.category !== activeCat) return false;
        if (!kw) return true;
        return String(it.q || '').toLowerCase().indexOf(kw) >= 0 || String(it.a || '').toLowerCase().indexOf(kw) >= 0;
      });
      if (countEl) countEl.textContent = '共 ' + filtered.length + ' / ' + items.length + ' 问';
      if (toggleAllBtn) {
        var allOpen = filtered.length > 0 && filtered.every(function (it, idx) { return Boolean(openIds[it.id || ('faq-' + idx)]); });
        toggleAllBtn.innerHTML = icon(allOpen ? 'chevron-up' : 'chevron-down') + '<span>' + (allOpen ? '全部收起' : '展开全部') + '</span>';
      }
      if (!listHost) return;
      if (!filtered.length) {
        listHost.innerHTML = '<div class="bk-gloss-item">未匹配到包含 “' + escHtml(kw) + '” 的问答，换个关键词试试。</div>';
        return;
      }
      listHost.innerHTML = filtered.map(function (it, idx) {
        var id = it.id || ('faq-' + idx);
        var isOpen = Boolean(openIds[id]);
        var jumpHtml = it.sourceRef
          ? '<button type="button" class="wk-source-jump" data-faq-jump="' + escHtml(id) + '">' + icon('book-open') + '<span>' + escHtml(it.sourceRef.label || '回看对应正文') + '</span></button>'
          : '';
        return '<div class="wk-acc-item wk-spotlight' + (isOpen ? ' open' : '') + '" data-faq-id="' + escHtml(id) + '">' +
          '<button type="button" class="wk-acc-trigger" aria-expanded="' + (isOpen ? 'true' : 'false') + '">' +
            '<span class="wk-acc-q-main">' +
              (it.category ? '<span class="bk-gloss-tag">' + escHtml(it.category) + '</span>' : '') +
              '<span>' + escHtml(it.q) + '</span>' +
            '</span>' +
            '<span class="wk-acc-chevron">' + icon('chevron-down') + '</span>' +
          '</button>' +
          '<div class="wk-acc-panel"><div class="wk-acc-inner"><div class="wk-acc-body">' +
            '<div>' + escHtml(it.a) + '</div>' +
            '<div class="wk-acc-foot">' +
              jumpHtml +
              '<button type="button" class="bk-open-btn" data-faq-ask="' + escHtml(id) + '">' + icon('clipboard-copy') + '<span>复制此题向 AI 追问</span></button>' +
              '<span class="bk-copy-feedback" data-faq-msg="' + escHtml(id) + '"></span>' +
            '</div>' +
          '</div></div></div>' +
        '</div>';
      }).join('');

      bindSpotlights(listHost);
      listHost.querySelectorAll('.wk-acc-trigger').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var itemEl = btn.closest('.wk-acc-item');
          var id = itemEl.getAttribute('data-faq-id');
          openIds[id] = !openIds[id];
          itemEl.classList.toggle('open', openIds[id]);
          btn.setAttribute('aria-expanded', openIds[id] ? 'true' : 'false');
          if (toggleAllBtn) {
            var allOpen = filtered.length > 0 && filtered.every(function (it, idx) { return Boolean(openIds[it.id || ('faq-' + idx)]); });
            toggleAllBtn.innerHTML = icon(allOpen ? 'chevron-up' : 'chevron-down') + '<span>' + (allOpen ? '全部收起' : '展开全部') + '</span>';
          }
        });
      });
      listHost.querySelectorAll('[data-faq-jump]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var id = btn.getAttribute('data-faq-jump');
          var hit = items.find(function (x, i) { return (x.id || ('faq-' + i)) === id; });
          if (hit && hit.sourceRef) navigateSourceRef(hit.sourceRef);
        });
      });
      listHost.querySelectorAll('[data-faq-ask]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var id = btn.getAttribute('data-faq-ask');
          var hit = items.find(function (x, i) { return (x.id || ('faq-' + i)) === id; });
          if (!hit) return;
          var prompt = '我在读一本知识书的 FAQ，想围绕这个问题继续深入追问，请结合具体例子通俗解释：\n\n问题：' + hit.q + '\n书中简答：' + hit.a + '\n\n我的进一步疑问：';
          var msg = listHost.querySelector('[data-faq-msg="' + id + '"]');
          copyTextRobust(prompt, function (ok) {
            if (msg) msg.textContent = ok ? '已复制，直接粘贴给 AI 继续追问' : '复制失败，请手动选中复制';
            setTimeout(function () { if (msg) msg.textContent = ''; }, 2400);
          });
        });
      });
    }

    if (input) input.addEventListener('input', render);
    if (toggleAllBtn) {
      toggleAllBtn.addEventListener('click', function () {
        var kw = (input ? input.value : '').trim().toLowerCase();
        var filtered = items.filter(function (it) {
          if (activeCat !== 'all' && it.category !== activeCat) return false;
          if (!kw) return true;
          return String(it.q || '').toLowerCase().indexOf(kw) >= 0 || String(it.a || '').toLowerCase().indexOf(kw) >= 0;
        });
        var allOpen = filtered.length > 0 && filtered.every(function (it, idx) { return Boolean(openIds[it.id || ('faq-' + idx)]); });
        filtered.forEach(function (it, idx) { openIds[it.id || ('faq-' + idx)] = !allOpen; });
        render();
      });
    }

    buildCatButtons();
    render();
    if (catTabs) setTimeout(function () { syncPillTabs(catTabs); }, 40);

    if (window.WK && opts.pageId) {
      window.WK.registerWidget({
        id: opts.widgetId || 'widget.faq-accordion',
        pageId: opts.pageId,
        stateVersion: 1,
        getState: function () { return { cat: activeCat, q: input ? input.value : '', openIds: openIds }; },
        restoreState: function (payload) {
          if (payload) {
            if (payload.cat) activeCat = String(payload.cat);
            if (input && typeof payload.q === 'string') input.value = payload.q;
            if (payload.openIds && typeof payload.openIds === 'object') openIds = payload.openIds;
            render();
          }
          return Promise.resolve();
        }
      });
    }
  }

  /* ================= 2. Self-Test Quiz + Open Q&A (Upgraded) ================= */
  function initSelfTest(root, opts) {
    opts = opts || {};
    var box = opts.element || root.querySelector(opts.selector || '#labSelfTest');
    if (!box || box._bkBound) return;
    box._bkBound = true;

    var quizData = opts.quiz || (window.BK_BOOK_DATA && window.BK_BOOK_DATA.quiz) || {};
    var mcQuestions = Array.isArray(quizData.mc) ? quizData.mc : [];
    var openQuestions = Array.isArray(quizData.open) ? quizData.open : [];
    var mentorRole = quizData.mentorRole || '一位严谨又通俗的学科导师';

    var mcState = {};
    var oqState = {};
    var rubricOpen = {};
    var wrongOnly = false;

    var mcHost = box.querySelector('#quizMcHost');
    var oqHost = box.querySelector('#quizOqHost');
    var scoreEl = box.querySelector('#quizScore');
    var filterWrongBtn = box.querySelector('#quizFilterWrong');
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
      var answered = 0, correct = 0, wrong = 0;
      mcQuestions.forEach(function (item) {
        var picked = mcState[item.id];
        if (typeof picked === 'number') {
          answered++;
          if (picked === item.ans) correct++;
          else wrong++;
        }
      });

      var visible = mcQuestions.map(function (item, idx) { return { item: item, idx: idx }; }).filter(function (pair) {
        if (!wrongOnly) return true;
        var picked = mcState[pair.item.id];
        return typeof picked === 'number' && picked !== pair.item.ans;
      });

      if (filterWrongBtn) {
        filterWrongBtn.classList.toggle('active', wrongOnly);
        filterWrongBtn.textContent = wrongOnly ? '显示全部题' : ('只看错题 (' + wrong + ')');
      }

      if (!visible.length && wrongOnly) {
        mcHost.innerHTML = '<div class="bk-quiz-card">当前没有错题可复盘。点击上方「显示全部题」返回完整考卷。</div>';
      } else {
        mcHost.innerHTML = visible.map(function (pair) {
          var item = pair.item;
          var idx = pair.idx;
          var picked = mcState[item.id];
          var hasPick = typeof picked === 'number';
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
            var jumpHtml = item.sourceRef
              ? '<div style="margin-top:8px;"><button type="button" class="wk-source-jump" data-mc-jump="' + escHtml(item.id) + '">' + icon('book-open') + '<span>' + escHtml(item.sourceRef.label || '回看对应正文小节') + '</span></button></div>'
              : '';
            expHtml = '<div class="bk-quiz-exp ' + (isRight ? 'ok' : 'bad') + ' wk-stagger-in">' +
              '<strong>' + icon(isRight ? 'circle-check' : 'triangle-alert') + ' ' + (isRight ? '回答正确：' : '回答有误：') + '</strong>' +
              escHtml(item.exp) + jumpHtml + '</div>';
          }
          return '<div class="bk-quiz-card wk-spotlight"><div class="bk-quiz-q"><span>Q' + (idx + 1) + '</span>' + escHtml(item.q) + '</div><div class="bk-quiz-opts">' + optsHtml + '</div>' + expHtml + '</div>';
        }).join('');
      }

      bindSpotlights(mcHost);
      if (scoreEl) scoreEl.innerHTML = '选择题进度：已答 <strong>' + answered + ' / ' + mcQuestions.length + '</strong> · 答对 <strong>' + correct + '</strong> 题' + (wrong ? (' · 错题 <strong>' + wrong + '</strong> 题') : '');
      mcHost.querySelectorAll('[data-mc]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          mcState[btn.getAttribute('data-mc')] = Number(btn.getAttribute('data-oi'));
          renderMc();
        });
      });
      mcHost.querySelectorAll('[data-mc-jump]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var id = btn.getAttribute('data-mc-jump');
          var hit = mcQuestions.find(function (x) { return x.id === id; });
          if (hit && hit.sourceRef) navigateSourceRef(hit.sourceRef);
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
        return '<div class="bk-open-card wk-spotlight" data-oq-card="' + escHtml(item.id) + '">' +
          '<div class="bk-quiz-q"><span>开放问答</span>' + escHtml(item.title) + '</div>' +
          '<p class="bk-p" style="margin-bottom:10px;font-size:13.8px;">' + escHtml(item.prompt) + '</p>' +
          '<textarea class="bk-open-textarea" data-oq-input="' + escHtml(item.id) + '" placeholder="写下你的思路（哪怕只写关键词，也可以复制给 AI 点评和补全）…">' + escHtml(val) + '</textarea>' +
          '<div class="bk-open-actions">' +
            '<button type="button" class="bk-open-btn primary" data-oq-copy="' + escHtml(item.id) + '">' + icon('clipboard-copy') + '<span>复制本题 + 我的回答给 AI 点评</span></button>' +
            '<button type="button" class="bk-open-btn" data-oq-rubric="' + escHtml(item.id) + '">' + icon(isRubric ? 'chevron-up' : 'chevron-down') + '<span>' + (isRubric ? '收起参考要点' : '查看参考要点') + '</span></button>' +
            '<span class="bk-copy-feedback" data-oq-msg="' + escHtml(item.id) + '"></span>' +
          '</div>' +
          (isRubric ? '<div class="bk-open-rubric wk-stagger-in">' + escHtml(item.rubric) + '</div>' : '') +
        '</div>';
      }).join('');

      bindSpotlights(oqHost);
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

    if (filterWrongBtn) filterWrongBtn.addEventListener('click', function () { wrongOnly = !wrongOnly; renderMc(); });
    if (resetMcBtn) resetMcBtn.addEventListener('click', function () { mcState = {}; wrongOnly = false; renderMc(); });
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
        getState: function () { return { mc: mcState, oq: oqState, wrongOnly: wrongOnly }; },
        restoreState: function (payload) {
          if (payload) {
            if (payload.mc && typeof payload.mc === 'object') mcState = payload.mc;
            if (payload.oq && typeof payload.oq === 'object') oqState = payload.oq;
            if (typeof payload.wrongOnly === 'boolean') wrongOnly = payload.wrongOnly;
            renderMc(); renderOq();
          }
          return Promise.resolve();
        }
      });
    }
  }

  /* ================= 3. Generic Interactive Demo Stage (Mini Product Sandbox) ================= */
  function initInteractiveDemo(root, opts) {
    opts = opts || {};
    var host = opts.element || root.querySelector(opts.selector || '[data-wk-comp="interactive-demo-stage"]');
    if (!host || host._bkBound) return;
    host._bkBound = true;

    var spec = opts.spec;
    if (!spec) {
      var key = host.getAttribute('data-wk-data-key');
      spec = key && window.BK_BOOK_DATA && window.BK_BOOK_DATA.demos && window.BK_BOOK_DATA.demos[key];
    }
    if (!spec) return;

    var actions = Array.isArray(spec.actions) ? spec.actions : [];
    var activeId = null;
    var phase = 'idle'; // idle | loading | done
    var rawOpen = false;
    var timer = null;

    function render() {
      var act = actions.find(function (a) { return a.id === activeId; }) || null;
      var statusText = phase === 'loading' && act
        ? (act.loadingStatus || '处理中…')
        : (phase === 'done' && act ? (act.doneStatus || spec.idleStatus || '已完成') : (spec.idleStatus || '就绪'));

      var actionsHtml = actions.map(function (a) {
        var isActive = a.id === activeId && phase !== 'idle';
        return '<button type="button" class="bk-open-btn' + (isActive ? ' primary' : '') + '" data-demo-act="' + escHtml(a.id) + '">' +
          icon(a.icon || 'sparkles') + '<span>' + escHtml(a.label) + '</span></button>';
      }).join('');

      var stageHtml = '';
      if (act && phase !== 'idle') {
        if (act.userBubble) {
          stageHtml += '<div class="wk-demo-bubble wk-stagger-in">' + escHtml(act.userBubble) + '</div>';
        }
        if (act.rawPayload) {
          stageHtml += '<div><button type="button" class="bk-open-btn" data-demo-raw="1">' +
            icon('code-2') + '<span>' + (rawOpen ? '收起底层真实载荷 / Prompt' : (act.rawLabel || '展开对比底层真实载荷 / Prompt')) + '</span></button></div>';
          if (rawOpen) {
            stageHtml += '<pre class="bk-pre wk-stagger-in" style="margin:0;font-size:11.8px;">' + escHtml(act.rawPayload) + '</pre>';
          }
        }
        if (phase === 'loading') {
          stageHtml += '<div class="wk-demo-loading wk-stagger-in">' + latticeHtml() + '<span>' + escHtml(act.loadingText || '正在执行交接与上下文装配…') + '</span></div>';
        } else {
          if (act.dividerText) {
            stageHtml += '<div class="wk-demo-divider wk-stagger-in">' + escHtml(act.dividerText) + '</div>';
          }
          stageHtml += '<div class="wk-demo-msg wk-stagger-in">' +
            '<div class="wk-demo-msg-meta"><span>' + escHtml(act.resultMeta || '执行结果') + '</span></div>' +
            '<div>' + escHtml(act.resultBody || '') + '</div>' +
          '</div>';
        }
      }

      var draftHtml = spec.draftText
        ? '<div class="wk-demo-draft"><span>底部草稿区：<code>' + escHtml(spec.draftText) + '</code></span><span class="bk-pill ok">' +
            escHtml(phase === 'idle' ? '草稿待发送' : (spec.draftPreservedLabel || '操作未清空当前草稿')) + '</span></div>'
        : '';

      host.innerHTML =
        '<div class="wk-demo-win">' +
          '<div class="wk-demo-bar">' +
            '<div style="display:flex;align-items:center;"><span class="wk-demo-dots"><span></span><span></span><span></span></span><span class="wk-demo-app">' + escHtml(spec.appTitle || '交互演示台') + '</span></div>' +
            '<div style="display:flex;align-items:center;gap:8px;"><span class="wk-demo-status">' + escHtml(statusText) + '</span>' +
              (phase !== 'idle' ? '<button type="button" class="bk-open-btn" data-demo-reset="1">' + icon('rotate-ccw') + '<span>重置</span></button>' : '') +
            '</div>' +
          '</div>' +
          '<div class="wk-demo-body">' +
            (spec.initialMessage ? ('<div class="wk-demo-msg"><div class="wk-demo-msg-meta"><span>' + escHtml(spec.initialMeta || '前置现场') + '</span></div><div>' + escHtml(spec.initialMessage) + '</div></div>') : '') +
            '<div class="wk-demo-actions">' + actionsHtml + '</div>' +
            stageHtml +
            draftHtml +
          '</div>' +
        '</div>';

      host.querySelectorAll('[data-demo-act]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          trigger(btn.getAttribute('data-demo-act'), false);
        });
      });
      var rawBtn = host.querySelector('[data-demo-raw]');
      if (rawBtn) rawBtn.addEventListener('click', function () { rawOpen = !rawOpen; render(); });
      var resetBtn = host.querySelector('[data-demo-reset]');
      if (resetBtn) {
        resetBtn.addEventListener('click', function () {
          if (timer) { clearTimeout(timer); timer = null; }
          activeId = null; phase = 'idle'; rawOpen = false;
          render();
        });
      }
    }

    function trigger(id, instant) {
      if (timer) { clearTimeout(timer); timer = null; }
      activeId = id;
      var act = actions.find(function (a) { return a.id === id; });
      if (!act) return;
      if (instant || !act.delayMs) {
        phase = 'done';
        render();
        return;
      }
      phase = 'loading';
      render();
      timer = setTimeout(function () {
        phase = 'done';
        render();
      }, Number(act.delayMs) || 600);
    }

    render();

    if (window.WK && (opts.pageId || host.getAttribute('data-wk-page-id'))) {
      window.WK.registerWidget({
        id: opts.widgetId || host.getAttribute('data-wk-widget') || 'widget.interactive-demo',
        pageId: opts.pageId || host.getAttribute('data-wk-page-id'),
        stateVersion: 1,
        getState: function () { return { activeId: activeId, phase: phase, rawOpen: rawOpen }; },
        restoreState: function (payload) {
          if (payload && payload.activeId) {
            rawOpen = Boolean(payload.rawOpen);
            trigger(payload.activeId, true);
          }
          return Promise.resolve();
        }
      });
    }
  }

  /* ================= 4. Scenario Switcher ================= */
  function initScenarioSwitcher(root, opts) {
    opts = opts || {};
    var host = opts.element || root.querySelector(opts.selector || '[data-wk-comp="scenario-switcher"]');
    if (!host || host._bkBound) return;
    host._bkBound = true;

    var key = host.getAttribute('data-wk-data-key');
    var spec = opts.spec || (key && window.BK_BOOK_DATA && window.BK_BOOK_DATA.scenarios && window.BK_BOOK_DATA.scenarios[key]);
    if (!spec || !Array.isArray(spec.items) || !spec.items.length) return;

    var activeId = spec.defaultId || spec.items[0].id;

    function render() {
      var cur = spec.items.find(function (x) { return x.id === activeId; }) || spec.items[0];
      var tabsHtml = '<div class="wk-pill-tabs" style="margin-bottom:12px;">' +
        spec.items.map(function (it) {
          return '<button type="button" class="bk-seg-btn' + (it.id === cur.id ? ' active' : '') + '" data-sc-id="' + escHtml(it.id) + '">' + escHtml(it.label) + '</button>';
        }).join('') + '</div>';

      var meterHtml = typeof cur.meterPct === 'number'
        ? '<div class="wk-meter-wrap"><div class="wk-meter-head"><span>' + escHtml(cur.meterLabel || '') + '</span><strong>' + cur.meterPct + '%</strong></div>' +
            '<div class="wk-meter-track"><div class="wk-meter-fill ' + escHtml(cur.tone || '') + '" style="width:' + Math.max(2, Math.min(100, cur.meterPct)) + '%;"></div></div></div>'
        : '';

      var verdictHtml = cur.verdict
        ? '<div class="bk-callout ' + escHtml(cur.tone || 'info') + ' wk-stagger-in" style="margin:10px 0;"><p class="bk-p" style="margin:0;font-size:13.2px;">' + escHtml(cur.verdict) + '</p></div>'
        : '';

      var rowsHtml = Array.isArray(cur.rows) && cur.rows.length
        ? '<div class="wk-sim-rows">' + cur.rows.map(function (r) {
            return '<div class="wk-sim-row wk-spotlight ' + escHtml(r.tone || 'ok') + ' wk-stagger-in">' +
              '<div><strong>' + escHtml(r.id || '') + '</strong>' + (r.id ? ' · ' : '') + escHtml(r.text || '') + '</div>' +
              (r.tag ? '<span class="bk-pill ' + escHtml(r.tone || 'info') + '">' + escHtml(r.tag) + '</span>' : '') +
            '</div>';
          }).join('') + '</div>'
        : '';

      var preHtml = cur.preview
        ? '<pre class="bk-pre wk-stagger-in" style="margin:10px 0 0;">' + escHtml(cur.preview) + '</pre>'
        : '';

      host.innerHTML = tabsHtml + meterHtml + verdictHtml + rowsHtml + preHtml;
      bindSpotlights(host);
      var bar = host.querySelector('.wk-pill-tabs');
      syncPillTabs(bar);
      host.querySelectorAll('[data-sc-id]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          activeId = btn.getAttribute('data-sc-id');
          render();
        });
      });
    }

    render();
    setTimeout(function () { syncPillTabs(host.querySelector('.wk-pill-tabs')); }, 40);

    if (window.WK && (opts.pageId || host.getAttribute('data-wk-page-id'))) {
      window.WK.registerWidget({
        id: opts.widgetId || host.getAttribute('data-wk-widget') || 'widget.scenario-switcher',
        pageId: opts.pageId || host.getAttribute('data-wk-page-id'),
        stateVersion: 1,
        getState: function () { return { activeId: activeId }; },
        restoreState: function (payload) {
          if (payload && payload.activeId) { activeId = String(payload.activeId); render(); }
          return Promise.resolve();
        }
      });
    }
  }

  /* ================= 5. X-Ray 3-Column Comparison ================= */
  function initXrayCompare(root, opts) {
    opts = opts || {};
    var host = opts.element || root.querySelector(opts.selector || '[data-wk-comp="xray-compare"]');
    if (!host || host._bkBound) return;
    host._bkBound = true;

    var key = host.getAttribute('data-wk-data-key');
    var spec = opts.spec || (key && window.BK_BOOK_DATA && window.BK_BOOK_DATA.xrays && window.BK_BOOK_DATA.xrays[key]);
    if (!spec || !Array.isArray(spec.items) || !spec.items.length) return;

    var cols = spec.columns || ['原始态', '转换 / 处理后', '恢复与边界策略'];
    var activeId = spec.defaultId || spec.items[0].id;

    function render() {
      var cur = spec.items.find(function (x) { return x.id === activeId; }) || spec.items[0];
      var tabsHtml = '<div class="wk-pill-tabs" style="margin-bottom:14px;">' +
        spec.items.map(function (it) {
          return '<button type="button" class="bk-seg-btn' + (it.id === cur.id ? ' active' : '') + '" data-xr-id="' + escHtml(it.id) + '">' + escHtml(it.label) + '</button>';
        }).join('') + '</div>';

      var gridHtml = '<div class="wk-xray-grid">' +
        '<div class="wk-xray-col wk-spotlight wk-stagger-in"><h5>' + escHtml(cols[0]) + '</h5><p>' + escHtml(cur.sourceDesc || '') + '</p>' + (cur.sourceCode ? '<pre class="wk-xray-code">' + escHtml(cur.sourceCode) + '</pre>' : '') + '</div>' +
        '<div class="wk-xray-col wk-spotlight wk-stagger-in"><h5>' + escHtml(cols[1]) + '</h5><p>' + escHtml(cur.transformedDesc || '') + '</p>' + (cur.transformedCode ? '<pre class="wk-xray-code">' + escHtml(cur.transformedCode) + '</pre>' : '') + '</div>' +
        '<div class="wk-xray-col wk-spotlight wk-stagger-in"><h5>' + escHtml(cols[2]) + '</h5><p>' + escHtml(cur.recoveryDesc || '') + '</p>' + (cur.recoveryCode ? '<pre class="wk-xray-code">' + escHtml(cur.recoveryCode) + '</pre>' : '') + '</div>' +
      '</div>';

      host.innerHTML = tabsHtml + gridHtml;
      bindSpotlights(host);
      syncPillTabs(host.querySelector('.wk-pill-tabs'));
      host.querySelectorAll('[data-xr-id]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          activeId = btn.getAttribute('data-xr-id');
          render();
        });
      });
    }

    render();
    setTimeout(function () { syncPillTabs(host.querySelector('.wk-pill-tabs')); }, 40);
  }

  /* ================= 6. Progressive Document Viewer ================= */
  function initProgressiveViewer(root, opts) {
    opts = opts || {};
    var host = opts.element || root.querySelector(opts.selector || '[data-wk-comp="progressive-doc-viewer"]');
    if (!host || host._bkBound) return;
    host._bkBound = true;

    var key = host.getAttribute('data-wk-data-key');
    var spec = opts.spec || (key && window.BK_BOOK_DATA && window.BK_BOOK_DATA.progressiveDocs && window.BK_BOOK_DATA.progressiveDocs[key]);
    if (!spec || !Array.isArray(spec.layers) || !spec.layers.length) return;

    var activeIdx = typeof spec.defaultIndex === 'number' ? spec.defaultIndex : (spec.layers.length - 1);
    var totalKb = Number(spec.totalKb) || 1820;

    function render() {
      var step = spec.layers[activeIdx] || spec.layers[0];
      var pct = Math.min(100, Number(((step.kb || 0) / totalKb * 100).toFixed(2)));
      var tabsHtml = '<div class="wk-pill-tabs" style="margin-bottom:12px;">' +
        spec.layers.map(function (l, i) {
          return '<button type="button" class="bk-seg-btn' + (i === activeIdx ? ' active' : '') + '" data-pg-idx="' + i + '">' + escHtml(l.tab) + '</button>';
        }).join('') + '</div>';

      var meterHtml = '<div class="wk-meter-wrap"><div class="wk-meter-head"><span>累计加载 <strong>' + Number(step.kb || 0).toFixed(1) + ' KB</strong> / ' + totalKb + ' KB</span><strong>仅占全库 ' + pct + '%</strong></div>' +
        '<div class="wk-meter-track"><div class="wk-meter-fill ok" style="width:' + Math.max(3, Math.min(100, pct * 6)) + '%;"></div></div></div>';

      var linesHtml = (step.yaml ? '<div class="wk-doc-yaml">' + escHtml(step.yaml) + '</div>' : '') +
        (step.lines || []).map(function (ln) {
          return '<div class="wk-doc-line ' + escHtml(ln.cls || '') + '">' + escHtml(ln.text || '') + '</div>';
        }).join('');

      host.innerHTML = tabsHtml + meterHtml +
        '<div class="wk-doc-frame wk-stagger-in">' +
          '<div class="wk-doc-head"><span>' + escHtml(step.file || '') + '</span><span>' + Number(step.kb || 0).toFixed(1) + ' KB · MD + YAML</span></div>' +
          '<div class="wk-doc-body">' + linesHtml + '</div>' +
        '</div>' +
        (step.note ? '<div class="wk-doc-note">' + escHtml(step.note) + '</div>' : '');

      syncPillTabs(host.querySelector('.wk-pill-tabs'));
      host.querySelectorAll('[data-pg-idx]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          activeIdx = Number(btn.getAttribute('data-pg-idx'));
          render();
        });
      });
    }

    render();
    setTimeout(function () { syncPillTabs(host.querySelector('.wk-pill-tabs')); }, 40);
  }

  /* ================= 7. Searchable In-Place Trace List ================= */
  function initSearchableTrace(root, opts) {
    opts = opts || {};
    var host = opts.element || root.querySelector(opts.selector || '[data-wk-comp="searchable-trace-list"]');
    if (!host || host._bkBound) return;
    host._bkBound = true;

    var key = host.getAttribute('data-wk-data-key');
    var spec = opts.spec || (key && window.BK_BOOK_DATA && window.BK_BOOK_DATA.traceLists && window.BK_BOOK_DATA.traceLists[key]);
    if (!spec || !Array.isArray(spec.records)) return;

    var query = spec.defaultQuery || '';
    var expandedId = spec.defaultExpandedId || null;
    var chips = Array.isArray(spec.chips) ? spec.chips : [];

    function highlight(txt, kw) {
      var safe = escHtml(txt);
      if (!kw) return safe;
      var low = safe.toLowerCase();
      var idx = low.indexOf(kw.toLowerCase());
      if (idx < 0) return safe;
      return safe.slice(0, idx) + '<mark>' + safe.slice(idx, idx + kw.length) + '</mark>' + safe.slice(idx + kw.length);
    }

    function render() {
      var kw = query.trim();
      var hits = spec.records.filter(function (r) {
        if (!kw) return true;
        var qLow = kw.toLowerCase();
        return String(r.text || '').toLowerCase().indexOf(qLow) >= 0 ||
          String(r.meta || '').toLowerCase().indexOf(qLow) >= 0 ||
          String(r.actionLabel || '').toLowerCase().indexOf(qLow) >= 0;
      });

      var chipsHtml = chips.map(function (c) {
        var val = typeof c === 'string' ? c : c.query;
        var label = typeof c === 'string' ? (c || '全部') : c.label;
        return '<button type="button" class="bk-seg-btn' + (val.toLowerCase() === kw.toLowerCase() ? ' active' : '') + '" data-tr-chip="' + escHtml(val) + '">' + escHtml(label) + '</button>';
      }).join('');

      var listHtml = hits.length
        ? hits.map(function (r) {
            var isOpen = expandedId === r.id;
            return '<div class="wk-trace-card wk-spotlight' + (isOpen ? ' expanded' : '') + '">' +
              '<div class="wk-trace-meta"><span>' + escHtml(r.meta || r.id) + '</span><span>' + escHtml(r.badge || '') + '</span></div>' +
              '<div class="wk-trace-text">' + highlight(r.text || '', kw) + '</div>' +
              (r.trace ? '<button type="button" class="bk-open-btn' + (isOpen ? ' active' : '') + '" data-tr-exp="' + escHtml(r.id) + '">' +
                icon(isOpen ? 'chevron-up' : 'paperclip') + '<span>' + escHtml(isOpen ? '收起原地返回轨迹' : (r.actionLabel || '原地展开详情轨迹')) + '</span></button>' : '') +
              (isOpen && r.trace ? '<div class="wk-trace-detail wk-stagger-in">' + escHtml(r.trace) + '</div>' : '') +
            '</div>';
          }).join('')
        : '<div class="wk-trace-card">未找到匹配 “' + escHtml(kw) + '” 的记录。</div>';

      host.innerHTML =
        '<div class="bk-gloss-bar">' +
          '<input type="search" class="bk-gloss-input" data-tr-input="1" value="' + escHtml(query) + '" placeholder="' + escHtml(spec.placeholder || '输入关键词检索…') + '" />' +
          (chips.length ? '<div class="wk-pill-tabs">' + chipsHtml + '</div>' : '') +
        '</div>' +
        '<div class="wk-trace-list">' + listHtml + '</div>';

      bindSpotlights(host);
      var bar = host.querySelector('.wk-pill-tabs');
      if (bar) syncPillTabs(bar);

      var inp = host.querySelector('[data-tr-input]');
      if (inp) {
        inp.addEventListener('input', function () {
          query = inp.value;
          var pos = inp.selectionStart;
          render();
          var nextInp = host.querySelector('[data-tr-input]');
          if (nextInp) { nextInp.focus(); try { nextInp.setSelectionRange(pos, pos); } catch (e) {} }
        });
      }
      host.querySelectorAll('[data-tr-chip]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          query = btn.getAttribute('data-tr-chip') || '';
          var first = spec.records.find(function (r) {
            return !query || String(r.text || '').toLowerCase().indexOf(query.toLowerCase()) >= 0;
          });
          expandedId = first ? first.id : null;
          render();
        });
      });
      host.querySelectorAll('[data-tr-exp]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var id = btn.getAttribute('data-tr-exp');
          expandedId = expandedId === id ? null : id;
          render();
        });
      });
    }

    render();
    setTimeout(function () { syncPillTabs(host.querySelector('.wk-pill-tabs')); }, 40);
  }

  /* ================= 8. Inline Video Showcase ================= */
  var VIDEO_BLOB_CACHE = {};
  function getVideoBlobUrl(assetId) {
    if (VIDEO_BLOB_CACHE[assetId]) return VIDEO_BLOB_CACHE[assetId];
    var dataUri = window.KB_ASSETS_INLINE && window.KB_ASSETS_INLINE.images && window.KB_ASSETS_INLINE.images[assetId];
    if (!dataUri) return '';
    try {
      var comma = dataUri.indexOf(',');
      var meta = dataUri.slice(5, comma);
      var mime = meta.split(';')[0] || 'video/mp4';
      var bin = atob(dataUri.slice(comma + 1));
      var bytes = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      var url = URL.createObjectURL(new Blob([bytes], { type: mime }));
      VIDEO_BLOB_CACHE[assetId] = url;
      return url;
    } catch (e) {
      return dataUri;
    }
  }

  function initVideoShowcase(root, opts) {
    opts = opts || {};
    var host = opts.element || root.querySelector(opts.selector || '[data-wk-comp="inline-video-showcase"]');
    if (!host || host._bkBound) return;
    host._bkBound = true;

    var key = host.getAttribute('data-wk-data-key');
    var clips = opts.clips || (key && window.BK_BOOK_DATA && window.BK_BOOK_DATA.videos && window.BK_BOOK_DATA.videos[key]);
    if (!Array.isArray(clips) || !clips.length) return;

    var activeIdx = 0;

    function render(autoPlay) {
      var clip = clips[activeIdx] || clips[0];
      var src = clip.src || getVideoBlobUrl(clip.assetId || clip.id);
      var tabsHtml = '<div class="wk-vid-tabs">' + clips.map(function (c, i) {
        return '<button type="button" class="wk-vid-tab wk-spotlight' + (i === activeIdx ? ' active' : '') + '" data-vid-i="' + i + '">' +
          '<div class="wk-vid-kicker"><span>' + escHtml(c.kicker || ('VIDEO ' + (i + 1))) + '</span><span>' + escHtml(c.badge || 'MP4') + '</span></div>' +
          '<div class="wk-vid-title">' + escHtml(c.title || '') + '</div>' +
        '</button>';
      }).join('') + '</div>';

      var mediaHtml = src
        ? '<video controls playsinline preload="metadata" data-wk-vid-el="1"></video>'
        : '<div style="padding:36px 20px;text-align:center;color:#c9d1d9;font-size:13px;">视频资源 <code>' + escHtml(clip.assetId || clip.id) + '</code> 将在构建内联 MP4 后直接播放</div>';

      host.innerHTML = tabsHtml +
        '<div class="wk-vid-stage">' + mediaHtml +
          '<div class="wk-vid-caption"><strong>本段看点：</strong>' + escHtml(clip.summary || '') +
            (Array.isArray(clip.tags) && clip.tags.length
              ? '<div class="wk-vid-tags">' + clip.tags.map(function (t) { return '<span class="bk-gloss-tag">' + escHtml(t) + '</span>'; }).join('') + '</div>'
              : '') +
          '</div>' +
        '</div>';

      var vEl = host.querySelector('[data-wk-vid-el]');
      if (vEl && src) {
        vEl.src = src;
      }
      bindSpotlights(host);
      if (autoPlay && vEl && typeof vEl.play === 'function') {
        var p = vEl.play();
        if (p && p.catch) p.catch(function () {});
      }
      host.querySelectorAll('[data-vid-i]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var next = Number(btn.getAttribute('data-vid-i'));
          if (next === activeIdx) return;
          activeIdx = next;
          render(true);
        });
      });
    }

    render(false);
  }

  /* ================= 9. Filterable Card Grid ================= */
  function initCardGrid(root, opts) {
    opts = opts || {};
    var host = opts.element || root.querySelector(opts.selector || '[data-wk-comp="filterable-card-grid"]');
    if (!host || host._bkBound) return;
    host._bkBound = true;

    var key = host.getAttribute('data-wk-data-key');
    var spec = opts.spec || (key && window.BK_BOOK_DATA && window.BK_BOOK_DATA.cardGrids && window.BK_BOOK_DATA.cardGrids[key]);
    if (!spec || !Array.isArray(spec.items)) return;

    var cats = ['all'].concat(spec.categories || spec.items.reduce(function (acc, it) {
      if (it.category && acc.indexOf(it.category) < 0) acc.push(it.category);
      return acc;
    }, []));
    var activeCat = 'all';

    function render() {
      var list = activeCat === 'all' ? spec.items : spec.items.filter(function (x) { return x.category === activeCat; });
      var barHtml = '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">' +
        '<div class="wk-pill-tabs">' + cats.map(function (c) {
          return '<button type="button" class="bk-seg-btn' + (c === activeCat ? ' active' : '') + '" data-cg-cat="' + escHtml(c) + '">' + escHtml(c === 'all' ? '全部' : c) + '</button>';
        }).join('') + '</div>' +
        '<span style="font-size:12px;color:var(--text-3);">共 ' + list.length + ' / ' + spec.items.length + ' 项</span>' +
      '</div>';

      var cardsHtml = '<div class="wk-card-grid">' + list.map(function (it) {
        return '<div class="wk-eco-card wk-spotlight wk-stagger-in' + (it.featured ? ' featured' : '') + '">' +
          '<div class="wk-eco-cat">' + escHtml(it.category || '') + '</div>' +
          '<div class="wk-eco-name">' + escHtml(it.name || '') + '</div>' +
          '<p class="wk-eco-desc">' + escHtml(it.desc || '') + '</p>' +
        '</div>';
      }).join('') + '</div>';

      host.innerHTML = barHtml + cardsHtml;
      bindSpotlights(host);
      syncPillTabs(host.querySelector('.wk-pill-tabs'));
      host.querySelectorAll('[data-cg-cat]').forEach(function (btn) {
        btn.addEventListener('click', function () { activeCat = btn.getAttribute('data-cg-cat') || 'all'; render(); });
      });
    }

    render();
    setTimeout(function () { syncPillTabs(host.querySelector('.wk-pill-tabs')); }, 40);
  }

  /* ================= 10. 3D Flip Cards ================= */
  function initFlipCards(root, opts) {
    opts = opts || {};
    var host = opts.element || root.querySelector(opts.selector || '[data-wk-comp="flip-cards"]');
    if (!host || host._bkBound) return;
    host._bkBound = true;

    var key = host.getAttribute('data-wk-data-key');
    var items = opts.items || (key && window.BK_BOOK_DATA && window.BK_BOOK_DATA.flipCards && window.BK_BOOK_DATA.flipCards[key]);
    if (!Array.isArray(items) || !items.length) return;

    var flipped = {};

    function render() {
      var allFlipped = items.every(function (it, i) { return Boolean(flipped[it.id || ('fc-' + i)]); });
      var bar = '<div style="display:flex;justify-content:flex-end;margin-bottom:10px;">' +
        '<button type="button" class="bk-open-btn" data-fc-all="1">' + icon('flip') + '<span>' + (allFlipped ? '全部翻回正面' : '全部翻面查看正解') + '</span></button></div>';

      var grid = '<div class="wk-flip-grid">' + items.map(function (it, i) {
        var id = it.id || ('fc-' + i);
        var isFlip = Boolean(flipped[id]);
        return '<button type="button" class="wk-flip-card' + (isFlip ? ' flipped' : '') + '" data-fc-id="' + escHtml(id) + '" aria-pressed="' + (isFlip ? 'true' : 'false') + '">' +
          '<div class="wk-flip-inner">' +
            '<div class="wk-flip-face wk-flip-front wk-spotlight">' +
              '<div><div class="wk-flip-kicker"><span>' + escHtml(it.frontTag || '直觉误区') + '</span>' + icon('flip') + '</div>' +
              '<div class="wk-flip-title">' + escHtml(it.frontTitle || '') + '</div>' +
              '<p class="wk-flip-body">' + escHtml(it.frontBody || '') + '</p></div>' +
              '<div class="wk-flip-hint">点击翻面查看本质</div>' +
            '</div>' +
            '<div class="wk-flip-face wk-flip-back wk-spotlight">' +
              '<div><div class="wk-flip-kicker"><span>' + escHtml(it.backTag || '底层真相') + '</span>' + icon('circle-check') + '</div>' +
              '<div class="wk-flip-title">' + escHtml(it.backTitle || '') + '</div>' +
              '<p class="wk-flip-body">' + escHtml(it.backBody || '') + '</p></div>' +
              '<div class="wk-flip-hint">再次点击翻回正面</div>' +
            '</div>' +
          '</div>' +
        '</button>';
      }).join('') + '</div>';

      host.innerHTML = bar + grid;
      bindSpotlights(host);
      host.querySelectorAll('[data-fc-id]').forEach(function (card) {
        card.addEventListener('click', function () {
          var id = card.getAttribute('data-fc-id');
          flipped[id] = !flipped[id];
          card.classList.toggle('flipped', flipped[id]);
          card.setAttribute('aria-pressed', flipped[id] ? 'true' : 'false');
        });
      });
      var allBtn = host.querySelector('[data-fc-all]');
      if (allBtn) {
        allBtn.addEventListener('click', function () {
          var next = !allFlipped;
          items.forEach(function (it, i) { flipped[it.id || ('fc-' + i)] = next; });
          render();
        });
      }
    }

    render();
  }

  /* ================= 11. Interactive Timeline Stepper ================= */
  function initStepper(root, opts) {
    opts = opts || {};
    var host = opts.element || root.querySelector(opts.selector || '[data-wk-comp="interactive-stepper"]');
    if (!host || host._bkBound) return;
    host._bkBound = true;

    var key = host.getAttribute('data-wk-data-key');
    var steps = opts.steps || (key && window.BK_BOOK_DATA && window.BK_BOOK_DATA.steppers && window.BK_BOOK_DATA.steppers[key]);
    if (!Array.isArray(steps) || !steps.length) return;

    var idx = 0;

    function render() {
      var cur = steps[idx] || steps[0];
      var railHtml = '<div class="wk-step-rail">' + steps.map(function (s, i) {
        return '<button type="button" class="wk-step-node wk-spotlight' + (i === idx ? ' active' : '') + '" data-st-i="' + i + '">' +
          '<div class="wk-step-num">' + escHtml(s.badge || ('STEP 0' + (i + 1))) + '</div>' +
          '<div class="wk-step-label">' + escHtml(s.label || s.title || '') + '</div>' +
        '</button>';
      }).join('') + '</div>';

      var stageHtml = '<div class="wk-step-stage wk-spotlight wk-stagger-in">' +
        '<h4>' + escHtml(cur.title || cur.label || '') + '</h4>' +
        '<p>' + escHtml(cur.desc || '') + '</p>' +
        (cur.code ? '<pre class="bk-pre" style="margin:8px 0 0;">' + escHtml(cur.code) + '</pre>' : '') +
        '<div class="wk-step-nav">' +
          '<button type="button" class="bk-open-btn" data-st-dir="-1"' + (idx <= 0 ? ' disabled' : '') + '>' + icon('arrow-left') + '<span>上一步</span></button>' +
          '<span style="font-size:12px;color:var(--text-3);">' + (idx + 1) + ' / ' + steps.length + '</span>' +
          '<button type="button" class="bk-open-btn primary" data-st-dir="1"' + (idx >= steps.length - 1 ? ' disabled' : '') + '><span>下一步</span>' + icon('arrow-right') + '</button>' +
        '</div>' +
      '</div>';

      host.innerHTML = railHtml + stageHtml;
      bindSpotlights(host);
      host.querySelectorAll('[data-st-i]').forEach(function (btn) {
        btn.addEventListener('click', function () { idx = Number(btn.getAttribute('data-st-i')); render(); });
      });
      host.querySelectorAll('[data-st-dir]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var next = idx + Number(btn.getAttribute('data-st-dir'));
          if (next >= 0 && next < steps.length) { idx = next; render(); }
        });
      });
    }

    render();
  }

  /* ================= 12. Interactive Decision Tree ================= */
  function initDecisionTree(root, opts) {
    opts = opts || {};
    var host = opts.element || root.querySelector(opts.selector || '[data-wk-comp="decision-tree"]');
    if (!host || host._bkBound) return;
    host._bkBound = true;

    var key = host.getAttribute('data-wk-data-key');
    var tree = opts.tree || (key && window.BK_BOOK_DATA && window.BK_BOOK_DATA.decisionTrees && window.BK_BOOK_DATA.decisionTrees[key]);
    if (!tree || !tree.nodes || !tree.startId) return;

    var history = []; // [{ nodeId, choiceLabel }]
    var currentId = tree.startId;

    function render() {
      var node = tree.nodes[currentId];
      if (!node) return;

      var crumbsHtml = history.length
        ? '<div class="wk-dec-crumbs"><span>你的选择路径：</span>' + history.map(function (h) {
            return '<span class="wk-dec-crumb">' + escHtml(h.choiceLabel) + '</span>';
          }).join('') + '</div>'
        : '';

      var bodyHtml = '';
      if (node.result) {
        bodyHtml = '<div class="wk-dec-result wk-stagger-in">' +
          '<h4>' + icon('circle-check') + ' ' + escHtml(node.result.title || '推荐方案') + '</h4>' +
          '<p>' + escHtml(node.result.body || '') + '</p>' +
          (node.result.tip ? '<p style="margin-top:8px;font-size:12.5px;opacity:0.9;"><strong>落地建议：</strong>' + escHtml(node.result.tip) + '</p>' : '') +
        '</div>';
      } else {
        bodyHtml = '<div class="wk-dec-prompt wk-stagger-in">' + escHtml(node.prompt || '') + '</div>' +
          '<div class="wk-dec-choices">' + (node.choices || []).map(function (ch, i) {
            return '<button type="button" class="wk-dec-choice wk-spotlight wk-stagger-in" data-dec-i="' + i + '">' +
              '<strong>' + escHtml(ch.label || '') + '</strong>' +
              (ch.desc ? '<span>' + escHtml(ch.desc) + '</span>' : '') +
            '</button>';
          }).join('') + '</div>';
      }

      var footerHtml = history.length
        ? '<div class="bk-open-actions" style="margin-top:12px;">' +
            '<button type="button" class="bk-open-btn" data-dec-back="1">' + icon('arrow-left') + '<span>返回上一步</span></button>' +
            '<button type="button" class="bk-open-btn" data-dec-reset="1">' + icon('rotate-ccw') + '<span>重新判断</span></button>' +
          '</div>'
        : '';

      host.innerHTML = crumbsHtml + bodyHtml + footerHtml;
      bindSpotlights(host);
      host.querySelectorAll('[data-dec-i]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var ch = node.choices[Number(btn.getAttribute('data-dec-i'))];
          if (!ch || !ch.next) return;
          history.push({ nodeId: currentId, choiceLabel: ch.label });
          currentId = ch.next;
          render();
        });
      });
      var backBtn = host.querySelector('[data-dec-back]');
      if (backBtn) {
        backBtn.addEventListener('click', function () {
          var prev = history.pop();
          if (prev) { currentId = prev.nodeId; render(); }
        });
      }
      var resetBtn = host.querySelector('[data-dec-reset]');
      if (resetBtn) {
        resetBtn.addEventListener('click', function () {
          history = []; currentId = tree.startId; render();
        });
      }
    }

    render();
  }

  /* ================= 13. Before / After Comparison Slider ================= */
  function initBeforeAfterSlider(root, opts) {
    opts = opts || {};
    var host = opts.element || root.querySelector(opts.selector || '[data-wk-comp="before-after-slider"]');
    if (!host || host._bkBound) return;
    host._bkBound = true;

    var key = host.getAttribute('data-wk-data-key');
    var spec = opts.spec || (key && window.BK_BOOK_DATA && window.BK_BOOK_DATA.sliders && window.BK_BOOK_DATA.sliders[key]);
    if (!spec) return;

    var pos = typeof spec.initialPct === 'number' ? spec.initialPct : 50;
    var images = (window.KB_ASSETS_INLINE && window.KB_ASSETS_INLINE.images) || {};
    var isImageMode = Boolean((spec.before && (spec.before.imgId || spec.before.src)) || (spec.after && (spec.after.imgId || spec.after.src)));

    if (!isImageMode) {
      var leftPct = Math.max(25, Math.min(75, pos));
      var rightPct = 100 - leftPct;
      host.innerHTML =
        '<div class="wk-ba-wrap" style="--wk-ba-pos:' + pos + '%;--wk-ba-left:' + leftPct + 'fr;--wk-ba-right:' + rightPct + 'fr;">' +
          '<div class="wk-ba-text-split">' +
            '<div class="wk-ba-text-col before">' +
              '<div class="bk-card-kicker">' + escHtml((spec.before && spec.before.kicker) || 'BEFORE') + '</div>' +
              '<h4 style="margin:0 0 8px;font-size:14.8px;color:var(--text-1);line-height:1.45;">' + escHtml((spec.before && spec.before.title) || '') + '</h4>' +
              '<p style="margin:0;font-size:13px;color:var(--text-2);line-height:1.68;">' + escHtml((spec.before && spec.before.body) || '') + '</p>' +
            '</div>' +
            '<div class="wk-ba-text-col after">' +
              '<div class="bk-card-kicker">' + escHtml((spec.after && spec.after.kicker) || 'AFTER') + '</div>' +
              '<h4 style="margin:0 0 8px;font-size:14.8px;color:var(--text-1);line-height:1.45;">' + escHtml((spec.after && spec.after.title) || '') + '</h4>' +
              '<p style="margin:0;font-size:13px;color:var(--text-1);line-height:1.68;">' + escHtml((spec.after && spec.after.body) || '') + '</p>' +
            '</div>' +
          '</div>' +
          '<div class="wk-ba-text-bar">' +
            '<span>' + escHtml((spec.before && spec.before.label) || '优化前') + '</span>' +
            '<input type="range" class="wk-ba-range" style="position:static;opacity:1;height:auto;" min="25" max="75" value="' + leftPct + '" aria-label="拖动调节前后对比视野" />' +
            '<span>' + escHtml((spec.after && spec.after.label) || '优化后') + '</span>' +
          '</div>' +
        '</div>';

      var wrapTxt = host.querySelector('.wk-ba-wrap');
      var rangeTxt = host.querySelector('.wk-ba-range');
      if (rangeTxt && wrapTxt) {
        rangeTxt.addEventListener('input', function () {
          var v = Number(rangeTxt.value);
          wrapTxt.style.setProperty('--wk-ba-pos', v + '%');
          wrapTxt.style.setProperty('--wk-ba-left', v + 'fr');
          wrapTxt.style.setProperty('--wk-ba-right', (100 - v) + 'fr');
        });
      }
      return;
    }

    function paneHtml(side, slot) {
      return '<img data-wk-ba-slot="' + slot + '" alt="' + escHtml(side.label || '') + '" />';
    }

    host.innerHTML =
      '<div class="wk-ba-wrap" style="--wk-ba-pos:' + pos + '%;">' +
        '<div class="wk-ba-stage">' +
          '<div class="wk-ba-layer wk-ba-after">' + paneHtml(spec.after || {}, 'after') + '</div>' +
          '<div class="wk-ba-layer wk-ba-before">' + paneHtml(spec.before || {}, 'before') + '</div>' +
          '<div class="wk-ba-divider"></div>' +
          '<div class="wk-ba-handle">' + icon('arrow-left-right') + '</div>' +
          '<input type="range" class="wk-ba-range" min="5" max="95" value="' + pos + '" aria-label="拖动对比前后效果" />' +
        '</div>' +
        '<div class="wk-ba-labels"><span>' + escHtml((spec.before && spec.before.label) || '优化前') + '</span><span>' + escHtml((spec.after && spec.after.label) || '优化后') + '</span></div>' +
      '</div>';

    ['before', 'after'].forEach(function (slot) {
      var side = spec[slot];
      var imgEl = host.querySelector('[data-wk-ba-slot="' + slot + '"]');
      if (imgEl && side) {
        var resolvedSrc = side.src || (side.imgId && images[side.imgId]) || '';
        if (resolvedSrc) imgEl.src = resolvedSrc;
      }
    });

    var wrap = host.querySelector('.wk-ba-wrap');
    var range = host.querySelector('.wk-ba-range');
    if (range && wrap) {
      range.addEventListener('input', function () {
        wrap.style.setProperty('--wk-ba-pos', range.value + '%');
      });
    }
  }

  /* ================= Memory Snapshot ================= */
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
      return '<div class="bk-mem-card wk-spotlight">' +
        '<div class="bk-mem-meta"><span>' + escHtml(gNames || entry.kind) + '</span><code>' + escHtml(entry.id) + '</code></div>' +
        '<h4>' + escHtml((entry.display && entry.display.title) || entry.id) + '</h4>' +
        '<p>' + escHtml((entry.display && entry.display.summary) || '') + '</p>' +
      '</div>';
    }).join('') + '</div>';
    bindSpotlights(host);
  }

  /* ================= Declarative Auto-Hydration ================= */
  function mountDeclarative(root) {
    var map = {
      'faq-accordion': initFaqAccordion,
      'interactive-demo-stage': initInteractiveDemo,
      'scenario-switcher': initScenarioSwitcher,
      'xray-compare': initXrayCompare,
      'progressive-doc-viewer': initProgressiveViewer,
      'searchable-trace-list': initSearchableTrace,
      'inline-video-showcase': initVideoShowcase,
      'filterable-card-grid': initCardGrid,
      'flip-cards': initFlipCards,
      'interactive-stepper': initStepper,
      'decision-tree': initDecisionTree,
      'before-after-slider': initBeforeAfterSlider
    };
    root.querySelectorAll('[data-wk-comp]').forEach(function (el) {
      var kind = el.getAttribute('data-wk-comp');
      if (map[kind]) map[kind](root, { element: el });
    });
  }

  function enhancePage(root, opts) {
    opts = opts || {};
    hydrateImages(root);
    bindFigures(root);
    initGlossary(root, opts.glossary);
    initGlossaryExplorer(root, opts.glossaryExplorer || {});
    initFaqAccordion(root, opts.faq || {});
    initSelfTest(root, opts.selfTest || {});
    renderMemorySnapshot(root, opts.memorySelector);
    mountDeclarative(root);
    bindSpotlights(root);
    bindAllPillTabs(root);
  }

  window.WK_COMPONENTS = {
    version: '0.5.0',
    hydrateImages: hydrateImages,
    bindFigures: bindFigures,
    initGlossary: initGlossary,
    initGlossaryExplorer: initGlossaryExplorer,
    initFaqAccordion: initFaqAccordion,
    initSelfTest: initSelfTest,
    initInteractiveDemo: initInteractiveDemo,
    initScenarioSwitcher: initScenarioSwitcher,
    initXrayCompare: initXrayCompare,
    initProgressiveViewer: initProgressiveViewer,
    initSearchableTrace: initSearchableTrace,
    initVideoShowcase: initVideoShowcase,
    initCardGrid: initCardGrid,
    initFlipCards: initFlipCards,
    initStepper: initStepper,
    initDecisionTree: initDecisionTree,
    initBeforeAfterSlider: initBeforeAfterSlider,
    renderMemorySnapshot: renderMemorySnapshot,
    bindSpotlights: bindSpotlights,
    syncPillTabs: syncPillTabs,
    enhancePage: enhancePage,
    copyText: copyTextRobust
  };
})();
