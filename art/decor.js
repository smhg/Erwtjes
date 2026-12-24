// Garden decorations (decor-<id>) and the three garden objects the player taps (obj-barrel, obj-table, obj-sign).
// Everything is drawn in "foot" coordinates: 0,0 is the anchor (bottom centre of the foot), y goes up as negative.
import { sprite, P, rng } from './wc.js';

// ---------- small helpers ----------
const n = (v) => +(+v).toFixed(1);
// scale every number in a path (no arc commands)
const sc = (d, s) => d.replace(/-?\d*\.?\d+/g, (m) => n(m * s));
// a stick, plank or post: a rectangle along a line, w wide at the start and w2 at the end
const bar = (x1, y1, x2, y2, w, w2 = w) => {
  const dx = x2 - x1, dy = y2 - y1, l = Math.hypot(dx, dy) || 1;
  const px = -dy / l / 2, py = dx / l / 2;
  return `M${n(x1 + px * w)} ${n(y1 + py * w)} L${n(x2 + px * w2)} ${n(y2 + py * w2)} L${n(x2 - px * w2)} ${n(y2 - py * w2)} L${n(x1 - px * w)} ${n(y1 - py * w)}Z`;
};
const rr = (x, y, w, h, r = 3) => `M${x + r} ${y} L${x + w - r} ${y} Q${x + w} ${y} ${x + w} ${y + r} L${x + w} ${y + h - r} Q${x + w} ${y + h} ${x + w - r} ${y + h} L${x + r} ${y + h} Q${x} ${y + h} ${x} ${y + h - r} L${x} ${y + r} Q${x} ${y} ${x + r} ${y}Z`;
const ell = (cx, cy, rx, ry = rx) => `M${n(cx - rx)} ${cy} A${rx} ${ry} 0 1 0 ${n(cx + rx)} ${cy} A${rx} ${ry} 0 1 0 ${n(cx - rx)} ${cy}Z`;

const pap = (...d) => `<path class="pap" d="${d.join(' ')}"/>`;
const papLine = (d, w) => `<path fill="none" stroke="${P.halo}" stroke-width="${w + 7}" stroke-linecap="round" stroke-linejoin="round" d="${d}"/>`;
const ws = (fill, d, o = 1) => `<path class="ws" fill="${fill}" opacity="${o}" d="${d}"/>`;
const wm = (fill, d, o = 1) => `<path class="w" fill="${fill}" opacity="${o}" d="${d}"/>`;
const line = (cls, col, w, d, o = 1) => `<path class="${cls}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" opacity="${o}" d="${d}"/>`;
const pen = (d, o = 0.5, sw = 1.4, col = P.pencil) => `<path class="pen" style="opacity:${o};stroke-width:${sw};stroke:${col}" d="${d}"/>`;
const shadow = (rx, cx = 4, ry = 5.5, cy = -2) => `<ellipse class="softS" cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#6f8a5c" opacity=".4"/>`;
const tr = (x, y, body, extra = '') => `<g transform="translate(${x} ${y}) ${extra}">${body}</g>`;

const deco = (id, w, h, ...body) => sprite(`decor-${id}`, w, h, w / 2, h - 10, tr(w / 2, h - 10, body.join('')));
const obj = (id, w, h, ax, ay, ...body) => sprite(`obj-${id}`, w, h, ax, ay, tr(ax, ay, body.join('')));

// ---------- colours (all in the family of the shared palette) ----------
const C = {
  wood: '#b89a76', woodD: '#9a7d5f', woodL: '#d6bf9c', woodDD: '#7c6858',
  terra: '#d19a78', terraD: '#b77e60', terraL: '#e8bfa0',
  iron: '#7f9291', ironD: '#647774', ironL: '#a9b8b4',
  stoneD: '#b3a895', stoneL: '#e8e0d0',
  grass: '#7d9d5c', hole: '#6b5446', holeD: '#544035',
  cream: '#f6ead2', skin: '#f2d2b4', eye: '#3f302a', hi: '#fffaf0',
  yellow: '#ecc766', glass: '#f6dc8a', glassHi: '#fff4cc', flame: '#eeb04c',
  water: '#a2c1cf', waterD: '#86abbc', waterL: '#d9e9e8',
};

// ---------- shared little parts ----------
const tuft = (x, y, s = 1, col = C.grass) => `<path transform="translate(${x} ${y}) scale(${s})" fill="none" stroke="${col}" stroke-width="${n(2.2 / s)}" stroke-linecap="round" opacity=".85" d="M0 0 q-4 -10 -8 -14 M0 0 q0 -12 1 -19 M0 0 q4 -9 9 -12"/>`;
const flower = (x, y, r, col, heart = P.ochre) => {
  let s = `<g class="ws" fill="${col}">`;
  for (let i = 0; i < 5; i++) {
    const a = (i * 72 - 90) * Math.PI / 180;
    s += `<circle cx="${n(x + Math.cos(a) * r * 0.56)}" cy="${n(y + Math.sin(a) * r * 0.56)}" r="${n(r * 0.5)}"/>`;
  }
  return `${s}</g><circle class="ws" cx="${x}" cy="${y}" r="${n(r * 0.3)}" fill="${heart}"/>`;
};
const bud = (x, y, r, col, heart = '#f6dcd6') => `<circle class="ws" fill="${col}" cx="${x}" cy="${y}" r="${r}"/><circle fill="${heart}" cx="${x}" cy="${y}" r="${n(r * 0.36)}"/>`;
const leaf = (x, y, len, ang, col = P.leaf1) => `<ellipse class="ws" fill="${col}" cx="${n(len / 2)}" cy="0" rx="${n(len / 2)}" ry="${n(len * 0.27)}" transform="translate(${x} ${y}) rotate(${ang})"/>`;
const HEART = 'M0 5 C -10 -3 -7 -11 0 -5.5 C 7 -11 10 -3 0 5Z';
const heart = (x, y, s, fill, o = 1) => tr(x, y, ws(fill, sc(HEART, s), o));
const star = (x, y, s, o = 0.9) => `<path transform="translate(${x} ${y}) scale(${s})" fill="${P.ochre}" opacity="${o}" d="M0 -10 Q1.6 -1.6 10 0 Q1.6 1.6 0 10 Q-1.6 1.6 -10 0 Q-1.6 -1.6 0 -10Z"/>`;
const pod = (x, y, rot, s = 1) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})">`
  + `<path class="ws" fill="${P.pod}" d="M0 0 C 8 4 10 12 9 16 C 12 20 12 26 9 30 C 11 35 9 43 3 52 C -2 45 -5 36 -5 30 C -8 26 -8 20 -5 16 C -7 10 -4 4 0 0Z"/>`
  + `<g fill="#d2e59c" opacity=".85"><circle cx="2" cy="11" r="4"/><circle cx="2.4" cy="23" r="4.6"/><circle cx="2.2" cy="35" r="4"/></g>`
  + `<path fill="#7da25c" d="M-3 1 C -1 -5 1 -5 3 1 C 1 3 -1 3 -3 1Z"/></g>`;
const pea = (x, y, r = 5.5) => `<circle class="ws" fill="#a1c666" cx="${x}" cy="${y}" r="${r}"/><circle fill="#e3efbb" cx="${n(x - r * 0.3)}" cy="${n(y - r * 0.34)}" r="${n(r * 0.28)}" opacity=".9"/>`;

// toadstool, foot of the stem at x,y
const MSTEM = 'M-5 -21 C -6 -9 -8 -2 -7 0 C -3 3 3 3 7 0 C 8 -4 6 -11 5 -21Z';
const MCAP = 'M-18 -19 C -18 -40 18 -40 18 -19 C 9 -15 -9 -15 -18 -19Z';
const mushHalo = (x, y, s) => `<path class="pap" transform="translate(${x} ${y})" d="${sc(MSTEM, s)} ${sc(MCAP, s)}"/>`;
const mush = (x, y, s, cap = P.red) => tr(x, y,
  ws('#f3e6cf', sc(MSTEM, s))
  + ws('#d9c7ab', sc('M-5 -20 C -1 -17 3 -17 5 -20 L5 -15 C 2 -13 -2 -13 -5 -15Z', s), 0.7)
  + ws(cap, sc(MCAP, s))
  + ws('#b96257', sc('M-17 -21 C -16 -30 -10 -35 -4 -36 C -10 -30 -12 -24 -10 -17 C -13 -17 -16 -18 -17 -21Z', s), 0.45)
  + `<g fill="#f8efdf">${[[-8, -26, 2.6], [2, -30, 3], [10, -24, 2.2], [-1, -21, 1.6]].map(([a, b, r]) => `<circle cx="${n(a * s)}" cy="${n(b * s)}" r="${n(r * s)}"/>`).join('')}</g>`);

// wicker basket like the one in the mockup: a = half width at the rim, b = at the foot, h = height
function basket(a, b, h) {
  const k = a / 54, sag = 10 * k;
  const side = `M${-a} ${-h} C ${n(-a + 4 * k)} ${n(-h * 0.4)} ${n(-b - 8 * k)} ${n(-h * 0.1)} ${-b} 0 L${b} 0 C ${n(b + 8 * k)} ${n(-h * 0.1)} ${n(a - 4 * k)} ${n(-h * 0.4)} ${a} ${-h}`;
  const body = `${side} C ${n(a * 0.55)} ${n(-h + sag)} ${n(-a * 0.55)} ${n(-h + sag)} ${-a} ${-h}Z`;
  const band = `M${-a - 2} ${-h - 2} C ${n(-a * 0.55)} ${n(-h + sag)} ${n(a * 0.55)} ${n(-h + sag)} ${a + 2} ${-h - 2} L${a - 1} ${n(-h + 8 * k)} C ${n(a * 0.55)} ${n(-h + sag + 9 * k)} ${n(-a * 0.55)} ${n(-h + sag + 9 * k)} ${-a + 1} ${n(-h + 8 * k)}Z`;
  let weave = '';
  for (const f of [0.42, 0.64, 0.84]) {
    const y = -h * (1 - f), wx = a + (b - a) * f - 3 * k, sg = sag * (1 - f * 0.4);
    weave += `M${n(-wx)} ${n(y)} C ${n(-wx * 0.4)} ${n(y + sg)} ${n(wx * 0.4)} ${n(y + sg)} ${n(wx)} ${n(y)} `;
  }
  for (const f of [-0.56, -0.19, 0.19, 0.56]) weave += `M${n(f * a)} ${n(-h + sag * 0.75 + 9 * k)} L${n(f * b * 1.08)} ${n(-2)} `;
  return {
    halo: `${side}Z ${ell(0, -h, a - 2, n(h * 0.19))}`,
    back: `<ellipse class="ws" cx="0" cy="${-h}" rx="${a - 4}" ry="${n(h * 0.19)}" fill="#a47a47"/>`,
    front: wm(P.wicker1, body) + ws('#c69856', band) + ws('#e6c68c', `M${n(a * 0.25)} ${n(-h * 0.62)} C ${n(a * 0.5)} ${n(-h * 0.66)} ${n(a * 0.74)} ${n(-h * 0.7)} ${n(a * 0.8)} ${n(-h * 0.5)} C ${n(a * 0.6)} ${n(-h * 0.36)} ${n(a * 0.35)} ${n(-h * 0.4)} ${n(a * 0.25)} ${n(-h * 0.62)}Z`, 0.5)
      + pen(weave, 0.55, 1.4, '#8c6a3c'),
  };
}

