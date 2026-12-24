// All content tables: pea varieties, cats, animals, decorations, areas, shop, levels.
// Pure data, no browser APIs: used by the game, by the art sources (colours) and by the node tests.
// Names and texts live in js/text/*.js under the same ids.

// ---------------------------------------------------------------- peas
// grow: seconds per growth stage (there are 4 steps: seed > sprout > vine > flowers > pods)
// perPod: [min, max] peas in one pod. tier: rarity 1..5 (drives order rewards and experience).
// Colours are for the art: pod, pea, flower petal, flower heart, leaf. shape picks a special drawing.
export const VARIETIES = [
  { id: 'groen', tier: 1, grow: 10, perPod: [4, 6], pod: '#a6ca68', pea: '#a1c666', flower: '#f6efe6', heart: '#d9979f', leaf: '#7fa65e', shape: 'round' },
  { id: 'geel', tier: 1, grow: 12, perPod: [4, 6], pod: '#e3cf6a', pea: '#e6c95a', flower: '#fbf3d6', heart: '#e2b85a', leaf: '#8fb36b', shape: 'round' },
  { id: 'peul', tier: 2, grow: 12, perPod: [6, 8], pod: '#c5dc8e', pea: '#b9d67c', flower: '#f4f0f6', heart: '#c9b6dc', leaf: '#86ad6a', shape: 'flat' },
  { id: 'blauw', tier: 2, grow: 14, perPod: [4, 6], pod: '#7d6a9c', pea: '#8f7fb3', flower: '#c58fb5', heart: '#7d4f86', leaf: '#7a9c66', shape: 'round' },
  { id: 'kapu', tier: 2, grow: 14, perPod: [4, 5], pod: '#a3905f', pea: '#a98866', flower: '#d8a3bd', heart: '#8c4a6a', leaf: '#86a360', shape: 'speckled' },
  { id: 'suiker', tier: 2, grow: 15, perPod: [5, 7], pod: '#b9dc7a', pea: '#c4e283', flower: '#fdf6f0', heart: '#f0c9d0', leaf: '#8dba66', shape: 'plump' },
  { id: 'dauw', tier: 3, grow: 20, perPod: [4, 6], pod: '#a9d6cf', pea: '#a4d8d4', flower: '#eaf6f5', heart: '#9cc9d4', leaf: '#7fb08f', shape: 'dew' },
  { id: 'lila', tier: 3, grow: 20, perPod: [4, 6], pod: '#b9a3d0', pea: '#b6a0d6', flower: '#d9c8ea', heart: '#9a7fc0', leaf: '#86a37a', shape: 'round' },
  { id: 'zon', tier: 3, grow: 22, perPod: [4, 6], pod: '#eba85a', pea: '#ee9f4a', flower: '#f7d774', heart: '#e88f3a', leaf: '#93b060', shape: 'sun' },
  { id: 'roos', tier: 4, grow: 28, perPod: [4, 5], pod: '#e3a0aa', pea: '#e59aa8', flower: '#f3b6c0', heart: '#d9707f', leaf: '#7fa468', shape: 'rose' },
  { id: 'hart', tier: 4, grow: 30, perPod: [3, 5], pod: '#dc7f86', pea: '#dd6f7c', flower: '#f6c5cc', heart: '#dd6f7c', leaf: '#7fa468', shape: 'heart' },
  { id: 'maan', tier: 4, grow: 30, perPod: [3, 5], pod: '#d9dde6', pea: '#e6e8ee', flower: '#f1f1f6', heart: '#b9c3dc', leaf: '#8aa79a', shape: 'moon' },
  { id: 'ster', tier: 5, grow: 36, perPod: [3, 5], pod: '#4f5f8f', pea: '#55669a', flower: '#8f9fd0', heart: '#f0d77a', leaf: '#6f957f', shape: 'star' },
  { id: 'regenboog', tier: 5, grow: 36, perPod: [5, 7], pod: '#e9a0a0', pea: '#9cc9d4', flower: '#f6e3a0', heart: '#d98a90', leaf: '#7fa65e', shape: 'rainbow' },
  { id: 'goud', tier: 5, grow: 45, perPod: [2, 3], pod: '#e5bf4f', pea: '#ecc452', flower: '#fbe9a8', heart: '#e0a93a', leaf: '#9ab45e', shape: 'gold' },
  { id: 'poes', tier: 4, grow: 24, perPod: [4, 6], pod: '#e3a868', pea: '#e6ad6e', flower: '#f8ecd6', heart: '#e8b3aa', leaf: '#7fa65e', shape: 'cat' },
];
export const VARIETY = Object.fromEntries(VARIETIES.map((v) => [v.id, v]));

