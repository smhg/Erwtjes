// Erwtjes: start-up and the glue between the rules (core/sim.js), the garden (scene.js),
// the counters (hud.js), the panels (panels.js), the shelling table (shell.js) and the sounds.
import { Sim } from './core/sim.js';
import { AREA, CAT, CAN_SIZES } from './core/data.js';
import { state, persist, wipe, isNewGame } from './store.js';
import { setLang, guessLang, lang, t, peaName, catName, catText, peaText, critName, critText, decorName, stickerName, areaName } from './i18n.js';
import { spr, allIds, preload, bgUrl, icoHtml } from './sprites.js';
import { Scene } from './scene.js';
import { Hud } from './hud.js';
import { Panels } from './panels.js';
import { Shelling } from './shell.js';
import * as fx from './fx.js';
import { audio } from './audio.js';

const $ = (id) => document.getElementById(id);
const debug = new URLSearchParams(location.search).has('debug');
const prefs = state.prefs;
setLang(prefs.lang || guessLang());

const game = { paused: true };
const sim = new Sim(state, { emit: (type, d) => onEvent(type, d) });
game.sim = sim;
const scene = new Scene(game);
const hud = new Hud(game);
const panels = new Panels(game);
const shelling = new Shelling(game);
Object.assign(game, { scene, hud, panels, shelling });

// ---------------------------------------------------------------- what the garden and the buttons ask for
let installEvent = null;
Object.assign(game, {
  currentSeed() {
    if (prefs.seed === 'wonder' && !state.wonder.length) prefs.seed = prefs.lastSeed || 'groen';
    if (prefs.seed !== 'wonder' && !sim.knows(prefs.seed)) prefs.seed = 'groen';
    return prefs.seed;
  },
  setSeed(v) {
    if (prefs.seed !== 'wonder') prefs.lastSeed = prefs.seed;
    prefs.seed = v;
    hud.touch();
  },
  plantAt(area, i) {
    // with more than one kind to choose from, the very first time shows the seed box
    if (!state.seen.seedbox && state.known.length > 1) { state.seen.seedbox = 1; panels.seeds((v) => sim.plant(area, i, v)); return; }
    sim.plant(area, i, game.currentSeed());
  },
  openSeeds() { panels.seeds(); },
  tapLockedPlot(area, i) {
    const np = sim.nextPlot(area);
    if (!np || np.i !== i || state.level < 2) { audio.sfx('nope'); fx.toast(t('plot_locked'), 'ic-lock'); return; }
    panels.open(`<div class="popup"><span class="big-art" style="width:150px;height:130px;background-image:${bgUrl('plot-locked')}"></span><h2>${t('plot_buy')}</h2>
      <div class="buttons"><button class="btn green" data-act="buy">${t('shop_buy')} ${panels.costHtml(np.cost)}</button></div></div>`, '', {
      buy: () => { if (sim.buyPlot(area)) panels.close(true); else { audio.sfx('nope'); fx.toast(t('shop_need')); } },
    });
  },
  canEmpty() {
    const b = scene.objectPos('barrel');
    fx.toast(t(b ? 'can_empty' : 'can_empty_beek'), 'ic-drop');
    if (b) scene.objects.barrel.img.classList.add('bob');
  },
  tapCan() {
    audio.sfx('tap');
    if (AREA[state.area].moist) { fx.toast(t('moist_here'), 'ic-drop'); return; }
    if (state.can < CAN_SIZES[state.canLevel]) game.canEmpty();
  },
  tapCat(id) {
    if (state.cats[id]?.order) { panels.cat(id); return; }
    sim.pet(id);
  },
  openShell() { panels.close(true); shelling.open(); },
  afterShell() { hud.touch(); scene.refreshObjects(); scene.refreshCats(); panels.next(); },
  openMap() { panels.close(true); panels.openMap(); },
  openShop() { panels.shop(); },
  openOrders() { panels.orders(); },
  openBook() { panels.book(); },
  openTasks() { panels.tasks(); },
  openSettings() { panels.settings(); },
  travel(id) {
    const stage = $('scene');
    audio.sfx('page');
    stage.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, fill: 'forwards' }).onfinish = () => {
      scene.show(id);
      hud.refresh();
      stage.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 320, fill: 'forwards' });
    };
  },
  startPlacing(id) {
    scene.setPlacing(id);
    $('placing-text').innerHTML = `${icoHtml('decor-' + id, 44)} ${t('place_pick')}`;
    $('placing').hidden = false;
  },
  stopPlacing() { scene.setPlacing(null); $('placing').hidden = true; },
  placeAt(area, k) {
    const id = scene.placing;
    game.stopPlacing();
    if (sim.placeDecor(id, area, k)) fx.toast(t('place_done'), 'decor-' + id);
  },
  taskText(k) { return t('task_' + k.kind, { n: k.n, pea: k.v ? peaName(k.v) : '' }); },
  taskIcon(k) { return { harvest: 'ic-basket', pods: 'ic-doppen', orders: 'ic-paw', pets: 'ic-cat', waters: 'ic-can', spots: 'ic-critter', grow: 'pea-' + k.v }[k.kind]; },
  setLanguage(code) {
    prefs.lang = code;
    setLang(code);
    paintTitle();
    hud.refresh();
    persist();
  },
  canInstall() { return !!installEvent; },
  install() { if (installEvent) { installEvent.prompt(); installEvent = null; panels.close(); } },
  resetAll() { wipe(); location.reload(); },
});