// a terracotta pot standing upright, rim half width a, foot half width b, height h, foot at 0
function pot(a, b, h, rim = 11) {
  const body = `M${-a + 4} ${-h + rim - 2} L${a - 4} ${-h + rim - 2} L${b} -3 Q0 2 ${-b} -3Z`;
  const rimD = `M${-a} ${-h} Q0 ${-h + 4} ${a} ${-h} L${a - 2} ${-h + rim} Q0 ${-h + rim + 4} ${-a + 2} ${-h + rim}Z`;
  return {
    halo: `${body} ${rimD}`,
    paint: wm(C.terra, body) + ws(C.terraD, `M${-a + 5} ${-h + rim} L${n(-a * 0.3)} ${-h + rim + 2} L${n(-b * 0.3)} -1 L${-b} -3Z`, 0.5)
      + ws(C.terraL, `M${n(a * 0.35)} ${-h + rim + 4} L${n(a * 0.7)} ${-h + rim + 3} L${n(b * 0.75)} ${n(-h * 0.35)} L${n(b * 0.45)} ${n(-h * 0.35)}Z`, 0.6)
      + ws(C.terra, rimD) + ws(C.terraL, `M${n(a * 0.2)} ${-h + 3} Q${n(a * 0.6)} ${-h + 3} ${a - 3} ${-h + 1.5} L${a - 4} ${-h + 6} Q${n(a * 0.6)} ${-h + 8} ${n(a * 0.2)} ${-h + 8}Z`, 0.6)
      + pen(`M${-a + 2} ${-h + rim + 1} Q0 ${-h + rim + 5} ${a - 2} ${-h + rim + 1}`, 0.4),
  };
}

// ============================================================ decorations

// ---- cat cushion ----
const cush = 'M-56 -5 Q-49 -24 -52 -46 Q0 -56 52 -46 Q49 -24 56 -5 Q0 5 -56 -5Z';
const kussen = deco('kussen', 150, 80,
  shadow(56, 3, 5),
  pap(cush, ell(-56, -5, 4), ell(56, -5, 4), ell(-52, -46, 3.5), ell(52, -46, 3.5)),
  `<g class="ws" fill="${P.ochre}"><circle cx="-57" cy="-4" r="4.6"/><circle cx="57" cy="-4" r="4.6"/><circle cx="-53" cy="-47" r="4"/><circle cx="53" cy="-47" r="4"/></g>`,
  wm(P.pink2, cush),
  `<ellipse class="w" fill="${P.pink}" opacity=".5" cx="-24" cy="-11" rx="32" ry="8"/>`,
  `<ellipse class="w" fill="#f6d8d2" opacity=".75" cx="18" cy="-39" rx="30" ry="7"/>`,
  `<g class="ws" fill="#f9e9e2" opacity=".92"><ellipse cx="-17" cy="-21" rx="8.5" ry="6.5"/><circle cx="-27.5" cy="-30" r="3.5"/><circle cx="-19" cy="-34.5" r="3.7"/><circle cx="-9.5" cy="-32" r="3.5"/></g>`,
  `<g transform="rotate(9 30 -22)">${ws(P.ochre2, rr(19, -32, 22, 19, 3))}${pen('M22 -29 l4 .2 M30 -29.3 l4 0 M22 -16 l4 .3 M30 -16 l4 0 M21.6 -26 l.2 3 M21.8 -21 l0 2.6 M38.5 -27 l.2 3 M38.4 -21 l.1 2.6', 0.75)}</g>`,
  pen(cush, 0.4),
  pen('M-47 -10 Q0 -1 47 -10 M-45 -42 Q0 -50 45 -42', 0.28),
);

// ---- flower pot ----
const bp = pot(31, 21, 56);
const bloempot = deco('bloempot', 100, 130,
  shadow(30, 3, 5),
  pap(bp.halo, ell(-20, -83, 14), ell(3, -96, 13), ell(22, -76, 12)),
  line('', C.grass, 2.4, 'M-6 -52 C -8 -64 -14 -72 -20 -80 M0 -52 C 0 -70 2 -84 3 -94 M6 -52 C 10 -62 16 -68 22 -74'),
  leaf(-5, -55, 17, -155), leaf(4, -57, 17, -28, P.leaf2), leaf(-1, -67, 13, -165, P.leaf3), leaf(3, -74, 12, -22),
  leaf(-9, -54, 15, 172, P.leaf2), leaf(9, -54, 15, 8), leaf(12, -64, 11, -150, P.leaf3),
  flower(-20, -83, 14, P.pink2, '#f3e6b0'), flower(3, -96, 13, C.yellow, '#c98a4a'), flower(22, -76, 12, P.blue2, '#f3e6b0'),
  bud(-6, -70, 4.5, '#f6ead2', P.ochre),
  bp.paint,
  heart(0, -24, 0.9, '#f6ead2', 0.9),
  pen(bp.halo, 0.35),
  tuft(-27, 0, 0.6), tuft(28, 1, 0.55),
);

// ---- garden bench ----
const bankje = (() => {
  const backLegs = [bar(-62, -44, -63, -7, 7), bar(62, -44, 63, -7, 7)];
  const posts = [bar(-70, -52, -73, -96, 9), bar(70, -52, 73, -96, 9)];
  const slats = [-54, -36, -18, 0, 18, 36, 54].map((x) => bar(x, -60, x * 1.01, -92, 9.5));
  const lowRail = rr(-72, -66, 144, 7, 2);
  const topRail = 'M-80 -94 Q0 -119 80 -94 L80 -80 Q0 -101 -80 -80Z';
  const seatTop = 'M-75 -59 L75 -59 L85 -47 L-85 -47Z';
  const seatFront = rr(-85, -48, 170, 9, 3);
  const frontLegs = [bar(-76, -42, -78, -1, 9), bar(76, -42, 78, -1, 9)];
  const armSup = [bar(-84, -48, -84, -72, 6), bar(84, -48, 84, -72, 6)];
  const arms = ['M-88 -77 L-65 -79 L-65 -73 L-88 -70Z', 'M88 -77 L65 -79 L65 -73 L88 -70Z'];
  return deco('bankje', 200, 130,
    shadow(84, 4, 6),
    pap(...backLegs, ...posts, lowRail, topRail, seatTop, seatFront, ...frontLegs, ...armSup, ...arms, rr(-72, -92, 144, 30, 2)),
    ws(C.woodD, backLegs.join(' ')),
    ws(C.wood, posts.join(' ')),
    ws(C.woodL, slats.join(' ')),
    ws(C.wood, lowRail),
    ws(C.wood, topRail),
    ws(C.woodL, 'M10 -106 Q46 -103 76 -93 L76 -88 Q46 -98 10 -100Z', 0.7),
    ws(C.woodL, seatTop),
    ws(C.woodD, 'M-75 -59 L-10 -59 L-14 -55 L-80 -53Z', 0.35),
    ws(C.wood, armSup.join(' ')),
    ws(C.wood, arms.join(' ')),
    ws(C.wood, seatFront),
    ws(C.woodD, rr(-85, -44, 80, 5, 2), 0.4),
    ws(C.wood, frontLegs.join(' ')),
    ws(C.woodD, bar(-78, -40, -80, -1, 4) + ' ' + bar(74, -40, 76, -1, 4), 0.4),
    heart(0, -96, 1.0, C.hole, 0.85),
    pen('M-78 -93 Q0 -117 78 -93 M-79 -81 Q0 -102 79 -81 M-74 -58 L74 -58 M-84 -47.5 L84 -47 M-84 -40 L84 -39.5 M-40 -57 L-44 -48 M30 -57 L33 -48', 0.45),
    pen(slats.map((_, i) => `M${-54 + i * 18 - 4.5} -62 L${-54 + i * 18 - 4.7} -90`).join(' '), 0.3),
    tuft(-88, 1, 0.6), tuft(64, 2, 0.6), tuft(-58, 1, 0.5),
  );
})();

// ---- bird bath ----
const vogelbad = (() => {
  const base = 'M-30 -1 C -33 -8 -27 -13 -20 -14 L20 -14 C 27 -13 33 -8 30 -1 Q0 4 -30 -1Z';
  const col = 'M-12 -13 C -8 -30 -7 -55 -10 -70 C -11 -76 -16 -81 -21 -84 L21 -84 C 16 -81 11 -76 10 -70 C 7 -55 8 -30 12 -13Z';
  const bowl = 'M-48 -100 C -44 -87 -24 -80 0 -80 C 24 -80 44 -87 48 -100Z';
  const bird = tr(-27, -104,
    ws(P.blue2, 'M-7 -11 L-22 -19 L-20 -11 L-8 -5Z')
    + `<ellipse class="ws" fill="#ecd58a" cx="0" cy="-10" rx="11" ry="9"/>`
    + ws(P.blue2, 'M-10 -14 C -5 -20 5 -18 6 -11 C 2 -5 -6 -6 -10 -14Z')
    + `<circle class="ws" fill="#f8f0e0" cx="8" cy="-19" r="7"/>`
    + ws(P.blue2, 'M1.5 -21 C 3 -28 13 -28 14.8 -21.5 C 10 -24 5 -24 1.5 -21Z')
    + `<path fill="#d9a04a" d="M14.6 -19.6 L20 -18 L14.6 -16.4Z"/>`
    + `<circle cx="10.2" cy="-19.4" r="1.7" fill="${C.eye}"/><circle cx="10.8" cy="-20" r=".6" fill="${C.hi}"/>`
    + `<circle class="ws" cx="6" cy="-15.5" r="2.4" fill="${P.blush}" opacity=".6"/>`
    + pen('M-2 -2 L-2.4 3.5 M3 -2 L3.4 3.5', 0.7, 1.2));
  return deco('vogelbad', 120, 160,
    shadow(36, 3, 5),
    pap(base, col, bowl, ell(0, -100, 48, 9), ell(-27, -114, 11, 9), ell(-19, -123, 7), 'M-34 -115 L-49 -123 L-47 -115 L-35 -109Z'),
    wm(P.stone2, base), ws(C.stoneL, 'M4 -13 L20 -13 C 26 -12 30 -8 29 -3 Q16 -1 6 -1Z', 0.6),
    wm(P.stone1, col), ws(C.stoneD, 'M-12 -14 C -8 -30 -7 -55 -10 -70 C -11 -76 -15 -80 -20 -83 L-6 -83 C -3 -60 -3 -36 -4 -14Z', 0.5),
    ws(C.stoneL, 'M3 -78 C 4 -60 4 -36 6 -18 L10 -18 C 6 -36 6 -58 8 -72Z', 0.7),
    wm(P.stone1, bowl), ws(C.stoneD, 'M-47 -99 C -43 -87 -24 -81 -2 -81 C -18 -86 -32 -90 -40 -99Z', 0.5),
    `<ellipse class="w" cx="0" cy="-100" rx="48" ry="9" fill="${C.stoneL}"/>`,
    `<ellipse class="ws" cx="0" cy="-99.5" rx="40" ry="6" fill="${C.water}"/>`,
    `<ellipse class="ws" cx="-12" cy="-98" rx="20" ry="3" fill="${C.waterD}" opacity=".5"/>`,
    `<ellipse class="ws" cx="16" cy="-101.5" rx="13" ry="1.8" fill="${C.waterL}" opacity=".9"/>`,
    pen('M-47 -99 C -43 -87 -24 -80.5 0 -80.5 C 24 -80.5 43 -87 47 -99 M-20 -84 L20 -84.4 M-20 -14 L20 -14.3', 0.4),
    pen('M-2 -98 q6 -1.6 12 0 M-22 -100 q5 -1.2 10 0', 0.35, 1, '#6f93a6'),
    `<g class="ws" fill="${P.leaf1}" opacity=".8"><ellipse cx="-22" cy="-6" rx="9" ry="4"/><ellipse cx="-9" cy="-20" rx="4" ry="6"/><ellipse cx="30" cy="-86" rx="7" ry="3"/></g>`,
    bird,
    tuft(-36, 1, 0.6), tuft(34, 1, 0.55),
    bud(38, -8, 4, P.pink2), `<path fill="none" stroke="${C.grass}" stroke-width="1.5" d="M38 -5 q1 4 0 7"/>`,
  );
})();

