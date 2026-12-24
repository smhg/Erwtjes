// Pea plants in every growth stage. All 150 x 250 with the foot point at 75,232: the soil heap and the
// stick trellis are the same markup in every picture, so the game can cross-fade one stage into the next.
// A plant is laid out once per variety (seeded, so every bake is identical); the vine picture is the lower
// two thirds of that layout, the flower and pod pictures use all of it.
import { sprite, P, at, rng } from './wc.js';
import { VARIETIES } from '../js/core/data.js';
import { f, mix, lite, dark, WHITE, spark, heartD, scl, podArt, rainbowGrad, WONDER } from './peas.js';

const AX = 75, AY = 232;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const bez = (s, t) => { const u = 1 - t; return [0, 1].map((i) => u * u * u * s[0][i] + 3 * u * u * t * s[1][i] + 3 * u * t * t * s[2][i] + t * t * t * s[3][i]); };
const pp = (p) => `${f(p[0])} ${f(p[1])}`;

// ---------------------------------------------------------------- soil heap and trellis (identical everywhere)
const SOIL = '#8a6650';
const HEAP = 'M-50 3 C-45 -5 -31 -11 -13 -12.5 C4 -14 26 -12 38 -7 C46 -3.5 50 0 50 4 C32 10 -30 10 -50 3Z';
const soilHalo = `<path class="pap" style="stroke-width:4" d="${HEAP}"/>`;
const soilBack = `<path class="ws" fill="${SOIL}" d="${HEAP}"/>`
  + `<ellipse class="ws" fill="#a8856c" opacity=".55" cx="12" cy="-7.5" rx="21" ry="3.4"/>`
  + `<ellipse class="ws" fill="#6f5040" opacity=".45" cx="-20" cy="2" rx="23" ry="4.5"/>`;
const soilFront = `<g class="ws" fill="${SOIL}"><ellipse cx="-42" cy="3.5" rx="8.5" ry="3.8"/><ellipse cx="42" cy="4" rx="8.5" ry="3.8"/><ellipse cx="1" cy="6" rx="11" ry="3.4"/></g>`
  + `<g class="ws" fill="#73533f"><circle cx="-29" cy="6.5" r="2.4"/><circle cx="24" cy="7" r="2.8"/><circle cx="-8" cy="-1" r="1.8"/><circle cx="33" cy="-1" r="1.6"/><circle cx="-36" cy="-3" r="1.5"/></g>`
  + `<g fill="#b3917a" opacity=".8"><circle cx="16" cy="1" r="1.5"/><circle cx="-18" cy="-6" r="1.3"/><circle cx="40" cy="-2.5" r="1.1"/><circle cx="-2" cy="3" r="1.1"/></g>`
  + `<path class="pen" style="opacity:.35" d="M-46 5 C-30 9 -8 10 12 9.500 M26 -10 C36 -7 44 -3 48 1"/>`;

const STICKS = ['M-42 5 Q-20 -99 6 -206', 'M42 5 Q21 -97 -6 -204', 'M1 8 Q-2.500 -100 -1 -213'];
const trellisHalo = `<g class="pap" style="fill:none;stroke-width:8.500">${STICKS.map((d) => `<path d="${d}"/>`).join('')}</g>`;
const trellis = `<g class="ws" fill="none" stroke="${P.wood2}" stroke-width="5" stroke-linecap="round">${STICKS.map((d) => `<path d="${d}"/>`).join('')}</g>`
  + `<g fill="none" stroke="#d3ba98" stroke-width="1.400" stroke-linecap="round" opacity=".7"><path d="M40 -8 Q22 -92 -2 -180"/><path d="M2.500 -6 Q0 -100 .5 -196"/><path d="M-39 -14 Q-20 -98 2 -184"/></g>`
  + `<g class="pen" style="stroke:#8c6a3c;opacity:.7;stroke-width:1.5">`
  + `<path d="M-31 -57 C-12 -52.500 14 -53 30 -59 M-30 -61 C-10 -57 12 -58 30.500 -63"/><path d="M-16 -125 C-6 -121.500 8 -122 15 -127 M-15 -129 C-5 -126 7 -126.500 15 -131"/>`
  + `<path d="M-8 -184 C-3 -180 5 -180 8 -185 M-8 -190 C-3 -186 5 -186 8 -191 M-7 -196 C-2 -193 4 -193 7 -197"/>`
  + `<path d="M27 -60 q5 4 3 9 M-12 -127 q-5 3 -4 8"/></g>`;

