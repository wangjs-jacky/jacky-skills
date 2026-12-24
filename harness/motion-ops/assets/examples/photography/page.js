import {attachPressFeedback} from '../../adapters/press-feedback.js';
import {attachNavIndicator} from '../../adapters/nav-indicator.js';
import {createImageInspector} from '../../adapters/image-inspector.js';

const works = [...document.querySelectorAll('.work')];
const links = [...document.querySelectorAll('[data-filter]')];
const panel = document.querySelector('.inspector');
const target = document.querySelector('#image-target');
const closeButton = document.querySelector('#close-image');
const saved = new Set();
const pageEvents = new AbortController();
const announce = text => { document.querySelector('#announcement').textContent = text; };
let request = 0;

const inspector = createImageInspector({
  target, closeButton,
  onChange({phase, image}) {
    panel.dataset.phase = phase;
    closeButton.hidden = phase === 'closed';
    document.querySelector('#empty-view').hidden = phase !== 'closed';
    document.querySelector('#detail-title').textContent = phase === 'closed' ? '留一点时间给细节。' : image.dataset.title;
    document.querySelector('#detail-note').textContent = phase === 'closed' ? '查看后，作品会回到原来的位置。' : image.dataset.note;
    if (phase === 'open') announce('正在查看' + image.dataset.title);
    if (phase === 'closed') announce('图片已回到原位');
  },
});
const nav = attachNavIndicator({
  container: document.querySelector('.filters'), items: links,
  indicator: document.querySelector('.indicator'),
  getCurrent: () => links.find(a => a.getAttribute('aria-current') === 'page'),
});
const feedback = [];
for (const work of works) {
  const opener = work.querySelector('.photo-frame'), image = opener.querySelector('img');
  opener.addEventListener('click', async () => {
    const current = ++request;
    await inspector.close();
    if (current !== request) return;
    await inspector.open(image, {from: opener});
  }, {signal: pageEvents.signal});
  const button = work.querySelector('.save');
  feedback.push(attachPressFeedback(button, {visual: button.querySelector('.button-visual')}));
  button.addEventListener('click', () => {
    const id = work.dataset.id;
    if (saved.has(id)) saved.delete(id); else saved.add(id);
    button.setAttribute('aria-pressed', String(saved.has(id)));
    button.querySelector('.button-visual').innerHTML = saved.has(id) ? '已收藏 <span aria-hidden="true">✓</span>' : '收藏 <span aria-hidden="true">＋</span>';
    document.querySelector('#saved-count').value = String(saved.size);
    announce((saved.has(id) ? '已收藏' : '已取消收藏') + image.dataset.title);
  }, {signal: pageEvents.signal});
}
async function filter() {
  const current = ++request;
  await inspector.close();
  if (current !== request) return;
  const raw = location.hash.slice(1), selected = ['light', 'terrain'].includes(raw) ? raw : 'all';
  for (const work of works) work.hidden = selected !== 'all' && work.dataset.category !== selected;
  for (const link of links) {
    if (link.dataset.filter === selected) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  nav.update();
}
window.addEventListener('hashchange', filter, {signal: pageEvents.signal});
filter();
// Expose lifecycle cleanup for embedding this example; no global motion runtime required.
window.photography = {
  inspector,
  destroy() { ++request; pageEvents.abort(); inspector.destroy(); nav.destroy(); feedback.forEach(f => f.destroy()); },
};