// ---- ring of toadstools ----
const paddenstoelen = (() => {
  const ring = [
    [-29, -46, 0.58, P.red], [1, -50, 0.62, '#d4857a'], [31, -46, 0.58, P.red],
    [-54, -31, 0.74, '#d4857a'], [55, -30, 0.72, P.red],
    [-37, -7, 0.94, P.red], [37, -6, 0.9, '#d4857a'], [1, -1, 0.74, P.red],
  ];
  return deco('paddenstoelen', 170, 100,
    `<ellipse class="softS" cx="2" cy="-22" rx="66" ry="19" fill="#6f8a5c" opacity=".3"/>`,
    ring.map(([x, y, s]) => mushHalo(x, y, s)).join(''),
    `<ellipse class="w" cx="0" cy="-27" rx="40" ry="13" fill="#e4e9b4" opacity=".6"/>`,
    ring.slice(0, 5).map((m) => mush(...m)).join(''),
    tuft(-17, -22, 0.42), tuft(20, -24, 0.4),
    bud(-10, -35, 3.4, '#fbf5e6', P.ochre), bud(15, -38, 3, '#fbf5e6', P.ochre), bud(24, -31, 2.8, P.pink2),
    star(2, -39, 0.48), star(-22, -37, 0.3, 0.8), star(12, -30, 0.26, 0.8),
    ring.slice(5).map((m) => mush(...m)).join(''),
    tuft(-62, -4, 0.5), tuft(62, -4, 0.5), tuft(19, 2, 0.45), tuft(-17, 2, 0.45),
  );
})();

// ---- lantern on a short post ----
const lantaarn = (() => {
  const post = bar(0, -2, 0, -98, 10, 9);
  const out = 'M-19 -99 L19 -99 L19 -92 L16 -92 L18 -131 L27 -131 L4 -150 L-4 -150 L-27 -131 L-18 -131 L-16 -92 L-19 -92Z';
  return deco('lantaarn', 90, 180,
    shadow(22, 3, 5),
    `<circle class="softS" cx="0" cy="-114" r="31" fill="${C.glass}" opacity=".5"/>`,
    `<circle class="softS" cx="0" cy="-113" r="22" fill="#fbe9a8" opacity=".6"/>`,
    pap(post, out, ell(0, -154, 4)),
    ws(C.wood, post), ws(C.woodD, bar(-3, -2, -3, -94, 3.4), 0.45),
    pen('M2 -86 C 3 -70 1 -56 2.4 -40 M-1 -30 C -1.6 -20 -0.6 -12 -1 -6', 0.35),
    // glass and light
    ws(C.glass, 'M-15 -93 L15 -93 L17 -132 L-17 -132Z'),
    `<ellipse class="ws" cx="0" cy="-112" rx="10" ry="15" fill="${C.glassHi}"/>`,
    ws(C.cream, rr(-3.5, -103, 7, 9, 1)),
    ws(C.flame, 'M0 -121 C 5 -113 4.6 -106 0 -104 C -4.6 -106 -5 -113 0 -121Z'),
    `<path fill="${C.glassHi}" d="M0 -115 C 2 -111 2 -108 0 -106.5 C -2 -108 -2 -111 0 -115Z"/>`,
    // frame
    ws(C.iron, rr(-19, -99, 38, 7, 2)),
    ws(C.iron, `${bar(-15.5, -93, -17.5, -132, 3.6)} ${bar(15.5, -93, 17.5, -132, 3.6)}`),
    ws(C.iron, 'M-27 -130 L27 -130 L4 -150 L-4 -150Z'),
    ws(C.ironD, 'M-26 -130.5 L-4 -130.5 L-2 -149 L-4 -149Z', 0.55),
    ws(C.ironL, 'M8 -144 L20 -133 L12 -133Z', 0.7),
    line('ws', C.iron, 2.4, 'M-3.4 -152 A3.6 3.6 0 1 1 3.4 -152'),
    pen('M-26 -130.6 L26 -130 M-18 -99.4 L18 -99', 0.4),
    // ivy up the post
    line('', C.grass, 1.6, 'M-5 -3 C 8 -14 -9 -26 4 -40 C 9 -48 -6 -56 3 -68'),
    leaf(4, -14, 9, -30, P.leaf2), leaf(-5, -24, 9, -150), leaf(5, -40, 9, -20, P.leaf3), leaf(-3, -54, 8, -160, P.leaf2), leaf(3, -68, 8, -40),
    tuft(-12, 1, 0.6), tuft(12, 1, 0.55),
  );
})();

// ---- snail hotel ----
const slakkenhotel = (() => {
  // a pot lying on its side, its opening (centre cx,cy) turned towards us
  const body = (cx, cy) => `M${cx} ${cy - 21} L${cx - 24} ${cy - 14} L${cx - 24} ${cy + 14} L${cx} ${cy + 21}Z`;
  const lying = (cx, cy, inside = '') => ws(C.terraD, body(cx, cy))
    + ws(C.terra, `M${cx - 2} ${cy - 20} L${cx - 22} ${cy - 13} L${cx - 22} ${cy - 3} L${cx - 2} ${cy - 5}Z`, 0.8)
    + `<ellipse class="ws" cx="${cx}" cy="${cy}" rx="17" ry="21" fill="${C.terra}"/>`
    + ws(C.terraL, `M${cx + 3} ${cy - 20} C ${cx + 12} ${cy - 17} ${cx + 16} ${cy - 8} ${cx + 16} ${cy} L${cx + 12.5} ${cy} C ${cx + 12} ${cy - 7} ${cx + 9} ${cy - 14} ${cx + 3} ${cy - 16.5}Z`, 0.7)
    + `<ellipse class="ws" cx="${cx}" cy="${cy}" rx="12" ry="16" fill="${C.hole}"/>`
    + `<ellipse class="ws" cx="${cx - 2}" cy="${cy + 6}" rx="8" ry="8" fill="${C.holeD}" opacity=".5"/>`
    + inside
    + pen(`M${cx - 7} ${cy - 19.5} L${cx - 7.4} ${cy + 19.5}`, 0.3);
  const pots = [[30, -23], [-13, -23], [10, -63]];
  const bark = 'M-36 -72 C -30 -96 22 -108 46 -80 L41 -72 C 24 -94 -16 -90 -28 -68Z';
  const snail = tr(-13, -23,
    ws('#e9d9b4', 'M-2 14 C 2 9 10 8 14 11 C 17 13 16 16.5 12 16.5 L-4 16.5Z')
    + pen('M12 11 L15 5 M14.5 12 L19 7.5', 0.75, 1.2)
    + `<circle cx="15.2" cy="4.6" r="1.2" fill="${C.eye}"/><circle cx="19.3" cy="7.2" r="1.2" fill="${C.eye}"/>`
    + `<circle class="ws" cx="1" cy="7" r="9" fill="${P.wicker1}"/>`
    + `<circle class="ws" cx="3" cy="5" r="4" fill="#e9c98f" opacity=".8"/>`
    + pen('M1 7 c 2 -1 3 1 1.6 2.4 c -2 1.6 -5 0 -4.6 -3 c .4 -3.6 5 -5 7.6 -2 c 2.6 3 1 7.6 -3 8.6', 0.7, 1.2, '#8c6a3c'));
  const straw = pen('M22 -17 l14 -3 M24 -24 l12 2 M21 -29 l13 -5 M25 -12 l10 1', 0.6, 1.3, '#d9bb7a')
    + leaf(22, -18, 12, -20, '#c9a56a') + leaf(26, -27, 10, 15, '#b98c4f');
  const topIn = leaf(2, -58, 12, -10, P.leaf1) + leaf(4, -66, 11, 20, '#c9a56a') + pen('M2 -72 l13 3 M3 -55 l12 -2', 0.6, 1.3, '#d9bb7a');
  const sign = rr(-12, -129, 36, 22, 3);
  return deco('slakkenhotel', 130, 150,
    shadow(46, 2, 5),
    pap(...pots.map(([x, y]) => `${body(x, y)} ${ell(x, y, 17, 21)}`), bark, sign, bar(6, -96, 7, -110, 4)),
    lying(30, -23, straw),
    lying(-13, -23),
    // moss and leaves tucked in the gaps
    `<g class="ws" fill="${P.leaf1}"><ellipse cx="-22" cy="-48" rx="10" ry="6"/><ellipse cx="34" cy="-48" rx="9" ry="5"/></g>`,
    leaf(-30, -44, 13, -160, P.leaf2), leaf(36, -46, 12, -15, P.leaf3),
    lying(10, -63, topIn),
    snail,
    // bark roof
    ws(P.bark, bark), ws('#8c7460', 'M-36 -72 C -32 -86 -16 -96 0 -99 C -14 -92 -24 -82 -28 -68Z', 0.5),
    pen('M-26 -76 C -14 -92 20 -98 38 -80 M-10 -92 l6 4 M14 -96 l5 5', 0.4),
    `<g class="ws" fill="${P.leaf3}" opacity=".9"><ellipse cx="26" cy="-97" rx="9" ry="4"/><ellipse cx="-20" cy="-90" rx="7" ry="3.5"/></g>`,
    // the little board with a snail on it
    ws(C.woodD, bar(6, -96, 7, -110, 4)),
    ws(C.woodL, sign), ws(C.wood, rr(-12, -113, 36, 6, 2), 0.4),
    `<circle class="ws" cx="4" cy="-119" r="5" fill="${P.ochre2}"/>`,
    pen('M4 -119 c 1.4 -.6 2 .8 1 1.6 c -1.6 1 -3.4 -.4 -3 -2.4 c .6 -2.4 4 -3 5.4 -.6', 0.75, 1.1),
    pen('M-3 -113.6 C 3 -113 9 -113.6 14 -116 C 15 -118 16 -120 17 -122 M15 -118 L19 -121.4', 0.7, 1.2),
    pen(sign, 0.4),
    tuft(-50, 1, 0.55), tuft(49, 1, 0.55),
  );
})();

