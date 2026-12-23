(function () {
  'use strict';

  // Generic Pure Reading Runtime for jacky-blog-book theme preset (WK protocol v1 · v0.4.0)
  // Authoring workbench is decoupled into devScripts and stripped from publish builds.
  // Icons: official Lucide v1.70.0 (ISC License) inline SVG vectors — zero Unicode/emoji icons, zero CDN dependencies.
  var LUCIDE_NODES = {
    'panel-left-close': '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M9 3v18"/><path d="m16 15-3-3 3-3"/>',
    'panel-left-open': '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M9 3v18"/><path d="m14 9 3 3-3 3"/>',
    'menu': '<path d="M4 5h16"/><path d="M4 12h16"/><path d="M4 19h16"/>',
    'sun': '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>',
    'moon': '<path d="M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401"/>',
    'arrow-up': '<path d="m5 12 7-7 7 7"/><path d="M12 19V5"/>',
    'arrow-left': '<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>',
    'arrow-right': '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
    'a-arrow-up': '<path d="m14 11 4-4 4 4"/><path d="M18 16V7"/><path d="m2 16 4.039-9.69a.5.5 0 0 1 .923 0L11 16"/><path d="M3.304 13h6.392"/>',
    'a-arrow-down': '<path d="m14 12 4 4 4-4"/><path d="M18 16V7"/><path d="m2 16 4.039-9.69a.5.5 0 0 1 .923 0L11 16"/><path d="M3.304 13h6.392"/>',
    'type': '<path d="M12 4v16"/><path d="M4 7V5a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v2"/><path d="M9 20h6"/>',
    'keyboard': '<path d="M10 8h.01"/><path d="M12 12h.01"/><path d="M14 8h.01"/><path d="M16 12h.01"/><path d="M18 8h.01"/><path d="M6 8h.01"/><path d="M7 16h10"/><path d="M8 12h.01"/><rect width="20" height="16" x="2" y="4" rx="2"/>',
    'x': '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    'search': '<path d="m21 21-4.34-4.34"/><circle cx="11" cy="11" r="8"/>',
    'chevron-up': '<path d="m18 15-6-6-6 6"/>',
    'chevron-down': '<path d="m6 9 6 6 6-6"/>',
    'paperclip': '<path d="m16 6-8.414 8.586a2 2 0 0 0 2.829 2.829l8.414-8.586a4 4 0 1 0-5.657-5.657l-8.379 8.551a6 6 0 1 0 8.485 8.485l8.379-8.551"/>',
    'clipboard-copy': '<rect width="8" height="4" x="8" y="2" rx="1" ry="1"/><path d="M8 4H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/><path d="M16 4h2a2 2 0 0 1 2 2v4"/><path d="M21 14H11"/><path d="m15 10-4 4 4 4"/>',
    'circle-check': '<circle cx="12" cy="12" r="10"/><path d="m16 9-5.5 5.5L8 12"/>',
    'triangle-alert': '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
    'refresh-cw': '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
    'rotate-ccw': '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
    'zoom-in': '<circle cx="11" cy="11" r="8"/><line x1="21" x2="16.65" y1="21" y2="16.65"/><line x1="11" x2="11" y1="8" y2="14"/><line x1="8" x2="14" y1="11" y2="11"/>',
    'help-circle': '<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/>',
    'sparkles': '<path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"/>',
    'play': '<polygon points="6 3 20 12 6 21 6 3"/>',
    'pause': '<rect x="14" y="4" width="4" height="16" rx="1"/><rect x="6" y="4" width="4" height="16" rx="1"/>',
    'layers': '<path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"/><path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"/>',
    'git-branch': '<line x1="6" x2="6" y1="3" y2="15"/><circle cx="18" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M18 9a9 9 0 0 1-9 9"/>',
    'arrow-left-right': '<path d="M8 3 4 7l4 4"/><path d="M4 7h16"/><path d="m16 21 4-4-4-4"/><path d="M20 17H4"/>',
    'book-open': '<path d="M12 7v14"/><path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z"/>',
    'code-2': '<path d="m18 16 4-4-4-4"/><path d="m6 8-4 4 4 4"/><path d="m14.5 4-5 16"/>',
    'check': '<path d="M20 6 9 17l-5-5"/>',
    'compass': '<circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/>',
    'terminal': '<polyline points="4 17 10 11 4 5"/><line x1="12" x2="20" y1="19" y2="19"/>',
    'flip': '<path d="M8 3H5a2 2 0 0 0-2 2v14c0 1.1.9 2 2 2h3"/><path d="M16 3h3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-3"/><path d="M12 20v2"/><path d="M12 14v2"/><path d="M12 8v2"/><path d="M12 2v2"/>'
  };

  function renderIcon(name, extraClass) {
    var inner = LUCIDE_NODES[name] || '';
    var cls = extraClass ? ('wk-ico ' + extraClass) : 'wk-ico';
    return '<svg class="' + cls + '" viewBox="0 0 24 24" aria-hidden="true">' + inner + '</svg>';
  }

  var SIZE_STEPS = [
    { id: 'xs', scale: 0.85, pct: '85%' },
    { id: 'sm', scale: 0.92, pct: '92%' },
    { id: 'md', scale: 1.0,  pct: '100%' },
    { id: 'lg', scale: 1.08, pct: '108%' },
    { id: 'xl', scale: 1.16, pct: '116%' },
    { id: 'xxl', scale: 1.26, pct: '126%' }
  ];
  var SIZE_MAP = {};
  SIZE_STEPS.forEach(function (s, idx) { SIZE_MAP[s.id] = idx; });

  var pages = new Map();
  var pageOrder = [];
  var contents = new Map();
  var widgets = new Map();
  var figures = new Map();

  var currentPageId = null;
  var activeNavController = null;
  var started = false;
  var scaleToastTimer = 0;
  var state = { theme: 'light', font: 'sans', size: 'md', sidebarCollapsed: false, visited: {} };

  function bookMeta() {
    var snap = window.KB_MEMORY_SNAPSHOT || {};
    return { bookId: snap.bookId || 'book.unknown', version: snap.version || 'v1.0' };
  }
  function storagePrefix() { return 'wk:v1:' + encodeURIComponent(bookMeta().bookId) + ':'; }
  function safeReadStorage(key, fallback) {
    try { var raw = window.localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; }
    catch (e) { return fallback; }
  }
  function safeWriteStorage(key, value) {
    try { window.localStorage.setItem(key, JSON.stringify(value)); return true; }
    catch (e) { return false; }
  }
  function loadPersistedState() {
    var ui = safeReadStorage(storagePrefix() + 'ui', null);
    if (ui && typeof ui === 'object') {
      if (ui.theme === 'dark' || ui.theme === 'light') state.theme = ui.theme;
      if (ui.font === 'serif' || ui.font === 'sans') state.font = ui.font;
      if (typeof ui.size === 'string' && SIZE_MAP[ui.size] !== undefined) state.size = ui.size;
      if (typeof ui.sidebarCollapsed === 'boolean') state.sidebarCollapsed = ui.sidebarCollapsed;
      if (ui.visited && typeof ui.visited === 'object') state.visited = ui.visited;
    }
  }
  function saveUiState() {
    var prev = safeReadStorage(storagePrefix() + 'ui', {}) || {};
    prev.theme = state.theme;
    prev.font = state.font;
    prev.size = state.size;
    prev.sidebarCollapsed = state.sidebarCollapsed;
    prev.visited = state.visited;
    prev.lastPageId = currentPageId;
    return safeWriteStorage(storagePrefix() + 'ui', prev);
  }
  function $(id) { return document.getElementById(id); }

  function showScaleToast(msg) {
    var el = $('wkScaleToast');
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(scaleToastTimer);
    scaleToastTimer = setTimeout(function () { el.hidden = true; }, 1600);
  }

  function hydrateShellIcons() {
    if ($('wkSearchIcon')) $('wkSearchIcon').innerHTML = renderIcon('search');
    if ($('wkCollapseIcon')) $('wkCollapseIcon').innerHTML = renderIcon('panel-left-close');
    if ($('wkMenuIcon')) $('wkMenuIcon').innerHTML = renderIcon('panel-left-open');
    if ($('wkFontToggleBtn')) $('wkFontToggleBtn').innerHTML = renderIcon('type');
    if ($('wkSizeUpBtn')) $('wkSizeUpBtn').innerHTML = renderIcon('a-arrow-up');
    if ($('wkSizeDownBtn')) $('wkSizeDownBtn').innerHTML = renderIcon('a-arrow-down');
    if ($('wkShortcutBtn')) $('wkShortcutBtn').innerHTML = renderIcon('keyboard');
    if ($('wkTopBtn')) $('wkTopBtn').innerHTML = renderIcon('arrow-up');
    if ($('wkShortcutHeadIcon')) $('wkShortcutHeadIcon').innerHTML = renderIcon('keyboard');
    if ($('wkShortcutClose')) $('wkShortcutClose').innerHTML = renderIcon('x');
    if ($('wkGlossaryClose')) $('wkGlossaryClose').innerHTML = renderIcon('x');
    if ($('wkLbCloseIcon')) $('wkLbCloseIcon').innerHTML = renderIcon('x');
  }

  function applyTheme(theme) {
    state.theme = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', state.theme);
    if ($('wkThemeIcon')) $('wkThemeIcon').innerHTML = renderIcon(state.theme === 'dark' ? 'sun' : 'moon');
    if ($('wkThemeBtn')) {
      $('wkThemeBtn').title = state.theme === 'dark'
        ? '切换到浅色主题 (Shift+D)'
        : '切换到暗色主题 (Shift+D)';
    }
    saveUiState();
  }

  function applyReaderTuner(font, size, announce) {
    if (font === 'serif' || font === 'sans') state.font = font;
    if (typeof size === 'string' && SIZE_MAP[size] !== undefined) state.size = size;
    var idx = SIZE_MAP[state.size] !== undefined ? SIZE_MAP[state.size] : 2;
    var step = SIZE_STEPS[idx];
    document.documentElement.setAttribute('data-font', state.font);
    document.documentElement.setAttribute('data-size', step.id);
    document.documentElement.style.setProperty('--wk-reader-scale', String(step.scale));

    var fontBtn = $('wkFontToggleBtn');
    if (fontBtn) {
      fontBtn.classList.toggle('active', state.font === 'serif');
      fontBtn.title = state.font === 'serif'
        ? '当前衬线体 · 点击切换无衬线体'
        : '当前无衬线体 · 点击切换衬线体';
    }
    var upBtn = $('wkSizeUpBtn');
    var downBtn = $('wkSizeDownBtn');
    if (upBtn) {
      upBtn.disabled = idx >= SIZE_STEPS.length - 1;
      upBtn.title = '放大字号 (+) · 当前 ' + step.pct + '（共 ' + SIZE_STEPS.length + ' 档，按 0 重置）';
    }
    if (downBtn) {
      downBtn.disabled = idx <= 0;
      downBtn.title = '缩小字号 (-) · 当前 ' + step.pct + '（共 ' + SIZE_STEPS.length + ' 档，按 0 重置）';
    }
    // Legacy compatibility if older template still has single #wkSizeToggleBtn
    if ($('wkSizeToggleBtn')) {
      $('wkSizeToggleBtn').textContent = step.pct;
    }
    if (announce) {
      showScaleToast(announce === 'reset' ? ('字号已重置 · ' + step.pct) : ('阅读字号 · ' + step.pct + '（' + (idx + 1) + '/' + SIZE_STEPS.length + '）'));
    }
    saveUiState();
  }

  function stepFontSize(delta) {
    var idx = SIZE_MAP[state.size] !== undefined ? SIZE_MAP[state.size] : 2;
    var next = Math.max(0, Math.min(SIZE_STEPS.length - 1, idx + delta));
    if (next === idx) {
      showScaleToast(delta > 0 ? ('已是最大字号 · ' + SIZE_STEPS[idx].pct) : ('已是最小字号 · ' + SIZE_STEPS[idx].pct));
      return;
    }
    applyReaderTuner(state.font, SIZE_STEPS[next].id, 'step');
  }

  function resetFontSize() {
    applyReaderTuner(state.font, 'md', 'reset');
  }

  function applySidebarCollapsed(collapsed, persist) {
    state.sidebarCollapsed = Boolean(collapsed);
    document.body.classList.toggle('wk-side-collapsed', state.sidebarCollapsed);
    if (persist) saveUiState();
  }

  function toggleSidebar() {
    if (window.innerWidth > 980) {
      applySidebarCollapsed(!document.body.classList.contains('wk-side-collapsed'), true);
    } else if ($('wkSidebar') && $('wkBackdrop')) {
      $('wkSidebar').classList.toggle('open');
      $('wkBackdrop').classList.toggle('open');
    }
  }

  function closeMobileSidebar() {
    if ($('wkSidebar')) $('wkSidebar').classList.remove('open');
    if ($('wkBackdrop')) $('wkBackdrop').classList.remove('open');
  }

  function openShortcuts(show) {
    var pop = $('wkShortcutPop');
    var bd = $('wkShortcutBackdrop');
    if (!pop || !bd) return;
    var next = typeof show === 'boolean' ? show : pop.hidden;
    pop.hidden = !next;
    bd.hidden = !next;
  }

  function renderToc() {
    var toc = $('wkToc');
    if (!toc) return;
    toc.innerHTML = '';
    var lastGroup = null, visitedCount = 0;
    pageOrder.forEach(function (pid) {
      var spec = pages.get(pid);
      if (state.visited[pid]) visitedCount++;
      if (spec.group && spec.group !== lastGroup) {
        var gEl = document.createElement('div');
        gEl.className = 'wk-toc-group';
        gEl.textContent = spec.group;
        toc.appendChild(gEl);
        lastGroup = spec.group;
      }
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'wk-toc-item' + (pid === currentPageId ? ' active' : '') + (state.visited[pid] ? ' visited' : '');
      btn.setAttribute('data-wk-toc-page', pid);
      btn.innerHTML = '<span class="wk-toc-dot"></span><span></span>';
      btn.querySelector('span:last-child').textContent = spec.title;
      btn.addEventListener('click', function () { WK.navigate({ pageId: pid }); closeMobileSidebar(); });
      toc.appendChild(btn);
    });
    var total = pageOrder.length || 1;
    var pct = Math.round((visitedCount / total) * 100);
    if ($('wkReadPct')) $('wkReadPct').textContent = '你已经读了 ' + pct + ' %';
    if ($('wkProgressBar')) $('wkProgressBar').style.width = Math.max(8, pct) + '%';
    if ($('wkHeroProgress')) $('wkHeroProgress').textContent = '已掌握 ' + visitedCount + ' / ' + total + ' 篇';
    if ($('wkBookVer')) $('wkBookVer').textContent = bookMeta().version;
  }

  function renderPager() {
    var pager = $('wkPager');
    if (!pager) return;
    pager.innerHTML = '';
    var idx = pageOrder.indexOf(currentPageId);
    if (idx > 0) {
      var prevSpec = pages.get(pageOrder[idx - 1]);
      var prevBtn = document.createElement('button');
      prevBtn.type = 'button'; prevBtn.className = 'wk-pager-btn prev';
      prevBtn.innerHTML = '<span class="wk-pager-dir">' + renderIcon('arrow-left') + '<span>上一篇</span></span><span class="wk-pager-title"></span>';
      prevBtn.querySelector('.wk-pager-title').textContent = prevSpec.title;
      prevBtn.addEventListener('click', function () { WK.navigate({ pageId: prevSpec.id }); });
      pager.appendChild(prevBtn);
    }
    if (idx >= 0 && idx < pageOrder.length - 1) {
      var nextSpec = pages.get(pageOrder[idx + 1]);
      var nextBtn = document.createElement('button');
      nextBtn.type = 'button'; nextBtn.className = 'wk-pager-btn next';
      nextBtn.innerHTML = '<span class="wk-pager-dir"><span>下一篇</span>' + renderIcon('arrow-right') + '</span><span class="wk-pager-title"></span>';
      nextBtn.querySelector('.wk-pager-title').textContent = nextSpec.title;
      nextBtn.addEventListener('click', function () { WK.navigate({ pageId: nextSpec.id }); });
      pager.appendChild(nextBtn);
    }
  }

  function openLightbox(info) {
    var lb = $('wkLightbox'); if (!lb) return;
    $('wkLbImg').src = info.src; $('wkLbImg').alt = info.title || '';
    $('wkLbTitle').textContent = info.title || info.targetKey;
    lb.hidden = false;
  }
  function closeLightbox() { if ($('wkLightbox')) $('wkLightbox').hidden = true; }

  function runSearch(query) {
    var box = $('wkSearchResults'); if (!box) return;
    var q = (query || '').trim().toLowerCase();
    if (!q) { box.hidden = true; box.innerHTML = ''; return; }
    var hits = [];
    contents.forEach(function (c) {
      var hay = (c.title + ' ' + c.searchText).toLowerCase();
      var pos = hay.indexOf(q);
      if (pos >= 0) hits.push({ item: c, snippet: (c.title + ' ' + c.searchText).slice(Math.max(0, pos - 20), Math.max(0, pos - 20) + 68) });
    });
    box.innerHTML = '';
    if (!hits.length) {
      var none = document.createElement('div');
      none.style.cssText = 'padding:8px 10px;font-size:12px;color:var(--text-3);';
      none.textContent = '未找到匹配内容'; box.appendChild(none);
    } else {
      hits.slice(0, 10).forEach(function (h) {
        var btn = document.createElement('button');
        btn.type = 'button'; btn.className = 'wk-sr-item';
        btn.innerHTML = '<span class="wk-sr-title"></span><span class="wk-sr-snippet"></span>';
        btn.querySelector('.wk-sr-title').textContent = h.item.title;
        btn.querySelector('.wk-sr-snippet').textContent = '…' + h.snippet + '…';
        btn.addEventListener('click', function () { box.hidden = true; WK.navigate({ pageId: h.item.pageId, contentId: h.item.id }); closeMobileSidebar(); });
        box.appendChild(btn);
      });
    }
    box.hidden = false;
  }

  function isEditableTarget(el) {
    if (!el) return false;
    var tag = el.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || Boolean(el.isContentEditable);
  }

  function focusSearchInput() {
    var sInput = $('wkSearchInput');
    if (!sInput) return;
    if (window.innerWidth > 980 && document.body.classList.contains('wk-side-collapsed')) {
      applySidebarCollapsed(false, true);
    } else if (window.innerWidth <= 980 && $('wkSidebar') && !$('wkSidebar').classList.contains('open')) {
      $('wkSidebar').classList.add('open');
      if ($('wkBackdrop')) $('wkBackdrop').classList.add('open');
    }
    setTimeout(function () { sInput.focus(); sInput.select(); }, 40);
  }

  function stepChapter(delta) {
    var idx = pageOrder.indexOf(currentPageId);
    var next = idx + delta;
    if (next >= 0 && next < pageOrder.length) {
      WK.navigate({ pageId: pageOrder[next] });
    }
  }

  function bindGlobalUi() {
    if ($('wkThemeBtn')) $('wkThemeBtn').addEventListener('click', function () { applyTheme(state.theme === 'dark' ? 'light' : 'dark'); });
    if ($('wkFontToggleBtn')) $('wkFontToggleBtn').addEventListener('click', function () {
      var nextFont = state.font === 'serif' ? 'sans' : 'serif';
      applyReaderTuner(nextFont, state.size);
      showScaleToast(nextFont === 'serif' ? '已切换为衬线体' : '已切换为无衬线体');
    });
    if ($('wkSizeUpBtn')) {
      $('wkSizeUpBtn').addEventListener('click', function () { stepFontSize(1); });
      $('wkSizeUpBtn').addEventListener('dblclick', resetFontSize);
    }
    if ($('wkSizeDownBtn')) {
      $('wkSizeDownBtn').addEventListener('click', function () { stepFontSize(-1); });
      $('wkSizeDownBtn').addEventListener('dblclick', resetFontSize);
    }
    if ($('wkSizeToggleBtn')) {
      $('wkSizeToggleBtn').addEventListener('click', function () { stepFontSize(1); });
    }
    if ($('wkShortcutBtn')) $('wkShortcutBtn').addEventListener('click', function () { openShortcuts(); });
    if ($('wkShortcutClose')) $('wkShortcutClose').addEventListener('click', function () { openShortcuts(false); });
    if ($('wkShortcutBackdrop')) $('wkShortcutBackdrop').addEventListener('click', function () { openShortcuts(false); });
    if ($('wkCollapseBtn')) $('wkCollapseBtn').addEventListener('click', function () { applySidebarCollapsed(true, true); });
    if ($('wkTopBtn')) $('wkTopBtn').addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });
    if ($('wkMenuBtn')) $('wkMenuBtn').addEventListener('click', function () {
      if (window.innerWidth > 980) applySidebarCollapsed(false, true);
      else { $('wkSidebar').classList.toggle('open'); $('wkBackdrop').classList.toggle('open'); }
    });
    if ($('wkBackdrop')) $('wkBackdrop').addEventListener('click', closeMobileSidebar);
    if ($('wkLbCloseBtn')) $('wkLbCloseBtn').addEventListener('click', closeLightbox);
    if ($('wkLightbox')) $('wkLightbox').addEventListener('click', function (e) { if (e.target === this) closeLightbox(); });

    var sInput = $('wkSearchInput');
    if (sInput) {
      sInput.addEventListener('input', function () { runSearch(sInput.value); });
      document.addEventListener('click', function (e) { if (!e.target.closest('.wk-search-wrap') && $('wkSearchResults')) $('wkSearchResults').hidden = true; });
    }

    document.addEventListener('keydown', function (e) {
      var key = e.key || '';
      var low = key.toLowerCase();
      var editing = isEditableTarget(document.activeElement);

      // Ctrl+B / Cmd+B: toggle sidebar collapse/expand (works everywhere outside text editors)
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && low === 'b' && !editing) {
        e.preventDefault();
        toggleSidebar();
        return;
      }
      // Ctrl+K / Cmd+K: focus global search
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && low === 'k') {
        e.preventDefault();
        focusSearchInput();
        return;
      }
      if (key === 'Escape') {
        openShortcuts(false);
        closeLightbox();
        if ($('wkGlossaryPop')) $('wkGlossaryPop').hidden = true;
        if ($('wkSearchResults')) $('wkSearchResults').hidden = true;
        return;
      }
      if (editing) return;

      if (!e.ctrlKey && !e.metaKey && !e.altKey) {
        if (key === '?' || (key === '/' && e.shiftKey)) {
          e.preventDefault();
          openShortcuts();
        } else if (key === '/') {
          e.preventDefault();
          focusSearchInput();
        } else if (key === '+' || key === '=') {
          e.preventDefault();
          stepFontSize(1);
        } else if (key === '-') {
          e.preventDefault();
          stepFontSize(-1);
        } else if (key === '0') {
          e.preventDefault();
          resetFontSize();
        } else if (low === 'd' && e.shiftKey) {
          e.preventDefault();
          applyTheme(state.theme === 'dark' ? 'light' : 'dark');
        } else if (key === '[') {
          e.preventDefault();
          stepChapter(-1);
        } else if (key === ']') {
          e.preventDefault();
          stepChapter(1);
        }
      } else if (e.altKey && !e.ctrlKey && !e.metaKey) {
        if (key === 'ArrowLeft') { e.preventDefault(); stepChapter(-1); }
        else if (key === 'ArrowRight') { e.preventDefault(); stepChapter(1); }
      }
    });
  }

  var WK = {
    protocolVersion: 1,
    icon: renderIcon,
    stepFontSize: stepFontSize,
    resetFontSize: resetFontSize,
    toggleSidebar: toggleSidebar,
    openShortcuts: openShortcuts,
    registerPage: function (spec) {
      if (!spec || !spec.id) throw new Error('registerPage requires id');
      if (pages.has(spec.id)) throw new Error('Duplicate page id: ' + spec.id);
      pages.set(spec.id, spec); pageOrder.push(spec.id);
      return function () { pages.delete(spec.id); pageOrder = pageOrder.filter(function (x) { return x !== spec.id; }); };
    },
    registerContent: function (spec) {
      if (!spec || !spec.id || !spec.pageId) throw new Error('registerContent requires id and pageId');
      if (contents.has(spec.id)) throw new Error('Duplicate content id: ' + spec.id);
      contents.set(spec.id, spec); return function () { contents.delete(spec.id); };
    },
    registerWidget: function (spec) {
      if (!spec || !spec.id || !spec.pageId) throw new Error('registerWidget requires id and pageId');
      if (widgets.has(spec.id)) throw new Error('Duplicate widget id: ' + spec.id);
      widgets.set(spec.id, spec); return function () { widgets.delete(spec.id); };
    },
    registerFigure: function (spec) {
      if (!spec || !spec.id || !spec.targetKey) throw new Error('registerFigure requires id and targetKey');
      if (figures.has(spec.id)) throw new Error('Duplicate figure id: ' + spec.id);
      figures.set(spec.id, spec); return function () { figures.delete(spec.id); };
    },
    openFigure: function (targetKey) {
      var found = null; figures.forEach(function (f) { if (f.targetKey === targetKey) found = f; });
      if (found) openLightbox(found);
    },
    navigate: function (target) {
      if (!target || !target.pageId || !pages.has(target.pageId)) return Promise.resolve({ status: 'missing-target', target: target, reason: 'Page not registered' });
      if (activeNavController) activeNavController.abort();
      var controller = new AbortController(); activeNavController = controller;
      var spec = pages.get(target.pageId);
      return Promise.resolve().then(function () { return spec.prepare({ signal: controller.signal }); })
        .then(function (handle) {
          if (controller.signal.aborted) return { status: 'aborted', target: target };
          return Promise.resolve(handle && handle.ready).then(function () { return handle; });
        }).then(function () {
          if (controller.signal.aborted) return { status: 'aborted', target: target };
          document.querySelectorAll('.wk-page').forEach(function (el) { el.classList.toggle('active', el.getAttribute('data-wk-page') === target.pageId); });
          currentPageId = target.pageId; state.visited[target.pageId] = true; saveUiState();
          var pageNum = pageOrder.indexOf(target.pageId) + 1;
          if ($('wkCrumb')) $('wkCrumb').textContent = (spec.group ? spec.group + ' · ' : '') + spec.title;
          if ($('wkHeroKicker')) $('wkHeroKicker').textContent = (spec.group || 'WEB KNOWLEDGE') + ' · 第 ' + pageNum + ' / ' + pageOrder.length + ' 篇';
          if ($('wkHeroTitle')) $('wkHeroTitle').textContent = spec.title;
          if ($('wkHeroChapter')) $('wkHeroChapter').textContent = '章节 ' + pageNum + ' / ' + pageOrder.length;
          var imgMap = (window.KB_ASSETS_INLINE && window.KB_ASSETS_INLINE.images) || {};
          var heroId = spec.heroImage || null;
          var heroSrc = (heroId && imgMap[heroId]) ? imgMap[heroId] : null;
          if (!heroSrc) {
            var fallbackHeroIds = Object.keys(imgMap).filter(function (k) {
              return /^(?:hero|cover)[-_]/i.test(k) && /^data:image\//i.test(String(imgMap[k] || ''));
            }).sort();
            if (fallbackHeroIds.length) {
              heroSrc = imgMap[fallbackHeroIds[(Math.max(1, pageNum) - 1) % fallbackHeroIds.length]];
            }
          }
          if ($('wkHeroBg')) $('wkHeroBg').style.backgroundImage = heroSrc ? ('url("' + heroSrc + '")') : 'linear-gradient(135deg, #23384e 0%, #165e63 100%)';
          renderToc(); renderPager();
          if (target.widgetId && target.widgetState && widgets.has(target.widgetId)) {
            var w = widgets.get(target.widgetId);
            if (w.stateVersion !== target.widgetState.stateVersion) return { status: 'state-incompatible', target: target };
            return Promise.resolve(w.restoreState(target.widgetState.payload, { signal: controller.signal })).then(function () { return { status: 'located', target: target }; });
          }
          if (target.contentId) {
            var el = document.querySelector('[data-wk-content="' + target.contentId + '"]');
            if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'start' }); el.classList.add('wk-flash'); setTimeout(function () { el.classList.remove('wk-flash'); }, 1200); return { status: 'located', target: target }; }
          }
          window.scrollTo({ top: 0, behavior: 'auto' });
          return { status: 'located', target: target };
        }).catch(function (err) {
          if (controller.signal.aborted) return { status: 'aborted', target: target };
          return { status: 'prepare-failed', target: target, reason: String(err && err.message || err) };
        });
    },
    start: function () {
      if (started) return; started = true;
      loadPersistedState();
      hydrateShellIcons();
      applySidebarCollapsed(state.sidebarCollapsed, false);
      applyTheme(state.theme);
      applyReaderTuner(state.font, state.size);
      bindGlobalUi();
      var ui = safeReadStorage(storagePrefix() + 'ui', null);
      var initial = (ui && ui.lastPageId && pages.has(ui.lastPageId)) ? ui.lastPageId : pageOrder[0];
      if (initial) WK.navigate({ pageId: initial });
    }
  };
  window.WK = WK;
})();
