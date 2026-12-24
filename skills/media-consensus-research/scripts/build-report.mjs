#!/usr/bin/env node
/**
 * Generic zero-dependency Kami parchment static report compiler.
 * Reads manifest.json + glossary.json + Markdown tabs and emits a
 * self-contained single-file HTML reader with inline term popovers,
 * searchable glossary, independently scrollable TOC rail, and hygiene checks.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function cleanTocLabel(rawTitle) {
  return rawTitle
    .replace(/（[^）]*\[[^\]]+\]\([^)]+\)[^）]*）/g, "")
    .replace(/\([^)]*\[[^\]]+\]\([^)]+\)[^)]*\)/g, "")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/[`*_]/g, "")
    .trim();
}

function buildTermMatcher(glossaryItems) {
  const aliasMap = new Map();
  for (const item of glossaryItems) {
    const aliases = Array.isArray(item.aliases) && item.aliases.length > 0 ? item.aliases : [item.key];
    for (const al of aliases) {
      if (al && !aliasMap.has(al)) aliasMap.set(al, item.key);
    }
  }
  const sorted = [...aliasMap.keys()].sort((a, b) => b.length - a.length);
  if (sorted.length === 0) return { aliasMap, termRe: null };
  const patterns = sorted.map((al) => {
    const esc = escapeRegExp(al);
    if (/^[A-Za-z0-9 \-./]+$/.test(al)) {
      return `(?<![A-Za-z0-9_])${esc}(?![A-Za-z0-9_])`;
    }
    return esc;
  });
  return { aliasMap, termRe: new RegExp(`(${patterns.join("|")})`, "g") };
}

function applyTermLinks(renderedHtml, matcher) {
  if (!matcher.termRe) return renderedHtml;
  const tokens = renderedHtml.split(/(<[^>]+>)/g);
  let skipDepth = 0;
  const out = [];
  for (const tok of tokens) {
    if (tok.startsWith("<")) {
      const low = tok.toLowerCase();
      if (/^<(a|code|button)\b/.test(low)) skipDepth++;
      else if (/^<\/(a|code|button)\b/.test(low)) skipDepth = Math.max(0, skipDepth - 1);
      out.push(tok);
    } else if (skipDepth === 0 && tok.trim()) {
      out.push(
        tok.replace(matcher.termRe, (raw) => {
          const key = matcher.aliasMap.get(raw);
          if (!key) return raw;
          return `<button type="button" class="term-ref" data-term="${escapeHtml(key)}">${raw}</button>`;
        }),
      );
    } else {
      out.push(tok);
    }
  }
  return out.join("");
}

function renderInline(text, matcher, withTerms = true) {
  let s = text.replaceAll("<br>", "___BR___");
  s = escapeHtml(s).replaceAll("___BR___", "<br>");

  const codeStash = [];
  s = s.replace(/`([^`]+)`/g, (_, inner) => {
    codeStash.push(`<code>${inner}</code>`);
    return `\x00CODE${codeStash.length - 1}\x00`;
  });

  s = s.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label, url) => {
    if (url.startsWith("http://") || url.startsWith("https://")) {
      return `<a href="${url}" target="_blank" rel="noopener noreferrer">${label}</a>`;
    }
    if (url.includes("ledger") || label.includes("台账")) {
      return `<a href="#panel-ledger" class="tab-jump" data-jump="ledger">${label}</a>`;
    }
    if (url.includes("glossary") || label.includes("图鉴") || label.includes("词汇")) {
      return `<a href="#panel-glossary" class="tab-jump" data-jump="glossary">${label}</a>`;
    }
    return `<span class="tag">${label}</span>`;
  });

  s = s.replace(/(?<!href=")(https?:\/\/[^\s<"]+)/g, (url) => {
    let short = url.replace(/^https?:\/\/(www\.)?/, "");
    if (short.length > 42) short = `${short.slice(0, 39)}…`;
    return `<a href="${url}" target="_blank" rel="noopener noreferrer">${short}</a>`;
  });

  s = s.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  s = s.replace(/(?<!\*)\*([^*]+)\*(?!\*)/g, '<span class="note-muted">$1</span>');

  if (withTerms) s = applyTermLinks(s, matcher);

  for (let i = 0; i < codeStash.length; i++) {
    s = s.replaceAll(`\x00CODE${i}\x00`, codeStash[i]);
  }
  return s;
}

export function mdToHtml(mdText, prefix, matcher, { withTerms = true, stripLeadingMeta = false } = {}) {
  const lines = mdText.replace(/\r\n/g, "\n").split("\n");
  const out = [];
  const toc = [];
  let i = 0;
  const n = lines.length;
  let secIdx = 0;

  const isTableStart = (idx) => {
    if (idx + 1 >= n) return false;
    const l1 = lines[idx].trim();
    const l2 = lines[idx + 1].trim();
    return l1.startsWith("|") && l2.startsWith("|") && /^\|[\s:\-|]+\|$/.test(l2);
  };

  if (lines[0]?.startsWith("# ")) i = 1;
  if (stripLeadingMeta) {
    while (i < n && !lines[i].trim()) i++;
    if (i < n && lines[i].trim().startsWith(">")) {
      while (i < n && lines[i].trim().startsWith(">")) i++;
      while (i < n && !lines[i].trim()) i++;
      if (i < n && lines[i].trim() === "---") i++;
    }
  }

  function parseList(startIdx, baseIndent) {
    const items = [];
    let idx = startIdx;
    const firstM = lines[idx].match(/^(\s*)([-*]|\d+\.)\s+(.*)$/);
    const isOl = firstM[2].endsWith(".");
    const tag = isOl ? "ol" : "ul";
    while (idx < n) {
      const l = lines[idx];
      if (!l.trim()) {
        idx++;
        break;
      }
      const m = l.match(/^(\s*)([-*]|\d+\.)\s+(.*)$/);
      if (!m) break;
      const ind = m[1].length;
      if (ind < baseIndent) break;
      if (ind > baseIndent) {
        const sub = parseList(idx, ind);
        if (items.length > 0) items[items.length - 1] += sub.html;
        idx = sub.nextIdx;
        continue;
      }
      if (m[2].endsWith(".") !== isOl) break;
      items.push(renderInline(m[3].trim(), matcher, withTerms));
      idx++;
    }
    return { html: `<${tag}>${items.map((it) => `<li>${it}</li>`).join("")}</${tag}>`, nextIdx: idx };
  }

  while (i < n) {
    const line = lines[i];
    const stripped = line.trim();
    if (!stripped) {
      i++;
      continue;
    }
    if (stripped === "---") {
      out.push('<hr class="rule">');
      i++;
      continue;
    }
    if (stripped.startsWith("```")) {
      const codeLines = [];
      i++;
      while (i < n && !lines[i].trim().startsWith("```")) {
        codeLines.push(lines[i]);
        i++;
      }
      i++;
      out.push(`<pre><code>${escapeHtml(codeLines.join("\n"))}</code></pre>`);
      continue;
    }
    const hm = stripped.match(/^(#{2,4})\s+(.+)$/);
    if (hm) {
      const lvl = hm[1].length;
      const rawTitle = hm[2].trim();
      secIdx++;
      const hid = `${prefix}-s${secIdx}`;
      const cleanT = cleanTocLabel(rawTitle);
      if (lvl === 2 || (lvl === 3 && toc.length < 40)) {
        toc.push({ id: hid, text: cleanT, level: lvl });
      }
      out.push(`<h${lvl} id="${hid}">${renderInline(rawTitle, matcher, false)}</h${lvl}>`);
      i++;
      continue;
    }
    if (stripped.startsWith(">")) {
      const bqLines = [];
      while (i < n && lines[i].trim().startsWith(">")) {
        bqLines.push(lines[i].trim().replace(/^>\s?/, ""));
        i++;
      }
      const bqHtml = bqLines
        .filter((l) => l !== "")
        .map((l) => renderInline(l, matcher, withTerms))
        .join("<br>");
      out.push(`<div class="callout">${bqHtml}</div>`);
      continue;
    }
    if (isTableStart(i)) {
      const headers = lines[i]
        .trim()
        .replace(/^\||\|$/g, "")
        .split("|")
        .map((c) => c.trim());
      i += 2;
      const rows = [];
      while (i < n && lines[i].trim().startsWith("|")) {
        rows.push(
          lines[i]
            .trim()
            .replace(/^\||\|$/g, "")
            .split("|")
            .map((c) => c.trim()),
        );
        i++;
      }
      const thead = headers.map((h) => `<th>${renderInline(h, matcher, false)}</th>`).join("");
      const tbody = rows
        .map(
          (r) =>
            `<tr>${headers
              .map((_, ci) => `<td>${renderInline(r[ci] ?? "", matcher, withTerms)}</td>`)
              .join("")}</tr>`,
        )
        .join("");
      out.push(`<div class="table-wrap"><table class="kami-table"><thead><tr>${thead}</tr></thead><tbody>${tbody}</tbody></table></div>`);
      continue;
    }
    if (/^(\s*)([-*]|\d+\.)\s+/.test(line)) {
      const baseIndent = line.match(/^(\s*)/)[1].length;
      const parsed = parseList(i, baseIndent);
      out.push(parsed.html);
      i = parsed.nextIdx;
      continue;
    }
    const pLines = [];
    while (i < n) {
      const cur = lines[i].trim();
      if (
        !cur ||
        cur === "---" ||
        cur.startsWith("#") ||
        cur.startsWith(">") ||
        cur.startsWith("```") ||
        isTableStart(i) ||
        /^([-*]|\d+\.)\s+/.test(cur)
      ) {
        break;
      }
      pLines.push(cur);
      i++;
    }
    out.push(`<p>${renderInline(pLines.join(" "), matcher, withTerms)}</p>`);
  }

  return { html: out.join("\n"), toc };
}

function renderGlossaryPanel(tab, glossaryData) {
  const categories = glossaryData.categories || [];
  const items = glossaryData.items || [];
  const counts = Object.fromEntries(categories.map((c) => [c.id, items.filter((it) => it.cat === c.id).length]));

  const filterButtons = [
    `<button type="button" class="filter-btn active" data-cat="all">全部（${items.length}）</button>`,
    ...categories.map(
      (c) => `<button type="button" class="filter-btn" data-cat="${escapeHtml(c.id)}">${escapeHtml(c.label)}（${counts[c.id] || 0}）</button>`,
    ),
  ].join("\n");

  const sections = categories
    .map((cat) => {
      const cols = cat.cols || ["术语 / 缩写", "中文含义", "大白话解释"];
      const rows = items
        .filter((it) => it.cat === cat.id)
        .map((it) => {
          const aliases = Array.isArray(it.aliases) ? it.aliases : [it.key];
          const others = aliases.filter((a) => a !== it.key);
          const aliasNote =
            others.length > 0 ? ` <span class="alias-note">（含 ${escapeHtml(others.join(" / "))}）</span>` : "";
          const searchBlob = `${it.key} ${aliases.join(" ")} ${it.zh} ${it.brief}`.toLowerCase();
          return (
            `<tr class="gloss-row" data-cat="${escapeHtml(cat.id)}" data-search="${escapeHtml(searchBlob)}">` +
            `<td class="gloss-key"><span class="hl">${escapeHtml(it.key)}</span>${aliasNote}</td>` +
            `<td class="gloss-zh">${escapeHtml(it.zh)}</td>` +
            `<td class="gloss-brief">${escapeHtml(it.brief)}</td>` +
            `</tr>`
          );
        })
        .join("\n");

      return `
        <section class="gloss-section" id="gloss-${escapeHtml(cat.id)}" data-sec="${escapeHtml(cat.id)}">
          <h2>${escapeHtml(cat.heading || cat.label)}</h2>
          <div class="table-wrap">
            <table class="kami-table">
              <thead><tr>${cols.map((c) => `<th>${escapeHtml(c)}</th>`).join("")}</tr></thead>
              <tbody>${rows}</tbody>
            </table>
          </div>
        </section>`;
    })
    .join("\n");

  const glossaryToc = categories.map((c) => ({
    id: `gloss-${c.id}`,
    text: `${c.heading || c.label}（${counts[c.id] || 0} 条）`,
    level: 2,
  }));

  const panelHtml = `
      <article class="doc-panel prose" id="panel-${escapeHtml(tab.key)}" role="tabpanel" aria-labelledby="tab-${escapeHtml(tab.key)}">
        <div class="chapter-eyebrow">${escapeHtml(tab.eyebrow || "词汇图鉴")}</div>
        <h1 class="panel-title">${escapeHtml(tab.title || "专业词汇与背景图鉴")}</h1>
        <p>共收录 <strong>${items.length} 条</strong>本课题高频出现的行业术语、指标、公司与人物，全部翻译为大白话。支持即时搜索或分类筛选。</p>
        <div class="glossary-controls">
          <input type="search" class="search-input" id="glossarySearch" placeholder="${escapeHtml(tab.searchPlaceholder || "输入关键词搜索术语或实体…")}" aria-label="搜索专业词汇">
          <div class="filter-group" id="glossaryFilters">${filterButtons}</div>
        </div>
        <p class="empty-state" id="glossaryEmpty">没有找到匹配的词条，试试换一个简称或中文关键词。</p>
        ${sections}
      </article>`;

  return { panelHtml, toc: glossaryToc };
}

export function buildReport({ inputDir, outputPath }) {
  const absIn = path.resolve(inputDir);
  const manifest = JSON.parse(fs.readFileSync(path.join(absIn, "manifest.json"), "utf8"));
  const glossaryPath = path.join(absIn, "glossary.json");
  const glossaryData = fs.existsSync(glossaryPath)
    ? JSON.parse(fs.readFileSync(glossaryPath, "utf8"))
    : { categories: [], items: [] };

  const catLabelById = Object.fromEntries((glossaryData.categories || []).map((c) => [c.id, c.label]));
  const glossaryItems = (glossaryData.items || []).map((it) => ({
    ...it,
    catLabel: it.catLabel || catLabelById[it.cat] || "词汇",
  }));
  const matcher = buildTermMatcher(glossaryItems);
  const glossaryByKey = Object.fromEntries(glossaryItems.map((it) => [it.key, it]));

  const tabs = manifest.tabs || [];
  if (tabs.length === 0) throw new Error("manifest.json must define at least one tab.");

  const tocData = {};
  const wideTabs = [];
  const navButtons = [];
  const panels = [];

  tabs.forEach((tab, idx) => {
    const isFirst = idx === 0;
    navButtons.push(
      `<button class="nav-tab" role="tab" id="tab-${escapeHtml(tab.key)}" aria-selected="${isFirst ? "true" : "false"}" data-tab="${escapeHtml(tab.key)}">${escapeHtml(tab.label)}</button>`,
    );

    if (tab.type === "glossary") {
      wideTabs.push(tab.key);
      const { panelHtml, toc } = renderGlossaryPanel(tab, glossaryData);
      tocData[tab.key] = toc;
      panels.push(panelHtml);
      return;
    }

    if (tab.wide) wideTabs.push(tab.key);
    const mdRaw = fs.readFileSync(path.join(absIn, tab.file), "utf8");
    const { html: bodyHtml, toc } = mdToHtml(mdRaw, tab.key, matcher, {
      withTerms: tab.withTerms !== false,
      stripLeadingMeta: Boolean(tab.stripLeadingMeta),
    });
    tocData[tab.key] = toc;

    const tipHtml = tab.tip ? `<div class="tip-bar">${escapeHtml(tab.tip)}</div>` : "";
    panels.push(`
      <article class="doc-panel${isFirst ? " active" : ""} prose" id="panel-${escapeHtml(tab.key)}" role="tabpanel" aria-labelledby="tab-${escapeHtml(tab.key)}">
        <div class="chapter-eyebrow">${escapeHtml(tab.eyebrow || "")}</div>
        <h1 class="panel-title">${escapeHtml(tab.title || tab.label)}</h1>
        ${tipHtml}
        ${bodyHtml}
      </article>`);
  });

  const metricsHtml = (manifest.metrics || [])
    .map(
      (m) =>
        `<div class="metric"><span class="metric-value">${escapeHtml(m.value)}</span><span class="metric-label">${escapeHtml(m.label)}</span></div>`,
    )
    .join("\n      ");

  const headlineHtml = escapeHtml(manifest.headline || manifest.pageTitle || "").replaceAll("\n", "<br>");
  const canonicalTag = manifest.canonicalUrl
    ? `<link rel="canonical" href="${escapeHtml(manifest.canonicalUrl)}">`
    : "";

  const htmlDoc = `<!DOCTYPE html>
<!-- ==================================================================
     MEDIA CONSENSUS RESEARCH READER · Kami 紙 parchment design system
     Strict Kami invariants: #f5f4ed parchment, #faf9f5 ivory,
     single ink-blue #1B365D accent, warm grays only, serif 400/500,
     no bold 600/700, no italic, no rgba tags, no decorative shadows.
     ================================================================== -->
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${escapeHtml(manifest.pageTitle || "跨平台观点调研报告 · 紙")}</title>
<meta name="description" content="${escapeHtml(manifest.description || "")}">
<meta name="generator" content="Kami">
${canonicalTag}
<style>
  @font-face {
    font-family: "TsangerJinKai02";
    src: url("https://cdn.jsdelivr.net/gh/tw93/Kami@main/assets/fonts/TsangerJinKai02-W04.ttf") format("truetype");
    font-weight: 400;
    font-style: normal;
    font-display: swap;
  }
  @font-face {
    font-family: "TsangerJinKai02";
    src: url("https://cdn.jsdelivr.net/gh/tw93/Kami@main/assets/fonts/TsangerJinKai02-W05.ttf") format("truetype");
    font-weight: 500;
    font-style: normal;
    font-display: swap;
  }
  @font-face {
    font-family: "JetBrains Mono";
    src: url("https://cdn.jsdelivr.net/gh/tw93/Kami@main/skills/kami/assets/fonts/JetBrainsMono.woff2") format("woff2");
    font-weight: 400;
    font-style: normal;
    font-display: swap;
  }

  :root {
    --parchment:      #f5f4ed;
    --ivory:          #faf9f5;
    --inline-code-bg: #f0eee6;
    --warm-sand:      #e8e6dc;

    --brand:          #1B365D;
    --brand-light:    #2D5A8A;
    --brand-tint:     #EEF2F7;
    --tag-bg:         #E4ECF5;

    --near-black:     #141413;
    --dark-warm:      #3d3d3a;
    --charcoal:       #4d4c48;
    --olive:          #504e49;
    --stone:          #6b6a64;

    --border:         #e8e6dc;
    --border-soft:    #e5e3d8;
    --line:           #d8d5c8;

    --serif: "TsangerJinKai02", "Source Han Serif SC", "Source Han Serif CN",
             "Noto Serif CJK SC", "Noto Serif SC", "Songti SC", "STSong", "SimSun",
             Georgia, serif;
    --sans:  var(--serif);
    --latin-ui: "PingFang SC", system-ui, -apple-system, sans-serif;
    --mono:  "JetBrains Mono", "SF Mono", Consolas,
             "TsangerJinKai02", "Source Han Serif SC", monospace;
  }

  * { box-sizing: border-box; margin: 0; padding: 0; }
  html { scroll-behavior: smooth; background: var(--parchment); }
  body {
    background: var(--parchment);
    color: var(--near-black);
    font-family: var(--serif);
    font-size: 16px;
    font-weight: 400;
    line-height: 1.65;
    letter-spacing: 0.35px;
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
  }

  .progress-line { position: fixed; top: 0; left: 0; height: 2px; width: 0%; background: var(--brand); z-index: 90; transition: width 80ms linear; }
  .topbar { position: sticky; top: 0; z-index: 60; background: var(--parchment); border-bottom: 1px solid var(--border); }
  .topbar-inner { max-width: 1080px; margin: 0 auto; padding: 12px 28px; display: flex; align-items: center; justify-content: space-between; gap: 16px; flex-wrap: wrap; }
  .brand-mark { font-family: var(--serif); font-size: 14px; font-weight: 500; color: var(--near-black); letter-spacing: 0.6px; white-space: nowrap; }
  .brand-mark span { color: var(--brand); margin-right: 6px; }

  .nav-tabs { display: flex; align-items: center; gap: 4px; flex-wrap: wrap; }
  .nav-tab { appearance: none; border: none; background: transparent; color: var(--stone); font-family: var(--serif); font-size: 14px; font-weight: 400; padding: 6px 12px; border-radius: 4px; cursor: pointer; letter-spacing: 0.3px; transition: color 150ms ease, background 150ms ease; }
  .nav-tab:hover { color: var(--near-black); background: var(--ivory); }
  .nav-tab[aria-selected="true"] { background: var(--tag-bg); color: var(--brand); font-weight: 500; }

  .page { max-width: 1080px; margin: 0 auto; padding: 56px 28px 96px; }
  .masthead { max-width: 780px; padding-bottom: 36px; border-bottom: 1px solid var(--border); margin-bottom: 44px; }
  .eyebrow { font-family: var(--latin-ui); font-size: 12px; font-weight: 500; letter-spacing: 1.2px; text-transform: uppercase; color: var(--brand); margin-bottom: 16px; }
  .masthead h1 { font-family: var(--serif); font-size: clamp(23px, 5.6vw, 42px); font-weight: 500; line-height: 1.18; letter-spacing: 0.2px; color: var(--near-black); margin-bottom: 16px; }
  .masthead-sub { font-size: 17px; line-height: 1.58; color: var(--olive); margin-bottom: 28px; }

  .metrics { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 20px; padding: 20px 0 4px; border-top: 1px solid var(--border-soft); }
  .metric { display: flex; flex-direction: column; gap: 4px; }
  .metric-value { font-family: var(--serif); font-size: 22px; font-weight: 500; color: var(--brand); font-variant-numeric: tabular-nums; line-height: 1.2; }
  .metric-label { font-size: 13px; color: var(--stone); line-height: 1.4; }

  .reading-grid { display: grid; grid-template-columns: minmax(0, 740px) 220px; gap: 64px; align-items: start; }
  .reading-grid > main { min-width: 0; max-width: 100%; }
  .reading-grid.wide-mode { grid-template-columns: minmax(0, 1fr); max-width: 980px; }

  .toc-rail {
    position: sticky;
    top: 76px;
    max-height: calc(100vh - 96px);
    max-height: calc(100dvh - 96px);
    overflow-y: auto;
    overscroll-behavior: contain;
    padding: 2px 8px 28px 16px;
    border-left: 1px solid var(--border);
    scrollbar-width: thin;
    scrollbar-color: var(--line) transparent;
  }
  .toc-rail::-webkit-scrollbar { width: 4px; }
  .toc-rail::-webkit-scrollbar-thumb { background: var(--line); border-radius: 999px; }
  .toc-rail::-webkit-scrollbar-track { background: transparent; }
  .reading-grid.wide-mode .toc-rail { display: none; }
  .toc-heading { font-family: var(--latin-ui); font-size: 12px; font-weight: 500; letter-spacing: 0.8px; color: var(--stone); margin-bottom: 12px; }
  .toc-list { list-style: none; display: flex; flex-direction: column; gap: 6px; }
  .toc-list a { display: block; font-size: 13px; line-height: 1.45; color: var(--stone); text-decoration: none; padding: 2px 0; transition: color 150ms ease; }
  .toc-list a.lvl-3 { padding-left: 12px; font-size: 12.5px; }
  .toc-list a:hover { color: var(--near-black); }
  .toc-list a.active { color: var(--brand); font-weight: 500; }

  .mobile-toc { display: none; margin-bottom: 24px; }
  .mobile-toc details { background: var(--ivory); border-radius: 6px; padding: 12px 16px; }
  .mobile-toc .toc-list { max-height: 55vh; overflow-y: auto; overscroll-behavior: contain; padding-right: 4px; }
  .mobile-toc summary { cursor: pointer; font-size: 14px; font-weight: 500; color: var(--brand); }

  .doc-panel { display: none; min-width: 0; max-width: 100%; overflow-wrap: break-word; }
  .doc-panel.active { display: block; }
  .chapter-eyebrow { font-family: var(--latin-ui); font-size: 12px; font-weight: 500; letter-spacing: 1px; text-transform: uppercase; color: var(--brand); margin-bottom: 8px; }
  .panel-title { font-size: clamp(21px, 5vw, 28px); font-weight: 500; line-height: 1.25; color: var(--near-black); margin-bottom: 14px; }
  .tip-bar { background: var(--ivory); border-radius: 4px; padding: 12px 16px; margin-bottom: 28px; font-size: 14px; color: var(--olive); line-height: 1.55; }
  .tip-bar .hl { color: var(--brand); font-weight: 500; }

  .prose h2 { font-size: 22px; font-weight: 500; line-height: 1.28; color: var(--near-black); margin: 40px 0 14px; scroll-margin-top: 84px; }
  .prose h3 { font-size: 18px; font-weight: 500; line-height: 1.35; color: var(--dark-warm); margin: 28px 0 10px; scroll-margin-top: 84px; }
  .prose h4 { font-size: 16px; font-weight: 500; line-height: 1.4; color: var(--dark-warm); margin: 20px 0 8px; }
  .prose p { margin: 0 0 16px; color: var(--near-black); line-height: 1.68; }
  .prose strong { font-weight: 500; color: var(--near-black); }
  .prose .hl { color: var(--brand); font-weight: 500; }
  .prose .note-muted { color: var(--stone); font-size: 14.5px; }
  .prose ul, .prose ol { margin: 10px 0 18px; padding-left: 24px; }
  .prose li { margin-bottom: 10px; line-height: 1.65; }
  .prose ul li::marker { color: var(--brand); }
  .prose ol li::marker { color: var(--brand); font-weight: 500; }
  .prose li ul, .prose li ol { margin: 8px 0 4px; }
  .prose a { color: var(--brand); text-decoration: none; border-bottom: 1px solid var(--border-soft); transition: border-color 150ms ease, color 150ms ease; }
  .prose a:hover { color: var(--brand-light); border-bottom-color: var(--brand-light); }

  .callout { background: var(--ivory); border-radius: 4px; padding: 16px 20px; margin: 20px 0 24px; color: var(--dark-warm); font-size: 15px; line-height: 1.65; }
  code { font-family: var(--mono); font-size: 13.5px; background: var(--inline-code-bg); color: var(--dark-warm); padding: 1px 6px; border-radius: 3px; }
  pre { font-family: var(--mono); font-size: 13.5px; line-height: 1.6; background: var(--ivory); color: var(--near-black); padding: 16px 20px; border-radius: 4px; margin: 18px 0 22px; overflow-x: auto; white-space: pre-wrap; }
  pre code { background: transparent; padding: 0; font-size: inherit; }
  .tag { display: inline-block; background: var(--tag-bg); color: var(--brand); font-family: var(--serif); font-size: 12.5px; font-weight: 500; padding: 1px 7px; border-radius: 3px; letter-spacing: 0.2px; vertical-align: baseline; }
  .rule { border: 0; border-top: 1px solid var(--border); margin: 36px 0; }

  .table-wrap { width: 100%; max-width: 100%; overflow-x: auto; margin: 20px 0 28px; -webkit-overflow-scrolling: touch; }
  table.kami-table { width: 100%; border-collapse: collapse; font-size: 14.5px; line-height: 1.55; min-width: 560px; }
  table.kami-table th { text-align: left; font-weight: 500; color: var(--dark-warm); background: transparent; padding: 10px 12px 10px 0; border-bottom: 1px solid var(--line); white-space: nowrap; }
  table.kami-table td { padding: 11px 12px 11px 0; border-bottom: 0.5px solid var(--border); vertical-align: top; color: var(--near-black); }
  table.kami-table tbody tr:last-child td { border-bottom: 1px solid var(--border); }

  .term-ref { appearance: none; border: 0; background: transparent; font: inherit; color: var(--brand); padding: 0 1px; cursor: pointer; border-bottom: 1px dotted var(--brand-light); display: inline; text-align: inherit; transition: background 140ms ease; }
  .term-ref:hover, .term-ref:focus-visible { background: var(--brand-tint); outline: none; }

  .glossary-controls { display: flex; align-items: center; justify-content: space-between; gap: 14px; flex-wrap: wrap; margin: 20px 0 28px; padding-bottom: 16px; border-bottom: 1px solid var(--border); }
  .search-input { flex: 1 1 260px; max-width: 380px; background: var(--ivory); border: 1px solid var(--border); border-radius: 4px; padding: 9px 14px; font-family: var(--serif); font-size: 14.5px; color: var(--near-black); }
  .search-input:focus { outline: none; border-color: var(--brand); }
  .filter-group { display: flex; gap: 6px; flex-wrap: wrap; }
  .filter-btn { appearance: none; border: 1px solid var(--border); background: var(--ivory); color: var(--olive); font-family: var(--serif); font-size: 13.5px; font-weight: 400; padding: 6px 12px; border-radius: 4px; cursor: pointer; transition: background 140ms ease, color 140ms ease, border-color 140ms ease; }
  .filter-btn:hover { color: var(--near-black); border-color: var(--line); }
  .filter-btn.active { background: var(--brand); border-color: var(--brand); color: var(--ivory); font-weight: 500; }
  .gloss-section.hidden, .gloss-row.hidden { display: none; }
  .gloss-key { width: 170px; white-space: nowrap; }
  .gloss-zh { width: 210px; color: var(--dark-warm); font-weight: 500; }
  .alias-note { display: block; font-size: 12px; color: var(--stone); font-weight: 400; white-space: normal; margin-top: 2px; }
  .empty-state { display: none; padding: 28px 0; color: var(--stone); font-size: 15px; }

  .popover-backdrop { display: none; position: fixed; inset: 0; z-index: 95; }
  .popover-backdrop.open { display: block; }
  .term-popover { display: none; position: fixed; z-index: 100; width: min(380px, calc(100vw - 32px)); background: var(--ivory); border: 1px solid var(--line); border-radius: 6px; padding: 18px 20px; color: var(--near-black); }
  .term-popover.open { display: block; }
  .pop-top { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 8px; }
  .pop-close { appearance: none; border: 0; background: transparent; color: var(--stone); font-size: 18px; line-height: 1; cursor: pointer; padding: 2px 6px; }
  .pop-close:hover { color: var(--near-black); }
  .pop-title { font-size: 18px; font-weight: 500; color: var(--near-black); margin-bottom: 4px; }
  .pop-zh { font-size: 14px; font-weight: 500; color: var(--brand); margin-bottom: 10px; }
  .pop-desc { font-size: 14.5px; line-height: 1.6; color: var(--dark-warm); margin-bottom: 12px; }
  .pop-footer { padding-top: 10px; border-top: 0.5px solid var(--border); display: flex; justify-content: flex-end; }
  .pop-link { appearance: none; border: 0; background: transparent; font-family: var(--serif); font-size: 13px; color: var(--brand); cursor: pointer; padding: 0; }
  .pop-link:hover { color: var(--brand-light); }

  .back-top { position: fixed; right: 24px; bottom: 24px; z-index: 50; appearance: none; border: 1px solid var(--line); background: var(--ivory); color: var(--brand); font-family: var(--serif); font-size: 13px; font-weight: 500; padding: 7px 14px; border-radius: 999px; cursor: pointer; opacity: 0; pointer-events: none; transition: opacity 180ms ease; }
  .back-top.show { opacity: 1; pointer-events: auto; }

  .footer { max-width: 1080px; margin: 0 auto; padding: 28px 28px 56px; border-top: 1px solid var(--border); font-size: 13px; color: var(--stone); display: flex; justify-content: space-between; gap: 12px; flex-wrap: wrap; }

  @media (max-width: 960px) {
    .reading-grid { grid-template-columns: minmax(0, 1fr); gap: 24px; }
    .toc-rail { display: none; }
    .mobile-toc { display: block; }
    .metrics { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .page { padding: 36px 20px 72px; }
    .topbar-inner { padding: 10px 18px; }
    .gloss-key { white-space: normal; width: 120px; }
  }
  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after { transition: none !important; scroll-behavior: auto !important; }
  }
</style>
</head>
<body>
<div class="progress-line" id="progressLine" aria-hidden="true"></div>

<header class="topbar">
  <div class="topbar-inner">
    <div class="brand-mark"><span>紙</span>${escapeHtml(manifest.brandMark || "观点调研")}</div>
    <nav class="nav-tabs" role="tablist" aria-label="文档章节切换">
      ${navButtons.join("\n      ")}
    </nav>
  </div>
</header>

<div class="page">
  <section class="masthead">
    <div class="eyebrow">${escapeHtml(manifest.eyebrow || "")}</div>
    <h1>${headlineHtml}</h1>
    <p class="masthead-sub">${escapeHtml(manifest.subtitle || "")}</p>
    <div class="metrics">
      ${metricsHtml}
    </div>
  </section>

  <div class="reading-grid" id="readingGrid">
    <main>
      <div class="mobile-toc" id="mobileTocWrap">
        <details id="mobileTocDetails">
          <summary>展开本篇目录</summary>
          <ul class="toc-list" id="mobileToc" style="margin-top:12px;"></ul>
        </details>
      </div>
      ${panels.join("\n")}
    </main>

    <aside class="toc-rail" aria-label="本篇目录">
      <div class="toc-heading">本篇目录</div>
      <ul class="toc-list" id="desktopToc"></ul>
    </aside>
  </div>
</div>

<div class="popover-backdrop" id="popBackdrop"></div>
<div class="term-popover" id="termPopover" role="dialog" aria-modal="false" aria-labelledby="popTitle">
  <div class="pop-top">
    <span class="tag" id="popCat"></span>
    <button type="button" class="pop-close" id="popClose" aria-label="关闭解释">×</button>
  </div>
  <div class="pop-title" id="popTitle"></div>
  <div class="pop-zh" id="popZh"></div>
  <div class="pop-desc" id="popDesc"></div>
  <div class="pop-footer">
    <button type="button" class="pop-link" id="popGoGlossary">去词汇图鉴查看全部 ${glossaryItems.length} 条 →</button>
  </div>
</div>

<button type="button" class="back-top" id="backTop" aria-label="返回顶部">↑ 返回顶部</button>

<footer class="footer">
  <span>${escapeHtml(manifest.footerLeft || "紙 · Kami 排版规范")}</span>
  <span>${escapeHtml(manifest.footerRight || "")}</span>
</footer>

<script>
const TOC_DATA = ${JSON.stringify(tocData)};
const GLOSSARY_MAP = ${JSON.stringify(glossaryByKey)};
const WIDE_TABS = new Set(${JSON.stringify(wideTabs)});
let activeTab = ${JSON.stringify(tabs[0].key)};
let headingObserver = null;

function renderToc(tabKey) {
  const items = TOC_DATA[tabKey] || [];
  const markup = items.map(it =>
    \`<li><a href="#\${it.id}" class="lvl-\${it.level}" data-target="\${it.id}">\${it.text}</a></li>\`
  ).join("");
  document.getElementById("desktopToc").innerHTML = markup;
  document.getElementById("mobileToc").innerHTML = markup;
  document.querySelectorAll("#mobileToc a").forEach(a => {
    a.addEventListener("click", () => {
      const d = document.getElementById("mobileTocDetails");
      if (d) d.open = false;
    });
  });
  observeHeadings(tabKey);
}

function observeHeadings(tabKey) {
  if (headingObserver) headingObserver.disconnect();
  const panel = document.getElementById("panel-" + tabKey);
  if (!panel) return;
  const headings = panel.querySelectorAll("h2[id], h3[id], section[id]");
  const links = () => document.querySelectorAll("#desktopToc a");
  headingObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const id = entry.target.id;
        let activeEl = null;
        links().forEach(a => {
          const isAct = a.dataset.target === id;
          a.classList.toggle("active", isAct);
          if (isAct) activeEl = a;
        });
        const rail = document.querySelector(".toc-rail");
        if (activeEl && rail && rail.scrollHeight > rail.clientHeight) {
          const top = activeEl.offsetTop - rail.offsetTop;
          const bottom = top + activeEl.offsetHeight;
          if (top < rail.scrollTop + 24) rail.scrollTo({ top: Math.max(0, top - 32), behavior: "smooth" });
          else if (bottom > rail.scrollTop + rail.clientHeight - 24) rail.scrollTo({ top: bottom - rail.clientHeight + 36, behavior: "smooth" });
        }
      }
    });
  }, { rootMargin: "-88px 0px -70% 0px", threshold: 0 });
  headings.forEach(h => headingObserver.observe(h));
}

function switchTab(tabKey, scrollTop = true) {
  closePopover();
  activeTab = tabKey;
  document.querySelectorAll(".nav-tab").forEach(b => b.setAttribute("aria-selected", String(b.dataset.tab === tabKey)));
  document.querySelectorAll(".doc-panel").forEach(p => p.classList.toggle("active", p.id === "panel-" + tabKey));
  document.getElementById("readingGrid").classList.toggle("wide-mode", WIDE_TABS.has(tabKey));
  renderToc(tabKey);
  const railEl = document.querySelector(".toc-rail");
  if (railEl) railEl.scrollTop = 0;
  if (scrollTop) window.scrollTo({ top: 0, behavior: "smooth" });
}

document.querySelectorAll(".nav-tab").forEach(btn => btn.addEventListener("click", () => switchTab(btn.dataset.tab, true)));
document.addEventListener("click", (e) => {
  const jump = e.target.closest(".tab-jump");
  if (jump) { e.preventDefault(); switchTab(jump.dataset.jump, true); return; }
  const termBtn = e.target.closest(".term-ref");
  if (termBtn) { e.stopPropagation(); openPopover(termBtn.dataset.term, termBtn); }
});

const popover = document.getElementById("termPopover");
const backdrop = document.getElementById("popBackdrop");
function openPopover(termKey, anchorEl) {
  const data = GLOSSARY_MAP[termKey];
  if (!data) return;
  document.getElementById("popCat").textContent = data.catLabel || "";
  document.getElementById("popTitle").textContent = data.key;
  document.getElementById("popZh").textContent = data.zh;
  document.getElementById("popDesc").textContent = data.brief;
  popover.classList.add("open");
  backdrop.classList.add("open");
  const rect = anchorEl.getBoundingClientRect();
  const popRect = popover.getBoundingClientRect();
  const margin = 14;
  let top = rect.bottom + 8;
  if (top + popRect.height > window.innerHeight - margin) top = Math.max(margin, rect.top - popRect.height - 8);
  let left = rect.left;
  if (left + popRect.width > window.innerWidth - margin) left = window.innerWidth - popRect.width - margin;
  popover.style.top = top + "px";
  popover.style.left = Math.max(margin, left) + "px";
}
function closePopover() { popover.classList.remove("open"); backdrop.classList.remove("open"); }
document.getElementById("popClose").addEventListener("click", closePopover);
backdrop.addEventListener("click", closePopover);
document.addEventListener("keydown", (e) => { if (e.key === "Escape") closePopover(); });
document.getElementById("popGoGlossary").addEventListener("click", () => {
  const q = document.getElementById("popTitle").textContent;
  const hasGlossary = !!document.getElementById("panel-glossary");
  if (!hasGlossary) { closePopover(); return; }
  switchTab("glossary", true);
  const input = document.getElementById("glossarySearch");
  if (input) { input.value = q; filterGlossary(); }
});

let currentGlossCat = "all";
function filterGlossary() {
  const input = document.getElementById("glossarySearch");
  const q = (input?.value || "").trim().toLowerCase();
  let visibleCount = 0;
  document.querySelectorAll(".gloss-section").forEach(sec => {
    const catMatch = currentGlossCat === "all" || currentGlossCat === sec.dataset.sec;
    let secVisible = 0;
    sec.querySelectorAll(".gloss-row").forEach(row => {
      const hit = catMatch && (!q || row.dataset.search.includes(q));
      row.classList.toggle("hidden", !hit);
      if (hit) { secVisible++; visibleCount++; }
    });
    sec.classList.toggle("hidden", secVisible === 0);
  });
  const empty = document.getElementById("glossaryEmpty");
  if (empty) empty.style.display = visibleCount === 0 ? "block" : "none";
}
document.getElementById("glossarySearch")?.addEventListener("input", filterGlossary);
document.querySelectorAll("#glossaryFilters .filter-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    currentGlossCat = btn.dataset.cat;
    document.querySelectorAll("#glossaryFilters .filter-btn").forEach(b => b.classList.toggle("active", b === btn));
    filterGlossary();
  });
});

const progressLine = document.getElementById("progressLine");
const backTop = document.getElementById("backTop");
window.addEventListener("scroll", () => {
  const h = document.documentElement.scrollHeight - window.innerHeight;
  const pct = h > 0 ? Math.min(100, Math.max(0, (window.scrollY / h) * 100)) : 0;
  progressLine.style.width = pct + "%";
  backTop.classList.toggle("show", window.scrollY > 420);
}, { passive: true });
backTop.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));

renderToc(activeTab);
</script>
</body>
</html>
`;

  // Hygiene & Kami invariants
  for (const forbidden of ["/Users/", "/Volumes/", "/tmp/"]) {
    if (htmlDoc.includes(forbidden)) throw new Error(`Local path leak detected: ${forbidden}`);
  }
  if (htmlDoc.includes("rgba(")) throw new Error("Kami invariant violated: rgba() found");
  if (htmlDoc.includes("font-weight: 700") || htmlDoc.includes("font-weight: 600")) {
    throw new Error("Kami invariant violated: bold 600/700 found");
  }
  if (htmlDoc.includes("font-style: italic")) throw new Error("Kami invariant violated: italic found");
  if (JSON.stringify(tocData).includes("transcripts/")) throw new Error("Raw transcript link leaked into TOC");

  const absOut = path.resolve(outputPath);
  fs.mkdirSync(path.dirname(absOut), { recursive: true });
  fs.writeFileSync(absOut, htmlDoc, "utf8");

  const inlineTerms = (htmlDoc.match(/class="term-ref"/g) || []).length;
  return {
    outputPath: absOut,
    bytes: Buffer.byteLength(htmlDoc, "utf8"),
    glossaryCount: glossaryItems.length,
    inlineTerms,
    tabs: tabs.map((t) => ({ key: t.key, tocItems: (tocData[t.key] || []).length })),
  };
}

function parseArgs(argv) {
  const args = {};
  for (let i = 2; i < argv.length; i++) {
    if (argv[i] === "--input" && argv[i + 1]) args.inputDir = argv[++i];
    else if (argv[i] === "--output" && argv[i + 1]) args.outputPath = argv[++i];
  }
  return args;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { inputDir, outputPath } = parseArgs(process.argv);
  if (!inputDir || !outputPath) {
    console.error("Usage: node build-report.mjs --input <RESEARCH_DIR> --output <OUT_HTML>");
    process.exit(1);
  }
  const summary = buildReport({ inputDir, outputPath });
  console.log(JSON.stringify(summary, null, 2));
}