// ---- birdhouse on a pole ----
const vogelhuisje = (() => {
  const pole = bar(0, -2, 0, -108, 9);
  const house = 'M-30 -108 L-30 -158 L0 -184 L30 -158 L30 -108Z';
  const floor = rr(-37, -109, 74, 7, 2);
  const roofL = bar(-43, -148, 2, -187, 9), roofR = bar(43, -148, -2, -187, 9);
  return deco('vogelhuisje', 110, 210,
    shadow(22, 3, 5),
    pap(pole, house, floor, roofL, roofR),
    ws(C.wood, pole), ws(C.woodD, bar(-2.6, -2, -2.6, -104, 3.4), 0.45),
    pen('M2 -90 C 3 -70 1 -50 2.4 -30', 0.35),
    wm(P.blue2, house),
    ws('#84a3c2', 'M-30 -108 L-30 -158 L-12 -173 L-14 -108Z', 0.45),
    ws('#c5d7e4', 'M12 -170 L27 -157 L27 -128 L16 -128Z', 0.6),
    pen('M-29 -142 L29 -142.6 M-29 -124 L29 -124.6', 0.3),
    // hole and perch
    `<circle class="ws" cx="0" cy="-143" r="9.5" fill="${C.hole}"/>`,
    `<circle class="ws" cx="-1.5" cy="-141" r="6" fill="${C.holeD}" opacity=".5"/>`,
    pen(ell(0, -143, 10.5), 0.35),
    `<ellipse class="ws" cx="-1" cy="-121" rx="4.4" ry="2.6" fill="#7d99b6" opacity=".7"/>`,
    `<circle class="ws" cx="0" cy="-124" r="3.4" fill="${C.woodL}"/>`,
    pen(ell(0, -124, 3.6), 0.45, 1.1),
    heart(0, -162, 0.85, '#f6cfcd'),
    ws(C.woodL, floor),
    ws(P.red, roofL), ws(P.red, roofR), ws('#e3a39a', bar(36, -148, 4, -177, 3), 0.7),
    pen('M-41 -143 L0 -180 L41 -143', 0.35),
    // a climbing flower
    line('', C.grass, 1.6, 'M4 -3 C -8 -16 9 -30 -3 -46 C -9 -56 6 -66 -2 -80'),
    leaf(-3, -14, 9, -150, P.leaf2), leaf(5, -28, 9, -25), leaf(-4, -46, 9, -160, P.leaf3), leaf(3, -62, 8, -30, P.leaf2),
    bud(-3, -82, 4.6, P.pink2, '#f6ead2'), bud(7, -38, 3.6, P.pink2, '#f6ead2'),
    tuft(-12, 1, 0.6), tuft(13, 1, 0.55),
  );
})();

// ---- garden gnome ----
const kabouter = (() => {
  const hat = 'M-27 -65 C -22 -83 -12 -99 2 -107 C 8 -110 14 -107 12 -102 C 16 -91 23 -78 27 -65 C 10 -60 -10 -60 -27 -65Z';
  const beard = 'M-21 -48 C -28 -36 -23 -21 -11 -14 C -7 -16 -3 -13 0 -9 C 3 -13 7 -16 11 -14 C 23 -21 28 -36 21 -48 C 14 -42 6 -41 0 -43 C -6 -41 -14 -42 -21 -48Z';
  const coat = 'M-22 -50 C -31 -36 -30 -14 -26 -6 L26 -6 C 30 -14 31 -36 22 -50Z';
  return deco('kabouter', 90, 130,
    shadow(28, 3, 5),
    pap(hat, coat, ell(-12, -4, 11, 5.5), ell(12, -4, 11, 5.5), ell(0, -54, 20, 12), ell(27, -50, 6.5)),
    `<g class="ws" fill="#8a6a55"><ellipse cx="-12" cy="-4" rx="11" ry="5.5"/><ellipse cx="12" cy="-4" rx="11" ry="5.5"/></g>`,
    wm('#8fb0c0', coat), ws('#7799ab', 'M-22 -50 C -31 -36 -30 -14 -26 -6 L-13 -6 C -17 -20 -17 -36 -12 -50Z', 0.5),
    ws('#9a7d5f', 'M-28 -17 L28 -17 L27.5 -11 L-27.5 -11Z'),
    `<path class="ws" fill="${P.ochre}" d="${rr(-4.5, -18.5, 9, 9, 1.5)}"/>`,
    // face
    `<ellipse class="ws" cx="0" cy="-54" rx="20" ry="12" fill="${C.skin}"/>`,
    `<circle class="ws" cx="-14" cy="-49" r="4.8" fill="${P.blush}" opacity=".65"/><circle class="ws" cx="14" cy="-49" r="4.8" fill="${P.blush}" opacity=".65"/>`,
    `<ellipse cx="-8.5" cy="-53.5" rx="3" ry="3.7" fill="${C.eye}"/><ellipse cx="8.5" cy="-53.5" rx="3" ry="3.7" fill="${C.eye}"/>`,
    `<circle cx="-9.5" cy="-55" r="1.2" fill="${C.hi}"/><circle cx="7.5" cy="-55" r="1.2" fill="${C.hi}"/>`,
    `<circle cx="-7.6" cy="-51.8" r=".6" fill="${C.hi}" opacity=".85"/><circle cx="9.4" cy="-51.8" r=".6" fill="${C.hi}" opacity=".85"/>`,
    // beard and moustache
    wm('#f8f1e2', beard), ws('#cfcfc6', 'M-21 -47 C -27 -36 -22 -22 -11 -15 C -15 -25 -16 -35 -13 -43Z', 0.6),
    pen('M-9 -33 C -8 -27 -6 -22 -4 -18 M4 -35 C 4 -28 3 -22 1 -15 M12 -36 C 12 -30 10 -25 8 -20', 0.32),
    pen(beard, 0.3),
    `<g class="ws" fill="#fdf8ec"><ellipse cx="-7.5" cy="-43" rx="8.5" ry="4" transform="rotate(14 -7.5 -43)"/><ellipse cx="7.5" cy="-43" rx="8.5" ry="4" transform="rotate(-14 7.5 -43)"/></g>`,
    pen('M-15 -41.6 C -11 -39 -5 -39.6 0 -42.6 C 5 -39.6 11 -39 15 -41.6', 0.35),
    `<circle class="ws" cx="0" cy="-47.5" r="5.4" fill="#eaa795"/><circle cx="1.6" cy="-49" r="1.4" fill="${C.hi}" opacity=".7"/>`,
    // arms, one holding a flower
    `<g class="ws" fill="#8fb0c0"><ellipse cx="-25" cy="-31" rx="6" ry="10" transform="rotate(12 -25 -31)"/><ellipse cx="25" cy="-33" rx="6" ry="10" transform="rotate(-18 25 -33)"/></g>`,
    `<circle class="ws" cx="-26" cy="-22" r="4.4" fill="${C.skin}"/>`,
    line('', C.grass, 1.8, 'M27.4 -25 C 28 -33 27 -39 27 -45'),
    flower(27, -50, 6.5, C.yellow, '#c98a4a'),
    `<circle class="ws" cx="27.5" cy="-26" r="4.4" fill="${C.skin}"/>`,
    // hat
    wm(P.red, hat), ws('#b96257', 'M-27 -65 C -22 -83 -12 -99 2 -107 C -6 -92 -10 -78 -10 -62 C -16 -62 -22 -63 -27 -65Z', 0.45),
    ws('#e4a39a', 'M10 -94 C 14 -85 18 -76 21 -68 L15 -67 C 13 -76 11 -85 10 -94Z', 0.7),
    pen(hat, 0.35), pen(coat, 0.3),
  );
})();

// ---- scratching post ----
const krabpaal = (() => {
  const base = rr(-50, -13, 100, 13, 5);
  const post = rr(-11, -140, 22, 130, 3);
  const bed = 'M-48 -160 C -46 -144 -30 -137 0 -137 C 30 -137 46 -144 48 -160 C 30 -151 -30 -151 -48 -160Z';
  let rope = '';
  for (let y = -20; y > -136; y -= 7) rope += `M-11 ${y} L11 ${y - 4} `;
  const mouse = tr(-31, -13,
    pen('M-9 -3 C -14 -4 -15 -9 -19 -8', 0.7, 1.3)
    + `<ellipse class="ws" cx="0" cy="-5" rx="10" ry="6" fill="#b9c4c8"/>`
    + `<circle class="ws" cx="4" cy="-10.5" r="3.6" fill="${P.pink2}"/>`
    + `<circle cx="7" cy="-6" r="1.2" fill="${C.eye}"/><circle cx="10.2" cy="-4.6" r="1.1" fill="${P.pink}"/>`);
  return deco('krabpaal', 130, 190,
    shadow(50, 3, 5.5),
    pap(base, post, bed, ell(41, -100, 7), ell(-31, -19, 10, 6)),
    wm('#cdbfe2', base), ws('#e3daf0', rr(-46, -13, 92, 5, 2.5), 0.8), ws('#9a86bd', rr(-50, -6, 50, 6, 3), 0.4),
    `<g class="ws" fill="#f6ead2" opacity=".9"><ellipse cx="30" cy="-5.6" rx="4" ry="3"/><circle cx="25.6" cy="-9.6" r="1.6"/><circle cx="29.6" cy="-11" r="1.7"/><circle cx="33.8" cy="-10" r="1.6"/></g>`,
    ws(P.wicker1, post), ws(P.wicker2, rr(-11, -140, 7, 130, 2), 0.5), ws('#ecd3a0', rr(3, -134, 4, 118, 2), 0.6),
    pen(rope, 0.45, 1.3, '#8c6a3c'),
    // the cradle on top
    wm(P.lilac, bed), ws('#9a86bd', 'M-48 -160 C -46 -144 -30 -137 -4 -137 C -22 -142 -34 -148 -40 -156Z', 0.45),
    ws('#d9cdea', 'M-40 -156 C -20 -149 20 -149 40 -156 L44 -159 C 28 -153 -28 -153 -44 -159Z', 0.8),
    pen('M-47 -159 C -44 -144 -30 -138 0 -138 C 30 -138 44 -144 47 -159', 0.35),
    // dangling pompom
    pen('M38 -143 C 39 -130 41 -118 41 -107', 0.7, 1.2),
    `<circle class="ws" cx="41" cy="-100" r="7" fill="${P.pink2}"/><circle class="ws" cx="43" cy="-102" r="3" fill="#f3cfd0" opacity=".8"/>`,
    mouse,
    pen(base, 0.3),
  );
})();