// Crossing: two different varieties flowering side by side give a wonder pea that grows into the child.
export const CROSSES = [
  ['groen', 'geel', 'suiker'],
  ['groen', 'peul', 'dauw'],
  ['blauw', 'peul', 'lila'],
  ['geel', 'kapu', 'zon'],
  ['lila', 'zon', 'roos'],
  ['roos', 'suiker', 'hart'],
  ['lila', 'dauw', 'maan'],
  ['maan', 'zon', 'ster'],
  ['dauw', 'zon', 'regenboog'],
  ['regenboog', 'ster', 'goud'],
];
export function crossOf(a, b) {
  const hit = CROSSES.find((c) => (c[0] === a && c[1] === b) || (c[0] === b && c[1] === a));
  return hit ? hit[2] : null;
}
export const parentsOf = (child) => { const c = CROSSES.find((x) => x[2] === child); return c ? [c[0], c[1]] : null; };

export const STAGES = ['seed', 'sprout', 'vine', 'flower', 'pods']; // stage numbers 0..4
export const WATER_LASTS = 2; // growth steps covered by one watering

// ---------------------------------------------------------------- cats
// coat is for the art. level: garden level from which the cat starts visiting. needs: a decoration that must
// stand in the garden first. night: only turns up after dark. fav: favourite pea (asked for most often).
// gift: what the cat brings at friendship level 1. hints: crossings whispered at friendship 2 and 4.
// role: the helper habit once the cat has moved in (friendship 3).
export const CATS = [
  { id: 'mies', level: 1, fav: 'groen', gift: { pea: 'geel', n: 3 }, hints: ['dauw', 'zon'], role: 'dopper',
    coat: { kind: 'tabby', base: '#e3a868', dark: '#c88446', light: '#f8ecd6', eye: '#3f302a', nose: '#d8898a' } },
  { id: 'pluis', level: 3, fav: 'geel', gift: { pea: 'blauw', n: 3 }, hints: ['lila', 'roos'], role: 'vinder',
    coat: { kind: 'fluffy', base: '#f7f1e6', dark: '#e3d8c8', light: '#fffaf2', eye: '#6f9bb5', nose: '#e2a3a6' } },
  { id: 'wolkje', level: 4, fav: 'peul', gift: { decor: 'kussen' }, hints: ['maan', 'hart'], role: 'gieter',
    coat: { kind: 'tabby', base: '#a9aeb3', dark: '#868c93', light: '#eeeae2', eye: '#7b9a62', nose: '#c98f92' } },
  { id: 'tijger', level: 5, fav: 'blauw', gift: { peas: 30 }, hints: ['regenboog', 'ster'], role: 'slak',
    coat: { kind: 'tabby', base: '#b4906a', dark: '#6f5540', light: '#efe2cc', eye: '#8a8f4a', nose: '#b9787a' } },
  { id: 'vlekje', level: 6, needs: 'kussen', fav: 'suiker', gift: { decor: 'bloempot' }, hints: ['goud'], role: 'bij',
    coat: { kind: 'calico', base: '#f8f1e4', dark: '#4f433d', mid: '#e0a060', light: '#fffaf2', eye: '#8a8f4a', nose: '#e2a3a6' } },
  { id: 'sokje', level: 8, fav: 'kapu', gift: { peas: 40 }, hints: ['goud'], role: 'plukker',
    coat: { kind: 'tuxedo', base: '#4f4947', dark: '#3d3836', light: '#f8f1e4', eye: '#c9a94e', nose: '#d8898a' } },
  { id: 'dropje', level: 7, night: true, fav: 'lila', gift: { decor: 'lantaarn' }, hints: [], role: 'nacht',
    coat: { kind: 'solid', base: '#55504f', dark: '#433f3e', light: '#6b6564', eye: '#d9b84e', nose: '#8f6f70' } },
  { id: 'karamel', level: 10, needs: 'krabpaal', fav: 'zon', gift: { peas: 50 }, hints: [], role: 'hartje',
    coat: { kind: 'point', base: '#f1e3c8', dark: '#8a6a52', light: '#faf3e2', eye: '#6f9bb5', nose: '#a8787a' } },
  { id: 'nootje', level: 12, needs: 'wolmand', fav: 'roos', gift: { decor: 'slingers' }, hints: [], role: 'geluk',
    coat: { kind: 'solid', base: '#8f6a50', dark: '#75543e', light: '#a98468', eye: '#7b9a62', nose: '#b9787a', kitten: true } },
  { id: 'maantje', level: 14, night: true, fav: 'maan', gift: { peas: 60 }, hints: [], role: 'ster',
    coat: { kind: 'moon', base: '#e6e6ec', dark: '#bfc3d2', light: '#fbfbfd', eye: '#9a8fc4', nose: '#d9a9b6' } },
];
export const CAT = Object.fromEntries(CATS.map((c) => [c.id, c]));
export const FRIEND_STEPS = [3, 10, 22, 40, 65]; // hearts with one cat needed for friendship 1..5
export const MOVE_IN = 3; // friendship at which a cat comes to live in the garden and starts helping

