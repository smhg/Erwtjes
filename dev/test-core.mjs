// node dev/test-core.mjs [minutes] [seed]
// Checks the rules and plays the game with a simple robot to see how fast things unlock.
import assert from 'node:assert/strict';
import { Sim, freshState, TUTORIAL } from '../js/core/sim.js';
import { VARIETIES, CATS, AREAS, AREA, CROSSES, crossOf, neighbours, DECOR, CAN_COST, COMPOST_COST, MAX_LEVEL } from '../js/core/data.js';

const minutes = Number(process.argv[2] || 240);
let seed = Number(process.argv[3] || 7);
const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

// ---- table sanity
for (const [a, b, c] of CROSSES) { assert.ok(VARIETIES.find((v) => v.id === a) && VARIETIES.find((v) => v.id === b) && VARIETIES.find((v) => v.id === c), `cross ${a} ${b} ${c}`); assert.equal(crossOf(b, a), c); }
for (const c of CATS) { assert.ok(VARIETIES.find((v) => v.id === c.fav)); if (c.needs) assert.ok(DECOR.find((d) => d.id === c.needs), c.needs); if (c.gift.decor) assert.ok(DECOR.find((d) => d.id === c.gift.decor)); for (const h of c.hints) assert.ok(CROSSES.find((x) => x[2] === h), h); }
for (const a of AREAS) assert.equal(a.plots.length - a.free, a.plotCost.length, a.id);
assert.deepEqual(neighbours('wei', 2), [1]);
assert.deepEqual(neighbours('plek', 2), [1, 3]);

// ---- basic rules
{
  const ev = [];
  const sim = new Sim(freshState(), { rnd, emit: (t, d) => ev.push([t, d]) });
  assert.equal(sim.plant('plek', 0, 'groen'), true);
  assert.equal(sim.s.peas.groen, 3);
  assert.equal(sim.thirsty('plek', 0), true);
  sim.tick(100);
  assert.equal(sim.plot('plek', 0).stage, 0, 'does not grow dry');
  assert.equal(sim.water('plek', 0), true);
  for (let i = 0; i < 25; i++) sim.tick(1);
  assert.equal(sim.plot('plek', 0).stage, 2, 'two stages per watering');
  assert.equal(sim.thirsty('plek', 0), true);
  sim.water('plek', 0);
  for (let i = 0; i < 25; i++) sim.tick(1);
  assert.equal(sim.plot('plek', 0).stage, 4);
  const h = sim.harvest('plek', 0);
  assert.equal(h.n, 3);
  assert.equal(sim.podsOf('groen'), 3);
  const r = sim.shell('groen');
  assert.ok(r.n >= 4);
  assert.equal(sim.plot('plek', 0).v, null);
  // free green pea when out of peas
  sim.s.peas.groen = 0;
  assert.equal(sim.plant('plek', 1, 'groen'), true);
  assert.equal(sim.plant('plek', 2, 'geel'), false);
  // crossing
  sim.s.peas.geel = 1; sim.s.known.push('geel');
  sim.plant('plek', 2, 'geel');
  sim.water('plek', 1); sim.water('plek', 2);
  for (let i = 0; i < 30; i++) sim.tick(1);
  sim.water('plek', 1); sim.water('plek', 2);
  for (let i = 0; i < 40; i++) sim.tick(1);
  assert.ok(ev.some(([t, d]) => t === 'cross' && d.child === 'suiker'), 'cross happened');
  sim.harvest('plek', 1); sim.harvest('plek', 2);
  assert.deepEqual(sim.s.wonder, ['suiker']);
  assert.equal(sim.water('plek', 1), false, 'nothing to water on an empty plot');
  sim.plant('plek', 0, 'wonder');
  assert.equal(sim.water('plek', 0), 'empty', 'six waterings and the can is empty');
  sim.refill();
  sim.water('plek', 0);
  for (let i = 0; i < 40; i++) sim.tick(1);
  sim.water('plek', 0);
  for (let i = 0; i < 40; i++) sim.tick(1);
  assert.equal(sim.plot('plek', 0).v, 'suiker');
  assert.ok(sim.knows('suiker'));
  // growing while away
  sim.plant('plek', 1, 'groen');
  assert.equal(sim.away(3600), 1);
  // save file survives JSON
  const copy = JSON.parse(JSON.stringify(sim.s));
  new Sim(copy, { rnd }).tick(1);
}
console.log('rules ok');

// ---- a robot plays
const log = [];
const s = freshState();
const sim = new Sim(s, { rnd, emit: (t, d) => {
  const m = (s.t / 60).toFixed(1).padStart(6);
  if (t === 'level') log.push(`${m} min  level ${d.level}`);
  if (t === 'discover') log.push(`${m} min  NEW PEA ${d.v}`);
  if (t === 'friend') log.push(`${m} min  ${d.cat} friendship ${d.level} ${d.reward ? JSON.stringify(d.reward) : ''}`);
  if (t === 'buy') log.push(`${m} min  bought ${d.kind} ${d.id || d.area || ''}`);
  if (t === 'sticker') log.push(`${m} min  sticker ${d.id}`);
  if (t === 'tut') log.push(`${m} min  first steps: ${d.done} done`);
} });