// ---- wheelbarrow full of flowers ----
const kruiwagen = (() => {
  const tray = 'M-70 -80 L62 -76 L40 -38 L-40 -38Z';
  const handle = bar(30, -46, 84, -66, 6), leg = bar(24, -40, 33, -1, 7), fork = bar(-54, -20, -30, -42, 6);
  const heap = 'M-64 -79 C -62 -100 -30 -110 0 -108 C 30 -108 54 -98 56 -76Z';
  return deco('kruiwagen', 190, 140,
    shadow(66, -4, 6),
    pap(tray, handle, leg, fork, ell(-54, -20, 19), heap, ell(-44, -96, 13), ell(-17, -103, 12), ell(9, -99, 12), ell(34, -92, 11)),
    ws(C.woodD, leg), ws(C.woodD, fork),
    ws(C.wood, handle), ws(C.woodDD, bar(70, -60.8, 84, -66, 7), 0.6),
    // flowers
    wm(P.leaf1, heap),
    `<g class="ws" fill="${P.leaf2}" opacity=".8"><ellipse cx="-30" cy="-88" rx="14" ry="8"/><ellipse cx="20" cy="-86" rx="14" ry="7"/><ellipse cx="-4" cy="-98" rx="10" ry="6"/></g>`,
    leaf(-58, -82, 14, -150, P.leaf3), leaf(48, -82, 14, -30, P.leaf3), leaf(-28, -104, 11, -110, P.leaf3), leaf(22, -102, 11, -60, P.leaf3),
    flower(-44, -96, 13, P.pink2, '#f3e6b0'), flower(-17, -103, 12, C.yellow, '#c98a4a'), flower(9, -99, 12, P.blue2, '#f3e6b0'), flower(34, -92, 11, '#f8eedc', P.ochre),
    bud(-30, -84, 5, P.lilac), bud(-4, -86, 5, P.pink), bud(22, -84, 4.6, C.yellow, '#c98a4a'), bud(46, -80, 4.2, P.lilac),
    // tray
    wm(C.wood, tray), ws(C.woodD, 'M-70 -80 L-22 -78.5 L-14 -38 L-40 -38Z', 0.4), ws(C.woodL, 'M-66 -79 L60 -75 L58 -69 L-62 -73Z', 0.8),
    pen('M-63 -66 L54 -62.6 M-55 -53 L47 -50.4 M-68 -79.6 L60 -75.6', 0.4),
    // a trailing sprig over the edge
    line('', C.grass, 1.6, 'M-10 -78 C -14 -70 -8 -64 -12 -56'),
    leaf(-11, -70, 9, 20, P.leaf3), leaf(-10, -62, 9, 160, P.leaf1), bud(-12, -54, 3.8, P.pink2),
    // wheel
    `<circle class="ws" cx="-54" cy="-20" r="19" fill="${P.red}"/>`,
    `<circle class="ws" cx="-54" cy="-20" r="13" fill="${C.woodL}"/>`,
    pen('M-54 -32 L-54.4 -8 M-66 -20 L-42 -20.4 M-62.5 -28.5 L-45.5 -11.5 M-62.5 -11.5 L-45.5 -28.5', 0.5),
    `<circle class="ws" cx="-54" cy="-20" r="4.2" fill="${C.woodDD}"/>`,
    pen(ell(-54, -20, 19.5), 0.35),
    tuft(-78, 1, 0.55), tuft(48, 1, 0.6), tuft(-20, 2, 0.5),
  );
})();

// ---- bunting between two sticks ----
const slingers = (() => {
  const A = [-125, -92], B = [125, -92], Cc = [0, -30];
  const cols = [P.pink2, P.ochre2, P.blue2, P.leaf3, P.lilac, '#f6ead2', P.red, P.blue];
  const stickL = bar(-121, -1, -128, -97, 6.5, 5.5), stickR = bar(121, -1, 128, -97, 6.5, 5.5);
  const tri = 'M-13.5 -1 L13.5 -1 L0 30Z';
  let halo = '', flags = '';
  cols.forEach((col, i) => {
    const t = 0.105 + i * 0.113;
    const x = (1 - t) ** 2 * A[0] + 2 * t * (1 - t) * Cc[0] + t * t * B[0];
    const y = (1 - t) ** 2 * A[1] + 2 * t * (1 - t) * Cc[1] + t * t * B[1];
    const dx = 2 * (1 - t) * (Cc[0] - A[0]) + 2 * t * (B[0] - Cc[0]), dy = 2 * (1 - t) * (Cc[1] - A[1]) + 2 * t * (B[1] - Cc[1]);
    const ang = Math.atan2(dy, dx) * 180 / Math.PI * 0.6;
    const tf = `transform="translate(${n(x)} ${n(y)}) rotate(${n(ang)})"`;
    halo += `<path class="pap" ${tf} d="${tri}"/>`;
    let deco2 = '';
    if (i % 4 === 0) deco2 = `<g fill="#fbf1e6" opacity=".85"><circle cx="-5" cy="5" r="2"/><circle cx="4" cy="6" r="2"/><circle cx="0" cy="14" r="2"/></g>`;
    if (i % 4 === 2) deco2 = `<g fill="none" stroke="#fbf1e6" stroke-width="2.2" opacity=".8"><path d="M-9 6 L9 6 M-5.6 14 L5.6 14"/></g>`;
    if (i === 5) deco2 = `<path fill="${P.pink}" opacity=".85" d="${sc(HEART, 0.6)}" transform="translate(0 9)"/>`;
    flags += `<g ${tf}>${ws(col, tri)}<path class="ws" fill="#fffaf0" opacity=".3" d="M3 0 L13 0 L3.5 21Z"/>${deco2}</g>`;
  });
  const string = `M${A[0] - 2} ${A[1]} Q${Cc[0]} ${Cc[1]} ${B[0] + 2} ${B[1]}`;
  return deco('slingers', 300, 120,
    shadow(14, -118, 4.5), shadow(14, 126, 4.5),
    pap(stickL, stickR), halo,
    ws(P.wood2, stickL), ws(P.wood2, stickR),
    ws(C.woodD, bar(-123, -1, -129.6, -95, 2.6) + ' ' + bar(119, -1, 126, -95, 2.6), 0.45),
    flags,
    pen(string, 0.75, 1.6, '#8c6a3c'),
    pen('M-131 -90 L-124 -91 M-131.4 -86 L-124.4 -87 M124 -91 L131 -90 M124.4 -87 L131.4 -86', 0.7, 1.4, '#8c6a3c'),
    tuft(-128, 1, 0.55), tuft(-112, 1, 0.5), tuft(114, 1, 0.55), tuft(130, 1, 0.5),
    bud(-106, -6, 3.6, '#fbf5e6', P.ochre), bud(108, -7, 3.6, P.pink2),
  );
})();

// ---- tiny pond with a lily ----
const vijvertje = (() => {
  const r = rng(7);
  const back = [], front = [];
  for (let i = 0; i < 17; i++) {
    const a = (i / 17) * Math.PI * 2 + 0.1, s = Math.sin(a);
    const big = 0.5 + 0.5 * s; // 0 at the back, 1 at the front
    const st = [n(Math.cos(a) * 83), n(-32 + s * 25), n(9.5 + big * 6 + r() * 2), n(5 + big * 3.6 + r()), i % 2 ? P.stone1 : P.stone2];
    (s < -0.15 ? back : front).push(st);
  }
  front.sort((p, q) => p[1] - q[1]);
  const stone = ([x, y, rx, ry, c]) => `<ellipse class="ws" cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}"/><ellipse class="ws" cx="${n(x + rx * 0.25)}" cy="${n(y - ry * 0.3)}" rx="${n(rx * 0.5)}" ry="${n(ry * 0.4)}" fill="${C.stoneL}" opacity=".6"/>`;
  const reed = (x, y, h, lean) => line('', '#7a9b5d', 2.2, `M${x} ${y} C ${x + lean * 0.3} ${y - h * 0.5} ${x + lean * 0.8} ${y - h * 0.8} ${x + lean} ${y - h}`);
  const lily = (x, y) => {
    let s = `<g class="ws" fill="#f6dadb">`;
    for (const a of [-62, -32, 0, 32, 62]) s += `<ellipse cx="0" cy="-7" rx="3.6" ry="8" transform="translate(${x} ${y}) rotate(${a})"/>`;
    s += `</g><g class="ws" fill="${P.pink2}">`;
    for (const a of [-40, 0, 40]) s += `<ellipse cx="0" cy="-5" rx="2.8" ry="6" transform="translate(${x} ${y}) rotate(${a})"/>`;
    return `${s}</g><circle cx="${x}" cy="${y - 3}" r="2.2" fill="${P.ochre}"/>`;
  };
  return deco('vijvertje', 220, 110,
    `<ellipse class="softS" cx="2" cy="-28" rx="94" ry="30" fill="#6f8a5c" opacity=".3"/>`,
    pap(ell(0, -32, 86, 27), ...[...back, ...front].map(([x, y, rx, ry]) => ell(x, y, rx, ry)), ell(-36, -42, 9)),
    // reeds at the back
    reed(-60, -48, 36, -6), reed(-52, -50, 40, 3), reed(-44, -50, 28, 8), reed(-66, -46, 24, -10),
    `<g class="ws" fill="#9a7458"><ellipse cx="-65.6" cy="-80" rx="3.2" ry="7.5" transform="rotate(-8 -65.6 -80)"/><ellipse cx="-49" cy="-84" rx="3.2" ry="7.5" transform="rotate(4 -49 -84)"/></g>`,
    leaf(-56, -52, 22, -70, '#7a9b5d'), leaf(-48, -52, 18, -48, P.leaf3),
    back.map(stone).join(''),
    `<ellipse class="w" cx="0" cy="-32" rx="82" ry="24" fill="${C.water}"/>`,
    `<ellipse class="w" cx="-26" cy="-25" rx="46" ry="11" fill="${C.waterD}" opacity=".5"/>`,
    `<ellipse class="ws" cx="34" cy="-41" rx="30" ry="5" fill="${C.waterL}" opacity=".85"/>`,
    // a little fish under the water
    `<g class="ws" fill="#e6a56c" opacity=".8"><ellipse cx="38" cy="-26" rx="9" ry="3.8"/><path d="M46 -26 L54 -30.5 L53 -21.5Z"/></g>`,
    pen('M14 -18 q8 -2 16 0 M-58 -33 q7 -1.6 14 0 M52 -36 q6 -1.4 12 0', 0.4, 1.1, '#6f93a6'),
    // lily pads
    `<ellipse class="ws" cx="-30" cy="-34" rx="18" ry="7.5" fill="${P.leaf1}"/><ellipse class="ws" cx="-25" cy="-36" rx="9" ry="3" fill="${P.leafHi}" opacity=".7"/>`,
    `<ellipse class="ws" cx="-2" cy="-22" rx="11" ry="4.8" fill="${P.leaf3}"/>`,
    `<ellipse class="ws" cx="6" cy="-42" rx="8" ry="3.4" fill="${P.leaf1}"/>`,
    pen('M-30 -34 L-44 -30 M-2 -22 L7 -19.6', 0.5, 1.2, '#5f7d45'),
    lily(-36, -36),
    front.map(stone).join(''),
    tuft(-96, -22, 0.5), tuft(94, -18, 0.55), tuft(70, 1, 0.5), tuft(-74, 0, 0.5),
    bud(84, -8, 3.6, '#fbf5e6', P.ochre), bud(-88, -10, 3.4, P.blue2, '#f3e6b0'),
  );
})();

