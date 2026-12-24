// Peas and pods of every variety, for the shelling table, the counters and the books.
// The pod drawing is shared with art/plants.js (the small pods hanging on the ripe plants).
import { sprite, P, at, rng } from './wc.js';
import { VARIETIES } from '../js/core/data.js';

// ---------------------------------------------------------------- small helpers (also used by plants.js)
export const f = (n) => Math.round(n * 10) / 10;
const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const toHex = (a) => '#' + a.map((x) => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, '0')).join('');
export const mix = (a, b, t) => { const A = rgb(a), B = rgb(b); return toHex(A.map((x, i) => x + (B[i] - x) * t)); };
export const lite = (c, t = .45) => mix(c, '#fffaf0', t);
// darker and a little richer, like pooled pigment (never towards black)
export const dark = (c, t = .25) => mix(toHex(rgb(c).map((x) => x * (1 - t))), '#5a4636', t * .25);
export const WHITE = '#fffaf0';

// scale every number in a path
export const scl = (d, k) => d.replace(/-?\d*\.?\d+/g, (m) => f(Number(m) * k));
// four-point sparkle
export const spark = (x, y, s, fill = P.ochre, op = 1) =>
  `<path transform="translate(${f(x)} ${f(y)}) scale(${f(s)})" fill="${fill}" opacity="${op}" d="M0 -10 Q1.6 -1.6 10 0 Q1.6 1.6 0 10 Q-1.6 1.6 -10 0 Q-1.6 -1.6 0 -10Z"/>`;
// plump heart, point down, centre cx,cy, half width about s
export const heartD = (cx, cy, s) => {
  const p = (x, y) => `${f(cx + x * s)} ${f(cy + y * s)}`;
  return `M${p(0, .95)} C${p(-.3, .62)} ${p(-1.05, .25)} ${p(-1.05, -.32)} C${p(-1.05, -.92)} ${p(-.25, -1.08)} ${p(0, -.48)} C${p(.25, -1.08)} ${p(1.05, -.92)} ${p(1.05, -.32)} C${p(1.05, .25)} ${p(.3, .62)} ${p(0, .95)}Z`;
};
// smooth curve through points (Catmull-Rom)
export function smooth(pts, closed = true) {
  const n = pts.length;
  const g = (i) => (closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]);
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const p0 = g(i - 1), p1 = g(i), p2 = g(i + 1), p3 = g(i + 2);
    d += ` C${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])} ${f(p2[1])}`;
  }
  return d + (closed ? 'Z' : '');
}

export const RAINBOW = ['#e9a0a0', '#efbf8e', '#eedd8e', '#b5d68c', '#9cc9d4', '#b9a3d0'];
export const rainbowGrad = (id) => `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="0">`
  + RAINBOW.map((c, i) => `<stop offset="${f(.06 + i * .176)}" stop-color="${c}"/>`).join('') + `</linearGradient>`;

// ---------------------------------------------------------------- pod geometry
// A pod lying along +x from its stem end at 0,0: length L, half width W, n pea bumps.
// The upper edge (the seam) is straighter, the lower edge shows the bumps.
export function podGeom(L, W, n, o = {}) {
  const bump = o.bump ?? .2, bend = o.bend ?? 0, pow = o.pow ?? .55, sym = !!o.sym, tipLen = o.tip ?? .05;
  const t0 = .09, t1 = .93;
  const cy = (t) => bend * (1 - (2 * t - 1) ** 2);
  const env = (t) => W * Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(t, .92))), pow);
  const pinch = (t, d) => { const u = Math.min(1, Math.max(0, (t - t0) / (t1 - t0))); return 1 - d * (.5 + .5 * Math.cos(2 * Math.PI * n * u)); };
  const ts = [.035];
  for (let i = 0; i <= 4 * n; i++) ts.push(t0 + (t1 - t0) * i / (4 * n));
  ts.push(.975);
  const topY = (t) => cy(t) - env(t) * pinch(t, sym ? bump : bump * .5) * (sym ? 1 : .94);
  const botY = (t) => cy(t) + env(t) * pinch(t, bump);
  const top = ts.map((t) => [L * t, topY(t)]), bot = ts.map((t) => [L * t, botY(t)]);
  const tip = [L * (1 + tipLen), cy(1) - (sym ? 0 : W * .12)];
  const centers = [];
  for (let k = 0; k < n; k++) { const t = t0 + (t1 - t0) * (k + .5) / n; centers.push([L * t, cy(t) + (sym ? 0 : env(t) * .03), t]); }
  const rb = Math.min(L * (t1 - t0) / n * .43, W * .62);
  return { d: smooth([[0, cy(0)], ...top, tip, ...bot.slice().reverse()]), top, bot, tip, centers, rb, cy, env, topY, botY, pinch, ts, L, W, n, t0, t1 };
}

