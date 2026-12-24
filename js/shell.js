// The shelling table: swipe or tap the pods, the peas hop into the bowl.
import { spr, swap } from './sprites.js';
import * as fx from './fx.js';
import { t } from './i18n.js';
import { audio } from './audio.js';

const $ = (id) => document.getElementById(id);
const rand = (a, b) => a + Math.random() * (b - a);
const SLOTS = [[190, 290], [370, 270], [550, 295], [725, 275], [200, 500], [385, 520], [560, 495], [730, 525]];
const BOWL = [1030, 440, 108, 66]; // centre x, y and how far the peas spread

export class Shelling {
  constructor(game) {
    this.g = game;
    this.sim = game.sim;
    this.shown = new Array(SLOTS.length).fill(null); // { v, el, done }
    this.count = 0;
    this.step = 0;
    this.bowl = [];
    const pods = $('shell-pods');
    const at = (ev) => {
      const el = document.elementFromPoint(ev.clientX, ev.clientY);
      const pod = el && el.closest('.pod');
      if (pod) this.openPod(Number(pod.dataset.slot));
    };
    pods.addEventListener('pointerdown', (ev) => { this.down = true; at(ev); });
    pods.addEventListener('pointermove', (ev) => { if (this.down || ev.pointerType === 'touch') at(ev); });
    window.addEventListener('pointerup', () => { this.down = false; });
    $('shell-back').addEventListener('click', () => this.close());
  }

  isOpen() { return !$('shell').hidden; }

  open() {
    if (!this.sim.totalPods()) { audio.sfx('nope'); fx.toast(t('pods_none'), 'ic-doppen'); return; }
    $('shell-bg').replaceChildren(spr('bg-tafel'));
    $('shell-pods').replaceChildren();
    $('shell-bowl').replaceChildren();
    this.shown.fill(null);
    this.bowl = [];
    this.count = 0;
    this.step = 0;
    $('shell-n-peas').textContent = '0';
    $('shell').hidden = false;
    audio.sfx('open');
    this.fill();
    this.message();
  }
  close() {
    if (!this.isOpen()) return;
    $('shell').hidden = true;
    audio.sfx('close');
    this.g.afterShell();
  }

  // pods lying on the table are still in stock until they are opened
  free(v) { return this.sim.podsOf(v) - this.shown.filter((p) => p && !p.done && p.v === v).length; }
  fill() {
    for (let k = 0; k < SLOTS.length; k++) {
      if (this.shown[k]) continue;
      const v = Object.keys(this.sim.s.pods).find((id) => this.free(id) > 0);
      if (!v) break;
      const [x, y] = SLOTS[k];
      const wrap = document.createElement('div');
      wrap.className = 'pod in';
      wrap.dataset.slot = k;
      Object.assign(wrap.style, { left: x + rand(-14, 14) + 'px', top: y + rand(-14, 14) + 'px', width: '0', height: '0' });
      const img = spr('pod-' + v, 0, 0, 1);
      img.style.transform = `rotate(${rand(-16, 16)}deg)`;
      img.style.pointerEvents = 'auto';
      wrap.append(img);
      $('shell-pods').append(wrap);
      this.shown[k] = { v, el: wrap, img, done: false };
    }
  }
  // a helper cat took pods away while the table is open
  sync() {
    if (!this.isOpen()) return;
    this.shown.forEach((p, k) => {
      if (p && !p.done && this.free(p.v) < 0) { p.el.remove(); this.shown[k] = null; }
    });
    this.fill();
    this.message();
  }

  openPod(k) {
    const p = this.shown[k];
    if (!p || p.done) return;
    const r = this.sim.shell(p.v);
    if (!r) { p.el.remove(); this.shown[k] = null; return; }
    p.done = true;
    swap(p.img, 'podopen-' + p.v);
    const m = p.img.style;
    m.width = '240px'; m.height = '110px'; m.left = '-120px'; m.top = '-55px';
    p.el.classList.remove('in');
    p.el.classList.add('open');
    audio.sfx('pop');
    const x = parseFloat(p.el.style.left), y = parseFloat(p.el.style.top);
    for (let i = 0; i < r.n; i++) {
      const a = Math.random() * Math.PI * 2, d = Math.sqrt(Math.random());
      const to = [BOWL[0] + Math.cos(a) * d * BOWL[2], BOWL[1] + Math.sin(a) * d * BOWL[3]];
      const delay = 90 + i * 85;
      fx.fly('pea-' + p.v, [x - 70 + i * (140 / Math.max(1, r.n - 1)), y], to, { scale: 0.72, endScale: 0.62, dur: 520, delay, arc: 120, parent: $('shell-fx') });
      const step = this.step++ % 13;
      setTimeout(() => {
        if (!this.isOpen()) return;
        audio.sfx('pea', { step });
        const pea = spr('pea-' + p.v, to[0], to[1], 0.62);
        $('shell-bowl').append(pea);
        this.bowl.push(pea);
        if (this.bowl.length > 70) this.bowl.shift().remove();
      }, delay + 520);
    }
    this.count += r.n;
    $('shell-n-peas').textContent = this.count;
    fx.floatText('+' + r.n, x, y - 50, 'pea-' + p.v, { parent: $('shell-fx') });
    if (r.lucky) {
      audio.sfx('lucky');
      fx.burst('fx-spark', x, y, 8, { spread: 110, scale: 0.8, parent: $('shell-fx') });
      fx.floatText(t('shell_lucky'), x, y - 100, null, { parent: $('shell-fx'), dur: 1900 });
    }
    setTimeout(() => { if (this.shown[k] === p) { p.el.remove(); this.shown[k] = null; } this.fill(); this.message(); }, 1050);
    this.message();
  }

  message() {
    const left = this.sim.totalPods(), onTable = this.shown.some((p) => p && !p.done);
    const m = $('shell-msg');
    if (!left && !onTable) { m.innerHTML = `${t('shell_done')}<small>${t('shell_count', { n: this.count })}</small>`; $('shell-back').classList.add('pulse'); } else { m.innerHTML = `<small>${this.count ? t('shell_left', { n: left }) : t('shell_hint')}</small>`; $('shell-back').classList.remove('pulse'); }
  }
}
