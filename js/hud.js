// Counters and buttons on top of the garden.
import { CATS, AREAS, CAN_SIZES } from './core/data.js';
import { bgUrl, paintIcons } from './sprites.js';
import { t } from './i18n.js';

const $ = (id) => document.getElementById(id);

export class Hud {
  constructor(game) {
    this.g = game;
    this.sim = game.sim;
    this.s = game.sim.s;
    this.dirty = false;
    paintIcons($('stage'));
    const on = (id, fn) => $(id).addEventListener('click', fn);
    on('btn-peas', () => game.openSeeds());
    on('btn-seed', () => game.openSeeds());
    on('btn-level', () => game.openTasks());
    on('quest', () => game.openTasks());
    on('btn-book', () => game.openBook());
    on('btn-settings', () => game.openSettings());
    on('btn-can', () => game.tapCan());
    on('btn-shell', () => game.openShell());
    on('btn-cats', () => game.openOrders());
    on('btn-shop', () => game.openShop());
    on('btn-map', () => game.openMap());
    on('placing-cancel', () => game.stopPlacing());
  }

  show(on) { $('hud').hidden = !on; }
  touch() {
    if (this.dirty) return;
    this.dirty = true;
    requestAnimationFrame(() => { this.dirty = false; this.refresh(); });
  }

  refresh() {
    const sim = this.sim, s = this.s;
    $('lvl-n').textContent = s.level;
    $('n-peas').textContent = sim.totalPeas();
    $('n-hearts').textContent = s.hearts;
    const need = sim.xpNeeded();
    $('xp-fill').style.width = (need ? Math.min(100, (s.xp / need) * 100) : 100) + '%';

    // watering can: one drop per watering left
    const pips = $('can-pips'), size = CAN_SIZES[s.canLevel];
    if (pips.children.length !== size) pips.replaceChildren(...Array.from({ length: size }, () => document.createElement('i')));
    [...pips.children].forEach((p, k) => p.classList.toggle('off', k >= s.can));
    $('btn-can').classList.toggle('pulse', s.can === 0 && !sim.raining());

    // seed in hand
    const seed = this.g.currentSeed();
    $('seed-ico').style.backgroundImage = bgUrl(seed === 'wonder' ? 'pea-wonder' : 'pea-' + seed);
    const sn = $('seed-n'), have = seed === 'wonder' ? s.wonder.length : sim.peasOf(seed);
    sn.hidden = false; sn.textContent = have;

    const badge = (id, n) => { const b = $(id); b.hidden = !n; if (n && !b.classList.contains('dot')) b.textContent = n; };
    badge('shell-n', sim.totalPods());
    badge('cats-n', CATS.filter((c) => s.cats[c.id]?.order).length);
    $('btn-cats').classList.toggle('pulse', CATS.some((c) => sim.canDeliver(c.id)));
    // a dot on the map when a plant elsewhere is ripe or thirsty, or a new place can be opened
    let elsewhere = false;
    for (const a of AREAS) {
      const st = s.areas[a.id];
      if (!st) { if (a.cost && s.level >= a.level && sim.canAfford(a.cost)) elsewhere = true; continue; }
      if (a.id === s.area) continue;
      if (st.plots.some((p, i) => p.v && (p.stage === 4 || sim.thirsty(a.id, i)))) elsewhere = true;
    }
    badge('map-n', elsewhere ? 1 : 0);
    $('btn-shop').hidden = s.level < 2;
    $('btn-map').hidden = s.level < 3 && Object.keys(s.areas).length < 2;
    $('btn-cats').hidden = !Object.keys(s.cats).length;

    this.quest();
  }

  // the card at the top: the next first step, or the task that is furthest along
  quest() {
    const sim = this.sim, s = this.s, q = $('quest');
    let text, have = 0, n = 0, icon = 'ic-star', ready = false;
    const step = sim.tutorialStep();
    if (step) {
      text = t('tut_' + step);
      icon = { plant: 'ic-seed', water: 'ic-can', harvest: 'ic-basket', shell: 'ic-doppen', more: 'ic-basket', order: 'cat-mies-face', refill: 'ic-drop', friend: 'cat-mies-face', cross: 'crit-bij', wonder: 'pea-wonder' }[step];
      if (step === 'more') { n = 3; have = Math.min(3, s.stats.harvests || 0); }
      if (step === 'shell') { n = 3; have = Math.min(3, s.stats.pods || 0); }
    } else if (s.tasks.length) {
      const done = s.tasks.find((k) => sim.taskDone(k));
      const best = done || [...s.tasks].sort((a, b) => sim.taskHave(b) / b.n - sim.taskHave(a) / a.n)[0];
      text = done ? t('task_claim') : this.g.taskText(best);
      have = sim.taskHave(best); n = best.n; ready = !!done;
      icon = done ? 'ic-gift' : this.g.taskIcon(best);
    } else text = t('tut_done');
    $('q-text').textContent = text;
    $('q-ico').style.backgroundImage = bgUrl(icon);
    $('q-bar').hidden = !n;
    if (n) { $('q-fill').style.width = (have / n) * 100 + '%'; $('q-num').textContent = `${have}/${n}`; }
    q.classList.toggle('ready', ready);
  }
}