// ---------------------------------------------------------------- animals and sights (nature diary)
// when: day | night | dusk | any. area: where it shows up (null = anywhere). rain: only during or after rain.
// needs: decoration that must stand in the area. on: where in the scene it sits.
export const CRITTERS = [
  { id: 'lieveheersbeestje', when: 'day', on: 'plant' },
  { id: 'slak', when: 'any', rain: true, on: 'plant' },
  { id: 'vlinder', when: 'day', on: 'flower' },
  { id: 'bij', when: 'day', on: 'flower' },
  { id: 'regenworm', when: 'any', on: 'water' },
  { id: 'kikker', when: 'any', area: 'beek', on: 'ground' },
  { id: 'libel', when: 'day', area: 'beek', on: 'air' },
  { id: 'roodborstje', when: 'day', needs: ['vogelbad', 'vogelhuisje'], on: 'ground' },
  { id: 'egel', when: 'dusk', on: 'ground' },
  { id: 'uil', when: 'night', area: 'eik', on: 'tree' },
  { id: 'vuurvliegje', when: 'night', on: 'air' },
  { id: 'eekhoorn', when: 'day', area: 'eik', on: 'tree' },
  { id: 'mol', when: 'day', on: 'ground' },
  { id: 'muis', when: 'dusk', on: 'ground' },
  { id: 'vleermuis', when: 'night', on: 'air' },
  { id: 'regenboog', when: 'day', rain: true, on: 'sky' },
];
export const CRITTER = Object.fromEntries(CRITTERS.map((c) => [c.id, c]));

// ---------------------------------------------------------------- decorations
// cost: { hearts } or { pea, n }. level: garden level from which the stall sells it.
export const DECOR = [
  { id: 'kussen', level: 3, cost: { hearts: 8 } },
  { id: 'bloempot', level: 3, cost: { hearts: 6 } },
  { id: 'bankje', level: 4, cost: { hearts: 14 } },
  { id: 'vogelbad', level: 4, cost: { hearts: 18 } },
  { id: 'paddenstoelen', level: 5, cost: { hearts: 15 } },
  { id: 'lantaarn', level: 5, cost: { hearts: 22 } },
  { id: 'slakkenhotel', level: 6, cost: { hearts: 28 } },
  { id: 'vogelhuisje', level: 6, cost: { hearts: 30 } },
  { id: 'kabouter', level: 7, cost: { hearts: 32 } },
  { id: 'krabpaal', level: 8, cost: { hearts: 45 } },
  { id: 'kruiwagen', level: 8, cost: { hearts: 40 } },
  { id: 'slingers', level: 9, cost: { hearts: 38 } },
  { id: 'vijvertje', level: 9, cost: { hearts: 60 } },
  { id: 'wolmand', level: 10, cost: { hearts: 55 } },
  { id: 'bijenhotel', level: 10, cost: { hearts: 65 } },
  { id: 'windgong', level: 11, cost: { hearts: 60 } },
  { id: 'zonnewijzer', level: 12, cost: { hearts: 80 } },
  { id: 'schommel', level: 13, cost: { hearts: 100 } },
  { id: 'picknick', level: 14, cost: { hearts: 110 } },
  { id: 'kattenhuisje', level: 15, cost: { hearts: 150 } },
];
export const DECOR_BY_ID = Object.fromEntries(DECOR.map((d) => [d.id, d]));

