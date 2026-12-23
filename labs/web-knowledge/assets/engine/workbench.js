(function () {
  'use strict';

  // Safety guard: never mount in publish builds
  if (window.WK_BUILD_TARGET === 'publish') return;
  if (window.KB_MEMORY_SNAPSHOT && window.KB_MEMORY_SNAPSHOT.buildTarget === 'publish') return;

  // Pure-JS SHA-256 (deterministic under file:// where crypto.subtle may be unavailable)
  function sha256Hex(str) {
    var bytes = unescape(encodeURIComponent(str));
    var l = bytes.length;
    var words = [];
    for (var i = 0; i < l; i++) {
      words[i >> 2] |= bytes.charCodeAt(i) << (24 - (i % 4) * 8);
    }
    words[l >> 2] |= 0x80 << (24 - (l % 4) * 8);
    words[(((l + 8) >> 6) << 4) + 15] = l * 8;
    var K = [
      0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
      0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
      0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
      0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
      0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
      0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
      0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
      0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2
    ];
    var H = [
      0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,
      0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19
    ];
    var W = new Array(64);
    for (var j = 0; j < words.length; j += 16) {
      var a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
      for (var t = 0; t < 64; t++) {
        if (t < 16) {
          W[t] = words[j + t] | 0;
        } else {
          var s0 = ((W[t - 15] >>> 7) | (W[t - 15] << 25)) ^ ((W[t - 15] >>> 18) | (W[t - 15] << 14)) ^ (W[t - 15] >>> 3);
          var s1 = ((W[t - 2] >>> 17) | (W[t - 2] << 15)) ^ ((W[t - 2] >>> 19) | (W[t - 2] << 13)) ^ (W[t - 2] >>> 10);
          W[t] = (W[t - 16] + s0 + W[t - 7] + s1) | 0;
        }
        var S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
        var ch = (e & f) ^ (~e & g);
        var temp1 = (h + S1 + ch + K[t] + W[t]) | 0;
        var S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
        var maj = (a & b) ^ (a & c) ^ (b & c);
        var temp2 = (S0 + maj) | 0;
        h = g; g = f; f = e; e = (d + temp1) | 0;
        d = c; c = b; b = a; a = (temp1 + temp2) | 0;
      }
      H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0;
      H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
    }
    var hex = '';
    for (var k = 0; k < 8; k++) hex += ((H[k] >>> 0).toString(16)).padStart(8, '0');
    return hex;
  }

  function canonicalJson(val) {
    if (val === null || typeof val !== 'object') return JSON.stringify(val);
    if (Array.isArray(val)) return '[' + val.map(canonicalJson).join(',') + ']';
    var keys = Object.keys(val).sort();
    return '{' + keys.map(function (k) { return JSON.stringify(k) + ':' + canonicalJson(val[k]); }).join(',') + '}';
  }

  function compareIdentity(a, b) {
    if (a.bookId !== b.bookId) return a.bookId < b.bookId ? -1 : 1;
    if (a.annotationId !== b.annotationId) return a.annotationId < b.annotationId ? -1 : 1;
    if (a.revision !== b.revision) return a.revision - b.revision;
    if (a.contentHash !== b.contentHash) return a.contentHash < b.contentHash ? -1 : 1;
    return 0;
  }

  function computeAnnotationHash(payload) {
    var parents = (payload.parents || []).slice().sort(compareIdentity);
    var canonicalInput = {
      parents: parents,
      target: payload.target,
      widgetState: payload.widgetState === undefined ? null : payload.widgetState,
      feedbackType: payload.feedbackType || '没听懂',
      memoryRef: payload.memoryRef === undefined ? null : payload.memoryRef,
      memoryLabel: payload.memoryLabel === undefined ? null : payload.memoryLabel,
      feedback: String(payload.feedback || ''),
      promoteToMemory: Boolean(payload.promoteToMemory),
      extensions: payload.extensions || {}
    };
    return sha256Hex(canonicalJson(canonicalInput));
  }

  function uid(prefix) {
    return prefix + '.' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
  }

  function revKey(r) {
    return r.bookId + '|' + r.annotationId + '|' + r.revision + '|' + r.contentHash;
  }

  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function toneFor(r) {
    if (r.target && r.target.kind === 'figure') return 'figure';
    var ft = String(r.feedbackType || '');
    if (r.promoteToMemory || ft.indexOf('风格') >= 0) return 'style';
    if (ft.indexOf('展开') >= 0 || ft.indexOf('深挖') >= 0) return 'deep';
    return 'default';
  }

  // Official Lucide v1.70.0 (ISC License) inline SVG vectors — zero Unicode/emoji UI icons, zero CDN dependencies
  var WB_LUCIDE_NODES = {
    'pencil': '<path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"/><path d="m15 5 4 4"/>',
    'highlighter': '<path d="m9 11-6 6v3h9l3-3"/><path d="m22 12-4.6 4.6a2 2 0 0 1-2.8 0l-5.2-5.2a2 2 0 0 1 0-2.8L14 4"/>',
    'clipboard-copy': '<rect width="8" height="4" x="8" y="2" rx="1" ry="1"/><path d="M8 4H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/><path d="M16 4h2a2 2 0 0 1 2 2v4"/><path d="M21 14H11"/><path d="m15 10-4 4 4 4"/>',
    'inbox': '<polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>',
    'eye': '<path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/>',
    'eye-off': '<path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49"/><path d="M14.084 14.158a3 3 0 0 1-4.242-4.242"/><path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143"/><path d="m2 2 20 20"/>',
    'chevron-up': '<path d="m18 15-6-6-6 6"/>',
    'chevron-down': '<path d="m6 9 6 6 6-6"/>',
    'trash': '<path d="M10 11v6"/><path d="M14 11v6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M3 6h18"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
    'rotate-ccw': '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
    'grip-vertical': '<circle cx="9" cy="12" r="1"/><circle cx="9" cy="5" r="1"/><circle cx="9" cy="19" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="15" cy="5" r="1"/><circle cx="15" cy="19" r="1"/>',
    'x': '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    'star': '<path d="M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z"/>',
    'palette': '<path d="M12 22a1 1 0 0 1 0-20 10 9 0 0 1 10 9 5 5 0 0 1-5 5h-2.25a1.75 1.75 0 0 0-1.4 2.8l.3.4a1.75 1.75 0 0 1-1.4 2.8z"/><circle cx="13.5" cy="6.5" r=".5" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".5" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".5" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".5" fill="currentColor"/>',
    'download': '<path d="M12 15V3"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/>',
    'upload': '<path d="M12 3v12"/><path d="m17 8-5-5-5 5"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>',
    'arrow-up-down': '<path d="m21 16-4 4-4-4"/><path d="M17 20V4"/><path d="m3 8 4-4 4 4"/><path d="M7 4v16"/>',
    'arrow-up': '<path d="m5 12 7-7 7 7"/><path d="M12 19V5"/>',
    'image': '<rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>',
    'map-pin': '<path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>',
    'circle-help': '<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/>',
    'lightbulb': '<path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/>',
    'file-text': '<path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z"/><path d="M14 2v5a1 1 0 0 0 1 1h5"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/>',
    'refresh-cw': '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
    'plus': '<path d="M5 12h14"/><path d="M12 5v14"/>',
    'message-square': '<path d="M22 17a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 21.286V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2z"/>',
    'layers': '<path d="M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z"/><path d="M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12"/><path d="M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17"/>'
  };

  function wbIcon(name, size) {
    var inner = WB_LUCIDE_NODES[name] || '';
    var sz = size ? (' width="' + size + '" height="' + size + '"') : '';
    return '<svg class="wk-wb-ico" viewBox="0 0 24 24"' + sz + ' aria-hidden="true">' + inner + '</svg>';
  }

  var DEFAULT_FEEDBACK_TYPES = [
    { id: '没听懂', label: '没听懂', icon: 'circle-help', quick: true },
    { id: '配图有问题/不够细致', label: '配图有问题 / 不够细致', icon: 'image', quick: false },
    { id: '表述不准确', label: '表述不准确', icon: 'pencil', quick: true },
    { id: '风格/基调/设计原则', label: '风格 / 基调 / 设计原则', icon: 'palette', quick: true },
    { id: '想展开细讲', label: '想展开细讲', icon: 'plus', quick: true }
  ];

  var DEFAULT_ROOT_CAUSES = [
    '缺熟悉类比',
    '术语跳跃/缺前置',
    '讲得不够细致',
    '表述太抽象',
    '和直觉冲突',
    '案例没对上',
    '写作基调调整',
    '前端页面/配图交互'
  ];

  var DEFAULT_MEMORY_GROUPS = [
    { kind: 'group', id: 'dim.writing-style', label: '写作风格', icon: 'pencil' },
    { kind: 'group', id: 'dim.diagram-style', label: '作图风格', icon: 'image' },
    { kind: 'group', id: 'dim.frontend-design', label: '前端页面设计', icon: 'layers' },
    { kind: 'group', id: 'dim.knowledge-curation', label: '内容与沉淀', icon: 'file-text' }
  ];

  var SUPPORTED_STATE_SCHEMA = 1;
  var SKIP_TEXT_SELECTOR = 'script, style, svg, textarea, input, button, .wk-wb-sec-btn, .wk-wb-sec-badge, .wk-wb-hl-idx, .wk-wb-fig-overlay, .wk-wb-fig-bar, .wk-wb-fig-quick, .wk-wb-inline-tray';

  var wb = {
    mounted: false,
    annotating: false,
    drawerOpen: false,
    drawerTab: 'notes',
    notesHidden: false,
    activeFilter: 'pending',
    activeRevKey: null,
    hoverRevKey: null,
    readOnlyGuard: false,
    revisions: [],
    dismissedKeys: {},
    collapsedKeys: {},
    consumedKeys: {},
    newlyConsumedCount: 0,
    pendingDraft: null,
    selDraft: null,
    observer: null,
    bodyObserver: null,
    resizeObserver: null,
    layoutRaf: 0,
    repositionTimer: 0,
    anchorMap: {},
    cardMap: {}
  };

  function bookMeta() {
    var snap = window.KB_MEMORY_SNAPSHOT || {};
    return {
      bookId: snap.bookId || 'book.unknown',
      version: snap.version || 'v1.0',
      entries: Array.isArray(snap.entries) ? snap.entries : [],
      groups: Array.isArray(snap.groups) ? snap.groups : [],
      migrations: Array.isArray(snap.migrations) ? snap.migrations : [],
      consumptions: Array.isArray(snap.consumptions) ? snap.consumptions : []
    };
  }

  function wbConfig() {
    var cfg = window.WK_WORKBENCH_CONFIG || {};
    return {
      feedbackTypes: Array.isArray(cfg.feedbackTypes) && cfg.feedbackTypes.length ? cfg.feedbackTypes : DEFAULT_FEEDBACK_TYPES,
      rootCauses: Array.isArray(cfg.rootCauses) && cfg.rootCauses.length ? cfg.rootCauses : DEFAULT_ROOT_CAUSES,
      defaultMemoryGroups: Array.isArray(cfg.memoryDimensions) && cfg.memoryDimensions.length ? cfg.memoryDimensions : DEFAULT_MEMORY_GROUPS
    };
  }

  function memoryDimensions() {
    var meta = bookMeta();
    var cfg = wbConfig();
    var dims = [];
    if (meta.groups.length) {
      meta.groups.forEach(function (g) {
        dims.push({ kind: 'group', id: g.id, label: (g.display && g.display.title) || g.id });
      });
    }
    cfg.defaultMemoryGroups.forEach(function (d) {
      if (!dims.some(function (x) { return x.id === d.id || x.label === d.label; })) {
        dims.push(d);
      }
    });
    return dims;
  }

  function storagePrefix() {
    return 'wk:v1:' + encodeURIComponent(bookMeta().bookId) + ':';
  }

  function safeRead(key, fallback) {
    try {
      var raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function safeWrite(key, val) {
    if (wb.readOnlyGuard) return false;
    try {
      window.localStorage.setItem(key, JSON.stringify(val));
      return true;
    } catch (e) {
      return false;
    }
  }

  function loadStorage() {
    var p = storagePrefix();
    var schemaMeta = safeRead(p + 'schema', null);
    if (schemaMeta && typeof schemaMeta.stateSchemaVersion === 'number' && schemaMeta.stateSchemaVersion > SUPPORTED_STATE_SCHEMA) {
      wb.readOnlyGuard = true;
    }

    var revMap = {};
    var legacyRevs = safeRead(p + 'revisions', []);
    if (Array.isArray(legacyRevs)) {
      legacyRevs.forEach(function (r) { if (r && r.contentHash) revMap[revKey(r)] = r; });
    }
    try {
      var revPrefix = p + 'rev:';
      for (var i = 0; i < window.localStorage.length; i++) {
        var k = window.localStorage.key(i);
        if (k && k.indexOf(revPrefix) === 0) {
          var item = safeRead(k, null);
          if (item && item.contentHash) revMap[revKey(item)] = item;
        }
      }
    } catch (e) {}
    wb.revisions = Object.keys(revMap).map(function (k) { return revMap[k]; });
    wb.revisions.sort(function (a, b) {
      return String(a.createdAt || '').localeCompare(String(b.createdAt || ''));
    });

    var ui = safeRead(p + 'ui', null);
    if (ui && typeof ui === 'object') {
      if (ui.dismissedKeys && typeof ui.dismissedKeys === 'object') {
        wb.dismissedKeys = ui.dismissedKeys;
      }
      if (ui.collapsedKeys && typeof ui.collapsedKeys === 'object') {
        wb.collapsedKeys = ui.collapsedKeys;
      }
      if (typeof ui.notesHidden === 'boolean') {
        wb.notesHidden = ui.notesHidden;
      }
    }

    var consumed = safeRead(p + 'consumed', {});
    wb.consumedKeys = (consumed && typeof consumed === 'object') ? consumed : {};

    var meta = bookMeta();
    var newlyConsumed = 0;
    meta.consumptions.forEach(function (c) {
      if (c && c.outcome === 'resolved') {
        var k = revKey(c);
        if (!wb.consumedKeys[k]) {
          wb.consumedKeys[k] = c.targetVersion || meta.version;
          if (revMap[k]) newlyConsumed++;
        }
      }
    });
    wb.newlyConsumedCount = newlyConsumed;
    if (newlyConsumed > 0 && !wb.readOnlyGuard) {
      safeWrite(p + 'consumed', wb.consumedKeys);
    }
  }

  function persistRevision(record) {
    if (wb.readOnlyGuard) return false;
    var p = storagePrefix();
    var okSingle = safeWrite(p + 'rev:' + revKey(record), record);
    if (!okSingle) return false;
    safeWrite(p + 'revisions', wb.revisions);
    safeWrite(p + 'schema', { protocolVersion: 1, stateSchemaVersion: SUPPORTED_STATE_SCHEMA });
    return true;
  }

  function persistUiFlag(patch) {
    var p = storagePrefix();
    var ui = safeRead(p + 'ui', {}) || {};
    Object.keys(patch).forEach(function (k) { ui[k] = patch[k]; });
    return safeWrite(p + 'ui', ui);
  }

  function allHeads() {
    var parentSet = {};
    wb.revisions.forEach(function (r) {
      (r.parents || []).forEach(function (pr) {
        parentSet[revKey(pr)] = true;
      });
    });
    return wb.revisions.filter(function (r) {
      return !parentSet[revKey(r)];
    });
  }

  function activeHeads() {
    return allHeads().filter(function (r) {
      var k = revKey(r);
      return !wb.consumedKeys[k] && !wb.dismissedKeys[k];
    });
  }

  function resolvedHeads() {
    return allHeads().filter(function (r) {
      return Boolean(wb.consumedKeys[revKey(r)]);
    });
  }

  function dismissedHeads() {
    return allHeads().filter(function (r) {
      var k = revKey(r);
      return !wb.consumedKeys[k] && Boolean(wb.dismissedKeys[k]);
    });
  }

  function cleanHeadingText(el) {
    if (!el) return '';
    var clone = el.cloneNode(true);
    clone.querySelectorAll('.wk-wb-sec-btn, .wk-wb-sec-badge, .wk-wb-hl-idx').forEach(function (n) { n.remove(); });
    return clone.textContent.trim();
  }

  function pageTitleFor(pageId) {
    if (!pageId) return '当前页';
    var pageEl = document.querySelector('[data-wk-page="' + pageId + '"]');
    if (pageEl) {
      var h = pageEl.querySelector('h1, h2');
      if (h) return cleanHeadingText(h).slice(0, 42);
    }
    var pagesData = window.BK_BOOK_DATA && Array.isArray(window.BK_BOOK_DATA.pages) ? window.BK_BOOK_DATA.pages : null;
    if (pagesData) {
      for (var i = 0; i < pagesData.length; i++) {
        if (pagesData[i] && pagesData[i].id === pageId && pagesData[i].title) {
          return String(pagesData[i].title).slice(0, 42);
        }
      }
    }
    return pageId;
  }

  function currentPageId() {
    var active = document.querySelector('.wk-page.active[data-wk-page]');
    if (active) return active.getAttribute('data-wk-page');
    var first = document.querySelector('[data-wk-page]');
    return first ? first.getAttribute('data-wk-page') : 'page.root';
  }

  function currentPageEl() {
    return document.querySelector('.wk-page.active[data-wk-page]') || document.querySelector('[data-wk-page]');
  }

  function readerEl() {
    return document.querySelector('#wkReader, .wk-article-card, .wk-paper-sheet, main');
  }

  function computeAnalytics() {
    var pending = activeHeads();
    var all = pending.concat(resolvedHeads());
    var byPage = {};
    var byCause = {};
    var figCount = 0;
    var styleCount = 0;

    pending.forEach(function (r) {
      var pt = pageTitleFor(r.target && r.target.pageId);
      byPage[pt] = (byPage[pt] || 0) + 1;
      if ((r.target && r.target.kind === 'figure') || (r.feedbackType || '').indexOf('配图') >= 0) figCount++;
      if (r.promoteToMemory || (r.feedbackType || '').indexOf('风格') >= 0) styleCount++;
      var causes = (r.extensions && Array.isArray(r.extensions.rootCauses)) ? r.extensions.rootCauses : [];
      causes.forEach(function (c) { byCause[c] = (byCause[c] || 0) + 1; });
    });

    var topPages = Object.keys(byPage).map(function (k) { return { label: k, count: byPage[k] }; })
      .sort(function (a, b) { return b.count - a.count; });
    var topCauses = Object.keys(byCause).map(function (k) { return { label: k, count: byCause[k] }; })
      .sort(function (a, b) { return b.count - a.count; });

    var advice = [];
    if (!pending.length) {
      advice.push('还没有新的待处理批注。直接在正文划词、或开启「批注模式」在图上拉红框，标注会直接沉淀在页边，写完可直接在右上角一键复制给 AI。');
    } else {
      if (topCauses.length) {
        var topC = topCauses.slice(0, 2).map(function (x) { return '「' + x.label + '」(' + x.count + '次)'; }).join('、');
        advice.push('当前最集中的理解阻力来自 ' + topC + '——下一轮修订优先针对这类表达做结构性改写，而不是只改局部字眼。');
      }
      if (topPages.length) {
        advice.push('高频卡点集中在「' + topPages[0].label + '」(' + topPages[0].count + ' 条)，建议优先重构该讲的铺垫顺序或补充直觉图示。');
      }
      if (figCount > 0) {
        advice.push('本轮包含 ' + figCount + ' 条配图/图形批注：直接点页边卡片上的「复制带红框标注图」连同反馈包一起发给 AI，避免仅凭坐标猜画面。');
      }
      if (styleCount > 0) {
        advice.push('共有 ' + styleCount + ' 条被标记为风格基调或长期规范——AI 修订后应唯一写回本书 references/ 并在下一版同步展示。');
      }
    }

    return {
      pendingCount: pending.length,
      resolvedCount: resolvedHeads().length,
      figCount: figCount,
      styleCount: styleCount,
      totalTracked: all.length,
      topPages: topPages,
      topCauses: topCauses,
      advice: advice
    };
  }

  function buildFeedbackPackage(mode) {
    var meta = bookMeta();
    var heads = activeHeads();
    var analytics = computeAnalytics();
    var pkgId = uid('pkg');
    var pkg = {
      protocolVersion: 1,
      feedbackPackageId: pkgId,
      bookId: meta.bookId,
      sourceVersion: meta.version,
      exportedAt: new Date().toISOString(),
      analytics: {
        topPages: analytics.topPages,
        topCauses: analytics.topCauses
      },
      annotations: heads
    };

    var lines = [];
    if (mode === 'writing-review') {
      lines.push('# Web Knowledge 写作风格复盘与进化建议');
      lines.push('');
      lines.push('- bookId: `' + meta.bookId + '`');
      lines.push('- sourceVersion: `' + meta.version + '`');
      lines.push('- 待处理批注数: ' + heads.length);
      lines.push('');
      lines.push('## 一、困惑根因聚类（写作短板诊断）');
      if (analytics.topCauses.length) {
        analytics.topCauses.forEach(function (c) { lines.push('- ' + c.label + '：' + c.count + ' 次'); });
      } else {
        lines.push('- （本轮尚未勾选根因标签）');
      }
      lines.push('');
      lines.push('## 二、高频卡点章节');
      if (analytics.topPages.length) {
        analytics.topPages.forEach(function (p) { lines.push('- ' + p.label + '：' + p.count + ' 条'); });
      } else {
        lines.push('- 暂无');
      }
      lines.push('');
      lines.push('## 三、标记为风格 / 长期规范的反馈');
      var styleHeads = heads.filter(function (r) { return r.promoteToMemory || (r.feedbackType || '').indexOf('风格') >= 0; });
      if (!styleHeads.length) {
        lines.push('- 暂无明确勾选长期规范的条目。');
      } else {
        styleHeads.forEach(function (r, idx) {
          lines.push((idx + 1) + '. [' + (r.memoryLabel || '未指定维度') + '] ' + r.feedback);
        });
      }
      lines.push('');
      lines.push('## 四、请 AI 输出');
      lines.push('1. 基于上述根因分布，总结本书当前写作/作图风格的 2–3 个系统性问题；');
      lines.push('2. 给出可唯一写回本书 `references/` 的可执行规则红线（先保持 `documented`，待真实验收后再升 `verified`）。');
      return { json: pkg, markdown: lines.join('\n') };
    }

    lines.push('# Web Knowledge 闭环反馈修订包');
    lines.push('');
    lines.push('请按 `web-knowledge` 的反馈迭代协议（`iterate-from-feedback.md`）处理以下批注：');
    lines.push('1. 仅对实际完整处理的批注写入标准 `consumption-receipt` JSON 回执（严格匹配四元组 `bookId + annotationId + revision + contentHash`）；');
    lines.push('2. 标记 `promoteToMemory: true` 或风格红线的条目，唯一写回本书 `references/` 对应条目并同步 `references/index.md`；');
    lines.push('3. 递增书版本并重建 `dev` 与 `publish` 产物。');
    lines.push('');
    lines.push('- bookId: `' + meta.bookId + '`');
    lines.push('- sourceVersion: `' + meta.version + '`');
    lines.push('- feedbackPackageId: `' + pkgId + '`');
    lines.push('- 待处理批注数: ' + heads.length);
    if (analytics.topCauses.length) {
      lines.push('- 本轮高频根因: ' + analytics.topCauses.map(function (c) { return c.label + '(' + c.count + ')'; }).join('、'));
    }
    lines.push('');

    heads.forEach(function (r, idx) {
      lines.push('## ' + (idx + 1) + '. [' + r.feedbackType + '] ' + r.annotationId + ' (rev ' + r.revision + ')');
      lines.push('- identity: `bookId=' + r.bookId + '` | `annotationId=' + r.annotationId + '` | `revision=' + r.revision + '` | `contentHash=' + r.contentHash + '`');
      lines.push('- 位置: `' + r.target.pageId + '` (' + pageTitleFor(r.target.pageId) + ')' + (r.target.contentId ? ' · content=`' + r.target.contentId + '`' : ''));
      if (r.memoryRef || r.memoryLabel) {
        lines.push('- 沉淀归属维度: ' + (r.memoryLabel || '') + (r.memoryRef ? ' (`' + r.memoryRef.kind + ':' + r.memoryRef.id + '`)' : ''));
      }
      var causes = (r.extensions && r.extensions.rootCauses) || [];
      if (causes.length) lines.push('- 困惑根因: ' + causes.join(' / '));
      if (r.target.kind === 'text' && r.target.quote && r.target.quote.exact) {
        lines.push('- 原文摘录：> ' + r.target.quote.exact);
      } else if (r.target.kind === 'figure') {
        var sh = r.target.shape;
        var posDesc = sh.kind === 'rect'
          ? ('红框 x=' + sh.x.toFixed(3) + ', y=' + sh.y.toFixed(3) + ', w=' + sh.width.toFixed(3) + ', h=' + sh.height.toFixed(3))
          : ('图钉 x=' + sh.x.toFixed(3) + ', y=' + sh.y.toFixed(3));
        lines.push('- 图形定位: `' + r.target.targetKey + '` (`figureRevision=' + r.target.figureRevision + '`, ' + posDesc + ')');
      }
      lines.push('- 反馈意见：' + r.feedback);
      if (r.promoteToMemory) lines.push('- 长期沉淀：是（请评估并唯一写回本书 `references/` 规则红线）');
      lines.push('');
    });

    return { json: pkg, markdown: lines.join('\n') };
  }

  function copyText(str, okMsg, failMsg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(str).then(function () {
        showToast(okMsg);
      }).catch(function () {
        fallbackCopy(str, okMsg, failMsg);
      });
    } else {
      fallbackCopy(str, okMsg, failMsg);
    }
  }

  function fallbackCopy(str, okMsg, failMsg) {
    try {
      var ta = document.createElement('textarea');
      ta.value = str;
      ta.style.cssText = 'position:fixed;left:-9999px;top:0;';
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      showToast(ok ? okMsg : failMsg);
    } catch (e) {
      showToast(failMsg);
    }
  }

  function showToast(msg, opts) {
    opts = opts || {};
    var duration = opts.duration || (opts.actionLabel ? 8000 : 3400);
    function renderInto(el) {
      el.innerHTML = '';
      var span = document.createElement('span');
      span.className = 'wk-wb-toast-text';
      span.textContent = msg;
      el.appendChild(span);
      if (opts.actionLabel && typeof opts.onAction === 'function') {
        var act = document.createElement('button');
        act.type = 'button';
        act.className = 'wk-wb-toast-act';
        act.textContent = opts.actionLabel;
        act.addEventListener('click', function () {
          clearTimeout(el._tm);
          el.hidden = true;
          opts.onAction();
        });
        el.appendChild(act);
      }
      el.hidden = false;
      clearTimeout(el._tm);
      el._tm = setTimeout(function () { el.hidden = true; }, duration);
    }
    var t = document.getElementById('wkWbToast');
    if (t && wb.drawerOpen) {
      renderInto(t);
      return;
    }
    var ft = document.getElementById('wkWbFloatToast');
    if (ft) renderInto(ft);
  }

  // Render annotated figure PNG (image or SVG + red pins/rects)
  function renderAnnotatedFigureBlob(targetKey, callback) {
    var figEl = document.querySelector('[data-wk-figure="' + targetKey + '"]');
    if (!figEl) { callback(new Error('找不到图形元素')); return; }
    var figRevs = (window.KB_ASSETS_INLINE && window.KB_ASSETS_INLINE.figureRevisions) || {};
    var curRev = figRevs[targetKey] || 'unversioned';
    var anns = activeHeads().filter(function (r) {
      return r.target && r.target.kind === 'figure' && r.target.targetKey === targetKey &&
        (!r.target.figureRevision || r.target.figureRevision === curRev);
    });
    var img = figEl.querySelector('img');
    var svg = figEl.querySelector('svg');

    function drawOnCanvas(sourceEl, w, h) {
      var canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      var ctx = canvas.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(sourceEl, 0, 0, w, h);

      var scale = Math.max(1, w / 900);
      anns.forEach(function (r, idx) {
        var sh = r.target.shape;
        if (!sh) return;
        ctx.strokeStyle = '#d93829';
        ctx.lineWidth = 3 * scale;
        var bx, by;
        if (sh.kind === 'rect') {
          var rx = sh.x * w, ry = sh.y * h, rw = sh.width * w, rh = sh.height * h;
          ctx.fillStyle = 'rgba(217, 56, 41, 0.14)';
          ctx.fillRect(rx, ry, rw, rh);
          ctx.strokeRect(rx, ry, rw, rh);
          bx = rx; by = ry;
        } else {
          bx = sh.x * w; by = sh.y * h;
        }
        var rad = 13 * scale;
        ctx.beginPath();
        ctx.arc(bx, by, rad, 0, Math.PI * 2);
        ctx.fillStyle = '#d93829';
        ctx.fill();
        ctx.lineWidth = 2.2 * scale;
        ctx.strokeStyle = '#ffffff';
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold ' + Math.round(13 * scale) + 'px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(idx + 1), bx, by + 0.5);
      });

      canvas.toBlob(function (blob) {
        if (!blob) callback(new Error('PNG 导出失败'));
        else callback(null, blob);
      }, 'image/png');
    }

    if (img && img.complete && img.naturalWidth > 0) {
      try { drawOnCanvas(img, img.naturalWidth, img.naturalHeight); } catch (e) { callback(e); }
    } else if (svg) {
      var rect = svg.getBoundingClientRect();
      var xml = new XMLSerializer().serializeToString(svg);
      var svgBlob = new Blob([xml], { type: 'image/svg+xml;charset=utf-8' });
      var url = URL.createObjectURL(svgBlob);
      var tmpImg = new Image();
      tmpImg.onload = function () {
        try { drawOnCanvas(tmpImg, Math.max(800, Math.round(rect.width * 2)), Math.max(400, Math.round(rect.height * 2))); }
        catch (e) { callback(e); }
        finally { URL.revokeObjectURL(url); }
      };
      tmpImg.onerror = function () { URL.revokeObjectURL(url); callback(new Error('SVG 渲染失败')); };
      tmpImg.src = url;
    } else {
      callback(new Error('当前图形不支持直接导出'));
    }
  }

  function exportAnnotatedFigure(targetKey, downloadOnly) {
    renderAnnotatedFigureBlob(targetKey, function (err, blob) {
      if (err) { showToast('标注图导出失败：' + err.message); return; }
      if (!downloadOnly && navigator.clipboard && window.ClipboardItem) {
        navigator.clipboard.write([new window.ClipboardItem({ 'image/png': blob })]).then(function () {
          showToast('已复制带红框标注图到剪贴板！可直接 Cmd+V 粘贴给 AI。');
        }).catch(function () {
          triggerBlobDownload(blob, targetKey + '-annotated.png');
          showToast('剪贴板不支持直接写图片，已自动下载带红框标注图 PNG。');
        });
      } else {
        triggerBlobDownload(blob, targetKey + '-annotated.png');
        showToast('已下载带红框标注图 PNG。');
      }
    });
  }

  function triggerBlobDownload(blob, filename) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  }

  // =========================================================================
  // Clean DOM Text Index & Exact Quote Anchoring (<mark class="wk-wb-hl">)
  // =========================================================================
  function collectTextSegments(container) {
    var segments = [];
    var fullText = '';
    if (!container || !document.createTreeWalker) return { segments: segments, fullText: fullText };
    var walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT, {
      acceptNode: function (node) {
        if (!node.nodeValue) return NodeFilter.FILTER_REJECT;
        var parent = node.parentElement;
        if (!parent || (parent.closest && parent.closest(SKIP_TEXT_SELECTOR))) {
          return NodeFilter.FILTER_REJECT;
        }
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    var node;
    while ((node = walker.nextNode())) {
      var start = fullText.length;
      fullText += node.nodeValue;
      segments.push({ node: node, start: start, end: fullText.length });
    }
    return { segments: segments, fullText: fullText };
  }

  function suffixOverlap(a, b) {
    if (!a || !b) return 0;
    var n = 0;
    var max = Math.min(a.length, b.length);
    while (n < max && a.charCodeAt(a.length - 1 - n) === b.charCodeAt(b.length - 1 - n)) n++;
    return n;
  }

  function prefixOverlap(a, b) {
    if (!a || !b) return 0;
    var n = 0;
    var max = Math.min(a.length, b.length);
    while (n < max && a.charCodeAt(n) === b.charCodeAt(n)) n++;
    return n;
  }

  function findQuoteSpan(fullText, quote) {
    if (!quote || !quote.exact) return null;
    var exact = quote.exact;
    var candidates = [];
    var pos = 0;
    var occ = 0;
    while (true) {
      var idx = fullText.indexOf(exact, pos);
      if (idx < 0) break;
      candidates.push({ start: idx, end: idx + exact.length, occ: occ });
      pos = idx + Math.max(1, exact.length);
      occ++;
    }

    // Fallback: whitespace-normalized match (handles HTML formatting/newlines)
    if (!candidates.length) {
      var normExact = exact.replace(/\s+/g, ' ').trim();
      if (normExact.length >= 2) {
        var normText = '';
        var idxMap = [];
        var inSpace = false;
        for (var i = 0; i < fullText.length; i++) {
          var ch = fullText[i];
          if (/\s/.test(ch)) {
            if (!inSpace && normText.length > 0) {
              normText += ' ';
              idxMap.push(i);
              inSpace = true;
            }
          } else {
            normText += ch;
            idxMap.push(i);
            inSpace = false;
          }
        }
        var nPos = 0;
        var nOcc = 0;
        while (true) {
          var nIdx = normText.indexOf(normExact, nPos);
          if (nIdx < 0) break;
          var rawStart = idxMap[nIdx];
          var rawEnd = idxMap[nIdx + normExact.length - 1] + 1;
          candidates.push({ start: rawStart, end: rawEnd, occ: nOcc });
          nPos = nIdx + Math.max(1, normExact.length);
          nOcc++;
        }
      }
    }

    if (!candidates.length) return null;
    if (candidates.length === 1) return candidates[0];

    var best = candidates[0];
    var bestScore = -1;
    var pref = quote.prefix || '';
    var suff = quote.suffix || '';
    candidates.forEach(function (c) {
      var before = fullText.slice(Math.max(0, c.start - 30), c.start);
      var after = fullText.slice(c.end, c.end + 30);
      var score = suffixOverlap(before, pref) * 3 + prefixOverlap(after, suff) * 3;
      if (typeof quote.occurrence === 'number' && c.occ === quote.occurrence) score += 25;
      if (score > bestScore) {
        bestScore = score;
        best = c;
      }
    });
    return best;
  }

  function wrapSegmentsRange(segments, start, end, tagAttrs) {
    var affected = segments.filter(function (s) { return s.end > start && s.start < end; });
    var marks = [];
    for (var i = affected.length - 1; i >= 0; i--) {
      var seg = affected[i];
      var node = seg.node;
      var localStart = Math.max(0, start - seg.start);
      var localEnd = Math.min(node.nodeValue.length, end - seg.start);
      if (localEnd <= localStart) continue;
      if (localEnd < node.nodeValue.length) node.splitText(localEnd);
      var midNode = localStart > 0 ? node.splitText(localStart) : node;
      var mark = document.createElement('mark');
      Object.keys(tagAttrs).forEach(function (attr) {
        if (attr === 'className') mark.className = tagAttrs[attr];
        else mark.setAttribute(attr, tagAttrs[attr]);
      });
      midNode.parentNode.insertBefore(mark, midNode);
      mark.appendChild(midNode);
      marks.unshift(mark);
    }
    return marks;
  }

  function unwrapMarks(selector) {
    var nodes = Array.prototype.slice.call(document.querySelectorAll(selector));
    // Unwrap deepest first so nested marks unwrap cleanly
    for (var i = nodes.length - 1; i >= 0; i--) {
      var m = nodes[i];
      var parent = m.parentNode;
      if (!parent) continue;
      while (m.firstChild) parent.insertBefore(m.firstChild, m);
      parent.removeChild(m);
      try { parent.normalize(); } catch (e) {}
    }
  }

  function clearDraftHighlight() {
    runWithoutObserver(function () {
      unwrapMarks('mark.wk-wb-draft-hl');
    });
  }

  function clearInPageHighlights() {
    document.querySelectorAll('.wk-wb-hl-idx, .wk-wb-sec-badge').forEach(function (el) { el.remove(); });
    unwrapMarks('mark.wk-wb-hl');
  }

  function extractExactSelectionQuote(range, container, rawExact) {
    var collected = collectTextSegments(container);
    var fullText = collected.fullText;
    var segments = collected.segments;
    var exact = rawExact.slice(0, 260);
    var startChar = -1;

    // Locate exact start character offset using range startContainer/startOffset
    for (var i = 0; i < segments.length; i++) {
      if (segments[i].node === range.startContainer) {
        startChar = segments[i].start + range.startOffset;
        break;
      }
    }
    // Adjust if selection started with leading whitespace before trimmed exact
    if (startChar >= 0) {
      var windowSlice = fullText.slice(startChar, startChar + exact.length + 12);
      var rel = windowSlice.indexOf(exact);
      if (rel >= 0) startChar += rel;
      else startChar = fullText.indexOf(exact, Math.max(0, startChar - 8));
    }
    if (startChar < 0) startChar = fullText.indexOf(exact);

    var prefix = startChar > 0 ? fullText.slice(Math.max(0, startChar - 30), startChar) : '';
    var suffix = startChar >= 0 ? fullText.slice(startChar + exact.length, startChar + exact.length + 30) : '';
    var occurrence = null;
    if (startChar >= 0) {
      var occ = 0;
      var p = 0;
      while (true) {
        var found = fullText.indexOf(exact, p);
        if (found < 0 || found >= startChar) break;
        occ++;
        p = found + Math.max(1, exact.length);
      }
      occurrence = occ;
    }

    return {
      quote: { exact: exact, prefix: prefix, suffix: suffix, occurrence: occurrence },
      span: startChar >= 0 ? { start: startChar, end: startChar + exact.length } : null
    };
  }

  // =========================================================================
  // Observer & Refresh Orchestration
  // =========================================================================
  function observeHost() {
    if (wb.observer) {
      var host = document.querySelector('#wkPagesHost, #wkReader, main') || document.body;
      wb.observer.observe(host, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
    }
    if (wb.bodyObserver) {
      wb.bodyObserver.observe(document.body, { attributes: true, attributeFilter: ['class'] });
    }
  }

  function runWithoutObserver(fn) {
    if (wb.observer) wb.observer.disconnect();
    if (wb.bodyObserver) wb.bodyObserver.disconnect();
    try {
      return fn();
    } finally {
      observeHost();
    }
  }

  function scheduleLayout(delayMs) {
    if (delayMs) {
      clearTimeout(wb.repositionTimer);
      wb.repositionTimer = setTimeout(function () { layoutMarginCards(); }, delayMs);
      return;
    }
    if (wb.layoutRaf) cancelAnimationFrame(wb.layoutRaf);
    wb.layoutRaf = requestAnimationFrame(function () {
      wb.layoutRaf = 0;
      layoutMarginCards();
    });
  }

  function setHoverPair(key) {
    wb.hoverRevKey = key || null;
    applyPairStates();
  }

  function focusAnnotation(key, opts) {
    opts = opts || {};
    if (key && wb.collapsedKeys[key]) {
      toggleCardCollapse(key, false);
    }
    wb.activeRevKey = key || null;
    applyPairStates();
    if (!key) {
      scheduleLayout();
      return;
    }
    var anchor = wb.anchorMap[key];
    if (opts.scrollToAnchor && anchor && anchor.el && anchor.el.scrollIntoView) {
      anchor.el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    if (window.innerWidth < 1120) {
      var inlineCards = document.querySelectorAll('.wk-wb-inline-tray .wk-wb-mcard');
      var inlineCard = null;
      for (var i = 0; i < inlineCards.length; i++) {
        if (inlineCards[i].getAttribute('data-wk-rev-key') === key) { inlineCard = inlineCards[i]; break; }
      }
      if (inlineCard && opts.scrollToCard !== false) {
        inlineCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    } else {
      scheduleLayout();
    }
  }

  function applyPairStates() {
    var activeK = wb.activeRevKey;
    var hoverK = wb.hoverRevKey;
    var keys = {};
    if (activeK) keys[activeK] = true;
    if (hoverK) keys[hoverK] = true;

    document.querySelectorAll('mark.wk-wb-hl, .wk-wb-pin, .wk-wb-rect, .wk-wb-sec-badge, .wk-wb-mcard').forEach(function (el) {
      var k = el.getAttribute('data-wk-rev-key');
      el.classList.toggle('is-active', Boolean(activeK && k === activeK));
      el.classList.toggle('is-hover', Boolean(hoverK && k === hoverK));
    });

    updateConnector(hoverK || activeK);
  }

  function updateConnector(key) {
    var line = document.getElementById('wkWbConnector');
    if (!line) return;
    if (!key || wb.notesHidden || window.innerWidth < 1120) {
      line.classList.remove('visible');
      return;
    }
    var anchor = wb.anchorMap[key];
    var card = wb.cardMap[key];
    if (!anchor || !anchor.el || !card || !card.offsetParent && card.style.display === 'none') {
      line.classList.remove('visible');
      return;
    }
    var ar = anchor.el.getBoundingClientRect();
    var cr = card.getBoundingClientRect();
    if (!ar.width && !ar.height) { line.classList.remove('visible'); return; }
    var x1 = ar.right + window.scrollX + 4;
    var y1 = ar.top + ar.height / 2 + window.scrollY;
    var x2 = cr.left + window.scrollX - 4;
    var y2 = cr.top + Math.min(22, cr.height / 2) + window.scrollY;
    if (x2 <= x1 + 6) { line.classList.remove('visible'); return; }
    var dx = x2 - x1;
    var dy = y2 - y1;
    var dist = Math.sqrt(dx * dx + dy * dy);
    var angle = Math.atan2(dy, dx) * (180 / Math.PI);
    line.style.left = x1 + 'px';
    line.style.top = y1 + 'px';
    line.style.width = dist + 'px';
    line.style.transform = 'rotate(' + angle.toFixed(2) + 'deg)';
    line.classList.add('visible');
  }

  // =========================================================================
  // Core In-Page Settled Annotations Renderer (Highlights + Pins + Margin Cards)
  // =========================================================================
  function createMarginCardElement(r, num, opts) {
    opts = opts || {};
    var k = revKey(r);
    var tone = toneFor(r);
    var isCollapsed = Boolean(wb.collapsedKeys[k]);
    var card = document.createElement('article');
    card.className = 'wk-wb-mcard' + (isCollapsed ? ' is-collapsed' : '');
    card.setAttribute('data-wk-rev-key', k);
    card.setAttribute('data-wk-tone', tone);
    card.tabIndex = 0;

    var badgeHtml = r.target.kind === 'figure'
      ? (wbIcon('image', 11) + ' #' + num)
      : (r.target.kind === 'section' ? ('§' + (num > 1 ? num : '')) : ('#' + num));
    var warnHtml = '';
    if (opts.staleFigure) warnHtml = '<span class="wk-wb-mcard-warn">图已改版·待重定位</span>';
    else if (opts.staleQuote) warnHtml = '<span class="wk-wb-mcard-warn">原文已改·待重定位</span>';

    var quoteHtml = '';
    if (r.target.kind === 'text' && r.target.quote && r.target.quote.exact) {
      quoteHtml = '<div class="wk-wb-mcard-quote">“' + escHtml(r.target.quote.exact.slice(0, 88)) + '”</div>';
    } else if (r.target.kind === 'figure') {
      var sh = r.target.shape || {};
      var desc = sh.kind === 'rect' ? '红框区域' : '图钉位置';
      quoteHtml = '<div class="wk-wb-mcard-quote">' + wbIcon('image', 12) + ' ' + escHtml(r.target.targetKey) + ' · ' + desc + '</div>';
    } else if (r.target.kind === 'section' && r.target.widgetId) {
      var wEl = document.querySelector('[data-wk-widget="' + r.target.widgetId + '"]');
      var wt = wEl && wEl.querySelector('.bk-lab-title');
      var wLabel = wt ? cleanHeadingText(wt).slice(0, 60) : r.target.widgetId;
      quoteHtml = '<div class="wk-wb-mcard-quote">' + wbIcon('layers', 12) + ' 组件：' + escHtml(wLabel) + '</div>';
    } else if (r.target.kind === 'section' && r.target.contentId) {
      var secEl = document.querySelector('[data-wk-content="' + r.target.contentId + '"]');
      var shd = secEl && secEl.querySelector('h1, h2, h3');
      if (shd) quoteHtml = '<div class="wk-wb-mcard-quote">§ ' + escHtml(cleanHeadingText(shd).slice(0, 60)) + '</div>';
    }

    var causes = (r.extensions && Array.isArray(r.extensions.rootCauses)) ? r.extensions.rootCauses : [];
    var chips = [];
    if (r.promoteToMemory) chips.push('<span class="wk-wb-mcard-chip rule">' + wbIcon('star', 10) + ' 长期红线</span>');
    causes.forEach(function (c) { chips.push('<span class="wk-wb-mcard-chip cause"># ' + escHtml(c) + '</span>'); });
    if (r.memoryLabel) chips.push('<span class="wk-wb-mcard-chip">' + escHtml(r.memoryLabel) + '</span>');
    var footHtml = chips.length ? ('<div class="wk-wb-mcard-foot">' + chips.join('') + '</div>') : '';

    var figBtnHtml = (r.target.kind === 'figure' && !opts.staleFigure)
      ? '<button type="button" class="wk-wb-btn wk-wb-btn-sm wk-wb-mcard-figbtn" data-mcard-copy-fig>' + wbIcon('clipboard-copy', 12) + ' 复制带红框标注图</button>'
      : '';

    card.innerHTML =
      '<div class="wk-wb-mcard-head">' +
        '<div class="wk-wb-mcard-meta">' +
          '<span class="wk-wb-mcard-num">' + badgeHtml + '</span>' +
          '<span class="wk-wb-mcard-type" title="' + escHtml(r.feedbackType) + '">' + escHtml(r.feedbackType) + '</span>' +
          warnHtml +
        '</div>' +
        '<div class="wk-wb-mcard-actions">' +
          '<button type="button" class="wk-wb-icon-act" data-mcard-edit title="编辑批注 (rev+1)" aria-label="编辑批注">' + wbIcon('pencil', 13) + '</button>' +
          '<button type="button" class="wk-wb-icon-act" data-mcard-fold title="' + (isCollapsed ? '展开此卡片' : '收起此卡片（保留批注）') + '" aria-label="' + (isCollapsed ? '展开此卡片' : '收起此卡片') + '">' + wbIcon(isCollapsed ? 'chevron-down' : 'chevron-up', 14) + '</button>' +
          '<button type="button" class="wk-wb-icon-act danger" data-mcard-del title="移入回收站（可撤销）" aria-label="移入回收站">' + wbIcon('trash', 13) + '</button>' +
          '<span class="wk-wb-del-confirm" hidden>' +
            '<button type="button" class="wk-wb-del-yes" data-mcard-del-yes>删?</button>' +
            '<button type="button" class="wk-wb-del-no" data-mcard-del-no>取消</button>' +
          '</span>' +
        '</div>' +
      '</div>' +
      quoteHtml +
      '<div class="wk-wb-mcard-body">' + escHtml(r.feedback) + '</div>' +
      footHtml +
      figBtnHtml;

    card.addEventListener('mouseenter', function () { setHoverPair(k); });
    card.addEventListener('mouseleave', function () { if (wb.hoverRevKey === k) setHoverPair(null); });
    card.addEventListener('click', function (e) {
      if (e.target.closest('button')) return;
      if (wb.collapsedKeys[k]) {
        toggleCardCollapse(k, false);
      }
      focusAnnotation(k, { scrollToAnchor: true, scrollToCard: false });
    });

    card.querySelector('[data-mcard-edit]').addEventListener('click', function (e) {
      e.stopPropagation();
      var cr = card.getBoundingClientRect();
      openFeedbackModal(r.target, r.feedbackType, r, null, { x: cr.left, leftX: cr.left, y: Math.max(64, cr.top) });
    });
    card.querySelector('[data-mcard-fold]').addEventListener('click', function (e) {
      e.stopPropagation();
      toggleCardCollapse(k, !wb.collapsedKeys[k]);
    });
    var delConfirmBox = card.querySelector('.wk-wb-del-confirm');
    var cancelDelConfirm = function () {
      clearTimeout(card._delTm);
      card.classList.remove('is-confirming-del');
      if (delConfirmBox) delConfirmBox.hidden = true;
    };
    card.querySelector('[data-mcard-del]').addEventListener('click', function (e) {
      e.stopPropagation();
      card.classList.add('is-confirming-del');
      if (delConfirmBox) delConfirmBox.hidden = false;
      clearTimeout(card._delTm);
      card._delTm = setTimeout(cancelDelConfirm, 5000);
    });
    card.querySelector('[data-mcard-del-no]').addEventListener('click', function (e) {
      e.stopPropagation();
      cancelDelConfirm();
    });
    card.querySelector('[data-mcard-del-yes]').addEventListener('click', function (e) {
      e.stopPropagation();
      cancelDelConfirm();
      dismissAnnotation(r);
    });
    var copyFigBtn = card.querySelector('[data-mcard-copy-fig]');
    if (copyFigBtn) {
      copyFigBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        exportAnnotatedFigure(r.target.targetKey, false);
      });
    }

    return card;
  }

  function toggleCardCollapse(key, collapsed) {
    if (collapsed) wb.collapsedKeys[key] = true;
    else delete wb.collapsedKeys[key];
    persistUiFlag({ collapsedKeys: wb.collapsedKeys });
    document.querySelectorAll('.wk-wb-mcard').forEach(function (card) {
      if (card.getAttribute('data-wk-rev-key') !== key) return;
      card.classList.toggle('is-collapsed', Boolean(collapsed));
      var foldBtn = card.querySelector('[data-mcard-fold]');
      if (foldBtn) {
        foldBtn.innerHTML = wbIcon(collapsed ? 'chevron-down' : 'chevron-up', 14);
        foldBtn.title = collapsed ? '展开此卡片' : '收起此卡片（保留批注）';
        foldBtn.setAttribute('aria-label', collapsed ? '展开此卡片' : '收起此卡片');
      }
    });
    scheduleLayout();
  }

  function dismissAnnotation(r) {
    var k = revKey(r);
    wb.dismissedKeys[k] = new Date().toISOString();
    persistUiFlag({ dismissedKeys: wb.dismissedKeys });
    if (wb.activeRevKey === k) wb.activeRevKey = null;
    if (wb.hoverRevKey === k) wb.hoverRevKey = null;
    refreshAll();
    showToast('批注已移入回收站（文字仍保留，可在「汇总 → 回收站」找回）', {
      actionLabel: '撤销恢复',
      duration: 8000,
      onAction: function () { restoreAnnotation(r); }
    });
  }

  function restoreAnnotation(r) {
    var k = revKey(r);
    if (wb.dismissedKeys[k]) {
      delete wb.dismissedKeys[k];
      persistUiFlag({ dismissedKeys: wb.dismissedKeys });
    }
    delete wb.collapsedKeys[k];
    persistUiFlag({ collapsedKeys: wb.collapsedKeys });
    if (wb.notesHidden) {
      wb.notesHidden = false;
      document.body.classList.remove('wk-wb-notes-hidden');
      persistUiFlag({ notesHidden: false });
    }
    wb.activeRevKey = k;
    refreshAll();
    showToast('已恢复该条批注到页边。');
  }

  function syncTocBadges() {
    var toc = document.getElementById('wkToc');
    if (!toc) return;
    var countsByPage = {};
    activeHeads().forEach(function (r) {
      var pid = r.target && r.target.pageId;
      if (pid) countsByPage[pid] = (countsByPage[pid] || 0) + 1;
    });

    // Build title -> count map from BK_BOOK_DATA + mounted DOM pages
    var countsByTitle = {};
    var pagesData = window.BK_BOOK_DATA && Array.isArray(window.BK_BOOK_DATA.pages) ? window.BK_BOOK_DATA.pages : [];
    pagesData.forEach(function (p) {
      if (p && p.id && countsByPage[p.id] && p.title) {
        countsByTitle[String(p.title).trim()] = countsByPage[p.id];
      }
    });
    document.querySelectorAll('[data-wk-page]').forEach(function (pageEl) {
      var pid = pageEl.getAttribute('data-wk-page');
      if (!countsByPage[pid]) return;
      var h = pageEl.querySelector('h1, h2');
      if (h) countsByTitle[cleanHeadingText(h)] = countsByPage[pid];
    });

    toc.querySelectorAll('.wk-wb-toc-badge').forEach(function (b) { b.remove(); });
    var items = toc.querySelectorAll('.wk-toc-item');
    items.forEach(function (btn) {
      var tocPid = btn.getAttribute('data-wk-toc-page');
      var cnt = tocPid ? (countsByPage[tocPid] || 0) : 0;
      if (!cnt) {
        var labelEl = btn.querySelector('span:last-child');
        var label = labelEl ? labelEl.textContent.trim() : btn.textContent.trim();
        cnt = countsByTitle[label] || 0;
        if (!cnt) {
          Object.keys(countsByTitle).forEach(function (t) {
            if (!cnt && (t.indexOf(label) >= 0 || label.indexOf(t) >= 0)) cnt = countsByTitle[t];
          });
        }
      }
      if (cnt > 0) {
        var badge = document.createElement('span');
        badge.className = 'wk-wb-toc-badge';
        badge.textContent = String(cnt);
        badge.title = '本章有 ' + cnt + ' 条待处理批注';
        btn.appendChild(badge);
      }
    });
  }

  function enhanceFiguresAndSections() {
    runWithoutObserver(function () {
      _renderInPageAnnotationsInner();
    });
    scheduleLayout();
  }

  function _renderInPageAnnotationsInner() {
    var activePageId = currentPageId();
    var pageEl = currentPageEl();
    var allPending = activeHeads();
    var pageNotes = allPending.filter(function (r) {
      return r.target && r.target.pageId === activePageId;
    });

    // Reset anchor & card maps
    wb.anchorMap = {};
    wb.cardMap = {};

    // Clean previous in-page highlights and section badges
    clearInPageHighlights();

    // 1. Add "+ 标困惑" buttons next to section headings inside [data-wk-content]
    document.querySelectorAll('[data-wk-content]').forEach(function (sec) {
      if (sec.getAttribute('data-wk-wb-sec')) return;
      var h = sec.querySelector('h1, h2, h3');
      if (!h) return;
      sec.setAttribute('data-wk-wb-sec', '1');
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'wk-wb-sec-btn';
      btn.innerHTML = wbIcon('plus', 11) + '<span>标困惑</span>';
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        var pEl = sec.closest('[data-wk-page]');
        var br = h.getBoundingClientRect();
        openFeedbackModal({
          kind: 'section',
          pageId: pEl ? pEl.getAttribute('data-wk-page') : currentPageId(),
          contentId: sec.getAttribute('data-wk-content'),
          widgetId: null
        }, '没听懂', null, cleanHeadingText(h), { x: br.right + 14, leftX: br.left, y: Math.max(64, br.top) });
      });
      h.appendChild(btn);
    });

    // 1b. Add "+ 标此组件" buttons inside every [data-wk-widget] interactive lab header so non-selectable widgets can be annotated in 1 click
    document.querySelectorAll('[data-wk-widget]').forEach(function (wEl) {
      if (wEl.getAttribute('data-wk-wb-widget')) return;
      var head = wEl.querySelector('.bk-lab-head');
      if (!head) return;
      var widgetId = wEl.getAttribute('data-wk-widget');
      if (!widgetId) return;
      wEl.setAttribute('data-wk-wb-widget', '1');
      var wBtn = document.createElement('button');
      wBtn.type = 'button';
      wBtn.className = 'wk-wb-sec-btn wk-wb-widget-btn';
      wBtn.innerHTML = wbIcon('plus', 11) + '<span>标此组件</span>';
      wBtn.title = '直接对此交互组件添加批注（无需划选文字）';
      wBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        var pEl = wEl.closest('[data-wk-page]');
        var secEl = wEl.closest('[data-wk-content]');
        var titleEl = head.querySelector('.bk-lab-title');
        var br = head.getBoundingClientRect();
        openFeedbackModal({
          kind: 'section',
          pageId: pEl ? pEl.getAttribute('data-wk-page') : currentPageId(),
          contentId: secEl ? secEl.getAttribute('data-wk-content') : null,
          widgetId: widgetId
        }, '想展开细讲', null, '交互组件：' + (titleEl ? cleanHeadingText(titleEl) : widgetId), { x: br.right + 14, leftX: br.left, y: Math.max(64, br.top) });
      });
      head.appendChild(wBtn);
    });

    // 2. Attach direct pin/rect-draw overlay + hover quick-annotate entry to every [data-wk-figure]
    var figRevs = (window.KB_ASSETS_INLINE && window.KB_ASSETS_INLINE.figureRevisions) || {};
    var figNoteMeta = {};

    document.querySelectorAll('[data-wk-figure]').forEach(function (figEl) {
      var targetKey = figEl.getAttribute('data-wk-figure');
      var stage = figEl.querySelector('.bk-fig-stage, .bk-spec-media') || figEl;
      if (getComputedStyle(stage).position === 'static') stage.style.position = 'relative';

      var overlay = stage.querySelector('.wk-wb-fig-overlay');
      if (!overlay) {
        overlay = document.createElement('div');
        overlay.className = 'wk-wb-fig-overlay';
        stage.appendChild(overlay);
        bindFigureDraw(overlay, figEl, stage, targetKey, figRevs);
      }

      if (!stage.querySelector('.wk-wb-fig-quick')) {
        var qBtn = document.createElement('button');
        qBtn.type = 'button';
        qBtn.className = 'wk-wb-fig-quick';
        qBtn.innerHTML = wbIcon('pencil', 12) + '<span>标图</span>';
        qBtn.title = '开启批注模式，在图上点击插图钉或拖拽拉红框';
        qBtn.addEventListener('click', function (ev) {
          ev.stopPropagation();
          setAnnotationMode(true);
          showToast('已开启批注模式：在图上点击插图钉，或按住拖拽拉红框。');
        });
        stage.appendChild(qBtn);
      }

      overlay.innerHTML = '';
      var currentFigRev = figRevs[targetKey] || 'unversioned';
      var mine = allPending.filter(function (r) {
        return r.target && r.target.kind === 'figure' && r.target.targetKey === targetKey;
      });
      var validIdx = 0;
      mine.forEach(function (r) {
        var k = revKey(r);
        var sh = r.target.shape;
        var stale = Boolean(r.target.figureRevision && currentFigRev && r.target.figureRevision !== currentFigRev);
        if (stale || !sh) {
          figNoteMeta[k] = { el: stage, staleFigure: stale, num: validIdx + 1 };
          return;
        }
        validIdx++;
        var markerEl;
        if (sh.kind === 'rect') {
          var box = document.createElement('div');
          box.className = 'wk-wb-rect';
          box.setAttribute('data-wk-rev-key', k);
          box.style.left = (sh.x * 100).toFixed(2) + '%';
          box.style.top = (sh.y * 100).toFixed(2) + '%';
          box.style.width = (sh.width * 100).toFixed(2) + '%';
          box.style.height = (sh.height * 100).toFixed(2) + '%';
          box.title = r.feedback;
          var badge = document.createElement('span');
          badge.className = 'wk-wb-rect-badge';
          badge.textContent = String(validIdx);
          box.appendChild(badge);
          markerEl = box;
        } else {
          var pin = document.createElement('div');
          pin.className = 'wk-wb-pin';
          pin.setAttribute('data-wk-rev-key', k);
          pin.style.left = (sh.x * 100).toFixed(2) + '%';
          pin.style.top = (sh.y * 100).toFixed(2) + '%';
          pin.textContent = String(validIdx);
          pin.title = r.feedback;
          markerEl = pin;
        }
        markerEl.addEventListener('mouseenter', function () { setHoverPair(k); });
        markerEl.addEventListener('mouseleave', function () { if (wb.hoverRevKey === k) setHoverPair(null); });
        markerEl.addEventListener('click', function (ev) {
          ev.stopPropagation();
          if (wb.annotating) {
            var mr = markerEl.getBoundingClientRect();
            openFeedbackModal(r.target, r.feedbackType, r, null, { x: mr.right + 14, leftX: mr.left, y: mr.top });
          } else {
            focusAnnotation(k, { scrollToAnchor: false, scrollToCard: true });
          }
        });
        overlay.appendChild(markerEl);
        figNoteMeta[k] = { el: markerEl, staleFigure: false, num: validIdx };
      });

      var bar = figEl.querySelector('.wk-wb-fig-bar');
      if (!bar) {
        bar = document.createElement('div');
        bar.className = 'wk-wb-fig-bar';
        bar.innerHTML =
          '<button type="button" class="wk-wb-btn wk-wb-btn-sm" data-wb-copy-fig>' + wbIcon('clipboard-copy', 12) + ' 复制带红框标注图</button>' +
          '<button type="button" class="wk-wb-btn wk-wb-btn-sm" data-wb-dl-fig>' + wbIcon('download', 12) + ' 保存标注 PNG</button>';
        bar.querySelector('[data-wb-copy-fig]').addEventListener('click', function (e) {
          e.stopPropagation();
          exportAnnotatedFigure(targetKey, false);
        });
        bar.querySelector('[data-wb-dl-fig]').addEventListener('click', function (e) {
          e.stopPropagation();
          exportAnnotatedFigure(targetKey, true);
        });
        figEl.appendChild(bar);
      }
      bar.classList.toggle('has-ann', validIdx > 0);
    });

    // 3. Anchor text & section annotations directly in the active page DOM
    var sectionGroups = {};
    var textSeq = 0;

    pageNotes.forEach(function (r) {
      var k = revKey(r);
      if (r.target.kind === 'text') {
        textSeq++;
        var container = (r.target.contentId && pageEl && pageEl.querySelector('[data-wk-content="' + r.target.contentId + '"]')) || pageEl || readerEl();
        var collected = collectTextSegments(container);
        var span = findQuoteSpan(collected.fullText, r.target.quote);
        if (span) {
          var tone = toneFor(r);
          var marks = wrapSegmentsRange(collected.segments, span.start, span.end, {
            className: 'wk-wb-hl',
            'data-wk-rev-key': k,
            'data-wk-ann-id': r.annotationId,
            'data-wk-tone': tone
          });
          if (marks.length) {
            var lastMark = marks[marks.length - 1];
            var idxBadge = document.createElement('span');
            idxBadge.className = 'wk-wb-hl-idx';
            idxBadge.setAttribute('data-wk-rev-key', k);
            idxBadge.setAttribute('data-wk-tone', tone);
            idxBadge.textContent = String(textSeq);
            idxBadge.title = r.feedback;
            lastMark.parentNode.insertBefore(idxBadge, lastMark.nextSibling);

            var bindMarkEvents = function (el) {
              el.addEventListener('mouseenter', function () { setHoverPair(k); });
              el.addEventListener('mouseleave', function () { if (wb.hoverRevKey === k) setHoverPair(null); });
              el.addEventListener('click', function (ev) {
                ev.stopPropagation();
                focusAnnotation(k, { scrollToAnchor: false, scrollToCard: true });
              });
            };
            marks.forEach(bindMarkEvents);
            bindMarkEvents(idxBadge);
            wb.anchorMap[k] = { el: marks[0], num: textSeq, staleQuote: false, staleFigure: false };
            return;
          }
        }
        // Fallback: quote drifted — keep note anchored to its section/page top with explicit badge
        wb.anchorMap[k] = { el: container || readerEl(), num: textSeq, staleQuote: true, staleFigure: false };
      } else if (r.target.kind === 'figure') {
        var fm = figNoteMeta[k];
        wb.anchorMap[k] = fm || { el: pageEl || readerEl(), num: 1, staleQuote: false, staleFigure: true };
      } else {
        // Widget, section, or global style annotation
        var wContainer = (r.target.widgetId && pageEl && pageEl.querySelector('[data-wk-widget="' + r.target.widgetId + '"]')) || null;
        var secContainer = wContainer || (r.target.contentId && pageEl && pageEl.querySelector('[data-wk-content="' + r.target.contentId + '"]')) || pageEl || readerEl();
        var hEl = wContainer ? (wContainer.querySelector('.bk-lab-head') || wContainer) : (secContainer && secContainer.querySelector('h1, h2, h3'));
        var secKey = r.target.widgetId ? ('w:' + r.target.widgetId) : (r.target.contentId || activePageId);
        if (!sectionGroups[secKey]) sectionGroups[secKey] = { heading: hEl, container: secContainer, list: [] };
        sectionGroups[secKey].list.push(r);
        wb.anchorMap[k] = { el: hEl || secContainer || readerEl(), num: sectionGroups[secKey].list.length, staleQuote: false, staleFigure: false };
      }
    });

    // Append clickable section note pills next to headings that have section notes
    Object.keys(sectionGroups).forEach(function (secKey) {
      var g = sectionGroups[secKey];
      if (!g.heading || !g.list.length) return;
      var firstKey = revKey(g.list[0]);
      var badge = document.createElement('button');
      badge.type = 'button';
      badge.className = 'wk-wb-sec-badge';
      badge.setAttribute('data-wk-rev-key', firstKey);
      badge.innerHTML = wbIcon('message-square', 11) + '<span>' + g.list.length + '</span>';
      badge.title = '查看本节 ' + g.list.length + ' 条批注';
      badge.addEventListener('mouseenter', function () { setHoverPair(firstKey); });
      badge.addEventListener('mouseleave', function () { if (wb.hoverRevKey === firstKey) setHoverPair(null); });
      badge.addEventListener('click', function (ev) {
        ev.stopPropagation();
        focusAnnotation(firstKey, { scrollToAnchor: false, scrollToCard: true });
      });
      g.heading.appendChild(badge);
    });

    // 4. Render settled margin cards (Desktop) + inline tray (Narrow/Mobile)
    var marginLayer = document.getElementById('wkWbMarginLayer');
    if (marginLayer) {
      // Remove previous cards, keep connector element
      marginLayer.querySelectorAll('.wk-wb-mcard').forEach(function (c) { c.remove(); });
      var numberedNotes = pageNotes.map(function (r, idx) {
        var k = revKey(r);
        var info = wb.anchorMap[k] || { el: pageEl || readerEl(), num: idx + 1, staleQuote: false, staleFigure: false };
        return { record: r, key: k, info: info, displayNum: info.num || (idx + 1) };
      });
      numberedNotes.forEach(function (item) {
        var card = createMarginCardElement(item.record, item.displayNum, item.info);
        wb.cardMap[item.key] = card;
        marginLayer.appendChild(card);
      });
    }

    // Narrow-screen inline page tray inside the active reading container
    document.querySelectorAll('.wk-wb-inline-tray').forEach(function (t) { t.remove(); });
    if (pageEl && pageNotes.length) {
      var tray = document.createElement('section');
      tray.className = 'wk-wb-inline-tray has-items';
      tray.setAttribute('aria-label', '本页批注');
      tray.innerHTML =
        '<div class="wk-wb-inline-tray-head">' +
          '<span class="wk-wb-inline-tray-title">本页已沉淀批注（' + pageNotes.length + '）</span>' +
          '<button type="button" class="wk-wb-btn wk-wb-btn-primary wk-wb-btn-sm" data-tray-copy>' + wbIcon('clipboard-copy', 12) + ' 复制反馈给 AI</button>' +
        '</div>' +
        '<div class="wk-wb-inline-tray-list"></div>';
      tray.querySelector('[data-tray-copy]').addEventListener('click', function () {
        copyFullFeedbackDirect();
      });
      var trayList = tray.querySelector('.wk-wb-inline-tray-list');
      pageNotes.forEach(function (r, idx) {
        var k = revKey(r);
        var info = wb.anchorMap[k] || { staleQuote: false, staleFigure: false };
        trayList.appendChild(createMarginCardElement(r, info.num || (idx + 1), info));
      });
      pageEl.appendChild(tray);
    }

    // 5. Update margin shift class & eye button visibility
    updateMarginShift(pageNotes.length);
    updateEyeButton(pageNotes.length);
    syncTocBadges();
    applyPairStates();
  }

  function updateMarginShift(pageNoteCount) {
    var shouldShowDesktopMargin = !wb.notesHidden && pageNoteCount > 0 && window.innerWidth >= 1120;
    var needShift = false;
    var hasFab = Boolean(document.querySelector('.wk-fab-stack'));
    var requiredGutter = hasFab ? 348 : 292;
    if (shouldShowDesktopMargin) {
      var isBlogBook = Boolean(document.querySelector('.wk-content-wrap'));
      if (isBlogBook) {
        var sidebarOpen = !document.body.classList.contains('wk-side-collapsed') && window.innerWidth > 980;
        var mainW = window.innerWidth - (sidebarOpen ? 280 : 0);
        var naturalRight = (mainW - Math.min(920, mainW - 56)) / 2;
        needShift = naturalRight < requiredGutter;
      } else {
        var naturalPaperRight = (window.innerWidth - 840) / 2;
        needShift = naturalPaperRight < requiredGutter;
      }
    }
    document.body.classList.toggle('wk-wb-margin-shift', needShift);
  }

  function layoutMarginCards() {
    var marginLayer = document.getElementById('wkWbMarginLayer');
    if (!marginLayer) return;

    var cards = Array.prototype.slice.call(marginLayer.querySelectorAll('.wk-wb-mcard'));
    updateMarginShift(cards.length);

    if (wb.notesHidden || !cards.length || window.innerWidth < 1120) {
      marginLayer.hidden = true;
      updateConnector(null);
      return;
    }

    var rEl = readerEl();
    if (!rEl) return;
    marginLayer.hidden = false;

    var readerRect = rEl.getBoundingClientRect();
    var minTop = readerRect.top + window.scrollY + 8;
    var cardW = 256;
    var rightReserve = document.querySelector('.wk-fab-stack') ? 74 : 16;
    var maxLeft = window.innerWidth - cardW - rightReserve;
    var railLeft = Math.min(maxLeft, readerRect.right + 16);

    var items = cards.map(function (card, order) {
      var k = card.getAttribute('data-wk-rev-key');
      var anchor = wb.anchorMap[k];
      var ideal = minTop;
      if (anchor && anchor.el) {
        var ar = anchor.el.getBoundingClientRect();
        if (ar.width || ar.height) {
          ideal = Math.max(minTop, ar.top + window.scrollY - 8);
        }
      }
      return { card: card, key: k, ideal: ideal, height: card.offsetHeight || 96, order: order, top: ideal };
    });

    items.sort(function (a, b) {
      if (Math.abs(a.ideal - b.ideal) > 1) return a.ideal - b.ideal;
      return a.order - b.order;
    });

    var gap = 10;
    var prevBottom = minTop - gap;
    items.forEach(function (it) {
      it.top = Math.max(it.ideal, prevBottom + gap);
      prevBottom = it.top + it.height;
    });

    // If a specific card is focused, gently pull it toward its anchor while pushing neighbors cleanly
    if (wb.activeRevKey) {
      var actIdx = -1;
      for (var i = 0; i < items.length; i++) {
        if (items[i].key === wb.activeRevKey) { actIdx = i; break; }
      }
      if (actIdx >= 0 && items[actIdx].top > items[actIdx].ideal + 12) {
        items[actIdx].top = items[actIdx].ideal;
        // Push earlier cards upward (clamped at minTop)
        for (var u = actIdx - 1; u >= 0; u--) {
          var maxAllowed = items[u + 1].top - gap - items[u].height;
          if (items[u].top > maxAllowed) items[u].top = maxAllowed;
        }
        // Re-clamp from minTop downward so nothing goes above reading card
        var floor = minTop - gap;
        for (var d = 0; d < items.length; d++) {
          if (items[d].top < floor + gap) items[d].top = floor + gap;
          floor = items[d].top + items[d].height;
        }
      }
    }

    items.forEach(function (it) {
      it.card.style.left = Math.round(railLeft) + 'px';
      it.card.style.top = Math.round(it.top) + 'px';
    });

    updateConnector(wb.hoverRevKey || wb.activeRevKey);
  }

  function bindFigureDraw(overlay, figEl, stage, targetKey, figRevs) {
    var startX = 0, startY = 0, dragging = false, dragBox = null, stageRect = null;

    overlay.addEventListener('pointerdown', function (e) {
      if (!wb.annotating || e.button !== 0) return;
      if (e.target.closest('.wk-wb-pin, .wk-wb-rect')) return;
      e.preventDefault();
      e.stopPropagation();
      stageRect = overlay.getBoundingClientRect();
      if (!stageRect.width || !stageRect.height) return;
      startX = e.clientX;
      startY = e.clientY;
      dragging = true;
      overlay.setPointerCapture(e.pointerId);
      dragBox = document.createElement('div');
      dragBox.className = 'wk-wb-drag-box';
      overlay.appendChild(dragBox);
    });

    overlay.addEventListener('pointermove', function (e) {
      if (!dragging || !dragBox || !stageRect) return;
      var x1 = Math.max(stageRect.left, Math.min(stageRect.right, startX));
      var y1 = Math.max(stageRect.top, Math.min(stageRect.bottom, startY));
      var x2 = Math.max(stageRect.left, Math.min(stageRect.right, e.clientX));
      var y2 = Math.max(stageRect.top, Math.min(stageRect.bottom, e.clientY));
      dragBox.style.left = (Math.min(x1, x2) - stageRect.left) + 'px';
      dragBox.style.top = (Math.min(y1, y2) - stageRect.top) + 'px';
      dragBox.style.width = Math.abs(x2 - x1) + 'px';
      dragBox.style.height = Math.abs(y2 - y1) + 'px';
    });

    function finishDraw(e) {
      if (!dragging) return;
      dragging = false;
      if (dragBox && dragBox.parentNode) dragBox.parentNode.removeChild(dragBox);
      dragBox = null;
      if (!stageRect || !stageRect.width || !stageRect.height) return;

      var dx = Math.abs(e.clientX - startX);
      var dy = Math.abs(e.clientY - startY);
      var img = figEl.querySelector('img');
      var sourceSize = {
        width: (img && img.naturalWidth) || Math.round(stageRect.width),
        height: (img && img.naturalHeight) || Math.round(stageRect.height)
      };
      var pageEl = figEl.closest('[data-wk-page]');
      var contentEl = figEl.closest('[data-wk-content]');
      var shape;
      if (dx >= 10 || dy >= 10) {
        var x1 = Math.max(0, Math.min(1, (Math.min(startX, e.clientX) - stageRect.left) / stageRect.width));
        var y1 = Math.max(0, Math.min(1, (Math.min(startY, e.clientY) - stageRect.top) / stageRect.height));
        var x2 = Math.max(0, Math.min(1, (Math.max(startX, e.clientX) - stageRect.left) / stageRect.width));
        var y2 = Math.max(0, Math.min(1, (Math.max(startY, e.clientY) - stageRect.top) / stageRect.height));
        shape = {
          kind: 'rect',
          x: Number(x1.toFixed(4)),
          y: Number(y1.toFixed(4)),
          width: Number(Math.max(0.01, x2 - x1).toFixed(4)),
          height: Number(Math.max(0.01, y2 - y1).toFixed(4))
        };
      } else {
        var px = Math.max(0, Math.min(1, (e.clientX - stageRect.left) / stageRect.width));
        var py = Math.max(0, Math.min(1, (e.clientY - stageRect.top) / stageRect.height));
        shape = { kind: 'point', x: Number(px.toFixed(4)), y: Number(py.toFixed(4)) };
      }

      openFeedbackModal({
        kind: 'figure',
        pageId: pageEl ? pageEl.getAttribute('data-wk-page') : currentPageId(),
        contentId: contentEl ? contentEl.getAttribute('data-wk-content') : (pageEl ? pageEl.getAttribute('data-wk-page') : currentPageId()),
        widgetId: null,
        targetKey: targetKey,
        figureRevision: figRevs[targetKey] || 'unversioned',
        sourceSize: sourceSize,
        shape: shape
      }, '配图有问题/不够细致', null, null, { x: Math.max(startX, e.clientX) + 14, y: Math.min(startY, e.clientY) });
    }

    overlay.addEventListener('pointerup', finishDraw);
    overlay.addEventListener('pointercancel', function () {
      dragging = false;
      if (dragBox && dragBox.parentNode) dragBox.parentNode.removeChild(dragBox);
      dragBox = null;
    });
  }

  function setAnnotationMode(on) {
    wb.annotating = Boolean(on);
    document.body.classList.toggle('wk-wb-annotating', wb.annotating);
    var toggleBtn = document.getElementById('wkWbToggleBtn');
    if (toggleBtn) {
      toggleBtn.classList.toggle('wk-wb-pill-active', wb.annotating);
      toggleBtn.innerHTML = wb.annotating
        ? (wbIcon('pencil', 13) + '<span class="wk-wb-pill-lbl">批注中（退出）</span>')
        : (wbIcon('pencil', 13) + '<span class="wk-wb-pill-lbl">批注</span>');
    }
    var banner = document.getElementById('wkWbBanner');
    if (banner) banner.hidden = !wb.annotating;
    var selbar = document.getElementById('wkWbSelbar');
    if (selbar && !wb.annotating) selbar.hidden = true;
    enhanceFiguresAndSections();
  }

  function setNotesVisible(visible) {
    wb.notesHidden = !visible;
    document.body.classList.toggle('wk-wb-notes-hidden', wb.notesHidden);
    persistUiFlag({ notesHidden: wb.notesHidden });
    enhanceFiguresAndSections();
    showToast(wb.notesHidden ? '已暂时隐藏页边标注（仍保存在本地，可随时点右上角眼睛按钮恢复）。' : '已恢复显示页边标注。');
  }

  function updateEyeButton(pageNoteCount) {
    var eyeBtn = document.getElementById('wkWbEyeBtn');
    if (!eyeBtn) return;
    var showBtn = pageNoteCount > 0 || wb.notesHidden;
    eyeBtn.hidden = !showBtn;
    eyeBtn.classList.toggle('muted', wb.notesHidden);
    eyeBtn.title = wb.notesHidden ? '显示页边标注与划词高亮' : '暂时隐藏页边标注（纯净阅读）';
    eyeBtn.innerHTML = wbIcon(wb.notesHidden ? 'eye-off' : 'eye', 14);
  }

  function updateBadges() {
    var count = activeHeads().length;
    var countEl = document.getElementById('wkWbCount');
    if (countEl) {
      countEl.textContent = String(count);
      countEl.classList.toggle('has-items', count > 0);
    }
    var quickBtn = document.getElementById('wkWbQuickCopyBtn');
    var quickCount = document.getElementById('wkWbQuickCount');
    if (quickBtn) quickBtn.hidden = count === 0;
    if (quickCount) quickCount.textContent = String(count);

    var bannerCopy = document.getElementById('wkWbBannerCopy');
    if (bannerCopy) {
      bannerCopy.hidden = count === 0;
      bannerCopy.innerHTML = wbIcon('clipboard-copy', 13) + '<span>一键复制反馈 (' + count + ')</span>';
    }
    var floatbar = document.getElementById('wkWbFloatbar');
    if (floatbar) floatbar.classList.toggle('has-items', count > 0);
  }

  function copyFullFeedbackDirect() {
    var count = activeHeads().length;
    if (!count) {
      showToast('当前没有待发送的批注，直接划选文字或在图上标注即可。');
      return;
    }
    copyText(
      buildFeedbackPackage('full').markdown,
      '已复制 ' + count + ' 条批注的闭环反馈包，可直接发给 AI！',
      '剪贴板不可用，请点右上角「汇总」下载反馈 JSON 或展开预览复制。'
    );
  }

  function clampStickyInView() {
    var el = document.getElementById('wkWbSticky');
    if (!el || el.hidden) return;
    var r = el.getBoundingClientRect();
    if (r.bottom > window.innerHeight - 14) {
      el.style.top = Math.max(60, Math.round(window.innerHeight - r.height - 14)) + 'px';
    }
  }

  function positionSticky(anchor) {
    var el = document.getElementById('wkWbSticky');
    if (!el) return;
    var w = el.offsetWidth || Math.min(344, window.innerWidth - 24);
    var h = el.offsetHeight || 220;
    var rEl = readerEl();
    var readerRect = rEl ? rEl.getBoundingClientRect() : null;
    var x;
    if (readerRect && (window.innerWidth - readerRect.right) >= (w + 18)) {
      x = readerRect.right + 12;
    } else if (anchor && typeof anchor.x === 'number') {
      x = anchor.x;
      if (x + w > window.innerWidth - 16) {
        x = typeof anchor.leftX === 'number' ? (anchor.leftX - w - 16) : (window.innerWidth - w - 18);
      }
    } else {
      x = window.innerWidth - w - 24;
    }
    var y = anchor && typeof anchor.y === 'number' ? anchor.y : 86;
    x = Math.max(12, Math.min(window.innerWidth - w - 12, x));
    y = Math.max(60, Math.min(window.innerHeight - h - 18, y));
    el.style.left = Math.round(x) + 'px';
    el.style.top = Math.round(y) + 'px';
  }

  function openFeedbackModal(target, defaultType, editingRev, titleHint, anchor) {
    clearDraftHighlight();

    // If composing a new text note, highlight the draft text in-place while typing!
    if (!editingRev && target && target.kind === 'text' && target.quote && target.quote.exact) {
      var pEl = currentPageEl();
      var cont = (target.contentId && pEl && pEl.querySelector('[data-wk-content="' + target.contentId + '"]')) || pEl || readerEl();
      runWithoutObserver(function () {
        var collected = collectTextSegments(cont);
        var span = findQuoteSpan(collected.fullText, target.quote);
        if (span) {
          wrapSegmentsRange(collected.segments, span.start, span.end, { className: 'wk-wb-draft-hl' });
        }
      });
    }

    wb.pendingDraft = {
      target: target,
      editingRev: editingRev || null,
      feedbackType: (editingRev && editingRev.feedbackType) || defaultType || '没听懂',
      memoryRef: (editingRev && editingRev.memoryRef) || null,
      memoryLabel: (editingRev && editingRev.memoryLabel) || null,
      rootCauses: (editingRev && editingRev.extensions && Array.isArray(editingRev.extensions.rootCauses)) ? editingRev.extensions.rootCauses.slice() : [],
      promoteToMemory: editingRev ? Boolean(editingRev.promoteToMemory) : ((defaultType || '').indexOf('风格') >= 0),
      openSubpop: null
    };

    var dims = memoryDimensions();
    if (!wb.pendingDraft.memoryRef && dims.length) {
      var pick = dims[0];
      if ((wb.pendingDraft.feedbackType || '').indexOf('配图') >= 0) {
        pick = dims.find(function (d) { return d.label.indexOf('图') >= 0; }) || dims[0];
      }
      wb.pendingDraft.memoryRef = { kind: pick.kind, id: pick.id };
      wb.pendingDraft.memoryLabel = pick.label;
    }

    var sticky = document.getElementById('wkWbSticky');
    if (!sticky) return;
    var pTitle = pageTitleFor(target.pageId);
    var cleanHint = titleHint ? String(titleHint).replace(/\s*\+?\s*标困惑\s*/g, '').trim() : '';
    document.getElementById('wkWbModalLoc').textContent = cleanHint && cleanHint !== pTitle ? (pTitle + ' · ' + cleanHint) : pTitle;

    var quoteBox = document.getElementById('wkWbModalQuote');
    if (target.kind === 'text' && target.quote && target.quote.exact) {
      quoteBox.textContent = '“' + target.quote.exact + '”';
      quoteBox.hidden = false;
    } else if (target.kind === 'figure') {
      var sh = target.shape;
      quoteBox.innerHTML = sh.kind === 'rect'
        ? (wbIcon('image', 12) + ' ' + escHtml(target.targetKey) + ' · 红框 (' + Math.round(sh.x * 100) + '%, ' + Math.round(sh.y * 100) + '%, ' + Math.round(sh.width * 100) + '%×' + Math.round(sh.height * 100) + '%)')
        : (wbIcon('map-pin', 12) + ' ' + escHtml(target.targetKey) + ' · 图钉 (' + Math.round(sh.x * 100) + '%, ' + Math.round(sh.y * 100) + '%)');
      quoteBox.hidden = false;
    } else if (cleanHint) {
      quoteBox.textContent = '小节 / 主题：' + cleanHint;
      quoteBox.hidden = false;
    } else {
      quoteBox.hidden = true;
    }

    renderModalChips();
    var taEl = document.getElementById('wkWbModalText');
    var baseText = editingRev ? editingRev.feedback : '';
    var dKey = draftTargetKey(target, editingRev);
    var savedDraft = loadUnsavedDraft();
    var restored = false;
    if (savedDraft && savedDraft.key === dKey && typeof savedDraft.text === 'string' && savedDraft.text.trim() && savedDraft.text !== baseText) {
      taEl.value = savedDraft.text;
      restored = true;
    } else {
      taEl.value = baseText;
    }
    var unsavedBar = document.getElementById('wkWbUnsavedBar');
    if (unsavedBar) unsavedBar.hidden = true;
    sticky.hidden = false;
    positionSticky(anchor);
    if (restored) showToast('已自动恢复上次未保存的草稿文字。');
    setTimeout(function () { taEl.focus(); }, 30);
  }

  function draftTargetKey(target, editingRev) {
    if (editingRev && editingRev.annotationId) return 'edit:' + editingRev.annotationId;
    if (!target) return 'global';
    var q = (target.quote && target.quote.exact) ? target.quote.exact.slice(0, 64) : '';
    return [target.kind || '', target.pageId || '', target.contentId || '', target.targetKey || '', q].join('|');
  }

  function loadUnsavedDraft() {
    return safeRead(storagePrefix() + 'unsavedDraft', null);
  }

  function saveUnsavedDraft(text) {
    var d = wb.pendingDraft;
    if (!d || wb.readOnlyGuard) return;
    var p = storagePrefix() + 'unsavedDraft';
    var baseText = d.editingRev ? (d.editingRev.feedback || '') : '';
    if (!text || !text.trim() || text === baseText) {
      try { window.localStorage.removeItem(p); } catch (e) {}
      return;
    }
    safeWrite(p, {
      key: draftTargetKey(d.target, d.editingRev),
      text: text,
      updatedAt: new Date().toISOString()
    });
  }

  function clearUnsavedDraft() {
    try { window.localStorage.removeItem(storagePrefix() + 'unsavedDraft'); } catch (e) {}
  }

  function isComposerDirty() {
    var d = wb.pendingDraft;
    if (!d) return false;
    var ta = document.getElementById('wkWbModalText');
    if (!ta) return false;
    var cur = ta.value.trim();
    var base = d.editingRev ? String(d.editingRev.feedback || '').trim() : '';
    return cur.length > 0 && cur !== base;
  }

  function renderModalChips() {
    var cfg = wbConfig();
    var dims = memoryDimensions();
    var d = wb.pendingDraft;
    if (!d) return;

    var pillsHost = document.getElementById('wkWbActivePills');
    if (pillsHost) {
      var html = '<span class="wk-wb-mini-pill type">' + escHtml(d.feedbackType) + '</span>';
      if (d.memoryLabel) html += '<span class="wk-wb-mini-pill">' + escHtml(d.memoryLabel) + '</span>';
      d.rootCauses.forEach(function (c) {
        html += '<span class="wk-wb-mini-pill cause"># ' + escHtml(c) + '</span>';
      });
      if (d.promoteToMemory) html += '<span class="wk-wb-mini-pill rule">' + wbIcon('star', 10) + ' 长期规范</span>';
      pillsHost.innerHTML = html;
    }

    var tType = document.getElementById('wkWbBtnType');
    var tCause = document.getElementById('wkWbBtnCause');
    var tDim = document.getElementById('wkWbBtnDim');
    var tRule = document.getElementById('wkWbBtnRule');
    if (tType) tType.classList.toggle('on', d.openSubpop === 'type');
    if (tCause) {
      tCause.innerHTML = (d.rootCauses.length ? ('根因 (' + d.rootCauses.length + ') ') : '根因 ') + wbIcon('chevron-down', 12);
      tCause.classList.toggle('on', d.openSubpop === 'cause' || d.rootCauses.length > 0);
    }
    if (tDim) tDim.classList.toggle('on', d.openSubpop === 'dim');
    if (tRule) tRule.classList.toggle('rule-on', Boolean(d.promoteToMemory));

    var subpop = document.getElementById('wkWbSubpop');
    var subLabel = document.getElementById('wkWbSubpopLabel');
    var subChips = document.getElementById('wkWbSubpopChips');
    if (!subpop || !subChips) return;
    if (!d.openSubpop) {
      subpop.hidden = true;
      return;
    }
    subpop.hidden = false;
    subChips.innerHTML = '';

    if (d.openSubpop === 'type') {
      subLabel.textContent = '选择反馈类型';
      cfg.feedbackTypes.forEach(function (t) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'wk-wb-chip' + (d.feedbackType === t.id ? ' selected' : '');
        b.innerHTML = (t.icon ? (wbIcon(t.icon, 12) + ' ') : '') + escHtml(t.label);
        b.addEventListener('click', function () {
          d.feedbackType = t.id;
          if (t.id.indexOf('风格') >= 0) d.promoteToMemory = true;
          d.openSubpop = null;
          renderModalChips();
        });
        subChips.appendChild(b);
      });
    } else if (d.openSubpop === 'dim') {
      subLabel.textContent = '选择沉淀归属维度（references/）';
      dims.forEach(function (m) {
        var active = d.memoryRef && d.memoryRef.id === m.id;
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'wk-wb-chip' + (active ? ' selected' : '');
        b.innerHTML = (m.icon ? (wbIcon(m.icon, 12) + ' ') : '') + escHtml(m.label);
        b.addEventListener('click', function () {
          d.memoryRef = { kind: m.kind, id: m.id };
          d.memoryLabel = m.label;
          d.openSubpop = null;
          renderModalChips();
        });
        subChips.appendChild(b);
      });
    } else if (d.openSubpop === 'cause') {
      subLabel.textContent = '勾选困惑根因（可多选，用于自动诊断写作风格）';
      cfg.rootCauses.forEach(function (c) {
        var active = d.rootCauses.indexOf(c) >= 0;
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'wk-wb-chip cause' + (active ? ' selected' : '');
        b.textContent = c;
        b.addEventListener('click', function () {
          var idx = d.rootCauses.indexOf(c);
          if (idx >= 0) d.rootCauses.splice(idx, 1);
          else d.rootCauses.push(c);
          renderModalChips();
        });
        subChips.appendChild(b);
      });
    }
  }

  function closeFeedbackModal(force) {
    var unsavedBar = document.getElementById('wkWbUnsavedBar');
    if (!force && wb.pendingDraft && isComposerDirty()) {
      if (unsavedBar) {
        unsavedBar.hidden = false;
        clampStickyInView();
      }
      return;
    }
    if (unsavedBar) unsavedBar.hidden = true;
    clearUnsavedDraft();
    clearDraftHighlight();
    var sticky = document.getElementById('wkWbSticky');
    if (sticky) sticky.hidden = true;
    wb.pendingDraft = null;
  }

  function saveFeedbackModal() {
    var d = wb.pendingDraft;
    if (!d) return;
    if (wb.readOnlyGuard) {
      showToast('检测到更高版本存储 schema，当前处于只读保护模式，请先导出备份。');
      return;
    }
    var text = document.getElementById('wkWbModalText').value.trim();
    if (!text) {
      document.getElementById('wkWbModalText').focus();
      showToast('请先写下你的困惑或修改意见。');
      return;
    }
    var meta = bookMeta();
    var prev = d.editingRev;
    var parents = prev ? [{ bookId: prev.bookId, annotationId: prev.annotationId, revision: prev.revision, contentHash: prev.contentHash }] : [];
    var revNum = prev ? prev.revision + 1 : 1;
    var payload = {
      parents: parents,
      target: d.target,
      widgetState: null,
      feedbackType: d.feedbackType,
      memoryRef: d.memoryRef,
      memoryLabel: d.memoryLabel,
      feedback: text,
      promoteToMemory: Boolean(d.promoteToMemory),
      extensions: d.rootCauses.length ? { rootCauses: d.rootCauses.slice() } : {}
    };
    var hash = computeAnnotationHash(payload);
    var record = {
      protocolVersion: 1,
      bookId: meta.bookId,
      annotationId: prev ? prev.annotationId : uid('ann'),
      revision: revNum,
      contentHash: hash,
      kbVersion: meta.version,
      createdAt: new Date().toISOString(),
      parents: payload.parents,
      target: payload.target,
      widgetState: payload.widgetState,
      feedbackType: payload.feedbackType,
      memoryRef: payload.memoryRef,
      memoryLabel: payload.memoryLabel,
      feedback: payload.feedback,
      promoteToMemory: payload.promoteToMemory,
      extensions: payload.extensions
    };
    wb.revisions.push(record);
    if (!persistRevision(record)) {
      wb.revisions.pop();
      showToast('本地存储写入失败（配额不足或只读），请先导出 JSON 备份。');
      return;
    }
    // If user had hidden margin notes, unhide so they immediately see their newly settled note
    if (wb.notesHidden) {
      wb.notesHidden = false;
      document.body.classList.remove('wk-wb-notes-hidden');
      persistUiFlag({ notesHidden: false });
    }
    wb.activeRevKey = revKey(record);
    clearUnsavedDraft();
    closeFeedbackModal(true);
    refreshAll();
    showToast('批注已直接沉淀到页边（rev ' + revNum + ' · 可随时在右上角一键复制给 AI）');
  }

  // =========================================================================
  // Non-Blocking Slide-Over Side Drawer (Cross-Chapter, Insights, Memory/Backup)
  // =========================================================================
  function openDrawer(tab) {
    if (tab) wb.drawerTab = tab;
    wb.drawerOpen = true;
    var el = document.getElementById('wkWbDrawer');
    var bd = document.getElementById('wkWbDrawerBackdrop');
    if (el) el.hidden = false;
    if (bd) bd.hidden = false;
    renderDrawer();
  }

  function closeDrawer() {
    wb.drawerOpen = false;
    var el = document.getElementById('wkWbDrawer');
    var bd = document.getElementById('wkWbDrawerBackdrop');
    if (el) el.hidden = true;
    if (bd) bd.hidden = true;
  }

  function renderBars(items, emptyText) {
    if (!items.length) return '<p style="font-size:12px;color:var(--wb-text-3);margin:0;">' + escHtml(emptyText) + '</p>';
    var max = items[0].count || 1;
    return items.slice(0, 6).map(function (it) {
      var pct = Math.max(12, Math.round((it.count / max) * 100));
      return '<div class="wk-wb-bar-row">' +
        '<span class="wk-wb-bar-label" title="' + escHtml(it.label) + '">' + escHtml(it.label) + '</span>' +
        '<div class="wk-wb-bar-track"><div class="wk-wb-bar-fill" style="width:' + pct + '%"></div></div>' +
        '<span class="wk-wb-bar-val">' + it.count + '</span>' +
      '</div>';
    }).join('');
  }

  function renderMemoryLayer() {
    var meta = bookMeta();
    var host = document.getElementById('wkWbMemGrid');
    if (!host) return;
    if (!meta.entries.length) {
      host.innerHTML = '<div class="wk-wb-empty">当前 <code>references/index.md</code> 尚未登记带公开摘要的规则条目。后续迭代沉淀后会自动同步显示在这里。</div>';
      return;
    }

    var buckets = [];
    if (meta.groups.length) {
      var map = {};
      meta.groups.forEach(function (g) {
        var b = { id: g.id, title: (g.display && g.display.title) || g.id, summary: (g.display && g.display.summary) || '', items: [] };
        map[g.id] = b;
        buckets.push(b);
      });
      var ungrouped = { id: '_other', title: '其他已沉淀条目', summary: '', items: [] };
      meta.entries.forEach(function (e) {
        var placed = false;
        (e.groupIds || []).forEach(function (gid) {
          if (map[gid]) { map[gid].items.push(e); placed = true; }
        });
        if (!placed) ungrouped.items.push(e);
      });
      if (ungrouped.items.length) buckets.push(ungrouped);
    } else {
      var kindMap = {};
      meta.entries.forEach(function (e) {
        var k = e.kind || '知识规则';
        if (!kindMap[k]) {
          kindMap[k] = { id: k, title: k, summary: '', items: [] };
          buckets.push(kindMap[k]);
        }
        kindMap[k].items.push(e);
      });
    }

    host.innerHTML = buckets.map(function (b) {
      var statuses = b.items.map(function (x) { return (x.evidence && x.evidence.status) || 'documented'; });
      var groupStatus = statuses.length && statuses.every(function (s) { return s === 'verified'; })
        ? 'verified'
        : (statuses.some(function (s) { return s === 'verified' || s === 'partial'; }) ? 'partial' : 'documented');

      var itemsHtml = b.items.map(function (e) {
        var st = (e.evidence && e.evidence.status) || 'documented';
        var title = (e.display && e.display.title) || e.id;
        var summary = (e.display && e.display.summary) || '';
        var ops = (e.display && Array.isArray(e.display.operations)) ? e.display.operations : [];
        return '<div class="wk-wb-mem-item">' +
          '<div class="wk-wb-mem-item-top">' +
            '<span class="wk-wb-mem-item-title">' + escHtml(title) + '</span>' +
            '<span class="wk-wb-status ' + escHtml(st) + '">' + escHtml(st) + '</span>' +
          '</div>' +
          '<div>' + escHtml(summary) + '</div>' +
          (e.sourcePath ? '<div class="wk-wb-mem-path">' + escHtml(e.sourcePath) + '</div>' : '') +
          (ops.length ? '<div class="wk-wb-mem-ops">' + ops.map(function (o) { return '<span class="wk-wb-op-chip">' + escHtml(o) + '</span>'; }).join('') + '</div>' : '') +
        '</div>';
      }).join('');

      return '<div class="wk-wb-mem-card">' +
        '<div class="wk-wb-mem-head">' +
          '<h3>' + escHtml(b.title) + '</h3>' +
          '<span class="wk-wb-status ' + escHtml(groupStatus) + '">' + escHtml(groupStatus) + '</span>' +
        '</div>' +
        (b.summary ? '<div style="font-size:12px;color:var(--wb-text-2);">' + escHtml(b.summary) + '</div>' : '') +
        itemsHtml +
      '</div>';
    }).join('');
  }

  function renderDrawer() {
    var meta = bookMeta();
    var analytics = computeAnalytics();
    var pkg = buildFeedbackPackage('full');

    document.getElementById('wkWbVerTag').textContent = meta.version;
    document.getElementById('wkWbVerTag2').textContent = meta.version;
    document.getElementById('wkWbDrawerCopyCount').textContent = String(analytics.pendingCount);
    document.getElementById('wkWbTabNotesCount').textContent = String(analytics.pendingCount);

    // Sync active tab buttons & panes
    document.querySelectorAll('[data-wb-tab]').forEach(function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-wb-tab') === wb.drawerTab);
    });
    document.querySelectorAll('[data-wb-pane]').forEach(function (pane) {
      pane.hidden = pane.getAttribute('data-wb-pane') !== wb.drawerTab;
    });

    // Insights pane
    document.getElementById('wkWbStatPending').textContent = String(analytics.pendingCount);
    document.getElementById('wkWbStatFig').textContent = String(analytics.figCount);
    document.getElementById('wkWbStatStyle').textContent = String(analytics.styleCount);
    document.getElementById('wkWbStatResolved').textContent = String(analytics.resolvedCount);
    document.getElementById('wkWbPreviewPre').textContent = pkg.markdown;
    document.getElementById('wkWbPagesChart').innerHTML = renderBars(analytics.topPages, '划词或标图后，这里会自动统计高频卡点章节。');
    document.getElementById('wkWbCausesChart').innerHTML = renderBars(analytics.topCauses, '在批注卡片勾选根因标签后，这里会量化主要阻力。');
    document.getElementById('wkWbAdviceList').innerHTML = analytics.advice.map(function (a) { return '<li>' + escHtml(a) + '</li>'; }).join('');

    // Notes pane
    var pending = activeHeads();
    var resolved = resolvedHeads();
    var dismissed = dismissedHeads();
    var filters = [
      { id: 'pending', label: '待处理 (' + pending.length + ')' },
      { id: 'figure', icon: 'image', label: '配图' },
      { id: 'confused', icon: 'circle-help', label: '没听懂' },
      { id: 'style', icon: 'palette', label: '风格' },
      { id: 'resolved', label: '已解决 (' + resolved.length + ')' },
      { id: 'all', label: '全部 (' + (pending.length + resolved.length) + ')' }
    ];
    if (dismissed.length > 0 || wb.activeFilter === 'dismissed') {
      filters.push({ id: 'dismissed', icon: 'trash', label: '回收站 (' + dismissed.length + ')' });
    }
    var fHost = document.getElementById('wkWbFilters');
    fHost.innerHTML = '';
    filters.forEach(function (f) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'wk-wb-filter' + (wb.activeFilter === f.id ? ' active' : '');
      b.innerHTML = (f.icon ? (wbIcon(f.icon, 12) + ' ') : '') + escHtml(f.label);
      b.addEventListener('click', function () {
        wb.activeFilter = f.id;
        renderDrawer();
      });
      fHost.appendChild(b);
    });

    var list;
    if (wb.activeFilter === 'pending') list = pending;
    else if (wb.activeFilter === 'resolved') list = resolved;
    else if (wb.activeFilter === 'dismissed') list = dismissed;
    else if (wb.activeFilter === 'figure') list = pending.filter(function (r) { return (r.target && r.target.kind === 'figure') || (r.feedbackType || '').indexOf('配图') >= 0; });
    else if (wb.activeFilter === 'confused') list = pending.filter(function (r) { return (r.feedbackType || '').indexOf('没听懂') >= 0; });
    else if (wb.activeFilter === 'style') list = pending.filter(function (r) { return r.promoteToMemory || (r.feedbackType || '').indexOf('风格') >= 0; });
    else list = pending.concat(resolved);

    var listHost = document.getElementById('wkWbList');
    listHost.innerHTML = '';
    if (!list.length) {
      listHost.innerHTML = wb.activeFilter === 'dismissed'
        ? '<div class="wk-wb-empty">回收站为空。之前删除的批注文字都会保留在这里，随时可一键恢复。</div>'
        : '<div class="wk-wb-empty">当前筛选下暂无批注。直接在阅读页划选文字、或点图上「标图」即可原地沉淀批注。</div>';
    } else {
      list.slice().reverse().forEach(function (r) {
        var k = revKey(r);
        var isResolved = Boolean(wb.consumedKeys[k]);
        var isDismissed = Boolean(!isResolved && wb.dismissedKeys[k]);
        var card = document.createElement('div');
        card.className = 'wk-wb-note' + (isResolved ? ' consumed' : '') + (isDismissed ? ' dismissed' : '');

        var causes = (r.extensions && Array.isArray(r.extensions.rootCauses)) ? r.extensions.rootCauses : [];
        var tagsHtml = '<span class="wk-wb-tag' + (r.target.kind === 'figure' ? ' danger' : '') + '">' + escHtml(r.feedbackType) + '</span>';
        if (r.memoryLabel) tagsHtml += '<span class="wk-wb-tag neutral">' + escHtml(r.memoryLabel) + '</span>';
        if (r.promoteToMemory) tagsHtml += '<span class="wk-wb-tag ok">长期规范</span>';
        if (isResolved) tagsHtml += '<span class="wk-wb-tag ok">已消费 (' + escHtml(wb.consumedKeys[k]) + ')</span>';
        if (isDismissed) tagsHtml += '<span class="wk-wb-tag warn">已移入回收站</span>';
        causes.forEach(function (c) { tagsHtml += '<span class="wk-wb-tag neutral">' + escHtml(c) + '</span>'; });

        var quoteHtml = '';
        if (r.target.kind === 'text' && r.target.quote && r.target.quote.exact) {
          quoteHtml = '<div class="wk-wb-note-quote">“' + escHtml(r.target.quote.exact.slice(0, 140)) + '”</div>';
        } else if (r.target.kind === 'figure') {
          var sh = r.target.shape;
          var desc = sh.kind === 'rect'
            ? ('红框 (' + Math.round(sh.x * 100) + '%, ' + Math.round(sh.y * 100) + '%, ' + Math.round(sh.width * 100) + '%×' + Math.round(sh.height * 100) + '%)')
            : ('图钉 (' + Math.round(sh.x * 100) + '%, ' + Math.round(sh.y * 100) + '%)');
          quoteHtml = '<div class="wk-wb-note-quote">' + wbIcon('image', 12) + ' ' + escHtml(r.target.targetKey) + ' · ' + desc + '</div>';
        }

        card.innerHTML =
          '<div class="wk-wb-note-head"><div class="wk-wb-tags">' + tagsHtml + '</div>' +
          '<span class="wk-wb-note-meta">' + escHtml(pageTitleFor(r.target.pageId)) + ' · rev ' + r.revision + '</span></div>' +
          quoteHtml +
          '<div class="wk-wb-note-body">' + escHtml(r.feedback) + '</div>' +
          '<div class="wk-wb-note-ops"></div>';

        var ops = card.querySelector('.wk-wb-note-ops');
        if (r.target.kind === 'figure') {
          var copyFig = document.createElement('button');
          copyFig.type = 'button';
          copyFig.className = 'wk-wb-btn wk-wb-btn-sm';
          copyFig.innerHTML = wbIcon('clipboard-copy', 12) + ' 复制带框图';
          copyFig.addEventListener('click', function () {
            closeDrawer();
            if (window.WK && window.WK.navigate) {
              window.WK.navigate({ pageId: r.target.pageId, contentId: r.target.contentId || undefined }).then(function () {
                exportAnnotatedFigure(r.target.targetKey, false);
              });
            } else {
              exportAnnotatedFigure(r.target.targetKey, false);
            }
          });
          ops.appendChild(copyFig);
        }

        var jumpBtn = document.createElement('button');
        jumpBtn.type = 'button';
        jumpBtn.className = 'wk-wb-btn wk-wb-btn-sm';
        jumpBtn.textContent = '定位原处';
        jumpBtn.addEventListener('click', function () {
          closeDrawer();
          if (window.WK && window.WK.navigate) {
            window.WK.navigate({
              pageId: r.target.pageId,
              contentId: r.target.contentId || undefined,
              widgetId: r.target.widgetId || undefined,
              widgetState: r.widgetState || undefined
            }).then(function () {
              enhanceFiguresAndSections();
              setTimeout(function () { focusAnnotation(k, { scrollToAnchor: true }); }, 60);
            });
          } else {
            focusAnnotation(k, { scrollToAnchor: true });
          }
        });
        ops.appendChild(jumpBtn);

        if (isDismissed) {
          var restoreBtn = document.createElement('button');
          restoreBtn.type = 'button';
          restoreBtn.className = 'wk-wb-btn wk-wb-btn-primary wk-wb-btn-sm';
          restoreBtn.innerHTML = wbIcon('rotate-ccw', 12) + ' 恢复到页边';
          restoreBtn.addEventListener('click', function () { restoreAnnotation(r); });
          ops.appendChild(restoreBtn);
        } else if (!isResolved) {
          var editBtn = document.createElement('button');
          editBtn.type = 'button';
          editBtn.className = 'wk-wb-btn wk-wb-btn-sm';
          editBtn.textContent = '编辑';
          editBtn.addEventListener('click', function () { openFeedbackModal(r.target, r.feedbackType, r); });
          ops.appendChild(editBtn);

          var delBtn = document.createElement('button');
          delBtn.type = 'button';
          delBtn.className = 'wk-wb-btn wk-wb-btn-sm';
          delBtn.textContent = '移入回收站';
          delBtn.addEventListener('click', function () { dismissAnnotation(r); });
          ops.appendChild(delBtn);
        }

        listHost.appendChild(card);
      });
    }

    renderMemoryLayer();
  }

  function exportFullBackup() {
    var meta = bookMeta();
    var backup = {
      protocolVersion: 1,
      stateSchemaVersion: SUPPORTED_STATE_SCHEMA,
      bookId: meta.bookId,
      kbVersion: meta.version,
      exportedAt: new Date().toISOString(),
      dismissedKeys: wb.dismissedKeys,
      revisions: wb.revisions,
      consumedKeys: wb.consumedKeys
    };
    triggerBlobDownload(
      new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' }),
      meta.bookId + '-backup-' + new Date().toISOString().slice(0, 10) + '.json'
    );
    showToast('已导出完整 JSON 备份（含全部批注修订、根因标签与消费记录）。');
  }

  function importBackupFile(file) {
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var data = JSON.parse(String(reader.result || ''));
        if (data.protocolVersion !== 1 || data.bookId !== bookMeta().bookId) {
          showToast('导入中止：备份 bookId 或协议版本与本书不匹配。');
          return;
        }
        if ((data.stateSchemaVersion || 1) > SUPPORTED_STATE_SCHEMA) {
          showToast('导入中止：备份 schema 高于当前阅读器支持版本。');
          return;
        }
        var existing = {};
        wb.revisions.forEach(function (r) { existing[revKey(r)] = true; });
        var added = 0;
        (data.revisions || []).forEach(function (r) {
          if (!r || !r.contentHash) return;
          var k = revKey(r);
          if (!existing[k]) {
            wb.revisions.push(r);
            persistRevision(r);
            existing[k] = true;
            added++;
          }
        });
        Object.assign(wb.consumedKeys, data.consumedKeys || {});
        safeWrite(storagePrefix() + 'consumed', wb.consumedKeys);
        refreshAll();
        showToast('合并导入成功：新增 ' + added + ' 条修订，已消费历史完整保留。');
      } catch (e) {
        showToast('JSON 解析失败：' + e.message);
      }
    };
    reader.readAsText(file);
  }

  function refreshAll() {
    updateBadges();
    enhanceFiguresAndSections();
    if (wb.drawerOpen) renderDrawer();
  }

  function renderSelectionBarButtons() {
    var bar = document.getElementById('wkWbSelbar');
    if (!bar) return;
    if (wb.annotating) {
      bar.innerHTML =
        '<button type="button" data-wb-quick="没听懂">' + wbIcon('circle-help', 13) + ' 没听懂</button>' +
        '<button type="button" data-wb-quick="表述不准确">' + wbIcon('pencil', 13) + ' 表述不准</button>' +
        '<button type="button" data-wb-quick="风格/基调/设计原则">' + wbIcon('palette', 13) + ' 风格/基调</button>' +
        '<button type="button" data-wb-quick="想展开细讲">' + wbIcon('plus', 13) + ' 想深挖</button>';
    } else {
      bar.innerHTML =
        '<button type="button" data-wb-quick="没听懂">' + wbIcon('highlighter', 13) + ' 批注</button>' +
        '<span class="wk-wb-selbar-sep"></span>' +
        '<button type="button" data-wb-quick="表述不准确">' + wbIcon('pencil', 13) + ' 表述不准</button>' +
        '<button type="button" data-wb-quick="想展开细讲">' + wbIcon('plus', 13) + ' 想深挖</button>';
    }
    bar.querySelectorAll('[data-wb-quick]').forEach(function (btn) {
      btn.addEventListener('mousedown', function (e) { e.preventDefault(); });
      btn.addEventListener('click', function () {
        var type = btn.getAttribute('data-wb-quick');
        var d = wb.selDraft;
        bar.hidden = true;
        if (!d) return;
        wb.selDraft = null;
        try { window.getSelection().removeAllRanges(); } catch (e) {}
        openFeedbackModal(d.target, type, null, null, d.anchor);
      });
    });
  }

  function buildDom() {
    if (document.getElementById('wkWbRoot')) return;
    var root = document.createElement('div');
    root.id = 'wkWbRoot';
    root.className = 'wk-wb-root';
    root.innerHTML =
      // Top-right floating pill controls (Direct Copy right on the reading page!)
      '<div class="wk-wb-floatbar" id="wkWbFloatbar">' +
        '<button type="button" class="wk-wb-pill" id="wkWbToggleBtn" title="开启后可在图上拉红框/插图钉、在小节标题旁标困惑；划词随时可直接批注">' + wbIcon('pencil', 13) + '<span class="wk-wb-pill-lbl">批注</span></button>' +
        '<button type="button" class="wk-wb-pill wk-wb-pill-primary" id="wkWbQuickCopyBtn" title="直接复制全书待处理批注反馈包发给 AI，无需跳转其他页面" hidden>' + wbIcon('clipboard-copy', 13) + '<span class="wk-wb-pill-lbl">复制反馈</span> <span class="wk-wb-pill-count" id="wkWbQuickCount">0</span></button>' +
        '<button type="button" class="wk-wb-pill" id="wkWbOpenStudioBtn" title="侧边抽屉：查看跨章节批注、困惑诊断、记忆层与 JSON 备份">' + wbIcon('inbox', 13) + '<span class="wk-wb-pill-lbl">汇总</span> <span class="wk-wb-pill-count" id="wkWbCount">0</span></button>' +
        '<button type="button" class="wk-wb-pill wk-wb-pill-icon" id="wkWbEyeBtn" title="暂时隐藏或显示页边标注" aria-label="暂时隐藏或显示页边标注" hidden>' + wbIcon('eye', 14) + '</button>' +
      '</div>' +
      // In-Page Settled Margin Comment Layer (Document-coordinate absolute overlay)
      '<div class="wk-wb-margin-layer" id="wkWbMarginLayer" aria-label="页边批注" hidden>' +
        '<div class="wk-wb-connector" id="wkWbConnector"></div>' +
      '</div>' +
      // Floating toast when drawer is closed (bottom-center so it never collides with margin cards or FAB stack)
      '<div class="wk-wb-toast" id="wkWbFloatToast" style="position:fixed;bottom:22px;left:50%;transform:translateX(-50%);max-width:calc(100vw - 32px);z-index:160;box-shadow:var(--wb-shadow-2);margin:0;" hidden></div>' +
      // Selection quick toolbar (works right away in dev mode!)
      '<div class="wk-wb-selbar" id="wkWbSelbar" hidden></div>' +
      // Frosted-Glass Floating Comment Composer Card (No backdrop dim!)
      '<div class="wk-wb-sticky" id="wkWbSticky" role="dialog" aria-label="记录批注" hidden>' +
        '<div class="wk-wb-sticky-bar" id="wkWbStickyDrag">' +
          '<span class="wk-wb-sticky-title"><span class="wk-wb-sticky-grip">' + wbIcon('grip-vertical', 14) + '</span><span class="wk-wb-loc" id="wkWbModalLoc"></span></span>' +
          '<button type="button" class="wk-wb-close" id="wkWbModalClose" aria-label="关闭">' + wbIcon('x', 15) + '</button>' +
        '</div>' +
        '<div class="wk-wb-sticky-body">' +
          '<div class="wk-wb-quote-box" id="wkWbModalQuote" hidden></div>' +
          '<textarea class="wk-wb-textarea" id="wkWbModalText" placeholder="写下你的想法、困惑或修改意见…（⌘/Ctrl+Enter 直接沉淀到页边）"></textarea>' +
          '<div class="wk-wb-active-pills" id="wkWbActivePills"></div>' +
        '</div>' +
        '<div class="wk-wb-glass-foot">' +
          '<div class="wk-wb-tool-row">' +
            '<button type="button" class="wk-wb-tbtn" id="wkWbBtnType">类型 ' + wbIcon('chevron-down', 12) + '</button>' +
            '<button type="button" class="wk-wb-tbtn" id="wkWbBtnCause">根因 ' + wbIcon('chevron-down', 12) + '</button>' +
            '<button type="button" class="wk-wb-tbtn" id="wkWbBtnDim">归属 ' + wbIcon('chevron-down', 12) + '</button>' +
            '<button type="button" class="wk-wb-tbtn" id="wkWbBtnRule" title="标记为本书长期写作/作图规范">' + wbIcon('star', 12) + ' 红线</button>' +
          '</div>' +
          '<button type="button" class="wk-wb-send-circle" id="wkWbModalSave" title="保存并沉淀到页边 (⌘/Ctrl+Enter)" aria-label="保存批注">' + wbIcon('arrow-up', 15) + '</button>' +
        '</div>' +
        '<div class="wk-wb-subpop" id="wkWbSubpop" hidden>' +
          '<div class="wk-wb-subpop-label" id="wkWbSubpopLabel"></div>' +
          '<div class="wk-wb-chips" id="wkWbSubpopChips"></div>' +
        '</div>' +
        '<div class="wk-wb-unsaved-bar" id="wkWbUnsavedBar" hidden>' +
          '<span class="wk-wb-unsaved-msg">有未保存的文字，关闭会丢失：</span>' +
          '<div class="wk-wb-unsaved-btns">' +
            '<button type="button" class="wk-wb-btn wk-wb-btn-primary wk-wb-btn-sm" id="wkWbUnsavedSave">保存批注</button>' +
            '<button type="button" class="wk-wb-btn wk-wb-btn-sm" id="wkWbUnsavedKeep">继续写</button>' +
            '<button type="button" class="wk-wb-btn wk-wb-btn-sm wk-wb-btn-danger-ghost" id="wkWbUnsavedDrop">放弃关闭</button>' +
          '</div>' +
        '</div>' +
      '</div>' +
      // Lightweight Non-Blocking Right-Side Slide-Over Drawer (Replaces Full-Screen Takeover Page)
      '<div class="wk-wb-drawer-backdrop" id="wkWbDrawerBackdrop" hidden></div>' +
      '<aside class="wk-wb-drawer" id="wkWbDrawer" role="dialog" aria-label="批注汇总、困惑诊断与持久记忆" hidden>' +
        '<div class="wk-wb-drawer-head">' +
          '<div class="wk-wb-drawer-head-row">' +
            '<div class="wk-wb-drawer-title"><span>批注汇总与记忆</span><span class="wk-wb-ver-pill" id="wkWbVerTag">v1.0</span></div>' +
            '<button type="button" class="wk-wb-close" id="wkWbCloseStudioBtn" aria-label="关闭抽屉">' + wbIcon('x', 15) + '</button>' +
          '</div>' +
          '<div class="wk-wb-drawer-quick">' +
            '<button type="button" class="wk-wb-btn wk-wb-btn-primary wk-wb-btn-sm" id="wkWbCopyFullBtn">' + wbIcon('clipboard-copy', 13) + ' 复制闭环反馈包 (<span id="wkWbDrawerCopyCount">0</span>)</button>' +
            '<button type="button" class="wk-wb-btn wk-wb-btn-sm" id="wkWbAddGlobalBtn">' + wbIcon('palette', 13) + ' 全局风格要求</button>' +
            '<button type="button" class="wk-wb-btn wk-wb-btn-sm" id="wkWbDlJsonBtn">' + wbIcon('download', 13) + ' JSON</button>' +
          '</div>' +
          '<div class="wk-wb-drawer-tabs" role="tablist">' +
            '<button type="button" class="wk-wb-tab active" data-wb-tab="notes">全部批注 (<span id="wkWbTabNotesCount">0</span>)</button>' +
            '<button type="button" class="wk-wb-tab" data-wb-tab="insights">困惑诊断</button>' +
            '<button type="button" class="wk-wb-tab" data-wb-tab="memory">记忆与备份</button>' +
          '</div>' +
        '</div>' +
        '<div class="wk-wb-drawer-body">' +
          '<div class="wk-wb-toast" id="wkWbToast" hidden></div>' +
          // Tab 1: Cross-chapter Notes
          '<div data-wb-pane="notes">' +
            '<div class="wk-wb-filters" id="wkWbFilters"></div>' +
            '<div class="wk-wb-list" id="wkWbList"></div>' +
          '</div>' +
          // Tab 2: Confusion Analytics & Writing Review
          '<div data-wb-pane="insights" hidden>' +
            '<div class="wk-wb-stats">' +
              '<div class="wk-wb-stat"><div class="wk-wb-stat-num accent" id="wkWbStatPending">0</div><div class="wk-wb-stat-label">待发给 AI 的批注</div></div>' +
              '<div class="wk-wb-stat"><div class="wk-wb-stat-num danger" id="wkWbStatFig">0</div><div class="wk-wb-stat-label">配图 / 图形问题</div></div>' +
              '<div class="wk-wb-stat"><div class="wk-wb-stat-num warn" id="wkWbStatStyle">0</div><div class="wk-wb-stat-label">风格 / 长期红线</div></div>' +
              '<div class="wk-wb-stat"><div class="wk-wb-stat-num ok" id="wkWbStatResolved">0</div><div class="wk-wb-stat-label">已解决并归档</div></div>' +
            '</div>' +
            '<div class="wk-wb-panel"><h3>高频卡点章节分布</h3><div id="wkWbPagesChart"></div></div>' +
            '<div class="wk-wb-panel"><h3>困惑根因维度</h3><div id="wkWbCausesChart"></div></div>' +
            '<div class="wk-wb-advice"><h4>' + wbIcon('lightbulb', 14) + ' 自动提炼的写作与配图建议</h4><ul id="wkWbAdviceList"></ul></div>' +
            '<div class="wk-wb-card">' +
              '<h2>' + wbIcon('file-text', 14) + ' 复盘与反馈预览</h2>' +
              '<div class="wk-wb-action-row">' +
                '<button type="button" class="wk-wb-btn wk-wb-btn-sm" id="wkWbCopyReviewBtn">' + wbIcon('file-text', 13) + ' 复制纯写作复盘</button>' +
              '</div>' +
              '<details class="wk-wb-preview"><summary>预览完整闭环反馈包 Markdown</summary><pre id="wkWbPreviewPre"></pre></details>' +
            '</div>' +
          '</div>' +
          // Tab 3: Memory Layer & Backup
          '<div data-wb-pane="memory" hidden>' +
            '<div class="wk-wb-card">' +
              '<h2>' + wbIcon('arrow-up-down', 14) + ' 本地状态备份与精确生命周期</h2>' +
              '<div class="wk-wb-action-row">' +
                '<button type="button" class="wk-wb-btn wk-wb-btn-sm" id="wkWbBackupExportBtn">' + wbIcon('download', 13) + ' 导出完整备份</button>' +
                '<label class="wk-wb-btn wk-wb-btn-sm" style="cursor:pointer;">' + wbIcon('upload', 13) + ' 合并导入备份<input type="file" id="wkWbBackupImportInput" accept="application/json,.json" hidden /></label>' +
              '</div>' +
              '<div class="wk-wb-lifecycle">' + wbIcon('refresh-cw', 13) + ' 每条批注绑定当前版本（<code id="wkWbVerTag2">v1.0</code>）与 SHA-256 修订身份。AI 写入 <code>resolved</code> 回执并重建后，刷新页面自动归档已解决批注；导出后继续编辑的 <code>rev+1</code> 绝不被误清。仅本地 Dev 版可见，Publish 构建完全剥离。</div>' +
            '</div>' +
            '<div class="wk-wb-mem-grid" id="wkWbMemGrid"></div>' +
          '</div>' +
        '</div>' +
      '</aside>';

    document.body.appendChild(root);

    // Mount compact active-mode banner above reader
    var banner = document.createElement('div');
    banner.id = 'wkWbBanner';
    banner.className = 'wk-wb-banner';
    banner.hidden = true;
    banner.innerHTML =
      '<div class="wk-wb-banner-text">' + wbIcon('pencil', 13) + ' 批注模式已开：划词标困惑 · 图上点击插图钉或拖拽拉红框 · 所有批注直接沉淀在页边</div>' +
      '<div class="wk-wb-banner-actions">' +
        '<button type="button" class="wk-wb-btn wk-wb-btn-primary wk-wb-btn-sm" id="wkWbBannerCopy" hidden>' + wbIcon('clipboard-copy', 13) + ' 一键复制反馈</button>' +
        '<button type="button" class="wk-wb-btn wk-wb-btn-sm" id="wkWbBannerExit">退出批注</button>' +
      '</div>';
    var rEl = readerEl();
    if (rEl && rEl.parentNode) rEl.parentNode.insertBefore(banner, rEl);
    else document.body.insertBefore(banner, document.body.firstChild);

    // Event bindings
    document.getElementById('wkWbToggleBtn').addEventListener('click', function () { setAnnotationMode(!wb.annotating); });
    document.getElementById('wkWbQuickCopyBtn').addEventListener('click', copyFullFeedbackDirect);
    document.getElementById('wkWbBannerCopy').addEventListener('click', copyFullFeedbackDirect);
    document.getElementById('wkWbBannerExit').addEventListener('click', function () { setAnnotationMode(false); });
    document.getElementById('wkWbOpenStudioBtn').addEventListener('click', function () { openDrawer(); });
    document.getElementById('wkWbCloseStudioBtn').addEventListener('click', closeDrawer);
    document.getElementById('wkWbDrawerBackdrop').addEventListener('click', closeDrawer);
    document.getElementById('wkWbEyeBtn').addEventListener('click', function () { setNotesVisible(wb.notesHidden); });

    document.querySelectorAll('[data-wb-tab]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        wb.drawerTab = btn.getAttribute('data-wb-tab');
        renderDrawer();
      });
    });

    document.getElementById('wkWbModalClose').addEventListener('click', function () { closeFeedbackModal(false); });
    document.getElementById('wkWbModalSave').addEventListener('click', saveFeedbackModal);
    document.getElementById('wkWbUnsavedSave').addEventListener('click', saveFeedbackModal);
    document.getElementById('wkWbUnsavedKeep').addEventListener('click', function () {
      var bar = document.getElementById('wkWbUnsavedBar');
      if (bar) bar.hidden = true;
      var ta = document.getElementById('wkWbModalText');
      if (ta) ta.focus();
    });
    document.getElementById('wkWbUnsavedDrop').addEventListener('click', function () { closeFeedbackModal(true); });
    document.getElementById('wkWbModalText').addEventListener('input', function (e) {
      var bar = document.getElementById('wkWbUnsavedBar');
      if (bar) bar.hidden = true;
      saveUnsavedDraft(e.target.value);
    });
    document.getElementById('wkWbBtnType').addEventListener('click', function () {
      if (!wb.pendingDraft) return;
      wb.pendingDraft.openSubpop = wb.pendingDraft.openSubpop === 'type' ? null : 'type';
      renderModalChips();
      clampStickyInView();
    });
    document.getElementById('wkWbBtnCause').addEventListener('click', function () {
      if (!wb.pendingDraft) return;
      wb.pendingDraft.openSubpop = wb.pendingDraft.openSubpop === 'cause' ? null : 'cause';
      renderModalChips();
      clampStickyInView();
    });
    document.getElementById('wkWbBtnDim').addEventListener('click', function () {
      if (!wb.pendingDraft) return;
      wb.pendingDraft.openSubpop = wb.pendingDraft.openSubpop === 'dim' ? null : 'dim';
      renderModalChips();
      clampStickyInView();
    });
    document.getElementById('wkWbBtnRule').addEventListener('click', function () {
      if (!wb.pendingDraft) return;
      wb.pendingDraft.promoteToMemory = !wb.pendingDraft.promoteToMemory;
      renderModalChips();
    });
    document.getElementById('wkWbModalText').addEventListener('keydown', function (e) {
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
        e.preventDefault();
        saveFeedbackModal();
      }
    });

    // Make composer card freely draggable by its top bar
    (function bindStickyDrag() {
      var sticky = document.getElementById('wkWbSticky');
      var handle = document.getElementById('wkWbStickyDrag');
      var dragging = false, offX = 0, offY = 0;
      handle.addEventListener('pointerdown', function (e) {
        if (e.target.closest('button')) return;
        dragging = true;
        var r = sticky.getBoundingClientRect();
        offX = e.clientX - r.left;
        offY = e.clientY - r.top;
        handle.setPointerCapture(e.pointerId);
      });
      handle.addEventListener('pointermove', function (e) {
        if (!dragging) return;
        var nx = Math.max(8, Math.min(window.innerWidth - sticky.offsetWidth - 8, e.clientX - offX));
        var ny = Math.max(8, Math.min(window.innerHeight - 60, e.clientY - offY));
        sticky.style.left = Math.round(nx) + 'px';
        sticky.style.top = Math.round(ny) + 'px';
      });
      handle.addEventListener('pointerup', function () { dragging = false; });
      handle.addEventListener('pointercancel', function () { dragging = false; });
    })();

    document.getElementById('wkWbCopyFullBtn').addEventListener('click', copyFullFeedbackDirect);
    document.getElementById('wkWbCopyReviewBtn').addEventListener('click', function () {
      copyText(buildFeedbackPackage('writing-review').markdown, '已复制纯写作复盘与根因诊断到剪贴板！', '剪贴板不可用，请手动复制。');
    });
    document.getElementById('wkWbAddGlobalBtn').addEventListener('click', function () {
      closeDrawer();
      openFeedbackModal({ kind: 'section', pageId: currentPageId(), contentId: currentPageId(), widgetId: null }, '风格/基调/设计原则', null, '全书风格 / 配图 / 设计原则要求');
    });
    document.getElementById('wkWbDlJsonBtn').addEventListener('click', function () {
      var pkg = buildFeedbackPackage('full');
      triggerBlobDownload(new Blob([JSON.stringify(pkg.json, null, 2)], { type: 'application/json' }), bookMeta().bookId + '-feedback-' + Date.now() + '.json');
      showToast('已下载结构化反馈包 JSON。');
    });
    document.getElementById('wkWbBackupExportBtn').addEventListener('click', exportFullBackup);
    document.getElementById('wkWbBackupImportInput').addEventListener('change', function (e) {
      var file = e.target.files && e.target.files[0];
      if (file) importBackupFile(file);
      e.target.value = '';
    });

    // Selection detection (works smoothly in dev reading mode AND full annotation mode!)
    document.addEventListener('mouseup', function (e) {
      var bar = document.getElementById('wkWbSelbar');
      if (wb.drawerOpen) { bar.hidden = true; return; }
      if (e.target && e.target.closest && e.target.closest('#wkWbRoot')) return;
      var sel = window.getSelection();
      var exact = sel && !sel.isCollapsed ? sel.toString().trim() : '';
      if (!exact || exact.length < 2) { bar.hidden = true; wb.selDraft = null; return; }
      var node = sel.anchorNode && sel.anchorNode.nodeType === 1 ? sel.anchorNode : (sel.anchorNode && sel.anchorNode.parentElement);
      var rHost = readerEl() || document.body;
      if (!node || !rHost.contains(node)) { bar.hidden = true; wb.selDraft = null; return; }
      if (node.closest && node.closest('input, textarea, button, .wk-wb-inline-tray')) { bar.hidden = true; wb.selDraft = null; return; }
      var range = sel.getRangeAt(0);
      var rect = range.getBoundingClientRect();
      if (rect.width < 4) { bar.hidden = true; return; }

      var pageEl = node.closest('[data-wk-page]');
      var contentEl = node.closest('[data-wk-content]');
      var container = contentEl || pageEl || rHost;
      var extracted = extractExactSelectionQuote(range, container, exact);

      wb.selDraft = {
        anchor: { x: rect.right + 14, leftX: rect.left, y: Math.max(58, rect.top - 10) },
        target: {
          kind: 'text',
          pageId: pageEl ? pageEl.getAttribute('data-wk-page') : currentPageId(),
          contentId: contentEl ? contentEl.getAttribute('data-wk-content') : currentPageId(),
          widgetId: null,
          quote: extracted.quote
        }
      };
      renderSelectionBarButtons();
      bar.style.left = Math.max(150, Math.min(window.innerWidth - 150, rect.left + rect.width / 2)) + 'px';
      bar.style.top = Math.max(54, rect.top - 10) + 'px';
      bar.hidden = false;
    });

    // Clear active focus or selection bar when clicking empty reading area
    document.addEventListener('mousedown', function (e) {
      if (!e.target || !e.target.closest) return;
      if (!e.target.closest('#wkWbSelbar')) {
        var bar = document.getElementById('wkWbSelbar');
        if (bar) bar.hidden = true;
      }
      if (wb.activeRevKey && !e.target.closest('.wk-wb-mcard, mark.wk-wb-hl, .wk-wb-hl-idx, .wk-wb-pin, .wk-wb-rect, .wk-wb-sec-badge, #wkWbSticky')) {
        focusAnnotation(null);
      }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        if (!document.getElementById('wkWbSticky').hidden) closeFeedbackModal();
        else if (wb.drawerOpen) closeDrawer();
        else if (wb.activeRevKey) focusAnnotation(null);
        else if (wb.annotating) setAnnotationMode(false);
      }
    });

    window.addEventListener('resize', function () { scheduleLayout(); });

    window.addEventListener('storage', function (e) {
      if (e.key && e.key.indexOf(storagePrefix()) === 0) {
        loadStorage();
        refreshAll();
      }
    });
  }

  function mount() {
    if (wb.mounted) return;
    wb.mounted = true;
    loadStorage();
    document.body.classList.toggle('wk-wb-notes-hidden', wb.notesHidden);
    buildDom();
    refreshAll();

    if (wb.newlyConsumedCount > 0) {
      setTimeout(function () {
        showToast('已按 ' + bookMeta().version + ' 回执自动归档 ' + wb.newlyConsumedCount + ' 条已解决批注。');
      }, 400);
    }

    // Observe dynamic page rendering & page-active class switches
    if (window.MutationObserver) {
      wb.observer = new MutationObserver(function (records) {
        var relevant = records.some(function (m) {
          if (m.type === 'attributes') {
            return m.target && m.target.classList && m.target.classList.contains('wk-page');
          }
          var t = m.target && m.target.nodeType === 1 ? m.target : (m.target && m.target.parentElement);
          return !t || !t.closest || !t.closest('.wk-wb-fig-overlay, .wk-wb-fig-bar, .wk-wb-fig-quick, .wk-wb-sec-btn, .wk-wb-sec-badge, .wk-wb-inline-tray');
        });
        if (relevant) enhanceFiguresAndSections();
      });

      // Reposition margin rail smoothly when sidebar collapses/expands
      wb.bodyObserver = new MutationObserver(function (records) {
        var classChanged = records.some(function (m) { return m.attributeName === 'class'; });
        if (classChanged) {
          scheduleLayout();
          scheduleLayout(280);
        }
      });

      observeHost();
    }

    if (window.ResizeObserver) {
      var rEl = readerEl();
      if (rEl) {
        wb.resizeObserver = new ResizeObserver(function () { scheduleLayout(); });
        wb.resizeObserver.observe(rEl);
      }
    }

    // Hook WK.navigate non-invasively so TOC badges & in-page margin cards sync right after every page transition
    if (window.WK && typeof window.WK.navigate === 'function' && !window.WK.navigate._wkWbHooked) {
      var origNav = window.WK.navigate;
      var wrappedNav = function (target) {
        var res = origNav.apply(this, arguments);
        if (res && typeof res.then === 'function') {
          return res.then(function (val) {
            setTimeout(function () {
              enhanceFiguresAndSections();
              if (wb.drawerOpen) renderDrawer();
            }, 0);
            return val;
          });
        }
        setTimeout(enhanceFiguresAndSections, 0);
        return res;
      };
      wrappedNav._wkWbHooked = true;
      window.WK.navigate = wrappedNav;
    }
  }

  window.WK_WORKBENCH = {
    version: '0.4.0',
    mount: mount,
    setAnnotationMode: setAnnotationMode,
    setNotesVisible: setNotesVisible,
    openDrawer: openDrawer,
    closeDrawer: closeDrawer,
    openStudio: openDrawer,
    closeStudio: closeDrawer,
    openFeedbackModal: openFeedbackModal,
    restoreAnnotation: restoreAnnotation,
    buildFeedbackPackage: buildFeedbackPackage,
    computeAnnotationHash: computeAnnotationHash,
    sha256: sha256Hex,
    refreshInPageAnnotations: refreshAll
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { setTimeout(mount, 0); });
  } else {
    setTimeout(mount, 0);
  }
})();