// ---------------------------------------------------------------- colours of one plant
function tones(v) {
  if (v.shape === 'wonder') return { lv: ['#aebfb6', '#c0d0c0', '#d3dccb', '#cdc2e2'], stem: '#9fb5a2', tend: '#b9c9b6', wash: '#d2dccd' };
  const b = v.leaf;
  return { lv: [mix(b, '#5f8f58', .32), b, mix(b, '#a3c07a', .5), mix(b, '#bcd28c', .8)], stem: mix(b, '#6f9a52', .5), tend: mix(b, '#a3c07a', .5), wash: mix(b, '#b4cc8c', .6) };
}

// ---------------------------------------------------------------- layout of one plant (local coordinates, foot at 0,0)
function plantLayout(seed) {
  const r = rng(4000 + seed * 131);
  for (let i = 0; i < 6; i++) r();
  const j = (a) => (r() * 2 - 1) * a;
  const m = seed % 2 ? -1 : 1;                    // every other plant is mirrored
  const pt = (x, y, jx = 3, jy = 3) => [m * x + j(jx), y + j(jy)];
  const refl = (s) => [2 * s[3][0] - s[2][0], 2 * s[3][1] - s[2][1]];
  const s1 = [[0, -8], pt(-22, -30, 4, 3), pt(20, -50, 4, 3), pt(-2, -72, 2, 2)];
  const s2 = [s1[3], refl(s1), pt(22, -116, 4, 3), pt(2, -141, 2, 2)];
  const s3 = [s2[3], refl(s2), pt(13, -181, 3, 3), pt(3, -201, 2, 1)];
  const branch = (seg, t, ex, ey) => {
    const S = bez(seg, t), E = pt(ex, ey, 3, 4), dx = E[0] - S[0], dy = E[1] - S[1];
    return [S, [S[0] + dx, S[1] + dy * .2], [E[0] + dx * .3, E[1] - dy * .35], E];
  };
  const b1 = branch(s1, .62, -31, -120), b2 = branch(s2, .28, 30, -160), b3 = branch(s1, .38, 36, -72), b4 = branch(s2, .88, -22, -183);
  const leaf = (p, lean, s) => ({ x: p[0], y: p[1], rot: lean + j(9), s: s * (1 + j(.07)), tone: r() });
  const main = [];
  for (const seg of [s1, s2, s3]) for (const t of [.2, .5, .82]) {
    const p = bez(seg, t + j(.04));
    main.push(leaf(p, clamp(p[0] * 1.1, -22, 22), 1.07 - .26 * (-p[1] / 200)));
  }
  const side = [];
  for (const b of [b1, b2, b3, b4]) {
    const dir = Math.sign(b[3][0] - b[0][0]);
    side.push(leaf(bez(b, .5), dir * 15, .96), leaf(b[3], dir * 22, .88));
  }
  const spot = ([x, y, a]) => ({ x: m * x + j(2.5), y: y + j(3), rot: m * a + j(5), s: 1 + j(.05) });
  const k = Math.floor(seed / 2) % 3;             // three hand-placed arrangements, so a row of plants is not a row of clones
  const flowers = [
    [[-27, -58, -28], [30, -70, 30], [-21, -132, -22], [26, -160, 26], [-6, -183, -12], [18, -112, 16], [-30, -100, -26]],
    [[-29, -74, -30], [24, -52, 24], [30, -108, 30], [-14, -112, -14], [-27, -156, -26], [14, -166, 14], [4, -186, 4]],
    [[-20, -48, -22], [29, -84, 30], [-29, -110, -30], [8, -126, 8], [28, -148, 28], [-22, -168, -20], [2, -188, -4]],
  ][k].map(spot);
  const late = [[[37, -172, 30], [-36, -148, -30]], [[-34, -176, -28], [38, -146, 30]], [[33, -178, 24], [-38, -128, -32]]][k].map(spot);
  const pods = [
    [[-24, -124, 9], [25, -140, -9], [1, -96, 3], [42, -98, -9], [-40, -84, 10], [20, -72, -6]],
    [[-30, -132, 10], [14, -144, -4], [-8, -100, 6], [36, -112, -10], [-40, -78, 8], [16, -76, -3]],
    [[-14, -146, 6], [30, -128, -10], [-36, -110, 8], [6, -104, -2], [38, -84, -8], [-18, -70, 7]],
  ][k].map(spot);
  return { m, s1, s2, s3, b: [b1, b2, b3, b4], main, side, flowers, late, pods, j, r };
}