// ---- basket of wool balls ----
const wolmand = (() => {
  const bk = basket(40, 30, 44);
  const ball = (x, y, r, col, dark) => `<circle class="ws" cx="${x}" cy="${y}" r="${r}" fill="${col}"/>`
    + `<ellipse class="ws" cx="${n(x - r * 0.3)}" cy="${n(y + r * 0.35)}" rx="${n(r * 0.6)}" ry="${n(r * 0.45)}" fill="${dark}" opacity=".4"/>`
    + `<circle class="ws" cx="${n(x + r * 0.35)}" cy="${n(y - r * 0.38)}" r="${n(r * 0.3)}" fill="#fffaf0" opacity=".4"/>`
    + pen(`M${n(x - r * 0.9)} ${n(y - r * 0.1)} C ${n(x - r * 0.3)} ${n(y - r * 0.7)} ${n(x + r * 0.4)} ${n(y - r * 0.7)} ${n(x + r * 0.9)} ${n(y - r * 0.2)} M${n(x - r * 0.8)} ${n(y + r * 0.4)} C ${n(x - r * 0.2)} ${n(y - r * 0.2)} ${n(x + r * 0.4)} ${n(y - r * 0.1)} ${n(x + r * 0.85)} ${n(y + r * 0.4)} M${n(x - r * 0.3)} ${n(y - r * 0.9)} C ${n(x + r * 0.3)} ${n(y - r * 0.3)} ${n(x + r * 0.3)} ${n(y + r * 0.3)} ${n(x - r * 0.1)} ${n(y + r * 0.95)}`, 0.4, 1.1, dark);
  const balls = [[-27, -50, 14, P.lilac, '#8f78b4'], [1, -58, 16, P.blue2, '#6f8fb4'], [25, -50, 14, P.ochre2, '#c49a4c'], [-11, -44, 14, P.pink2, '#c0707a'], [14, -42, 12, '#f6ead2', '#c9b48e']];
  const needles = [bar(8, -50, 31, -86, 2.6), bar(16, -48, 44, -78, 2.6)];
  return deco('wolmand', 130, 110, tr(-8, 0,
    shadow(42, 6, 5.5)
    + pap(bk.halo, ...balls.map(([x, y, r]) => ell(x, y, r)), ...needles, ell(31.5, -87, 3), ell(44.6, -79, 3), ell(50, -11, 11))
    + bk.back
    + ws(C.woodL, needles.join(' ')) + `<g class="ws" fill="${P.red}"><circle cx="31.5" cy="-87" r="3.2"/><circle cx="44.6" cy="-79" r="3.2"/></g>`
    + balls.map((b) => ball(...b)).join('')
    + bk.front
    // the ball that rolled away, with its thread
    + line('pen', P.pink, 1.8, 'M30 -40 C 44 -36 34 -24 46 -20', 0.9)
    + ball(50, -11, 11, P.pink, '#b8626e')
    + line('pen', P.pink, 1.8, 'M58 -6 C 62 -2 56 2 50 1', 0.9)
  ),
  tuft(-52, 1, 0.55),
  );
})();

// ---- insect hotel on a post ----
const bijenhotel = (() => {
  const post = bar(0, -2, 0, -66, 10);
  const house = 'M-34 -64 L34 -64 L34 -122 L0 -150 L-34 -122Z';
  const roofL = bar(-45, -113, 2, -153, 9), roofR = bar(45, -113, -2, -153, 9);
  let tubes = '';
  for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) {
    const x = -25.5 + i * 9.4 + (j % 2) * 2, y = -112 + j * 8.6;
    tubes += `<circle cx="${n(x)}" cy="${n(y)}" r="4.5"/>`;
  }
  let tubeHoles = '';
  for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) tubeHoles += `<circle cx="${n(-25.5 + i * 9.4 + (j % 2) * 2)}" cy="${n(-112 + j * 8.6)}" r="1.9"/>`;
  let drill = '';
  for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) drill += `<circle cx="${n(8 + i * 8.4 + (j % 2) * 2)}" cy="${n(-112 + j * 8.4)}" r="${j === 1 ? 2.3 : 1.8}"/>`;
  const bee = tr(42, -84,
    `<g class="ws" fill="#eef2ee" opacity=".9"><ellipse cx="-2" cy="-5.5" rx="3.2" ry="4.6" transform="rotate(-20 -2 -5.5)"/><ellipse cx="2.6" cy="-5.5" rx="3" ry="4.2" transform="rotate(24 2.6 -5.5)"/></g>`
    + `<ellipse class="ws" cx="0" cy="0" rx="6" ry="4.6" fill="${P.ochre}"/>`
    + `<path fill="none" stroke="${C.eye}" stroke-width="1.5" opacity=".8" d="M-1.6 -4 L-1.6 4 M2 -3.6 L2 3.6"/><circle cx="-4.6" cy="-.6" r="1" fill="${C.eye}"/>`);
  return deco('bijenhotel', 120, 180,
    shadow(22, 3, 5),
    pap(post, house, roofL, roofR, ell(42, -85, 6.5, 7.5)),
    ws(C.wood, post), ws(C.woodD, bar(-3, -2, -3, -62, 3.4), 0.45),
    wm(C.wood, house),
    // the dark inside of the compartments
    ws(C.woodDD, 'M-29 -118 L-2.5 -118 L-2.5 -93 L-29 -93Z M2.5 -118 L29 -118 L29 -93 L2.5 -93Z M-29 -88 L29 -88 L29 -69 L-29 -69Z M-22 -124 L22 -124 L0 -142Z', 0.75),
    // attic: straw
    ws(P.ochre2, 'M-19 -125 L19 -125 L0 -140Z'),
    pen('M-14 -126 L-4 -135 M-6 -126 L2 -137 M4 -126 L5 -134 M12 -126 L6 -132 M-10 -128 L-16 -126', 0.6, 1.2, '#a88446'),
    // bamboo tubes
    `<g class="ws" fill="#ecdcb2">${tubes}</g><g fill="${C.hole}">${tubeHoles}</g>`,
    // drilled block
    ws(C.woodL, rr(4, -117, 24, 23, 2)), `<g fill="${C.hole}">${drill}</g>`,
    // log slices and a pine cone
    `<g class="ws" fill="${C.woodL}"><circle cx="-19" cy="-78.5" r="8.4"/><circle cx="0" cy="-78.5" r="8.4"/></g>`,
    pen(`${ell(-19, -78.5, 5)} ${ell(0, -78.5, 5)}`, 0.4, 1.1),
    `<g fill="${C.hole}"><circle cx="-21" cy="-80" r="1.6"/><circle cx="-16" cy="-76" r="1.4"/><circle cx="-1" cy="-81" r="1.5"/><circle cx="3" cy="-76.5" r="1.4"/><circle cx="-3" cy="-75" r="1.2"/></g>`,
    ws('#a98262', 'M19 -70 C 11 -74 12 -84 19 -87 C 26 -84 27 -74 19 -70Z'),
    pen('M13.6 -79 q5.4 4 10.8 0 M14 -74.6 q5 3.6 10 0 M15.4 -83 q3.6 3 7.2 0', 0.6, 1.1),
    pen('M-33 -91 L33 -90.6 M-33 -120.6 L33 -121 M0 -119 L.3 -92', 0.5, 2.2, C.woodD),
    ws(P.red, roofL), ws(P.red, roofR), ws('#e3a39a', bar(38, -113, 4, -142.6, 3), 0.7),
    pen('M-42 -108 L0 -145 L42 -108', 0.35), pen(house, 0.3),
    bee,
    pen('M34 -80 c -5 4 -9 1 -8 -3', 0.45, 1, P.pencil),
    tuft(-12, 1, 0.6), tuft(12, 1, 0.55),
    bud(-20, -7, 3.8, C.yellow, '#c98a4a'), `<path fill="none" stroke="${C.grass}" stroke-width="1.5" d="M-20 -4 q1 3 0 6"/>`,
  );
})();

// ---- wind chime on a shepherd's hook ----
const windgong = (() => {
  const hook = 'M-25 -2 L-25 -126 C -25 -168 12 -168 12 -139 C 12 -133 6 -132 5 -137';
  const tubes = [[-5, 36, P.pink2], [3, 51, P.ochre2], [11, 42, P.blue2], [19, 57, P.lilac], [27, 32, P.leaf3]];
  return deco('windgong', 90, 190,
    shadow(18, -20, 4.5),
    papLine(hook, 4.6),
    pap(ell(11, -120, 20, 5), ...tubes.map(([x, l]) => rr(x - 3.2, -115, 6.4, l, 3)), ell(11, -40, 9, 8), ell(11, -53, 4.5)),
    line('ws', C.iron, 4.6, hook),
    line('ws', C.ironD, 1.6, 'M-26.4 -4 L-26.4 -126', 0.5),
    pen('M11 -137 L11.4 -124', 0.7, 1.2),
    // clapper string, bead and heart
    pen('M11 -118 L11.3 -45', 0.7, 1.1),
    `<circle class="ws" cx="11" cy="-64" r="4.6" fill="${C.woodL}"/>`,
    heart(11, -40, 1.15, P.pink),
    `<circle cx="13.6" cy="-43" r="1.5" fill="#fbe9e6" opacity=".8"/>`,
    // tubes
    tubes.map(([x, l, col]) => ws(col, rr(x - 3.2, -115, 6.4, l, 3)) + `<path fill="#fffaf0" opacity=".5" d="${rr(x + 0.5, -112, 1.6, l - 7, 0.8)}"/>`).join(''),
    pen(tubes.map(([x]) => `M${x} -120 L${x + 0.3} -114`).join(' '), 0.6, 1),
    `<ellipse class="ws" cx="11" cy="-120" rx="20" ry="5" fill="${C.wood}"/><ellipse class="ws" cx="16" cy="-121.6" rx="10" ry="2" fill="${C.woodL}" opacity=".8"/>`,
    // foot
    `<ellipse class="ws" cx="-14" cy="-3" rx="8" ry="4.4" fill="${P.stone1}"/>`,
    tuft(-31, 1, 0.55), tuft(-18, 1, 0.5), bud(-5, -7, 3.6, P.blue2, '#f3e6b0'),
  );
})();

// ---- sundial ----
const zonnewijzer = (() => {
  const base = 'M-30 -1 C -32 -8 -27 -12 -22 -13 L22 -13 C 27 -12 32 -8 30 -1 Q0 4 -30 -1Z';
  const col = 'M-13 -12 C -10 -26 -9 -44 -11 -56 C -12 -61 -18 -65 -24 -67 L24 -67 C 18 -65 12 -61 11 -56 C 9 -44 10 -26 13 -12Z';
  const gnomon = 'M-17 -73 L13 -107 L16 -79Z';
  let ticks = '';
  for (let i = 0; i < 12; i++) {
    const a = Math.PI * 2 * (i + 0.5) / 12;
    ticks += `M${n(Math.cos(a) * 29)} ${n(-76 + Math.sin(a) * 10.4)} L${n(Math.cos(a) * 36.5)} ${n(-76 + Math.sin(a) * 13)} `;
  }
  return deco('zonnewijzer', 110, 130,
    shadow(36, 3, 5),
    pap(base, col, ell(0, -76, 41, 14.5), gnomon),
    wm(P.stone2, base), ws(C.stoneL, 'M4 -12 L22 -12 C 27 -11 30 -7 29 -3 Q16 -1 6 -1Z', 0.6),
    wm(P.stone1, col), ws(C.stoneD, 'M-13 -13 C -10 -26 -9 -44 -11 -56 C -12 -60 -17 -64 -22 -66 L-6 -66 C -4 -48 -4 -30 -5 -13Z', 0.5),
    ws(C.stoneL, 'M3 -62 C 4 -48 4 -30 6 -17 L10 -17 C 7 -30 7 -46 9 -58Z', 0.7),
    // the dial, seen from a little above
    `<ellipse class="w" cx="0" cy="-72.500" rx="41" ry="14.5" fill="${C.stoneD}"/>`,
    `<ellipse class="w" cx="0" cy="-76" rx="41" ry="14.5" fill="${C.stoneL}"/>`,
    `<ellipse class="ws" cx="0" cy="-76" rx="26" ry="8.6" fill="${P.stone1}" opacity=".85"/>`,
    pen(ticks, 0.7, 1.6),
    pen(`${ell(0, -76, 27, 9)} ${ell(0, -76, 38.5, 13.4)}`, 0.35),
    // the shadow that tells the time
    ws('#8e8a80', 'M-17 -73 L16 -79 L-30 -66.500Z', 0.5),
    ws('#c9a25a', gnomon), ws('#a47a47', 'M-17 -73 L13 -107 L4 -77Z', 0.45), ws('#ecd08c', 'M12.4 -101 L15.4 -80 L10.6 -79.4Z', 0.8),
    pen(gnomon, 0.5),
    `<circle class="ws" cx="-22" cy="-80" r="2" fill="${P.ochre}" opacity=".9"/><circle class="ws" cx="26" cy="-72" r="2" fill="${P.ochre}" opacity=".9"/>`,
    pen('M-23 -67.6 L-12 -66.6 M12 -66.6 L23 -67.6 M-21 -13.4 L21 -13.6', 0.35),
    `<g class="ws" fill="${P.leaf1}" opacity=".85"><ellipse cx="-22" cy="-5" rx="10" ry="4.4"/><ellipse cx="-10" cy="-19" rx="4" ry="6"/><ellipse cx="-9" cy="-31" rx="3" ry="4.4"/></g>`,
    tuft(-36, 1, 0.6), tuft(34, 1, 0.55),
    bud(38, -9, 4, C.yellow, '#c98a4a'), `<path fill="none" stroke="${C.grass}" stroke-width="1.5" d="M38 -6 q1 4 0 7"/>`,
  );
})();

