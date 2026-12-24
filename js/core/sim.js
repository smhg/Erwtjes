// The rules of the game, without any drawing. Works on a plain state object (the save file) and reports
// what happened through emit(type, data), so the screen and the sounds can react. Runs in node for the tests.
import {
  VARIETIES, VARIETY, crossOf, WATER_LASTS, CATS, CAT, FRIEND_STEPS, MOVE_IN, CRITTER, DECOR_BY_ID,
  AREAS, AREA, neighbours, CAN_SIZES, CAN_COST, COMPOST_COST, BASE_PODS, LEVEL_XP, MAX_LEVEL, XP,
  DAY_LENGTH, dayPart, RAIN, ROLES, STICKERS,
} from './data.js';

export const SAVE_VERSION = 1;

const emptyPlot = (open) => ({ open, v: null, child: null, stage: 0, prog: 0, wet: 0, snail: false, cross: null, ripeT: 0 });
const mkArea = (a) => ({ plots: a.plots.map((_, i) => emptyPlot(i < a.free)), spots: a.spots.map(() => null) });

export function freshState() {
  return {
    v: SAVE_VERSION,
    t: 30, // seconds played; drives day and night
    last: 0, // wall clock (ms) of the last save, for growing while away
    level: 1, xp: 0, hearts: 0,
    peas: { groen: 4 }, pods: {}, wonder: [], known: ['groen'], hints: [],
    area: 'plek',
    areas: { plek: mkArea(AREA.plek) },
    can: CAN_SIZES[0], canLevel: 0, compost: 0,
    cats: {}, nextOrder: 0,
    decor: {}, // id -> null (owned, put away) or [areaId, spotIndex]
    critters: {}, // id -> times spotted
    stickers: [],
    stats: {},
    tut: 0, tasks: [],
    rain: { next: 200, until: 0, bow: 0, on: false },
    help: {}, snailT: 120,
    seen: {},
  };
}

// The first steps, one at a time. Each is done when its check passes.
export const TUTORIAL = [
  { id: 'plant', done: (s) => stat(s, 'plants') >= 1 },
  { id: 'water', done: (s) => stat(s, 'waters') >= 1 },
  { id: 'harvest', done: (s) => stat(s, 'harvests') >= 1 },
  { id: 'shell', done: (s) => stat(s, 'pods') >= 3 },
  { id: 'more', done: (s) => stat(s, 'harvests') >= 3 },
  { id: 'order', done: (s) => stat(s, 'orders') >= 1 },
  { id: 'refill', done: (s) => stat(s, 'refills') >= 1 },
  { id: 'friend', done: (s) => (s.cats.mies?.friend || 0) >= 1 },
  { id: 'cross', done: (s) => stat(s, 'crosses') >= 1 },
  { id: 'wonder', done: (s) => stat(s, 'discoveries') >= 1 },
];
export const TUT_ORDER = TUTORIAL.findIndex((t) => t.id === 'order');

const stat = (s, k) => s.stats[k] || 0;
const TASK_KINDS = {
  harvest: { stat: 'harvests', n: [5, 9] },
  pods: { stat: 'pods', n: [12, 24] },
  orders: { stat: 'orders', n: [2, 3] },
  pets: { stat: 'pets', n: [4, 6] },
  waters: { stat: 'waters', n: [8, 14] },
  spots: { stat: 'critterSpots', n: [2, 3] },
  grow: { n: [3, 5] }, // harvest a given variety; counted in stats['h:' + variety]
};

export class Sim {
  constructor(state, { rnd = Math.random, emit = () => {} } = {}) {
    this.s = state;
    this.rnd = rnd;
    this.emit = emit;
  }