const segD = (s, first) => (first ? `M${pp(s[0])} ` : '') + `C${pp(s[1])} ${pp(s[2])} ${pp(s[3])}`;

// one pair of round pea leaves on a node of the vine
function leafPair(l, cols) {
  const out = [];
  const rad = l.rot * Math.PI / 180;
  [-1, 1].forEach((side, i) => {
    const x0 = side * 11.2 * l.s, y0 = -7 * l.s;
    const cx = l.x + x0 * Math.cos(rad) - y0 * Math.sin(rad), cy = l.y + x0 * Math.sin(rad) + y0 * Math.cos(rad);
    out.push({ el: `<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="${f(11.4 * l.s)}" ry="${f(7.8 * l.s)}" transform="rotate(${f(l.rot + side * 25)} ${f(cx)} ${f(cy)})"/>`, fill: cols[i], cx, cy });
  });
  return out;
}
// light from the upper right: lighter leaves up and right, darker ones low and left
function leafCols(l, T) {
  const t = clamp(.5 + l.x / 130 - (l.y + 100) / 420 + (l.tone - .5) * .5, 0, .999);
  const i = Math.floor(t * 4);
  return [T.lv[Math.max(0, i - (l.tone > .5 ? 1 : 0))], T.lv[Math.min(3, i + (l.tone > .35 ? 1 : 0))]];
}
const curl = (x, y, d, k = 1) => `M${f(x)} ${f(y)} c${f(d * k)} ${f(-12 * k)} ${f(13 * d * k)} ${f(-13 * k)} ${f(11 * d * k)} ${f(-4 * k)} c${f(-d * k)} ${f(5 * k)} ${f(-7 * d * k)} ${f(3 * k)} ${f(-5 * d * k)} ${f(-k)}`;
const sideCurl = (x, y, d, k = 1) => `M${f(x)} ${f(y)} c${f(10 * d * k)} ${f(-4 * k)} ${f(18 * d * k)} ${f(2 * k)} ${f(13 * d * k)} ${f(7 * k)} c${f(-4 * d * k)} ${f(3 * k)} ${f(-7 * d * k)} ${f(-2 * k)} ${f(-3 * d * k)} ${f(-4 * k)}`;
const dew = (x, y, r) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="#e9f7f5" opacity=".92"/><circle cx="${f(x + r * .3)}" cy="${f(y - r * .35)}" r="${f(r * .34)}" fill="${WHITE}"/>`;

// ---------------------------------------------------------------- blossoms (base of the flower at 0,0, it opens upwards)
const BANNER = scl('M0 0 C-17 -4 -19 -23 -7 -25 C-2 -26 0 -22 0 -20 C0 -22 2 -26 7 -25 C19 -23 17 -4 0 0Z', 1.18);
const CATHEAD = scl('M0 0 C-14 -2 -21 -9 -19.500 -18 L-21 -32 L-9 -26 C-3 -27.500 3 -27.500 9 -26 L21 -32 L19.500 -18 C21 -9 14 -2 0 0Z', .9);
function flowerArt(v, stemC, grad) {
  const sh = v.shape, c = v.flower, h = v.heart;
  const sepal = `<path fill="${stemC}" d="M-4.800 1 C-2.500 -3.800 2.500 -3.800 4.800 1 C2.500 4.800 -2.500 4.800 -4.800 1Z"/>`;
  const hal = (inner) => `<g class="pap" style="stroke-width:3">${inner}</g>`;
  let s = '';
  if (sh === 'moon') s += `<circle class="softS" cx="0" cy="-15" r="19" fill="#fbf0b4" opacity=".85"/>`;
  if (sh === 'sun') {
    let rays = '';
    for (let i = 0; i < 10; i++) { const a = i * 36 + 8, q = a * Math.PI / 180, cx = Math.sin(q) * 11.6, cy = -16.5 - Math.cos(q) * 11.6; rays += `<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="3.900" ry="7.800" transform="rotate(${a} ${f(cx)} ${f(cy)})"/>`; }
    s += hal(`<circle cx="0" cy="-16.500" r="17.500"/>`) + `<path fill="none" stroke="${stemC}" stroke-width="2.400" stroke-linecap="round" d="M0 2 L0 -7"/>`;
    s += `<g class="ws" fill="${c}">${rays}</g><g class="ws" fill="${mix(c, h, .5)}" opacity=".5"><circle cx="0" cy="-16.500" r="10"/></g>`;
    s += `<circle class="ws" fill="${h}" cx="0" cy="-16.500" r="7"/><circle cx="2.200" cy="-18.800" r="1.700" fill="${lite(h, .6)}" opacity=".9"/>`;
    return s;
  }
  if (sh === 'rose') {
    let pet = '';
    for (let i = 0; i < 5; i++) { const q = (i * 72 + 20) * Math.PI / 180; pet += `<circle class="ws" cx="${f(Math.sin(q) * 7.6)}" cy="${f(-15.5 - Math.cos(q) * 7.6)}" r="8.300"/>`; }
    s += hal(`<circle cx="0" cy="-15.500" r="15"/>`);
    s += `<g fill="${stemC}"><ellipse cx="-9" cy="-2" rx="6" ry="3" transform="rotate(28 -9 -2)"/><ellipse cx="9" cy="-2" rx="6" ry="3" transform="rotate(-28 9 -2)"/></g>`;
    s += `<g fill="${c}">${pet}</g>`;
    s += `<circle class="ws" fill="${mix(c, h, .5)}" cx="0" cy="-15.500" r="9"/><circle class="ws" fill="${h}" cx="-.5" cy="-15.500" r="4.800"/>`;
    s += `<path class="pen" style="opacity:.5;stroke:${dark(h, .25)};stroke-width:1.100" d="M0 -15.500 c2 -2.500 5.500 0 3.500 3.500 c-3 4.500 -10.500 .5 -8.500 -6 c2.500 -6.500 12 -6.500 14.500 0"/>`;
    return s;
  }
  if (sh === 'heart') {
    const d = heartD(0, -15.3, 16.6);
    s += hal(`<path d="${d}"/>`) + sepal + `<path class="ws" fill="${c}" d="${d}"/><path class="ws" fill="${h}" d="${heartD(0, -15.5, 8.3)}"/>`;
    s += `<ellipse cx="8.500" cy="-22" rx="3" ry="1.900" fill="${WHITE}" opacity=".85" transform="rotate(35 8.500 -22)"/>`;
    return s;
  }
  if (sh === 'star') {
    let d = '';
    for (let i = 0; i < 10; i++) { const q = i * Math.PI / 5, R = i % 2 ? 8.2 : 17.5; d += `${i ? 'L' : 'M'}${f(Math.sin(q) * R)} ${f(-17 - Math.cos(q) * R)}`; }
    d += 'Z';
    s += `<g class="pap" style="stroke-width:4.500"><path d="${d}"/></g><path fill="none" stroke="${stemC}" stroke-width="2.400" stroke-linecap="round" d="M0 2 L0 -6"/>`;
    s += `<path class="ws" fill="${c}" stroke="${c}" stroke-width="2.500" stroke-linejoin="round" d="${d}"/>`;
    s += `<circle class="ws" fill="${h}" cx="0" cy="-17" r="5.200"/><circle cx="1.600" cy="-18.600" r="1.400" fill="${WHITE}" opacity=".85"/>`;
    return s;
  }
  if (sh === 'cat') {
    s += hal(`<path d="${CATHEAD}"/>`) + sepal + `<path class="ws" fill="${c}" stroke="${c}" stroke-width="1.500" stroke-linejoin="round" d="${CATHEAD}"/>`;
    s += `<path fill="${h}" opacity=".85" d="${scl('M-18 -20.500 L-18.500 -28 L-12.500 -24.500Z M18 -20.500 L18.500 -28 L12.500 -24.500Z', .9)}"/>`;
    s += `<ellipse class="ws" fill="${h}" cx="0" cy="-7.500" rx="4.800" ry="5.200"/>`;
    return s;
  }
  // the ordinary pea blossom: a broad banner petal with the coloured wings in its lap
  if (sh === 'plump') {
    // a full, double blossom: a second ruffle of petals behind
    const back = scl(BANNER, 1.12), ruff = `<circle cx="-13" cy="-9" r="8.500"/><circle cx="13" cy="-9" r="8.500"/>`;
    s += hal(`<path d="${back}"/>${ruff}`) + `<g class="ws" fill="${mix(c, h, .55)}">${ruff}</g><path class="ws" fill="${mix(c, h, .25)}" d="${back}"/>`;
    s += sepal + `<path class="ws" fill="${c}" d="${scl(BANNER, .86)}"/>`;
  } else {
    s += hal(`<path d="${BANNER}"/>`) + sepal + `<path class="ws" fill="${sh === 'rainbow' ? `url(#${grad})` : c}" d="${BANNER}"/>`;
  }
  if (sh === 'speckled') s += `<g fill="${dark(h, .1)}" opacity=".6"><circle cx="-12" cy="-22" r="1.300"/><circle cx="-14.500" cy="-15" r="1"/><circle cx="-8" cy="-26" r="1"/><circle cx="12" cy="-22.500" r="1.300"/><circle cx="14.500" cy="-15.500" r="1"/><circle cx="8.500" cy="-26" r="1"/><circle cx="-9.500" cy="-17.500" r=".9"/><circle cx="10" cy="-17" r=".9"/></g>`;
  s += `<ellipse class="ws" fill="${sh === 'rainbow' ? '#fff3cf' : h}" cx="0" cy="-9.800" rx="6.600" ry="7.700"/>`;
  s += `<path class="pen" style="opacity:.3;stroke-width:1" d="M0 -27 C.5 -24 -.5 -21 0 -18.500"/>`;
  if (sh === 'dew') s += dew(-10, -19, 2.6) + dew(9, -12, 1.8);
  if (sh === 'gold') s += spark(10, -22, .42, '#e0a93a', .95) + spark(-11, -13, .26, '#e0a93a', .9);
  if (sh === 'wonder') s += spark(10, -22, .4, P.ochre, .95);
  return s;
}

// ---------------------------------------------------------------- one plant picture
const podShape = (v) => {
  const sh = v.shape;
  return sh === 'flat' ? { L: 58, W: 7.6, n: 5 } : sh === 'plump' ? { L: 54, W: 13.2, n: 3 } : sh === 'gold' ? { L: 52, W: 12.6, n: 3 } : { L: 54, W: 10.8, n: 3 };
};
function plantArt(v, stage, seed) {
  const L = plantLayout(seed), T = tones(v), sh = v.shape, m = L.m;
  const full = stage !== 'vine';
  const stemStyle = (w) => `filter:url(#pencil);fill:none;stroke:${T.stem};stroke-width:${w};stroke-linecap:round`;

  // stems
  const tip = full ? L.s3[3] : L.s2[3];
  const mainD = segD(L.s1, true) + ' ' + segD(L.s2) + (full ? ' ' + segD(L.s3) : '') + ` q${f(-2 * m)} -4 ${f(m)} -7`;
  const stems = [[mainD, full ? 3.3 : 3]];
  if (full) for (const b of L.b) stems.push([segD(b, true), 2.4]);

  // leaves
  let leaves;
  if (full) leaves = [...L.side, ...L.main, { x: tip[0] + m, y: tip[1] - 5, rot: -6 * m, s: .72, tone: .8 }];
  else {
    leaves = L.main.slice(0, 6).map((l) => ({ ...l, s: l.s * (1.06 - .2 * (l.y / -141) ** 2) }));
    leaves.push({ x: tip[0] + m, y: tip[1] - 5, rot: -6 * m, s: .66, tone: .8 });
  }
  const parts = leaves.flatMap((l) => leafPair(l, leafCols(l, T)));

  // tendrils
  let tend = curl(tip[0] + m, tip[1] - 9, m);
  if (full) {
    tend += sideCurl(L.b[1][3][0], L.b[1][3][1] - 4, m, .9) + sideCurl(L.b[0][3][0], L.b[0][3][1] - 3, -m, .9)
      + sideCurl(L.b[2][3][0] - 2 * m, L.b[2][3][1] - 2, m, .8) + curl(L.b[3][3][0], L.b[3][3][1] - 6, -m, .8);
  } else {
    tend += sideCurl(L.main[3].x + 6 * m, L.main[3].y - 3, Math.sign(L.main[3].x) || 1) + sideCurl(L.main[1].x, L.main[1].y - 2, Math.sign(L.main[1].x) || -1, .9)
      + sideCurl(L.main[5].x, L.main[5].y - 3, -(Math.sign(L.main[5].x) || 1), .8);
  }

  const blob = `M-32 -20 C-47 -66 -40 -138 -13 -178 C-3 -194 11 -192 19 -175 C41 -132 43 -64 31 -20Z`;
  let s = '';
  // paper halo
  s += soilHalo + trellisHalo;
  s += `<g class="pap" style="fill:none;stroke-width:6.500">${stems.map(([d]) => `<path d="${d}"/>`).join('')}</g>`;
  s += `<g class="pap" style="stroke-width:2.800">${parts.map((p) => p.el).join('')}</g>`;
  // paint
  s += soilBack + trellis;
  if (full) s += `<path class="w" fill="${T.wash}" opacity=".4" transform="scale(${m} 1)" d="${blob}"/>`;
  s += stems.map(([d, w]) => `<path style="${stemStyle(w)}" d="${d}"/>`).join('');
  s += parts.map((p) => p.el.replace('<ellipse', `<ellipse class="ws" fill="${p.fill}"`)).join('');
  s += `<path style="filter:url(#pencil);fill:none;stroke:${T.tend};stroke-width:1.500;stroke-linecap:round" d="${tend}"/>`;
  if (sh === 'dew') [1, 4, 7, 10, 13].forEach((i, k) => { const p = parts[(i * 2 + k) % parts.length]; s += dew(p.cx + 1, p.cy - 1, 2.1 + (k % 2) * .5); });

  const place = (o, body, k = 1) => `<g transform="translate(${f(o.x)} ${f(o.y)}) rotate(${f(o.rot)})${k * o.s !== 1 ? ` scale(${f(k * o.s)})` : ''}">${body}</g>`;
  const grad = `rbf-${v.id}-${stage}`;
  if (sh === 'rainbow' && full) s += rainbowGrad(grad);
  const fl = flowerArt(v, T.stem, grad);
  if (stage === 'flower') {
    const n = sh === 'sun' || sh === 'rose' ? 6 : 6 + (seed % 3 === 0 ? 1 : 0);
    // flowers low on the plant first, so the upper ones lie on top
    s += L.flowers.slice(0, n).map((o) => place(o, fl)).join('');
  }
  if (stage === 'pods') {
    s += L.late.map((o) => place(o, fl, .8)).join('');
    const ps = podShape(v);
    const pods = L.pods.slice(0, sh === 'plump' || sh === 'gold' ? 5 : 6);
    // the highest pods first: lower ones hang in front
    pods.slice().sort((a, b) => a.y - b.y).forEach((o, i) => {
      s += `<g transform="translate(${f(o.x)} ${f(o.y)}) rotate(${f(90 + o.rot)})">${podArt(v, ps.L * o.s, ps.W, ps.n, { hang: true, stem: T.stem, uid: v.id + '-h' + i, seed: i * 5 })}</g>`;
    });
  }
  if (sh === 'wonder') {
    [[-36, -52, .42], [30, -98, .34], [-22, -150, .3], [40, -40, .26], [12, -200, .34], [-44, -108, .24], [8, -66, .22]]
      .slice(0, full ? 7 : 4).forEach(([x, y, k]) => { if (full || y > -150) s += spark(m * x, y, k, P.ochre, .92); });
  }
  if (sh === 'gold' && full) [[-50, -150, .36], [50, -124, .3], [-52, -60, .26]].forEach(([x, y, k]) => { s += spark(m * x, y, k, '#e0a93a', .9); });
  s += soilFront;
  return s;
}

