// Derived from first-03: same content, measured geometry, reversible return.
// This adapter is for a stable nonmodal target owned by the caller, not a universal modal.
export function createImageInspector({target, closeButton, onChange = () => {}, duration = 360}) {
  const controller = new AbortController();
  const media = matchMedia('(prefers-reduced-motion: reduce)');
  let phase = 'closed', image = null, placeholder = null, savedStyle = '', trigger = null;
  let layer = null, animation = null, generation = 0, closePromise = null, destroyed = false, appearance = {};
  const notify = () => onChange({phase, image});
  const frame = r => ({left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px'});
  const listen = (node, event, handler, options = {}) => node.addEventListener(event, handler, {...options, signal: controller.signal});

  function floating(rect) {
    if (!layer) {
      layer = document.createElement('div');
      layer.dataset.motionLayer = 'image-inspector';
      Object.assign(layer.style, {position: 'fixed', inset: '0', pointerEvents: 'none', zIndex: '60'});
      document.body.append(layer);
    }
    layer.append(image);
    Object.assign(image.style, {position: 'absolute', margin: '0', maxWidth: 'none', maxHeight: 'none', transform: 'none', scale: 'none', objectFit: 'cover', ...appearance, ...frame(rect)});
  }
  function settleOpen() {
    animation?.cancel(); animation = null;
    target.append(image);
    Object.assign(image.style, {position: 'absolute', inset: '0', left: '0', top: '0', width: '100%', height: '100%', maxWidth: 'none', maxHeight: 'none', margin: '0', transform: 'none', scale: 'none', objectFit: 'cover'});
    layer?.remove(); layer = null; phase = 'open'; notify();
  }
  function finish() {
    animation?.cancel(); animation = null;
    const restoreFocus = document.activeElement === closeButton || target.contains(document.activeElement);
    if (placeholder?.parentNode) placeholder.replaceWith(image);
    else image?.remove();
    if (image) image.style.cssText = savedStyle;
    layer?.remove(); layer = null; placeholder = null;
    const previousTrigger = trigger;
    phase = 'closed'; notify(); image = null; trigger = null;
    if (restoreFocus && previousTrigger?.isConnected) previousTrigger.focus({preventScroll: true});
  }
  async function move(from, to, opening, token) {
    Object.assign(image.style, frame(to));
    if (!media.matches && duration > 0) {
      animation = image.animate([frame(from), frame(to)], {duration, easing: 'cubic-bezier(.2,.8,.2,1)'});
      try { await animation.finished; } catch { /* Cancellation is resolved by the current generation. */ }
    }
    if (token !== generation || destroyed) return false;
    if (opening) settleOpen(); else finish();
    return true;
  }
  function open(nextImage, {from = document.activeElement} = {}) {
    if (destroyed || phase !== 'closed' || !nextImage.complete || !nextImage.naturalWidth) return Promise.resolve(false);
    const start = nextImage.getBoundingClientRect();
    if (!start.width || !start.height || !nextImage.isConnected) return Promise.resolve(false);
    image = nextImage; trigger = from; savedStyle = image.style.cssText;
    const style = getComputedStyle(image);
    appearance = {borderRadius: style.borderRadius, objectPosition: style.objectPosition};
    placeholder = document.createElement('span');
    placeholder.setAttribute('aria-hidden', 'true');
    Object.assign(placeholder.style, {display: 'block', width: '100%', height: '100%', borderRadius: appearance.borderRadius});
    image.replaceWith(placeholder);
    phase = 'opening'; notify();
    const end = target.getBoundingClientRect();
    if (!end.width || !end.height) { finish(); return Promise.reject(new Error('Image inspector target must have a visible, stable rectangle')); }
    floating(start);
    closeButton.focus({preventScroll: true});
    return move(start, end, true, ++generation);
  }
  function close() {
    if (phase === 'closed') return Promise.resolve(true);
    if (phase === 'closing') return closePromise;
    const start = image.getBoundingClientRect(), end = placeholder.getBoundingClientRect();
    ++generation; animation?.cancel(); floating(start);
    phase = 'closing'; notify();
    closePromise = move(start, end, false, generation);
    return closePromise;
  }
  function settleForGeometry() {
    if (phase !== 'opening' && phase !== 'closing') return;
    ++generation;
    if (phase === 'opening') settleOpen(); else finish();
  }
  listen(closeButton, 'click', close);
  listen(document, 'keydown', e => {
    if (e.key === 'Escape' && phase !== 'closed' && (target.contains(document.activeElement) || document.activeElement === closeButton)) {
      e.preventDefault(); e.stopPropagation(); close();
    }
  });
  listen(window, 'resize', settleForGeometry);
  listen(window, 'scroll', settleForGeometry, {capture: true, passive: true});
  listen(media, 'change', () => { if (media.matches) settleForGeometry(); });
  return {
    open, close,
    get phase() { return phase; },
    get image() { return image; },
    destroy() {
      if (destroyed) return;
      ++generation; controller.abort();
      if (phase !== 'closed') finish();
      destroyed = true;
    },
  };
}