  // ------------------------------------------------------------ small helpers
  int(a, b) { return a + Math.floor(this.rnd() * (b - a + 1)); }
  pick(list) { return list[Math.floor(this.rnd() * list.length)]; }
  bump(k, n = 1) { this.s.stats[k] = (this.s.stats[k] || 0) + n; }
  part() { return dayPart(this.s.t); }
  isNight() { const p = this.part(); return p === 'night'; }
  raining() { return this.s.rain.until > this.s.t; }
  rainbow() { return this.s.rain.bow > this.s.t; }
  peasOf(v) { return this.s.peas[v] || 0; }
  podsOf(v) { return this.s.pods[v] || 0; }
  totalPeas() { return Object.values(this.s.peas).reduce((a, b) => a + b, 0); }
  totalPods() { return Object.values(this.s.pods).reduce((a, b) => a + b, 0); }
  knows(v) { return this.s.known.includes(v); }
  cat(id) { return this.s.cats[id] || (this.s.cats[id] = { hearts: 0, friend: 0, order: null, met: false, petT: -999 }); }
  resident(id) { return (this.s.cats[id]?.friend || 0) >= MOVE_IN; }
  has(role) { return CATS.some((c) => c.role === role && this.resident(c.id)); }
  placed(decorId) { return Array.isArray(this.s.decor[decorId]); }
  owned(decorId) { return decorId in this.s.decor; }
  canSize() { return CAN_SIZES[this.s.canLevel]; }
  podsPerPlant(areaId) { return BASE_PODS + this.s.compost + AREA[areaId].podBonus; }
  tutorialDone() { return this.s.tut >= TUTORIAL.length; }
  tutorialStep() { return TUTORIAL[this.s.tut]?.id || null; }
  openAreas() { return AREAS.filter((a) => this.s.areas[a.id]); }

  addPeas(v, n) {
    this.s.peas[v] = (this.s.peas[v] || 0) + n;
    if (!this.knows(v)) this.discover(v);
  }

  canAfford(cost) {
    if (!cost) return true;
    if (cost.hearts) return this.s.hearts >= cost.hearts;
    return this.peasOf(cost.pea) >= cost.n;
  }
  pay(cost) {
    if (!cost) return true;
    if (!this.canAfford(cost)) return false;
    if (cost.hearts) this.s.hearts -= cost.hearts; else this.s.peas[cost.pea] -= cost.n;
    return true;
  }

  addXp(n) {
    const s = this.s;
    if (s.level >= MAX_LEVEL) return;
    s.xp += n;
    while (s.level < MAX_LEVEL && s.xp >= LEVEL_XP[s.level - 1]) {
      s.xp -= LEVEL_XP[s.level - 1];
      s.level++;
      s.can = this.canSize();
      this.emit('level', { level: s.level, unlocks: this.unlocksAt(s.level) });
    }
    if (s.level >= MAX_LEVEL) s.xp = 0;
  }
  xpNeeded() { return this.s.level >= MAX_LEVEL ? 0 : LEVEL_XP[this.s.level - 1]; }
  unlocksAt(level) {
    const out = [];
    if (level === 2) out.push({ kind: 'feature', id: 'shop' });
    if (level === 3) out.push({ kind: 'feature', id: 'decor' });
    for (const a of AREAS) if (a.level === level && a.cost) out.push({ kind: 'area', id: a.id });
    for (const c of CATS) if (c.level === level && level > 1) out.push({ kind: 'cat', id: c.id });
    for (const d of Object.values(DECOR_BY_ID)) if (d.level === level) out.push({ kind: 'decor', id: d.id });
    return out;
  }

  discover(v) {
    const s = this.s;
    if (s.known.includes(v)) return;
    s.known.push(v);
    this.bump('discoveries');
    this.emit('discover', { v });
    this.addXp(XP.discover);
  }

  // ------------------------------------------------------------ the garden
  plot(areaId, i) { return this.s.areas[areaId]?.plots[i]; }