// ---------------------------------------------------------------- seed and sprout (the same for every variety)
function seedArt() {
  return soilHalo + soilBack
    + `<ellipse cx="0" cy="-12" rx="13" ry="5" fill="#6a4a3b" opacity=".7"/>`
    + `<circle class="pap" style="stroke-width:3" cx="0" cy="-18" r="9.500"/>`
    + `<circle class="ws" fill="#bfd06c" cx="0" cy="-18" r="9.500"/><circle class="pen" style="opacity:.4" cx="0" cy="-18" r="9.300"/>`
    + `<ellipse cx="3.200" cy="-21.500" rx="2.800" ry="1.900" fill="${WHITE}" opacity=".9" transform="rotate(35 3.200 -21.500)"/>`
    + `<path class="ws" fill="${SOIL}" d="M-15 -9.500 C-9 -14.500 9 -14.500 15 -9.500 C10 -5 -10 -5 -15 -9.500Z"/>`
    + `<g class="ws" fill="#73533f"><circle cx="-11" cy="-12.500" r="2"/><circle cx="12" cy="-11.500" r="1.700"/></g>`
    + soilFront;
}
function sproutArt() {
  const stem = 'M0 -9 C-3.500 -24 4.500 -37 0 -52';
  const top = leafPair({ x: 0, y: -51, rot: -4, s: 1.34 }, ['#8fb36b', '#a5c47c']);
  const low = leafPair({ x: -.5, y: -27, rot: 6, s: .7 }, ['#a5c47c', '#93b76c']);
  const all = [...low, ...top];
  return soilHalo
    + `<path class="pap" style="fill:none;stroke-width:7.500" d="${stem}"/><g class="pap" style="stroke-width:4">${all.map((p) => p.el).join('')}</g>`
    + soilBack
    + `<path style="filter:url(#pencil);fill:none;stroke:#7da25c;stroke-width:3.600;stroke-linecap:round" d="${stem}"/>`
    + all.map((p) => p.el.replace('<ellipse', `<ellipse class="ws" fill="${p.fill}"`)).join('')
    + `<ellipse cx="18" cy="-64" rx="4" ry="2.200" fill="${WHITE}" opacity=".4" transform="rotate(25 18 -64)"/>`
    + `<path style="filter:url(#pencil);fill:none;stroke:#8fb36b;stroke-width:1.500;stroke-linecap:round" d="${curl(0, -53, 1)}"/>`
    + soilFront;
}