// ---------------------------------------------------------------- things that happen
function onEvent(type, d) {
  scene.on(type, d);
  hud.touch();
  const here = d && d.area === state.area;
  switch (type) {
    case 'plant': if (here) audio.sfx('plant'); break;
    case 'water': if (here) audio.sfx('water'); break;
    case 'refill': audio.sfx('refill'); fx.toast(t('can_full'), 'ic-can'); break;
    case 'grow': if (here) audio.sfx(d.stage === 4 ? 'ready' : 'grow'); break;
    case 'harvest':
      if (here) audio.sfx('harvest');
      if (d.wonder) {
        game.setSeed('wonder');
        panels.card({ ribbon: t('wonder'), art: 'pea-wonder', text: t('wonder_found'), sound: 'wonder' });
      } else if (d.bonus && here) fx.toast(t('bonus_found', { pea: peaName(d.bonus) }), 'crit-bij');
      break;
    case 'shell': if (d.by) shelling.sync(); break;
    case 'cross':
      if (here) { audio.sfx('bee'); fx.toast(t('cross_bee'), 'crit-bij'); }
      break;
    case 'discover':
      panels.card({ ribbon: t('new_pea'), art: 'plant-pods-' + d.v, title: `${icoHtml('pea-' + d.v, 44)} ${peaName(d.v)}`, text: peaText(d.v), sound: 'discover' });
      break;
    case 'order':
      audio.sfx('order');
      if (!state.seen['cat:' + d.cat]) {
        state.seen['cat:' + d.cat] = 1;
        panels.card({ ribbon: t('cat_new'), art: `cat-${d.cat}-sit`, title: catName(d.cat), text: catText(d.cat), sound: 'meow' });
      }
      break;
    case 'deliver': {
      audio.sfx('deliver');
      const pos = scene.catPos(d.cat) || [640, 420];
      fx.floatText('+' + d.hearts, pos[0], pos[1] - 210, 'ic-heart');
      fx.burst('fx-heart', pos[0], pos[1] - 150, 6, { spread: 70, scale: 0.6, up: 70 });
      fx.toast(t('order_thanks'), `cat-${d.cat}-face`);
      break;
    }
    case 'friend': friendCard(d); break;
    case 'pet':
      scene.petCat(d.cat, d.heart);
      audio.sfx(Math.random() < 0.25 ? 'meow' : 'purr');
      if (d.heart) { audio.sfx('heart'); const pos = scene.catPos(d.cat); if (pos) fx.floatText('+1', pos[0], pos[1] - 200, 'ic-heart'); }
      break;
    case 'level': levelCard(d); break;
    case 'sticker': audio.sfx('sticker'); fx.toast(`${t('sticker_new')} ${stickerName(d.id)}`, 'ic-sticker'); break;
    case 'spot':
      audio.sfx('spot');
      if (d.first) panels.card({ ribbon: t('nature_new'), art: 'crit-' + d.id, wide: d.id === 'regenboog', title: critName(d.id), text: critText(d.id) });
      break;
    case 'snail': if (here) audio.sfx('snail'); break;
    case 'snailGone': if (here && !d.by) fx.toast(t('snail_gone'), 'crit-slak'); break;
    case 'rain': audio.setRain(d.on); if (d.on) fx.toast(t('rain'), 'ic-rain'); break;
    case 'rainbow': fx.toast(t('rainbow'), 'ic-sun'); break;
    case 'helper':
      if (d.role === 'vinder') fx.toast(t('helper_found', { name: catName(d.cat), n: d.n, pea: peaName(d.v) }), `cat-${d.cat}-face`);
      if (d.role === 'ster') { audio.sfx('star'); fx.toast(t('helper_star', { name: catName(d.cat), n: d.n, pea: peaName(d.v) }), `cat-${d.cat}-face`); }
      break;
    case 'buy':
      audio.sfx('buy');
      if (d.kind === 'area') panels.card({ ribbon: t('area_new'), art: 'ic-map', title: areaName(d.id), text: t(`area_${d.id}_d`) });
      break;
    case 'decor': audio.sfx('place'); break;
    case 'task': audio.sfx('deliver'); break;
    case 'tut': audio.sfx('heart'); if (!d.next) fx.toast(t('tut_done'), 'ic-star'); break;
    default: break;
  }
}

