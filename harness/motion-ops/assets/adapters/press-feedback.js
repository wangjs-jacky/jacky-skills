// Derived from first-08. The host owns click/toggle; a separate visual owns scale/shadow.
export function attachPressFeedback(button, {
  visual = button,
  scale = 0.96,
  shadow = 'inset 0 3px 10px rgb(0 0 0 / 18%)',
} = {}) {
  const saved = {scale: visual.style.scale, shadow: visual.style.boxShadow, state: visual.getAttribute('data-motion-press')};
  const controller = new AbortController();
  const media = matchMedia('(prefers-reduced-motion: reduce)');
  let pointer = null, key = null, animation = null, destroyed = false;
  const disabled = () => button.disabled || button.getAttribute('aria-disabled') === 'true';
  const listen = (node, event, handler, options = {}) => node.addEventListener(event, handler, {...options, signal: controller.signal});

  function render(held, cancelled = false) {
    const fromScale = getComputedStyle(visual).scale;
    const fromShadow = getComputedStyle(visual).boxShadow;
    animation?.cancel();
    animation = null;
    const endScale = held && !media.matches ? String(scale) : (saved.scale || '1');
    const endShadow = held ? shadow : saved.shadow;
    visual.style.scale = endScale;
    visual.style.boxShadow = endShadow;
    visual.dataset.motionPress = held ? 'held' : 'idle';
    if (media.matches || destroyed) return;
    const end = {scale: endScale, boxShadow: getComputedStyle(visual).boxShadow};
    const frames = [{scale: fromScale === 'none' ? '1' : fromScale, boxShadow: fromShadow}];
    if (!held && !cancelled) {
      frames.push({scale: '1.012', boxShadow: end.boxShadow, offset: 0.58}, {scale: '0.998', boxShadow: end.boxShadow, offset: 0.82});
    }
    frames.push(end);
    animation = visual.animate(frames, {duration: held ? 90 : cancelled ? 140 : 360, easing: 'ease-out'});
  }
  function release(cancelled = false) {
    if (pointer === null && key === null) return;
    pointer = null; key = null; render(false, cancelled);
  }
  listen(button, 'pointerdown', e => {
    if (e.button !== 0 || pointer !== null || key || disabled()) return;
    pointer = e.pointerId; render(true);
  });
  listen(window, 'pointerup', e => { if (pointer === e.pointerId) release(); }, {capture: true});
  listen(button, 'pointerleave', e => { if (pointer === e.pointerId) release(true); });
  listen(button, 'pointercancel', () => release(true));
  listen(button, 'keydown', e => {
    if (![' ', 'Enter'].includes(e.key) || e.repeat || pointer !== null || key || disabled()) return;
    key = e.key; render(true);
  });
  listen(button, 'keyup', e => { if (e.key === key) release(); });
  listen(button, 'blur', () => release(true));
  listen(window, 'blur', () => release(true));
  listen(document, 'visibilitychange', () => { if (document.hidden) release(true); });
  listen(media, 'change', () => render(pointer !== null || key !== null, true));
  return {
    destroy() {
      destroyed = true; controller.abort(); animation?.cancel();
      visual.style.scale = saved.scale; visual.style.boxShadow = saved.shadow;
      if (saved.state === null) visual.removeAttribute('data-motion-press');
      else visual.setAttribute('data-motion-press', saved.state);
    },
  };
}