// ---------------------------------------------------------------- areas
// Scene coordinates: 1280 x 800, origin top left. plots: where a plant stands (bottom centre of its soil mound).
// spots: places for a decoration. cats: places where a cat can sit (a third number puts its speech
// bubble beside the head instead of above it: -1 left, 1 right; used in the front row). barrel: where the watering can refills,
// table: the shelling table, sign: signpost to the map. perch: places where animals turn up (in the air,
// on the ground, in a tree). All of these are the foot point (bottom centre) of what stands there.
// free: how many plots are open from the start; the others are bought one by one (plotCost, in order).
export const AREAS = [
  {
    id: 'plek', level: 1, cost: null, moist: false, podBonus: 0, growFactor: 1,
    plots: [[265, 560], [415, 560], [565, 560], [715, 560], [865, 560], [1015, 560]],
    free: 3, plotCost: [{ pea: 'groen', n: 30 }, { pea: 'groen', n: 60 }, { pea: 'geel', n: 50 }],
    spots: [[450, 400], [1160, 455], [935, 755], [250, 405]],
    cats: [[1125, 750, -1], [305, 782, 1], [640, 405]],
    barrel: [95, 585], table: [215, 775], sign: [1205, 610],
    perch: { air: [[330, 250], [900, 230]], ground: [[480, 675], [1010, 640], [160, 660]], tree: [[120, 300]] },
  },
  {
    id: 'beek', level: 4, cost: { pea: 'geel', n: 60 }, moist: true, podBonus: 0, growFactor: 1, finds: 'peul',
    plots: [[420, 520], [570, 520], [720, 520], [870, 520]],
    free: 2, plotCost: [{ pea: 'peul', n: 40 }, { pea: 'blauw', n: 40 }],
    spots: [[280, 410], [1010, 405], [1170, 470], [130, 470]],
    cats: [[1090, 610], [230, 600], [640, 365]],
    barrel: null, table: null, sign: [1205, 590],
    perch: { air: [[300, 280], [950, 260]], ground: [[330, 640], [980, 650], [160, 720]], tree: [[150, 280]] },
  },
  {
    id: 'eik', level: 7, cost: { pea: 'blauw', n: 80 }, moist: false, podBonus: 1, growFactor: 1.3, finds: 'kapu',
    plots: [[590, 590], [740, 590], [890, 590], [1040, 590]],
    free: 2, plotCost: [{ pea: 'kapu', n: 50 }, { pea: 'suiker', n: 60 }],
    spots: [[660, 410], [900, 410], [1150, 455], [965, 760]],
    cats: [[1130, 755, -1], [330, 745, -1], [780, 415]],
    barrel: [440, 605], table: null, sign: [1215, 640],
    perch: { air: [[700, 240], [1000, 220]], ground: [[520, 720], [1010, 690], [200, 690]], tree: [[250, 300], [430, 255]] },
  },
  {
    id: 'wei', level: 10, cost: { pea: 'suiker', n: 100 }, moist: false, podBonus: 0, growFactor: 1, bees: true,
    plots: [[230, 575], [380, 575], [530, 575], [770, 575], [920, 575], [1070, 575]],
    rows: [[0, 1, 2], [3, 4, 5]],
    free: 3, plotCost: [{ pea: 'lila', n: 50 }, { pea: 'zon', n: 60 }, { pea: 'roos', n: 60 }],
    spots: [[330, 405], [650, 400], [970, 405], [1010, 760]],
    cats: [[1180, 765, -1], [215, 775, 1], [800, 410]],
    barrel: [95, 605], table: null, sign: [1215, 615],
    perch: { air: [[420, 250], [860, 230]], ground: [[650, 700], [1100, 660], [330, 690]], tree: [[650, 470]] },
  },
];
export const AREA = Object.fromEntries(AREAS.map((a) => [a.id, a]));
// neighbours of a plot (for crossing): next to each other in the same row
export function neighbours(areaId, i) {
  const a = AREA[areaId];
  const rows = a.rows || [a.plots.map((_, k) => k)];
  const out = [];
  for (const r of rows) {
    const k = r.indexOf(i);
    if (k < 0) continue;
    if (k > 0) out.push(r[k - 1]);
    if (k < r.length - 1) out.push(r[k + 1]);
  }
  return out;
}