function friendCard(d) {
  const name = catName(d.cat), r = d.reward, art = `cat-${d.cat}-blink`;
  let text = '';
  if (!r) text = '';
  else if (r.kind === 'peas') text = t('friend_gift_peas', { name, n: r.n, pea: peaName(r.v) });
  else if (r.kind === 'decor') text = t('friend_gift_decor', { name, decor: decorName(r.id) });
  else if (r.kind === 'hint') {
    const c = panels.peaSource(r.v);
    text = `${t('friend_hint', { name })}<br><span class="recipe">${icoHtml('pea-' + c.a)}+${icoHtml('pea-' + c.b)}= ?</span><br>${t('hint_recipe', { a: peaName(c.a), b: peaName(c.b) })}`;
  } else if (r.kind === 'movein') text = `${t('friend_movein', { name })}<br>${name} ${t('role_' + r.role)}.`;
  const title = d.level === 5 ? t('friend_best', { name }) : t('friend_up', { name });
  panels.card({ ribbon: t('friendship'), art, title, text, extra: `<div class="center">${panels.heartsHtml(d.level)}</div>`, sound: 'heart' });
}

function levelCard(d) {
  const items = d.unlocks.map((u) => {
    if (u.kind === 'feature') return `<div class="unlock">${icoHtml(u.id === 'shop' ? 'ic-shop' : 'ic-decor')}${t('unlock_' + u.id)}</div>`;
    if (u.kind === 'area') return `<div class="unlock">${icoHtml('ic-map')}${t('unlock_area', { area: areaName(u.id) })}</div>`;
    if (u.kind === 'cat') return `<div class="unlock">${icoHtml('ic-cat')}${t('unlock_cat')}</div>`;
    return `<div class="unlock">${icoHtml('decor-' + u.id)}${decorName(u.id)}</div>`;
  }).join('');
  panels.card({ ribbon: t('level_up', { n: d.level }), art: 'ic-star', extra: items ? `<p>${t('level_new')}</p><div class="unlocks">${items}</div>` : '', sound: 'levelup' });
}

// ---------------------------------------------------------------- the pointing hand of the first steps
function updatePointer() {
  const step = sim.tutorialStep();
  if (!step || panels.busy() || scene.placing || panels.queue.length) { fx.pointAt(null); return; }
  const a = AREA[state.area], st = state.areas[state.area];
  const find = (test) => { const i = st.plots.findIndex((p, k) => p.open && test(p, k)); return i < 0 ? null : [a.plots[i][0] + 12, a.plots[i][1] - 46]; };
  let pos = null;
  if (step === 'plant') pos = find((p) => !p.v);
  else if (step === 'water') pos = find((p, k) => sim.thirsty(state.area, k));
  else if (step === 'harvest' || step === 'more') pos = find((p) => p.v && p.stage === 4) || find((p, k) => sim.thirsty(state.area, k)) || (step === 'more' ? find((p) => !p.v) : null);
  else if (step === 'shell') { if (sim.totalPods()) pos = a.table ? [a.table[0] + 20, a.table[1] - 70] : fx.stagePos($('btn-shell')); else pos = find((p) => p.v && p.stage === 4) || find((p, k) => sim.thirsty(state.area, k)) || find((p) => !p.v); }
  else if (step === 'order') { const c = scene.catPos('mies'); if (c) pos = [c[0] + 20, c[1] - 110]; }
  else if (step === 'refill' && a.barrel) pos = [a.barrel[0] + 14, a.barrel[1] - 80];
  fx.pointAt(pos);
}

