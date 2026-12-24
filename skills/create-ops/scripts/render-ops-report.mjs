/**
 * Render a self-contained offline HTML Live Report & Direction Calibrator for any OPS Skill.
 * Zero external dependencies, zero CDN requests, works directly over file://.
 * Visual style: Figma / Linear minimal frosted-glass UI (Light & Dark themes),
 * zero yellow sticky-note aesthetics, zero backdrop dimming overlay on the floating calibrator.
 */

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeJsonForScript(data) {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

const CSS = `
:root {
  --bg: #f6f7f9;
  --bg-subtle: #eff1f5;
  --surface: #ffffff;
  --surface-hover: #fafbfc;
  --surface-glass: rgba(255, 255, 255, 0.86);
  --surface-glass-strong: rgba(255, 255, 255, 0.95);
  --border: rgba(15, 23, 42, 0.08);
  --border-strong: rgba(15, 23, 42, 0.14);
  --border-focus: rgba(79, 70, 229, 0.45);
  --text-1: #0f172a;
  --text-2: #475569;
  --text-3: #64748b;
  --text-4: #94a3b8;
  --accent: #4f46e5;
  --accent-hover: #4338ca;
  --accent-soft: rgba(79, 70, 229, 0.09);
  --accent-border: rgba(79, 70, 229, 0.24);
  --verified: #059669;
  --verified-soft: rgba(5, 150, 105, 0.10);
  --verified-border: rgba(5, 150, 105, 0.24);
  --partial: #d97706;
  --partial-soft: rgba(217, 119, 6, 0.10);
  --partial-border: rgba(217, 119, 6, 0.24);
  --documented: #475569;
  --documented-soft: rgba(71, 85, 105, 0.09);
  --documented-border: rgba(71, 85, 105, 0.20);
  --danger: #dc2626;
  --danger-soft: rgba(220, 38, 38, 0.09);
  --danger-border: rgba(220, 38, 38, 0.22);
  --tag-drift: #e11d48;
  --tag-drift-soft: rgba(225, 29, 72, 0.09);
  --tag-rigid: #c2410c;
  --tag-rigid-soft: rgba(194, 65, 12, 0.09);
  --tag-missing: #2563eb;
  --tag-missing-soft: rgba(37, 99, 235, 0.09);
  --tag-redline: #059669;
  --tag-redline-soft: rgba(5, 150, 105, 0.10);
  --shadow-xs: 0 1px 2px rgba(15, 23, 42, 0.04);
  --shadow-sm: 0 4px 12px rgba(15, 23, 42, 0.05), 0 1px 2px rgba(15, 23, 42, 0.03);
  --shadow-glass: 0 20px 50px rgba(15, 23, 42, 0.14), 0 4px 14px rgba(15, 23, 42, 0.06), inset 0 1px 0 rgba(255, 255, 255, 0.72);
  --radius-sm: 8px;
  --radius-md: 12px;
  --radius-lg: 16px;
  --ease: cubic-bezier(0.16, 1, 0.3, 1);
  --font-sans: -apple-system, BlinkMacSystemFont, "Inter", "SF Pro Text", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
  --font-mono: ui-monospace, "SF Mono", SFMono-Regular, Menlo, Monaco, Consolas, monospace;
}

[data-theme="dark"] {
  --bg: #0b0d12;
  --bg-subtle: #11141c;
  --surface: #141821;
  --surface-hover: #191e2a;
  --surface-glass: rgba(20, 24, 33, 0.86);
  --surface-glass-strong: rgba(20, 24, 33, 0.95);
  --border: rgba(255, 255, 255, 0.08);
  --border-strong: rgba(255, 255, 255, 0.15);
  --border-focus: rgba(129, 140, 248, 0.55);
  --text-1: #f1f5f9;
  --text-2: #cbd5e1;
  --text-3: #94a3b8;
  --text-4: #64748b;
  --accent: #818cf8;
  --accent-hover: #6366f1;
  --accent-soft: rgba(129, 140, 248, 0.14);
  --accent-border: rgba(129, 140, 248, 0.32);
  --verified: #34d399;
  --verified-soft: rgba(52, 211, 153, 0.14);
  --verified-border: rgba(52, 211, 153, 0.28);
  --partial: #fbbf24;
  --partial-soft: rgba(251, 191, 36, 0.13);
  --partial-border: rgba(251, 191, 36, 0.28);
  --documented: #94a3b8;
  --documented-soft: rgba(148, 163, 184, 0.12);
  --documented-border: rgba(148, 163, 184, 0.24);
  --danger: #f87171;
  --danger-soft: rgba(248, 113, 113, 0.14);
  --danger-border: rgba(248, 113, 113, 0.28);
  --tag-drift: #fb7185;
  --tag-drift-soft: rgba(251, 113, 133, 0.14);
  --tag-rigid: #fb923c;
  --tag-rigid-soft: rgba(251, 146, 60, 0.14);
  --tag-missing: #60a5fa;
  --tag-missing-soft: rgba(96, 165, 250, 0.14);
  --tag-redline: #34d399;
  --tag-redline-soft: rgba(52, 211, 153, 0.14);
  --shadow-xs: 0 1px 2px rgba(0, 0, 0, 0.28);
  --shadow-sm: 0 6px 18px rgba(0, 0, 0, 0.32);
  --shadow-glass: 0 24px 64px rgba(0, 0, 0, 0.62), 0 4px 16px rgba(0, 0, 0, 0.36), inset 0 1px 0 rgba(255, 255, 255, 0.08);
}

*, *::before, *::after {
  box-sizing: border-box;
}

html, body {
  margin: 0;
  padding: 0;
  background: var(--bg);
  color: var(--text-1);
  font-family: var(--font-sans);
  font-size: 14px;
  line-height: 1.55;
  -webkit-font-smoothing: antialiased;
  text-rendering: optimizeLegibility;
}

body {
  min-height: 100vh;
  background-image:
    radial-gradient(900px 420px at 12% -10%, var(--accent-soft), transparent 65%),
    radial-gradient(700px 360px at 88% -8%, var(--verified-soft), transparent 60%);
  background-attachment: fixed;
}

[hidden] {
  display: none !important;
}

button, input, textarea {
  font-family: inherit;
}

/* Sticky Frosted Top Bar */
.topbar {
  position: sticky;
  top: 0;
  z-index: 60;
  backdrop-filter: blur(18px) saturate(160%);
  -webkit-backdrop-filter: blur(18px) saturate(160%);
  background: var(--surface-glass);
  border-bottom: 1px solid var(--border);
}

.topbar-inner {
  max-width: 1380px;
  margin: 0 auto;
  padding: 11px 24px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.brand {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}

.brand-mark {
  width: 30px;
  height: 30px;
  border-radius: 9px;
  background: linear-gradient(135deg, var(--accent) 0%, #6366f1 100%);
  color: #ffffff;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 13px;
  font-weight: 700;
  letter-spacing: -0.02em;
  flex-shrink: 0;
  box-shadow: 0 4px 12px rgba(79, 70, 229, 0.28);
}

.brand-meta {
  min-width: 0;
}

.brand-title-row {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.brand-title {
  margin: 0;
  font-size: 15px;
  font-weight: 700;
  letter-spacing: -0.02em;
  color: var(--text-1);
}

.eyebrow-pill {
  display: inline-flex;
  align-items: center;
  height: 20px;
  padding: 0 7px;
  border-radius: 999px;
  font-size: 10.5px;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  background: var(--accent-soft);
  color: var(--accent);
  border: 1px solid var(--accent-border);
}

.brand-sub {
  font-size: 12px;
  color: var(--text-3);
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  margin-top: 1px;
}

.mono-code {
  font-family: var(--font-mono);
  font-size: 11.5px;
}

.topbar-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  height: 32px;
  padding: 0 12px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-strong);
  background: var(--surface);
  color: var(--text-1);
  font-size: 12.5px;
  font-weight: 500;
  cursor: pointer;
  white-space: nowrap;
  box-shadow: var(--shadow-xs);
  transition: background 140ms var(--ease), border-color 140ms var(--ease), transform 140ms var(--ease), color 140ms var(--ease);
}

.btn:hover {
  background: var(--surface-hover);
  border-color: var(--border-focus);
}

.btn:active {
  transform: translateY(0.5px);
}

.btn-primary {
  background: var(--accent);
  border-color: var(--accent);
  color: #ffffff;
  font-weight: 600;
}

.btn-primary:hover {
  background: var(--accent-hover);
  border-color: var(--accent-hover);
  color: #ffffff;
}

.btn-ghost {
  background: transparent;
  border-color: transparent;
  box-shadow: none;
  color: var(--text-2);
}

.btn-ghost:hover {
  background: var(--bg-subtle);
  border-color: var(--border);
  color: var(--text-1);
}

.btn-icon {
  width: 32px;
  padding: 0;
}

.btn-xs {
  height: 26px;
  padding: 0 9px;
  font-size: 11.5px;
  border-radius: 7px;
}

.count-pill {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 18px;
  height: 18px;
  padding: 0 5px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  background: var(--bg-subtle);
  color: var(--text-2);
}

.count-pill.active {
  background: var(--accent);
  color: #ffffff;
}

/* Main Workspace Container */
.container {
  max-width: 1380px;
  margin: 0 auto;
  padding: 20px 24px 64px;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

/* KPI Grid */
.kpi-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14px;
}

.kpi-card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  padding: 16px 18px;
  box-shadow: var(--shadow-xs);
  display: flex;
  flex-direction: column;
  gap: 10px;
  transition: border-color 160ms var(--ease), box-shadow 160ms var(--ease);
}

.kpi-card:hover {
  border-color: var(--border-strong);
  box-shadow: var(--shadow-sm);
}

.kpi-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.kpi-label {
  font-size: 12px;
  font-weight: 600;
  color: var(--text-3);
  letter-spacing: 0.01em;
}

.kpi-value-row {
  display: flex;
  align-items: baseline;
  gap: 8px;
  flex-wrap: wrap;
}

.kpi-value {
  font-size: 28px;
  font-weight: 700;
  letter-spacing: -0.03em;
  line-height: 1.1;
  font-variant-numeric: tabular-nums;
  color: var(--text-1);
}

.kpi-unit {
  font-size: 12.5px;
  color: var(--text-3);
}

.kpi-sub {
  font-size: 12px;
  color: var(--text-3);
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

/* Segmented Bar */
.seg-bar {
  display: flex;
  height: 7px;
  border-radius: 999px;
  overflow: hidden;
  background: var(--bg-subtle);
  gap: 2px;
}

.seg-verified { background: var(--verified); }
.seg-partial { background: var(--partial); }
.seg-documented { background: var(--documented); opacity: 0.65; }
.seg-deprecated { background: var(--danger); opacity: 0.65; }

.legend-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
  font-size: 11.5px;
  color: var(--text-2);
  font-variant-numeric: tabular-nums;
}

.legend-item {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  flex-shrink: 0;
}

/* Recency Spark Bars */
.recency-bars {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 6px;
  align-items: end;
  height: 46px;
  padding-top: 6px;
}

.recency-col {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  height: 100%;
  justify-content: flex-end;
}

.recency-bar-track {
  width: 100%;
  height: 26px;
  display: flex;
  align-items: flex-end;
  justify-content: center;
}

.recency-bar-fill {
  width: 78%;
  min-height: 3px;
  border-radius: 4px 4px 2px 2px;
  background: var(--accent);
  opacity: 0.85;
  transition: height 240ms var(--ease);
}

.recency-col[data-bucket="unverified"] .recency-bar-fill {
  background: var(--documented);
  opacity: 0.48;
}

.recency-col[data-bucket="d90plus"] .recency-bar-fill {
  background: var(--partial);
}

.recency-col-label {
  font-size: 10px;
  color: var(--text-3);
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}

/* Alerts Row inside KPI */
.alert-chip-row {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.alert-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 8px;
  border-radius: 6px;
  font-size: 11.5px;
  font-weight: 500;
  cursor: pointer;
  border: 1px solid transparent;
  background: var(--bg-subtle);
  color: var(--text-2);
  transition: border-color 140ms var(--ease), background 140ms var(--ease);
}

.alert-chip.warn {
  background: var(--partial-soft);
  color: var(--partial);
  border-color: var(--partial-border);
}

.alert-chip.danger {
  background: var(--danger-soft);
  color: var(--danger);
  border-color: var(--danger-border);
}

.alert-chip.ok {
  background: var(--verified-soft);
  color: var(--verified);
  border-color: var(--verified-border);
}

/* Split Bento Panel: Direction & Density */
.bento-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.08fr) minmax(0, 1fr);
  gap: 16px;
  align-items: stretch;
}

.panel {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  padding: 18px 20px;
  box-shadow: var(--shadow-xs);
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.panel-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.panel-title {
  margin: 0;
  font-size: 14.5px;
  font-weight: 700;
  letter-spacing: -0.015em;
  color: var(--text-1);
  display: flex;
  align-items: center;
  gap: 8px;
}

.panel-desc {
  margin: 3px 0 0;
  font-size: 12.5px;
  color: var(--text-3);
}

.model-meta-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.meta-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 9px;
  border-radius: 7px;
  font-size: 11.5px;
  background: var(--bg-subtle);
  color: var(--text-2);
  border: 1px solid var(--border);
}

.meta-pill strong {
  color: var(--text-1);
  font-weight: 600;
}

.model-bullets {
  margin: 0;
  padding-left: 18px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 13px;
  color: var(--text-2);
}

.model-bullets li::marker {
  color: var(--text-4);
}

.model-excerpt {
  background: var(--bg-subtle);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  padding: 12px 14px;
  font-size: 12.5px;
  color: var(--text-2);
  white-space: pre-wrap;
  max-height: 220px;
  overflow-y: auto;
  line-height: 1.6;
}

/* Density Distribution List */
.density-list {
  display: flex;
  flex-direction: column;
  gap: 5px;
  max-height: 390px;
  overflow-y: auto;
  padding-right: 4px;
}

.density-row {
  display: grid;
  grid-template-columns: minmax(120px, 175px) minmax(0, 1fr) auto;
  align-items: center;
  gap: 10px;
  padding: 5px 8px;
  border-radius: var(--radius-sm);
  cursor: pointer;
  border: 1px solid transparent;
  transition: background 140ms var(--ease), border-color 140ms var(--ease);
}

.density-row:hover {
  background: var(--bg-subtle);
}

.density-row.active {
  background: var(--accent-soft);
  border-color: var(--accent-border);
}

.density-key {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.density-key-name {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--text-1);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.density-key-col {
  font-size: 11px;
  color: var(--text-3);
  font-family: var(--font-mono);
}

.density-track {
  height: 10px;
  background: var(--bg-subtle);
  border-radius: 999px;
  overflow: hidden;
  display: flex;
  gap: 1px;
}

.density-seg {
  height: 100%;
  transition: width 220ms var(--ease);
}

.density-right {
  display: flex;
  align-items: center;
  gap: 7px;
  font-variant-numeric: tabular-nums;
}

.density-count {
  font-size: 12px;
  font-weight: 600;
  color: var(--text-1);
  min-width: 24px;
  text-align: right;
}

.density-tag {
  font-size: 10.5px;
  font-weight: 600;
  padding: 2px 7px;
  border-radius: 999px;
  border: 1px solid transparent;
  white-space: nowrap;
}

.density-tag.bloated {
  background: var(--partial-soft);
  color: var(--partial);
  border-color: var(--partial-border);
}

.density-tag.balanced {
  background: var(--verified-soft);
  color: var(--verified);
  border-color: var(--verified-border);
}

.density-tag.sparse {
  background: var(--documented-soft);
  color: var(--text-2);
  border-color: var(--border);
}

.density-tag.empty {
  background: var(--danger-soft);
  color: var(--danger);
  border-color: var(--danger-border);
}

/* Filter Toolbar */
.toolbar {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  padding: 12px 14px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  box-shadow: var(--shadow-xs);
}

.toolbar-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}

.search-wrap {
  position: relative;
  flex: 1 1 280px;
  max-width: 440px;
}

.search-input {
  width: 100%;
  height: 34px;
  padding: 0 12px 0 34px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-strong);
  background: var(--bg);
  color: var(--text-1);
  font-size: 13px;
  outline: none;
  transition: border-color 140ms var(--ease), background 140ms var(--ease), box-shadow 140ms var(--ease);
}

.search-input:focus {
  border-color: var(--accent);
  background: var(--surface);
  box-shadow: 0 0 0 3px var(--accent-soft);
}

.search-icon {
  position: absolute;
  left: 11px;
  top: 50%;
  transform: translateY(-50%);
  color: var(--text-4);
  font-size: 13px;
  pointer-events: none;
}

.pill-group {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.filter-pill {
  height: 28px;
  padding: 0 10px;
  border-radius: 999px;
  border: 1px solid var(--border);
  background: var(--bg);
  color: var(--text-2);
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  transition: all 130ms var(--ease);
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.filter-pill:hover {
  border-color: var(--border-strong);
  color: var(--text-1);
}

.filter-pill.active {
  background: var(--accent-soft);
  border-color: var(--accent-border);
  color: var(--accent);
  font-weight: 600;
}

.result-count {
  font-size: 12px;
  color: var(--text-3);
  font-variant-numeric: tabular-nums;
}

/* Panorama Cards Grid */
.cards-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(410px, 1fr));
  gap: 14px;
}

.entry-card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  padding: 16px 18px;
  box-shadow: var(--shadow-xs);
  display: flex;
  flex-direction: column;
  gap: 11px;
  transition: border-color 150ms var(--ease), box-shadow 150ms var(--ease);
}

.entry-card:hover {
  border-color: var(--border-strong);
  box-shadow: var(--shadow-sm);
}

.entry-card.has-cal {
  border-color: var(--accent-border);
}

.card-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.card-badges {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
  min-width: 0;
}

.badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 22px;
  padding: 0 8px;
  border-radius: 6px;
  font-size: 11px;
  font-weight: 600;
  border: 1px solid transparent;
  white-space: nowrap;
}

.badge-key {
  background: var(--bg-subtle);
  color: var(--text-2);
  border-color: var(--border);
  font-family: var(--font-mono);
  max-width: 148px;
  overflow: hidden;
  text-overflow: ellipsis;
}

.badge-verified {
  background: var(--verified-soft);
  color: var(--verified);
  border-color: var(--verified-border);
}

.badge-partial {
  background: var(--partial-soft);
  color: var(--partial);
  border-color: var(--partial-border);
}

.badge-documented {
  background: var(--documented-soft);
  color: var(--documented);
  border-color: var(--documented-border);
}

.badge-deprecated {
  background: var(--danger-soft);
  color: var(--danger);
  border-color: var(--danger-border);
}

.badge-stale {
  background: var(--partial-soft);
  color: var(--partial);
  border-color: var(--partial-border);
}

.badge-date {
  font-size: 11px;
  color: var(--text-3);
  font-family: var(--font-mono);
}

.cal-trigger-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 26px;
  padding: 0 9px;
  border-radius: 7px;
  border: 1px solid var(--border-strong);
  background: var(--surface);
  color: var(--text-2);
  font-size: 11.5px;
  font-weight: 600;
  cursor: pointer;
  flex-shrink: 0;
  transition: all 130ms var(--ease);
}

.cal-trigger-btn:hover {
  border-color: var(--accent);
  color: var(--accent);
  background: var(--accent-soft);
}

.card-title {
  margin: 0;
  font-size: 15px;
  font-weight: 700;
  letter-spacing: -0.015em;
  color: var(--text-1);
  line-height: 1.35;
}

.card-path-row {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  font-size: 11.5px;
  color: var(--text-3);
}

.card-path {
  font-family: var(--font-mono);
  color: var(--text-3);
  background: var(--bg-subtle);
  padding: 2px 6px;
  border-radius: 5px;
  word-break: break-all;
}

.card-summary {
  margin: 0;
  font-size: 13px;
  color: var(--text-2);
  line-height: 1.6;
}

.conditions-box {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding-top: 4px;
  border-top: 1px dashed var(--border);
}

.cond-row {
  display: flex;
  align-items: flex-start;
  gap: 7px;
  font-size: 12px;
  color: var(--text-2);
  line-height: 1.5;
}

.cond-label {
  flex-shrink: 0;
  font-size: 10.5px;
  font-weight: 700;
  padding: 1px 6px;
  border-radius: 5px;
  margin-top: 2px;
}

.cond-label.use {
  background: var(--verified-soft);
  color: var(--verified);
}

.cond-label.avoid {
  background: var(--danger-soft);
  color: var(--danger);
}

.card-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

.tag-chip {
  font-size: 11px;
  color: var(--text-3);
  background: var(--bg-subtle);
  padding: 2px 7px;
  border-radius: 999px;
  border: 1px solid var(--border);
}

.card-details {
  border-top: 1px solid var(--border);
  padding-top: 8px;
}

.card-details summary {
  font-size: 12px;
  font-weight: 500;
  color: var(--text-3);
  cursor: pointer;
  user-select: none;
}

.card-details summary:hover {
  color: var(--text-1);
}

.card-excerpt {
  margin-top: 8px;
  padding: 10px 12px;
  border-radius: var(--radius-sm);
  background: var(--bg-subtle);
  font-size: 12.2px;
  color: var(--text-2);
  white-space: pre-wrap;
  line-height: 1.6;
  max-height: 220px;
  overflow-y: auto;
}

/* Inline attached calibration notes inside a card */
.card-cals {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding-top: 8px;
  border-top: 1px solid var(--border);
}

.card-cal-item {
  padding: 8px 10px;
  border-radius: var(--radius-sm);
  background: var(--bg-subtle);
  border: 1px solid var(--border);
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 12px;
}

.card-cal-item.resolved {
  opacity: 0.68;
}

.card-cal-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.cal-tag-pill {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  font-weight: 600;
  padding: 1px 7px;
  border-radius: 999px;
}

.cal-tag-pill[data-tag="direction_drift"] { background: var(--tag-drift-soft); color: var(--tag-drift); }
.cal-tag-pill[data-tag="too_rigid"] { background: var(--tag-rigid-soft); color: var(--tag-rigid); }
.cal-tag-pill[data-tag="missing_scenario"] { background: var(--tag-missing-soft); color: var(--tag-missing); }
.cal-tag-pill[data-tag="promote_redline"] { background: var(--tag-redline-soft); color: var(--tag-redline); }

.cal-quote-inline {
  font-size: 11.5px;
  color: var(--text-3);
  border-left: 2px solid var(--accent-border);
  padding-left: 8px;
  margin: 2px 0;
  overflow: hidden;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}

.cal-comment-text {
  color: var(--text-1);
  line-height: 1.5;
  white-space: pre-wrap;
}

.cal-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 11px;
  color: var(--text-3);
}

/* Text Selection Mini Frosted Trigger */
.sel-trigger {
  position: fixed;
  z-index: 120;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 30px;
  padding: 0 11px;
  border-radius: 999px;
  backdrop-filter: blur(16px) saturate(160%);
  -webkit-backdrop-filter: blur(16px) saturate(160%);
  background: var(--surface-glass-strong);
  color: var(--text-1);
  border: 1px solid var(--border-strong);
  box-shadow: var(--shadow-glass);
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: transform 120ms var(--ease), border-color 120ms var(--ease);
}

.sel-trigger:hover {
  border-color: var(--accent);
  color: var(--accent);
  transform: translateY(-1px);
}

/* ============================================================================
 * FIGMA / LINEAR MINIMAL FROSTED-GLASS FLOATING CALIBRATOR CARD
 * Strict rules:
 * - NO backdrop dimming overlay
 * - NO yellow sticky-note aesthetics
 * - Draggable header handle
 * - Top-positioned textarea
 * - Bottom single-row compact tag micro-bar
 * ============================================================================ */
.glass-calibrator {
  position: fixed;
  z-index: 160;
  width: min(500px, calc(100vw - 24px));
  display: flex;
  flex-direction: column;
  border-radius: 14px;
  backdrop-filter: blur(24px) saturate(180%);
  -webkit-backdrop-filter: blur(24px) saturate(180%);
  background: var(--surface-glass-strong);
  border: 1px solid var(--border-strong);
  box-shadow: var(--shadow-glass);
  color: var(--text-1);
  overflow: hidden;
  animation: glassPop 150ms var(--ease);
}

@keyframes glassPop {
  from { opacity: 0; transform: translateY(6px) scale(0.985); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}

.glass-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 10px 8px 12px;
  border-bottom: 1px solid var(--border);
  cursor: grab;
  user-select: none;
  background: transparent;
}

.glass-head:active {
  cursor: grabbing;
}

.glass-head-left {
  display: flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
}

.glass-grip {
  color: var(--text-4);
  font-size: 12px;
  letter-spacing: -1px;
  line-height: 1;
  flex-shrink: 0;
}

.glass-target-pill {
  font-family: var(--font-mono);
  font-size: 11px;
  color: var(--text-2);
  background: var(--bg-subtle);
  border: 1px solid var(--border);
  border-radius: 6px;
  padding: 2px 7px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 340px;
}

.glass-close {
  width: 24px;
  height: 24px;
  border-radius: 6px;
  border: none;
  background: transparent;
  color: var(--text-3);
  font-size: 15px;
  line-height: 1;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  transition: background 120ms ease, color 120ms ease;
}

.glass-close:hover {
  background: var(--bg-subtle);
  color: var(--text-1);
}

.glass-quote {
  margin: 8px 12px 0;
  padding: 6px 9px;
  border-radius: 7px;
  background: var(--bg-subtle);
  border-left: 2.5px solid var(--accent);
  font-size: 11.5px;
  color: var(--text-2);
  line-height: 1.45;
  max-height: 54px;
  overflow: hidden;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}

.glass-input-wrap {
  padding: 10px 12px 8px;
}

.glass-textarea {
  width: 100%;
  min-height: 78px;
  max-height: 200px;
  resize: vertical;
  border: none;
  outline: none;
  background: transparent;
  color: var(--text-1);
  font-size: 13.5px;
  line-height: 1.55;
  padding: 0;
}

.glass-textarea::placeholder {
  color: var(--text-4);
}

.glass-microbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 10px;
  border-top: 1px solid var(--border);
  background: color-mix(in srgb, var(--bg-subtle) 52%, transparent);
}

.glass-tag-row {
  display: flex;
  align-items: center;
  gap: 4px;
  flex-wrap: nowrap;
  overflow-x: auto;
  scrollbar-width: none;
  min-width: 0;
}

.glass-tag-row::-webkit-scrollbar {
  display: none;
}

.glass-tag-btn {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  height: 26px;
  padding: 0 8px;
  border-radius: 7px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--text-2);
  font-size: 11.5px;
  font-weight: 500;
  cursor: pointer;
  white-space: nowrap;
  flex-shrink: 0;
  transition: background 120ms ease, border-color 120ms ease, color 120ms ease;
}

.glass-tag-btn:hover {
  background: var(--surface);
  border-color: var(--border);
  color: var(--text-1);
}

.glass-tag-btn.active[data-tag="direction_drift"] {
  background: var(--tag-drift-soft);
  border-color: color-mix(in srgb, var(--tag-drift) 35%, transparent);
  color: var(--tag-drift);
  font-weight: 600;
}

.glass-tag-btn.active[data-tag="too_rigid"] {
  background: var(--tag-rigid-soft);
  border-color: color-mix(in srgb, var(--tag-rigid) 35%, transparent);
  color: var(--tag-rigid);
  font-weight: 600;
}

.glass-tag-btn.active[data-tag="missing_scenario"] {
  background: var(--tag-missing-soft);
  border-color: color-mix(in srgb, var(--tag-missing) 35%, transparent);
  color: var(--tag-missing);
  font-weight: 600;
}

.glass-tag-btn.active[data-tag="promote_redline"] {
  background: var(--tag-redline-soft);
  border-color: color-mix(in srgb, var(--tag-redline) 35%, transparent);
  color: var(--tag-redline);
  font-weight: 600;
}

.glass-save-btn {
  height: 26px;
  padding: 0 11px;
  border-radius: 7px;
  border: 1px solid var(--accent);
  background: var(--accent);
  color: #ffffff;
  font-size: 11.5px;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
  flex-shrink: 0;
  transition: background 120ms ease, opacity 120ms ease;
}

.glass-save-btn:hover {
  background: var(--accent-hover);
}

.glass-save-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

/* Slide-over Frosted Calibration Queue Drawer (no heavy backdrop) */
.queue-drawer {
  position: fixed;
  top: 62px;
  right: 16px;
  bottom: 16px;
  width: min(440px, calc(100vw - 32px));
  z-index: 140;
  border-radius: 16px;
  backdrop-filter: blur(24px) saturate(180%);
  -webkit-backdrop-filter: blur(24px) saturate(180%);
  background: var(--surface-glass-strong);
  border: 1px solid var(--border-strong);
  box-shadow: var(--shadow-glass);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  animation: glassPop 160ms var(--ease);
}

.drawer-head {
  padding: 14px 16px 12px;
  border-bottom: 1px solid var(--border);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.drawer-title {
  margin: 0;
  font-size: 14px;
  font-weight: 700;
}

.drawer-tabs {
  display: flex;
  gap: 4px;
  padding: 8px 12px;
  border-bottom: 1px solid var(--border);
}

.drawer-tab {
  flex: 1;
  height: 28px;
  border-radius: 7px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--text-3);
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}

.drawer-tab.active {
  background: var(--surface);
  border-color: var(--border-strong);
  color: var(--text-1);
  box-shadow: var(--shadow-xs);
}

.drawer-body {
  flex: 1;
  overflow-y: auto;
  padding: 12px 14px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.drawer-foot {
  padding: 12px 14px;
  border-top: 1px solid var(--border);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.empty-state {
  padding: 28px 16px;
  text-align: center;
  color: var(--text-3);
  font-size: 12.5px;
  border: 1px dashed var(--border-strong);
  border-radius: var(--radius-md);
}

.io-textarea {
  width: 100%;
  min-height: 150px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-strong);
  background: var(--bg);
  color: var(--text-1);
  font-family: var(--font-mono);
  font-size: 11.5px;
  padding: 10px;
  resize: vertical;
}

/* Subtle Toast */
.toast {
  position: fixed;
  left: 50%;
  bottom: 22px;
  transform: translateX(-50%);
  z-index: 200;
  backdrop-filter: blur(18px) saturate(160%);
  -webkit-backdrop-filter: blur(18px) saturate(160%);
  background: var(--surface-glass-strong);
  color: var(--text-1);
  border: 1px solid var(--border-strong);
  box-shadow: var(--shadow-glass);
  padding: 8px 14px;
  border-radius: 999px;
  font-size: 12.5px;
  font-weight: 600;
}

@media (max-width: 1040px) {
  .kpi-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .bento-grid { grid-template-columns: 1fr; }
}

@media (max-width: 640px) {
  .topbar-inner { padding: 10px 14px; }
  .container { padding: 14px 14px 56px; }
  .kpi-grid { grid-template-columns: 1fr; }
  .cards-grid { grid-template-columns: 1fr; }
}
`;

const CLIENT_JS = `
(function () {
  'use strict';

  var REPORT = JSON.parse(document.getElementById('ops-report-data').textContent);

  var TAGS = [
    { id: 'direction_drift', short: '🧭 方向偏了', full: '🧭 方向偏了 / 别往这沉淀' },
    { id: 'too_rigid', short: '✂️ 太死板', full: '✂️ 太死板 / 降级或删掉' },
    { id: 'missing_scenario', short: '🧩 缺关键场景', full: '🧩 缺关键场景 / 补 operation' },
    { id: 'promote_redline', short: '📌 很准', full: '📌 很准 / 升为长期红线' }
  ];

  var TAG_MAP = {};
  TAGS.forEach(function (t) { TAG_MAP[t.id] = t; });

  // Pure-JS synchronous SHA-256 (works offline on file:// without WebCrypto HTTPS requirement)
  function sha256Hex(ascii) {
    var utf8 = unescape(encodeURIComponent(String(ascii)));
    var rightRotate = function (value, amount) {
      return (value >>> amount) | (value << (32 - amount));
    };
    var maxWord = Math.pow(2, 32);
    var i, j;
    var result = '';
    var words = [];
    var asciiBitLength = utf8.length * 8;
    var hash = sha256Hex.h || [];
    var k = sha256Hex.k || [];
    var primeCounter = k.length;
    var isComposite = {};
    for (var candidate = 2; primeCounter < 64; candidate++) {
      if (!isComposite[candidate]) {
        for (i = 0; i < 313; i += candidate) isComposite[i] = candidate;
        hash[primeCounter] = (Math.pow(candidate, 0.5) * maxWord) | 0;
        k[primeCounter++] = (Math.pow(candidate, 1 / 3) * maxWord) | 0;
      }
    }
    sha256Hex.h = hash.slice(0, 8);
    sha256Hex.k = k;
    hash = sha256Hex.h.slice(0);
    utf8 += '\\x80';
    while (utf8.length % 64 - 56) utf8 += '\\x00';
    for (i = 0; i < utf8.length; i++) {
      j = utf8.charCodeAt(i);
      words[i >> 2] |= j << ((3 - i) % 4) * 8;
    }
    words[words.length] = (asciiBitLength / maxWord) | 0;
    words[words.length] = asciiBitLength;
    for (j = 0; j < words.length;) {
      var w = words.slice(j, j += 16);
      var oldHash = hash.slice(0);
      for (i = 0; i < 64; i++) {
        var w15 = w[i - 15], w2 = w[i - 2];
        var a = hash[0], e = hash[4];
        var temp1 = hash[7]
          + (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25))
          + ((e & hash[5]) ^ ((~e) & hash[6]))
          + k[i]
          + (w[i] = (i < 16) ? w[i] : (
            w[i - 16]
            + (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3))
            + w[i - 7]
            + (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))
          ) | 0);
        var temp2 = (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22))
          + ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));
        hash = [(temp1 + temp2) | 0].concat(hash);
        hash[4] = (hash[4] + temp1) | 0;
      }
      for (i = 0; i < 8; i++) hash[i] = (hash[i] + oldHash[i]) | 0;
    }
    for (i = 0; i < 8; i++) {
      for (j = 3; j + 1; j--) {
        var b = (hash[i] >> (j * 8)) & 255;
        result += ((b < 16) ? '0' : '') + b.toString(16);
      }
    }
    return result;
  }

  function canonicalJson(val) {
    if (val === null || typeof val !== 'object') return JSON.stringify(val);
    if (Array.isArray(val)) return '[' + val.map(canonicalJson).join(',') + ']';
    var keys = Object.keys(val).sort();
    return '{' + keys.map(function (k) {
      return JSON.stringify(k) + ':' + canonicalJson(val[k]);
    }).join(',') + '}';
  }

  function computeContentHash(rec) {
    return sha256Hex(canonicalJson({
      opsId: rec.opsId,
      calibrationId: rec.calibrationId,
      revision: rec.revision,
      tag: rec.tag,
      target: rec.target,
      comment: rec.comment
    }));
  }

  function revTupleKey(r) {
    return r.opsId + '|' + r.calibrationId + '|' + r.revision + '|' + r.contentHash;
  }

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // Per-OPS isolated localStorage namespace
  var STORAGE_PREFIX = 'ops-calibrator::v1::' + REPORT.ops.opsKey + '::';
  var THEME_KEY = 'ops-calibrator::theme';

  var state = {
    revisions: [],
    receipts: {},
    filters: {
      search: '',
      key: 'all',
      status: 'all',
      kind: 'all'
    },
    drawerOpen: false,
    drawerTab: 'pending',
    composer: {
      open: false,
      target: null,
      tag: 'direction_drift',
      editingCalId: null
    },
    selectionDraft: null
  };

  function safeStorageGet(k, fallback) {
    try {
      var raw = localStorage.getItem(k);
      return raw ? JSON.parse(raw) : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function safeStorageSet(k, v) {
    try {
      localStorage.setItem(k, JSON.stringify(v));
      return true;
    } catch (_) {
      return false;
    }
  }

  function loadStorage() {
    var revMap = {};
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (k && k.indexOf(STORAGE_PREFIX + 'rev::') === 0) {
          var item = safeStorageGet(k, null);
          if (item && item.calibrationId && item.contentHash) {
            revMap[revTupleKey(item)] = item;
          }
        }
      }
    } catch (_) {}

    var list = safeStorageGet(STORAGE_PREFIX + 'revisions', []);
    if (Array.isArray(list)) {
      list.forEach(function (item) {
        if (item && item.calibrationId && item.contentHash) {
          revMap[revTupleKey(item)] = item;
        }
      });
    }

    state.revisions = Object.keys(revMap).map(function (k) { return revMap[k]; });
    state.revisions.sort(function (a, b) {
      if (a.createdAt !== b.createdAt) return a.createdAt < b.createdAt ? -1 : 1;
      return a.revision - b.revision;
    });

    // Union embedded receipts (from local/calibration-receipts.json) + local imported receipts
    var receiptMap = {};
    var embedded = Array.isArray(REPORT.receipts) ? REPORT.receipts : [];
    var localReceipts = safeStorageGet(STORAGE_PREFIX + 'receipts', []);
    embedded.concat(Array.isArray(localReceipts) ? localReceipts : []).forEach(function (r) {
      if (r && r.opsId && r.calibrationId && r.revision != null && r.contentHash) {
        receiptMap[revTupleKey(r)] = r;
      }
    });
    state.receipts = receiptMap;
  }

  function persistRevision(rec) {
    safeStorageSet(STORAGE_PREFIX + 'rev::' + rec.calibrationId + '::r' + rec.revision, rec);
    safeStorageSet(STORAGE_PREFIX + 'revisions', state.revisions);
  }

  function persistAll() {
    safeStorageSet(STORAGE_PREFIX + 'revisions', state.revisions);
    safeStorageSet(STORAGE_PREFIX + 'receipts', Object.keys(state.receipts).map(function (k) { return state.receipts[k]; }));
  }

  function getLatestRevisions() {
    var byId = {};
    state.revisions.forEach(function (r) {
      if (!byId[r.calibrationId] || r.revision > byId[r.calibrationId].revision) {
        byId[r.calibrationId] = r;
      }
    });
    return Object.keys(byId)
      .map(function (id) { return byId[id]; })
      .filter(function (r) { return !r.deleted; })
      .sort(function (a, b) { return a.createdAt < b.createdAt ? 1 : -1; });
  }

  function isConsumed(rec) {
    return !!state.receipts[revTupleKey(rec)];
  }

  function getPendingCalibrations() {
    return getLatestRevisions().filter(function (r) { return !isConsumed(r); });
  }

  function getResolvedCalibrations() {
    return getLatestRevisions().filter(function (r) { return isConsumed(r); });
  }

  function getCalibrationsForEntry(entryId, filePath) {
    return getLatestRevisions().filter(function (r) {
      return (entryId && r.target.entryId === entryId) || (filePath && r.target.filePath === filePath);
    });
  }

  // Toast helper
  var toastTimer = null;
  function showToast(msg) {
    var el = document.getElementById('ops-toast');
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.hidden = true; }, 2400);
  }

  // Theme management
  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    var btn = document.getElementById('theme-toggle');
    if (btn) btn.textContent = theme === 'dark' ? '☀️' : '🌙';
    try { localStorage.setItem(THEME_KEY, theme); } catch (_) {}
  }

  function initTheme() {
    var saved = null;
    try { saved = localStorage.getItem(THEME_KEY); } catch (_) {}
    if (saved === 'dark' || saved === 'light') {
      applyTheme(saved);
    } else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      applyTheme('dark');
    } else {
      applyTheme('light');
    }
  }

  // Build structured Markdown OPS Calibration Package
  function buildCalibrationPackage() {
    var pending = getPendingCalibrations();
    var ops = REPORT.ops;
    var lines = [];
    lines.push('# OPS 方向校准包 · ' + ops.name);
    lines.push('');
    lines.push('- 目标 OPS 目录：\`' + ops.targetDir + '\`');
    lines.push('- OPS 身份：\`' + ops.opsId + '\`');
    lines.push('- 报告扫描基准日：' + REPORT.generatedDate);
    lines.push('- 待处理纠偏条数：' + pending.length);
    lines.push('');
    lines.push('## 给 AI 的执行与反哺写回指令');
    lines.push('');
    lines.push('请严格按以下纠偏清单逐条修订目标 OPS，不要只口头答复：');
    lines.push('1. **方向/边界类（\`🧭 方向偏了 / 别往这沉淀\`、\`📌 很准 / 升为长期红线\`）**：更新 \`references/ops-model.md\`（若缺失则按 \`create-ops\` 补建）中的边界规则、扩展策略或长期红线，并同步到对应 \`references/\` 条目。');
    lines.push('2. **降级/精简类（\`✂️ 太死板 / 降级或删掉\`）**：直接修改、降级可信度或删除对应 \`references/...\` 文件中的僵化规则，并同步父级 \`index.md\`。');
    lines.push('3. **缺口补齐类（\`🧩 缺关键场景 / 补 operation\`）**：在对应分类下补充或规划新 \`operations/<slug>.md\`（未实证前如实标注 \`documented\`，不得伪造 \`verified\`），并同步父索引。');
    lines.push('4. **写入精确消费回执**：仅对已完整落盘处理的条目，将回执追加写入 \`' + ops.targetDir + '/local/calibration-receipts.json\`（严格匹配四元组 \`opsId + calibrationId + revision + contentHash\`），随后重新运行 \`node scripts/inspect-ops.mjs "' + ops.targetDir + '"\` 刷新活报告。');
    lines.push('');
    if (pending.length === 0) {
      lines.push('> 当前无待处理纠偏条目。你可以先在活报告卡片右上角点「标纠偏」或在正文中划词标出方向意见。');
      return lines.join('\\n');
    }
    lines.push('## 纠偏清单');
    lines.push('');
    pending.forEach(function (r, idx) {
      var tagInfo = TAG_MAP[r.tag] || { full: r.tag };
      lines.push('### ' + (idx + 1) + '. [' + tagInfo.full + '] ' + (r.target.title || r.target.filePath));
      lines.push('- 精确文件路径：\`' + r.target.filePath + '\`');
      lines.push('- 条目 ID：\`' + (r.target.entryId || 'ops-root') + '\`' + (r.target.key ? ' | 分类：\`' + r.target.collection + '/' + r.target.key + '\`' : ''));
      lines.push('- 回执四元组：\`opsId=' + r.opsId + '\` | \`calibrationId=' + r.calibrationId + '\` | \`revision=' + r.revision + '\` | \`contentHash=' + r.contentHash + '\`');
      if (r.target.quote) {
        lines.push('- 划词原句：> ' + r.target.quote.replace(/\\n+/g, ' '));
      }
      lines.push('- 用户原话：' + r.comment);
      lines.push('');
    });
    lines.push('## 回执 JSON 模板（写入 \`local/calibration-receipts.json\`）');
    lines.push('');
    lines.push('\`\`\`json');
    lines.push(JSON.stringify(pending.map(function (r) {
      return {
        opsId: r.opsId,
        calibrationId: r.calibrationId,
        revision: r.revision,
        contentHash: r.contentHash,
        consumedAt: new Date().toISOString(),
        resolution: '描述实际修改的文件与变更摘要'
      };
    }), null, 2));
    lines.push('\`\`\`');
    return lines.join('\\n');
  }

  function copyCalibrationPackage() {
    var md = buildCalibrationPackage();
    var done = function () {
      var pendingCount = getPendingCalibrations().length;
      showToast(pendingCount > 0 ? ('已复制 OPS 校准包（' + pendingCount + ' 条）') : '已复制校准包模板（当前 0 条待处理）');
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(md).then(done).catch(function () {
        fallbackCopy(md, done);
      });
    } else {
      fallbackCopy(md, done);
    }
  }

  function fallbackCopy(text, onOk) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    try {
      document.execCommand('copy');
      onOk();
    } catch (_) {
      state.drawerOpen = true;
      state.drawerTab = 'io';
      renderDrawer();
      var io = document.getElementById('io-box');
      if (io) io.value = text;
      showToast('剪贴板受限，已在右侧抽屉展开校准包内容');
    }
    document.body.removeChild(ta);
  }

  // Render Density Distribution
  function renderDensity() {
    var container = document.getElementById('density-list');
    var items = REPORT.density || [];
    if (!items.length) {
      container.innerHTML = '<div class="empty-state">尚未发现已落地分类目录（可点击左侧标注整体方向纠偏）。</div>';
      return;
    }
    var maxCount = Math.max.apply(null, items.map(function (d) { return Math.max(d.count, 1); }));
    var tagLabels = { bloated: '肥大', balanced: '均衡', sparse: '稀疏', empty: '空白' };

    container.innerHTML = items.map(function (d) {
      var filterVal = d.collection + '/' + d.key;
      var active = state.filters.key === filterVal ? ' active' : '';
      var pctVerified = d.count ? (d.verified / maxCount) * 100 : 0;
      var pctPartial = d.count ? (d.partial / maxCount) * 100 : 0;
      var pctDoc = d.count ? ((d.documented + d.deprecated) / maxCount) * 100 : 0;
      var countLabel = d.count + ' ' + (d.unit || '项');
      return (
        '<div class="density-row' + active + '" data-density-key="' + esc(filterVal) + '" title="点击筛选该分类">' +
          '<div class="density-key">' +
            '<span class="density-key-name">' + esc(d.title || d.key) + '</span>' +
            '<span class="density-key-col">' + esc(d.collection + '/' + d.key) + '</span>' +
          '</div>' +
          '<div class="density-track">' +
            (pctVerified > 0 ? '<div class="density-seg seg-verified" style="width:' + pctVerified.toFixed(1) + '%"></div>' : '') +
            (pctPartial > 0 ? '<div class="density-seg seg-partial" style="width:' + pctPartial.toFixed(1) + '%"></div>' : '') +
            (pctDoc > 0 ? '<div class="density-seg seg-documented" style="width:' + pctDoc.toFixed(1) + '%"></div>' : '') +
          '</div>' +
          '<div class="density-right">' +
            '<span class="density-count">' + esc(countLabel) + '</span>' +
            '<span class="density-tag ' + esc(d.densityLevel) + '">' + esc(tagLabels[d.densityLevel] || d.densityLevel) + '</span>' +
          '</div>' +
        '</div>'
      );
    }).join('');
  }

  // Filter logic
  function getFilteredEntries() {
    var q = state.filters.search.trim().toLowerCase();
    return REPORT.entries.filter(function (e) {
      if (state.filters.kind !== 'all') {
        if (state.filters.kind === 'operation' && e.kind !== 'operation') return false;
        if (state.filters.kind === 'index' && e.kind === 'operation') return false;
      }
      if (state.filters.key !== 'all') {
        var ek = e.collection + '/' + (e.key || '_root');
        if (ek !== state.filters.key) return false;
      }
      if (state.filters.status !== 'all') {
        if (state.filters.status === 'stale') {
          if (!e.isStale) return false;
        } else if (state.filters.status === 'unverified') {
          if (e.status === 'verified' && e.lastVerified) return false;
        } else if (state.filters.status === 'calibrated') {
          if (getCalibrationsForEntry(e.id, e.filePath).length === 0) return false;
        } else if (e.status !== state.filters.status) {
          return false;
        }
      }
      if (q) {
        var hay = [
          e.title, e.id, e.filePath, e.summary, e.collection, e.key,
          (e.useWhen || []).join(' '),
          (e.avoidWhen || []).join(' '),
          (e.tags || []).join(' ')
        ].join(' ').toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });
  }

  function renderFilterPills() {
    var keyBox = document.getElementById('key-filter-pills');
    var keys = (REPORT.density || []).map(function (d) {
      return { value: d.collection + '/' + d.key, label: d.key, count: d.totalEntries };
    });
    var html = '<button type="button" class="filter-pill' + (state.filters.key === 'all' ? ' active' : '') + '" data-filter-key="all">全部分类</button>';
    keys.forEach(function (k) {
      html += '<button type="button" class="filter-pill' + (state.filters.key === k.value ? ' active' : '') + '" data-filter-key="' + esc(k.value) + '">' + esc(k.label) + '</button>';
    });
    keyBox.innerHTML = html;

    document.querySelectorAll('[data-filter-status]').forEach(function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-filter-status') === state.filters.status);
    });
    document.querySelectorAll('[data-filter-kind]').forEach(function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-filter-kind') === state.filters.kind);
    });
  }

  function renderCards() {
    var grid = document.getElementById('cards-grid');
    var list = getFilteredEntries();
    document.getElementById('result-count').textContent = '显示 ' + list.length + ' / ' + REPORT.entries.length + ' 条';

    if (!list.length) {
      grid.innerHTML = '<div class="empty-state" style="grid-column:1/-1">没有匹配当前筛选条件的经验条目。尝试清空搜索词或切换分类筛选。</div>';
      return;
    }

    var statusText = {
      verified: 'verified',
      partial: 'partial',
      documented: 'documented',
      deprecated: 'deprecated'
    };

    grid.innerHTML = list.map(function (e) {
      var cals = getCalibrationsForEntry(e.id, e.filePath);
      var pendingCount = cals.filter(function (c) { return !isConsumed(c); }).length;
      var dateLabel = e.lastVerified
        ? ('✓ ' + e.lastVerified)
        : (e.updated ? ('upd ' + e.updated) : '未验证');

      var useHtml = (e.useWhen && e.useWhen.length)
        ? '<div class="cond-row"><span class="cond-label use">适用</span><span>' + esc(e.useWhen.join(' · ')) + '</span></div>'
        : '';
      var avoidHtml = (e.avoidWhen && e.avoidWhen.length)
        ? '<div class="cond-row"><span class="cond-label avoid">避用/坑</span><span>' + esc(e.avoidWhen.join(' · ')) + '</span></div>'
        : '';

      var tagsHtml = (e.tags && e.tags.length)
        ? '<div class="card-tags">' + e.tags.slice(0, 6).map(function (t) { return '<span class="tag-chip">' + esc(t) + '</span>'; }).join('') + '</div>'
        : '';

      var calsHtml = cals.length
        ? '<div class="card-cals">' + cals.map(function (c) {
            var consumed = isConsumed(c);
            var t = TAG_MAP[c.tag] || { short: c.tag, full: c.tag };
            return (
              '<div class="card-cal-item' + (consumed ? ' resolved' : '') + '">' +
                '<div class="card-cal-head">' +
                  '<span class="cal-tag-pill" data-tag="' + esc(c.tag) + '" title="' + esc(t.full) + '">' + esc(t.full) + '</span>' +
                  '<span class="mono-code" style="color:var(--text-3)">' + (consumed ? '已消费' : '待处理') + ' · r' + c.revision + ' · ' + esc(c.contentHash.slice(0, 7)) + '</span>' +
                '</div>' +
                (c.target.quote ? '<div class="cal-quote-inline">' + esc(c.target.quote) + '</div>' : '') +
                '<div class="cal-comment-text">' + esc(c.comment) + '</div>' +
                '<div class="cal-foot">' +
                  '<span>' + esc(c.createdAt.slice(0, 16).replace('T', ' ')) + '</span>' +
                  '<span>' +
                    '<button type="button" class="btn btn-ghost btn-xs" data-edit-cal="' + esc(c.calibrationId) + '">修订</button>' +
                    '<button type="button" class="btn btn-ghost btn-xs" data-del-cal="' + esc(c.calibrationId) + '">删除</button>' +
                  '</span>' +
                '</div>' +
              '</div>'
            );
          }).join('') + '</div>'
        : '';

      var detailsHtml = e.bodyExcerpt
        ? '<details class="card-details"><summary>展开正文要点（支持划词纠偏 · ' + e.lineCount + ' 行）</summary><div class="card-excerpt" data-selectable-entry="' + esc(e.id) + '">' + esc(e.bodyExcerpt) + '</div></details>'
        : '';

      return (
        '<article class="entry-card' + (cals.length ? ' has-cal' : '') + '" data-entry-id="' + esc(e.id) + '" data-file-path="' + esc(e.filePath) + '" data-entry-title="' + esc(e.title) + '" data-collection="' + esc(e.collection) + '" data-key="' + esc(e.key || '') + '">' +
          '<div class="card-top">' +
            '<div class="card-badges">' +
              '<span class="badge badge-key">' + esc(e.key || e.collection) + '</span>' +
              '<span class="badge badge-' + esc(e.status) + '">' + esc(statusText[e.status] || e.status) + '</span>' +
              (e.isStale ? '<span class="badge badge-stale">陈旧 ' + e.ageDays + 'd</span>' : '') +
              '<span class="badge-date">' + esc(dateLabel) + '</span>' +
            '</div>' +
            '<button type="button" class="cal-trigger-btn" data-open-cal="' + esc(e.id) + '">' +
              '<span>✦ 标纠偏</span>' +
              (pendingCount > 0 ? '<span class="count-pill active">' + pendingCount + '</span>' : '') +
            '</button>' +
          '</div>' +
          '<h3 class="card-title">' + esc(e.title) + '</h3>' +
          '<div class="card-path-row">' +
            '<span class="card-path">' + esc(e.filePath) + '</span>' +
            '<span class="mono-code" style="color:var(--text-4)">#' + esc(e.id) + '</span>' +
          '</div>' +
          (e.summary ? '<p class="card-summary">' + esc(e.summary) + '</p>' : '') +
          ((useHtml || avoidHtml) ? '<div class="conditions-box">' + useHtml + avoidHtml + '</div>' : '') +
          tagsHtml +
          detailsHtml +
          calsHtml +
        '</article>'
      );
    }).join('');
  }

  function updateQueueCounters() {
    var pending = getPendingCalibrations();
    var resolved = getResolvedCalibrations();
    var badge = document.getElementById('queue-count-pill');
    badge.textContent = String(pending.length);
    badge.classList.toggle('active', pending.length > 0);
    var tabPending = document.getElementById('tab-pending-count');
    var tabResolved = document.getElementById('tab-resolved-count');
    if (tabPending) tabPending.textContent = String(pending.length);
    if (tabResolved) tabResolved.textContent = String(resolved.length);
  }

  function renderDrawer() {
    var drawer = document.getElementById('queue-drawer');
    drawer.hidden = !state.drawerOpen;
    updateQueueCounters();
    if (!state.drawerOpen) return;

    document.querySelectorAll('[data-drawer-tab]').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-drawer-tab') === state.drawerTab);
    });

    var body = document.getElementById('drawer-body');
    if (state.drawerTab === 'io') {
      var backupPayload = JSON.stringify({
        schemaVersion: 1,
        opsId: REPORT.ops.opsId,
        exportedAt: new Date().toISOString(),
        revisions: state.revisions,
        receipts: Object.keys(state.receipts).map(function (k) { return state.receipts[k]; })
      }, null, 2);
      body.innerHTML =
        '<div style="font-size:12px;color:var(--text-2)">支持导入/导出本 OPS 的纠偏记录 JSON，或粘贴 AI 产出的 <code class="mono-code">calibration-receipts.json</code> 回执数组以立即核销对应 SHA-256 修订。</div>' +
        '<textarea id="io-box" class="io-textarea">' + esc(backupPayload) + '</textarea>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
          '<button type="button" class="btn btn-primary btn-xs" id="btn-import-json">导入记录 / 核销回执</button>' +
          '<button type="button" class="btn btn-xs" id="btn-copy-json">复制当前 JSON</button>' +
          '<button type="button" class="btn btn-xs" id="btn-preview-md">预览校准包 Markdown</button>' +
        '</div>';
      return;
    }

    var list = state.drawerTab === 'pending' ? getPendingCalibrations() : getResolvedCalibrations();
    if (!list.length) {
      body.innerHTML = '<div class="empty-state">' +
        (state.drawerTab === 'pending'
          ? '当前没有待处理的方向纠偏。<br>点击任意卡片右上角「✦ 标纠偏」或划选正文即可记下意见。'
          : '暂无已消费的回执记录。<br>AI 处理完校准包并写入 local/calibration-receipts.json 后，此处将展示核销历史。') +
        '</div>';
      return;
    }

    body.innerHTML = list.map(function (r) {
      var t = TAG_MAP[r.tag] || { full: r.tag };
      var receipt = state.receipts[revTupleKey(r)];
      return (
        '<div class="card-cal-item' + (receipt ? ' resolved' : '') + '">' +
          '<div class="card-cal-head">' +
            '<span class="cal-tag-pill" data-tag="' + esc(r.tag) + '">' + esc(t.full) + '</span>' +
            '<span class="mono-code" style="color:var(--text-3)">r' + r.revision + ' · ' + esc(r.contentHash.slice(0, 8)) + '</span>' +
          '</div>' +
          '<div class="mono-code" style="font-size:11px;color:var(--text-3)">' + esc(r.target.filePath) + '</div>' +
          (r.target.quote ? '<div class="cal-quote-inline">' + esc(r.target.quote) + '</div>' : '') +
          '<div class="cal-comment-text">' + esc(r.comment) + '</div>' +
          (receipt && receipt.resolution ? '<div style="font-size:11.5px;color:var(--verified)">✓ 回执：' + esc(receipt.resolution) + '</div>' : '') +
          '<div class="cal-foot">' +
            '<span>' + esc(r.createdAt.slice(0, 16).replace('T', ' ')) + '</span>' +
            '<span>' +
              '<button type="button" class="btn btn-ghost btn-xs" data-edit-cal="' + esc(r.calibrationId) + '">' + (receipt ? '再修订' : '编辑') + '</button>' +
              '<button type="button" class="btn btn-ghost btn-xs" data-del-cal="' + esc(r.calibrationId) + '">删除</button>' +
            '</span>' +
          '</div>' +
        '</div>'
      );
    }).join('');
  }

  // Floating Frosted-Glass Calibrator Composer
  var calibratorEl = document.getElementById('glass-calibrator');
  var calibratorInput = document.getElementById('glass-textarea');
  var calibratorTargetEl = document.getElementById('glass-target-pill');
  var calibratorQuoteEl = document.getElementById('glass-quote');
  var calibratorSaveBtn = document.getElementById('glass-save-btn');
  var selTriggerEl = document.getElementById('sel-trigger');

  function positionCalibratorNear(anchorRect) {
    var w = Math.min(500, window.innerWidth - 24);
    var h = 230;
    var x, y;
    if (anchorRect) {
      x = Math.min(Math.max(12, anchorRect.right - w), window.innerWidth - w - 12);
      y = anchorRect.bottom + 10;
      if (y + h > window.innerHeight - 12) {
        y = Math.max(66, anchorRect.top - h - 10);
      }
    } else {
      x = Math.max(12, Math.round((window.innerWidth - w) / 2));
      y = 92;
    }
    calibratorEl.style.left = x + 'px';
    calibratorEl.style.top = y + 'px';
  }

  function syncComposerTagButtons() {
    calibratorEl.querySelectorAll('.glass-tag-btn').forEach(function (btn) {
      var active = btn.getAttribute('data-tag') === state.composer.tag;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
  }

  function openCalibrator(target, opts) {
    opts = opts || {};
    state.composer.open = true;
    state.composer.target = target;
    state.composer.tag = opts.tag || 'direction_drift';
    state.composer.editingCalId = opts.editingCalId || null;

    calibratorTargetEl.textContent = target.filePath || target.title || REPORT.ops.name;
    calibratorTargetEl.title = target.filePath || target.title || '';

    if (target.quote) {
      calibratorQuoteEl.textContent = target.quote;
      calibratorQuoteEl.hidden = false;
    } else {
      calibratorQuoteEl.hidden = true;
    }

    calibratorInput.value = opts.initialComment || '';
    calibratorSaveBtn.textContent = opts.editingCalId ? '保存新修订' : '保存';
    syncComposerTagButtons();

    calibratorEl.hidden = false;
    selTriggerEl.hidden = true;
    positionCalibratorNear(opts.anchorRect || null);
    setTimeout(function () { calibratorInput.focus(); }, 20);
  }

  function closeCalibrator() {
    state.composer.open = false;
    calibratorEl.hidden = true;
  }

  function saveCalibration() {
    var comment = calibratorInput.value.trim();
    if (!comment) {
      showToast('请先写一句方向纠偏或修改建议');
      calibratorInput.focus();
      return;
    }
    var calId = state.composer.editingCalId || ('cal-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6));
    var prev = null;
    state.revisions.forEach(function (r) {
      if (r.calibrationId === calId && (!prev || r.revision > prev.revision)) prev = r;
    });
    var revNum = prev ? prev.revision + 1 : 1;
    var record = {
      opsId: REPORT.ops.opsId,
      calibrationId: calId,
      revision: revNum,
      tag: state.composer.tag,
      tagLabel: (TAG_MAP[state.composer.tag] || { full: state.composer.tag }).full,
      target: {
        entryId: state.composer.target.entryId || '',
        filePath: state.composer.target.filePath || 'references/ops-model.md',
        title: state.composer.target.title || '',
        collection: state.composer.target.collection || '',
        key: state.composer.target.key || '',
        quote: state.composer.target.quote || ''
      },
      comment: comment,
      createdAt: new Date().toISOString(),
      parentRevision: prev ? { revision: prev.revision, contentHash: prev.contentHash } : null,
      deleted: false
    };
    record.contentHash = computeContentHash(record);
    state.revisions.push(record);
    persistRevision(record);
    closeCalibrator();
    renderCards();
    renderDrawer();
    showToast('已保存纠偏 · r' + revNum + ' (' + record.contentHash.slice(0, 7) + ')');
  }

  function deleteCalibration(calId) {
    var prev = null;
    state.revisions.forEach(function (r) {
      if (r.calibrationId === calId && (!prev || r.revision > prev.revision)) prev = r;
    });
    if (!prev) return;
    var tombstone = {
      opsId: REPORT.ops.opsId,
      calibrationId: calId,
      revision: prev.revision + 1,
      tag: prev.tag,
      tagLabel: prev.tagLabel,
      target: prev.target,
      comment: prev.comment,
      createdAt: new Date().toISOString(),
      parentRevision: { revision: prev.revision, contentHash: prev.contentHash },
      deleted: true
    };
    tombstone.contentHash = computeContentHash(tombstone);
    state.revisions.push(tombstone);
    persistRevision(tombstone);
    renderCards();
    renderDrawer();
    showToast('已移除该纠偏条目');
  }

  function editCalibration(calId, anchorRect) {
    var prev = null;
    state.revisions.forEach(function (r) {
      if (r.calibrationId === calId && (!prev || r.revision > prev.revision)) prev = r;
    });
    if (!prev) return;
    openCalibrator(prev.target, {
      tag: prev.tag,
      initialComment: prev.comment,
      editingCalId: calId,
      anchorRect: anchorRect
    });
  }

  // Draggable frosted-glass header
  (function initDrag() {
    var handle = document.getElementById('glass-drag-handle');
    var dragging = false;
    var startX = 0, startY = 0, origLeft = 0, origTop = 0;

    handle.addEventListener('pointerdown', function (ev) {
      if (ev.target.closest('button')) return;
      dragging = true;
      startX = ev.clientX;
      startY = ev.clientY;
      var rect = calibratorEl.getBoundingClientRect();
      origLeft = rect.left;
      origTop = rect.top;
      try { handle.setPointerCapture(ev.pointerId); } catch (_) {}
    });

    handle.addEventListener('pointermove', function (ev) {
      if (!dragging) return;
      var dx = ev.clientX - startX;
      var dy = ev.clientY - startY;
      var rect = calibratorEl.getBoundingClientRect();
      var nextLeft = Math.min(Math.max(8, origLeft + dx), window.innerWidth - rect.width - 8);
      var nextTop = Math.min(Math.max(8, origTop + dy), window.innerHeight - 60);
      calibratorEl.style.left = nextLeft + 'px';
      calibratorEl.style.top = nextTop + 'px';
    });

    handle.addEventListener('pointerup', function () { dragging = false; });
    handle.addEventListener('pointercancel', function () { dragging = false; });
  })();

  // Text selection calibration trigger
  document.addEventListener('mouseup', function (ev) {
    if (ev.target.closest('#glass-calibrator') || ev.target.closest('#sel-trigger') || ev.target.closest('#queue-drawer')) return;
    setTimeout(function () {
      var sel = window.getSelection();
      if (!sel || sel.isCollapsed) {
        selTriggerEl.hidden = true;
        return;
      }
      var text = sel.toString().trim();
      if (text.length < 3 || text.length > 420) {
        selTriggerEl.hidden = true;
        return;
      }
      var anchorNode = sel.anchorNode && (sel.anchorNode.nodeType === 1 ? sel.anchorNode : sel.anchorNode.parentElement);
      if (!anchorNode) return;
      var card = anchorNode.closest('.entry-card');
      var modelPanel = anchorNode.closest('#ops-model-panel');
      if (!card && !modelPanel) {
        selTriggerEl.hidden = true;
        return;
      }
      var range = sel.getRangeAt(0);
      var rect = range.getBoundingClientRect();
      if (!rect || (rect.width === 0 && rect.height === 0)) return;

      var target;
      if (card) {
        target = {
          entryId: card.getAttribute('data-entry-id') || '',
          filePath: card.getAttribute('data-file-path') || '',
          title: card.getAttribute('data-entry-title') || '',
          collection: card.getAttribute('data-collection') || '',
          key: card.getAttribute('data-key') || '',
          quote: text
        };
      } else {
        target = {
          entryId: 'ops-model',
          filePath: REPORT.opsModel.filePath || 'references/ops-model.md',
          title: REPORT.opsModel.title || '分类边界与方向模型',
          collection: '',
          key: '',
          quote: text
        };
      }
      state.selectionDraft = { target: target, rect: rect };
      selTriggerEl.style.left = Math.min(Math.max(12, rect.left + rect.width / 2 - 54), window.innerWidth - 130) + 'px';
      selTriggerEl.style.top = Math.max(58, rect.top - 38) + 'px';
      selTriggerEl.hidden = false;
    }, 10);
  });

  selTriggerEl.addEventListener('click', function () {
    if (!state.selectionDraft) return;
    openCalibrator(state.selectionDraft.target, { anchorRect: state.selectionDraft.rect });
  });

  // Global event delegation
  document.addEventListener('click', function (ev) {
    var openBtn = ev.target.closest('[data-open-cal]');
    if (openBtn) {
      var id = openBtn.getAttribute('data-open-cal');
      if (id === 'ops-model') {
        openCalibrator({
          entryId: 'ops-model',
          filePath: REPORT.opsModel.filePath || 'references/ops-model.md',
          title: REPORT.opsModel.title || 'OPS 分类边界与沉淀方向',
          collection: '',
          key: '',
          quote: ''
        }, { anchorRect: openBtn.getBoundingClientRect() });
        return;
      }
      var entry = REPORT.entries.find(function (e) { return e.id === id; });
      if (entry) {
        openCalibrator({
          entryId: entry.id,
          filePath: entry.filePath,
          title: entry.title,
          collection: entry.collection,
          key: entry.key || '',
          quote: ''
        }, { anchorRect: openBtn.getBoundingClientRect() });
      }
      return;
    }

    var editBtn = ev.target.closest('[data-edit-cal]');
    if (editBtn) {
      editCalibration(editBtn.getAttribute('data-edit-cal'), editBtn.getBoundingClientRect());
      return;
    }

    var delBtn = ev.target.closest('[data-del-cal]');
    if (delBtn) {
      deleteCalibration(delBtn.getAttribute('data-del-cal'));
      return;
    }

    var tagBtn = ev.target.closest('.glass-tag-btn');
    if (tagBtn) {
      state.composer.tag = tagBtn.getAttribute('data-tag');
      syncComposerTagButtons();
      return;
    }

    var densityRow = ev.target.closest('[data-density-key]');
    if (densityRow) {
      var dk = densityRow.getAttribute('data-density-key');
      state.filters.key = state.filters.key === dk ? 'all' : dk;
      renderDensity();
      renderFilterPills();
      renderCards();
      return;
    }

    var fkBtn = ev.target.closest('[data-filter-key]');
    if (fkBtn) {
      state.filters.key = fkBtn.getAttribute('data-filter-key');
      renderDensity();
      renderFilterPills();
      renderCards();
      return;
    }

    var fsBtn = ev.target.closest('[data-filter-status]');
    if (fsBtn) {
      var st = fsBtn.getAttribute('data-filter-status');
      state.filters.status = state.filters.status === st && st !== 'all' ? 'all' : st;
      renderFilterPills();
      renderCards();
      return;
    }

    var fkindBtn = ev.target.closest('[data-filter-kind]');
    if (fkindBtn) {
      state.filters.kind = fkindBtn.getAttribute('data-filter-kind');
      renderFilterPills();
      renderCards();
      return;
    }

    var dtab = ev.target.closest('[data-drawer-tab]');
    if (dtab) {
      state.drawerTab = dtab.getAttribute('data-drawer-tab');
      renderDrawer();
      return;
    }

    if (ev.target.id === 'btn-import-json') {
      var io = document.getElementById('io-box');
      if (!io) return;
      try {
        var parsed = JSON.parse(io.value);
        var addedRev = 0, addedRec = 0;
        var revs = Array.isArray(parsed) ? [] : (Array.isArray(parsed.revisions) ? parsed.revisions : []);
        var recs = Array.isArray(parsed) ? parsed : (Array.isArray(parsed.receipts) ? parsed.receipts : (Array.isArray(parsed.consumptions) ? parsed.consumptions : []));
        var existingRev = {};
        state.revisions.forEach(function (r) { existingRev[revTupleKey(r)] = true; });
        revs.forEach(function (r) {
          if (r && r.opsId === REPORT.ops.opsId && r.calibrationId && r.contentHash && !existingRev[revTupleKey(r)]) {
            state.revisions.push(r);
            existingRev[revTupleKey(r)] = true;
            addedRev++;
          }
        });
        recs.forEach(function (c) {
          if (c && c.opsId === REPORT.ops.opsId && c.calibrationId && c.revision != null && c.contentHash) {
            state.receipts[revTupleKey(c)] = c;
            addedRec++;
          }
        });
        persistAll();
        renderCards();
        renderDrawer();
        showToast('导入完成：+' + addedRev + ' 条记录，核销 ' + addedRec + ' 条回执');
      } catch (err) {
        showToast('JSON 解析失败：' + err.message);
      }
      return;
    }

    if (ev.target.id === 'btn-copy-json') {
      var io2 = document.getElementById('io-box');
      if (io2) fallbackCopy(io2.value, function () { showToast('已复制 JSON 备份'); });
      return;
    }

    if (ev.target.id === 'btn-preview-md') {
      var io3 = document.getElementById('io-box');
      if (io3) io3.value = buildCalibrationPackage();
      return;
    }
  });

  // Direct bindings
  document.getElementById('theme-toggle').addEventListener('click', function () {
    var cur = document.documentElement.getAttribute('data-theme');
    applyTheme(cur === 'dark' ? 'light' : 'dark');
  });

  document.getElementById('queue-toggle').addEventListener('click', function () {
    state.drawerOpen = !state.drawerOpen;
    renderDrawer();
  });

  document.getElementById('drawer-close').addEventListener('click', function () {
    state.drawerOpen = false;
    renderDrawer();
  });

  document.getElementById('copy-pack-btn').addEventListener('click', copyCalibrationPackage);
  document.getElementById('drawer-copy-btn').addEventListener('click', copyCalibrationPackage);
  document.getElementById('glass-close').addEventListener('click', closeCalibrator);
  calibratorSaveBtn.addEventListener('click', saveCalibration);

  calibratorInput.addEventListener('keydown', function (ev) {
    if ((ev.metaKey || ev.ctrlKey) && ev.key === 'Enter') {
      ev.preventDefault();
      saveCalibration();
    } else if (ev.key === 'Escape') {
      ev.preventDefault();
      closeCalibrator();
    }
  });

  document.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape' && state.composer.open) {
      closeCalibrator();
    }
  });

  document.getElementById('search-input').addEventListener('input', function (ev) {
    state.filters.search = ev.target.value;
    renderCards();
  });

  // Expose lightweight debug / test API on window
  window.__OPS_LIVE_REPORT__ = {
    report: REPORT,
    sha256: sha256Hex,
    buildCalibrationPackage: buildCalibrationPackage,
    getPendingCalibrations: getPendingCalibrations,
    getResolvedCalibrations: getResolvedCalibrations
  };

  initTheme();
  loadStorage();
  renderDensity();
  renderFilterPills();
  renderCards();
  updateQueueCounters();
})();
`;

export function renderOpsReportHtml(report) {
  const { ops, health, opsModel, density, entries } = report;
  const primaryTotal = Math.max(health.primaryTotal, 1);
  const pctVerified = ((health.counts.verified / primaryTotal) * 100).toFixed(1);
  const pctPartial = ((health.counts.partial / primaryTotal) * 100).toFixed(1);
  const pctDocumented = ((health.counts.documented / primaryTotal) * 100).toFixed(1);
  const pctDeprecated = ((health.counts.deprecated / primaryTotal) * 100).toFixed(1);

  const buckets = [
    { key: 'd7', label: '≤7d', count: health.recency.d7 },
    { key: 'd30', label: '8-30d', count: health.recency.d30 },
    { key: 'd90', label: '31-90d', count: health.recency.d90 },
    { key: 'd90plus', label: '>90d', count: health.recency.d90plus },
    { key: 'unverified', label: '未验', count: health.recency.unverified }
  ];
  const maxBucket = Math.max(1, ...buckets.map((b) => b.count));

  const recencyHtml = buckets
    .map((b) => {
      const h = b.count === 0 ? 3 : Math.max(5, Math.round((b.count / maxBucket) * 26));
      return `<div class="recency-col" data-bucket="${b.key}" title="${b.label}: ${b.count}">
        <div class="recency-bar-track"><div class="recency-bar-fill" style="height:${h}px"></div></div>
        <div class="recency-col-label">${b.label} (${b.count})</div>
      </div>`;
    })
    .join('');

  const alertChips = [];
  if (health.unverifiedCount > 0) {
    alertChips.push(
      `<button type="button" class="alert-chip warn" data-filter-status="unverified">未验证 ${health.unverifiedCount}</button>`
    );
  }
  if (health.staleCount > 0) {
    alertChips.push(
      `<button type="button" class="alert-chip danger" data-filter-status="stale">陈旧 >${health.staleDays}d · ${health.staleCount}</button>`
    );
  }
  if (!opsModel.present) {
    alertChips.push(
      `<button type="button" class="alert-chip warn" data-open-cal="ops-model">缺 ops-model.md</button>`
    );
  }
  if (alertChips.length === 0) {
    alertChips.push(`<span class="alert-chip ok">✓ 结构与时效健康</span>`);
  }

  const modelBulletsHtml = (opsModel.highlights || []).length
    ? `<ul class="model-bullets">${opsModel.highlights
        .map((line) => `<li>${escapeHtml(line)}</li>`)
        .join('')}</ul>`
    : `<div class="empty-state">尚未找到 <code class="mono-code">references/ops-model.md</code>。建议在右上角标注分类边界与沉淀方向，由 AI 补齐模型定义。</div>`;

  const modelMetaPills = [
    `<span class="meta-pill">模型文件：<strong>${opsModel.present ? escapeHtml(opsModel.filePath) : '未建立'}</strong></span>`,
    ops.collections.length
      ? `<span class="meta-pill">集合目录：<strong>${escapeHtml(ops.collections.join(' · '))}</strong></span>`
      : '',
    ops.localFileCount > 0
      ? `<span class="meta-pill" title="local/ 私有实例不读取、不写入报告">私有 local/：<strong>${ops.localFileCount} 文件（已隔离）</strong></span>`
      : '',
    `<span class="meta-pill">Git 隔离：<strong>${ops.localIgnored ? 'local/ 已忽略' : '建议忽略 local/'}</strong></span>`
  ]
    .filter(Boolean)
    .join('');

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(ops.name)} · OPS Live Report &amp; Direction Calibrator</title>
  <style>${CSS}</style>
</head>
<body>
  <header class="topbar">
    <div class="topbar-inner">
      <div class="brand">
        <div class="brand-mark" aria-hidden="true">OP</div>
        <div class="brand-meta">
          <div class="brand-title-row">
            <h1 class="brand-title">${escapeHtml(ops.name)}</h1>
            <span class="eyebrow-pill">OPS Live Report</span>
          </div>
          <div class="brand-sub">
            <span>${escapeHtml(ops.title || ops.name)}</span>
            <span>·</span>
            <span class="mono-code">扫描日 ${escapeHtml(report.generatedDate)}</span>
            <span>·</span>
            <span class="mono-code">${escapeHtml(ops.targetDir)}</span>
          </div>
        </div>
      </div>
      <div class="topbar-actions">
        <button type="button" class="btn btn-icon" id="theme-toggle" title="切换浅色 / 暗色主题" aria-label="切换主题">🌙</button>
        <button type="button" class="btn" id="queue-toggle">
          <span>纠偏清单</span>
          <span class="count-pill" id="queue-count-pill">0</span>
        </button>
        <button type="button" class="btn btn-primary" id="copy-pack-btn">📋 复制 OPS 校准包</button>
      </div>
    </div>
  </header>

  <main class="container">
    <!-- Section 1: Health Overview KPIs -->
    <section class="kpi-grid" aria-label="健康概览 KPI">
      <div class="kpi-card">
        <div class="kpi-head">
          <span class="kpi-label">${escapeHtml(health.primaryLabel)}</span>
          <span class="mono-code" style="color:var(--text-4)">${entries.length} 总条目</span>
        </div>
        <div class="kpi-value-row">
          <span class="kpi-value">${health.primaryTotal}</span>
          <span class="kpi-unit">${escapeHtml(health.primaryUnit)}</span>
        </div>
        <div class="kpi-sub">
          <span>${ops.collections.length} 集合</span>
          <span>·</span>
          <span>${density.length} 分类键</span>
          ${health.operationCount > 0 ? `<span>·</span><span>${health.keyIndexCount} 索引档案</span>` : ''}
        </div>
      </div>

      <div class="kpi-card">
        <div class="kpi-head">
          <span class="kpi-label">可信度构成</span>
          <span class="mono-code" style="color:var(--verified)">${pctVerified}% verified</span>
        </div>
        <div class="seg-bar" role="img" aria-label="verified ${health.counts.verified}, partial ${health.counts.partial}, documented ${health.counts.documented}">
          ${health.counts.verified > 0 ? `<div class="seg-verified" style="width:${pctVerified}%"></div>` : ''}
          ${health.counts.partial > 0 ? `<div class="seg-partial" style="width:${pctPartial}%"></div>` : ''}
          ${health.counts.documented > 0 ? `<div class="seg-documented" style="width:${pctDocumented}%"></div>` : ''}
          ${health.counts.deprecated > 0 ? `<div class="seg-deprecated" style="width:${pctDeprecated}%"></div>` : ''}
        </div>
        <div class="legend-row">
          <span class="legend-item"><span class="dot seg-verified"></span>verified ${health.counts.verified}</span>
          <span class="legend-item"><span class="dot seg-partial"></span>partial ${health.counts.partial}</span>
          <span class="legend-item"><span class="dot seg-documented"></span>documented ${health.counts.documented}</span>
          ${health.counts.deprecated > 0 ? `<span class="legend-item"><span class="dot seg-deprecated"></span>deprecated ${health.counts.deprecated}</span>` : ''}
        </div>
      </div>

      <div class="kpi-card">
        <div class="kpi-head">
          <span class="kpi-label">陈旧与未验证提醒</span>
          <span class="mono-code" style="color:var(--text-4)">阈值 ${health.staleDays}d</span>
        </div>
        <div class="kpi-value-row">
          <span class="kpi-value">${health.unverifiedCount + health.staleCount}</span>
          <span class="kpi-unit">项需关注</span>
        </div>
        <div class="alert-chip-row">${alertChips.join('')}</div>
      </div>

      <div class="kpi-card">
        <div class="kpi-head">
          <span class="kpi-label">最近验证日期分布</span>
          <span class="mono-code" style="color:var(--text-3)">最新 ${escapeHtml(health.latestVerified || '—')}</span>
        </div>
        <div class="recency-bars">${recencyHtml}</div>
      </div>
    </section>

    <!-- Section 2: Classification Axis & Precipitation Direction -->
    <section class="bento-grid" aria-label="分类轴与沉淀方向">
      <div class="panel" id="ops-model-panel">
        <div class="panel-head">
          <div>
            <h2 class="panel-title">分类边界与沉淀方向</h2>
            <p class="panel-desc">${escapeHtml(ops.description || '检查 OPS 分类主键、扩展边界与当前经验归属是否偏航')}</p>
          </div>
          <button type="button" class="cal-trigger-btn" data-open-cal="ops-model">✦ 标方向纠偏</button>
        </div>
        <div class="model-meta-grid">${modelMetaPills}</div>
        ${modelBulletsHtml}
        ${opsModel.excerpt ? `<details class="card-details"><summary>查看 ${escapeHtml(opsModel.filePath)} 原文节选（支持划词纠偏）</summary><div class="model-excerpt">${escapeHtml(opsModel.excerpt)}</div></details>` : ''}
      </div>

      <div class="panel">
        <div class="panel-head">
          <div>
            <h2 class="panel-title">分类键与 Operation 密度分布</h2>
            <p class="panel-desc">一眼识别肥大分类、均衡分类与稀疏/空白缺口；点击任意行可联动筛选下方卡片</p>
          </div>
        </div>
        <div class="density-list" id="density-list"></div>
      </div>
    </section>

    <!-- Section 3: Filterable Knowledge Panorama -->
    <section class="toolbar" aria-label="筛选与检索">
      <div class="toolbar-row">
        <div class="search-wrap">
          <span class="search-icon" aria-hidden="true">⌕</span>
          <input type="search" id="search-input" class="search-input" placeholder="搜索标题、ID、路径、适用/避用条件或标签…" />
        </div>
        <div class="pill-group" role="group" aria-label="条目类型">
          <button type="button" class="filter-pill active" data-filter-kind="all">全部类型</button>
          <button type="button" class="filter-pill" data-filter-kind="operation">Operations (${health.operationCount})</button>
          <button type="button" class="filter-pill" data-filter-kind="index">索引 / 项目 (${entries.length - health.operationCount})</button>
        </div>
        <span class="result-count" id="result-count"></span>
      </div>
      <div class="toolbar-row">
        <div class="pill-group" id="key-filter-pills" role="group" aria-label="按分类筛选"></div>
        <div class="pill-group" role="group" aria-label="按可信度筛选">
          <button type="button" class="filter-pill active" data-filter-status="all">全部状态</button>
          <button type="button" class="filter-pill" data-filter-status="verified">verified</button>
          <button type="button" class="filter-pill" data-filter-status="partial">partial</button>
          <button type="button" class="filter-pill" data-filter-status="documented">documented</button>
          <button type="button" class="filter-pill" data-filter-status="unverified">未验证</button>
          <button type="button" class="filter-pill" data-filter-status="stale">陈旧 &gt;${health.staleDays}d</button>
          <button type="button" class="filter-pill" data-filter-status="calibrated">已标纠偏</button>
        </div>
      </div>
    </section>

    <section class="cards-grid" id="cards-grid" aria-label="经验全景卡片"></section>
  </main>

  <!-- Text-selection mini frosted trigger -->
  <button type="button" id="sel-trigger" class="sel-trigger" hidden>✦ 划词纠偏</button>

  <!-- Figma / Linear Minimal Frosted-Glass Floating Calibrator (No backdrop overlay) -->
  <div id="glass-calibrator" class="glass-calibrator" role="dialog" aria-label="OPS 方向纠偏浮卡" hidden>
    <div class="glass-head" id="glass-drag-handle">
      <div class="glass-head-left">
        <span class="glass-grip" aria-hidden="true">⋮⋮</span>
        <span class="glass-target-pill" id="glass-target-pill">references/ops-model.md</span>
      </div>
      <button type="button" class="glass-close" id="glass-close" aria-label="关闭">×</button>
    </div>
    <div class="glass-quote" id="glass-quote" hidden></div>
    <div class="glass-input-wrap">
      <textarea id="glass-textarea" class="glass-textarea" placeholder="写下方向纠偏、降级建议、缺失场景或长期红线…（⌘/Ctrl + Enter 保存）"></textarea>
    </div>
    <div class="glass-microbar">
      <div class="glass-tag-row" role="group" aria-label="纠偏语义标签">
        <button type="button" class="glass-tag-btn active" data-tag="direction_drift" title="🧭 方向偏了 / 别往这沉淀">🧭 方向偏了</button>
        <button type="button" class="glass-tag-btn" data-tag="too_rigid" title="✂️ 太死板 / 降级或删掉">✂️ 太死板</button>
        <button type="button" class="glass-tag-btn" data-tag="missing_scenario" title="🧩 缺关键场景 / 补 operation">🧩 缺关键场景</button>
        <button type="button" class="glass-tag-btn" data-tag="promote_redline" title="📌 很准 / 升为长期红线">📌 很准</button>
      </div>
      <button type="button" class="glass-save-btn" id="glass-save-btn">保存</button>
    </div>
  </div>

  <!-- Slide-over Frosted Calibration Queue Drawer -->
  <aside id="queue-drawer" class="queue-drawer" aria-label="OPS 纠偏清单抽屉" hidden>
    <div class="drawer-head">
      <h2 class="drawer-title">OPS 方向纠偏清单</h2>
      <button type="button" class="glass-close" id="drawer-close" aria-label="关闭">×</button>
    </div>
    <div class="drawer-tabs">
      <button type="button" class="drawer-tab active" data-drawer-tab="pending">待处理 (<span id="tab-pending-count">0</span>)</button>
      <button type="button" class="drawer-tab" data-drawer-tab="resolved">已消费回执 (<span id="tab-resolved-count">0</span>)</button>
      <button type="button" class="drawer-tab" data-drawer-tab="io">备份 / 导入</button>
    </div>
    <div class="drawer-body" id="drawer-body"></div>
    <div class="drawer-foot">
      <span class="mono-code" style="font-size:11px;color:var(--text-3)">SHA-256 · 本地隔离</span>
      <button type="button" class="btn btn-primary btn-xs" id="drawer-copy-btn">📋 一键复制 OPS 校准包</button>
    </div>
  </aside>

  <div id="ops-toast" class="toast" role="status" aria-live="polite" hidden></div>

  <script id="ops-report-data" type="application/json">${safeJsonForScript(report)}</script>
  <script>${CLIENT_JS}</script>
</body>
</html>
`;
}