// ---- small wooden swing ----
const schommel = (() => {
  const postL = bar(-63, -1, -54, -178, 10, 9), postR = bar(63, -1, 54, -178, 10, 9);
  const beam = rr(-70, -186, 140, 12, 4);
  const braceL = bar(-57, -146, -32, -176, 6), braceR = bar(57, -146, 32, -176, 6);
  const ropeL = bar(-24, -175, -20, -55, 3.2), ropeR = bar(24, -175, 28, -53, 3.2);
  const seatTop = 'M-30 -57 L37 -54 L40 -47 L-33 -50Z', seatFront = 'M-33 -50 L40 -47 L40 -41 L-33 -44Z';
  return deco('schommel', 170, 210,
    shadow(70, 3, 6),
    `<ellipse class="softS" cx="6" cy="-10" rx="34" ry="5" fill="#6f8a5c" opacity=".28"/>`,
    pap(postL, postR, beam, braceL, braceR, ropeL, ropeR, seatTop, seatFront),
    ws(C.woodD, braceL + ' ' + braceR),
    ws(C.wood, postL), ws(C.wood, postR),
    ws(C.woodD, bar(-66, -1, -57, -172, 3.6) + ' ' + bar(60, -1, 51, -172, 3.6), 0.4),
    pen('M-60 -120 C -59 -100 -61 -80 -61.6 -60 M59 -140 C 60 -120 60 -96 61.4 -76', 0.35),
    ws(P.wicker2, ropeL + ' ' + ropeR),
    pen('M-25.6 -160 l3.4 -2 M-25 -140 l3.4 -2 M-24.4 -120 l3.4 -2 M-23.8 -100 l3.4 -2 M-23 -80 l3.4 -2 M22.6 -160 l3.4 -2 M23.2 -140 l3.4 -2 M24 -120 l3.4 -2 M24.6 -100 l3.4 -2 M25.2 -80 l3.4 -2', 0.5, 1.1, '#8c6a3c'),
    ws(C.woodL, beam), ws(C.wood, rr(-70, -179, 140, 5, 2), 0.6),
    pen('M-66 -185.4 L66 -185 M-50 -180 L-20 -180.6 M10 -181 L44 -180.4', 0.35),
    heart(0, -180, 0.62, C.hole, 0.8),
    ws(C.woodL, seatTop), ws(C.wood, seatFront),
    pen('M-33 -50 L40 -47 M-30 -57 L37 -54', 0.4),
    `<g class="ws" fill="${P.wicker2}"><circle cx="-20.4" cy="-54" r="2.6"/><circle cx="28" cy="-52" r="2.6"/></g>`,
    // a flower garland winding up the left post
    line('', C.grass, 1.6, 'M-66 -4 C -52 -22 -70 -40 -56 -60 C -50 -72 -66 -86 -56 -104'),
    leaf(-60, -16, 10, -30, P.leaf2), leaf(-63, -34, 10, -150), leaf(-58, -52, 9, -20, P.leaf3), leaf(-60, -76, 9, -160, P.leaf2), leaf(-58, -94, 9, -30),
    bud(-55, -106, 4.6, P.pink2, '#f6ead2'), bud(-65, -44, 4, P.pink2, '#f6ead2'), bud(-54, -66, 3.6, '#fbf5e6', P.ochre),
    tuft(-72, 1, 0.6), tuft(-52, 1, 0.5), tuft(56, 1, 0.55), tuft(72, 1, 0.55),
    bud(44, -7, 3.6, P.blue2, '#f3e6b0'), bud(36, -4, 3.2, P.blue2, '#f3e6b0'),
  );
})();

// ---- picnic blanket with a basket ----
const picknick = (() => {
  const blanket = 'M-72 -44 C -30 -48 40 -47 78 -44 C 86 -30 92 -15 97 -4 C 40 2 -40 2 -97 -3 C -90 -17 -82 -31 -72 -44Z';
  let stripes = '';
  [[-37, 4.5], [-28, 5.5], [-18, 6.5], [-7, 7.5]].forEach(([y, w]) => { stripes += `${rr(-110, y - w / 2, 220, w, 0)} `; });
  for (let i = 1; i < 8; i++) stripes += `${bar(-72 + i * 18.75, -46, -97 + i * 24.25, 3, 5, 7)} `;
  const bk = basket(27, 23, 28);
  return deco('picknick', 220, 110,
    shadow(94, 2, 6),
    `<clipPath id="decorPkClip"><path d="${blanket}"/></clipPath>`,
    pap(blanket),
    wm('#f8eedc', blanket),
    `<g class="w"><g clip-path="url(#decorPkClip)"><path fill="${P.pink2}" opacity=".5" d="${stripes}"/><path fill="${P.pink}" opacity=".16" d="M-100 -20 L100 -20 L100 6 L-100 6Z"/></g></g>`,
    pen(blanket, 0.35),
    // a fold at one corner
    ws('#f1dcd2', 'M78 -44 C 82 -36 86 -30 90 -24 C 84 -28 74 -32 66 -34Z', 0.9),
    // basket
    tr(-42, -16,
      `<ellipse class="softS" cx="4" cy="1" rx="30" ry="5" fill="#8a6a5c" opacity=".3"/>`
      + papLine('M-23 -28 C -22 -64 22 -64 23 -28', 5.5) + pap(bk.halo, bar(-6, -26, -18, -58, 9))
      + line('ws', P.wicker2, 5.5, 'M-23 -28 C -22 -64 22 -64 23 -28')
      + bk.back
      + ws('#e2bd84', bar(-6, -26, -17, -57, 9, 8)) + pen('M-12 -33 l5 -3 M-14.6 -40 l5 -3 M-17 -47 l5 -3', 0.5, 1.2, '#a8763c')
      + ws('#f8f0e0', 'M-2 -30 C 4 -40 14 -40 22 -32 C 18 -24 6 -22 -2 -30Z') + pen('M4 -33 L16 -33.4 M2 -29.6 L18 -30 M8 -36 L8.4 -27 M13 -36.4 L13.4 -27', 0.5, 1.2, P.blue2)
      + bk.front),
    // apple
    `<circle class="ws" cx="2" cy="-12" r="8" fill="${P.red}"/><circle class="ws" cx="4.6" cy="-15" r="3" fill="#e9aaa0" opacity=".8"/>`,
    pen('M2 -19 L3 -23', 0.8, 1.4), leaf(3, -23, 8, -25, P.leaf1),
    // plate with a slice of cake
    `<ellipse class="ws" cx="36" cy="-21" rx="21" ry="7" fill="#fbf5e6"/><ellipse class="ws" cx="36" cy="-21.6" rx="14" ry="4.2" fill="#e9e2d0" opacity=".7"/>`,
    pen(ell(36, -21, 21, 7), 0.35),
    ws('#f0dcae', 'M26 -37 L47 -35 L47 -23 L26 -23Z'), ws(P.pink2, 'M25 -40 L48 -38 L48 -33 L25 -34.6Z'), ws('#fbf5e6', 'M26 -30.6 L47 -29.6 L47 -27.6 L26 -28.6Z'),
    `<circle class="ws" cx="36" cy="-42" r="3.6" fill="${P.red}"/>`,
    // cup
    ws(P.blue2, 'M60 -27 L76 -27 L74 -11 Q68 -9 62 -11Z'), line('ws', P.blue2, 2.4, 'M76 -24 C 83 -24 83 -15 75 -15'),
    `<ellipse class="ws" cx="68" cy="-27" rx="8" ry="2.6" fill="#f3ead8"/>`,
    `<g fill="#fbf1e6" opacity=".85"><circle cx="65" cy="-20" r="1.5"/><circle cx="70.6" cy="-17" r="1.5"/><circle cx="71" cy="-22.6" r="1.3"/></g>`,
    tuft(-100, 1, 0.45), tuft(100, -1, 0.45),
  );
})();