// what the robot wants to plant: it tries to make crossings it does not know yet, otherwise what orders ask for
function wish() {
  const wants = [];
  for (const [a, b, c] of CROSSES) if (!sim.knows(c) && sim.knows(a) && sim.knows(b) && !s.wonder.includes(c)) wants.push([a, b]);
  return wants;
}
function need() {
  const n = {};
  for (const c of CATS) { const o = s.cats[c.id]?.order; if (o) for (const it of o.items) n[it.v] = (n[it.v] || 0) + it.n; }
  for (const a of AREAS) {
    if (!s.areas[a.id] && s.level >= a.level && a.cost) n[a.cost.pea] = (n[a.cost.pea] || 0) + a.cost.n;
    const np = sim.nextPlot(a.id); if (np) n[np.cost.pea] = (n[np.cost.pea] || 0) + np.cost.n;
  }
  return n;
}
let actions = 0;
const total = minutes * 60;
for (let sec = 0; sec < total; sec++) {
  sim.tick(1);
  // the robot does about 40 things a minute, like a child who is busy but not rushing
  let budget = sec % 3 === 0 ? 0 : 1;
  const act = () => { budget--; actions++; };
  for (const c of CATS) if (budget > 0 && sim.canDeliver(c.id)) { sim.deliver(c.id); act(); }
  if (sec % 2) for (const v of Object.keys(s.pods)) if (budget > 0 && s.pods[v] > 0) { sim.shell(v); act(); }
  for (const a of sim.openAreas()) {
    const st = s.areas[a.id];
    for (let i = 0; i < st.plots.length && budget > 0; i++) {
      const p = st.plots[i];
      if (!p.open) continue;
      if (p.snail) { sim.removeSnail(a.id, i); sim.spot('slak'); act(); continue; }
      if (p.v && p.stage === 4) {
        // leave it standing while a neighbour could still cross with it
        const waiting = neighbours(a.id, i).some((j) => { const q = st.plots[j]; return q.v && q.v !== 'wonder' && q.stage < 3 && crossOf(q.v, p.v) && !sim.knows(crossOf(q.v, p.v)); });
        if (!waiting) { sim.harvest(a.id, i); act(); }
        continue;
      }
      if (p.v && sim.thirsty(a.id, i)) {
        if (sim.water(a.id, i) === 'empty') { sim.refill(); act(); } else act();
        continue;
      }
      if (!p.v) {
        let v = null;
        if (s.wonder.length) v = 'wonder';
        else {
          const w = wish()[0];
          const left = i > 0 ? st.plots[i - 1] : null;
          if (w && left && left.v === w[0] && left.stage < 3 && sim.peasOf(w[1]) > 0 && neighbours(a.id, i).includes(i - 1)) v = w[1];
          else if (w && sim.peasOf(w[0]) > 0 && sim.peasOf(w[1]) > 0 && neighbours(a.id, i).some((j) => j === i + 1 && st.plots[j].open && !st.plots[j].v)) v = w[0];
          else {
            const n = need();
            const short = Object.keys(n).filter((k) => sim.peasOf(k) + sim.podsOf(k) * 5 < n[k] && sim.knows(k));
            v = short.length ? short[Math.floor(rnd() * short.length)] : null;
            if (!v) v = s.known[Math.floor(rnd() * s.known.length)];
          }
        }
        if (sim.plant(a.id, i, v)) act();
      }
    }
  }
  if (sec % 20 === 0) {
    for (const a of AREAS) { if (!s.areas[a.id]) sim.buyArea(a.id); else sim.buyPlot(a.id); }
    if (CAN_COST[s.canLevel + 1]) sim.buyCan();
    if (COMPOST_COST[s.compost + 1]) sim.buyCompost();
    for (const d of DECOR) if (sim.buyDecor(d.id)) { const ar = sim.openAreas().find((a) => s.areas[a.id].spots.includes(null)); if (ar) sim.placeDecor(d.id, ar.id, s.areas[ar.id].spots.indexOf(null)); }
    for (let i = 0; i < s.tasks.length; i++) sim.claimTask(i);
    for (const c of CATS) if (s.cats[c.id]?.met) sim.pet(c.id);
    const cr = sim.crittersFor(s.area); if (cr.length && rnd() < 0.3) sim.spot(cr[Math.floor(rnd() * cr.length)].id);
  }
}
console.log(log.join('\n'));
console.log(`\nafter ${minutes} min: level ${s.level}/${MAX_LEVEL}, ${s.known.length}/16 peas, hearts ${s.hearts}, areas ${Object.keys(s.areas).join(' ')}, ` +
  `friends ${CATS.map((c) => c.id + ':' + (s.cats[c.id]?.friend || 0)).join(' ')}, stickers ${s.stickers.length}, tutorial ${s.tut}/${TUTORIAL.length}, actions/min ${(actions / minutes).toFixed(0)}`);
console.log('peas', JSON.stringify(s.peas));
