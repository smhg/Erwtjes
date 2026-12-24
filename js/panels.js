// Paper panels on top of the garden: seed box, cats, stall, books, tasks, settings, and the little
// celebration cards (new level, new pea, new friend ...), which queue up and show one at a time.
import {
  VARIETIES, VARIETY, parentsOf, CATS, CAT, FRIEND_STEPS, MOVE_IN, CRITTERS, DECOR, DECOR_BY_ID, AREAS, AREA,
  CAN_SIZES, CAN_COST, COMPOST_COST, STICKERS, MAX_LEVEL,
} from './core/data.js';
import { icoHtml, bgUrl, paintIcons, spr } from './sprites.js';
import { t, peaName, peaText, catName, catText, critName, critText, decorName, stickerName, stickerText, areaName, lang, languages } from './i18n.js';
import { audio } from './audio.js';
import * as fx from './fx.js';

const $ = (id) => document.getElementById(id);
const MAP_POS = { plek: [300, 540], beek: [560, 300], eik: [870, 520], wei: [1060, 260] };
const peaIco = (v, size) => icoHtml(v === 'wonder' ? 'pea-wonder' : 'pea-' + v, size);

export class Panels {
  constructor(game) {
    this.g = game;
    this.sim = game.sim;
    this.s = game.sim.s;
    this.acts = {};
    this.onClose = null;
    this.queue = [];
    this.bookTab = 'peas';
    this.bookSel = {};
    this.shopTab = 'garden';
    $('overlay').addEventListener('click', (ev) => { if (ev.target === $('overlay') && this.closable) this.close(); });
    $('panel').addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-act]');
      if (!b || !$('panel').contains(b)) return;
      const fn = this.acts[b.dataset.act];
      if (fn) fn(b.dataset, b);
    });
    $('map-back').addEventListener('click', () => this.closeMap());
  }

  // ------------------------------------------------------------ plumbing
  isOpen() { return !$('overlay').hidden; }
  busy() { return this.isOpen() || !$('map').hidden || !$('shell').hidden; }

  open(html, cls, acts = {}, o = {}) {
    const p = $('panel');
    p.className = 'paper ' + (cls || '');
    p.innerHTML = (o.closable === false ? '' : `<button class="mini x" data-act="close" data-icon="ic-close"></button>`) + html;
    paintIcons(p);
    this.acts = { close: () => this.close(), ...acts };
    this.closable = o.closable !== false;
    this.onClose = o.onClose || null;
    const was = this.isOpen();
    $('overlay').hidden = false;
    if (!was && !o.quiet) audio.sfx('open');
  }
  close(quiet = false) {
    if (!this.isOpen()) return;
    $('overlay').hidden = true;
    $('panel').innerHTML = '';
    if (!quiet) audio.sfx('close');
    const fn = this.onClose; this.onClose = null;
    if (fn) fn();
    this.g.hud.touch();
    this.next();
  }

  // celebration cards wait for their turn
  enqueue(fn) { this.queue.push(fn); this.next(); }
  next() {
    if (this.busy() || !this.queue.length || this.g.paused) return;
    setTimeout(() => { if (!this.busy() && this.queue.length) this.queue.shift()(); }, 350);
  }
  card({ ribbon, art, wide, title, text, extra = '', sound, button }) {
    this.enqueue(() => {
      this.open(`${ribbon ? `<div class="ribbon">${ribbon}</div>` : ''}
        ${art ? `<span class="big-art${wide ? ' wide' : ''}" style="background-image:${bgUrl(art)}"></span>` : ''}
        ${title ? `<h2 style="margin-top:4px">${title}</h2>` : ''}${text ? `<p>${text}</p>` : ''}${extra}
        <div class="buttons"><button class="btn green" data-act="close">${button || t('ok')}</button></div>`, 'popup', {}, { quiet: true });
      if (sound) audio.sfx(sound);
      const [x, y] = [640, 300];
      fx.burst('fx-spark', x, y, 10, { spread: 260, scale: 0.8, dur: 1500 });
    });
  }

  costHtml(cost) {
    if (!cost) return t('free');
    const ok = this.sim.canAfford(cost);
    return `<span class="cost${ok ? '' : ' short'}">${cost.hearts ? icoHtml('ic-heart') + cost.hearts : peaIco(cost.pea) + cost.n}</span>`;
  }
  heartsHtml(n, of = 5) { return `<span class="hearts">${Array.from({ length: of }, (_, k) => icoHtml('ic-heart', 0, k < n ? '' : 'off')).join('')}</span>`; }

  // ------------------------------------------------------------ seed box (also the pantry)
  seeds(onPick) {
    const sim = this.sim, cur = this.g.currentSeed();
    const tiles = sim.seeds().map((sd) => {
      const pods = sd.v === 'wonder' ? 0 : sim.podsOf(sd.v);
      return `<button class="tile${sd.v === cur ? ' on' : ''}" data-act="pick" data-v="${sd.v}">${peaIco(sd.v, 54)}<span>${peaName(sd.v)}</span>
        <span class="n">${sd.free ? `<small>${t('seed_box')}</small>` : sd.n}</span>${pods ? `<span class="pods">${icoHtml('ic-doppen', 22)}${pods}</span>` : ''}</button>`;
    }).join('');
    this.open(`<h2>${t('choose_seed')}</h2><div class="grid seeds scroll">${tiles}</div>`, '', {
      pick: (d) => { this.g.setSeed(d.v); audio.sfx('tap'); this.close(true); if (onPick) onPick(d.v); },
    });
  }

  // ------------------------------------------------------------ cats
  orderItems(o) {
    return o.items.map((it) => { const have = this.sim.peasOf(it.v); return `<div class="item${have >= it.n ? ' ok' : ''}">${peaIco(it.v)}<span>${Math.min(have, it.n)}/${it.n}</span><small>${peaName(it.v)}</small></div>`; }).join('');
  }
  friendBar(id) {
    const st = this.sim.cat(id), prev = st.friend ? FRIEND_STEPS[st.friend - 1] : 0, next = FRIEND_STEPS[st.friend];
    const pct = next ? ((st.hearts - prev) / (next - prev)) * 100 : 100;
    return `<div class="row">${this.heartsHtml(st.friend)}<div class="bar grow"><i style="width:${pct}%"></i></div></div>`;
  }
  cat(id) {
    const sim = this.sim, c = CAT[id], st = sim.cat(id), o = st.order;
    const role = sim.resident(id) ? `${t('cat_helper')}: ${t('role_' + c.role)}` : '';
    let body = `<div class="row"><span class="ico face" style="background-image:${bgUrl(`cat-${id}-face`)}"></span>
      <div class="col grow"><h3>${catName(id)}</h3><p class="muted" style="font-size:20px">${catText(id)}</p>${this.friendBar(id)}${role ? `<p style="font-size:19px">${role}</p>` : ''}</div></div>`;
    if (o) {
      const can = sim.canDeliver(id);
      body += `<p class="center" style="margin-top:10px">${t('order_wants', { name: catName(id) })}</p><div class="items">${this.orderItems(o)}</div>
        <div class="buttons"><button class="btn green" data-act="give" ${can ? '' : 'disabled'}>${can ? t('order_give') : t('order_missing')} ${icoHtml('ic-heart', 30)}${o.hearts}</button>
        ${sim.tutorialStep() === 'order' ? '' : `<button class="btn small" data-act="later">${t('later')}</button>`}</div>`;
    }
    this.open(`<div class="catdlg">${body}</div>`, '', {
      give: () => { if (sim.canDeliver(id)) { this.close(true); sim.deliver(id); } else audio.sfx('nope'); },
      later: () => { this.close(); sim.dismiss(id); },
    });
  }
  orders() {
    const sim = this.sim, list = CATS.filter((c) => this.s.cats[c.id]?.order);
    const rows = list.map((c) => {
      const o = this.s.cats[c.id].order, can = sim.canDeliver(c.id);
      return `<div class="order-row"><button class="ico face" data-act="cat" data-id="${c.id}" style="background-image:${bgUrl(`cat-${c.id}-face`)}"></button>
        <div class="col grow"><b style="font:700 28px Caveat">${catName(c.id)}</b><div class="row">${o.items.map((it) => `<span class="item${sim.peasOf(it.v) >= it.n ? ' ok' : ''}">${peaIco(it.v)}${Math.min(sim.peasOf(it.v), it.n)}/${it.n}</span>`).join('')}</div></div>
        <button class="btn small green" data-act="give" data-id="${c.id}" ${can ? '' : 'disabled'}>${icoHtml('ic-heart', 28)}${o.hearts}</button></div>`;
    }).join('');
    this.open(`<h2>${t('orders_title')}</h2><div class="orders scroll">${rows || `<p class="center">${t('no_orders')}</p>`}</div>`, '', {
      cat: (d) => this.cat(d.id),
      give: (d) => { if (sim.canDeliver(d.id)) { sim.deliver(d.id); if (this.isOpen()) this.orders(); } else audio.sfx('nope'); },
    });
  }

  // ------------------------------------------------------------ the stall
  shop(tab) {
    if (tab) this.shopTab = tab;
    const sim = this.sim, s = this.s;
    if (s.level < 3) this.shopTab = 'garden';
    let items = '';
    const row = (art, name, desc, right) => `<div class="tile shop-item"><span class="art" style="background-image:${bgUrl(art)}"></span><div class="txt"><b>${name}</b><span>${desc}</span></div>${right}</div>`;
    const buyBtn = (kind, id, cost) => `<button class="btn small" data-act="buy" data-kind="${kind}" data-id="${id}">${this.costHtml(cost)}</button>`;
    if (this.shopTab === 'garden') {
      for (const a of sim.openAreas()) { const np = sim.nextPlot(a.id); if (np) items += row('plot-locked', t('plot_buy'), areaName(a.id), buyBtn('plot', a.id, np.cost)); }
      if (CAN_COST[s.canLevel + 1]) items += row('ic-can', t('shop_can'), t('shop_can_d', { n: CAN_SIZES[s.canLevel + 1] }), buyBtn('can', '', CAN_COST[s.canLevel + 1]));
      if (COMPOST_COST[s.compost + 1]) items += row('ic-seed', t('shop_compost'), t('shop_compost_d'), buyBtn('compost', '', COMPOST_COST[s.compost + 1]));
      if (!items) items = `<p class="center" style="grid-column:1/3">${t('shop_all')}</p>`;
    } else {
      for (const d of DECOR) {
        const name = decorName(d.id);
        if (sim.owned(d.id)) {
          const placed = sim.placed(d.id);
          items += row('decor-' + d.id, name, placed ? areaName(s.decor[d.id][0]) : t('shop_owned'),
            `<div class="col"><button class="btn small green" data-act="place" data-id="${d.id}">${t('shop_place')}</button>${placed ? `<button class="btn small" data-act="store" data-id="${d.id}">${t('shop_store')}</button>` : ''}</div>`);
        } else if (s.level < d.level) items += `<div class="tile shop-item locked"><span class="art" style="background-image:${bgUrl('decor-' + d.id)};filter:grayscale(1)"></span><div class="txt"><b>${name}</b><span>${t('shop_level', { n: d.level })}</span></div>${icoHtml('ic-lock', 44)}</div>`;
        else items += row('decor-' + d.id, name, '', buyBtn('decor', d.id, d.cost));
      }
    }
    const tabs = s.level >= 3 ? `<div class="tabs"><button class="tab${this.shopTab === 'garden' ? ' on' : ''}" data-act="tab" data-tab="garden">${icoHtml('ic-seed')}${t('shop_garden')}</button>
      <button class="tab${this.shopTab === 'decor' ? ' on' : ''}" data-act="tab" data-tab="decor">${icoHtml('ic-decor')}${t('shop_decor')}</button></div>` : '';
    const top = $('panel').querySelector('.shop-list')?.scrollTop || 0;
    this.open(`<div class="shop"><h2>${t('shop_title')}</h2>${tabs}<div class="grid shop-list scroll">${items}</div></div>`, '', {
      tab: (d) => { audio.sfx('page'); this.shop(d.tab); },
      buy: (d) => {
        const ok = d.kind === 'plot' ? sim.buyPlot(d.id) : d.kind === 'can' ? sim.buyCan() : d.kind === 'compost' ? sim.buyCompost() : sim.buyDecor(d.id);
        if (!ok) { audio.sfx('nope'); fx.toast(t('shop_need')); return; }
        if (d.kind === 'plot' && d.id === s.area) { this.close(true); return; }
        this.shop();
      },
      place: (d) => { this.close(true); this.g.startPlacing(d.id); },
      store: (d) => { sim.storeDecor(d.id); this.shop(); },
    }, { quiet: this.isOpen() });
    const list = $('panel').querySelector('.shop-list');
    if (list) list.scrollTop = top;
  }

  // ------------------------------------------------------------ tasks
  rewardHtml(r) { return r.hearts ? `<span class="cost">${icoHtml('ic-heart')}${r.hearts}</span>` : `<span class="cost">${peaIco(r.pea)}${r.n}</span>`; }
  tasks() {
    const sim = this.sim, s = this.s, need = sim.xpNeeded();
    let rows = '';
    const step = sim.tutorialStep();
    if (step) rows = `<div class="order-row"><span class="ico" style="width:60px;height:60px;background-image:${bgUrl('ic-hand')}"></span><p class="grow">${t('tut_' + step)}</p></div>`;
    else {
      rows = s.tasks.map((k, i) => {
        const have = sim.taskHave(k), done = sim.taskDone(k);
        return `<div class="order-row">${icoHtml(this.g.taskIcon(k), 56)}<div class="col grow"><span style="font-size:23px">${this.g.taskText(k)}</span>
          <div class="row"><div class="bar grow"><i style="width:${(have / k.n) * 100}%;background:var(--green)"></i></div><span>${have}/${k.n}</span></div></div>
          ${done ? `<button class="btn small green" data-act="claim" data-i="${i}">${icoHtml('ic-gift', 30)}${this.rewardHtml(k.reward)}</button>` : this.rewardHtml(k.reward)}</div>`;
      }).join('');
    }
    this.open(`<h2>${t('tasks')}</h2><div class="orders">
      <div class="row" style="margin-bottom:6px">${icoHtml('ic-star', 44)}<b style="font:700 32px Caveat">${t('level', { n: s.level })}</b>
      <div class="bar grow"><i style="width:${need ? (s.xp / need) * 100 : 100}%;background:var(--ochre)"></i></div><span>${s.level >= MAX_LEVEL ? '' : `${s.xp}/${need}`}</span></div>${rows}</div>`, '', {
      claim: (d, b) => {
        const r = sim.claimTask(Number(d.i));
        if (!r) return;
        const [x, y] = fx.stagePos(b);
        fx.floatText('+' + (r.hearts || r.n), x, y, r.hearts ? 'ic-heart' : 'pea-' + r.pea);
        this.tasks();
      },
    }, { quiet: this.isOpen() });
  }

  // ------------------------------------------------------------ the book
  peaSource(v) {
    if (v === 'groen') return { kind: 'start' };
    const par = parentsOf(v);
    if (par) return { kind: 'cross', a: par[0], b: par[1] };
    const area = AREAS.find((a) => a.finds === v);
    if (area) return { kind: 'area', area: area.id };
    return { kind: 'gift' };
  }
  book(tab, sel) {
    if (tab) this.bookTab = tab;
    const sim = this.sim, s = this.s, T = this.bookTab;
    if (sel) this.bookSel[T] = sel;
    let tiles = '', detail = '', found = 0, total = 0;
    // named: show the name even when not found yet (stickers are goals, not secrets)
    const tile = (id, art, name, known, named) => `<button class="tile${known ? '' : ' unknown'}${id === this.bookSel[T] ? ' on' : ''}" data-act="sel" data-id="${id}">${icoHtml(art)}<span>${known || named ? name : '?'}</span></button>`;
    const facts = (list) => `<div class="facts">${list.filter(Boolean).map((f) => `<span>${f}</span>`).join('')}</div>`;

    if (T === 'peas') {
      total = VARIETIES.length; found = s.known.length;
      if (!this.bookSel[T]) this.bookSel[T] = 'groen';
      for (const v of VARIETIES) tiles += tile(v.id, 'pea-' + v.id, peaName(v.id), sim.knows(v.id));
      const v = this.bookSel[T], src = this.peaSource(v), known = sim.knows(v);
      const recipe = (a, b) => `<span class="recipe">${peaIco(a)}+${peaIco(b)}</span><p class="muted">${peaName(a)} + ${peaName(b)}</p>`;
      if (known) {
        const how = src.kind === 'cross' ? recipe(src.a, src.b) : `<p class="muted">${src.kind === 'start' ? t('pea_how_start') : src.kind === 'area' ? t('pea_how_area', { area: areaName(src.area) }) : t('pea_how_gift')}</p>`;
        detail = `<span class="art" style="background-image:${bgUrl('plant-pods-' + v)}"></span><h3>${peaIco(v, 36)} ${peaName(v)}</h3><p>${peaText(v)}</p>${how}
          ${facts([`${t('pea_grow')}: ${VARIETY[v].grow * 4} s`, `${t('pea_pod')}: ${VARIETY[v].perPod.join('–')}`, `${t('pea_have')}: ${sim.peasOf(v)}`])}`;
      } else {
        const hinted = src.kind === 'cross' && s.hints.includes(v);
        const hint = src.kind === 'cross' ? (hinted ? recipe(src.a, src.b) : `<span class="recipe">${t('pea_how_secret')}</span><p class="muted">${t('pea_tip_cross')}</p>`)
          : `<p class="muted">${src.kind === 'area' ? t('pea_tip_area') : t('pea_tip_gift')}</p>`;
        detail = `<span class="art unknown" style="background-image:${bgUrl('pea-' + v)};background-size:90px"></span><h3>?</h3><p>${t('pea_unknown')}</p>${hint}`;
      }
    } else if (T === 'cats') {
      total = CATS.length; found = CATS.filter((c) => s.cats[c.id]?.met).length;
      if (!this.bookSel[T]) this.bookSel[T] = 'mies';
      for (const c of CATS) tiles += tile(c.id, `cat-${c.id}-face`, catName(c.id), s.cats[c.id]?.met);
      const id = this.bookSel[T], c = CAT[id], st = s.cats[id];
      if (st?.met) {
        detail = `<span class="art" style="background-image:${bgUrl(`cat-${id}-sit`)}"></span><h3>${catName(id)}</h3><p>${catText(id)}</p><div style="width:260px">${this.friendBar(id)}</div>
          ${facts([`${t('cat_fav')}: ${sim.knows(c.fav) ? peaIco(c.fav, 30) + peaName(c.fav) : '?'}`])}
          <p class="muted">${st.friend >= MOVE_IN ? `${t('cat_helper')}: ${t('role_' + c.role)}` : t('cat_helper_soon')}</p>`;
      } else {
        const clues = [s.level < c.level ? t('cat_clue_level', { n: c.level }) : '', c.needs ? t('cat_clue_needs', { decor: decorName(c.needs) }) : '', c.night ? t('cat_clue_night') : ''].filter(Boolean);
        detail = `<span class="art unknown" style="background-image:${bgUrl(`cat-${id}-sit`)};filter:grayscale(1) brightness(0.5) contrast(0.3) brightness(1.9);opacity:.5"></span><h3>?</h3><p>${t('cat_unknown')}</p>${clues.map((k) => `<p class="muted">${k}</p>`).join('')}`;
      }
    } else if (T === 'nature') {
      total = CRITTERS.length; found = Object.keys(s.critters).length;
      if (!this.bookSel[T]) this.bookSel[T] = CRITTERS[0].id;
      for (const c of CRITTERS) tiles += tile(c.id, 'crit-' + c.id, critName(c.id), !!s.critters[c.id]);
      const id = this.bookSel[T], c = CRITTERS.find((k) => k.id === id), n = s.critters[id];
      if (n) detail = `<span class="art" style="background-image:${bgUrl('crit-' + id)}"></span><h3>${critName(id)}</h3><p>${critText(id)}</p><p class="muted">${t('nature_seen', { n })}</p>`;
      else {
        const clues = [c.rain ? t('clue_rain') : c.when === 'any' ? '' : t('clue_' + c.when), c.area ? t('clue_area', { area: areaName(c.area) }) : '',
          c.needs ? t('clue_needs', { decor: c.needs.map(decorName).join(' / ') }) : '', c.on === 'flower' ? t('clue_flower') : '', c.on === 'water' ? t('clue_water') : ''].filter(Boolean);
        detail = `<span class="art unknown" style="background-image:${bgUrl('crit-' + id)};filter:grayscale(1) brightness(0.5) contrast(0.3) brightness(1.9);opacity:.5"></span><h3>?</h3><p>${t('nature_unknown')}</p>${clues.map((k) => `<p class="muted">${k}</p>`).join('')}`;
      }
    } else {
      total = STICKERS.length; found = s.stickers.length;
      if (!this.bookSel[T]) this.bookSel[T] = STICKERS[0].id;
      for (const k of STICKERS) tiles += tile(k.id, 'ic-sticker', stickerName(k.id), s.stickers.includes(k.id), true);
      const id = this.bookSel[T], k = STICKERS.find((x) => x.id === id), got = s.stickers.includes(id);
      const val = Math.min(k.n, sim.stickerValue(k.stat));
      detail = `<span class="art${got ? '' : ' unknown'}" style="background-image:${bgUrl('ic-sticker')};background-size:150px"></span><h3>${stickerName(id)}</h3><p>${stickerText(id)}</p>
        <div class="row" style="width:260px"><div class="bar grow"><i style="width:${(val / k.n) * 100}%;background:var(--ochre)"></i></div><span>${val}/${k.n}</span></div>`;
    }
    const tabBtn = (id, icon) => `<button class="tab${T === id ? ' on' : ''}" data-act="tab" data-tab="${id}">${icoHtml(icon)}${t('book_' + id)}</button>`;
    const top = $('panel').querySelector('.list')?.scrollTop || 0;
    this.open(`<div class="book"><div class="tabs">${tabBtn('peas', 'ic-peas')}${tabBtn('cats', 'ic-cat')}${tabBtn('nature', 'ic-critter')}${tabBtn('stickers', 'ic-sticker')}
      <span class="count">${t('book_found', { n: found, m: total })}</span></div>
      <div class="page"><div class="grid list scroll">${tiles}</div><div class="detail scroll">${detail}</div></div></div>`, '', {
      tab: (d) => { audio.sfx('page'); this.book(d.tab); },
      sel: (d) => { audio.sfx('tap'); this.book(null, d.id); },
    }, { quiet: this.isOpen() });
    const list = $('panel').querySelector('.list');
    if (list) list.scrollTop = top;
  }

  // ------------------------------------------------------------ settings
  settings(confirmReset = false) {
    const p = this.s.prefs;
    const sw = (key, on) => `<span class="switch"><button class="${on ? 'on' : ''}" data-act="${key}" data-v="1">${t('on')}</button><button class="${on ? '' : 'on'}" data-act="${key}" data-v="0">${t('off')}</button></span>`;
    const names = { nl: 'Nederlands', hu: 'Magyar' };
    const body = confirmReset
      ? `<p class="center">${t('set_reset_q')}</p><div class="buttons"><button class="btn small" data-act="reset2">${t('set_reset_yes')}</button><button class="btn green" data-act="back">${t('no')}</button></div>`
      : `<div class="row"><span>${t('set_lang')}</span><span class="switch">${languages.map((l) => `<button class="${lang() === l ? 'on' : ''}" data-act="lang" data-v="${l}">${names[l]}</button>`).join('')}</span></div>
        <div class="row"><span>${icoHtml('ic-sound', 36)} ${t('set_sound')}</span>${sw('sfx', p.sfx)}</div>
        <div class="row"><span>${icoHtml('ic-music', 36)} ${t('set_music')}</span>${sw('music', p.music)}</div>
        ${this.g.canInstall() ? `<div class="buttons"><button class="btn small green" data-act="install">${t('set_install')}</button></div>` : ''}
        <p class="center muted" style="margin-top:14px;font-size:19px">${t('set_about')}</p>
        <div class="buttons"><button class="btn small" data-act="reset" style="font-size:22px;opacity:.75">${t('set_reset')}</button></div>`;
    this.open(`<div class="settings"><h2>${t('settings')}</h2>${body}</div>`, '', {
      lang: (d) => { this.g.setLanguage(d.v); this.settings(); },
      sfx: (d) => { p.sfx = d.v === '1'; audio.setSfx(p.sfx); audio.sfx('tap'); this.settings(); },
      music: (d) => { p.music = d.v === '1'; audio.setMusic(p.music); this.settings(); },
      install: () => this.g.install(),
      reset: () => this.settings(true),
      back: () => this.settings(),
      reset2: () => this.g.resetAll(),
    }, { quiet: this.isOpen() });
  }

  // ------------------------------------------------------------ the map
  openMap() {
    const sim = this.sim, s = this.s;
    $('map-bg').replaceChildren(spr('bg-kaart'));
    $('map-title').textContent = t('map_title');
    const box = $('map-places');
    box.replaceChildren();
    for (const a of AREAS) {
      const [x, y] = MAP_POS[a.id], open = !!s.areas[a.id];
      const el = document.createElement('button');
      el.className = 'place' + (a.id === s.area ? ' here' : '');
      el.style.left = x + 'px';
      el.style.top = y + 'px';
      let sub = '';
      if (open) {
        const st = s.areas[a.id];
        const ripe = st.plots.filter((p) => p.v && p.stage === 4).length, dry = st.plots.filter((p, i) => sim.thirsty(a.id, i)).length;
        sub = a.id === s.area ? t('map_here') : `${ripe ? icoHtml('ic-basket', 28) + ripe : ''} ${dry ? icoHtml('ic-drop', 28) + dry : ''}`;
      } else sub = s.level < a.level ? `${icoHtml('ic-star', 28)}${t('map_level', { n: a.level })}` : this.costHtml(a.cost);
      el.innerHTML = `${open ? '' : `<span class="mist">${icoHtml('ic-lock')}</span>`}<span class="name">${open || s.level >= a.level ? areaName(a.id) : '?'}</span><span class="sub">${sub}</span>`;
      el.addEventListener('click', () => this.tapPlace(a.id));
      box.append(el);
    }
    if ($('map').hidden) audio.sfx('page');
    $('map').hidden = false;
  }
  closeMap() { if ($('map').hidden) return; $('map').hidden = true; audio.sfx('close'); this.next(); }
  tapPlace(id) {
    const sim = this.sim, s = this.s, a = AREA[id];
    if (s.areas[id]) { $('map').hidden = true; this.g.travel(id); this.next(); return; }
    if (s.level < a.level) { audio.sfx('nope'); fx.toast(t('map_level', { n: a.level }), 'ic-star'); return; }
    this.open(`<div class="popup"><h2>${areaName(id)}</h2><p>${t('area_' + id + '_d')}</p>
      <div class="buttons"><button class="btn green" data-act="buy">${t('map_open')} ${this.costHtml(a.cost)}</button></div></div>`, '', {
      buy: () => {
        if (!sim.buyArea(id)) { audio.sfx('nope'); fx.toast(t('shop_need')); return; }
        this.close(true);
        $('map').hidden = true;
        this.g.travel(id);
      },
    });
  }
}