// ---- little wooden cat house ----
const kattenhuisje = (() => {
  const body = 'M-58 -2 L-58 -82 L0 -134 L58 -82 L58 -2 Q0 2 -58 -2Z';
  const roofL = bar(-76, -70, 3, -140, 13), roofR = bar(76, -70, -3, -140, 13);
  const ears = 'M-13 -132 L-11 -147 L0 -139 L11 -147 L13 -132Z';
  const door = `${ell(0, -31, 25)} M-22 -42 L-21 -64 L-5 -55Z M22 -42 L21 -64 L5 -55Z`;
  const step = rr(-66, -7, 132, 7, 3);
  const scallop = (x1, y1, x2, y2, k) => { let s = ''; for (let i = 0; i < k; i++) { const ax = x1 + (x2 - x1) * i / k, ay = y1 + (y2 - y1) * i / k, bx = x1 + (x2 - x1) * (i + 1) / k, by = y1 + (y2 - y1) * (i + 1) / k; s += `M${n(ax)} ${n(ay)} Q${n((ax + bx) / 2 + (y2 - y1) / k * 0.35)} ${n((ay + by) / 2 + 6)} ${n(bx)} ${n(by)} `; } return s; };
  return deco('kattenhuisje', 180, 170,
    shadow(72, 4, 6),
    pap(body, roofL, roofR, ears, step),
    wm('#d8bd8e', body),
    ws('#b89a76', 'M-58 -2 L-58 -82 L-30 -107 L-34 -2Z', 0.45), ws('#ecd9b4', 'M24 -110 L55 -82 L55 -36 L32 -36Z', 0.65),
    ws('#c9a878', 'M-34 -24 L58 -22 L58 -2 Q10 1 -34 -2Z', 0.3),
    pen('M-39 -98 L-40 -4 M-20 -114 L-20.6 -62 M20 -114 L20.6 -62 M39 -98 L40 -4 M0 -130 L.4 -114', 0.3),
    // door shaped like a cat's head
    ws(C.hole, door), `<ellipse class="ws" cx="-4" cy="-26" rx="15" ry="15" fill="${C.holeD}" opacity=".5"/>`,
    `<g clip-path="url(#decorKhClip)"><ellipse class="ws" cx="0" cy="-10" rx="19" ry="7" fill="${P.pink2}"/><ellipse class="ws" cx="5" cy="-12.6" rx="9" ry="2.4" fill="#f3cfd0" opacity=".8"/></g>`,
    `<clipPath id="decorKhClip"><circle cx="0" cy="-31" r="24"/></clipPath>`,
    pen(door, 0.4),
    // heart window and paw prints
    heart(0, -98, 1.05, C.hole, 0.85),
    `<g class="ws" fill="#fbf3e2"><ellipse cx="42" cy="-52" rx="5.4" ry="4.4"/><circle cx="36" cy="-58.4" r="2.3"/><circle cx="41.4" cy="-61" r="2.4"/><circle cx="47" cy="-59" r="2.3"/></g>`,
    `<g class="ws" fill="#fbf3e2"><ellipse cx="-43" cy="-30" rx="4.8" ry="3.9"/><circle cx="-48.4" cy="-35.4" r="2"/><circle cx="-43.6" cy="-38" r="2.1"/><circle cx="-38.6" cy="-36" r="2"/></g>`,
    ws(C.woodL, step), ws(C.woodD, rr(-66, -3.6, 132, 3.6, 2), 0.4),
    // roof with little ears on the ridge
    ws(P.red, ears), ws('#e8b3aa', 'M-10.6 -135 L-10 -143 L-5 -138Z M10.6 -135 L10 -143 L5 -138Z', 0.9),
    ws(P.red, roofL), ws(P.red, roofR),
    ws('#b96257', bar(-74, -64, -8, -124, 4), 0.4), ws('#e3a39a', bar(66, -70, 6, -127, 3.6), 0.7),
    pen(scallop(-72, -66, -4, -131, 6) + scallop(4, -131, 72, -66, 6), 0.4),
    `<g class="ws" fill="${P.leaf3}" opacity=".85"><ellipse cx="-52" cy="-94" rx="9" ry="3.6" transform="rotate(-42 -52 -94)"/></g>`,
    // flowers at the corner
    tuft(-70, 1, 0.6), tuft(70, 1, 0.6), tuft(-62, 1, 0.45),
    line('', C.grass, 1.6, 'M66 -2 C 66 -10 68 -16 70 -22 M62 -2 C 61 -8 60 -12 59 -16'),
    bud(70, -24, 4.6, P.pink2, '#f6ead2'), bud(59, -18, 4, C.yellow, '#c98a4a'),
  );
})();

// ============================================================ garden objects

// ---- rain barrel with a hand pump ----
const barrel = (() => {
  const body = 'M-34 -92 C -42 -62 -42 -30 -34 -3 Q0 4 34 -3 C 42 -30 42 -62 34 -92Z';
  const pump = rr(13, -126, 11, 40, 3);
  const spout = 'M15 -112 C 3 -115 -7 -111 -7 -101', handle = 'M22 -121 C 34 -124 40 -112 40 -98';
  const hoop = (y) => `M-38.6 ${y} Q0 ${y + 9} 38.6 ${y} L39.4 ${y + 6.5} Q0 ${y + 15.5} -39.4 ${y + 6.5}Z`;
  return obj('barrel', 110, 150, 55, 142,
    shadow(40, 3, 5.5),
    papLine(spout, 6), papLine(handle, 4.4),
    pap(body, ell(0, -92, 34, 8), pump, ell(40, -96, 4)),
    // pump (behind the barrel)
    ws(C.iron, pump), ws(C.ironD, rr(13, -126, 4, 40, 2), 0.5), ws(C.ironL, rr(20, -122, 2.4, 30, 1), 0.6),
    ws(C.iron, rr(11, -129, 15, 5, 2)),
    line('ws', C.iron, 6, spout), line('ws', C.ironD, 4.4, handle),
    `<circle class="ws" cx="40" cy="-96" r="4" fill="${P.red}"/>`,
    `<path class="ws" fill="${C.water}" d="M-7 -97 C -4.6 -93.4 -4.8 -90.6 -7 -90 C -9.2 -90.6 -9.4 -93.4 -7 -97Z"/>`,
    // barrel
    wm(P.wood2, body),
    ws(C.woodD, 'M-34 -92 C -42 -62 -42 -30 -34 -3 L-18 -1 C -24 -30 -24 -62 -18 -90Z', 0.45),
    ws(C.woodL, 'M14 -86 C 18 -62 18 -30 14 -6 L24 -6 C 30 -30 30 -62 24 -86Z', 0.6),
    pen('M-18 -86 C -23 -60 -23 -30 -18 -3 M0 -84 C -.6 -60 -.6 -30 0 -1 M18 -86 C 23 -60 23 -30 18 -3', 0.35),
    ws(C.iron, hoop(-76)), ws(C.iron, hoop(-30)),
    ws(C.ironL, 'M12 -68.4 Q26 -70 37 -73 L37.6 -70 Q26 -66.6 12 -65Z M12 -22.4 Q26 -24 37 -27 L37.6 -24 Q26 -20.6 12 -19Z', 0.6),
    // open top with water
    `<ellipse class="ws" cx="0" cy="-92" rx="34" ry="8" fill="${C.woodD}"/>`,
    `<ellipse class="ws" cx="0" cy="-91.4" rx="29.5" ry="5.8" fill="${C.water}"/>`,
    `<ellipse class="ws" cx="-8" cy="-90" rx="15" ry="2.6" fill="${C.waterD}" opacity=".5"/>`,
    `<ellipse class="ws" cx="12" cy="-93" rx="10" ry="1.6" fill="${C.waterL}" opacity=".9"/>`,
    pen(`${ell(-7, -90.6, 5, 1.5)} ${ell(-7, -90.6, 9.5, 2.6)}`, 0.4, 1, '#6f93a6'),
    pen(`${ell(0, -92, 34.5, 8.2)}`, 0.35), pen(body, 0.3),
    tuft(-40, 1, 0.6), tuft(40, 1, 0.55), tuft(-30, 2, 0.45),
  );
})();

// ---- shelling table with a basket of pods ----
const table = (() => {
  const backLegs = [bar(-60, -46, -62, -8, 7), bar(60, -46, 62, -8, 7)];
  const frontLegs = [bar(-74, -44, -78, -1, 9.5), bar(74, -44, 78, -1, 9.5)];
  const top = 'M-78 -62 L78 -62 L88 -50 L-88 -50Z';
  const edge = rr(-88, -51, 176, 10, 3);
  const stretcher = bar(-74, -22, 74, -21, 5.5);
  const bk = basket(33, 25, 29);
  const hd = 'M-28 -29 C -27 -68 27 -68 28 -29';
  return obj('table', 200, 140, 100, 132,
    shadow(84, 3, 6),
    pap(...backLegs, ...frontLegs, top, edge, stretcher),
    ws(C.woodD, backLegs.join(' ')), ws(C.woodD, stretcher),
    ws(C.woodL, top), ws(C.wood, 'M-78 -62 L-20 -62 L-26 -50 L-88 -50Z', 0.3),
    pen('M-76 -58 L77 -58.4 M-82 -54 L83 -54.4', 0.3),
    ws(C.wood, edge), ws(C.woodD, rr(-88, -46, 90, 5, 2), 0.4),
    ws(C.wood, frontLegs.join(' ')), ws(C.woodD, bar(-76.6, -42, -80.6, -1, 4) + ' ' + bar(71.4, -42, 75.4, -1, 4), 0.4),
    pen('M-87 -50.6 L87 -50 M-87 -41.6 L87 -41', 0.4),
    // loose pods and peas on the table
    `<ellipse class="softS" cx="-48" cy="-53" rx="30" ry="3" fill="#8a6a5c" opacity=".25"/>`,
    pap(...[[-70, -58], [-36, -56], [-28, -59]].map(([x, y]) => ell(x, y, 4.5))),
    pod(-76, -60, -84, 0.78), pod(-64, -54, -96, 0.74),
    pea(-36, -56, 5), pea(-27, -59, 4.6), pea(-22, -54, 4.8),
    // the basket
    tr(22, -55,
      `<ellipse class="softS" cx="4" cy="0" rx="34" ry="4" fill="#8a6a5c" opacity=".3"/>`
      + papLine(hd, 6.5) + pap(bk.halo)
      + line('ws', P.wicker2, 6.5, hd)
      + bk.back
      + pod(-21, -34, -72, 0.72) + pod(-8, -42, -100, 0.76) + pod(19, -43, 100, 0.72) + pod(-18, -28, -88, 0.78)
      + pea(-3, -34, 4.6) + pea(6, -37, 4.6) + pea(23, -33, 4.4)
      + bk.front),
    tuft(-88, 1, 0.55), tuft(86, 1, 0.55), tuft(-60, 2, 0.45),
  );
})();

// ---- signpost with two blank arrow boards ----
const sign = (() => {
  const post = bar(1, -2, -1, -126, 9.5, 8.5);
  const up = 'M-30 -119 L25 -121 L38 -108 L26 -95 L-30 -95Z';
  const low = 'M31 -84 L-25 -85 L-38 -71 L-25 -59 L31 -60Z';
  return obj('sign', 100, 150, 50, 142,
    shadow(24, 3, 5),
    pap(post, up, low, ell(-1, -127, 5.5, 4)),
    ws(C.wood, post), ws(C.woodD, bar(-2, -2, -4, -124, 3.4), 0.45),
    `<ellipse class="ws" cx="-1" cy="-127" rx="5.5" ry="4" fill="${C.woodD}"/>`,
    pen('M3 -52 C 4 -40 2 -28 3 -14', 0.35),
    wm(C.woodL, up), ws(C.wood, 'M-30 -103 L32 -103 L26 -95 L-30 -95Z', 0.45), ws('#ecdcc0', 'M-10 -117.6 L24 -118.6 L32 -110 L-10 -110Z', 0.6),
    wm(C.woodL, low), ws(C.wood, 'M31 -68 L-32 -68 L-25 -59 L31 -60Z', 0.45), ws('#ecdcc0', 'M27 -81.6 L4 -82 L4 -75 L27 -75Z', 0.6),
    pen(`${up} ${low}`, 0.45),
    pen('M-26 -108 C -12 -107 6 -109 20 -108 M26 -72 C 12 -73 -6 -71 -20 -72', 0.22),
    `<g fill="${C.woodDD}" opacity=".75"><circle cx="-1" cy="-112" r="1.5"/><circle cx="-1" cy="-102" r="1.5"/><circle cx="0" cy="-78" r="1.5"/><circle cx="0" cy="-66" r="1.5"/></g>`,
    tuft(-12, 1, 0.6), tuft(12, 1, 0.55), tuft(2, 2, 0.45),
    bud(-20, -8, 3.8, P.pink2, '#f6ead2'), `<path fill="none" stroke="${C.grass}" stroke-width="1.5" d="M-20 -5 q1 3 0 6"/>`,
    bud(22, -6, 3.4, '#fbf5e6', P.ochre),
  );
})();

export default [
  kussen, bloempot, bankje, vogelbad, paddenstoelen, lantaarn, slakkenhotel, vogelhuisje, kabouter, krabpaal,
  kruiwagen, slingers, vijvertje, wolmand, bijenhotel, windgong, zonnewijzer, schommel, picknick, kattenhuisje,
  barrel, table, sign,
];