  // what can be planted right now: [{ v, n }] (v may be 'wonder'). Every pea you have found can always be
  // planted: when you run out, the seed box still holds one, so nothing can ever get lost for good.
  seeds() {
    const out = [];
    if (this.s.wonder.length) out.push({ v: 'wonder', n: this.s.wonder.length });
    for (const v of VARIETIES) {
      if (!this.knows(v.id)) continue;
      const n = this.peasOf(v.id);
      out.push({ v: v.id, n, free: n === 0 });
    }
    return out;
  }

  plant(areaId, i, v) {
    const s = this.s, p = this.plot(areaId, i);
    if (!p || !p.open || p.v) return false;
    let child = null;
    if (v === 'wonder') {
      if (!s.wonder.length) return false;
      child = s.wonder.shift();
    } else if (!this.knows(v)) return false;
    else if (this.peasOf(v) > 0) s.peas[v]--; // with none left, the seed box gives one
    Object.assign(p, emptyPlot(true), { v, child });
    this.bump('plants');
    this.emit('plant', { area: areaId, i, v });
    return true;
  }

  thirsty(areaId, i) {
    const p = this.plot(areaId, i);
    return !!p && !!p.v && p.stage < 4 && p.wet <= 0 && !AREA[areaId].moist;
  }

  // true: watered. 'empty': the can is empty. false: nothing to water here.
  water(areaId, i, free = false) {
    const s = this.s, p = this.plot(areaId, i);
    if (!p || !p.v || p.stage >= 4 || AREA[areaId].moist || p.wet >= WATER_LASTS) return false;
    if (!free) {
      if (s.can <= 0) return 'empty';
      s.can--;
      this.bump('waters');
    }
    p.wet = WATER_LASTS;
    this.emit('water', { area: areaId, i, free });
    return true;
  }

  refill() {
    this.s.can = this.canSize();
    this.bump('refills');
    this.emit('refill', {});
    return true;
  }

  growPlot(areaId, i, steps) {
    const a = AREA[areaId], p = this.plot(areaId, i);
    if (!p.v) return;
    if (p.stage >= 4) return;
    while (steps > 0 && p.stage < 4 && (a.moist || p.wet > 0)) {
      const need = 1 - p.prog;
      if (steps < need) { p.prog += steps; return; }
      steps -= need;
      p.prog = 0;
      p.stage++;
      if (!a.moist) p.wet--;
      if (p.stage === 4) {
        p.ripeT = 0;
        if (p.v === 'wonder') { p.v = p.child; p.child = null; this.emit('reveal', { area: areaId, i, v: p.v }); this.discover(p.v); }
      }
      this.emit('grow', { area: areaId, i, stage: p.stage, v: p.v });
      if (p.stage === 3) this.tryCross(areaId, i);
    }
  }

  tryCross(areaId, i) {
    const p = this.plot(areaId, i);
    if (p.v === 'wonder' || p.cross) return;
    for (const j of neighbours(areaId, i)) {
      const q = this.plot(areaId, j);
      if (!q.open || !q.v || q.v === 'wonder' || q.stage < 3) continue;
      const child = crossOf(p.v, q.v);
      if (!child) continue;
      p.cross = child;
      if ((this.has('bij') || AREA[areaId].bees) && !q.cross) q.cross = child;
      this.bump('crosses');
      this.emit('cross', { area: areaId, a: i, b: j, child, isNew: !this.knows(child) });
      return;
    }
  }

  harvest(areaId, i, by = null) {
    const s = this.s, p = this.plot(areaId, i);
    if (!p || !p.v || p.stage < 4) return null;
    const v = p.v, n = this.podsPerPlant(areaId);
    s.pods[v] = (s.pods[v] || 0) + n;
    const out = { area: areaId, i, v, n, by, wonder: null, bonus: null };
    if (p.cross) {
      if (!this.knows(p.cross)) { s.wonder.push(p.cross); out.wonder = true; } else { s.pods[p.cross] = (s.pods[p.cross] || 0) + 1; out.bonus = p.cross; }
    }
    Object.assign(p, emptyPlot(true));
    this.bump('harvests');
    this.bump('h:' + v);
    if (this.isNight()) this.bump('nightHarvests');
    this.emit('harvest', out);
    this.addXp(XP.harvest);
    return out;
  }