// ---------------------------------------------------------------- tools
export const CAN_SIZES = [6, 9, 12]; // waterings in a full can, per can level
export const CAN_COST = [null, { pea: 'geel', n: 40 }, { pea: 'lila', n: 60 }];
export const COMPOST_COST = [null, { pea: 'peul', n: 60 }, { pea: 'zon', n: 80 }]; // each level: +1 pod per plant
export const BASE_PODS = 3;

// ---------------------------------------------------------------- levels
// Experience needed to go from level n to n + 1 (index 0 = level 1). Level 20 is the last.
export const LEVEL_XP = [30, 70, 120, 180, 260, 360, 480, 620, 780, 960, 1160, 1380, 1620, 1880, 2160, 2460, 2780, 3120, 3480];
export const MAX_LEVEL = LEVEL_XP.length + 1;
export const XP = { harvest: 2, pod: 1, order: 5, discover: 40, critterNew: 15, critter: 1, friend: 20, quest: 10, pet: 0 };

// ---------------------------------------------------------------- day, weather
export const DAY_LENGTH = 480; // seconds for one full day
// part of the day by fraction of DAY_LENGTH
export function dayPart(t) {
  const f = (((t % DAY_LENGTH) + DAY_LENGTH) % DAY_LENGTH) / DAY_LENGTH;
  if (f < 0.55) return 'day';
  if (f < 0.66) return 'dusk';
  if (f < 0.92) return 'night';
  return 'dawn';
}
export const RAIN = { every: [240, 420], lasts: 28, rainbow: 0.5, rainbowLasts: 40 };

// ---------------------------------------------------------------- helper habits (seconds between actions)
export const ROLES = {
  dopper: { every: 8 }, // shells one pod
  vinder: { every: 100 }, // brings a few peas
  gieter: { every: 14 }, // waters one thirsty plant
  slak: { every: 10 }, // carries a snail away
  bij: {}, // crossings give a second wonder pea, or double the bonus
  plukker: { every: 18 }, // picks one ripe plant
  nacht: { factor: 1.3 }, // everything grows faster at night
  hartje: {}, // one extra heart per order
  geluk: {}, // lucky pods twice as often
  ster: { every: 150 }, // at night, a falling star leaves a present
};

// ---------------------------------------------------------------- stickers (milestones)
// stat: a counter in state.stats, or a special check done in sim.js
export const STICKERS = [
  { id: 'eerste', stat: 'harvests', n: 1 },
  { id: 'oogst50', stat: 'harvests', n: 50 },
  { id: 'oogst250', stat: 'harvests', n: 250 },
  { id: 'peas100', stat: 'peas', n: 100 },
  { id: 'peas1000', stat: 'peas', n: 1000 },
  { id: 'peas5000', stat: 'peas', n: 5000 },
  { id: 'water100', stat: 'waters', n: 100 },
  { id: 'orders10', stat: 'orders', n: 10 },
  { id: 'orders50', stat: 'orders', n: 50 },
  { id: 'aai50', stat: 'pets', n: 50 },
  { id: 'soorten5', stat: 'varieties', n: 5 },
  { id: 'soorten10', stat: 'varieties', n: 10 },
  { id: 'soorten16', stat: 'varieties', n: 16 },
  { id: 'poezen3', stat: 'residents', n: 3 },
  { id: 'poezen10', stat: 'residents', n: 10 },
  { id: 'dieren8', stat: 'critters', n: 8 },
  { id: 'dieren16', stat: 'critters', n: 16 },
  { id: 'regen', stat: 'rains', n: 5 },
  { id: 'nacht', stat: 'nightHarvests', n: 10 },
  { id: 'geluk', stat: 'lucky', n: 20 },
  { id: 'tuin', stat: 'areas', n: 4 },
  { id: 'versier', stat: 'placed', n: 8 },
  { id: 'vriend', stat: 'bestFriends', n: 1 },
  { id: 'goud', stat: 'hasGold', n: 1 },
];
