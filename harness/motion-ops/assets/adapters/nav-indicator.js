// Derived from web-05; the host owns routing/selection and supplies getCurrent().
export function attachNavIndicator({container, items, indicator, getCurrent, duration = 240}) {
  items = [...items];
  const original = {style: indicator.style.cssText, hidden: indicator.hidden};
  const controller = new AbortController();
  const media = matchMedia('(prefers-reduced-motion: reduce)');
  let preview = null, animation = null, placed = false, destroyed = false;
  const listen = (node, event, handler, options = {}) => node.addEventListener(event, handler, {...options, signal: controller.signal});

  function box(node) {
    const parent = container.getBoundingClientRect(), r = node.getBoundingClientRect();
    const sx = parent.width / container.offsetWidth || 1, sy = parent.height / container.offsetHeight || 1;
    return {
      left: ((r.left - parent.left) / sx - container.clientLeft + container.scrollLeft) + 'px',
      top: ((r.top - parent.top) / sy - container.clientTop + container.scrollTop) + 'px',
      width: (r.width / sx) + 'px', height: (r.height / sy) + 'px',
    };
  }
  function update() {
    if (destroyed) return;
    const current = preview ?? getCurrent();
    if (!items.includes(current) || !current.isConnected || !current.getClientRects().length) {
      animation?.cancel(); indicator.hidden = true; placed = false; return;
    }
    const from = placed ? box(indicator) : null, to = box(current);
    animation?.cancel(); indicator.hidden = false;
    Object.assign(indicator.style, to);
    if (from && !media.matches) animation = indicator.animate([from, to], {duration, easing: 'cubic-bezier(.2,.8,.2,1)'});
    placed = true;
  }
  for (const item of items) {
    listen(item, 'pointerenter', e => { if (e.pointerType !== 'touch') { preview = item; update(); } });
    listen(item, 'focus', () => { preview = item; update(); });
  }
  listen(container, 'pointerleave', () => { preview = null; update(); });
  listen(container, 'focusout', e => { if (!container.contains(e.relatedTarget)) { preview = null; update(); } });
  listen(container, 'scroll', update, {passive: true});
  listen(media, 'change', update);
  const observer = new ResizeObserver(update);
  observer.observe(container);
  items.forEach(item => observer.observe(item));
  document.fonts?.ready.then(update);
  update();
  return {
    update() { preview = null; update(); },
    destroy() {
      destroyed = true; controller.abort(); observer.disconnect(); animation?.cancel();
      indicator.style.cssText = original.style; indicator.hidden = original.hidden;
    },
  };
}