  // open one pod of variety v: the peas go to the pantry
  shell(v, by = null) {
    const s = this.s;
    if (!(s.pods[v] > 0)) return null;
    s.pods[v]--;
    const [lo, hi] = VARIETY[v].perPod;
    let n = this.int(lo, hi);
    const lucky = this.rnd() < (this.has('geluk') ? 0.16 : 0.08);
    if (lucky) { n += 2; this.bump('lucky'); }
    s.peas[v] = (s.peas[v] || 0) + n;
    this.bump('pods');
    this.bump('peas', n);
    const out = { v, n, lucky, by };
    this.emit('shell', out);
    this.addXp(XP.pod);
    return out;
  }

  removeSnail(areaId, i, by = null) {
    const p = this.plot(areaId, i);
    if (!p || !p.snail) return false;
    p.snail = false;
    this.emit('snailGone', { area: areaId, i, by });
    return true;
  }

  // ------------------------------------------------------------ cats and orders
  openOrders() { return CATS.filter((c) => this.s.cats[c.id]?.order); }
  maxOrders() { return this.s.level < 3 ? 1 : this.s.level < 6 ? 2 : 3; }

  catAvailable(c) {
    if (this.s.level < c.level) return false;
    if (c.needs && !this.placed(c.needs)) return false;
    return true;
  }

  makeOrder(catId, forced = null) {
    const s = this.s, c = CAT[catId], st = this.cat(catId);
    let items = forced;
    if (!items) {
      const known = s.known.filter((v) => v !== 'goud' || this.peasOf('goud') > 0);
      const weight = (v) => (v === c.fav ? 4 : 1) * (6 - VARIETY[v].tier) * (this.peasOf(v) > 0 || this.podsOf(v) > 0 ? 2 : 1);
      const draw = (not) => {
        const pool = known.filter((v) => v !== not);
        let r = this.rnd() * pool.reduce((a, v) => a + weight(v), 0);
        for (const v of pool) { r -= weight(v); if (r <= 0) return v; }
        return pool[pool.length - 1];
      };
      const amount = (v) => Math.max(3, Math.round((8 + s.level * 2.5) * (0.7 + this.rnd() * 0.6) * [1, 1, 0.8, 0.6, 0.5, 0.35][VARIETY[v].tier]));
      const first = draw(null);
      items = [{ v: first, n: amount(first) }];
      if (known.length >= 4 && this.rnd() < 0.35) { const second = draw(first); items.push({ v: second, n: Math.max(3, Math.round(amount(second) * 0.7)) }); }
    }
    const value = items.reduce((a, it) => a + it.n * VARIETY[it.v].tier, 0);
    const hearts = Math.max(1, Math.min(5, 1 + Math.round(value / 14))) + (items.some((it) => it.v === c.fav) ? 1 : 0);
    st.order = { items, hearts, xp: XP.order + Math.round(value / 4) };
    st.met = true;
    this.emit('order', { cat: catId });
    return st.order;
  }

  canDeliver(catId) {
    const o = this.s.cats[catId]?.order;
    return !!o && o.items.every((it) => this.peasOf(it.v) >= it.n);
  }

  deliver(catId) {
    const s = this.s, st = this.cat(catId), o = st.order;
    if (!o || !this.canDeliver(catId)) return null;
    for (const it of o.items) s.peas[it.v] -= it.n;
    const hearts = o.hearts + (this.has('hartje') ? 1 : 0);
    st.order = null;
    s.nextOrder = s.t + 20 + this.rnd() * 25;
    this.bump('orders');
    this.emit('deliver', { cat: catId, hearts, xp: o.xp });
    this.giveHearts(catId, hearts);
    this.addXp(o.xp);
    return { hearts, xp: o.xp };
  }

