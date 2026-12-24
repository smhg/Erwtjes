// Backgrounds, part 2: the old oak, the flower meadow and the map.
// Each one is a full 1280 x 800 painting; the game lays plants, cats, objects and the HUD on top.
import { sprite, P, rng } from './wc.js';

const f = (n) => Math.round(n * 10) / 10;
const circ = (cx, cy, r) => `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}"/>`;
const ell = (cx, cy, rx, ry, rot = 0) => `<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="${f(rx)}" ry="${f(ry)}"${rot ? ` transform="rotate(${f(rot)} ${f(cx)} ${f(cy)})"` : ''}/>`;
// Pencil lines in another colour or weight. (The .pen class sets stroke in CSS, so plain attributes on the
// same element lose; an inline style wins.)
const pen = (body, stroke = P.pencil, width = 1.4, opacity = 0.62, extra = '') => `<g class="pen" style="stroke:${stroke};stroke-width:${width};opacity:${opacity}" ${extra}>${body}</g>`;

// ---------------------------------------------------------------------------------------------
// Layout check: add &marks to the contact-sheet URL to see where the game will put its things.
// (dev/bake.mjs never passes it, so baked images are always clean.)
const MARKS = typeof location !== 'undefined' && /[?&]marks\b/.test(location.search);
function marks(m) {
  if (!MARKS) return '';
  const box = (x, y, w, h, c) => `<rect x="${x - w / 2}" y="${y - h}" width="${w}" height="${h}" fill="none" stroke="${c}" stroke-width="1.5" stroke-dasharray="6 4"/><circle cx="${x}" cy="${y}" r="4" fill="${c}"/>`;
  return [
    '<rect x="0" y="0" width="1280" height="110" fill="none" stroke="#555" stroke-dasharray="3 5"/>',
    '<rect x="400" y="695" width="480" height="105" fill="none" stroke="#555" stroke-dasharray="3 5"/>',
    ...(m.plots || []).map(([x, y]) => box(x, y, 150, 235, '#d22')),
    ...(m.objects || []).map(([x, y, w, h]) => box(x, y, w, h, '#22d')),
    ...(m.decor || []).map(([x, y]) => box(x, y, 150, 150, '#a2a')),
    ...(m.cats || []).map(([x, y]) => box(x, y, 180, 190, '#e80')),
    ...(m.air || []).map(([x, y]) => `<circle cx="${x}" cy="${y}" r="30" fill="none" stroke="#088" stroke-width="1.5"/><circle cx="${x}" cy="${y}" r="4" fill="#088"/>`),
    ...(m.ground || []).map(([x, y]) => box(x, y, 80, 60, '#088')),
    ...(m.names || []).map(([x, y]) => `<rect x="${x - 115}" y="${y - 85}" width="230" height="170" fill="none" stroke="#d22" stroke-dasharray="6 4"/><rect x="${x - 115}" y="${y + 85}" width="230" height="60" fill="none" stroke="#22d" stroke-dasharray="2 4"/>`),
  ].join('');
}

// ---------------------------------------------------------------------------------------------
// Shared bits

// A paper-coloured mask with a ragged inner edge: guarantees the strip of bare paper around the painting,
// also where foliage runs off the page.
const edgeDef = (id) => `<filter id="${id}" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="0.018" numOctaves="3" seed="6" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="12" xChannelSelector="R" yChannelSelector="G"/><feGaussianBlur stdDeviation=".8"/></filter>`;
const frame = (id) => `<path fill="${P.paper}" fill-rule="evenodd" filter="url(#${id})" d="M-80 -80 H1360 V880 H-80Z M15 21 C 200 12 420 20 640 15 C 860 10 1080 20 1265 16 C 1268 200 1263 420 1266 600 C 1268 680 1265 740 1266 789 C 1000 793 700 786 420 790 C 260 792 120 787 14 790 C 11 600 17 380 13 200 C 12 120 15 60 15 21Z"/>`;

const tuft = (x, y, s = 1, c = '#7d9d5c', o = 0.8) => `<g transform="translate(${f(x)} ${f(y)}) scale(${f(s)})" fill="none" stroke="${c}" stroke-width="2.2" stroke-linecap="round" opacity="${o}"><path d="M0 0 q-4 -10 -8 -14 M0 0 q0 -12 1 -19 M0 0 q4 -9 9 -12"/></g>`;

const FROND = `<g class="ws"><path d="M-1.6 0 L1.6 0 L.6 -104 L-.6 -104Z"/>${[[13, 18, 4.4], [12, 33, 4.2], [10.5, 48, 3.9], [8.5, 62, 3.5], [6.5, 75, 3], [4.5, 87, 2.4]]
  .map(([r, y, ry]) => `<ellipse cx="${-r}" cy="${-y}" rx="${r}" ry="${ry}" transform="rotate(22 ${-r} ${-y})"/><ellipse cx="${r}" cy="${-y}" rx="${r}" ry="${ry}" transform="rotate(-22 ${r} ${-y})"/>`).join('')}<ellipse cx="0" cy="-100" rx="2.4" ry="5"/></g>`;
const frond = (x, y, rot, s, fill) => `<g fill="${fill}" transform="translate(${x} ${y}) rotate(${rot}) scale(${s})">${FROND}</g>`;

const mush = (x, y, s, cap = P.red, dots = true) => `<g transform="translate(${x} ${y}) scale(${s})">
  <path class="ws" fill="#f3e6cf" d="M-5 -2 C -6 10 -8 17 -7 19 C -3 22 3 22 7 19 C 8 15 6 8 5 -2Z"/>
  <path class="ws" fill="${cap}" d="M-18 0 C -18 -21 18 -21 18 0 C 9 4 -9 4 -18 0Z"/>
  ${dots ? '<g fill="#f8efdf"><circle cx="-8" cy="-7" r="2.6"/><circle cx="2" cy="-11" r="3"/><circle cx="10" cy="-5" r="2.2"/></g>' : '<ellipse cx="6" cy="-9" rx="6" ry="3" fill="#f3e2c2" opacity=".5"/>'}</g>`;

// true when (x, y) is clear of every foot point (ellipse rx, ry around it) and of every rectangle [x0, y0, x1, y1]
const avoider = (pts, rx, ry, rects = []) => (x, y) => pts.every(([px, py]) => ((x - px) / rx) ** 2 + ((y - py) / ry) ** 2 > 1)
  && rects.every(([a, b, c, d]) => !(x > a && x < c && y > b && y < d));
function spots(R, n, x0, y0, x1, y1, ok = () => true) {
  const out = []; let guard = 0;
  while (out.length < n && guard++ < n * 40) {
    const x = x0 + R() * (x1 - x0), y = y0 + R() * (y1 - y0);
    if (ok(x, y)) out.push([Math.round(x), Math.round(y)]);
  }
  return out;
}
// smooth path through points
const smooth = (p) => {
  let d = `M${p[0][0]} ${p[0][1]}`;
  for (let i = 1; i < p.length - 1; i++) d += ` Q ${p[i][0]} ${p[i][1]} ${f((p[i][0] + p[i + 1][0]) / 2)} ${f((p[i][1] + p[i + 1][1]) / 2)}`;
  const l = p[p.length - 1];
  return d + ` L${l[0]} ${l[1]}`;
};