// ---------------------------------------------------------------- wet soil and the locked plot
function soilWet() {
  return `<ellipse class="w" fill="${P.soilWet}" opacity=".9" cx="0" cy="0" rx="60" ry="14"/>`
    + `<ellipse class="ws" fill="#5f4335" opacity=".5" cx="-16" cy="4" rx="36" ry="6.500"/>`
    + `<ellipse class="ws" fill="#94735e" opacity=".35" cx="24" cy="-7" rx="22" ry="3.200"/>`
    + `<g fill="none" stroke="#cfe2e6" stroke-width="1.800" stroke-linecap="round" opacity=".65"><path d="M-50 -1 q6 -3 12 -1.500"/><path d="M36 8 q8 1 14 -3"/><path d="M-30 11 q7 1.500 13 0"/><path d="M40 -8 q5 1 8 3"/></g>`
    + `<g fill="#dfeef0" opacity=".75"><circle cx="54" cy="1" r="1.500"/><circle cx="-54" cy="4" r="1.400"/><circle cx="10" cy="12" r="1.300"/><circle cx="-38" cy="-8" r="1.200"/></g>`;
}
function plotLocked() {
  const R = rng(99);
  const board = 'M-30 -86 C-12 -88.500 14 -88 30.500 -86.500 C31.500 -74 31 -60 30 -47.500 C12 -46 -14 -46.500 -30.500 -47 C-31.500 -60 -31 -74 -30 -86Z';
  const stick = 'M0 3 C-1 -14 1 -30 0 -48';
  // grass blades
  const blade = (x, h, lean) => `M${f(x)} 2 Q${f(x + lean * .3)} ${f(-h * .6)} ${f(x + lean)} ${f(-h)}`;
  let back = '', front = '';
  for (let i = 0; i < 15; i++) { const x = -50 + i * 100 / 14 + (R() - .5) * 5; back += blade(x, 14 + R() * 16, (R() - .5) * 16); }
  for (let i = 0; i < 11; i++) { const x = -46 + i * 92 / 10 + (R() - .5) * 6; if (Math.abs(x) < 5) continue; front += blade(x, 8 + R() * 11, (R() - .5) * 12); }
  const clover = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})"><path fill="none" stroke="#7d9d5c" stroke-width="1.600" stroke-linecap="round" d="M0 0 q1 6 -1 11"/><g class="ws" fill="#8fb36b"><circle cx="-4" cy="-1.500" r="4"/><circle cx="4" cy="-1.500" r="4"/><circle cx="0" cy="-6.500" r="4"/></g><circle cx="0" cy="-3" r="1" fill="#dfe9b8"/></g>`;
  let petals = '';
  for (let i = 0; i < 9; i++) { const a = i * 40; petals += `<ellipse cx="0" cy="-5.800" rx="2.300" ry="4.300" transform="rotate(${a})"/>`; }
  const daisy = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})"><g class="ws" fill="#fbf6ea">${petals}</g><circle class="ws" fill="${P.ochre}" r="3.200"/></g>`;
  return `<ellipse class="softS" cx="0" cy="3" rx="52" ry="6" fill="#6f8a5c" opacity=".35"/>`
    + `<g class="pap" style="stroke-width:5"><path d="${board}"/></g><path class="pap" style="fill:none;stroke-width:10" d="${stick}"/>`
    + `<ellipse class="w" fill="${P.shade}" opacity=".9" cx="0" cy="-2" rx="46" ry="7"/>`
    + `<g class="wl" fill="${P.leaf1}" opacity=".85"><ellipse cx="-34" cy="-8" rx="15" ry="9"/><ellipse cx="33" cy="-9" rx="16" ry="10"/><ellipse cx="-6" cy="-6" rx="14" ry="7"/></g>`
    + `<path fill="none" stroke="${P.leaf2}" stroke-width="3.200" stroke-linecap="round" opacity=".9" d="${back}"/>`
    + `<path class="ws" fill="none" stroke="${P.wood2}" stroke-width="5.500" stroke-linecap="round" d="${stick}"/>`
    + `<path class="w" fill="#e3d2b0" d="${board}"/>`
    + `<path class="ws" fill="#cdb891" opacity=".5" d="M-30 -56 C-12 -54 12 -54 30 -56 L30 -47.500 C12 -46 -14 -46.500 -30.500 -47Z"/>`
    + `<path class="pen" style="opacity:.5" d="${board}"/>`
    + `<path class="pen" style="opacity:.3" d="M-27 -81 C-22 -82 -18 -81 -14 -82 M17 -51.500 C21 -50.500 24 -51.500 27 -51 M20 -82 C23 -82.500 25 -82 27 -82.500"/>`
    + `<g fill="#8c6a3c" opacity=".7"><circle cx="-.5" cy="-81" r="1.500"/><circle cx=".5" cy="-52.500" r="1.500"/></g>`
    // a little bindweed climbing the post
    + `<path style="filter:url(#pencil);fill:none;stroke:#7da25c;stroke-width:1.800;stroke-linecap:round" d="M-9 0 C-12 -12 8 -14 4 -24 C1 -32 -7 -32 -5 -40"/>`
    + `<g class="ws"><ellipse fill="#8fb36b" cx="-11" cy="-15" rx="5.500" ry="3.600" transform="rotate(-30 -11 -15)"/><ellipse fill="#a3c07a" cx="9" cy="-27" rx="5.500" ry="3.600" transform="rotate(25 9 -27)"/><ellipse fill="#8fb36b" cx="-9" cy="-41" rx="5" ry="3.300" transform="rotate(-35 -9 -41)"/></g>`
    + `<path fill="none" stroke="${P.leaf1}" stroke-width="2.800" stroke-linecap="round" d="${front}"/>`
    + `<path fill="none" stroke="${P.leaf3}" stroke-width="2.400" stroke-linecap="round" d="${blade(-38, 22, -7)} ${blade(27, 24, 6)} ${blade(44, 17, 8)} ${blade(-20, 19, 4)}"/>`
    + clover(-31, -9, 1.3) + clover(-15, -4, 1.05) + clover(41, -7, 1.2) + clover(9, -3, .9)
    + `<path fill="none" stroke="#7d9d5c" stroke-width="1.600" stroke-linecap="round" d="M22 1 Q24 -12 21 -24"/>` + daisy(21, -25, 1.1)
    + `<path fill="none" stroke="#7d9d5c" stroke-width="1.400" stroke-linecap="round" d="M-46 2 Q-48 -6 -45 -13"/>` + daisy(-45, -14, .75);
}

// ---------------------------------------------------------------- the sprites
const P150 = (id, body) => sprite(id, 150, 250, AX, AY, at(AX, AY, body));
const list = [P150('plant-seed', seedArt()), P150('plant-sprout', sproutArt())];
VARIETIES.forEach((v, i) => list.push(P150('plant-vine-' + v.id, plantArt(v, 'vine', i + 1))));
list.push(P150('plant-vine-wonder', plantArt(WONDER, 'vine', 40)));
VARIETIES.forEach((v, i) => list.push(P150('plant-flower-' + v.id, plantArt(v, 'flower', i + 1))));
list.push(P150('plant-flower-wonder', plantArt(WONDER, 'flower', 40)));
VARIETIES.forEach((v, i) => list.push(P150('plant-pods-' + v.id, plantArt(v, 'pods', i + 1))));
list.push(sprite('soil-wet', 150, 56, 75, 34, at(75, 34, soilWet())));
list.push(sprite('plot-locked', 150, 130, 75, 112, at(75, 112, plotLocked())));
export default list;