  dismiss(catId) {
    const st = this.cat(catId);
    if (!st.order || this.tutorialStep() === 'order') return false;
    st.order = null;
    this.s.nextOrder = this.s.t + 15;
    this.emit('dismiss', { cat: catId });
    return true;
  }

  giveHearts(catId, n) {
    const s = this.s, st = this.cat(catId);
    st.hearts += n;
    s.hearts += n;
    this.bump('heartsEarned', n);
    while (st.friend < FRIEND_STEPS.length && st.hearts >= FRIEND_STEPS[st.friend]) {
      st.friend++;
      this.emit('friend', { cat: catId, level: st.friend, reward: this.friendReward(catId, st.friend) });
      this.addXp(XP.friend);
    }
  }

  friendReward(catId, level) {
    const s = this.s, c = CAT[catId];
    const peaGift = (n) => { const v = this.knows(c.fav) ? c.fav : 'groen'; this.addPeas(v, n); return { kind: 'peas', v, n }; };
    if (level === 1) {
      const g = c.gift;
      if (g.pea) { const isNew = !this.knows(g.pea); this.addPeas(g.pea, g.n); return { kind: 'peas', v: g.pea, n: g.n, isNew }; }
      if (g.decor) { if (!this.owned(g.decor)) { s.decor[g.decor] = null; return { kind: 'decor', id: g.decor }; } return peaGift(20); }
      return peaGift(g.peas);
    }
    if (level === 2 || level === 4) {
      const h = c.hints[level === 2 ? 0 : 1];
      if (h && !this.knows(h) && !s.hints.includes(h)) { s.hints.push(h); return { kind: 'hint', v: h }; }
      return peaGift(15 + level * 5);
    }
    if (level === MOVE_IN) return { kind: 'movein', role: c.role };
    if (level === 5) {
      this.bump('bestFriends');
      if (!this.knows('poes')) { this.addPeas('poes', 3); return { kind: 'peas', v: 'poes', n: 3, isNew: true }; }
      return peaGift(40);
    }
    return null;
  }

  // stroking a cat: now and then it gives a heart
  pet(catId) {
    const s = this.s, st = this.cat(catId);
    this.bump('pets');
    const heart = st.met && s.t - st.petT > 240;
    if (heart) { st.petT = s.t; }
    this.emit('pet', { cat: catId, heart });
    if (heart) this.giveHearts(catId, 1);
    return heart;
  }

  // ------------------------------------------------------------ animals
  // which animals could turn up now in an area
  crittersFor(areaId) {
    const s = this.s, part = this.part(), wet = this.raining() || s.t - s.rain.until < 60;
    return Object.values(CRITTER).filter((c) => {
      if (c.id === 'regenboog' || c.id === 'slak' || c.id === 'regenworm') return false; // these have their own moments
      if (c.area && c.area !== areaId && !(c.id === 'kikker' && (wet || this.placedIn('vijvertje', areaId)))) return false;
      if (c.when === 'day' && !(part === 'day' || part === 'dawn')) return false;
      if (c.when === 'night' && part !== 'night') return false;
      if (c.when === 'dusk' && !(part === 'dusk' || part === 'night')) return false;
      if (c.needs && !c.needs.some((d) => this.placedIn(d, areaId))) return false;
      if (c.on === 'flower' && !s.areas[areaId].plots.some((p) => p.v && p.stage === 3)) return false;
      if (c.on === 'plant' && !s.areas[areaId].plots.some((p) => p.v && p.stage >= 2)) return false;
      return true;
    });
  }
  placedIn(decorId, areaId) { const d = this.s.decor[decorId]; return Array.isArray(d) && d[0] === areaId; }

  spot(id) {
    const s = this.s, first = !s.critters[id];
    s.critters[id] = (s.critters[id] || 0) + 1;
    this.bump('critterSpots');
    this.emit('spot', { id, first });
    this.addXp(first ? XP.critterNew : XP.critter);
    return first;
  }