// ---------------------------------------------------------------- time
let lastTick = 0, lastSave = 0, lastPart = null, hiddenAt = 0;
function tick() {
  const now = performance.now();
  const dt = Math.min(1, (now - lastTick) / 1000);
  lastTick = now;
  if (game.paused) return;
  sim.tick(dt);
  scene.tick(dt);
  updatePointer();
  const part = sim.part();
  if (part !== lastPart) {
    if (lastPart) { if (part === 'night') fx.toast(t('night'), 'ic-moon'); if (part === 'day' && lastPart === 'dawn') fx.toast(t('morning'), 'ic-sun'); }
    lastPart = part;
    audio.setNight(part === 'night');
  }
  if (now - lastSave > 5000) { lastSave = now; persist(); }
}

function welcomeBack(seconds) {
  const ripe = sim.away(seconds);
  if (ripe > 0) panels.card({ art: 'ic-basket', text: t('away', { n: ripe }) });
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) { hiddenAt = Date.now(); if (!game.paused) persist(); audio.suspend(); } else {
    audio.resume();
    if (!game.paused && hiddenAt) { const gone = (Date.now() - hiddenAt) / 1000; if (gone > 20) { welcomeBack(gone); scene.show(state.area); hud.refresh(); } }
    lastTick = performance.now();
  }
});
window.addEventListener('pagehide', () => { if (!game.paused) persist(); });

// ---------------------------------------------------------------- start screen
function fit() {
  const k = Math.min(innerWidth / 1280, innerHeight / 800);
  document.documentElement.style.setProperty('--k', k);
}
addEventListener('resize', fit);
fit();

function paintTitle() {
  $('title-name').textContent = t('title');
  $('title-sub').textContent = t('subtitle');
  $('btn-play').textContent = t('play');
  $('turn-text').textContent = t('turn');
  document.querySelectorAll('#title-langs .lang').forEach((b) => b.classList.toggle('on', b.dataset.lang === lang()));
  document.title = t('title');
}
document.querySelectorAll('#title-langs .lang').forEach((b) => b.addEventListener('click', () => game.setLanguage(b.dataset.lang)));
paintTitle();
$('title-bg').append(spr('bg-' + state.area));

function start() {
  audio.unlock();
  audio.setSfx(prefs.sfx);
  audio.setMusic(prefs.music);
  audio.sfx('open');
  if (!prefs.lang) prefs.lang = lang();
  const fresh = isNewGame();
  const gone = fresh ? 0 : (Date.now() - state.last) / 1000;
  scene.show(state.area);
  hud.show(true);
  if (gone > 20) { welcomeBack(gone); scene.show(state.area); }
  hud.refresh();
  $('title').classList.add('out');
  setTimeout(() => { $('title').hidden = true; }, 650);
  game.paused = false;
  lastTick = performance.now();
  if (sim.raining()) audio.setRain(true);
  persist();
  panels.next();
}
$('btn-play').addEventListener('click', start);

// first what the opening view needs, then everything else, so nothing pops in later
const first = allIds().filter((id) => id.startsWith('ui-') || id.startsWith('ic-') || id === 'bg-' + state.area);
preload(first).then(() => preload(allIds(), (done, total) => { $('title-fill').style.width = (done / total) * 100 + '%'; })).then(() => {
  $('title-load').hidden = true;
  $('btn-play').hidden = false;
  window.EW_READY = true;
});
setInterval(tick, 250);

// a long press must not open the browser's picture menu in the middle of the game
addEventListener('contextmenu', (ev) => ev.preventDefault());
addEventListener('beforeinstallprompt', (ev) => { ev.preventDefault(); installEvent = ev; });
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});

if (debug) {
  window.EW = Object.assign(game, { state, persist, CAT, fx,
    // let time pass quickly: EW.fast(60) plays a minute of growing in one go
    fast(seconds) { for (let i = 0; i < seconds * 4; i++) sim.tick(0.25); scene.show(state.area); hud.refresh(); },
    start });
}