const CALYX = 'M-3 0 C-2 -6 3 -11 9 -13 C8 -9 8 -6 10 -4 C13 -3 16 -1 19 0 C16 1 13 3 10 4 C8 6 8 9 9 13 C3 11 -2 6 -3 0Z';
const seedOf = (v) => { let s = 7; for (const ch of v.id) s = (s * 31 + ch.charCodeAt(0)) >>> 0; return s; };
const droplet = (x, y, r) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="#e9f7f5" opacity=".92"/>`
  + `<path fill="none" stroke="#7fb0b4" stroke-width="${f(Math.max(.6, r * .22))}" stroke-linecap="round" opacity=".7" d="M${f(x - r * .8)} ${f(y + r * .45)} A${f(r)} ${f(r)} 0 0 0 ${f(x + r * .5)} ${f(y + r * .85)}"/>`
  + `<circle cx="${f(x + r * .3)}" cy="${f(y - r * .35)}" r="${f(r * .3)}" fill="${WHITE}"/>`;

// ---------------------------------------------------------------- a closed pod
// Local coordinates: stem end at 0,0, the pod runs along +x. big: shelling-table size (wash class w),
// otherwise the small pod of the plant pictures. hang: the pod will be turned to hang down (plants).
export function podArt(v, L, W, n, o = {}) {
  const big = !!o.big, hang = !!o.hang, sh = v.shape, c = v.pod, uid = o.uid || v.id;
  const cls = big ? 'w' : 'ws';
  const stemC = o.stem || '#7da25c';
  const g = podGeom(L, W, n, { bump: o.bump ?? (sh === 'flat' ? .1 : sh === 'heart' ? .32 : sh === 'plump' ? .2 : big ? .26 : .22), bend: o.bend ?? (big ? 4 : 1.5) });
  const R = rng(seedOf(v) + (big ? 11 : 0) + (o.seed || 0));
  const k = big ? 1 : W / 24;       // calyx size
  const hw = big ? 5 : 3.2;         // halo stroke
  let s = '';

  // extra outline parts that belong to the silhouette
  let ears = '', earsIn = '';
  if (sh === 'cat') {
    if (hang) {
      const ear = (q) => `M${f(W * .8)} ${f(q * W * .72)} L${f(-W * .64)} ${f(q * W * .9)} L${f(W * .1)} ${f(q * W * .04)}Z`;
      const inn = (q) => `M${f(W * .5)} ${f(q * W * .6)} L${f(-W * .3)} ${f(q * W * .72)} L${f(W * .14)} ${f(q * W * .24)}Z`;
      ears = `<path d="${ear(-1)} ${ear(1)}"/>`;
      earsIn = `<path d="${inn(-1)} ${inn(1)}"/>`;
    } else {
      const [cx, , ct] = g.centers[0];
      const eh = W * .48, ew = g.rb * .7;
      const ear = (x) => { const y = g.topY(ct) + 3; return [`M${f(x - ew)} ${f(y + 2)} L${f(x - ew * .25)} ${f(y - eh)} L${f(x + ew)} ${f(y)}Z`, `M${f(x - ew * .55)} ${f(y)} L${f(x - ew * .2)} ${f(y - eh * .62)} L${f(x + ew * .5)} ${f(y - 1)}Z`]; };
      const a = ear(cx - g.rb * .72), b = ear(cx + g.rb * .78);
      ears = `<path d="${a[0]} ${b[0]}"/>`;
      earsIn = `<path d="${a[1]} ${b[1]}"/>`;
    }
  }
  const stemD = hang ? `M1 0 C-3 -.5 -6 .5 ${f(-W * .85)} ${f(W * .22)}` : `M4 0 C-3 -1 -9 -5 -15 -11`;
  const stemW = big ? 5 : Math.max(2, W * .22);

  // moon: a soft glow behind
  if (sh === 'moon') s += `<ellipse class="${big ? 'soft' : 'softS'}" cx="${f(L * .52)}" cy="${f(g.cy(.5))}" rx="${f(L * .5 + (big ? 2 : 3))}" ry="${f(W + (big ? 4 : 5))}" fill="#fbf0b4" opacity="${big ? .85 : .8}"/>`;
  if (sh === 'rainbow') s += rainbowGrad('rb-' + uid);

  // paper halo
  s += `<g class="pap" style="stroke-width:${hw}"><path d="${g.d}"/>${ears}</g>`
    + `<path class="pap" style="fill:none;stroke-width:${f(stemW + hw)}" d="${stemD}"/>`;
  // stem
  s += `<path class="ws" fill="none" stroke="${stemC}" stroke-width="${f(stemW)}" stroke-linecap="round" d="${stemD}"/>`;
  // body
  const fill = sh === 'rainbow' ? `url(#rb-${uid})` : c;
  if (ears) s += `<g class="ws" fill="${c}" stroke="${c}" stroke-width="${big ? 2 : 1}" stroke-linejoin="round">${ears}</g>`
    + `<g fill="${v.heart || P.blush}" opacity=".8">${earsIn}</g>`;
  s += `<path class="${cls}" fill="${fill}" d="${g.d}"/>`;
  // pooled colour along the belly, lighter along the seam
  if (big) {
    const mid = g.ts.map((t) => [L * t, g.cy(t) + g.env(t) * g.pinch(t, .2) * .42]);
    s += `<path class="ws" fill="${dark(c, .28)}" opacity="${sh === 'rainbow' ? .16 : .3}" d="${smooth([...g.bot.slice(1, -1), ...mid.slice(1, -1).reverse()])}"/>`;
    if (sh === 'sun') s += `<path class="ws" fill="#f7d774" opacity=".55" d="${smooth([...g.top.slice(2, -2), ...g.ts.slice(2, -2).map((t) => [L * t, g.cy(t) - g.env(t) * .25]).reverse()])}"/>`;
  } else if (sh === 'sun') {
    s += `<path class="ws" fill="#f7d774" opacity=".5" d="${smooth([...g.top.slice(2, -2), ...g.ts.slice(2, -2).map((t) => [L * t, g.cy(t) - g.env(t) * .2]).reverse()])}"/>`;
  }

  // pea bumps
  const lt = sh === 'rainbow' ? WHITE : lite(c, sh === 'dew' ? .62 : sh === 'star' ? .3 : sh === 'moon' ? .6 : .45);
  const bop = sh === 'flat' ? .55 : sh === 'rainbow' ? .42 : sh === 'star' ? .6 : .82;
  let bumps = '';
  g.centers.forEach(([x, y], i) => {
    const r = g.rb * (sh === 'flat' ? .8 : 1) * (i === 0 || i === n - 1 ? .9 : 1);
    bumps += sh === 'heart' ? `<path d="${heartD(x, y + r * .08, r * 1.02)}"/>` : `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}"/>`;
  });
  s += `<g ${big ? 'class="ws"' : ''} fill="${lt}" opacity="${bop}">${bumps}</g>`;
  if (big) {
    // a small light on every bump, upper right
    let hl = '';
    g.centers.forEach(([x, y]) => { hl += `<ellipse cx="${f(x + g.rb * .34)}" cy="${f(y - g.rb * .4)}" rx="${f(g.rb * .24)}" ry="${f(g.rb * .15)}" transform="rotate(35 ${f(x + g.rb * .34)} ${f(y - g.rb * .4)})"/>`; });
    s += `<g fill="${WHITE}" opacity="${sh === 'dew' ? .95 : .6}">${hl}</g>`;
  }

  // specials
  const along = (t, a) => [L * t, g.cy(t) + a * g.env(t) * g.pinch(t, .2)];
  if (sh === 'speckled') {
    let sp = '';
    const N = big ? 30 : 10;
    for (let i = 0; i < N; i++) { const [x, y] = along(.07 + (i + R()) / N * .88, ((i * 7 % 5) / 2 - 1 + (R() - .5) * .5) * .72); sp += `<circle cx="${f(x)}" cy="${f(y)}" r="${f((big ? 1.1 : .7) + R() * (big ? 1.5 : .6))}"/>`; }
    s += `<g fill="#6d4636" opacity=".55">${sp}</g>`;
  }
  if (sh === 'star') {
    for (let i = 0; i < (big ? 13 : 6); i++) {
      const [x, y] = along(.08 + (i + R() * .8) / (big ? 13 : 6) * .86, (R() * 2 - 1) * .66);
      s += i % 3 === 0 ? spark(x, y, (big ? .55 : .3) + R() * (big ? .25 : .08), '#f3dc86', .95)
        : `<circle cx="${f(x)}" cy="${f(y)}" r="${f((big ? 1.5 : .9) + R() * (big ? 1 : .4))}" fill="#f0d77a" opacity=".9"/>`;
    }
  }
  if (sh === 'gold') {
    g.centers.forEach(([x, y], i) => { s += spark(x + g.rb * (i % 2 ? .3 : -.2), y - g.rb * .25, g.rb / 10 * (i % 2 ? .62 : .8), '#fff8dc', .95); });
    s += spark(L * .96, g.cy(1) - W * .55, big ? .5 : .32, '#e0a93a', .9) + spark(L * .1, W * .78, big ? .4 : .26, '#e0a93a', .85);
  }
  if (sh === 'dew') {
    const drops = big ? [[.2, -.5], [.47, .52], [.7, -.6], [.86, .3]] : [[.3, -.5], [.72, .45]];
    drops.forEach(([t, a], i) => { const [x, y] = along(t, a); s += droplet(x, y, (big ? 4.6 : 2.3) * (i % 2 ? .8 : 1)); });
  }
  if (sh === 'cat') {
    let st = '';
    for (let i = 1; i < n; i++) {
      const t = g.t0 + (g.t1 - g.t0) * i / n, x = L * t, y0 = g.topY(t), len = g.env(t) * .62;
      st += `<path d="M${f(x - len * .12)} ${f(y0 + 1)} Q${f(x + len * .1)} ${f(y0 + len * .5)} ${f(x - len * .05)} ${f(y0 + len)}"/>`;
      if (!hang && big) st += `<path d="M${f(x + len * .3)} ${f(y0 + 1)} Q${f(x + len * .46)} ${f(y0 + len * .35)} ${f(x + len * .34)} ${f(y0 + len * .62)}"/>`;
      if (hang) { const y1 = g.botY(t); st += `<path d="M${f(x - len * .12)} ${f(y1 - 1)} Q${f(x + len * .1)} ${f(y1 - len * .5)} ${f(x - len * .05)} ${f(y1 - len)}"/>`; }
    }
    s += `<g ${big ? 'class="ws"' : ''} fill="none" stroke="${dark(c, .32)}" stroke-width="${big ? 4 : 1.8}" stroke-linecap="round" opacity="${big ? .7 : .8}">${st}</g>`;
  }
  if (sh === 'sun' && big) {
    let rays = '';
    g.centers.forEach(([x, y]) => { for (let a = 0; a < 8; a++) { const q = a * Math.PI / 4 + .3; rays += `M${f(x + Math.cos(q) * g.rb * .62)} ${f(y + Math.sin(q) * g.rb * .62)} L${f(x + Math.cos(q) * g.rb * .92)} ${f(y + Math.sin(q) * g.rb * .92)}`; } });
    s += `<path fill="none" stroke="#fff3c4" stroke-width="2" stroke-linecap="round" opacity=".7" d="${rays}"/>`;
  }

  // calyx over the stem end (the cat pod has its ears there instead)
  if (sh !== 'cat') s += `<path class="ws" fill="${stemC}" d="${scl(CALYX, k)}"/>`;
  // pencil: loose outline and the seam
  s += `<path class="pen" style="opacity:${big ? .42 : .45};stroke-width:${big ? 1.4 : 1}" d="${g.d}"/>`;
  if (big) {
    const seam = g.ts.slice(2, -1).map((t) => [L * t, g.topY(t) + 5 + 2 * Math.sin(t * 9)]);
    s += `<path class="pen" style="opacity:.3" d="${smooth(seam, false)}"/>`;
    const shine = g.ts.filter((t) => t > .5 && t < .86).map((t) => [L * t, g.topY(t) + 9]);
    s += `<path fill="none" stroke="${WHITE}" stroke-width="${sh === 'dew' ? 5 : 3}" stroke-linecap="round" opacity="${sh === 'dew' ? .7 : .4}" d="${smooth(shine, false)}"/>`;
  }
  return s;
}

