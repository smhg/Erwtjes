// The garden on screen: one area at a time, built from ready-made pictures.
// The rules live in core/sim.js; this file shows the state and turns taps into actions.
import { AREA, CATS, CRITTER, DAY_LENGTH } from './core/data.js';
import { spr, swap, ico, meta, has } from './sprites.js';
import * as fx from './fx.js';
import { t, peaName } from './i18n.js';
import { audio } from './audio.js';

const $ = (id) => document.getElementById(id);
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const TOP = [70, 105, 235, 245, 245]; // how high a plant reaches above its foot, per stage
const CRIT_SCALE = { lieveheersbeestje: 0.36, slak: 0.42, vlinder: 0.5, bij: 0.4, regenworm: 0.45, kikker: 0.55, libel: 0.55, roodborstje: 0.55, egel: 0.6, uil: 0.6, vuurvliegje: 0.8, eekhoorn: 0.6, mol: 0.6, muis: 0.5, vleermuis: 0.6, regenboog: 1 };
// where sun, moon and stars sit in each area's sky
const SKY = { plek: [930, 175], beek: [900, 170], eik: [1010, 165], wei: [960, 160] };

function thing(x, y, cls = '') {
  const d = document.createElement('div');
  d.className = 'thing' + (cls ? ' ' + cls : '');
  d.style.left = x + 'px';
  d.style.top = y + 'px';
  d.style.zIndex = Math.round(y);
  return d;
}
function hit(parent, x, y, w, h, fn) {
  const d = document.createElement('div');
  d.className = 'hit';
  Object.assign(d.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' });
  d.addEventListener('click', (ev) => { ev.stopPropagation(); fn(ev); });
  parent.append(d);
  return d;
}

export function plantSprite(p) {
  if (p.stage === 0) return 'plant-seed';
  if (p.stage === 1) return 'plant-sprout';
  return `plant-${['', '', 'vine', 'flower', 'pods'][p.stage]}-${p.v}`;
}

export class Scene {
  constructor(game) {
    this.g = game;
    this.sim = game.sim;
    this.s = game.sim.s;
    this.area = null;
    this.plots = [];
    this.cats = new Map(); // cat id -> { root, body, slot, pose, blink }
    this.critters = [];
    this.placing = null;
    this.critT = 10;
    this.part = null;
    this.rainOn = false;
    this.bowEl = null;
    this.objects = {};
  }

  get a() { return AREA[this.area]; }
  get st() { return this.s.areas[this.area]; }
  plotPos(i) { return this.a.plots[i]; }

  // ------------------------------------------------------------ building an area
  show(areaId) {
    this.area = areaId;
    this.s.area = areaId;
    for (const id of ['bg', 'sky', 'things', 'rain', 'glow']) $(id).replaceChildren();
    this.plots = []; this.cats.clear(); this.critters = []; this.objects = {}; this.bowEl = null; this.rainOn = false;
    this.spotEls = []; this.markers = [];
    $('bg').append(spr('bg-' + areaId));
    const things = $('things');

    this.a.plots.forEach(([x, y], i) => {
      const root = thing(x, y, 'plot');
      const o = { i, root, key: null, plantEl: null, extras: [] };
      o.wet = spr('soil-wet', 0, 0, 1, 'wet');
      root.append(o.wet);
      o.hit = hit(root, -66, -120, 132, 150, () => this.tapPlot(i));
      things.append(root);
      this.plots.push(o);
      this.refreshPlot(i, false);
    });

    const obj = (key, id, w, h, fn) => {
      const pos = this.a[key];
      if (!pos) return;
      const root = thing(pos[0], pos[1], 'object');
      const img = spr(id);
      root.append(img);
      hit(root, -w / 2, -h, w, h + 8, () => { img.classList.remove('pop'); void img.offsetWidth; img.classList.add('pop'); fn(); });
      things.append(root);
      this.objects[key] = { root, img, pos };
    };
    obj('barrel', 'obj-barrel', 110, 140, () => this.tapBarrel());
    obj('table', 'obj-table', 190, 130, () => this.g.openShell());
    obj('sign', 'obj-sign', 100, 140, () => this.g.openMap());
    if (this.objects.table) {
      const b = document.createElement('span');
      b.className = 'badge';
      Object.assign(b.style, { left: '52px', top: '-128px', right: 'auto' });
      this.objects.table.root.append(b);
      this.objects.table.badge = b;
    }

    this.refreshSpots();
    this.refreshCats(false);
    this.refreshObjects();
    this.buildSky();
    this.applyPart(true);
    this.setRain(this.sim.raining(), true);
    this.setRainbow(this.sim.rainbow());
    this.critT = rand(5, 10);
  }

  // ------------------------------------------------------------ plots
  refreshPlot(i, animate = true) {
    const o = this.plots[i], p = this.st.plots[i];
    if (!o) return;
    for (const e of o.extras) e.remove();
    o.extras = [];
    const add = (el) => { o.root.append(el); o.extras.push(el); return el; };

    let key = 'empty';
    if (!p.open) key = 'locked'; else if (p.v) key = plantSprite(p);
    if (key !== o.key) {
      const old = o.plantEl;
      if (old) { if (animate) { old.classList.remove('in', 'ripe'); old.classList.add('out'); setTimeout(() => old.remove(), 620); } else old.remove(); }
      o.plantEl = null;
      if (key === 'locked') o.plantEl = spr('plot-locked');
      else if (key !== 'empty') { o.plantEl = spr(key, 0, 0, 1, 'plant' + (animate ? ' in' : '')); o.plantEl.style.animationDelay = animate ? '' : `${-rand(0, 5)}s`; }
      if (o.plantEl) o.root.insertBefore(o.plantEl, o.hit);
      o.key = key;
    }
    const top = !p.open ? 110 : p.v ? TOP[p.stage] : 60;
    o.hit.style.top = -(top + 14) + 'px';
    o.hit.style.height = top + 44 + 'px';
    o.wet.classList.toggle('on', !!p.v && p.stage < 4 && (p.wet > 0 || this.a.moist));

    if (!p.open) {
      const np = this.sim.nextPlot(this.area);
      if (np && np.i === i) {
        const lab = document.createElement('div');
        lab.className = 'label';
        Object.assign(lab.style, { left: '-30px', top: '-84px', width: '60px', fontSize: '22px', lineHeight: '34px' });
        lab.append(ico('pea-' + np.cost.pea, 22), String(np.cost.n));
        lab.style.display = 'flex'; lab.style.alignItems = 'center'; lab.style.justifyContent = 'center';
        add(lab);
      }
      return;
    }
    if (!p.v) { add(spr('ic-plus', 0, -10, 0.42, 'bob')).style.opacity = 0.75; return; }
    if (o.plantEl) o.plantEl.classList.toggle('ripe', p.stage === 4);
    if (p.stage === 4) {
      const gl = spr('fx-glow', 0, -130, 1.25, 'glowpulse');
      o.root.insertBefore(gl, o.plantEl);
      o.extras.push(gl);
      [[-48, -190], [50, -120], [-30, -60], [34, -228]].forEach(([x, y], k) => { add(spr('fx-spark', x, y, 0.5, 'twinkle')).style.animationDelay = `${-k * 0.9}s`; });
    } else if (this.sim.thirsty(this.area, i)) {
      const b = add(thing(0, -top - 4, 'bob'));
      b.style.zIndex = 5;
      b.append(spr('ui-bubble-s'), spr('ic-drop', 0, -48, 0.44));
    }
    if (p.cross && p.stage >= 3) add(spr('crit-bij', 44, -TOP[p.stage] + 26, 0.3, 'bob'));
    if (p.snail) add(spr('crit-slak', 34, -6, CRIT_SCALE.slak, 'pop'));
  }

  tapPlot(i) {
    if (this.placing) return;
    const p = this.st.plots[i], [x, y] = this.plotPos(i), sim = this.sim;
    if (!p.open) { this.g.tapLockedPlot(this.area, i); return; }
    if (p.snail) {
      sim.removeSnail(this.area, i);
      sim.spot('slak');
      return;
    }
    if (!p.v) { this.g.plantAt(this.area, i); return; }
    if (p.stage === 4) { sim.harvest(this.area, i); return; }
    if (sim.thirsty(this.area, i)) {
      const r = sim.water(this.area, i);
      if (r === 'empty') { audio.sfx('nope'); this.g.canEmpty(); }
      return;
    }
    audio.sfx('tap');
    fx.floatText(t('growing', { pea: peaName(p.v) }), x, y - TOP[p.stage] - 10, p.v === 'wonder' ? 'pea-wonder' : 'pea-' + p.v);
    if (p.plantEl) p.plantEl.classList.add('pop');
  }

  // ------------------------------------------------------------ objects
  tapBarrel() {
    const [x, y] = this.a.barrel;
    this.sim.refill();
    fx.puff('fx-splash', x, y - 120, { scale: 1, rise: 20 });
    fx.burst('fx-drop', x, y - 120, 5, { spread: 50, scale: 0.6, up: 40 });
  }
  refreshObjects() {
    const b = this.objects.table?.badge;
    if (b) { const n = this.sim.totalPods(); b.hidden = !n; b.textContent = n; }
  }
  objectPos(key) { return this.a[key] || null; }

  // ------------------------------------------------------------ decorations
  refreshSpots() {
    for (const e of this.spotEls) e.remove();
    for (const e of this.markers) e.remove();
    this.spotEls = []; this.markers = [];
    $('glow').querySelectorAll('.lamp').forEach((e) => e.remove());
    this.a.spots.forEach(([x, y], k) => {
      const id = this.st.spots[k];
      if (id) {
        const root = thing(x, y, 'decor');
        const img = spr('decor-' + id);
        root.append(img);
        const m = meta('decor-' + id);
        hit(root, -m.w / 2 + 10, -m.h + 10, m.w - 20, m.h - 10, () => { img.classList.remove('pop'); void img.offsetWidth; img.classList.add('pop'); audio.sfx('tap'); });
        $('things').append(root);
        this.spotEls.push(root);
        if (id === 'lantaarn') { const g = spr('fx-glow', x, y - 130, 1.3, 'lamp glowpulse'); g.style.display = this.part === 'night' || this.part === 'dusk' ? '' : 'none'; $('glow').append(g); }
      }
      if (this.placing) {
        const root = thing(x, y, 'marker');
        root.style.zIndex = 790;
        root.append(spr('ui-disc', 0, -40, 0.8), spr('ic-plus', 0, -40, 0.5));
        hit(root, -50, -90, 100, 100, () => this.g.placeAt(this.area, k));
        $('things').append(root);
        this.markers.push(root);
      }
    });
  }
  setPlacing(decorId) { this.placing = decorId; this.refreshSpots(); }

  // ------------------------------------------------------------ cats
  wantedCats() {
    const sim = this.sim, slots = this.a.cats.length, out = new Array(slots).fill(null);
    const orders = CATS.filter((c) => this.s.cats[c.id]?.order).map((c) => c.id);
    orders.slice(0, slots).forEach((id, k) => { out[k] = id; });
    const areas = sim.openAreas().map((a) => a.id);
    const here = CATS.filter((c) => sim.resident(c.id) && !orders.includes(c.id)).filter((c, k) => areas[k % areas.length] === this.area).map((c) => c.id);
    for (let k = slots - 1; k >= 0 && here.length; k--) if (!out[k]) out[k] = here.shift();
    // keep a cat on its spot when it is already sitting somewhere
    for (const [id, c] of this.cats) {
      const now = out.indexOf(id);
      if (now >= 0 && now !== c.slot && !out[c.slot]) { out[c.slot] = id; out[now] = null; }
    }
    return out;
  }

  refreshCats(animate = true) {
    const want = this.wantedCats();
    for (const [id, c] of [...this.cats]) {
      if (want[c.slot] === id) continue;
      c.root.classList.add('gone');
      c.root.style.transition = 'opacity .6s';
      c.root.style.opacity = 0;
      setTimeout(() => c.root.remove(), 650);
      this.cats.delete(id);
    }
    want.forEach((id, slot) => {
      if (!id) return;
      const order = this.s.cats[id]?.order;
      let c = this.cats.get(id);
      const sleepy = !order && (this.part === 'night' || (id.charCodeAt(0) + id.charCodeAt(1) + Math.floor(this.s.t / 200)) % 3 === 0);
      const pose = sleepy ? 'sleep' : 'sit';
      if (c && c.pose !== pose) { c.root.remove(); this.cats.delete(id); c = null; }
      if (!c) {
        const [x, y] = this.a.cats[slot];
        const root = thing(x, y, 'cat ' + pose);
        const body = spr(`cat-${id}-${pose}`, 0, 0, 1, 'body' + (animate ? ' pop' : ''));
        root.append(body);
        if (pose === 'sleep') root.append(spr('fx-zzz', 62, -92, 0.7, 'bob'));
        hit(root, -70, pose === 'sleep' ? -100 : -185, 140, pose === 'sleep' ? 100 : 185, () => this.g.tapCat(id));
        $('things').append(root);
        c = { root, body, slot, pose, blink: rand(2, 6), bubble: null };
        this.cats.set(id, c);
      }
      if (c.bubble) { c.bubble.remove(); c.bubble = null; }
      if (order) {
        // above the head, or beside it for cats in the front row (so it never covers a plot)
        const side = this.a.cats[c.slot][2];
        const b = side ? thing(side * 125, -50, 'bob') : thing(0, -196, 'bob');
        b.style.zIndex = 5;
        b.append(spr('ui-bubble-l'));
        hit(b, -70, -100, 140, 80, () => this.g.tapCat(id));
        const inn = document.createElement('div');
        inn.className = 'in';
        Object.assign(inn.style, { position: 'absolute', left: '-70px', top: '-100px', width: '140px', height: '70px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '3px', font: '700 28px Caveat, cursive' });
        const it = order.items[0];
        inn.append(ico('pea-' + it.v, 40), String(it.n));
        if (order.items.length > 1) inn.append(ico('pea-' + order.items[1].v, 30));
        if (this.sim.canDeliver(id)) inn.append(ico('ic-check', 30));
        b.append(inn);
        c.root.append(b);
        c.bubble = b;
      }
    });
  }
  catPos(id) { const c = this.cats.get(id); return c ? this.a.cats[c.slot] : null; }

  petCat(id, heart) {
    const c = this.cats.get(id);
    if (!c) return;
    const [x, y] = this.a.cats[c.slot];
    c.root.classList.remove('happy'); void c.root.offsetWidth; c.root.classList.add('happy');
    if (c.pose === 'sit') { swap(c.body, `cat-${id}-blink`); c.blink = 1.2; c.closed = true; }
    fx.burst('fx-heart', x, y - (c.pose === 'sit' ? 150 : 70), heart ? 5 : 2, { spread: 50, scale: 0.55, up: 60 });
  }

  // ------------------------------------------------------------ animals
  spawnCritter(id, x, y, o = {}) {
    const scale = o.scale || CRIT_SCALE[id] || 0.55;
    const root = thing(x, y, 'critter' + (o.air ? ' air' : ''));
    root.style.zIndex = o.z || Math.round(y) + 1;
    const body = spr('crit-' + id, 0, 0, scale, 'body');
    body.style.animationDelay = `${-rand(0, 2)}s`;
    if (id === 'vuurvliegje') root.append(spr('fx-glow', 0, 0, 0.7, 'glowpulse'));
    root.append(body);
    const m = meta('crit-' + id), w = Math.max(70, m.w * scale + 24), h = Math.max(70, m.h * scale + 24);
    const c = { id, root, life: o.life || rand(22, 34), x, y };
    hit(root, -w / 2, o.air ? -h / 2 : -h + 14, w, h, () => this.tapCritter(c));
    (o.glow ? $('glow') : $('things')).append(root);
    if (o.glow) root.style.pointerEvents = 'none';
    this.critters.push(c);
    return c;
  }
  removeCritter(c) {
    const k = this.critters.indexOf(c);
    if (k >= 0) this.critters.splice(k, 1);
    c.root.classList.add('gone');
    setTimeout(() => c.root.remove(), 820);
  }
  tapCritter(c) {
    if (c.done) return;
    c.done = true;
    fx.fly('crit-' + c.id, [c.x, c.y - 20], fx.stagePos($('btn-book')), { scale: CRIT_SCALE[c.id] || 0.55, endScale: 0.2, dur: 900, arc: 120, fade: true });
    fx.puff('fx-ring', c.x, c.y - 24, { scale: 0.8 });
    c.root.remove();
    this.critters.splice(this.critters.indexOf(c), 1);
    this.sim.spot(c.id);
  }
  maybeCritter() {
    if (this.critters.filter((c) => !c.ambient).length >= 2) return;
    const here = this.critters.map((c) => c.id);
    const list = this.sim.crittersFor(this.area).filter((c) => !here.includes(c.id));
    if (!list.length) return;
    // animals not in the diary yet turn up a little sooner
    const pool = list.flatMap((c) => (this.s.critters[c.id] ? [c] : [c, c, c]));
    const c = pick(pool), perch = this.a.perch || {};
    const plotsAt = (min, exact) => this.st.plots.map((p, i) => [p, i]).filter(([p]) => p.v && (exact ? p.stage === min : p.stage >= min));
    if (c.on === 'plant' || c.on === 'flower') {
      const cand = plotsAt(c.on === 'flower' ? 3 : 2, c.on === 'flower');
      if (!cand.length) return;
      const [, i] = pick(cand), [x, y] = this.plotPos(i);
      if (c.on === 'flower') this.spawnCritter(c.id, x + rand(-45, 45), y - rand(150, 215), { air: true, z: 760 });
      else this.spawnCritter(c.id, x + rand(-30, 30), y - rand(90, 190), { air: true, z: Math.round(y) + 2, life: rand(18, 26) });
      return;
    }
    const where = c.on === 'tree' ? perch.tree : c.on === 'air' ? perch.air : perch.ground;
    if (!where || !where.length) return;
    let pos = pick(where);
    if (this.area === 'eik' && c.id === 'uil') pos = where[0];
    if (this.area === 'eik' && c.id === 'eekhoorn') pos = where[1] || where[0];
    if (this.critters.some((k) => Math.abs(k.x - pos[0]) < 40 && Math.abs(k.y - pos[1]) < 40)) return;
    this.spawnCritter(c.id, pos[0], pos[1], { air: c.on === 'air', z: c.on === 'ground' ? 0 : 760 });
  }
  setRainbow(on) {
    if (on && !this.bowEl) {
      const root = thing(640, 470, 'rainbow');
      root.style.animation = 'fade-in 3s';
      root.append(spr('crit-regenboog'));
      const c = { id: 'regenboog', root, life: 999, x: 640, y: 300, ambient: true };
      hit(root, -330, -340, 660, 200, () => { if (!c.done) { c.done = true; fx.burst('fx-spark', 640, 230, 8, { spread: 220, scale: 0.7 }); this.sim.spot('regenboog'); } });
      $('sky').append(root);
      root.style.pointerEvents = 'none';
      this.bowEl = root;
    } else if (!on && this.bowEl) {
      const e = this.bowEl; this.bowEl = null;
      e.style.transition = 'opacity 4s'; e.style.opacity = 0;
      setTimeout(() => e.remove(), 4100);
    }
  }

  // ------------------------------------------------------------ sky, day and night, rain
  buildSky() {
    const [x, y] = SKY[this.area] || SKY.plek;
    this.moon = spr('fx-moon', x, y, 0.9);
    this.moon.style.transition = 'opacity 10s';
    $('glow').append(this.moon);
    this.stars = [];
    for (let k = 0; k < 9; k++) {
      const s = spr('fx-star', 60 + ((k * 137 + this.area.length * 61) % 1160), 118 + ((k * 53) % 90), 0.9, 'twinkle');
      s.style.animationDelay = `${-k * 0.7}s`;
      s.style.transition = 'visibility 0s';
      $('glow').append(s);
      this.stars.push(s);
    }
    this.flies = [];
    for (let k = 0; k < 5; k++) {
      const f = spr('fx-glow', 120 + ((k * 263) % 1040), 330 + ((k * 97) % 300), 0.22, 'twinkle');
      f.style.animationDuration = `${3 + k * 0.6}s`;
      f.style.animationDelay = `${-k}s`;
      $('glow').append(f);
      this.flies.push(f);
    }
  }
  applyPart(instant = false) {
    const part = this.sim.part();
    const tint = $('tint');
    if (instant) { tint.style.transition = 'none'; }
    tint.className = [part === 'day' ? '' : part, this.rainOn ? 'rainy' : ''].join(' ').trim();
    if (instant) { void tint.offsetWidth; tint.style.transition = ''; }
    const dark = part === 'night';
    if (this.moon) { if (instant) this.moon.style.transition = 'none'; this.moon.style.opacity = dark || part === 'dusk' ? 1 : 0; if (instant) { void this.moon.offsetWidth; this.moon.style.transition = 'opacity 10s'; } }
    for (const s of this.stars || []) s.style.display = dark ? '' : 'none';
    for (const f of this.flies || []) f.style.display = dark ? '' : 'none';
    $('glow').querySelectorAll('.lamp').forEach((e) => { e.style.display = dark || part === 'dusk' ? '' : 'none'; });
    if (part !== this.part) {
      const was = this.part;
      this.part = part;
      if (was) this.refreshCats();
    }
  }
  setRain(on, instant = false) {
    if (on === this.rainOn && !instant) return;
    this.rainOn = on;
    const box = $('rain');
    box.replaceChildren();
    $('sky').querySelectorAll('.cloud').forEach((e) => e.remove());
    if (on) {
      for (let k = 0; k < 26; k++) {
        const r = spr('fx-rain', (k * 57) % 1400, 0, 1, 'rainstreak');
        r.style.animationDuration = `${0.9 + (k % 5) * 0.12}s`;
        r.style.animationDelay = `${-((k * 0.37) % 1)}s`;
        box.append(r);
      }
      [[240, 120], [700, 100], [1100, 130]].forEach(([x, y], k) => {
        const c = spr('fx-cloud', x, y, 1, 'cloud');
        c.style.animationDelay = `${-k * 5}s`;
        $('sky').append(c);
      });
    }
    this.applyPart(instant);
  }

  // ------------------------------------------------------------ things that happen (from the rules)
  on(type, d) {
    const here = d && d.area === this.area;
    const pos = (i) => this.plotPos(i);
    switch (type) {
      case 'plant': if (here) { this.refreshPlot(d.i); const [x, y] = pos(d.i); fx.puff('fx-poof', x, y - 14, { scale: 0.5, rise: 10 }); } break;
      case 'water':
        if (here) {
          const [x, y] = pos(d.i), top = TOP[this.st.plots[d.i].stage];
          fx.puff('fx-can', x + 16, y - top - 14, { scale: 0.8, dur: 900, from: 1, to: 1 });
          for (let k = 0; k < 4; k++) fx.fly('fx-drop', [x + 12 - k * 5, y - top - 8], [x + rand(-24, 24), y - 12], { scale: 0.55, dur: 480, delay: 120 + k * 110, arc: -10, fade: true });
          setTimeout(() => this.refreshPlot(d.i), 420);
          if (!d.free && Math.random() < 0.12) setTimeout(() => { if (this.area === d.area) this.spawnCritter('regenworm', x + 44, y + 6, { life: 14 }); }, 900);
        }
        break;
      case 'grow': if (here) { this.refreshPlot(d.i); if (d.stage === 4) { const [x, y] = pos(d.i); fx.burst('fx-spark', x, y - 140, 5, { spread: 80, scale: 0.6 }); } } break;
      case 'reveal': if (here) { const [x, y] = pos(d.i); fx.burst('fx-spark', x, y - 140, 10, { spread: 130, scale: 0.8, dur: 1400 }); } break;
      case 'harvest':
        if (here) {
          const [x, y] = pos(d.i);
          const to = this.objects.table ? [this.a.table[0], this.a.table[1] - 90] : fx.stagePos($('btn-shell'));
          for (let k = 0; k < d.n; k++) fx.fly('pod-' + d.v, [x + rand(-30, 30), y - rand(60, 200)], to, { scale: 0.34, endScale: 0.2, dur: 750, delay: k * 90, arc: 90, spin: rand(-80, 80) });
          fx.puff('fx-poof', x, y - 90, { scale: 1, rise: 26 });
          fx.burst('fx-leaf', x, y - 120, 6, { spread: 80, scale: 0.8, up: -30 });
          fx.floatText('+' + d.n, x, y - 250, 'ic-doppen');
          this.refreshPlot(d.i);
        }
        break;
      case 'cross':
        if (here) {
          const [ax, ay] = pos(d.a), [bx, by] = pos(d.b);
          fx.fly('crit-bij', [bx, by - 190], [ax, ay - 190], { scale: 0.34, dur: 1500, arc: 60 }).then(() => this.refreshPlot(d.a));
          fx.fly('crit-bij', [ax, ay - 170], [bx, by - 170], { scale: 0.3, dur: 1700, delay: 300, arc: 40 }).then(() => this.refreshPlot(d.b));
        }
        break;
      case 'snail': if (here) this.refreshPlot(d.i); break;
      case 'snailGone': if (here) { this.refreshPlot(d.i); const [x, y] = pos(d.i); fx.fly('crit-slak', [x + 34, y - 6], [x + 150, y + 30], { scale: CRIT_SCALE.slak, dur: 1600, arc: 10, fade: true }); } break;
      case 'buy': if (d.kind === 'plot' && here) { this.plots.forEach((_, i) => this.refreshPlot(i)); const [x, y] = pos(d.i); fx.puff('fx-poof', x, y - 50, { scale: 1.2, rise: 30 }); fx.burst('fx-spark', x, y - 60, 6, { spread: 70 }); } break;
      case 'decor': this.refreshSpots(); if (here && !d.stored) { const [x, y] = this.a.spots[d.spot]; fx.puff('fx-poof', x, y - 50, { scale: 1.1, rise: 24 }); fx.burst('fx-spark', x, y - 70, 6, { spread: 80 }); } break;
      case 'order': case 'deliver': case 'dismiss': case 'friend': this.refreshCats(); break;
      case 'shell': case 'refill': break;
      case 'rain': this.setRain(d.on); if (d.on) this.plots.forEach((_, i) => this.refreshPlot(i)); break;
      case 'rainbow': this.setRainbow(true); break;
      default: break;
    }
    if (type === 'harvest' || type === 'shell') this.refreshObjects();
    // peas changed: the tick mark in a cat's bubble may change
    if (type === 'shell' || type === 'helper' || type === 'task') this.refreshCats();
  }

  // called a few times a second
  tick(dt) {
    if (this.sim.part() !== this.part) this.applyPart();
    if (this.bowEl && !this.sim.rainbow()) this.setRainbow(false);
    if (this.bowEl) this.bowEl.style.pointerEvents = '';
    for (const [id, c] of this.cats) {
      if (c.pose !== 'sit') continue;
      c.blink -= dt;
      if (c.blink <= 0) {
        if (c.closed) { swap(c.body, `cat-${id}-sit`); c.closed = false; c.blink = rand(2.5, 7); } else { swap(c.body, `cat-${id}-blink`); c.closed = true; c.blink = 0.22; }
      }
    }
    for (const c of [...this.critters]) { c.life -= dt; if (c.life <= 0) this.removeCritter(c); }
    this.critT -= dt;
    if (this.critT <= 0) { this.critT = rand(14, 26); this.maybeCritter(); }
  }
}

export { CRITTER, DAY_LENGTH, has };