  // ------------------------------------------------------------ the stall
  nextPlot(areaId) {
    const a = AREA[areaId], st = this.s.areas[areaId];
    if (!st) return null;
    const i = st.plots.findIndex((p) => !p.open);
    return i < 0 ? null : { i, cost: a.plotCost[i - a.free] };
  }
  buyPlot(areaId) {
    const n = this.nextPlot(areaId);
    if (!n || !this.pay(n.cost)) return false;
    this.s.areas[areaId].plots[n.i].open = true;
    this.emit('buy', { kind: 'plot', area: areaId, i: n.i });
    return true;
  }
  buyArea(id) {
    const s = this.s, a = AREA[id];
    if (s.areas[id] || s.level < a.level || !this.pay(a.cost)) return false;
    s.areas[id] = mkArea(a);
    this.emit('buy', { kind: 'area', id });
    if (a.finds) this.addPeas(a.finds, 3);
    return true;
  }
  buyCan() {
    const s = this.s, cost = CAN_COST[s.canLevel + 1];
    if (!cost || !this.pay(cost)) return false;
    s.canLevel++; s.can = this.canSize();
    this.emit('buy', { kind: 'can' });
    return true;
  }
  buyCompost() {
    const s = this.s, cost = COMPOST_COST[s.compost + 1];
    if (!cost || !this.pay(cost)) return false;
    s.compost++;
    this.emit('buy', { kind: 'compost' });
    return true;
  }
  buyDecor(id) {
    const s = this.s, d = DECOR_BY_ID[id];
    if (!d || this.owned(id) || s.level < d.level || !this.pay(d.cost)) return false;
    s.decor[id] = null;
    this.emit('buy', { kind: 'decor', id });
    return true;
  }
  placeDecor(id, areaId, spot) {
    const s = this.s;
    if (!this.owned(id) || !s.areas[areaId]) return false;
    this.storeDecor(id);
    const old = s.areas[areaId].spots[spot];
    if (old) s.decor[old] = null;
    s.areas[areaId].spots[spot] = id;
    s.decor[id] = [areaId, spot];
    this.emit('decor', { id, area: areaId, spot });
    return true;
  }
  storeDecor(id) {
    const s = this.s, at = s.decor[id];
    if (!Array.isArray(at)) return false;
    s.areas[at[0]].spots[at[1]] = null;
    s.decor[id] = null;
    this.emit('decor', { id, area: at[0], spot: at[1], stored: true });
    return true;
  }

  // ------------------------------------------------------------ tasks
  newTask() {
    const s = this.s;
    const used = s.tasks.map((t) => t.kind);
    const kinds = Object.keys(TASK_KINDS).filter((k) => !used.includes(k) && (k !== 'spots' || s.level >= 2));
    const kind = this.pick(kinds);
    const def = TASK_KINDS[kind];
    const t = { kind, n: this.int(def.n[0], def.n[1]), v: null, base: 0, reward: null };
    if (kind === 'grow') t.v = this.pick(s.known.filter((v) => v !== 'goud'));
    t.base = stat(s, this.taskStat(t));
    t.reward = this.rnd() < 0.5 ? { hearts: 1 + (this.rnd() < 0.3 ? 1 : 0) } : { pea: this.pick(s.known), n: this.int(6, 12) };
    return t;
  }
  taskStat(t) { return t.kind === 'grow' ? 'h:' + t.v : TASK_KINDS[t.kind].stat; }
  taskHave(t) { return Math.min(t.n, stat(this.s, this.taskStat(t)) - t.base); }
  taskDone(t) { return this.taskHave(t) >= t.n; }
  claimTask(i) {
    const s = this.s, t = s.tasks[i];
    if (!t || !this.taskDone(t)) return null;
    if (t.reward.hearts) s.hearts += t.reward.hearts; else this.addPeas(t.reward.pea, t.reward.n);
    s.tasks.splice(i, 1);
    this.bump('tasks');
    this.emit('task', { reward: t.reward });
    this.addXp(XP.quest);
    s.tasks.push(this.newTask());
    return t.reward;
  }