// ---------------------------------------------------------------- an open pod (seen from above, laid open)
function podOpenArt(v, L, W, n) {
  const sh = v.shape, c = v.pod, uid = 'o-' + v.id;
  const R = rng(seedOf(v) + 77);
  const g = podGeom(L, W, n, { sym: true, bump: sh === 'heart' ? .1 : .06, pow: .68, tip: .035 });
  const ix = 11, iL = L - 24, iW = W - 8;
  const gi = podGeom(iL, iW, n, { sym: true, bump: .05, pow: .8, tip: .02 });
  const lining = lite(c, sh === 'star' ? .5 : .6);
  const stemC = '#7da25c', stemD = 'M4 0 C-3 -1 -9 -5 -15 -11';
  let s = '';
  let ears = '', earsIn = '';
  if (sh === 'cat') {
    const t = g.t0 + (g.t1 - g.t0) * .5 / n, x0 = L * t, eh = W * .42, ew = 8;
    const ear = (x) => { const y = g.topY((x / L)) + 3; return [`M${f(x - ew)} ${f(y + 3)} L${f(x - ew * .3)} ${f(y - eh)} L${f(x + ew)} ${f(y)}Z`, `M${f(x - ew * .55)} ${f(y + 1)} L${f(x - ew * .25)} ${f(y - eh * .6)} L${f(x + ew * .5)} ${f(y)}Z`]; };
    const a = ear(x0 - 9), b = ear(x0 + 13);
    ears = `<path d="${a[0]} ${b[0]}"/>`; earsIn = `<path d="${a[1]} ${b[1]}"/>`;
  }
  if (sh === 'moon') s += `<ellipse class="soft" cx="${f(L * .52)}" cy="0" rx="${f(L * .5 + 2)}" ry="${f(W + 4)}" fill="#fbf0b4" opacity=".85"/>`;
  if (sh === 'rainbow') s += rainbowGrad('rb-' + uid);
  s += `<g class="pap" style="stroke-width:5"><path d="${g.d}"/>${ears}</g><path class="pap" style="fill:none;stroke-width:10" d="${stemD}"/>`;
  s += `<path class="ws" fill="none" stroke="${stemC}" stroke-width="5" stroke-linecap="round" d="${stemD}"/>`;
  if (ears) s += `<g class="ws" fill="${c}" stroke="${c}" stroke-width="2" stroke-linejoin="round">${ears}</g><g fill="${v.heart}" opacity=".8">${earsIn}</g>`;
  // the two shells: outer skin shows as a rim
  s += `<path class="w" fill="${sh === 'rainbow' ? `url(#rb-${uid})` : c}" d="${g.d}"/>`;
  // rim specials (on the skin)
  const rim = (t, side) => [L * t, side * (g.env(t) * g.pinch(t, .06) - 3.4)];
  if (sh === 'speckled') { let sp = ''; for (let i = 0; i < 26; i++) { const [x, y] = rim(.08 + R() * .86, i % 2 ? 1 : -1); sp += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(1.1 + R() * 1.2)}"/>`; } s += `<g fill="#6d4636" opacity=".6">${sp}</g>`; }
  // the pale inside
  s += `<g transform="translate(${ix} 0)">`;
  s += `<path class="w" fill="${lining}" d="${gi.d}"/>`;
  if (sh === 'rainbow') s += `<path class="w" fill="url(#rb-${uid})" opacity=".3" d="${gi.d}"/>`;
  // lower shell a touch deeper in colour, so the two halves read
  s += `<path class="ws" fill="${mix(lining, c, .55)}" opacity=".45" d="${smooth([[2, 0], ...gi.bot, gi.tip])}"/>`;
  // hollows where the peas sat
  const sp = iL * (gi.t1 - gi.t0) / n;
  const hrx = Math.min(sp * .4, 17), hry = Math.min(iW * .54, 17);
  let hol = '', lip = '';
  gi.centers.forEach(([x], i) => {
    const e = i === 0 || i === n - 1 ? .86 : 1;
    hol += sh === 'heart' ? `<path d="${heartD(x, 1, Math.min(hrx, hry) * e)}"/>` : `<ellipse cx="${f(x)}" cy="0" rx="${f(hrx * e)}" ry="${f(hry * e)}"/>`;
    lip += `M${f(x - hrx * e * .7)} ${f(hry * e * .55)} Q${f(x)} ${f(hry * e * 1.15)} ${f(x + hrx * e * .7)} ${f(hry * e * .55)}`;
  });
  s += `<g class="ws" fill="${dark(mix(lining, c, .75), .1)}" opacity=".75">${hol}</g>`;
  s += `<path fill="none" stroke="${WHITE}" stroke-width="2" stroke-linecap="round" opacity=".55" d="${lip}"/>`;
  // the fold between the halves
  const fold = gi.ts.map((t) => [iL * t, 1.2 * Math.sin(t * 14)]);
  s += `<path class="pen" style="opacity:.3" d="${smooth([[3, 0], ...fold, [iL * 1.01, 0]], false)}"/>`;
  if (sh === 'dew') [[.16, -.5], [.5, .55], [.83, -.45]].forEach(([t, a], i) => { s += droplet(iL * t, a * gi.env(t), i % 2 ? 3.6 : 4.4); });
  if (sh === 'gold') gi.centers.forEach(([x], i) => { s += spark(x + (i % 2 ? 6 : -5), i % 2 ? -3 : 3, i % 2 ? .6 : .8, '#fff8dc', .95); });
  s += `</g>`;
  if (sh === 'star') for (let i = 0; i < 14; i++) { const [x, y] = rim(.07 + (i + R() * .7) / 14 * .88, i % 2 ? 1 : -1); s += i % 3 === 0 ? spark(x, y, .42, '#f3dc86', .95) : `<circle cx="${f(x)}" cy="${f(y)}" r="${f(1.3 + R())}" fill="#f0d77a" opacity=".9"/>`; }
  if (sh === 'gold') s += spark(L * .97, -W * .5, .5, '#e0a93a', .9) + spark(L * .08, W * .7, .4, '#e0a93a', .85);
  if (sh === 'cat') {
    let st = '';
    for (let i = 1; i < n; i++) { const t = g.t0 + (g.t1 - g.t0) * i / n, x = L * t, y = g.env(t) * g.pinch(t, .06); st += `M${f(x)} ${f(-y + 1)} l1 6 M${f(x + 2)} ${f(y - 1)} l-1 -6`; }
    s += `<path class="ws" fill="none" stroke="${dark(c, .3)}" stroke-width="3.6" stroke-linecap="round" opacity=".7" d="${st}"/>`;
  }
  if (sh !== 'cat') s += `<path class="ws" fill="${stemC}" d="${scl(CALYX, .9)}"/>`;
  s += `<path class="pen" style="opacity:.42" d="${g.d}"/>`;
  s += `<path class="pen" style="opacity:.28" transform="translate(${ix} 0)" d="${gi.d}"/>`;
  return s;
}

// ---------------------------------------------------------------- a single pea
// a gentle blur for light dabs (one per sprite, ids must be unique on the contact sheet)
const BLUR = (uid) => `<filter id="bl-${uid}" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="1.8"/></filter>`;
function crescent(r) {  // pooled colour, lower left
  const p = (a) => `${f(Math.cos(a) * r)} ${f(Math.sin(a) * r)}`;
  return `M${p(1.05)} A${f(r)} ${f(r)} 0 0 1 ${p(3.67)} A${f(r * 1.32)} ${f(r * 1.32)} 0 0 0 ${p(1.05)}Z`;
}
export function peaArt(v) {
  const sh = v.shape, c = v.pea;
  const r = sh === 'flat' ? 19 : sh === 'plump' ? 23 : sh === 'cat' ? 19.5 : sh === 'moon' ? 20.5 : 22;
  const cy = sh === 'cat' ? 4 : 0;
  const shape = sh === 'heart' ? `<path d="${heartD(0, 1, 21.5)}"/>` : `<circle cx="0" cy="${cy}" r="${r}"/>`;
  let s = '', ears = '', earsIn = '';
  if (sh === 'cat') {
    ears = `<path d="M-19 -5 L-16 -23.5 L-3 -14Z M19 -5 L16 -23.5 L3 -14Z"/>`;
    earsIn = `<path d="M-15.500 -9 L-14.500 -19 L-7.500 -14Z M15.500 -9 L14.500 -19 L7.500 -14Z"/>`;
  }
  s += BLUR(v.id);
  if (sh === 'moon') s += `<circle class="softS" r="24" fill="#fbefa8" opacity=".95"/>`;
  s += `<g class="pap" style="stroke-width:4">${shape}${ears}</g>`;
  if (ears) s += `<g class="ws" fill="${c}" stroke="${c}" stroke-width="2" stroke-linejoin="round">${ears}</g><g fill="${v.heart}" opacity=".85">${earsIn}</g>`;

  if (sh === 'rainbow') {
    const bands = ['#e9a0a0', '#f0d98c', '#b5d68c', '#9cc9d4', '#b9a3d0'];
    s += `<defs><clipPath id="rbc-pea"><circle r="${r}"/></clipPath><filter id="rbb-pea" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="1.7"/></filter></defs>`;
    s += `<g class="ws"><g clip-path="url(#rbc-pea)"><circle r="${r + 2}" fill="${c}"/><g filter="url(#rbb-pea)" fill="none" stroke-width="10.500">`
      + bands.map((b, i) => `<path stroke="${b}" d="M-30 ${-21 + i * 10} C-12 ${-33 + i * 10} 8 ${-5 + i * 10} 30 ${-19 + i * 10}"/>`).join('') + `</g></g></g>`;
  } else {
    s += shape.replace(/^<(\w+)/, `<$1 class="ws" fill="${c}"`);
  }
  // pooled darker colour lower left, lighter dab upper right
  const bl = `filter="url(#bl-${v.id})"`;
  if (sh === 'heart') {
    s += `<path class="ws" fill="${dark(c, .28)}" opacity=".3" d="M-21 -2 C-20 9 -8 16 0 22 C-6 12 -14 6 -15 -4Z"/>`;
    s += `<ellipse ${bl} fill="${lite(c, .55)}" opacity=".7" cx="10.500" cy="-8" rx="7" ry="5" transform="rotate(30 10.500 -8)"/>`;
    s += `<ellipse fill="${WHITE}" opacity=".92" cx="12" cy="-10" rx="4.200" ry="2.800" transform="rotate(35 12 -10)"/><circle fill="${WHITE}" opacity=".8" cx="-11" cy="-11" r="1.600"/>`;
  } else {
    s += at(0, cy, `<path class="ws" fill="${dark(c, sh === 'star' ? .3 : .26)}" opacity="${sh === 'rainbow' ? .14 : sh === 'moon' ? .22 : .32}" d="${crescent(r * .95)}"/>`
      + `<ellipse ${bl} fill="${lite(c, sh === 'star' ? .35 : .6)}" opacity="${sh === 'dew' ? .9 : .7}" cx="${f(r * .3)}" cy="${f(-r * .34)}" rx="${f(r * .44)}" ry="${f(r * .32)}" transform="rotate(38 ${f(r * .3)} ${f(-r * .34)})"/>`);
    if (sh !== 'gold') s += at(0, cy, `<ellipse fill="${WHITE}" opacity=".92" cx="${f(r * .4)}" cy="${f(-r * .44)}" rx="${f(r * .21)}" ry="${f(r * .14)}" transform="rotate(38 ${f(r * .4)} ${f(-r * .44)})"/>`
      + `<circle fill="${WHITE}" opacity=".75" cx="${f(r * .66)}" cy="${f(-r * .12)}" r="${f(r * .07)}"/>`);
  }
  // specials
  const R = rng(seedOf(v) + 3);
  if (sh === 'speckled') {
    let sp = '';
    [[-13, -8, 1.1], [-6, -14, .8], [-15, 3, 1.3], [-8, 0, .8], [-4, 9, 1.3], [-11, 12, .9], [3, 15, 1.1], [4, 3, .8], [11, 9, 1.2], [15, 2, .8], [-1, -6, .7], [9, 16, .8], [-16, -2, .7], [-2, 17, .7], [0, 11, .6]]
      .forEach(([x, y, q]) => { sp += `<circle cx="${f(x + R() * 2 - 1)}" cy="${f(y + R() * 2 - 1)}" r="${q}"/>`; });
    s += `<ellipse class="ws" fill="#8a6a4e" opacity=".35" cx="-7" cy="8" rx="11" ry="7" transform="rotate(-40 -7 8)"/><g fill="#6d4636" opacity=".5">${sp}</g>`;
  }
  if (sh === 'star') {
    [[-10, -8, .42], [-4, 9, .3], [9, 8, .36], [-13, 4, 0], [2, -14, 0], [12, -2, 0], [-2, 0, 0], [5, 15, 0], [-9, 14, 0]].forEach(([x, y, k]) => {
      s += k ? spark(x, y, k, '#f3dc86', .95) : `<circle cx="${x}" cy="${y}" r="1.300" fill="#f0d77a" opacity=".9"/>`;
    });
  }
  if (sh === 'moon') s += `<g class="ws" fill="#b9c3dc" opacity=".45"><circle cx="-8" cy="4" r="4.500"/><circle cx="4" cy="10" r="3"/><circle cx="-4" cy="-9" r="2.600"/></g>`;
  if (sh === 'gold') s += spark(8, -9, .78, '#fff8dc', .98) + spark(-8, 6, .36, '#fff8dc', .85) + spark(15, 3, .26, '#fff8dc', .8);
  if (sh === 'dew') s += `<path fill="none" stroke="${WHITE}" stroke-width="2.600" stroke-linecap="round" opacity=".65" d="M-15 6 A17 17 0 0 0 2 16.500"/>`
    + `<path fill="none" stroke="${WHITE}" stroke-width="3.200" stroke-linecap="round" opacity=".8" d="M3 -16.500 A17 17 0 0 1 15.500 -6"/>`;
  if (sh === 'cat') s += `<g class="ws" fill="none" stroke="${dark(c, .3)}" stroke-width="2.600" stroke-linecap="round" opacity=".7"><path d="M-4.500 -13 Q-4 -9 -4.800 -6"/><path d="M0 -14 Q.5 -9.500 0 -5.500"/><path d="M4.500 -13 Q4 -9 4.800 -6"/></g>`;
  // loose pencil
  s += sh === 'heart' ? `<path class="pen" style="opacity:.4" d="${heartD(0, 1, 21.5)}"/>` : `<circle class="pen" style="opacity:.38" cx="0" cy="${cy}" r="${r - .3}"/>`;
  return s;
}

const WONDER = { id: 'wonder', shape: 'wonder', pea: '#e9e3ee', pod: '#e9e3ee', flower: '#f3eef8', heart: '#c3acdf', leaf: '#b9cbb8' };
function wonderPea() {
  const r = 22;
  const bl = `filter="url(#bl-wonder)"`;
  let s = BLUR('wonder') + `<circle class="pap" style="stroke-width:4" r="${r}"/>`;
  s += `<circle class="ws" fill="${WONDER.pea}" r="${r}"/>`;
  s += `<path class="ws" fill="#b6a0d6" opacity=".55" d="${crescent(r * .95)}"/>`;
  s += `<ellipse ${bl} fill="#f6d6cf" opacity=".6" cx="-8" cy="-9" rx="8" ry="5" transform="rotate(-40 -8 -9)"/>`;
  s += `<ellipse ${bl} fill="#cfe6e0" opacity=".6" cx="10" cy="9" rx="6" ry="4" transform="rotate(-45 10 9)"/>`;
  s += `<ellipse ${bl} fill="${WHITE}" opacity=".9" cx="6.500" cy="-7.500" rx="9" ry="6.500" transform="rotate(38 6.500 -7.500)"/>`;
  s += `<ellipse fill="${WHITE}" opacity=".95" cx="9" cy="-10" rx="4.600" ry="3" transform="rotate(38 9 -10)"/>`;
  s += spark(-7, 7, .52, P.ochre, .95) + spark(4, 14, .22, P.ochre, .85);
  s += `<circle class="pen" style="opacity:.38" r="${r - .3}"/>`;
  return s;
}

// ---------------------------------------------------------------- the sprites
export const podCount = (v) => Math.round((v.perPod[0] + v.perPod[1]) / 2);
const podW = (v) => (v.shape === 'flat' ? 20 : v.shape === 'plump' ? 34 : v.shape === 'gold' ? 33 : v.shape === 'cat' ? 28 : 30);

const list = [];
for (const v of VARIETIES) list.push(sprite('pea-' + v.id, 60, 60, 30, 30, at(30, 30, peaArt(v))));
list.push(sprite('pea-wonder', 60, 60, 30, 30, at(30, 30, wonderPea())));
for (const v of VARIETIES) {
  const W = podW(v), n = podCount(v);
  list.push(sprite('pod-' + v.id, 240, 90, 120, 45, at(30, v.shape === 'cat' ? 49 : 43, podArt(v, 186, W, n, { big: true }))));
}
for (const v of VARIETIES) {
  const W = podW(v) + 8, n = podCount(v);
  list.push(sprite('podopen-' + v.id, 240, 110, 120, 55, at(28, v.shape === 'cat' ? 57 : 55, podOpenArt(v, 190, W, n))));
}
export default list;
export { WONDER };
