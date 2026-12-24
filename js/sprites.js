// The painted pictures. Every sprite is a ready-made image in img/<module>/<id>.webp (see dev/ART-GUIDE.md);
// the lists in js/gen/ give its size and anchor point in scene pixels.
import bg1 from './gen/bg1.js';
import bg2 from './gen/bg2.js';
import plants from './gen/plants.js';
import peas from './gen/peas.js';
import cats from './gen/cats.js';
import critters from './gen/critters.js';
import decor from './gen/decor.js';
import ui from './gen/ui.js';

const MODS = { bg1, bg2, plants, peas, cats, critters, decor, ui };
const META = {};
for (const [mod, table] of Object.entries(MODS)) for (const [id, m] of Object.entries(table)) META[id] = { mod, w: m[0], h: m[1], ax: m[2], ay: m[3] };

export const has = (id) => id in META;
export const meta = (id) => META[id] || { mod: '', w: 60, h: 60, ax: 30, ay: 30 };
export const src = (id) => (META[id] ? `img/${META[id].mod}/${id}.webp` : '');
export const allIds = () => Object.keys(META);

// An absolutely placed sprite. Its anchor lands on (x, y) of its parent; scale shrinks or grows it around the anchor.
export function spr(id, x = 0, y = 0, scale = 1, cls = '') {
  const m = meta(id);
  let el;
  if (META[id]) {
    el = new Image();
    el.src = src(id);
    el.alt = '';
    el.draggable = false;
    el.decoding = 'async';
  } else {
    el = document.createElement('div');
    el.textContent = id;
    el.classList.add('missing');
  }
  el.classList.add('spr');
  if (cls) el.classList.add(...cls.split(' '));
  el.dataset.id = id;
  el.style.width = m.w * scale + 'px';
  el.style.height = m.h * scale + 'px';
  el.style.left = x - m.ax * scale + 'px';
  el.style.top = y - m.ay * scale + 'px';
  return el;
}

// change the picture of a sprite made with spr() to another of the same size
export function swap(el, id) {
  if (el.dataset.id === id) return;
  el.dataset.id = id;
  if (el.tagName === 'IMG' && META[id]) el.src = src(id);
}

// A picture that flows with text and layout (counters, buttons, lists).
export function ico(id, size = 0, cls = '') {
  const s = document.createElement('span');
  s.className = 'ico' + (cls ? ' ' + cls : '');
  if (META[id]) s.style.backgroundImage = `url("${src(id)}")`; else s.classList.add('missing');
  if (size) { s.style.width = size + 'px'; s.style.height = size + 'px'; }
  return s;
}
export const icoHtml = (id, size = 0, cls = '') => ico(id, size, cls).outerHTML;
// single quotes: the result is also written inside style="..." attributes
export const bgUrl = (id) => (META[id] ? `url('${src(id)}')` : 'none');

// fill every element that has data-icon with its picture
export function paintIcons(root = document) {
  for (const el of root.querySelectorAll('[data-icon]')) {
    if (el.classList.contains('ico')) { if (META[el.dataset.icon]) el.style.backgroundImage = bgUrl(el.dataset.icon); else el.classList.add('missing'); } else if (!el.querySelector(':scope > .ico')) el.prepend(ico(el.dataset.icon));
  }
}

// Fetch and decode pictures ahead of time. onProgress(done, total).
export function preload(ids, onProgress) {
  const list = ids.filter((id) => META[id]);
  let done = 0;
  return Promise.all(list.map((id) => new Promise((res) => {
    const im = new Image();
    const fin = () => { done++; if (onProgress) onProgress(done, list.length); res(); };
    im.onload = fin; im.onerror = fin;
    im.src = src(id);
  })));
}