  // ------------------------------------------------------------ time
  tick(dt) {
    const s = this.s;
    s.t += dt;
    const part = this.part();

    // rain
    if (s.rain.on && !this.raining()) {
      s.rain.on = false;
      this.emit('rain', { on: false });
      if (part !== 'night' && this.rnd() < RAIN.rainbow) { s.rain.bow = s.t + RAIN.rainbowLasts; this.emit('rainbow', {}); }
    }
    if (!s.rain.on && s.t >= s.rain.next && this.tutorialDone()) this.startRain();
    if (!this.tutorialDone() && s.rain.next < s.t + 60) s.rain.next = s.t + 60;

    // growing
    const boost = part === 'night' && this.has('nacht') ? ROLES.nacht.factor : 1;
    for (const a of AREAS) {
      const st = s.areas[a.id];
      if (!st) continue;
      for (let i = 0; i < st.plots.length; i++) {
        const p = st.plots[i];
        if (!p.v) continue;
        if (p.stage >= 4) { p.ripeT += dt; continue; }
        const vid = p.v === 'wonder' ? p.child : p.v;
        this.growPlot(a.id, i, (dt / (VARIETY[vid].grow * a.growFactor)) * boost * (p.snail ? 0.5 : 1));
      }
    }

    this.helpers(dt, part);
    this.snails(dt);

    // orders
    if (this.tutorialStep() === 'order' && !this.cat('mies').order) this.makeOrder('mies', [{ v: 'groen', n: 8 }]);
    else if (s.tut > TUT_ORDER && s.t >= s.nextOrder && this.openOrders().length < this.maxOrders()) {
      const free = CATS.filter((c) => this.catAvailable(c) && !s.cats[c.id]?.order && (!c.night || part === 'night' || part === 'dusk'));
      if (free.length) this.makeOrder(this.pick(free).id);
      s.nextOrder = s.t + 25 + this.rnd() * 30;
    }

    // first steps, then tasks
    while (s.tut < TUTORIAL.length && TUTORIAL[s.tut].done(s)) {
      const id = TUTORIAL[s.tut].id;
      s.tut++;
      this.emit('tut', { done: id, next: this.tutorialStep() });
      this.addXp(4);
    }
    if (this.tutorialDone()) while (s.tasks.length < 3) s.tasks.push(this.newTask());

    this.stickers();
  }

  startRain() {
    const s = this.s;
    s.rain.on = true;
    s.rain.until = s.t + RAIN.lasts;
    s.rain.next = s.t + RAIN.lasts + this.int(RAIN.every[0], RAIN.every[1]);
    this.bump('rains');
    for (const a of AREAS) {
      const st = s.areas[a.id];
      if (!st || a.moist) continue;
      st.plots.forEach((p) => { if (p.v && p.stage < 4) p.wet = WATER_LASTS; });
    }
    s.snailT = Math.min(s.snailT, 12);
    this.emit('rain', { on: true });
  }

