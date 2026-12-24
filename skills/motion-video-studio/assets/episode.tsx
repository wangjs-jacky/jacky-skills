import React from 'react';
import type { AssetReference, InstanceReference } from '@motionharness/sdk';
type CardItem = {
  image: AssetReference<'image'>;
  label?: string;
};
type Shot = {
  id: string;
  title: string;
  text: string;
  kind: string;
  step?: string;
  badge?: string;
  showTitle?: boolean;
  labels?: string[];
  result?: string;
  leftTitle?: string;
  leftLabel?: string;
  leftItems?: string[];
  rightTitle?: string;
  rightSub?: string;
  rightItems?: string[];
  symbol?: string;
  lines?: string[];
  heroText?: string;
  heroSub?: string;
  crossText?: string;
  punchText?: string;
  beats?: string[];
  leftValue?: number;
  leftNote?: string;
  rightValue?: number;
  rightNote?: string;
  waveMode?: string;
  gates?: Array<{ num: string; title: string; desc?: string }>;
  fullBleed?: boolean;
  callout?: string;
  focusX?: number;
  focusY?: number;
  zoom?: number;
  aspect?: number;
  backdrop?: string;
  cornerAvatar?: boolean;
  duration: number;
  start: number;
  audioSeconds: number;
  visual: AssetReference<'image' | 'video'> | null;
  items?: CardItem[];
  sound: AssetReference<'audio'>;
};
import { defineComponent, defineComposition, defineAudioComponent, field, Instance, Layer, Image, Video, useTime, basicTransformParameters, basicTransformValue } from '@motionharness/sdk';
import './episode.css';
// The builder adds static project-local media imports here.
/* MEDIA_IMPORTS */
const clamp = (value: number) => Math.min(1, Math.max(0, value));
const easeOutCubic = (t: number) => 1 - Math.pow(1 - clamp(t), 3);
const easeInOutCubic = (t: number) => {
  const x = clamp(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};
const easeOutBack = (t: number) => {
  const x = clamp(t);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};
const phase = (p: number, a: number, b: number) => clamp((p - a) / Math.max(1e-4, b - a));

function pickCaptionChunk(fullText: string, progress: number): string {
  const clean = fullText.trim();
  if (clean.length <= 22) return clean;
  const raw = clean.split(/[，。？！：；、,?!;]+|——+/).map((s) => s.trim()).filter(Boolean);
  if (raw.length <= 1) return clean;
  const chunks: string[] = [];
  for (const part of raw) {
    if (chunks.length && (chunks[chunks.length - 1].length <= 6 || (part.length <= 6 && chunks[chunks.length - 1].length + part.length + 1 <= 22))) {
      chunks[chunks.length - 1] += '，' + part;
    } else {
      chunks.push(part);
    }
  }
  const total = chunks.reduce((acc, c) => acc + c.length, 0) || 1;
  const target = clamp(progress) * total;
  let seen = 0;
  for (const c of chunks) {
    seen += c.length;
    if (target <= seen) return c;
  }
  return chunks[chunks.length - 1];
}

function StageBackdrop({ mode, text, time }: { mode: string; text: string; time: number }) {
  const effective = mode || (text ? 'diagonal-watermark' : 'studio-blueprint');
  if (effective === 'studio-blueprint') {
    const gx = (time * 12) % 44;
    const gy = (time * 8) % 44;
    const orb1x = 18 + Math.sin(time * 0.6) * 4;
    const orb2x = 80 + Math.cos(time * 0.5) * 4;
    return <div className="bg-stage bg-blueprint" aria-hidden="true">
      <div className="bg-grid" style={{ backgroundPosition: `${gx.toFixed(1)}px ${gy.toFixed(1)}px` }} />
      <div className="bg-orb orb-a" style={{ left: orb1x.toFixed(1) + '%' }} />
      <div className="bg-orb orb-b" style={{ left: orb2x.toFixed(1) + '%' }} />
    </div>;
  }
  if (effective === 'focus-theater') {
    const pulse = 1 + Math.sin(time * 1.4) * 0.04;
    return <div className="bg-stage bg-theater" aria-hidden="true">
      <div className="bg-spotlight" style={{ transform: `translate(-50%,-50%) scale(${pulse.toFixed(3)})` }} />
    </div>;
  }
  if (effective === 'warm-editorial') {
    const shift = (time * 32) % 160;
    return <div className="bg-stage bg-editorial" aria-hidden="true">
      <svg className="bg-wave-svg" viewBox="0 0 1440 720" preserveAspectRatio="none" style={{ transform: `translateX(${(-shift).toFixed(1)}px)` }}>
        <path d="M 0 120 Q 180 80 360 120 T 720 120 T 1080 120 T 1440 120" fill="none" stroke="#8ab89f" strokeWidth="2.5" opacity="0.28" />
        <path d="M 0 610 Q 180 570 360 610 T 720 610 T 1080 610 T 1440 610" fill="none" stroke="#d49b6a" strokeWidth="2.5" opacity="0.24" />
      </svg>
    </div>;
  }
  if (!text) return null;
  const dx = -((time * 24) % 184);
  const dy = -((time * 10) % 76);
  const rows = Array.from({ length: 18 }, (_, r) => r);
  const line = Array.from({ length: 14 }, () => text).join('    ');
  return <div className="wm-wall wm-diagonal" aria-hidden="true">
    <div className="wm-inner" style={{ transform: `rotate(-16deg) translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)` }}>
      {rows.map((r) => <div key={r} className="wm-row" style={{ marginLeft: r % 2 ? '-92px' : '0px' }}>{line}</div>)}
    </div>
  </div>;
}

function LiveAvatar({ avatar, time }: { avatar: AssetReference<'image'>; time: number }) {
  const bounce = Math.sin(time * 9.5);
  const tilt = Math.sin(time * 4.6) * 3.0;
  const w1 = 0.55 + 0.45 * Math.abs(Math.sin(time * 13));
  const w2 = 0.55 + 0.45 * Math.abs(Math.sin(time * 13 + 1.1));
  const w3 = 0.55 + 0.45 * Math.abs(Math.sin(time * 13 + 2.2));
  return <div className="live-avatar">
    <div className="live-avatar-head" style={{ transform: `translateY(${(bounce * 3.8).toFixed(1)}px) rotate(${tilt.toFixed(1)}deg) scale(${(1 + Math.abs(bounce) * 0.032).toFixed(3)})` }}>
      <Image asset={avatar} />
    </div>
    <svg className="live-waves" viewBox="0 0 36 74" aria-hidden="true">
      <line x1="6" y1="22" x2="26" y2="10" stroke="#57c878" strokeWidth="5.5" strokeLinecap="round" style={{ opacity: w1, transform: `scaleX(${(0.75 + 0.3 * w1).toFixed(2)})`, transformOrigin: '6px 22px' }} />
      <line x1="8" y1="38" x2="31" y2="38" stroke="#57c878" strokeWidth="5.5" strokeLinecap="round" style={{ opacity: w2, transform: `scaleX(${(0.75 + 0.3 * w2).toFixed(2)})`, transformOrigin: '8px 38px' }} />
      <line x1="6" y1="54" x2="26" y2="66" stroke="#57c878" strokeWidth="5.5" strokeLinecap="round" style={{ opacity: w3, transform: `scaleX(${(0.75 + 0.3 * w3).toFixed(2)})`, transformOrigin: '6px 54px' }} />
    </svg>
  </div>;
}

function Flow({ labels, result, progress }: { labels: string[]; result: string; progress: number }) {
  const focus = easeOutBack(phase(progress, 0.32, 0.54));
  return <div className="flow-diagram">
    <svg viewBox="0 0 1160 330" aria-hidden="true">{labels.map((_, i) => {
      const y = (i + 0.5) * 330 / labels.length;
      const path = 'M 315 ' + y + ' C 560 ' + y + ', 575 165, 815 165';
      return <path key={i} d={path} pathLength="1" fill="none" stroke="#27766c" strokeWidth="4.5"
        strokeDasharray="1" strokeDashoffset={1 - easeOutCubic(phase(progress, 0.06 + i * 0.07, 0.36 + i * 0.07))} />;
    })}</svg>
    {labels.map((label, i) => <div className="input" key={i} style={{ top: ((i + 0.5) * 100 / labels.length) + '%', opacity: easeOutCubic(phase(progress, i * 0.06, 0.16 + i * 0.06)) }}>{label}</div>)}
    <div className="output" style={{ opacity: clamp(focus), transform: `translate(0,-50%) scale(${(0.86 + 0.14 * focus).toFixed(3)})` }}>{result}</div>
  </div>;
}

function Compare({ s, progress }: { s: Shot; progress: number }) {
  const pL = easeOutBack(phase(progress, 0.02, 0.24));
  const pS = easeOutBack(phase(progress, 0.18, 0.36));
  const pR = easeOutBack(phase(progress, 0.28, 0.50));
  return <div className="compare-grid">
    <div className="compare-card left" style={{ opacity: clamp(pL), transform: `translateY(${((1 - pL) * 20).toFixed(1)}px)` }}>
      <h2>{s.leftTitle ?? '推荐做法'}</h2>
      <ul>{(s.leftItems ?? []).map((it, i) => <li key={i}>{it}</li>)}</ul>
    </div>
    <div className="compare-sym" style={{ opacity: clamp(pS), transform: `scale(${(0.65 + 0.35 * pS).toFixed(3)})` }}>{s.symbol ?? '≠'}</div>
    <div className="compare-card right" style={{ opacity: clamp(pR), transform: `translateY(${((1 - pR) * 20).toFixed(1)}px)` }}>
      <h2>{s.rightTitle ?? '常见误区'}</h2>
      <ul>{(s.rightItems ?? []).map((it, i) => <li key={i}>{it}</li>)}</ul>
    </div>
  </div>;
}

function PromptCard({ s, progress }: { s: Shot; progress: number }) {
  const list = s.lines ?? [];
  const activeIdx = list.length ? Math.min(list.length - 1, Math.floor(progress * list.length)) : -1;
  return <div className="prompt-window" style={{ opacity: easeOutCubic(phase(progress, 0, 0.16)), transform: `translateY(${((1 - easeOutCubic(phase(progress, 0, 0.2))) * 18).toFixed(1)}px)` }}>
    <div className="prompt-head">
      <div className="prompt-dots"><i /><i /><i /></div>
      {s.badge ? <span className="prompt-badge">{s.badge}</span> : null}
    </div>
    <div className="prompt-lines">
      {list.map((line, i) => <div key={i} className={'prompt-line' + (i === activeIdx ? ' active' : '')}
        style={{ opacity: easeOutCubic(phase(progress, i * 0.08, 0.2 + i * 0.08)) }}>{line}</div>)}
    </div>
  </div>;
}

function ScrollDoc({ s, progress }: { s: Shot; progress: number }) {
  const list = s.lines ?? [];
  const enter = easeOutBack(phase(progress, 0.0, 0.20));
  const scrollAmt = easeInOutCubic(phase(progress, 0.18, 0.92));
  const maxScroll = Math.max(0, list.length * 54 - 230);
  const activeIdx = list.length ? Math.min(list.length - 1, Math.floor(phase(progress, 0.12, 0.95) * list.length)) : -1;
  return <div className="scroll-doc-stage">
    <div className="scroll-doc-card" style={{ opacity: clamp(enter), transform: `translateY(${((1 - enter) * 28).toFixed(1)}px) scale(${(0.94 + 0.06 * enter).toFixed(3)})` }}>
      <div className="scroll-doc-top">
        <span className="scroll-doc-title">{s.title}</span>
        {s.badge ? <span className="scroll-doc-badge">{s.badge}</span> : null}
      </div>
      <div className="scroll-doc-viewport">
        <div className="scroll-doc-body" style={{ transform: `translateY(${(-scrollAmt * maxScroll).toFixed(1)}px)` }}>
          {list.map((line, i) => <div key={i} className={'scroll-doc-line' + (i === activeIdx ? ' active' : '')}>{line}</div>)}
        </div>
      </div>
    </div>
  </div>;
}

function CardReject({ s, progress, time }: { s: Shot; progress: number; time: number }) {
  const list = s.labels ?? ['萌宠', '怪兽', '拟人化'];
  const n = list.length || 1;
  return <div className="reject-stage">
    <div className="reject-row">
      {list.map((label, i) => {
        const pop = easeOutBack(phase(progress, i * 0.07, 0.22 + i * 0.07));
        const rejectStart = 0.28 + (i / n) * 0.44;
        const rejectEnd = rejectStart + 0.16;
        const slash = easeOutCubic(phase(progress, rejectStart, rejectEnd));
        const shakeWindow = progress > rejectStart && progress < rejectEnd + 0.06 ? Math.sin(time * 58) * (1 - phase(progress, rejectStart, rejectEnd + 0.06)) * 7 : 0;
        const scale = (0.84 + 0.16 * pop) * (1 - 0.05 * slash);
        return <div key={i} className={'reject-card' + (slash > 0.35 ? ' rejected' : '')}
          style={{ opacity: clamp(pop), transform: `translate(${shakeWindow.toFixed(1)}px, ${((1 - pop) * 24).toFixed(1)}px) scale(${scale.toFixed(3)})` }}>
          <span className="reject-label">{label}</span>
          {slash > 0 ? <svg className="reject-slash" viewBox="0 0 240 150" aria-hidden="true">
            <path d="M 32 122 L 208 28" pathLength="1" fill="none" stroke="#e0463a" strokeWidth="11" strokeLinecap="round" strokeDasharray="1" strokeDashoffset={1 - slash} />
            <path d="M 46 28 L 194 122" pathLength="1" fill="none" stroke="#e0463a" strokeWidth="11" strokeLinecap="round" strokeDasharray="1" strokeDashoffset={1 - phase(slash, 0.35, 1)} />
          </svg> : null}
        </div>;
      })}
    </div>
  </div>;
}

function HeroEquation({ s, visual, progress }: { s: Shot; visual: AssetReference<'image' | 'video'>; progress: number }) {
  const pop = easeOutBack(phase(progress, 0.0, 0.20));
  const shift = easeInOutCubic(phase(progress, 0.22, 0.44));
  const eqPop = easeOutBack(phase(progress, 0.38, 0.58));
  const subPop = easeOutCubic(phase(progress, 0.56, 0.74));
  // Card starts centered (translateX(210px)) and slides cleanly to left slot (translateX(0px))
  const cardX = (1 - shift) * 205;
  return <div className="eq-stage">
    <div className="eq-left" style={{ opacity: clamp(pop), transform: `translateX(${cardX.toFixed(1)}px) scale(${(0.88 + 0.12 * pop).toFixed(3)})` }}>
      <div className="white-card hero-card">
        <Image asset={visual as AssetReference<'image'>} />
      </div>
      {s.leftLabel ? <div className="card-pill">{s.leftLabel}</div> : null}
    </div>
    <div className="eq-right" style={{ opacity: clamp(eqPop), transform: `translateX(${((1 - eqPop) * 32).toFixed(1)}px) scale(${(0.9 + 0.1 * eqPop).toFixed(3)})` }}>
      <div className="eq-main">
        <span className="eq-sym">{s.symbol ?? '≠'}</span>
        <span className="eq-title">{s.rightTitle ?? '品牌 IP'}</span>
      </div>
      {s.rightSub ? <div className="eq-sub" style={{ opacity: subPop, transform: `translateY(${((1 - subPop) * 14).toFixed(1)}px)` }}>
        <span>{s.rightSub}</span>
        <i className="eq-underline" style={{ transform: `scaleX(${subPop.toFixed(3)})` }} />
      </div> : null}
    </div>
  </div>;
}

function CardFan({ s, progress }: { s: Shot; progress: number }) {
  const items = s.items ?? [];
  const n = items.length;
  const fan = easeInOutCubic(phase(progress, 0.14, 0.50));
  const textPop = easeOutBack(phase(progress, 0.52, 0.74));
  const hasHeroText = Boolean(s.heroText);
  if (n >= 5) {
    const cols = n === 5 ? 5 : 3;
    const isRow5 = n === 5;
    return <div className={'fan-stage fan-grid-mode' + (hasHeroText ? ' with-hero-text' : '')}>
      <div className={'fan-grid ' + (isRow5 ? 'cols-5' : 'cols-3')}>
        {items.map((item, i) => {
          const pop = easeOutBack(phase(progress, i * 0.06, 0.24 + i * 0.06));
          return <div key={i} className="fan-grid-item" style={{
            opacity: clamp(pop),
            transform: `translateY(${((1 - pop) * 24).toFixed(1)}px) scale(${(0.86 + 0.14 * pop).toFixed(3)})`,
          }}>
            <div className={'white-card ' + (isRow5 ? 'fan-card-5' : 'fan-card-6')}>
              <Image asset={item.image} />
            </div>
            {item.label ? <div className="card-pill card-pill-sm">{item.label}</div> : null}
          </div>;
        })}
      </div>
      {hasHeroText ? <div className="fan-hero" style={{ opacity: clamp(textPop), transform: `translateY(${((1 - textPop) * 16).toFixed(1)}px) scale(${(0.9 + 0.1 * textPop).toFixed(3)})` }}>
        <span className="fan-hero-text">{s.heroText}</span>
        {s.heroSub ? <span className="fan-hero-sub">{s.heroSub}</span> : null}
      </div> : null}
    </div>;
  }
  const slotW = n >= 4 ? 226 : n === 3 ? 286 : 330;
  const gap = n >= 4 ? 22 : 30;
  const totalW = n * slotW + Math.max(0, n - 1) * gap;
  const centerX = totalW / 2;
  return <div className={'fan-stage' + (hasHeroText ? ' with-hero-text' : '')}>
    <div className="fan-track" style={{ width: totalW + 'px' }}>
      {items.map((item, i) => {
        const pop = easeOutBack(phase(progress, i * 0.07, 0.22 + i * 0.07));
        const finalLeft = i * (slotW + gap);
        const startLeft = centerX - slotW / 2;
        const left = startLeft + (finalLeft - startLeft) * fan;
        const tilt = (1 - fan) * ((i - (n - 1) / 2) * 3.5);
        return <div key={i} className="fan-item" style={{
          left: left.toFixed(1) + 'px',
          width: slotW + 'px',
          opacity: clamp(pop),
          zIndex: n - i,
          transform: `translateY(${((1 - pop) * 26).toFixed(1)}px) rotate(${tilt.toFixed(2)}deg) scale(${(0.86 + 0.14 * pop).toFixed(3)})`,
        }}>
          <div className="white-card fan-card">
            <Image asset={item.image} />
          </div>
          {item.label ? <div className="card-pill" style={{ opacity: easeOutCubic(phase(progress, 0.34 + i * 0.06, 0.52 + i * 0.06)) }}>{item.label}</div> : null}
        </div>;
      })}
    </div>
    {hasHeroText ? <div className="fan-hero" style={{ opacity: clamp(textPop), transform: `translateY(${((1 - textPop) * 20).toFixed(1)}px) scale(${(0.88 + 0.12 * textPop).toFixed(3)})` }}>
      <span className="fan-hero-text">{s.heroText}</span>
      {s.heroSub ? <span className="fan-hero-sub">{s.heroSub}</span> : null}
    </div> : null}
  </div>;
}

function LoupeZoom({ s, visual, progress, time }: { s: Shot; visual: AssetReference<'image' | 'video'>; progress: number; time: number }) {
  const pop = easeOutBack(phase(progress, 0.0, 0.18));
  const shift = easeInOutCubic(phase(progress, 0.28, 0.50));
  const loupePop = easeOutBack(phase(progress, 0.46, 0.68));
  const calloutPop = easeOutCubic(phase(progress, 0.62, 0.78));
  // Subtle micro-flash pulse during beat 1 visualizing "局部修改了几十次"
  const editPulse = progress < 0.36 ? 0.5 + 0.5 * Math.sin(time * 24) : 0;
  // Character card starts centered (-210px shift relative to right slot) and glides right (0px)
  const cardX = -(1 - shift) * 210;
  const lensSize = 276;
  const zoom = s.zoom ?? 3.2;
  const aspect = s.aspect ?? 1.0;
  const fx = s.focusX ?? 0.55;
  const fy = s.focusY ?? 0.16;
  const innerW = lensSize * zoom;
  const innerH = innerW / aspect;
  return <div className="loupe-stage">
    <div className="loupe-left" style={{ opacity: clamp(loupePop), transform: `scale(${(0.55 + 0.45 * loupePop).toFixed(3)})` }}>
      <div className="loupe-glass">
        <div className="loupe-lens" style={{ width: lensSize + 'px', height: lensSize + 'px' }}>
          <div style={{
            position: 'absolute',
            left: '50%',
            top: '50%',
            width: innerW.toFixed(1) + 'px',
            height: innerH.toFixed(1) + 'px',
            transform: `translate(${(-fx * innerW).toFixed(1)}px, ${(-fy * innerH).toFixed(1)}px)`,
          }}>
            <Image asset={visual as AssetReference<'image'>} style={{ width: '100%', height: '100%', objectFit: 'fill' }} />
          </div>
          <div className="loupe-glare" />
        </div>
        <div className="loupe-handle" />
      </div>
      {s.callout ? <div className="loupe-callout" style={{ opacity: calloutPop, transform: `translateY(${((1 - calloutPop) * 10).toFixed(1)}px)` }}>{s.callout}</div> : null}
    </div>
    <svg className="loupe-link" viewBox="0 0 1280 720" aria-hidden="true" style={{ opacity: calloutPop }}>
      <line x1="572" y1="226" x2="878" y2="196" stroke="#2f9e69" strokeWidth="3.5" strokeDasharray="8 7" strokeLinecap="round" />
      <circle cx="886" cy="195" r="10" fill="none" stroke="#2f9e69" strokeWidth="3.5" />
    </svg>
    <div className="loupe-right" style={{ opacity: clamp(pop), transform: `translateX(${cardX.toFixed(1)}px) scale(${(0.9 + 0.1 * pop).toFixed(3)})` }}>
      <div className="white-card hero-card" style={{ boxShadow: editPulse > 0.65 ? '0 0 0 5px rgba(89,196,135,0.45), 0 18px 40px rgba(22,62,56,.14)' : undefined }}>
        <Image asset={visual as AssetReference<'image'>} />
      </div>
      {s.badge ? <div className="card-pill">{s.badge}</div> : null}
    </div>
  </div>;
}

function SpotlightPunch({ s, progress, time }: { s: Shot; progress: number; time: number }) {
  const crossEnter = easeOutCubic(phase(progress, 0.0, 0.16));
  const strike = easeOutCubic(phase(progress, 0.16, 0.30));
  const heroEnter = easeOutBack(phase(progress, 0.28, 0.48));
  const punchEnter = easeOutBack(phase(progress, 0.42, 0.64));
  const subEnter = easeOutCubic(phase(progress, 0.62, 0.78));
  const glow = 0.85 + 0.15 * Math.sin(time * 5.2);
  return <div className="sp-stage">
    {s.crossText ? <div className="sp-cross" style={{ opacity: crossEnter * (1 - 0.35 * strike), transform: `translateY(${((1 - crossEnter) * 14).toFixed(1)}px)` }}>
      <span>{s.crossText}</span>
      <i className="sp-strike-bar" style={{ transform: `scaleX(${strike.toFixed(3)})` }} />
    </div> : null}
    <div className="sp-hero" style={{ opacity: clamp(heroEnter), transform: `translateY(${((1 - heroEnter) * 24).toFixed(1)}px) scale(${(0.9 + 0.1 * heroEnter).toFixed(3)})` }}>
      {s.heroText ?? s.title}
    </div>
    {s.punchText ? <div className="sp-punch-wrap" style={{ opacity: clamp(punchEnter), transform: `scale(${(0.76 + 0.24 * punchEnter).toFixed(3)}) rotate(${(-1.8 * punchEnter).toFixed(2)}deg)` }}>
      <span className="sp-punch" style={{ boxShadow: `0 0 ${Math.round(34 * glow)}px rgba(246,200,95,0.34)` }}>{s.punchText}</span>
      <svg className="sp-stars" viewBox="0 0 640 160" aria-hidden="true">
        <path d="M 28 32 L 34 14 L 40 32 L 58 38 L 40 44 L 34 62 L 28 44 L 10 38 Z" fill="#f6c85f" style={{ opacity: clamp(punchEnter) * glow, transform: `rotate(${(time * 35).toFixed(1)}deg)`, transformOrigin: '34px 38px' }} />
        <path d="M 604 112 L 609 98 L 614 112 L 628 117 L 614 122 L 609 136 L 604 122 L 590 117 Z" fill="#65e09b" style={{ opacity: clamp(punchEnter) * glow, transform: `rotate(${(-time * 42).toFixed(1)}deg)`, transformOrigin: '609px 117px' }} />
      </svg>
    </div> : null}
    {s.heroSub ? <div className="sp-sub" style={{ opacity: subEnter, transform: `translateY(${((1 - subEnter) * 14).toFixed(1)}px)` }}>{s.heroSub}</div> : null}
  </div>;
}

function RhythmMeter({ s, progress }: { s: Shot; progress: number }) {
  const beats = s.beats ?? ['01 进场', '02 让位', '03 互动', '04 聚焦'];
  const activeBeat = Math.min(beats.length - 1, Math.floor(phase(progress, 0.08, 0.92) * beats.length));
  const cardIn = easeOutBack(phase(progress, 0.04, 0.24));
  const leftFill = easeOutCubic(phase(progress, 0.16, 0.44));
  const rightFill = easeOutCubic(phase(progress, 0.30, 0.74));
  const badgePop = easeOutBack(phase(progress, 0.64, 0.82));
  const leftTarget = s.leftValue ?? 1.0;
  const rightTarget = s.rightValue ?? 3.2;
  const leftDigits = Math.abs(leftTarget * 10 - Math.round(leftTarget * 10)) > 0.01 ? 2 : 1;
  const rightDigits = Math.abs(rightTarget * 10 - Math.round(rightTarget * 10)) > 0.01 ? 2 : 1;
  const leftVal = (leftTarget * leftFill).toFixed(leftDigits);
  const rightVal = (1.0 + (rightTarget - 1.0) * rightFill).toFixed(rightDigits);
  return <div className="rm-stage">
    <div className="rm-beats" style={{ opacity: clamp(cardIn) }}>
      {beats.map((b, i) => <div key={i} className={'rm-beat' + (i <= activeBeat ? ' lit' : '') + (i === activeBeat ? ' current' : '')}>
        <span className="rm-beat-dot" />{b}
      </div>)}
    </div>
    <div className="rm-panels" style={{ opacity: clamp(cardIn), transform: `translateY(${((1 - cardIn) * 20).toFixed(1)}px)` }}>
      <div className="rm-card rm-old">
        <div className="rm-card-head">{s.leftLabel ?? '旧模板 PPT'}</div>
        <div className="rm-bar-wrap">
          <div className="rm-bar rm-bar-old" style={{ height: (18 + 26 * leftFill).toFixed(1) + '%' }} />
        </div>
        <div className="rm-metric">{leftVal}×</div>
        <div className="rm-note">{s.leftNote ?? '静图贴字干等'}</div>
      </div>
      <div className="rm-arrow" style={{ opacity: rightFill, transform: `scale(${(0.8 + 0.2 * rightFill).toFixed(3)})` }}>→</div>
      <div className="rm-card rm-new">
        <div className="rm-card-head">{s.rightTitle ?? '自主探索引擎'}</div>
        <div className="rm-bar-wrap">
          <div className="rm-bar rm-bar-new" style={{ height: (24 + 72 * rightFill).toFixed(1) + '%' }} />
        </div>
        <div className="rm-metric rm-metric-new">{rightVal}×</div>
        <div className="rm-note">{s.rightNote ?? '每镜 ≥2 拍演进'}</div>
      </div>
    </div>
    {s.badge ? <div className="rm-badge" style={{ opacity: clamp(badgePop), transform: `scale(${(0.85 + 0.15 * badgePop).toFixed(3)})` }}>{s.badge}</div> : null}
  </div>;
}

function WaveformDuck({ s, progress, time }: { s: Shot; progress: number; time: number }) {
  const mode = s.waveMode || 'leveling';
  const enter = easeOutBack(phase(progress, 0.0, 0.20));
  if (mode === 'sidechain') {
    // 24 bars: voice bursts active in [0.12..0.46] and [0.58..0.88], pauses in between -> BGM ducks visibly under speech!
    const speaking = (progress > 0.10 && progress < 0.46) || (progress > 0.58 && progress < 0.88);
    const duckFactor = speaking ? 0.34 : 0.94;
    const bars = Array.from({ length: 24 }, (_, i) => i);
    return <div className="wd-stage" style={{ opacity: clamp(enter), transform: `scale(${(0.94 + 0.06 * enter).toFixed(3)})` }}>
      <div className="wd-card">
        <div className="wd-head">
          <span className="wd-title">{s.title}</span>
          <span className={'wd-status ' + (speaking ? 'ducking' : 'blooming')}>{speaking ? '人声响起 · BGM 自动闪避 -15 dB' : '句间换气 · BGM 柔和浮起'}</span>
        </div>
        <div className="wd-lane">
          <span className="wd-lane-label">主旁白 (-18 LUFS)</span>
          <div className="wd-bars">
            {bars.map((i) => {
              const amp = speaking ? (0.35 + 0.62 * Math.abs(Math.sin(time * 9 + i * 0.55))) : 0.08;
              return <i key={i} className="wd-bar voice" style={{ height: (amp * 100).toFixed(0) + '%' }} />;
            })}
          </div>
        </div>
        <div className="wd-lane">
          <span className="wd-lane-label">Suno 配乐 (-32 LUFS)</span>
          <div className="wd-bars">
            {bars.map((i) => {
              const amp = duckFactor * (0.48 + 0.42 * Math.abs(Math.cos(time * 5.2 + i * 0.42)));
              return <i key={i} className="wd-bar bgm" style={{ height: (amp * 100).toFixed(0) + '%' }} />;
            })}
          </div>
        </div>
      </div>
    </div>;
  }
  // Leveling mode: 16 erratic bars flatten smoothly to uniform emerald target while counter drops 10.05 dB -> 1.92 dB
  const flatten = easeInOutCubic(phase(progress, 0.24, 0.74));
  const rawHeights = [96, 32, 88, 26, 94, 42, 78, 22, 92, 36, 85, 28, 90, 44, 82, 34];
  const curDb = ((s.leftValue ?? 10.05) + ((s.rightValue ?? 1.92) - (s.leftValue ?? 10.05)) * flatten).toFixed(2);
  return <div className="wd-stage" style={{ opacity: clamp(enter), transform: `scale(${(0.94 + 0.06 * enter).toFixed(3)})` }}>
    <div className="wd-card">
      <div className="wd-head">
        <span className="wd-title">{s.title}</span>
        <span className="wd-metric-pill">{s.leftLabel ?? '175 句音量波动'}：<b>{curDb} dB</b></span>
      </div>
      <div className="wd-level-bars">
        <div className="wd-target-line" style={{ opacity: flatten }} />
        {rawHeights.map((h, i) => {
          const curH = h + (64 - h) * flatten;
          const isBalanced = flatten > 0.65;
          return <i key={i} className={'wd-level-bar' + (isBalanced ? ' ok' : '')} style={{ height: curH.toFixed(1) + '%' }} />;
        })}
      </div>
      {s.badge ? <div className="wd-foot-badge">{s.badge}</div> : null}
    </div>
  </div>;
}

function StepGates({ s, progress }: { s: Shot; progress: number }) {
  const gates = s.gates ?? [
    { num: '01', title: '定口播', desc: '强观点 + 大白话' },
    { num: '02', title: '审分镜', desc: '逐镜三问防偷懒' },
    { num: '03', title: '听样段', desc: '看字听声再铺全片' },
  ];
  const travel = easeInOutCubic(phase(progress, 0.10, 0.84));
  return <div className="sg-stage">
    <div className="sg-title">{s.title}</div>
    <div className="sg-track-wrap">
      <div className="sg-line-bg" />
      <div className="sg-line-fill" style={{ width: (travel * 100).toFixed(1) + '%' }} />
      <div className="sg-row">
        {gates.map((g, i) => {
          const threshold = (i + 0.35) / gates.length;
          const done = travel >= threshold;
          const pop = easeOutBack(phase(progress, i * 0.12, 0.28 + i * 0.12));
          const stamp = easeOutBack(phase(travel, threshold - 0.06, threshold + 0.12));
          return <div key={i} className={'sg-card' + (done ? ' passed' : '')}
            style={{ opacity: clamp(pop), transform: `translateY(${((1 - pop) * 22).toFixed(1)}px)` }}>
            <div className="sg-num">{g.num}</div>
            <div className="sg-name">{g.title}</div>
            {g.desc ? <div className="sg-desc">{g.desc}</div> : null}
            <div className="sg-check" style={{ opacity: clamp(stamp), transform: `scale(${(0.5 + 0.5 * stamp).toFixed(3)})` }}>✓ 已拍板</div>
          </div>;
        })}
      </div>
    </div>
  </div>;
}

function FontShowcase({ s, progress }: { s: Shot; progress: number }) {
  const leftIn = easeOutBack(phase(progress, 0.04, 0.26));
  const rightIn = easeOutBack(phase(progress, 0.22, 0.44));
  const counterVal = Math.round(1 + 174 * easeOutCubic(phase(progress, 0.30, 0.85)));
  return <div className="fs-stage">
    <div className="fs-grid">
      <div className="fs-card fs-display" style={{ opacity: clamp(leftIn), transform: `translateY(${((1 - leftIn) * 20).toFixed(1)}px)` }}>
        <span className="fs-tag">展示 / 章节标题字</span>
        <div className="fs-sample-display">站酷快乐体</div>
        <div className="fs-note">开源 OFL · 手绘亲和辨识度拉满</div>
      </div>
      <div className="fs-card fs-body" style={{ opacity: clamp(rightIn), transform: `translateY(${((1 - rightIn) * 20).toFixed(1)}px)` }}>
        <span className="fs-tag">字幕 / 阅读正文字</span>
        <div className="fs-sample-body">思源黑体 · Noto Sans</div>
        <div className="fs-tabular">等宽数字零抖动：<b>{String(counterVal).padStart(3, '0')}</b> 句</div>
        <div className="fs-note">按标点自动切单行短句 · 告别两行孤字</div>
      </div>
    </div>
  </div>;
}

function createShot(s: Shot, cornerAvatar: AssetReference<'image'> | null, watermarkText: string, defaultBackdrop: string) {
  const params = {
    ...basicTransformParameters(),
    title: field.text({ label: '镜头主旨', default: s.title }),
    caption: field.text({ label: '屏幕字幕', default: s.text }),
    ...(s.kind === 'flow' ? {
      inputs: field.text({ label: '输入（每行一项）', default: (s.labels ?? []).join('\n') }),
      result: field.text({ label: '汇聚结果', default: s.result ?? '' }),
    } : s.visual ? { visual: field.asset({ label: '镜头素材', default: s.visual, accept: ['video', 'image'] }) } : {}),
  };
  const isBroll = ['flow', 'compare', 'prompt-card', 'scroll-doc', 'chapter', 'card-reject', 'hero-equation', 'card-fan', 'loupe-zoom', 'spotlight-punch', 'rhythm-meter', 'waveform-duck', 'step-gates', 'font-showcase', 'recording'].includes(s.kind);
  const showAvatar = cornerAvatar && (s.cornerAvatar !== undefined ? s.cornerAvatar : (isBroll && !(s.kind === 'recording' && s.fullBleed)));
  const backdropMode = s.backdrop || defaultBackdrop || (watermarkText ? 'diagonal-watermark' : 'studio-blueprint');
  const isDarkTheme = isBroll && backdropMode === 'focus-theater';
  return defineComponent({
    id: 'visual-' + s.id,
    parameters: params,
    component(values) {
      const time = useTime();
      const progress = clamp(time / s.duration);
      const portrait = s.kind === 'portrait';
      const chapter = s.kind === 'chapter';
      const activeCaption = pickCaptionChunk(values.caption, progress);
      const kenBurns = 1.0 + 0.032 * easeInOutCubic(progress);
      const isFullBleedRec = s.kind === 'recording' && Boolean(s.fullBleed);
      const isFullBleed = (s.kind === 'still' && !s.showTitle) || isFullBleedRec;
      return <Layer bindings="parameters" value={basicTransformValue(values)} style={{ position: 'absolute', inset: 0 }}>
        <div className={'shot ' + s.kind + (isFullBleed ? ' full-bleed' : '') + (isDarkTheme ? ' theme-dark' : '')}>
          {isBroll && !isFullBleed ? <StageBackdrop mode={backdropMode} text={watermarkText} time={time} /> : null}
          {s.step && !isFullBleedRec ? <div className="step-pill"><span className="step-dot" />{s.step}</div> : null}
          {!isFullBleedRec ? <div className="shot-tag">{(watermarkText ? watermarkText.toUpperCase() + ' · ' : '') + s.id}</div> : null}
          {'inputs' in values ? <><h1>{values.title}</h1><Flow labels={values.inputs.split('\n').filter(Boolean)} result={values.result} progress={progress} /></> :
            s.kind === 'compare' ? <><h1>{values.title}</h1><Compare s={s} progress={progress} /></> :
            s.kind === 'prompt-card' ? <><h1>{values.title}</h1><PromptCard s={s} progress={progress} /></> :
            s.kind === 'scroll-doc' ? <ScrollDoc s={s} progress={progress} /> :
            s.kind === 'card-reject' ? <CardReject s={s} progress={progress} time={time} /> :
            s.kind === 'card-fan' ? <CardFan s={s} progress={progress} /> :
            s.kind === 'spotlight-punch' ? <SpotlightPunch s={s} progress={progress} time={time} /> :
            s.kind === 'rhythm-meter' ? <RhythmMeter s={s} progress={progress} /> :
            s.kind === 'waveform-duck' ? <WaveformDuck s={s} progress={progress} time={time} /> :
            s.kind === 'step-gates' ? <StepGates s={s} progress={progress} /> :
            s.kind === 'font-showcase' ? <FontShowcase s={s} progress={progress} /> :
            s.kind === 'hero-equation' && 'visual' in values ? <HeroEquation s={s} visual={values.visual} progress={progress} /> :
            s.kind === 'loupe-zoom' && 'visual' in values ? <LoupeZoom s={s} visual={values.visual} progress={progress} time={time} /> :
            'visual' in values ? <>
              <div className={'visual' + (s.kind === 'recording' && !s.fullBleed ? ' rec-frame' : '')} style={s.kind === 'still' && !s.showTitle ? { transform: `scale(${kenBurns.toFixed(4)})` } : undefined}>
                {s.kind === 'recording' ? <Video asset={values.visual} /> : <Image asset={values.visual} />}
              </div>
              {portrait || s.showTitle ? <h1 style={portrait ? { opacity: clamp(time * 5), transform: 'translateY(' + (1 - clamp(time * 4)) * 14 + 'px)' } : {}}>{values.title}</h1> : null}
              {portrait && s.badge ? <div className="subtitle-badge" style={{ opacity: clamp((time - 0.25) * 5) }}>{s.badge}</div> : null}
            </> :
            <div className="chapter-box">
              <h1 style={chapter ? { opacity: clamp(time * 6), transform: 'scale(' + (0.94 + 0.06 * easeOutBack(clamp(time * 4))) + ')' } : {}}>{values.title}</h1>
              {s.badge ? <div className="chapter-sub" style={{ opacity: clamp((time - 0.2) * 5) }}>{s.badge}</div> : null}
            </div>}
          {showAvatar ? <LiveAvatar avatar={cornerAvatar} time={time} /> : null}
          <div className="caption"><span>{activeCaption}</span></div>
        </div>
      </Layer>;
    },
  });
}
/* EPISODE_DATA */
const tracks = Object.fromEntries(shots.flatMap((s) => {
  const timing = { start: s.start, duration: s.duration };
  const picture = field.component({ label: s.id + ' · ' + s.title, component: createShot(s, cornerAvatar, watermarkText, defaultBackdrop), timing, editableTiming: true });
  const voice = field.component({ label: s.id + ' · 旁白', component: defineAudioComponent({ id: 'audio-' + s.id, asset: s.sound }), timing: { start: s.start, duration: s.audioSeconds }, editableTiming: true });
  return [['picture_' + s.id, picture], ['voice_' + s.id, voice]];
}));
const Scene = defineComponent({
  id: 'episode',
  parameters: tracks,
  component(values) {
    return <div className="episode">{Object.keys(tracks).map((key) => <Instance key={key} value={values[key] as InstanceReference} />)}</div>;
  },
});
export default defineComposition({ id: 'episode', component: Scene, width: 1280, height: 720, fps, duration });