// Wild flowers, collected in buckets so that each colour is one wash.
const FL = { poppy: '#d27c70', daisy: '#fbf5e6', corn: '#8ea8d6', butter: '#ecca62', lilac: '#b6a0d6' };
const bucket = () => ({ stems: [], pet: { poppy: [], daisy: [], corn: [], butter: [], lilac: [] }, cen: [] });
function addFlower(B, kind, x, y, s, R) {
  const lean = (R() - 0.5) * 8, h = (15 + R() * 12) * s;
  B.stems.push(`<path d="M${x} ${y} q${f(lean)} ${f(h * 0.5)} ${f(lean * 0.4)} ${f(h)}"/>`);
  const t = `translate(${x} ${y}) scale(${f(s)}) rotate(${f((R() - 0.5) * 36)})`;
  if (kind === 'poppy') {
    B.pet.poppy.push(`<path transform="${t}" d="M-8 3 C -12 -7 -3 -11 0 -7 C 3 -11 12 -7 8 3 C 4 7 -4 7 -8 3Z"/>`);
    B.cen.push(`<ellipse cx="${x}" cy="${f(y - s)}" rx="${f(2.1 * s)}" ry="${f(1.7 * s)}" fill="#5a4636" opacity=".75"/>`);
  } else if (kind === 'daisy') {
    B.pet.daisy.push(`<g transform="${t}">${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<ellipse cx="0" cy="-5.2" rx="2.5" ry="4.6" transform="rotate(${a})"/>`).join('')}</g>`);
    B.cen.push(`<circle cx="${x}" cy="${y}" r="${f(2.7 * s)}" fill="#e2b85a"/>`);
  } else if (kind === 'corn') {
    B.pet.corn.push(`<g transform="${t}">${[0, 40, 80, 120, 160, 200, 240, 280, 320].map((a) => `<path d="M0 0 L-2.4 -7.5 L0 -6 L2.4 -7.5Z" transform="rotate(${a})"/>`).join('')}<circle r="3.4"/></g>`);
    B.cen.push(`<circle cx="${x}" cy="${y}" r="${f(1.8 * s)}" fill="#6d82b8" opacity=".85"/>`);
  } else if (kind === 'lilac') {
    B.pet.lilac.push(`<path transform="${t}" d="M-4 -4 C -5 -9 5 -9 4 -4 C 5 0 4 4 5 6 L2 4 L0 7 L-2 4 L-5 6 C -4 4 -5 0 -4 -4Z"/>`);
  } else {
    B.pet.butter.push(`<g transform="${t}">${[0, 72, 144, 216, 288].map((a) => `<circle cx="0" cy="-3.4" r="3.1" transform="rotate(${a})"/>`).join('')}</g>`);
    B.cen.push(`<circle cx="${x}" cy="${y}" r="${f(1.6 * s)}" fill="#d49f3a" opacity=".9"/>`);
  }
}
const drawBucket = (B, stem = '#7d9d5c') => pen(B.stems.join(''), stem, 1.8, 0.85)
  + Object.keys(B.pet).filter((k) => B.pet[k].length).map((k) => `<g class="ws" fill="${FL[k]}">${B.pet[k].join('')}</g>`).join('') + B.cen.join('');

// A soil bed with a stone edging along the front, as in the reference picture. xs: plot foot points, y: their line.
function stoneBed(xs, y, R, mossy) {
  const x0 = xs[0] - 80, x1 = xs[xs.length - 1] + 80, w = x1 - x0, cx = (x0 + x1) / 2;
  const yt = y - 38, yb = y + 42, cy = y + 4;
  const d = `M${x0} ${cy} C ${x0} ${yt + 14} ${x0 + 56} ${yt + 3} ${x0 + 150} ${yt} C ${f(x0 + w * 0.38)} ${yt - 4} ${f(x1 - w * 0.38)} ${yt - 3} ${x1 - 150} ${yt} C ${x1 - 52} ${yt + 3} ${x1} ${yt + 16} ${x1} ${cy} C ${x1} ${yb - 14} ${x1 - 66} ${yb - 2} ${x1 - 160} ${yb} C ${f(x1 - w * 0.38)} ${yb + 4} ${f(x0 + w * 0.38)} ${yb + 3} ${x0 + 160} ${yb} C ${x0 + 50} ${yb - 2} ${x0} ${yb - 14} ${x0} ${cy}Z`;
  const o = [];
  o.push(`<ellipse class="soft" cx="${cx}" cy="${yb + 14}" rx="${w / 2 + 4}" ry="16" fill="#587a4e" opacity=".34"/>`);
  o.push(`<path class="pap" d="${d}"/><path class="w" fill="${P.soil1}" d="${d}"/>`);
  o.push(`<ellipse class="w" cx="${cx + 40}" cy="${yt + 15}" rx="${f(w * 0.36)}" ry="8" fill="#caa685" opacity=".5"/>`);
  o.push(`<g class="w" fill="${P.soil2}" opacity=".6">${xs.map((x) => ell(x, y + 5, 60, 16)).join('')}</g>`);
  // crumbs
  const crumbs = spots(R, 26, x0 + 30, yt + 8, x1 - 30, yb - 8).map(([x, yy]) => ell(x, yy, 2 + R() * 3, 1.4 + R() * 1.4)).join('');
  o.push(`<g class="ws" fill="#84624e" opacity=".5">${crumbs}</g>`);
  // stones
  const n = Math.round(w / 46), a = [], b = [], m = [];
  for (let i = 0; i <= n; i++) {
    const x = x0 + 12 + (i / n) * (w - 24), u = (x - cx) / (w / 2);
    const yy = cy + (yb + 5 - cy) * Math.sqrt(Math.max(0, 1 - Math.abs(u) ** 3.2));
    const s = ell(x, yy + (R() - 0.5) * 3, 19 + R() * 6, 10.5 + R() * 2.5, (R() - 0.5) * 10);
    (i % 2 ? b : a).push(s);
    if (mossy && R() < 0.4) m.push(ell(x - 6 + R() * 6, yy - 5, 8 + R() * 5, 3.4 + R() * 2));
  }
  o.push(`<g class="ws" fill="${P.stone2}">${b.join('')}</g><g class="ws" fill="${P.stone1}">${a.join('')}</g>`);
  if (mossy) o.push(`<g class="ws" fill="#9cb36e" opacity=".75">${m.join('')}</g>`);
  return o.join('');
}

// ---------------------------------------------------------------------------------------------
// bg-eik: the old oak

const OAKLEAF = 'M0 0 C 3 2 5 3 4 6 C 7 6 8 9 6 11 C 9 12 9 15 6 16 C 7 19 4 22 0 24 C -4 22 -7 19 -6 16 C -9 15 -9 12 -6 11 C -8 9 -7 6 -4 6 C -5 3 -3 2 0 0Z';
const IVYLEAF = 'M0 0 C -4 -3 -9 -3 -10 -8 C -8 -8 -7 -9 -6 -10 C -7 -14 -3 -16 0 -19 C 3 -16 7 -14 6 -10 C 7 -9 8 -8 10 -8 C 9 -3 4 -3 0 0Z';
const acorn = (x, y, rot, s = 1) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})"><ellipse class="ws" cx="0" cy="3" rx="4.4" ry="5.8" fill="#cfa868"/><path class="ws" fill="#9a7c5c" d="M-5.4 0 C -5.4 -7 5.4 -7 5.4 0 C 2 1.6 -2 1.6 -5.4 0Z"/><path d="M0 -5 l1 -4" stroke="#8a6c50" stroke-width="1.3" stroke-linecap="round" fill="none"/></g>`;

function eik() {
  const R = rng(4711);
  const M = {
    plots: [[590, 590], [740, 590], [890, 590], [1040, 590]],
    objects: [[440, 605, 110, 150], [1215, 640, 100, 150]],
    decor: [[660, 410], [900, 410], [1150, 455], [965, 760]],
    cats: [[1130, 755], [330, 745], [780, 415]],
    air: [[700, 240], [1000, 220], [250, 300], [430, 255]],
    ground: [[520, 720], [1010, 690], [200, 690]],
  };
  const feet = [...M.objects, ...M.decor, ...M.cats, ...M.ground];
  const free = avoider(feet, 64, 30, [[500, 540, 1130, 652], [400, 692, 880, 800], [14, 120, 392, 690], [190, 650, 474, 790]]);
  const o = [];

  o.push(`<defs>${edgeDef('eikEdge')}
    <linearGradient id="eikSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a9cbd4"/><stop offset=".6" stop-color="#cbdfd6"/><stop offset="1" stop-color="#ebe6c6"/></linearGradient>
    <linearGradient id="eikGround" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cfd9a2"/><stop offset=".45" stop-color="#b4c888"/><stop offset="1" stop-color="#97b572"/></linearGradient>
  </defs>`);

  // sky
  o.push(`<path class="xl" fill="url(#eikSky)" d="M24 34 C 220 18 420 30 640 24 C 860 18 1080 30 1258 26 L1262 392 L20 392Z"/>`);
  o.push(`<g class="soft" fill="#f9f2e3" opacity=".9"><ellipse cx="870" cy="156" rx="74" ry="18"/><ellipse cx="910" cy="140" rx="38" ry="17"/><ellipse cx="842" cy="142" rx="30" ry="14"/><ellipse cx="1070" cy="214" rx="52" ry="12"/></g>`);

  // forest behind: three layers, pale trunks in between
  let far = '';
  for (let x = 34; x < 1262; x += 50 + R() * 24) far += circ(x, 256 + R() * 26, 44 + R() * 14);
  o.push(`<g class="wl" fill="#b6cec5" opacity=".92">${far}<rect x="22" y="284" width="1236" height="86"/></g>`);
  o.push(`<g class="w" fill="#9db6aa" opacity=".5">${[[628, 250, 6], [716, 262, 4], [800, 244, 7], [906, 258, 5], [968, 250, 4], [1096, 240, 7], [1190, 256, 5], [480, 262, 5]]
    .map(([x, y, w]) => `<path d="M${x - w} 372 C ${x - w + 1} 330 ${x - w * 0.6} 290 ${x - w * 0.5} ${y} L${x + w * 0.5} ${y} C ${x + w * 0.6} 290 ${x + w - 1} 330 ${x + w} 372Z"/>`).join('')}</g>`);
  o.push(`<path class="w" fill="${P.fir}" opacity=".8" d="M1040 366 L1064 262 L1090 366Z"/><path class="w" fill="#93b5a4" opacity=".75" d="M744 366 L762 292 L782 366Z"/><path class="w" fill="#93b5a4" opacity=".75" d="M560 366 L576 300 L594 366Z"/>`);
  let mid = '';
  for (let x = 40; x < 1262; x += 56 + R() * 40) mid += circ(x, 328 + R() * 14, 26 + R() * 12);
  o.push(`<g class="wl" fill="${P.far2}" opacity=".92">${mid}<rect x="22" y="342" width="1236" height="34"/></g>`);
  let near = '';
  for (const [a, b] of [[420, 640], [1090, 1262]]) for (let x = a; x < b; x += 44 + R() * 26) near += circ(x, 350 + R() * 8, 18 + R() * 10);
  o.push(`<g class="wl" fill="#8fb38a" opacity=".7">${near}</g>`);
  o.push(pen('<path d="M700 352 L700 374"/><path d="M846 350 L847 374"/><path d="M1000 352 L1000 374"/><path d="M1150 350 L1150 374"/>', '#8a7460', 1.4, 0.45));

  // ground
  o.push(`<path class="xl" fill="url(#eikGround)" d="M18 366 C 200 352 400 364 640 358 C 880 352 1080 364 1262 360 L1264 786 L16 786Z"/>`);
  o.push(`<ellipse class="xl" cx="850" cy="556" rx="380" ry="112" fill="#e8e7b2" opacity=".55"/>`);
  o.push(`<ellipse class="xl" cx="860" cy="408" rx="330" ry="24" fill="#a9c387" opacity=".4"/>`);
  // the shade of the oak, in two loose washes
  o.push(`<ellipse class="xl" cx="190" cy="600" rx="330" ry="200" fill="#7b9c62" opacity=".3"/>`);
  o.push(`<path class="wl" fill="#7b9c62" opacity=".26" d="M20 420 C 200 400 420 410 520 450 C 600 490 560 560 500 620 C 470 680 560 730 520 786 L20 786Z"/>`);
  o.push(`<ellipse class="xl" cx="1200" cy="778" rx="250" ry="70" fill="#87a868" opacity=".4"/>`);
  o.push(`<g class="wl" fill="#8eae6c" opacity=".3">${ell(560, 680, 120, 26)}${ell(1050, 690, 100, 22)}${ell(1150, 500, 90, 20)}${ell(760, 730, 130, 24)}${ell(470, 440, 90, 18)}</g>`);
  o.push(`<g class="wl" fill="#e6cf8e" opacity=".3">${ell(930, 716, 110, 36)}${ell(700, 446, 120, 18)}</g>`);
  // dappled light in the shade
  o.push(`<g class="wl" fill="#f0edb8" opacity=".62">${[[456, 452, 46, 11], [548, 500, 34, 9], [470, 668, 46, 12], [590, 716, 44, 11], [118, 738, 44, 11], [306, 722, 38, 10], [404, 520, 26, 7], [680, 672, 36, 9], [150, 700, 30, 8],
    [420, 420, 30, 7], [500, 560, 22, 6], [520, 762, 40, 9], [380, 776, 30, 7], [640, 700, 20, 6], [476, 494, 18, 5], [60, 780, 30, 6]]
    .map((e) => ell(...e)).join('')}</g>`);
  // undergrowth at the left edge, behind the oak
  o.push(`<g class="wl" fill="${P.leaf2}" opacity=".85">${circ(34, 566, 40)}${circ(84, 596, 30)}${circ(30, 622, 30)}${circ(60, 520, 22)}</g>`);
  o.push(`<g class="wl" fill="${P.leafHi}" opacity=".6">${ell(52, 544, 22, 11)}${ell(90, 580, 14, 8)}</g>`);
  // cast shadow of the oak
  o.push(`<ellipse class="soft" cx="250" cy="690" rx="250" ry="30" fill="#557649" opacity=".42"/>`);

  // canopy behind the trunk
  o.push(`<g class="wl" fill="${P.leaf2}" opacity=".95">${[[30, 90, 90], [130, 60, 80], [240, 70, 84], [350, 60, 76], [450, 80, 68], [540, 62, 62], [628, 80, 52], [60, 190, 70], [170, 170, 70], [300, 150, 70], [416, 148, 54], [514, 136, 46], [704, 62, 40], [20, 270, 50]]
    .map((c) => circ(...c)).join('')}</g>`);
  o.push(`<g class="wl" fill="#5c8556" opacity=".4">${ell(70, 220, 60, 34)}${ell(380, 150, 60, 30)}${ell(520, 120, 50, 24)}${ell(640, 80, 40, 22)}</g>`);

  // the oak: trunk, branch and roots as one wash
  const oak = 'M140 120 C 137 250 133 370 124 470 C 118 545 100 596 70 628 C 48 650 30 676 20 712 C 28 720 40 716 48 706 C 70 686 100 674 132 668 C 160 662 182 664 196 674 C 206 700 208 726 224 750 C 230 760 242 759 245 749 C 248 722 264 698 284 680 C 296 670 312 670 324 678 C 364 694 400 720 436 760 C 444 771 457 768 459 758 C 446 714 420 672 380 644 C 350 606 337 540 335 470 C 333 410 334 372 334 338 C 350 308 392 295 430 291 C 480 288 530 272 596 244 L592 232 C 530 250 480 258 430 255 C 395 252 352 240 320 220 C 316 190 314 150 314 120Z';
  const twig = 'M472 258 C 490 236 504 212 518 184 L532 190 C 522 216 512 242 506 264Z';
  o.push(`<g class="softS" fill="#557649" opacity=".4">${ell(206, 730, 16, 34, 8)}${ell(388, 736, 18, 44, -34)}${ell(30, 716, 26, 10)}</g>`);
  o.push(`<g class="w" fill="#b09b86"><path d="${oak}"/><path d="${twig}"/></g>`);
  // shade on the left, light on the right
  o.push(`<path class="w" fill="#8d7966" opacity=".5" d="M140 120 C 137 250 133 370 124 470 C 118 545 100 596 70 628 C 48 650 30 676 20 712 C 28 720 40 716 48 706 C 70 686 100 674 132 668 L162 664 C 176 560 186 420 190 300 C 192 230 194 170 198 120Z"/>`);
  o.push(`<path class="w" fill="#cfbba2" opacity=".55" d="M294 300 C 302 380 300 470 306 540 C 312 590 334 626 380 644 C 350 606 337 540 335 470 C 333 410 334 372 334 338 C 322 322 306 310 294 300Z"/>`);
  o.push(`<path class="w" fill="#cfbba2" opacity=".5" d="M330 226 C 370 244 430 256 480 257 C 530 256 566 244 592 232 L594 240 C 560 254 520 264 480 266 C 430 266 372 256 330 240Z"/>`);
  o.push(`<path class="w" fill="#8d7966" opacity=".45" d="M334 338 C 350 308 392 295 430 291 C 480 288 530 272 596 244 C 540 262 480 272 430 275 C 390 277 356 292 336 312Z"/>`);
  o.push(`<g class="w" fill="#8d7966" opacity=".42"><path d="M196 674 C 206 700 208 726 224 750 C 227 755 232 757 236 756 C 226 730 228 704 234 682Z"/><path d="M324 678 C 364 694 400 720 436 760 C 440 766 446 768 450 767 C 420 720 392 696 352 676Z"/></g>`);
  o.push(`<g class="ws" fill="#8d7966" opacity=".3">${ell(224, 480, 7, 40, 3)}${ell(268, 420, 6, 34, -2)}${ell(204, 600, 7, 30, 6)}${ell(300, 590, 6, 28, -8)}${ell(176, 300, 6, 36, 2)}</g>`);
  // hollows between the roots
  o.push(`<g class="softS" fill="#5c4b3e" opacity=".3">${ell(160, 668, 28, 6)}${ell(304, 678, 22, 6)}</g>`);
  // moss
  o.push(`<g class="w" fill="#93ad6a" opacity=".72">
    <path d="M128 440 C 122 510 108 580 76 626 C 96 618 120 596 134 558 C 146 520 150 470 148 430Z"/>
    <path d="M150 190 C 146 240 150 290 144 340 C 156 320 166 280 166 240 C 166 220 162 200 158 186Z"/>
    <path d="M326 222 C 366 240 420 252 476 253 C 440 240 380 236 336 216Z"/>
    <path d="M250 686 C 260 682 272 680 284 680 C 272 692 264 704 258 718 C 254 706 252 696 250 686Z"/>
    <path d="M352 664 C 384 670 418 700 442 742 C 444 728 430 696 406 672 C 392 658 372 648 356 648Z"/>
    <path d="M70 630 C 52 648 38 668 28 692 C 48 676 80 664 112 660 C 100 648 84 636 70 630Z"/>
  </g>`);
  o.push(`<g class="ws" fill="#b5c780" opacity=".7">${ell(118, 556, 10, 26, 12)}${ell(412, 684, 14, 6, 44)}${ell(400, 244, 26, 4, 8)}${ell(58, 654, 14, 5, -30)}</g>`);
  // specks of sun on the bark
  o.push(`<g class="ws" fill="#e6d6b4" opacity=".4">${ell(300, 380, 10, 16)}${ell(280, 500, 8, 14)}${ell(236, 370, 7, 10)}${ell(316, 560, 7, 12)}${ell(210, 460, 6, 9)}</g>`);
  // the knot hole (an owl will sit in it, feet at 250,300)
  o.push(`<ellipse class="w" cx="250" cy="270" rx="39" ry="45" fill="#917a66"/>`);
  o.push(`<ellipse class="w" cx="250" cy="270" rx="30" ry="36" fill="#5e4b3f"/>`);
  o.push(`<ellipse class="ws" cx="245" cy="264" rx="20" ry="25" fill="#4a3a31" opacity=".6"/>`);
  o.push(`<path class="ws" fill="#c4ae95" d="M218 300 C 232 310 268 310 282 300 C 276 314 224 314 218 300Z"/>`);
  // bark
  o.push(pen(`<path d="M170 200 C 166 260 172 330 164 400"/><path d="M206 340 C 200 400 206 470 196 540"/><path d="M290 336 C 294 400 288 470 296 560"/>
    <path d="M152 480 C 146 540 132 590 106 630"/><path d="M242 400 C 238 470 244 540 236 640"/><path d="M312 480 C 316 540 330 600 356 640"/>
    <path d="M270 560 C 268 600 272 630 276 672"/><path d="M182 560 C 178 600 172 630 170 656"/>
    <path d="M202 266 C 198 240 216 216 250 212 C 284 214 302 240 300 270"/><path d="M196 302 C 206 332 240 342 264 334"/>
    <path d="M306 250 C 304 280 310 300 306 330"/>
    <path d="M344 266 C 380 274 420 276 470 272"/><path d="M456 266 C 500 266 540 256 580 244"/>
    <path d="M216 690 C 220 710 222 730 231 746"/><path d="M350 686 C 388 704 418 730 442 756"/><path d="M84 644 C 64 664 46 684 34 706"/>
    <path d="M222 640 C 214 656 208 668 204 684"/><path d="M330 640 C 344 656 358 668 372 676"/>`, P.pencil, 1.4, 0.42));
  // two bracket fungi on the lit side
  o.push(`<g class="ws"><path fill="#dcc097" d="M322 420 C 328 407 352 407 358 419 C 348 426 332 426 322 420Z"/><path fill="#cfae84" d="M324 452 C 328 442 346 442 350 451 C 342 457 332 457 324 452Z"/></g>`);
  o.push(pen('<path d="M324 421 C 334 425 348 425 357 420"/><path d="M326 453 C 334 456 342 456 349 452"/>', '#f6ead2', 1.6, 0.8));

  // twigs at the end of the branch, then the canopy in front
  o.push(pen('<path d="M560 242 C 580 232 600 226 620 224"/><path d="M524 190 C 532 176 540 168 552 160"/>', '#8b745f', 3, 0.7));
  o.push(`<g class="wl" fill="${P.leaf1}" opacity=".96">${[[40, 70, 70], [140, 100, 66], [236, 112, 70], [318, 96, 58], [90, 170, 52], [400, 70, 56], [500, 84, 46], [585, 200, 38], [540, 172, 30], [626, 222, 22], [190, 176, 34], [600, 70, 36]]
    .map((c) => circ(...c)).join('')}</g>`);
  o.push(`<g class="wl" fill="#648c5b" opacity=".45">${ell(70, 130, 56, 34)}${ell(200, 150, 56, 30)}${ell(300, 130, 44, 26)}${ell(420, 100, 40, 22)}${ell(570, 214, 28, 16)}${ell(120, 200, 40, 20)}</g>`);
  o.push(`<g class="wl" fill="${P.leafHi}" opacity=".7">${ell(180, 70, 34, 17)}${ell(300, 62, 30, 15)}${ell(430, 46, 30, 14)}${ell(86, 44, 30, 15)}${ell(600, 184, 20, 11)}${ell(520, 66, 24, 12)}${ell(250, 122, 24, 12)}</g>`);
  // a few oak leaves that read as oak
  const leafAt = [[474, 158, 20, 1.3], [612, 244, 14, 1.3], [556, 236, -8, 1.1], [644, 214, 50, 1.1], [388, 132, -16, 1.3], [352, 170, 24, 1.2], [116, 232, -20, 1.3], [60, 262, 14, 1.2], [680, 110, 30, 1.2], [656, 136, -24, 1.1], [730, 96, 10, 1.1], [420, 196, 12, 1.2], [596, 132, -30, 1.1], [540, 216, 30, 1.0]];
  o.push(`<g class="ws" fill="#7fa268">${leafAt.map(([x, y, r, s], i) => (i % 2 ? '' : `<path transform="translate(${x} ${y}) rotate(${r}) scale(${s})" d="${OAKLEAF}"/>`)).join('')}</g>`);
  o.push(`<g class="ws" fill="#9cb873">${leafAt.map(([x, y, r, s], i) => (i % 2 ? `<path transform="translate(${x} ${y}) rotate(${r}) scale(${s})" d="${OAKLEAF}"/>` : '')).join('')}</g>`);

  // leaves hanging in from the top right
  o.push(`<g class="wl" fill="${P.leaf3}" opacity=".95">${circ(1236, 56, 70)}${circ(1150, 36, 48)}${circ(1262, 150, 44)}${circ(1092, 44, 26)}</g>`);
  o.push(`<g class="wl" fill="#84a868" opacity=".5">${ell(1240, 110, 40, 26)}${ell(1160, 56, 34, 16)}</g>`);
  o.push(`<g class="wl" fill="#d5e0a2" opacity=".7">${ell(1200, 40, 28, 13)}${ell(1250, 84, 18, 11)}</g>`);

  // ivy up the trunk
  const vine1 = [[96, 652], [110, 604], [124, 560], [134, 512], [130, 462], [140, 412], [144, 362], [154, 318], [152, 280]];
  const vine2 = [[134, 512], [160, 486], [178, 446], [174, 404], [186, 372]];
  o.push(pen(`<path d="${smooth(vine1)}"/><path d="${smooth(vine2)}"/>`, '#6c8b58', 2.2, 0.85));
  const ivy = [[], []];
  [vine1, vine2].forEach((v) => v.forEach(([x, y], i) => {
    const side = i % 2 ? 1 : -1;
    ivy[i % 2].push(`<path transform="translate(${x + side * 4} ${y}) rotate(${f(side * (62 + R() * 30))}) scale(${f(0.8 + R() * 0.35)})" d="${IVYLEAF}"/>`);
    if (i < v.length - 1) {
      const nx = (x + v[i + 1][0]) / 2, ny = (y + v[i + 1][1]) / 2;
      ivy[(i + 1) % 2].push(`<path transform="translate(${f(nx - side * 4)} ${f(ny)}) rotate(${f(-side * (62 + R() * 30))}) scale(${f(0.7 + R() * 0.3)})" d="${IVYLEAF}"/>`);
    }
  }));
  o.push(`<g class="ws" fill="#6f9562">${ivy[0].join('')}</g><g class="ws" fill="#86a86a">${ivy[1].join('')}</g>`);

  // the bed
  o.push(stoneBed(M.plots.map((p) => p[0]), 590, R, true));

  // mushrooms, acorns, moss cushions, ferns
  o.push(`<g class="wl" fill="#93ad62" opacity=".5">${ell(70, 742, 60, 16)}${ell(1228, 730, 40, 14)}${ell(494, 628, 30, 8)}</g>`);
  o.push(tuft(186, 680, 0.9, '#6f9056') + tuft(296, 686, 0.8, '#6f9056') + tuft(56, 712, 0.9, '#6f9056') + tuft(238, 762, 0.9, '#6f9056') + tuft(456, 772, 0.9, '#6f9056') + tuft(132, 674, 0.8, '#6f9056') + tuft(392, 656, 0.8, '#6f9056'));
  o.push(mush(64, 738, 1.25) + mush(100, 756, 0.85) + mush(36, 760, 0.7));
  o.push(mush(1236, 716, 0.8, '#c99a6a', false) + mush(1254, 730, 0.6, '#c99a6a', false));
  o.push(mush(102, 694, 0.6, '#c99a6a', false) + mush(118, 700, 0.45, '#d6ab7a', false));
  o.push(acorn(286, 706, 70) + acorn(302, 698, 110, 0.9) + acorn(482, 744, 40) + acorn(140, 718, -60) + acorn(1160, 672, 100, 0.9) + acorn(1090, 706, 60) + acorn(566, 668, -40, 0.9));
  o.push(frond(1230, 794, -34, 1.2, '#7a9b5d') + frond(1240, 794, -8, 1.05, '#7a9b5d') + frond(1250, 794, 20, 0.85, '#7a9b5d') + frond(1222, 796, -58, 0.95, '#89a867'));
  o.push(frond(150, 796, 34, 1.0, '#7a9b5d') + frond(140, 796, 8, 0.9, '#7a9b5d') + frond(160, 798, 60, 0.8, '#89a867'));
  o.push(frond(40, 668, -34, 0.6, '#7a9b5d') + frond(36, 668, 4, 0.55, '#89a867'));

  // fallen leaves, tufts, woodland flowers
  const fallen = spots(R, 26, 30, 400, 1250, 780, free);
  o.push(`<g class="ws" fill="#d9aa62" opacity=".8">${fallen.filter((_, i) => i % 2).map(([x, y]) => `<path transform="translate(${x} ${y}) rotate(${f(60 + R() * 60)}) scale(${f(0.55 + R() * 0.25)} ${f(0.3 + R() * 0.15)})" d="${OAKLEAF}"/>`).join('')}</g>`);
  o.push(`<g class="ws" fill="#cd9468" opacity=".75">${fallen.filter((_, i) => !(i % 2)).map(([x, y]) => `<path transform="translate(${x} ${y}) rotate(${f(-120 + R() * 60)}) scale(${f(0.55 + R() * 0.25)} ${f(0.3 + R() * 0.15)})" d="${OAKLEAF}"/>`).join('')}</g>`);
  o.push(spots(R, 34, 30, 396, 1250, 782, free).map(([x, y]) => tuft(x, y, 0.8 + (y - 380) / 700, y < 560 ? '#7d9d5c' : '#6f9056')).join(''));
  const B = bucket();
  for (const [cx, cy, kind, n] of [[490, 430, 'lilac', 5], [1196, 520, 'daisy', 4], [1040, 470, 'lilac', 4], [904, 682, 'daisy', 3], [470, 690, 'lilac', 4], [1236, 668, 'lilac', 3], [60, 470, 'daisy', 3], [560, 430, 'daisy', 2]]) {
    const s = 0.85 + (cy - 400) / 900;
    // spread along a loose line so that no two flower heads sit on top of each other
    for (let i = 0; i < n; i++) addFlower(B, kind, Math.round(cx + (i - (n - 1) / 2) * 17 * s + (R() - 0.5) * 6), Math.round(cy + (R() - 0.5) * 22), s, R);
  }
  o.push(drawBucket(B));

  // soft light falling in from the upper right
  o.push(`<g class="soft" fill="#fbf3cf" opacity=".36"><path d="M760 30 L850 30 L600 640 L470 640Z"/><path d="M930 30 L990 30 L800 560 L720 560Z"/><path d="M640 30 L690 30 L470 520 L400 520Z"/></g>`);

  o.push(frame('eikEdge'));
  o.push(marks(M));
  return o.join('\n');
}

// ---------------------------------------------------------------------------------------------
// bg-wei: the flower meadow

function skep(x, y, cls = 'w') {
  const hw = (yy) => 34 * Math.sqrt(Math.max(0, 1 - ((yy + 27) / -49.5) ** 2));
  const coils = [-35, -43, -51, -59, -67].map((yy) => `<path d="M${f(-hw(yy) + 1)} ${yy} Q 0 ${yy + 5} ${f(hw(yy) - 1)} ${yy}"/>`).join('');
  const dome = 'M-33 -27 C -37 -52 -22 -75 0 -76 C 22 -75 37 -52 33 -27 C 16 -23 -16 -23 -33 -27Z';
  return `<g transform="translate(${x} ${y})">
    <ellipse class="soft" cx="5" cy="2" rx="54" ry="8" fill="#6f8a5c" opacity=".4"/>
    <g class="pap"><path d="${dome}"/><path d="M-41 -28 L41 -28 L39 -19 L32 -19 L34 0 L26 0 L24 -19 L-24 -19 L-26 0 L-34 0 L-32 -19 L-39 -19Z"/></g>
    <path class="ws" fill="#a88f73" d="M-31 -21 L-24 -21 L-26 0 L-34 0Z M24 -21 L31 -21 L34 0 L26 0Z"/>
    <path class="ws" fill="${P.wood2}" d="M-41 -28 L41 -28 L39 -19 L-39 -19Z"/>
    <path class="${cls}" fill="#e3c27e" d="${dome}"/>
    <path class="ws" fill="#c59c56" opacity=".5" d="M-33 -27 C -37 -52 -22 -75 0 -76 C -14 -66 -20 -48 -17 -25Z"/>
    <ellipse class="ws" cx="13" cy="-56" rx="8" ry="12" fill="#f5e6b4" opacity=".65" transform="rotate(18 13 -56)"/>
    ${pen(`${coils}<path d="${dome}"/>`, '#a07840', 1.3, 0.6)}
    <path class="ws" fill="#d6ad6c" d="M-4 -75 C -5 -82 5 -82 4 -75Z"/>
    <path class="ws" fill="#5e4a3a" d="M-7 -26 C -7 -38 7 -38 7 -26Z"/>
    <path class="pen" opacity=".5" d="M-41 -28 L41 -28 L39 -19 L-39 -19Z"/>
  </g>`;
}

// A raised bed with a wooden frame. xs: plot foot points, y: their line.
function plankBed(xs, y, R) {
  const x0 = xs[0] - 76, x1 = xs[xs.length - 1] + 76, yt = y - 34, yb = y + 33, cx = (x0 + x1) / 2, w = x1 - x0;
  const o = [];
  o.push(`<ellipse class="soft" cx="${cx}" cy="${yb + 24}" rx="${w / 2 + 8}" ry="12" fill="#587a4e" opacity=".34"/>`);
  o.push(`<path class="pap" d="M${x0 - 5} ${yb - 4} L${x0 + 13} ${yt - 9} L${x1 - 13} ${yt - 9} L${x1 + 5} ${yb - 4} L${x1 + 5} ${yb + 19} L${x0 - 5} ${yb + 19}Z"/>`);
  // back board, soil
  o.push(`<path class="w" fill="#b09679" d="M${x0 + 13} ${yt - 9} L${x1 - 13} ${yt - 9} L${x1 - 14} ${yt + 5} L${x0 + 14} ${yt + 5}Z"/>`);
  o.push(`<path class="w" fill="${P.soil1}" d="M${x0 + 16} ${yt} C ${cx - 100} ${yt - 3} ${cx + 100} ${yt - 3} ${x1 - 16} ${yt} L${x1 - 1} ${yb + 4} L${x0 + 1} ${yb + 4}Z"/>`);
  o.push(`<ellipse class="w" cx="${cx + 30}" cy="${yt + 12}" rx="${f(w * 0.36)}" ry="7" fill="#caa685" opacity=".5"/>`);
  o.push(`<g class="w" fill="${P.soil2}" opacity=".6">${xs.map((x) => ell(x, y + 5, 58, 15)).join('')}</g>`);
  o.push(`<g class="ws" fill="#84624e" opacity=".5">${spots(R, 18, x0 + 30, yt + 8, x1 - 30, yb - 6).map(([x, yy]) => ell(x, yy, 2 + R() * 3, 1.4 + R() * 1.4)).join('')}</g>`);
  // side boards
  o.push(`<path class="ws" fill="#a88f73" d="M${x0 + 11} ${yt - 9} L${x0 + 19} ${yt - 7} L${x0 + 5} ${yb + 3} L${x0 - 5} ${yb - 3}Z"/>`);
  o.push(`<path class="ws" fill="#cdb18c" d="M${x1 - 11} ${yt - 9} L${x1 - 19} ${yt - 7} L${x1 - 5} ${yb + 3} L${x1 + 5} ${yb - 3}Z"/>`);
  // front board
  o.push(`<path class="w" fill="#d6ba92" d="M${x0 - 5} ${yb - 3} C ${cx - 80} ${yb - 5} ${cx + 80} ${yb - 1} ${x1 + 5} ${yb - 3} L${x1 + 5} ${yb + 18} C ${cx + 80} ${yb + 20} ${cx - 80} ${yb + 17} ${x0 - 5} ${yb + 19}Z"/>`);
  o.push(`<path class="w" fill="#a98a62" opacity=".35" d="M${x0 - 5} ${yb + 10} L${x1 + 5} ${yb + 10} L${x1 + 5} ${yb + 19} L${x0 - 5} ${yb + 19}Z"/>`);
  const posts = [x0 - 1, ...xs.slice(1).map((x, i) => (x + xs[i]) / 2), x1 + 1];
  o.push(`<g class="ws" fill="#b8986f">${posts.map((px) => `<path d="M${px - 7} ${yb - 9} C ${px - 3} ${yb - 12} ${px + 3} ${yb - 12} ${px + 7} ${yb - 9} L${px + 6} ${yb + 24} L${px - 6} ${yb + 24}Z"/>`).join('')}</g>`);
  const grain = [];
  for (let i = 0; i < posts.length - 1; i++) {
    const a = posts[i] + 12, b = posts[i + 1] - 12, m = (a + b) / 2;
    grain.push(`<path d="M${a} ${yb + 5} C ${f(a + (m - a) * 0.5)} ${yb + 3} ${f(m)} ${yb + 7} ${f(b - 20)} ${yb + 5}"/><path d="M${f(a + 24)} ${yb + 13} C ${f(m - 20)} ${yb + 12} ${f(m + 20)} ${yb + 15} ${b} ${yb + 13}"/>`);
  }
  o.push(pen(`${grain.join('')}${posts.map((px) => `<path d="M${px - 7} ${yb - 9} L${px - 6} ${yb + 24} M${px + 7} ${yb - 9} L${px + 6} ${yb + 24}"/>`).join('')}<path d="M${x0 + 16} ${yt - 9} L${x1 - 16} ${yt - 9}"/>`, P.pencil, 1.3, 0.42));
  o.push(`<g fill="#7c6858" opacity=".55">${posts.map((px) => `<circle cx="${px}" cy="${yb + 2}" r="1.4"/><circle cx="${px}" cy="${yb + 14}" r="1.4"/>`).join('')}</g>`);
  return o.join('');
}

function wei() {
  const R = rng(2203);
  const M = {
    plots: [[230, 575], [380, 575], [530, 575], [770, 575], [920, 575], [1070, 575]],
    objects: [[95, 605, 110, 150], [1215, 615, 100, 150], [650, 545, 90, 80]],
    decor: [[330, 405], [650, 400], [970, 405], [1010, 760]],
    cats: [[1180, 765], [215, 775], [800, 410]],
    air: [[420, 250], [860, 230]],
    ground: [[650, 700], [1100, 660], [330, 690]],
  };
  const feet = [...M.objects, ...M.decor, ...M.cats, ...M.ground];
  const beds = [[146, 530, 614, 640], [686, 530, 1154, 640]];
  const calm = [400, 690, 880, 800];
  const free = avoider(feet, 62, 30, [...beds, calm]);
  const o = [];
  const grad = (id, a, b) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;

  o.push(`<defs>${edgeDef('weiEdge')}
    <linearGradient id="weiSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a5cbdc"/><stop offset=".55" stop-color="#cde2e0"/><stop offset="1" stop-color="#f3ebcd"/></linearGradient>
    ${grad('weiG0', '#dfe4a8', '#cddb9a')}${grad('weiG1', '#e4e8ae', '#c6d894')}${grad('weiG2', '#d5e19f', '#b9d08a')}${grad('weiG3', '#c2d58e', '#a2bf78')}
  </defs>`);

  // sky and clouds
  o.push(`<path class="xl" fill="url(#weiSky)" d="M24 34 C 220 18 420 30 640 24 C 860 18 1080 30 1258 26 L1262 360 L20 360Z"/>`);
  o.push(`<g class="soft" fill="#fbf5e8" opacity=".95">
    <ellipse cx="300" cy="176" rx="86" ry="21"/><ellipse cx="266" cy="158" rx="44" ry="20"/><ellipse cx="334" cy="152" rx="38" ry="19"/>
    <ellipse cx="990" cy="150" rx="76" ry="18"/><ellipse cx="1020" cy="134" rx="40" ry="18"/><ellipse cx="958" cy="138" rx="30" ry="14"/>
    <ellipse cx="640" cy="212" rx="56" ry="13"/><ellipse cx="664" cy="200" rx="28" ry="12"/>
    <ellipse cx="1180" cy="236" rx="46" ry="11"/><ellipse cx="110" cy="250" rx="50" ry="11"/>
  </g>`);

  // hills and distant forest
  o.push(`<path class="xl" fill="#b7cfcd" opacity=".9" d="M20 304 C 120 272 220 250 330 262 C 440 274 520 304 640 294 C 760 284 860 238 980 246 C 1100 254 1180 282 1262 292 L1262 376 L20 376Z"/>`);
  o.push(`<path class="xl" fill="#c3d7ae" d="M20 326 C 160 302 300 320 460 328 C 620 336 760 302 900 304 C 1040 306 1160 324 1262 318 L1262 384 L20 384Z"/>`);
  let fo = '';
  for (let x = 40; x < 330; x += 22 + R() * 14) fo += circ(x, 312 + (x / 330) * 8 + R() * 6, 13 + R() * 9);
  for (let x = 930; x < 1250; x += 22 + R() * 14) fo += circ(x, 304 + ((x - 930) / 320) * 12 + R() * 6, 13 + R() * 9);
  o.push(`<g class="wl" fill="#9dbd9a" opacity=".9">${fo}</g>`);
  o.push(`<path class="ws" fill="${P.fir}" opacity=".85" d="M184 322 L196 282 L208 322Z"/><path class="ws" fill="${P.fir}" opacity=".85" d="M1108 316 L1120 274 L1133 316Z"/><path class="ws" fill="#93b5a4" opacity=".8" d="M1010 312 L1019 284 L1029 312Z"/>`);
  // a lone tree on the middle hill
  o.push(pen('<path d="M566 328 L567 306"/>', '#8a7460', 2, 0.6) + `<g class="wl" fill="#a3c08f">${circ(566, 298, 15)}${circ(578, 304, 9)}</g>`);

  // meadow, rolling in soft bands from far to near
  o.push(`<path class="xl" fill="url(#weiG0)" d="M20 360 C 180 338 340 348 520 354 C 700 360 860 336 1020 340 C 1140 343 1220 352 1262 350 L1264 786 L16 786Z"/>`);
  o.push(`<path class="xl" fill="url(#weiG1)" d="M18 432 C 110 410 210 392 320 398 C 440 404 520 440 640 438 C 770 436 850 392 970 392 C 1090 392 1180 416 1262 428 L1264 600 L16 600Z"/>`);
  o.push(`<path class="xl" fill="url(#weiG2)" d="M18 466 C 130 454 250 486 400 498 C 540 508 640 500 760 478 C 880 456 1000 452 1110 464 C 1180 472 1230 484 1262 490 L1264 720 L16 720Z"/>`);
  o.push(`<path class="xl" fill="url(#weiG3)" d="M16 676 C 160 650 320 656 480 672 C 640 688 800 682 940 664 C 1060 650 1180 654 1264 668 L1264 786 L16 786Z"/>`);
  o.push(`<ellipse class="xl" cx="640" cy="590" rx="470" ry="60" fill="#ecebb8" opacity=".45"/>`);
  o.push(`<ellipse class="xl" cx="100" cy="778" rx="270" ry="70" fill="#87a868" opacity=".4"/>`);
  o.push(`<ellipse class="xl" cx="1200" cy="780" rx="250" ry="66" fill="#87a868" opacity=".4"/>`);
  o.push(`<g class="wl" fill="#8eae6c" opacity=".26">${ell(470, 700, 120, 20)}${ell(980, 706, 100, 20)}${ell(180, 520, 110, 18)}${ell(1130, 510, 100, 18)}${ell(760, 740, 130, 22)}${ell(700, 446, 120, 12)}</g>`);
  o.push(`<g class="wl" fill="#eed48c" opacity=".3">${ell(880, 724, 110, 30)}${ell(520, 446, 130, 14)}${ell(300, 730, 90, 24)}${ell(1100, 436, 90, 12)}${ell(160, 430, 100, 12)}</g>`);

  // flowers: far drifts are specks, nearer ones grow
  const cols = ['poppy', 'daisy', 'corn', 'butter'];
  const far = { poppy: '', daisy: '', corn: '', butter: '' };
  for (let d = 0; d < 18; d++) {
    const cx = 60 + R() * 1160, cy = 356 + R() * 44, k = cols[Math.floor(R() * 4)];
    for (let i = 0; i < 12; i++) {
      const x = cx + (R() + R() - 1) * 76, y = cy + (R() + R() - 1) * 8;
      if (y > 350 && x > 30 && x < 1250) far[R() < 0.75 ? k : cols[Math.floor(R() * 4)]] += circ(x, y, 1.3 + (y - 346) / 60 + R() * 0.8);
    }
  }
  o.push(cols.map((k) => `<g class="ws" fill="${FL[k]}" opacity=".9">${far[k]}</g>`).join(''));
  const freeMid = avoider([...M.decor, ...M.cats], 70, 24, [...beds, [590, 440, 710, 560], [30, 470, 160, 620], [1150, 480, 1262, 630]]);
  const midB = { poppy: '', daisy: '', corn: '', butter: '' };
  for (let d = 0; d < 24; d++) {
    const cx = 40 + R() * 1200, cy = 418 + R() * 108, k = cols[Math.floor(R() * 4)];
    for (let i = 0; i < 10; i++) {
      const x = cx + (R() + R() - 1) * 66, y = cy + (R() + R() - 1) * 12;
      if (y > 408 && x > 30 && x < 1250 && freeMid(x, y)) midB[R() < 0.7 ? k : cols[Math.floor(R() * 4)]] += circ(x, y, 2 + (y - 400) / 60 + R());
    }
  }
  o.push(`<g fill="none" stroke="#86a562" stroke-width="1.3" stroke-linecap="round" opacity=".55">${spots(R, 110, 30, 412, 1250, 536, freeMid).map(([x, y]) => `<path d="M${x} ${y} l${f((R() - 0.5) * 4)} ${f(-5 - R() * 6)}"/>`).join('')}</g>`);
  o.push(cols.map((k) => `<g class="ws" fill="${FL[k]}" opacity=".92">${midB[k]}</g>`).join(''));

  // tufts
  o.push(spots(R, 40, 30, 410, 1250, 782, free).map(([x, y]) => tuft(x, y, 0.75 + (y - 380) / 650, '#7d9d5c')).join(''));

  // a row of taller flowers just behind the beds
  const A = bucket();
  spots(R, 26, 150, 500, 1150, 528, (x, y) => Math.abs(x - 650) > 64).forEach(([x, y]) => addFlower(A, cols[Math.floor(R() * 4)], x, y, 0.62 + R() * 0.16, R));
  o.push(drawBucket(A));

  // beds and the beehive between them
  o.push(plankBed([230, 380, 530], 575, R));
  o.push(plankBed([770, 920, 1070], 575, R));
  o.push(skep(650, 545));

  // near flowers
  const B = bucket(), placed = [];
  const apart = (x, y, d) => placed.every(([px, py]) => Math.hypot(px - x, (py - y) * 1.4) > d);
  for (let d = 0; d < 24; d++) {
    const cx = 30 + R() * 1220, cy = 640 + R() * 140, k = cols[Math.floor(R() * 4)];
    for (let i = 0; i < 4; i++) {
      const x = Math.round(cx + (R() + R() - 1) * 50), y = Math.round(cy + (R() + R() - 1) * 18);
      const clump = x < 140 && y > 680;   // the corner clump is placed by hand below
      if (y > 640 && y < 770 && x > 34 && x < 1246 && !clump && free(x, y) && apart(x, y, 24)) { placed.push([x, y]); addFlower(B, R() < 0.7 ? k : cols[Math.floor(R() * 4)], x, y, 0.8 + (y - 620) / 420, R); }
    }
  }
  o.push(drawBucket(B));
  // a tall clump in the bottom left corner, small ones elsewhere
  const C = bucket();
  const blades = [];
  for (let i = 0; i < 18; i++) { const x = 26 + R() * 104, lean = (R() - 0.3) * 30, h = 46 + R() * 60; blades.push(`<path d="M${f(x)} 792 q${f(lean * 0.2)} ${f(-h * 0.6)} ${f(lean)} ${f(-h)}"/>`); }
  o.push(pen(blades.join(''), '#7a9b5d', 2.6, 0.8));
  [[44, 700, 'poppy', 1.7], [86, 722, 'poppy', 1.5], [112, 696, 'daisy', 1.5], [64, 744, 'corn', 1.5], [30, 730, 'daisy', 1.3], [124, 742, 'butter', 1.5], [98, 760, 'corn', 1.3], [48, 766, 'butter', 1.3]]
    .forEach(([x, y, k, s]) => addFlower(C, k, x, y, s, R));
  [[352, 742, 'daisy', 1.3], [372, 760, 'poppy', 1.35], [340, 766, 'corn', 1.2], [900, 742, 'butter', 1.3], [888, 764, 'poppy', 1.3], [1252, 700, 'corn', 1.3]]
    .forEach(([x, y, k, s]) => addFlower(C, k, x, y, s, R));
  o.push(drawBucket(C, '#6f9056'));

  o.push(frame('weiEdge'));
  o.push(marks(M));
  return o.join('\n');
}

// ---------------------------------------------------------------------------------------------
// bg-kaart: the map

const bez = (p, t) => {
  const u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t;
  const x = a * p[0] + b * p[2] + c * p[4] + d * p[6], y = a * p[1] + b * p[3] + c * p[5] + d * p[7];
  const dx = 3 * u * u * (p[2] - p[0]) + 6 * u * t * (p[4] - p[2]) + 3 * t * t * (p[6] - p[4]);
  const dy = 3 * u * u * (p[3] - p[1]) + 6 * u * t * (p[5] - p[3]) + 3 * t * t * (p[7] - p[5]);
  return [x, y, Math.atan2(dy, dx) * 180 / Math.PI];
};
const paw = (x, y, rot, s = 1) => `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(rot)}) scale(${s})"><ellipse cx="0" cy="1" rx="4.2" ry="3.5"/><circle cx="-5" cy="-4.4" r="1.8"/><circle cx="-1.8" cy="-7" r="1.8"/><circle cx="1.8" cy="-7" r="1.8"/><circle cx="5" cy="-4.4" r="1.8"/></g>`;
const pawTrail = (p, n, t0 = 0.1, t1 = 0.9) => Array.from({ length: n }, (_, i) => {
  const [x, y, a] = bez(p, t0 + (t1 - t0) * (i / (n - 1)));
  const side = i % 2 ? 1 : -1, r = (a + 90) * Math.PI / 180;
  return paw(x + Math.cos(r) * 6 * side, y + Math.sin(r) * 6 * side, a + 90);
}).join('');

function compass(x, y, s = 1) {
  const kite = (ang, r, w, c1, c2) => {
    const a = ang * Math.PI / 180, tx = Math.sin(a) * r, ty = -Math.cos(a) * r, sx = Math.cos(a) * w, sy = Math.sin(a) * w;
    return `<path fill="${c1}" d="M0 0 L${f(-sx)} ${f(-sy)} L${f(tx)} ${f(ty)}Z"/><path fill="${c2}" d="M0 0 L${f(sx)} ${f(sy)} L${f(tx)} ${f(ty)}Z"/>`;
  };
  return `<g transform="translate(${x} ${y}) scale(${s})">
    <circle class="ws" r="33" fill="none" stroke="#e5c98c" stroke-width="5" opacity=".8"/>
    <g class="pen" opacity=".5"><circle r="37"/><circle r="29"/></g>
    <g class="ws">${[45, 135, 225, 315].map((a) => kite(a, 28, 6, '#b9cdd2', '#8fb1c2')).join('')}</g>
    <g class="ws">${kite(90, 44, 8, '#f0dca4', '#d9ac4e')}${kite(180, 44, 8, '#f0dca4', '#d9ac4e')}${kite(270, 44, 8, '#f0dca4', '#d9ac4e')}${kite(0, 54, 9, '#e6aaa0', P.red)}</g>
    <circle class="ws" r="5" fill="#fbf5e6"/><circle r="2" fill="${P.ink}" opacity=".7"/>
  </g>`;
}

function kaart() {
  const R = rng(9917);
  const M = { names: [[300, 540], [560, 300], [870, 520], [1060, 260]] };
  const o = [];
  o.push(`<defs>${edgeDef('kaartEdge')}</defs>`);

  // the sheet
  o.push(`<path class="xl" fill="#f1e4c3" d="M24 34 C 220 18 420 30 640 24 C 860 18 1080 30 1258 26 L1264 786 L16 786Z"/>`);
  o.push(`<g class="soft" fill="#faf3de" opacity=".7">${ell(640, 400, 420, 220)}</g>`);
  o.push(`<g class="xl" fill="#dcc691" opacity=".3">${ell(60, 70, 150, 90)}${ell(1230, 760, 170, 90)}${ell(1240, 60, 120, 70)}${ell(40, 770, 150, 70)}</g>`);
  o.push(`<g class="wl" fill="#cddba6" opacity=".4">${ell(200, 330, 170, 70)}${ell(700, 600, 190, 60)}${ell(1140, 480, 110, 90)}${ell(820, 230, 150, 60)}${ell(420, 190, 150, 44)}${ell(130, 620, 100, 60)}</g>`);
  // fold lines and border
  o.push(pen('<path d="M428 30 L426 786"/><path d="M854 28 L856 786"/><path d="M20 404 L1262 400"/>', '#cdb88e', 1.5, 0.4));
  o.push(`<g class="softS" fill="none" stroke="#fbf5e4" stroke-width="3" opacity=".5"><path d="M432 30 L430 786"/><path d="M858 28 L860 786"/><path d="M20 408 L1262 404"/></g>`);
  o.push(pen('<path d="M44 54 L1236 50 L1238 764 L42 766Z"/>', '#b39a78', 2.2, 0.5) + pen('<path d="M53 63 L1227 59 L1229 755 L51 757Z"/>', '#b39a78', 1, 0.5));

  // hills
  const hill = (x, y, w, h, c = '#cdd9aa') => `<path class="w" fill="${c}" opacity=".8" d="M${x - w / 2} ${y} C ${x - w / 4} ${y - h * 1.3} ${x + w / 4} ${y - h * 1.3} ${x + w / 2} ${y}Z"/>`
    + pen(`<path d="M${x - w / 2} ${y} C ${x - w / 4} ${y - h * 1.3} ${x + w / 4} ${y - h * 1.3} ${x + w / 2} ${y}"/><path d="M${x - w * 0.22} ${y - h * 0.5} l-5 10 M${x - w * 0.12} ${y - h * 0.62} l-4 10 M${x - w * 0.3} ${y - h * 0.3} l-4 8"/>`, P.pencil, 1.3, 0.45);
  o.push(hill(232, 196, 120, 46, '#c5d5b0') + hill(310, 206, 96, 36) + hill(160, 212, 90, 32));
  o.push(hill(1176, 168, 110, 40, '#c5d5b0') + hill(1110, 176, 80, 28));
  o.push(hill(770, 150, 100, 34, '#c5d5b0') + hill(846, 160, 90, 30));
  o.push(hill(306, 748, 90, 30, '#c5d5b0') + hill(366, 754, 60, 22) + hill(962, 742, 96, 32, '#c5d5b0') + hill(1034, 748, 70, 24));

  // the stream
  const river = 'M742 138 C 700 180 650 232 596 280 C 566 308 505 330 440 352 C 360 380 260 376 180 398 C 110 418 60 440 22 452';
  o.push(`<path class="ws" fill="none" stroke="#a9c9d4" stroke-width="9" stroke-linecap="round" d="${river}"/>`);
  o.push(pen(`<path d="${river}"/>`, '#e4f0ec', 1.6, 0.7, 'stroke-dasharray="10 22"'));

  // forest dabs
  const crowns = [[], [], []], trunks = [], firs = [];
  const grove = (cx, cy, n, spread = 34) => {
    const pts = Array.from({ length: n }, () => [cx + (R() - 0.5) * 2 * spread, cy + (R() - 0.5) * spread * 0.8]).sort((a, b) => a[1] - b[1]);
    for (const [x, y] of pts) {
      if (R() < 0.22) { firs.push(`<path d="M${f(x - 8)} ${f(y)} L${f(x)} ${f(y - 26)} L${f(x + 8)} ${f(y)}Z"/>`); continue; }
      const r = 9 + R() * 5;
      trunks.push(`<path d="M${f(x)} ${f(y)} L${f(x)} ${f(y - r)}"/>`);
      crowns[Math.floor(R() * 3)].push(circ(x, y - r * 1.6, r));
    }
  };
  grove(110, 310, 8); grove(92, 540, 6, 28); grove(600, 600, 8, 40); grove(1200, 470, 6, 26); grove(1206, 580, 4, 24);
  grove(420, 200, 6, 36); grove(900, 190, 5, 30); grove(500, 660, 3, 24); grove(176, 730, 4, 26); grove(724, 448, 4, 22); grove(1052, 652, 4, 26);
  grove(300, 290, 4, 30); grove(1010, 456, 3, 20); grove(480, 566, 3, 20); grove(800, 256, 4, 24); grove(660, 170, 3, 20);
  o.push(pen(trunks.join(''), '#8a7460', 2, 0.55));
  o.push(`<g class="ws" fill="${P.fir}" opacity=".9">${firs.join('')}</g>`);
  o.push([P.leaf1, P.leaf3, '#9dbd8a'].map((c, i) => `<g class="ws" fill="${c}">${crowns[i].join('')}</g>`).join(''));

  // the dotted footpath and paw prints
  const legs = [[392, 500, 420, 450, 400, 380, 452, 330], [676, 312, 740, 330, 772, 400, 792, 468], [932, 450, 925, 400, 900, 330, 948, 290]];
  const lead = [58, 716, 100, 668, 150, 640, 198, 596];
  o.push(pen(legs.map((p) => `<path d="M${p[0]} ${p[1]} C ${p.slice(2).join(' ')}"/>`).join(''), '#a9825f', 4.6, 0.85, 'stroke-dasharray="0.5 13"'));
  o.push(`<g fill="#a58a72" opacity=".65">${pawTrail(lead, 7)}</g>`);

  // --- the clearing (300,540)
  o.push(`<g>
    <ellipse class="wl" cx="300" cy="558" rx="96" ry="46" fill="${P.meadow2}"/>
    <ellipse class="w" cx="322" cy="550" rx="58" ry="22" fill="#e6e7b0" opacity=".6"/>
    <ellipse class="softS" cx="246" cy="584" rx="30" ry="6" fill="#5f7f52" opacity=".35"/>
    <path class="ws" fill="${P.wood1}" d="M236 586 C 240 564 241 544 242 524 L254 524 C 254 544 257 566 262 586 C 254 590 244 590 236 586Z"/>
    <g class="wl" fill="${P.leaf1}">${circ(247, 500, 30)}${circ(226, 514, 19)}${circ(270, 512, 19)}${circ(246, 484, 20)}</g>
    <g class="ws" fill="${P.leaf2}" opacity=".5">${ell(236, 512, 22, 13)}</g><g class="ws" fill="${P.leafHi}" opacity=".75">${ell(258, 490, 14, 8)}</g>
    <ellipse class="softS" cx="340" cy="582" rx="54" ry="6" fill="#5f7f52" opacity=".3"/>
    <ellipse class="w" cx="340" cy="568" rx="52" ry="15" fill="${P.soil1}"/>
    ${pen([306, 329, 352, 375].map((x) => `<path d="M${x - 6} 568 L${x} 540 L${x + 6} 568"/>`).join(''), '#a5855f', 1.4, 0.8)}
    <g class="ws" fill="${P.pea2}">${[306, 329, 352, 375].map((x, i) => circ(x - 2, 560, 4.5) + circ(x + 2, 552, 4) + (i > 0 ? circ(x - 1, 545, 3.4) : '')).join('')}</g>
    <g class="ws" fill="${P.stone1}">${[296, 312, 328, 344, 360, 376, 390].map((x, i) => ell(x, 582 - Math.abs(i - 3) * 1.3, 6.5, 3.6)).join('')}</g>
    <g class="ws" fill="${P.stone2}">${ell(300, 600, 8, 3.5)}${ell(322, 606, 9, 3.5)}</g>
  </g>`);
  o.push(mush(214, 596, 0.4));

  // --- the brook (560,300)
  o.push(`<g>
    <ellipse class="wl" cx="560" cy="306" rx="96" ry="48" fill="#bdd3a6"/>
    <ellipse class="w" cx="590" cy="322" rx="46" ry="16" fill="#dfe6b4" opacity=".55"/>
    <path class="w" fill="none" stroke="#9cc2d0" stroke-width="18" stroke-linecap="round" d="M652 244 C 612 262 594 290 562 304 C 530 318 506 330 470 352"/>
    <path class="ws" fill="none" stroke="#cfe3e3" stroke-width="5" stroke-linecap="round" opacity=".8" d="M640 252 C 612 268 594 292 562 307 C 536 320 512 330 486 344"/>
    <g class="ws" fill="${P.stone1}">${ell(604, 276, 6, 4)}${ell(520, 326, 7, 4)}</g>
    <g class="ws" fill="${P.pea2}">${ell(628, 262, 6, 3.6)}${ell(500, 336, 6, 3.6)}</g><circle cx="630" cy="260" r="2.2" fill="${P.pink2}"/>
    <path fill="none" stroke="${P.halo}" stroke-width="14" stroke-linecap="round" d="M526 318 Q 556 276 596 296"/>
    <path class="ws" fill="none" stroke="${P.wood2}" stroke-width="9" stroke-linecap="round" d="M526 318 Q 556 276 596 296"/>
    ${pen('<path d="M528 306 Q 556 264 594 284"/><path d="M528 318 L528 304 M542 302 L542 288 M558 294 L558 280 M576 292 L576 278 M594 296 L594 282"/>', '#8c6a4a', 1.4, 0.7)}
    <path class="ws" fill="${P.wood1}" d="M484 318 C 486 304 486 294 487 284 L494 284 C 494 294 496 306 498 318Z"/>
    <g class="wl" fill="#a9c48c">${circ(490, 272, 24)}${circ(474, 286, 14)}${circ(506, 286, 14)}</g>
    ${pen('<path d="M472 280 q-4 14 -2 26 M482 288 q-2 12 0 22 M500 288 q2 12 0 22 M510 280 q4 14 2 24"/>', '#86a868', 2, 0.7)}
    ${pen('<path d="M618 338 l-2 -24 M626 340 l1 -28 M634 338 l4 -22"/>', '#7d9d5c', 1.8, 0.85)}
    <g class="ws" fill="#9a7c5c">${ell(616, 312, 2.4, 6)}${ell(627, 309, 2.4, 6.5)}${ell(638, 314, 2.4, 6, 10)}</g>
  </g>`);

  // --- the old oak (870,520)
  o.push(`<g>
    <ellipse class="wl" cx="870" cy="566" rx="94" ry="32" fill="#b4c888"/>
    <ellipse class="softS" cx="870" cy="588" rx="60" ry="8" fill="#557649" opacity=".4"/>
    <path class="w" fill="${P.wood1}" d="M836 592 C 850 580 854 556 855 532 L887 532 C 888 556 892 580 906 592 C 894 588 886 588 880 594 C 874 588 866 588 860 594 C 852 588 844 588 836 592Z"/>
    <path class="ws" fill="#8d7966" opacity=".5" d="M836 592 C 850 580 854 556 855 532 L866 532 C 866 556 864 580 858 592Z"/>
    <ellipse class="ws" cx="873" cy="562" rx="5" ry="6.5" fill="#5e4b3f"/>
    <g class="wl" fill="${P.leaf2}">${circ(870, 496, 48)}${circ(834, 514, 30)}${circ(908, 512, 30)}${circ(852, 474, 28)}${circ(892, 476, 28)}</g>
    <g class="wl" fill="${P.leaf1}" opacity=".95">${circ(882, 488, 32)}${circ(846, 504, 20)}${circ(904, 516, 18)}</g>
    <g class="ws" fill="#5c8556" opacity=".45">${ell(846, 520, 26, 14)}${ell(866, 490, 20, 12)}</g>
    <g class="ws" fill="${P.leafHi}" opacity=".75">${ell(896, 474, 18, 10)}${ell(866, 462, 14, 8)}${ell(916, 502, 10, 7)}</g>
  </g>`);
  o.push(acorn(926, 590, 60, 0.9) + acorn(814, 584, -50, 0.8) + mush(800, 588, 0.36) + mush(940, 578, 0.3, '#c99a6a', false));

  // --- the flower meadow (1060,260)
  const mfl = { poppy: '', daisy: '', corn: '', butter: '' }, keys = Object.keys(mfl);
  for (let i = 0; i < 46; i++) {
    const a = R() * Math.PI * 2, r = Math.sqrt(R());
    const x = 1060 + Math.cos(a) * r * 92, y = 276 + Math.sin(a) * r * 40;
    if (Math.abs(x - 1060) < 30 && Math.abs(y - 268) < 30) continue;
    mfl[keys[i % 4]] += circ(x, y, 2.6 + R() * 1.6);
  }
  o.push(`<g>
    <ellipse class="wl" cx="1060" cy="274" rx="98" ry="46" fill="${P.meadow1}"/>
    <ellipse class="w" cx="1040" cy="286" rx="60" ry="20" fill="#bfd093" opacity=".5"/>
    ${keys.map((k) => `<g class="ws" fill="${FL[k]}">${mfl[k]}</g>`).join('')}
  </g>`);
  o.push(`<g transform="translate(1060 292) scale(.62)">${skep(0, 0, 'ws')}</g>`);

  // little extras: a pond, standing stones
  o.push(`<ellipse class="ws" cx="716" cy="646" rx="22" ry="9" fill="#a8c8d4"/><ellipse cx="712" cy="644" rx="9" ry="2.6" fill="#dcecea" opacity=".8"/>`);
  o.push(`<g class="ws" fill="${P.stone2}">${ell(1128, 590, 7, 5)}${ell(1142, 596, 5, 4)}${ell(214, 440, 6, 4)}</g>`);
  o.push(tuft(700, 664, 0.6) + tuft(740, 656, 0.6) + tuft(230, 446, 0.6) + tuft(1120, 430, 0.6) + tuft(640, 520, 0.6) + tuft(960, 430, 0.6) + tuft(560, 480, 0.6) + tuft(180, 250, 0.6) + tuft(1180, 330, 0.6));
  // stepping stones where the path crosses the stream, reeds along the bank
  o.push(`<g class="ws" fill="${P.stone1}">${ell(418, 350, 5.5, 3.6)}${ell(427, 357, 5.5, 3.6)}${ell(436, 364, 5, 3.4)}</g>`);
  o.push(pen('<path d="M296 366 l-2 -18 M303 366 l1 -22 M310 364 l4 -16 M128 404 l-2 -16 M135 402 l2 -20 M664 204 l-3 -16 M671 200 l1 -20"/>', '#7d9d5c', 1.7, 0.8));
  // specks of flowers
  const dots = { poppy: '', lilac: '', butter: '', corn: '' };
  for (const [cx, cy, k] of [[196, 470, 'lilac'], [420, 590, 'poppy'], [392, 606, 'butter'], [740, 560, 'lilac'], [1000, 560, 'butter'], [350, 440, 'corn'], [1214, 392, 'poppy'], [330, 250, 'butter'], [700, 364, 'poppy'], [240, 700, 'corn'], [940, 320, 'lilac'], [1090, 560, 'corn']]) {
    for (let i = 0; i < 4; i++) dots[k] += circ(cx + (R() - 0.5) * 30, cy + (R() - 0.5) * 16, 2.2 + R() * 1.2);
  }
  o.push(Object.keys(dots).map((k) => `<g class="ws" fill="${FL[k]}">${dots[k]}</g>`).join(''));
  // corner ornaments on the border
  o.push(`<g class="ws" fill="${P.ochre2}">${[[48, 58], [1232, 54], [1234, 760], [46, 762]].map(([x, y]) => `<path d="M${x} ${y - 9} L${x + 9} ${y} L${x} ${y + 9} L${x - 9} ${y}Z"/>`).join('')}</g>`);

  o.push(compass(1150, 672, 1.2));
  o.push(frame('kaartEdge'));
  o.push(marks(M));
  return o.join('\n');
}

export default [
  sprite('bg-eik', 1280, 800, 0, 0, eik(), { opaque: true }),
  sprite('bg-wei', 1280, 800, 0, 0, wei(), { opaque: true }),
  sprite('bg-kaart', 1280, 800, 0, 0, kaart(), { opaque: true }),
];