  helpers(dt, part) {
    const s = this.s;
    const due = (role) => {
      if (!this.has(role)) return false;
      s.help[role] = (s.help[role] || 0) + dt;
      if (s.help[role] < ROLES[role].every) return false;
      s.help[role] = 0;
      return true;
    };
    const cat = (role) => CATS.find((c) => c.role === role).id;
    if (due('dopper')) {
      const v = Object.keys(s.pods).find((k) => s.pods[k] > 0);
      if (v) this.shell(v, cat('dopper'));
    }
    if (due('gieter')) {
      const hit = this.findPlot((a, i) => this.thirsty(a, i));
      if (hit) { this.water(hit[0], hit[1], true); this.emit('helper', { cat: cat('gieter'), role: 'gieter', area: hit[0], i: hit[1] }); }
    }
    if (due('plukker')) {
      const hit = this.findPlot((a, i, p) => p.v && p.stage === 4 && p.ripeT > 25);
      if (hit) this.harvest(hit[0], hit[1], cat('plukker'));
    }
    if (due('slak')) {
      const hit = this.findPlot((a, i, p) => p.snail);
      if (hit) this.removeSnail(hit[0], hit[1], cat('slak'));
    }
    if (due('vinder')) {
      const v = this.pick(s.known.filter((k) => VARIETY[k].tier <= 3));
      const n = this.int(3, 6);
      this.addPeas(v, n);
      this.emit('helper', { cat: cat('vinder'), role: 'vinder', v, n });
    }
    if (this.has('ster') && part === 'night') {
      if (due('ster')) {
        const v = this.pick(s.known);
        const n = this.int(4, 8);
        this.addPeas(v, n);
        this.emit('helper', { cat: cat('ster'), role: 'ster', v, n });
      }
    }
  }

  findPlot(test) {
    for (const a of AREAS) {
      const st = this.s.areas[a.id];
      if (!st) continue;
      for (let i = 0; i < st.plots.length; i++) if (st.plots[i].open && test(a.id, i, st.plots[i])) return [a.id, i];
    }
    return null;
  }

  snails(dt) {
    const s = this.s;
    if (s.level < 3) return;
    s.snailT -= dt;
    if (s.snailT > 0) return;
    s.snailT = this.int(70, 130) * (this.placed('slakkenhotel') ? 2 : 1);
    let count = 0;
    const spots = [];
    for (const a of AREAS) {
      const st = s.areas[a.id];
      if (!st) continue;
      st.plots.forEach((p, i) => { if (p.snail) count++; else if (p.v && p.stage >= 1 && p.stage <= 3) spots.push([a.id, i]); });
    }
    if (count >= 2 || !spots.length) return;
    const [area, i] = this.pick(spots);
    s.areas[area].plots[i].snail = true;
    this.emit('snail', { area, i });
  }

  stickerValue(k) {
    const s = this.s;
    switch (k) {
      case 'varieties': return s.known.length;
      case 'residents': return CATS.filter((c) => this.resident(c.id)).length;
      case 'critters': return Object.keys(s.critters).length;
      case 'areas': return Object.keys(s.areas).length;
      case 'placed': return Object.values(s.decor).filter(Array.isArray).length;
      case 'hasGold': return this.knows('goud') ? 1 : 0;
      default: return stat(s, k);
    }
  }
  stickers() {
    const s = this.s;
    for (const st of STICKERS) {
      if (s.stickers.includes(st.id) || this.stickerValue(st.stat) < st.n) continue;
      s.stickers.push(st.id);
      this.emit('sticker', { id: st.id });
    }
  }

  // The game was closed for a while: plants grew on as if it had rained now and then. Returns how many got ripe.
  away(seconds) {
    const s = this.s;
    let ripe = 0;
    const t = Math.min(seconds, 8 * 3600);
    if (t < 5) return 0;
    for (const a of AREAS) {
      const st = s.areas[a.id];
      if (!st) continue;
      for (let i = 0; i < st.plots.length; i++) {
        const p = st.plots[i];
        if (!p.v || p.stage >= 4) continue;
        const vid = p.v === 'wonder' ? p.child : p.v;
        let steps = t / (VARIETY[vid].grow * a.growFactor);
        while (steps > 0 && p.stage < 4) {
          if (!a.moist && p.wet <= 0) p.wet = WATER_LASTS;
          const before = p.stage, room = (1 - p.prog);
          this.growPlot(a.id, i, Math.min(steps, room));
          steps -= room;
          if (p.stage === before && steps <= 0) break;
        }
        if (p.stage >= 4) ripe++;
      }
    }
    return ripe;
  }
}

export { DAY_LENGTH };
