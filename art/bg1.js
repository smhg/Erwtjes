// Backgrounds, part 1: the clearing, the brook, the shelling table.
// Full paintings, 1280 x 800, opaque. Coordinates the game relies on are listed in dev/ART-GUIDE.md.
//
// Checking aid: add &marks to the contact sheet address to see the plots, object, cat, decoration and
// animal points and the keep-calm zones drawn over the painting. The bake never asks for it.
//   sh dev/shot.sh "dev/bake.html?mod=bg1&preview&marks&only=bg-plek" dev/shots/bg1-plek-marks.png 1340 900
import { sprite, P, rng } from './wc.js';

const MARKS = typeof location !== 'undefined' && new URLSearchParams(location.search).has('marks');
const r1 = (n) => Math.round(n * 10) / 10;
// Pencil line attributes. The .pen class sets stroke, width and opacity in CSS, so overrides must be styles.
const pen = (colour, opacity, width) => `class="pen" style="${colour ? `stroke:${colour};` : ''}${opacity != null ? `opacity:${opacity};` : ''}${width ? `stroke-width:${width};` : ''}"`;

// ---------- shared parts ----------

// Ragged page edge: everything in a background is cut to this, so about 14 px of bare paper stays around it.
const frame = (id, seed) => `<defs>
  <filter id="rag-${id}" x="-2%" y="-2%" width="104%" height="104%">
    <feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="3" seed="${seed}" result="n"/>
    <feDisplacementMap in="SourceGraphic" in2="n" scale="11" xChannelSelector="R" yChannelSelector="G"/>
    <feGaussianBlur stdDeviation="0.8"/>
  </filter>
  <mask id="frame-${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="1280" height="800">
    <rect x="15" y="15" width="1250" height="770" rx="6" fill="#fff" filter="url(#rag-${id})"/>
  </mask>
</defs>`;

const grad = (id, stops) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient>`;

const tuft = (x, y, s = 1) => `<path d="M${x} ${y} q${r1(-4 * s)} ${r1(-10 * s)} ${r1(-8 * s)} ${r1(-14 * s)} M${x} ${y} q0 ${r1(-12 * s)} ${r1(s)} ${r1(-19 * s)} M${x} ${y} q${r1(4 * s)} ${r1(-9 * s)} ${r1(9 * s)} ${r1(-12 * s)}"/>`;
const tufts = (list, col = '#7d9d5c', op = 0.8, sw = 2.2) =>
  `<g fill="none" stroke="${col}" stroke-width="${sw}" stroke-linecap="round" opacity="${op}">${list.map(([x, y, s]) => tuft(x, y, s || 1)).join('')}</g>`;

// Little meadow flowers: stems, washed heads, hearts.
const flowers = (pts, head, r, heart, hr, stem = 13) =>
  `<g fill="none" stroke="#7d9d5c" stroke-width="1.6" stroke-linecap="round">${pts.map(([x, y]) => `<path d="M${x} ${y} q1 ${r1(stem * 0.6)} 0 ${stem}"/>`).join('')}</g>`
  + `<g class="ws" fill="${head}">${pts.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>`
  + `<g fill="${heart}">${pts.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${hr}"/>`).join('')}</g>`;
const daisies = (pts) => flowers(pts, P.card, 6, '#e2b85a', 2.3, 14);
const pinks = (pts) => flowers(pts, P.pink2, 5, '#f6dcd6', 1.6, 13);
const blues = (pts) => flowers(pts, P.blue2, 4.2, '#f3e6b0', 1.3, 10);
const butters = (pts) => flowers(pts, '#ecd27c', 4.4, '#d9a842', 1.4, 11);

const mush = (x, y, s, cap = P.red) => `<g transform="translate(${x} ${y}) scale(${s})">
  <path class="pap" style="stroke-width:4" d="M-18 0 C -18 -21 18 -21 18 0 C 9 4 -9 4 -18 0Z M-5 -2 C -6 10 -8 17 -7 19 C -3 22 3 22 7 19 C 8 15 6 8 5 -2Z"/>
  <path class="ws" fill="#f3e6cf" d="M-5 -2 C -6 10 -8 17 -7 19 C -3 22 3 22 7 19 C 8 15 6 8 5 -2Z"/>
  <path class="ws" fill="${cap}" d="M-18 0 C -18 -21 18 -21 18 0 C 9 4 -9 4 -18 0Z"/>
  <g fill="#f8efdf"><circle cx="-8" cy="-7" r="2.6"/><circle cx="2" cy="-11" r="3"/><circle cx="10" cy="-5" r="2.2"/></g></g>`;

// One fern frond, growing up from 0,0 (about 104 long).
const FROND = `<g class="ws"><path d="M-1.6 0 L1.6 0 L.6 -104 L-.6 -104Z"/>${[[13, 18, 4.4], [12, 33, 4.2], [10.5, 48, 3.9], [8.5, 62, 3.5], [6.5, 75, 3], [4.5, 87, 2.4]]
  .map(([rx, y, ry]) => `<ellipse cx="${-rx}" cy="${-y}" rx="${rx}" ry="${ry}" transform="rotate(22 ${-rx} ${-y})"/><ellipse cx="${rx}" cy="${-y}" rx="${rx}" ry="${ry}" transform="rotate(-22 ${rx} ${-y})"/>`).join('')}<ellipse cx="0" cy="-100" rx="2.4" ry="5"/></g>`;
const frond = (x, y, rot, s, fill) => `<g fill="${fill}" transform="translate(${x} ${y}) rotate(${rot}) scale(${s})">${FROND}</g>`;

// Two pea leaves on a point (for twigs).
const lp = (x, y, rot, s, fill) => `<g fill="${fill}" transform="translate(${x} ${y}) rotate(${rot}) scale(${s})"><ellipse class="ws" cx="-11" cy="-7" rx="11" ry="7.5" transform="rotate(-25 -11 -7)"/><ellipse class="ws" cx="11" cy="-7" rx="11" ry="7.5" transform="rotate(25 11 -7)"/></g>`;

// A row of foliage dabs (circles) for a forest edge.
function dabRow(R, x0, x1, step, y, yj, r, rj) {
  let s = '';
  for (let x = x0; x <= x1; x += step * (0.85 + R() * 0.3)) s += `<circle cx="${r1(x)}" cy="${r1(y + (R() - 0.5) * yj)}" r="${r1(r + (R() - 0.5) * rj)}"/>`;
  return s;
}

function scatter(R, n, x0, x1, y0, y1, ok) {
  const out = [];
  let guard = 0;
  while (out.length < n && guard++ < n * 40) {
    const x = Math.round(x0 + R() * (x1 - x0)), y = Math.round(y0 + R() * (y1 - y0));
    if (ok(x, y)) out.push([x, y]);
  }
  return out;
}

// The soil bed: a long rounded heap from x0 to x1 around cy, a darker mound under every plot, stones along the front.
function bed(R, x0, x1, cy, ry, plots, py) {
  const e = 150, t = cy - ry, b = cy + ry;
  const d = `M${x0} ${cy} C ${x0} ${r1(cy - ry * 0.66)} ${x0 + e * 0.4} ${t + 3} ${x0 + e} ${t + 1} C ${x0 + e + 200} ${t - 3} ${x1 - e - 200} ${t - 3} ${x1 - e} ${t + 1}`
    + ` C ${x1 - e * 0.4} ${t + 3} ${x1} ${r1(cy - ry * 0.66)} ${x1} ${cy} C ${x1} ${r1(cy + ry * 0.7)} ${x1 - e * 0.4} ${b - 2} ${x1 - e} ${b}`
    + ` C ${x1 - e - 200} ${b + 4} ${x0 + e + 200} ${b + 4} ${x0 + e} ${b} C ${x0 + e * 0.4} ${b - 2} ${x0} ${r1(cy + ry * 0.7)} ${x0} ${cy}Z`;
  const edgeY = (x) => {
    const u = x < x0 + e ? (x0 + e - x) / e : x > x1 - e ? (x - (x1 - e)) / e : 0;
    return cy + ry * Math.pow(Math.max(0, 1 - u * u), 0.55) + (u ? 0 : 3);
  };
  let light = '', dark = '', shine = '';
  let i = 0;
  for (let x = x0 + 16; x <= x1 - 12; x += 43 + R() * 7, i++) {
    const y = edgeY(x) + 3 + (i % 2 ? -3 : 2) + (R() - 0.5) * 3;
    const rx = 19 + R() * 6, ryy = 10.5 + R() * 2.5;
    const el = `<ellipse cx="${r1(x)}" cy="${r1(y)}" rx="${r1(rx)}" ry="${r1(ryy)}"/>`;
    if (i % 2) dark += el; else light += el;
    shine += `<ellipse cx="${r1(x + 5)}" cy="${r1(y - 3.5)}" rx="${r1(rx * 0.45)}" ry="${r1(ryy * 0.32)}"/>`;
  }
  const specks = scatter(R, 70, x0 + 30, x1 - 30, t + 12, b - 8, () => true);
  return `<ellipse class="soft" cx="${(x0 + x1) / 2 + 6}" cy="${b + 12}" rx="${(x1 - x0) / 2 + 6}" ry="16" fill="#5f7f52" opacity=".32"/>
  <path class="pap" d="${d}"/>
  <path class="w" fill="${P.soil1}" d="${d}"/>
  <path class="w" fill="#a17c63" opacity=".5" d="M${x0 + 20} ${cy + 8} C ${x0 + 120} ${b - 6} ${x0 + 300} ${b - 2} ${(x0 + x1) / 2} ${b - 1} C ${x1 - 300} ${b - 2} ${x1 - 120} ${b - 6} ${x1 - 20} ${cy + 8} C ${x1 - 160} ${b - 22} ${x0 + 160} ${b - 22} ${x0 + 20} ${cy + 8}Z"/>
  <path class="w" fill="#c9a584" opacity=".45" d="M${x0 + 60} ${t + 16} C ${x0 + 260} ${t + 6} ${x1 - 260} ${t + 6} ${x1 - 60} ${t + 16} C ${x1 - 260} ${t + 20} ${x0 + 260} ${t + 20} ${x0 + 60} ${t + 16}Z"/>
  <g class="w" fill="${P.soil2}" opacity=".62">${plots.map((x) => `<ellipse cx="${x}" cy="${py + 2}" rx="61" ry="17"/>`).join('')}</g>
  <g class="ws" fill="#7d5c49" opacity=".35">${plots.map((x) => `<ellipse cx="${x - 6}" cy="${py + 6}" rx="34" ry="8"/>`).join('')}</g>
  <g fill="#7b5a47" opacity=".4">${specks.map(([x, y], k) => `<ellipse cx="${x}" cy="${y}" rx="${k % 3 ? 2.2 : 3.4}" ry="${k % 3 ? 1.5 : 2}"/>`).join('')}</g>
  <g fill="#d9bd9c" opacity=".55">${specks.map(([x, y], k) => (k % 4 ? '' : `<ellipse cx="${x + 14}" cy="${y - 3}" rx="3" ry="1.8"/>`)).join('')}</g>
  <g ${pen('#6f5646', 0.3)}>${plots.map((x) => `<path d="M${x - 48} ${py + 10} q24 7 50 5 M${x + 8} ${py - 9} q20 -4 38 1"/>`).join('')}</g>
  <g class="ws" fill="${P.stone1}">${light}</g>
  <g class="ws" fill="${P.stone2}">${dark}</g>
  <g fill="#f3ebdb" opacity=".55">${shine}</g>`;
}

// Checking marks (only with &marks).
function marks(o) {
  if (!MARKS) return '';
  const cross = (x, y, c) => `<circle cx="${x}" cy="${y}" r="6" fill="none" stroke="${c}" stroke-width="2"/><path d="M${x - 11} ${y} h22 M${x} ${y - 11} v22" stroke="${c}" stroke-width="1.2"/>`;
  const box = (x, y, w, h, ax, ay, c) => `<rect x="${x - ax}" y="${y - ay}" width="${w}" height="${h}" fill="none" stroke="${c}" stroke-width="1.2" stroke-dasharray="6 5"/>` + cross(x, y, c);
  let s = '';
  for (const [x, y] of o.plots || []) s += box(x, y, 150, 250, 75, 232, '#c22') + `<path d="M${x - 65} ${y} h130" stroke="#c22" stroke-width="3"/>`;
  for (const [x, y, w, h, ax, ay] of o.objects || []) s += box(x, y, w, h, ax, ay, '#16c');
  for (const [x, y] of o.deco || []) s += box(x, y, 130, 150, 65, 140, '#a3c');
  for (const [x, y] of o.cats || []) s += box(x, y, 180, 200, 90, 190, '#e70');
  for (const [x, y] of o.ground || []) s += box(x, y, 100, 80, 50, 72, '#084');
  for (const [x, y] of o.air || []) s += cross(x, y, '#084');
  for (const [x, y] of o.tree || []) s += box(x, y, 80, 90, 40, 82, '#084');
  for (const [x, y, w, h] of o.calm || []) s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#fff" fill-opacity=".12" stroke="#222" stroke-width="1.5" stroke-dasharray="3 4"/>`;
  return s;
}
const CALM = [[0, 0, 1280, 110], [400, 695, 480, 105]];

// ---------- bg-plek: the clearing ----------

function plek() {
  const R = rng(1107);
  const plots = [265, 415, 565, 715, 865, 1015], py = 560;
  const inBed = (x, y) => x > 160 && x < 1120 && y > 505 && y < 626;
  const open = (x, y) => !inBed(x, y) && !(x > 385 && x < 895 && y > 688) && !(x < 100 && y < 615) && !(x > 560 && x < 700 && y > 618 && y < 705)
    && !(x > 1215 && y < 470);
  const grassBack = scatter(R, 19, 30, 1250, 392, 500, open).map(([x, y]) => [x, y, r1(0.55 + (y - 380) / 300)]);
  const grassFront = scatter(R, 17, 24, 1256, 630, 790, open).map(([x, y]) => [x, y, r1(0.95 + (y - 630) / 400)]);

  return `${frame('plek', 4)}<defs>
    ${grad('plek-sky', [[0, P.sky1], [0.6, P.sky2], [1, P.sky3]])}
    ${grad('plek-ground', [[0, P.meadow1], [0.45, P.meadow2], [1, P.meadow3]])}
  </defs>
  <g mask="url(#frame-plek)">

  <!-- sky -->
  <path class="xl" fill="url(#plek-sky)" d="M18 24 C 220 14 420 24 640 19 C 860 13 1080 24 1262 19 L1264 384 L16 384Z"/>
  <g class="xl" fill="#9cc3d2" opacity=".2"><ellipse cx="360" cy="70" rx="250" ry="44"/><ellipse cx="960" cy="100" rx="230" ry="46"/></g>
  <ellipse class="xl" cx="700" cy="318" rx="560" ry="62" fill="#f4ecd0" opacity=".55"/>
  <g class="soft" fill="#f9f2e3" opacity=".95">
    <ellipse cx="420" cy="176" rx="82" ry="20"/><ellipse cx="386" cy="160" rx="42" ry="19"/><ellipse cx="452" cy="156" rx="36" ry="17"/>
    <ellipse cx="968" cy="206" rx="64" ry="15"/><ellipse cx="992" cy="193" rx="32" ry="14"/>
    <ellipse cx="690" cy="150" rx="50" ry="12"/><ellipse cx="716" cy="141" rx="24" ry="10"/>
    <ellipse cx="236" cy="226" rx="40" ry="9"/><ellipse cx="800" cy="238" rx="44" ry="9"/>
  </g>
  <g class="softS" fill="#c5d8d8" opacity=".4"><ellipse cx="424" cy="190" rx="60" ry="6"/><ellipse cx="970" cy="217" rx="46" ry="5"/></g>

  <!-- far hills, forest edge -->
  <path class="xl" fill="#c6d9d8" opacity=".75" d="M16 296 C 110 252 230 244 350 272 C 450 246 560 232 680 262 C 790 236 920 230 1030 262 C 1120 242 1200 246 1264 264 L1264 372 L16 372Z"/>
  <g class="wl" fill="${P.far1}" opacity=".9">${dabRow(R, 34, 1250, 66, 292, 20, 47, 10)}<rect x="20" y="300" width="1240" height="66"/></g>
  <g class="w" fill="${P.fir}" opacity=".85"><path d="M286 358 L310 262 L334 358Z"/><path d="M1012 358 L1038 250 L1064 358Z"/><path d="M150 358 L168 290 L188 358Z"/></g>
  <g class="w" fill="#93b5a4" opacity=".8"><path d="M612 358 L632 288 L652 358Z"/><path d="M482 358 L498 302 L516 358Z"/><path d="M824 358 L842 296 L862 358Z"/><path d="M1120 358 L1136 300 L1154 358Z"/></g>
  <g class="wl" fill="${P.far2}" opacity=".92">
    <circle cx="96" cy="332" r="34"/><circle cx="214" cy="328" r="36"/><circle cx="352" cy="338" r="30"/><circle cx="420" cy="330" r="34"/><circle cx="556" cy="340" r="27"/>
    <circle cx="700" cy="336" r="31"/><circle cx="772" cy="342" r="24"/><circle cx="902" cy="332" r="34"/><circle cx="972" cy="340" r="27"/>
    <circle cx="1090" cy="330" r="34"/><circle cx="1180" cy="338" r="30"/>
    <rect x="20" y="342" width="1240" height="34"/>
  </g>
  <g class="wl" fill="#86ad88" opacity=".4"><ellipse cx="200" cy="344" rx="30" ry="16"/><ellipse cx="410" cy="346" rx="28" ry="14"/><ellipse cx="690" cy="350" rx="26" ry="13"/><ellipse cx="892" cy="346" rx="28" ry="15"/><ellipse cx="1082" cy="346" rx="28" ry="14"/></g>
  <g class="wl" fill="#cfe0bb" opacity=".55"><ellipse cx="232" cy="312" rx="20" ry="10"/><ellipse cx="436" cy="314" rx="18" ry="9"/><ellipse cx="716" cy="320" rx="17" ry="9"/><ellipse cx="918" cy="314" rx="19" ry="10"/><ellipse cx="1106" cy="314" rx="18" ry="9"/></g>
  <g ${pen('#8a7460', 0.45)}>
    <path d="M214 350 L214 374"/><path d="M420 350 L421 374"/><path d="M700 352 L700 374"/><path d="M902 350 L903 374"/><path d="M1090 350 L1090 374"/><path d="M96 352 L97 374"/>
  </g>

  <!-- meadow -->
  <path class="xl" fill="url(#plek-ground)" d="M16 364 C 200 350 400 362 640 356 C 880 350 1080 362 1264 358 L1266 788 L14 788Z"/>
  <ellipse class="xl" cx="640" cy="585" rx="470" ry="112" fill="#e9e6b4" opacity=".55"/>
  <ellipse class="xl" cx="90" cy="772" rx="290" ry="84" fill="${P.shade}" opacity=".42"/>
  <ellipse class="xl" cx="1200" cy="776" rx="260" ry="78" fill="${P.shade}" opacity=".42"/>
  <ellipse class="xl" cx="640" cy="404" rx="380" ry="24" fill="#a9c387" opacity=".4"/>
  <ellipse class="xl" cx="70" cy="520" rx="130" ry="120" fill="#8eae6c" opacity=".32"/>
  <ellipse class="xl" cx="1230" cy="470" rx="110" ry="80" fill="#8eae6c" opacity=".26"/>
  <g class="wl" fill="#8eae6c" opacity=".3">
    <ellipse cx="460" cy="672" rx="120" ry="24"/><ellipse cx="1010" cy="650" rx="96" ry="20"/><ellipse cx="170" cy="470" rx="110" ry="22"/>
    <ellipse cx="1090" cy="462" rx="100" ry="20"/><ellipse cx="800" cy="664" rx="110" ry="20"/><ellipse cx="640" cy="456" rx="150" ry="16"/>
    <ellipse cx="330" cy="430" rx="90" ry="14"/><ellipse cx="930" cy="432" rx="100" ry="14"/>
  </g>
  <g class="wl" fill="#e6cf8e" opacity=".3"><ellipse cx="960" cy="712" rx="120" ry="38"/><ellipse cx="540" cy="436" rx="130" ry="16"/><ellipse cx="300" cy="690" rx="110" ry="30"/><ellipse cx="1150" cy="560" rx="80" ry="26"/></g>
  <g class="wl" fill="#f1ecc4" opacity=".4"><ellipse cx="760" cy="470" rx="150" ry="18"/><ellipse cx="640" cy="748" rx="210" ry="26"/></g>
  <!-- distant grass ticks along the wood -->
  ${tufts(scatter(R, 20, 30, 1250, 370, 386, () => true).map(([x, y]) => [x, y, 0.36]), '#86a871', 0.45, 1.3)}

  <!-- worn path from the bed towards the reader -->
  <path class="xl" fill="#e8dcae" opacity=".42" d="M560 620 C 600 612 690 612 720 622 C 730 660 730 700 760 790 L520 790 C 548 720 552 660 560 620Z"/>

  <!-- back birches (right) -->
  <ellipse class="soft" cx="1226" cy="456" rx="46" ry="7" fill="#5f7f52" opacity=".3"/>
  <path class="pap" d="M1196 448 C 1198 380 1192 300 1186 168 L1198 168 C 1202 300 1208 380 1210 448Z"/>
  <path class="w" fill="#ece3d0" d="M1196 448 C 1198 380 1192 300 1186 168 L1198 168 C 1202 300 1208 380 1210 448 C 1206 452 1200 452 1196 448Z"/>
  <path class="pap" d="M1224 456 C 1228 380 1228 300 1230 150 L1254 150 C 1254 300 1256 380 1260 456Z"/>
  <path class="w" fill="#f0e7d4" d="M1224 456 C 1228 380 1228 300 1230 150 L1254 150 C 1254 300 1256 380 1260 456 C 1248 462 1234 462 1224 456Z"/>
  <path class="w" fill="#b9c4c8" opacity=".5" d="M1230 150 L1238 150 C 1236 300 1236 380 1236 458 L1224 456 C 1228 380 1228 300 1230 150Z"/>
  <g class="ws" fill="#7f776d" opacity=".75">
    <path d="M1232 250 q8 -3 14 1 q-7 4 -14 -1Z"/><path d="M1240 306 q8 -3 14 1 q-7 4 -14 -1Z"/><path d="M1230 352 q10 -3 16 1 q-8 4 -16 -1Z"/>
    <path d="M1240 398 q9 -3 16 1 q-8 4 -16 -1Z"/><path d="M1228 432 q10 -3 18 1 q-9 5 -18 -1Z"/><path d="M1234 200 q7 -3 12 1 q-6 4 -12 -1Z"/>
    <path d="M1190 250 q5 -2 9 1 q-5 3 -9 -1Z"/><path d="M1194 330 q6 -2 10 1 q-5 3 -10 -1Z"/><path d="M1197 400 q6 -2 10 1 q-5 3 -10 -1Z"/>
  </g>
  <g ${pen(null, 0.4)}><path d="M1238 236 C 1220 220 1206 206 1190 200"/><path d="M1246 214 C 1256 200 1262 190 1268 176"/><path d="M1192 226 C 1180 214 1168 208 1156 206"/></g>
  <g class="ws" fill="#93b27a" opacity=".7"><ellipse cx="1204" cy="450" rx="14" ry="5"/><ellipse cx="1242" cy="458" rx="24" ry="6"/></g>
  ${tufts([[1190, 452, 0.7], [1216, 456, 0.6], [1228, 462, 0.75], [1258, 460, 0.7]])}
  <g class="wl" fill="${P.leaf3}" opacity=".95">
    <circle cx="1172" cy="104" r="80"/><circle cx="1250" cy="176" r="70"/><circle cx="1092" cy="74" r="54"/><circle cx="1240" cy="52" r="66"/>
    <circle cx="1062" cy="128" r="24"/><circle cx="1150" cy="196" r="30"/>
  </g>
  <g class="wl" fill="#84a868" opacity=".5"><ellipse cx="1206" cy="156" rx="54" ry="34"/><ellipse cx="1124" cy="84" rx="40" ry="26"/><ellipse cx="1252" cy="226" rx="34" ry="20"/></g>
  <g class="wl" fill="#d5e0a2" opacity=".75"><ellipse cx="1130" cy="126" rx="28" ry="15"/><ellipse cx="1196" cy="48" rx="30" ry="15"/><ellipse cx="1240" cy="112" rx="22" ry="13"/></g>

  <!-- big tree (left); a rain barrel will stand beside it -->
  <ellipse class="soft" cx="70" cy="606" rx="100" ry="15" fill="#5f7f52" opacity=".38"/>
  <path class="w" fill="${P.wood1}" d="M56 292 C 84 301 104 302 120 300 C 148 297 178 288 206 266 C 212 260 222 266 216 275 C 192 302 160 314 130 320 C 104 325 82 332 56 340Z"/>
  <path class="ws" fill="#93806c" opacity=".45" d="M62 326 C 92 322 124 316 150 306 C 178 296 200 282 214 268 C 196 300 160 314 130 320 C 104 325 82 332 58 340Z"/>
  <path class="ws" fill="${P.wood1}" d="M160 294 C 166 276 176 262 190 250 L196 255 C 184 266 176 280 172 296Z"/>
  <path class="w" fill="${P.wood1}" d="M-16 606 C 4 562 12 500 14 430 C 16 350 12 270 18 150 L74 150 C 68 260 70 340 70 420 C 70 500 78 560 96 600 C 62 614 10 614 -16 606Z"/>
  <path class="w" fill="#93806c" opacity=".45" d="M18 160 C 14 280 18 400 14 500 C 12 556 4 590 -10 604 C 6 610 22 612 36 610 C 34 520 36 380 40 160Z"/>
  <path class="ws" fill="#cdb79d" opacity=".5" d="M60 170 C 58 260 60 350 62 430 C 62 480 66 530 76 566 C 70 500 68 380 70 170Z"/>
  <ellipse class="ws" cx="42" cy="396" rx="9" ry="13" fill="#7c6858"/>
  <g class="ws" fill="#93b27a" opacity=".7"><ellipse cx="30" cy="592" rx="30" ry="9"/><ellipse cx="78" cy="598" rx="16" ry="6"/><ellipse cx="22" cy="540" rx="9" ry="20"/></g>
  <g ${pen(null, 0.45)}>
    <path d="M28 220 C 26 260 30 300 27 340"/><path d="M54 250 C 56 290 52 320 55 360"/><path d="M30 470 C 28 510 26 550 16 596"/>
    <path d="M58 470 C 60 520 66 560 80 596"/><path d="M44 500 C 44 540 46 570 48 604"/><path d="M84 312 C 110 310 136 304 160 294"/><path d="M176 286 C 190 278 200 270 208 260"/>
  </g>
  <g class="wl" fill="${P.leaf1}" opacity=".95">
    <circle cx="44" cy="112" r="88"/><circle cx="146" cy="80" r="76"/><circle cx="234" cy="128" r="62"/><circle cx="116" cy="176" r="66"/><circle cx="24" cy="218" r="54"/>
    <circle cx="278" cy="172" r="26"/><circle cx="214" cy="206" r="34"/><circle cx="246" cy="232" r="22"/><circle cx="222" cy="258" r="19"/><circle cx="196" cy="244" r="15"/>
  </g>
  <g class="wl" fill="${P.leaf2}" opacity=".5">
    <ellipse cx="60" cy="166" rx="58" ry="38"/><ellipse cx="182" cy="168" rx="50" ry="32"/><ellipse cx="120" cy="84" rx="46" ry="30"/><ellipse cx="26" cy="240" rx="38" ry="24"/>
  </g>
  <g class="wl" fill="${P.leafHi}" opacity=".75">
    <ellipse cx="206" cy="84" rx="30" ry="18"/><ellipse cx="78" cy="54" rx="30" ry="16"/><ellipse cx="252" cy="138" rx="22" ry="14"/><ellipse cx="142" cy="138" rx="26" ry="14"/><ellipse cx="238" cy="212" rx="16" ry="9"/>
  </g>

  <!-- a wild rose bush at the edge of the wood -->
  <ellipse class="soft" cx="150" cy="398" rx="56" ry="7" fill="#5f7f52" opacity=".3"/>
  <g class="wl" fill="#8fb07a" opacity=".95"><circle cx="128" cy="372" r="27"/><circle cx="164" cy="378" r="22"/><circle cx="190" cy="388" r="13"/></g>
  <g class="wl" fill="${P.leaf2}" opacity=".4"><ellipse cx="124" cy="384" rx="22" ry="11"/></g>
  <g class="wl" fill="${P.leafHi}" opacity=".6"><ellipse cx="146" cy="360" rx="16" ry="8"/></g>
  <g class="ws" fill="${P.pink2}"><circle cx="116" cy="366" r="3.200"/><circle cx="140" cy="378" r="3.600"/><circle cx="166" cy="368" r="3.200"/><circle cx="180" cy="386" r="2.800"/><circle cx="134" cy="354" r="2.800"/><circle cx="154" cy="390" r="2.800"/></g>

  <!-- flowers and grass behind the bed -->
  ${tufts(grassBack)}
  ${blues([[152, 462], [166, 470], [144, 474], [158, 480], [548, 478], [560, 486], [538, 488], [1100, 496], [1112, 488], [1090, 486]])}
  ${pinks([[352, 452], [366, 462], [342, 464], [1040, 446], [1056, 456], [1030, 458], [742, 470], [756, 478]])}
  ${daisies([[730, 436], [712, 444], [742, 448], [530, 446], [516, 454], [940, 470], [956, 478], [196, 498], [210, 490]])}
  ${butters([[330, 480], [342, 472], [896, 446], [908, 454], [634, 474], [646, 482], [1232, 520], [1222, 530], [1244, 532]])}
  <!-- tall grasses with seed heads at the sides -->
  <g ${pen('#8f9c62', 0.7, 1.3)}><path d="M112 500 q-2 -24 -10 -44"/><path d="M120 502 q2 -26 10 -40"/><path d="M128 500 q6 -18 18 -30"/><path d="M1126 520 q-2 -24 -9 -42"/><path d="M1134 522 q3 -24 12 -36"/><path d="M1246 566 q-2 -22 -8 -38"/><path d="M1254 568 q3 -20 6 -34"/></g>
  <g class="ws" fill="#d9c58c" opacity=".9"><ellipse cx="101" cy="452" rx="2.600" ry="6" transform="rotate(-18 101 452)"/><ellipse cx="131" cy="458" rx="2.600" ry="6" transform="rotate(20 131 458)"/><ellipse cx="147" cy="467" rx="2.400" ry="5.500" transform="rotate(40 147 467)"/><ellipse cx="1116" cy="474" rx="2.600" ry="6" transform="rotate(-18 1116 474)"/><ellipse cx="1147" cy="483" rx="2.600" ry="6" transform="rotate(26 1147 483)"/><ellipse cx="1237" cy="524" rx="2.600" ry="6" transform="rotate(-16 1237 524)"/><ellipse cx="1261" cy="530" rx="2.400" ry="5.500" transform="rotate(10 1261 530)"/></g>

  <!-- the pea bed -->
  ${bed(R, 176, 1104, 562, 42, plots, py)}
  ${tufts([[190, 548, 0.8], [338, 524, 0.7], [492, 522, 0.7], [640, 521, 0.7], [790, 522, 0.7], [944, 524, 0.7], [1094, 552, 0.8], [176, 588, 0.9], [1108, 590, 0.9]])}

  <!-- stepping stones -->
  <g class="soft" fill="#5f7f52" opacity=".25"><ellipse cx="652" cy="645" rx="30" ry="6"/><ellipse cx="608" cy="668" rx="34" ry="7"/><ellipse cx="656" cy="692" rx="38" ry="7"/></g>
  <g class="w" fill="#d5cab7"><ellipse cx="650" cy="639" rx="28" ry="8.500"/><ellipse cx="606" cy="661" rx="33" ry="10"/><ellipse cx="653" cy="684" rx="38" ry="11"/></g>
  <g fill="#f3ebdb" opacity=".5"><ellipse cx="658" cy="636" rx="13" ry="3"/><ellipse cx="616" cy="657" rx="15" ry="3.500"/><ellipse cx="664" cy="680" rx="17" ry="3.500"/></g>

  <!-- foreground -->
  ${mush(54, 652, 1.25)}${mush(86, 676, 0.85)}${mush(28, 678, 0.7)}
  ${frond(40, 796, 14, 1.15, '#7a9b5d')}${frond(30, 796, -10, 0.95, '#7a9b5d')}${frond(56, 798, 40, 1.0, '#89a867')}${frond(22, 798, -30, 0.7, '#89a867')}
  ${frond(1232, 792, -34, 1.25, '#7a9b5d')}${frond(1242, 792, -8, 1.1, '#7a9b5d')}${frond(1250, 792, 20, 0.9, '#7a9b5d')}${frond(1222, 794, -58, 1.0, '#89a867')}
  ${tufts(grassFront)}
  ${daisies([[332, 648], [350, 660], [316, 664], [1238, 668], [1222, 682], [108, 742]])}
  ${pinks([[960, 668], [976, 682], [1176, 640], [470, 646], [72, 752]])}
  ${blues([[520, 668], [534, 678], [508, 680], [742, 650], [756, 658], [1060, 716], [1048, 726]])}
  ${butters([[900, 700], [914, 690], [370, 742], [356, 752], [820, 640]])}
  <!-- clover and fallen leaves -->
  <g class="ws" fill="#8fb36b" opacity=".8">${[[430, 668], [770, 676], [1090, 668], [246, 632], [900, 652], [352, 770]].map(([x, y]) => `<circle cx="${x - 4}" cy="${y}" r="3.6"/><circle cx="${x + 4}" cy="${y}" r="3.6"/><circle cx="${x}" cy="${y - 5}" r="3.6"/>`).join('')}</g>
  <g class="ws" fill="${P.ochre2}" opacity=".8"><ellipse cx="1150" cy="512" rx="7" ry="3.500" transform="rotate(-20 1150 512)"/><ellipse cx="1246" cy="596" rx="7" ry="3.500" transform="rotate(30 1246 596)"/><ellipse cx="120" cy="632" rx="7" ry="3.500" transform="rotate(15 120 632)"/></g>

  ${marks({ plots: plots.map((x) => [x, py]), objects: [[95, 585, 110, 150, 55, 142], [215, 775, 200, 140, 100, 132], [1205, 610, 100, 150, 50, 142]],
    deco: [[450, 400], [1160, 455], [935, 755], [250, 405]], cats: [[1125, 750], [640, 405], [840, 405]],
    air: [[330, 250], [900, 230]], ground: [[380, 700], [1010, 640], [160, 660]], tree: [[120, 300]], calm: CALM })}
  </g>`;
}

// ---------- bg-beek: the brook ----------

function beek() {
  const R = rng(2203);
  const plots = [420, 570, 720, 870], py = 520;
  const inBed = (x, y) => x > 320 && x < 970 && y > 466 && y < 590;
  const open = (x, y) => !inBed(x, y) && !(x < 125 && y < 480) && y < 668;
  const grassBack = scatter(R, 15, 130, 1250, 362, 462, open).map(([x, y]) => [x, y, r1(0.55 + (y - 350) / 300)]);
  const grassFront = scatter(R, 13, 24, 1256, 586, 640, open).map(([x, y]) => [x, y, r1(0.9 + (y - 590) / 300)]);
  const EDGE = 'M14 684 C 120 668 220 680 340 672 C 460 662 560 668 680 664 C 800 660 900 680 1010 676 C 1100 672 1190 676 1266 672';

  // willow strands: [x, top, end]
  const back = [], front = [];
  for (let x = 12; x < 388; x += 8 + R() * 6) {
    const top = 150 - 60 * Math.sin((x / 388) * Math.PI) + R() * 40;
    let end;
    if (x < 104) end = 320 + R() * 90;
    else if (x < 206) end = 214 + R() * 26;
    else end = 396 - (x - 206) * 0.5 + (R() - 0.5) * 56;
    (x < 104 && R() < 0.6 ? back : front).push([r1(x), r1(top), r1(end), R()]);
  }
  const strandPath = ([x, top, end, k]) => {
    const L = end - top, sway = (k - 0.5) * 16 + (x - 190) * 0.035;
    return `M${x} ${top} C ${r1(x + sway * 0.2)} ${r1(top + L * 0.35)} ${r1(x + sway)} ${r1(top + L * 0.7)} ${r1(x + sway * 1.15)} ${end}`;
  };
  const strands = (list) => {
    const cols = ['#c0d698', '#abca8a', '#d2e2a6'];
    return `<g class="ws" fill="none" stroke="#b7cf90" stroke-width="2.6" stroke-linecap="round" opacity=".7">${list.map((s) => `<path d="${strandPath(s)}"/>`).join('')}</g>`
      + cols.map((c, i) => `<g class="ws" fill="none" stroke="${c}" stroke-width="5.5" stroke-linecap="round" stroke-dasharray="9 6">${list.filter((s, j) => j % 3 === i).map((s) => `<path d="${strandPath(s)}" stroke-dashoffset="${r1(s[3] * 15)}"/>`).join('')}</g>`).join('');
  };

  const pad = (x, y, rx, ry, rot, fill = '#8fba8a') => {
    const a = 0.5;
    return `<g transform="translate(${x} ${y}) rotate(${rot})"><path class="ws" fill="${fill}" d="M${rx} 0 A${rx} ${ry} 0 1 1 ${r1(rx * Math.cos(a))} ${r1(-ry * Math.sin(a))} L0 0Z"/>`
      + `<path ${pen('#5f8560', 0.4, 1)} d="M0 0 L${-rx * 0.8} ${-ry * 0.3} M0 0 L${-rx * 0.7} ${ry * 0.5} M0 0 L${rx * 0.1} ${ry * 0.85} M0 0 L${-rx * 0.2} ${-ry * 0.85}"/></g>`;
  };
  const lily = (x, y, s, col = '#f6e6e4') => `<g transform="translate(${x} ${y}) scale(${s})"><g class="ws" fill="${col}">${[-66, -34, 0, 34, 66].map((a) => `<path d="M0 0 C -5 -6 -4 -14 0 -18 C 4 -14 5 -6 0 0Z" transform="rotate(${a})"/>`).join('')}</g>`
    + `<g class="ws" fill="#fbf3ea">${[-18, 18].map((a) => `<path d="M0 1 C -4 -4 -3 -10 0 -13 C 3 -10 4 -4 0 1Z" transform="rotate(${a})"/>`).join('')}</g><circle cx="0" cy="-3" r="2.6" fill="#e6bd5a"/></g>`;
  const reed = (x, y, h, lean, col) => `<path d="M${x} ${y} C ${r1(x + lean * 0.2)} ${r1(y - h * 0.5)} ${r1(x + lean * 0.7)} ${r1(y - h * 0.82)} ${r1(x + lean)} ${r1(y - h)}" stroke="${col}"/>`;
  const reeds = (x, y, n, h, seed) => {
    const Q = rng(seed);
    let blades = '', tails = '';
    for (let i = 0; i < n; i++) {
      const bx = x + (i - n / 2) * 7 + Q() * 4, hh = h * (0.6 + Q() * 0.45), lean = (i - n / 2) * 5 + (Q() - 0.5) * 12;
      blades += reed(r1(bx), y, r1(hh), r1(lean), i % 2 ? '#86ab76' : '#9cbd84');
      if (i % 3 === 1) tails += `<rect x="${r1(bx + lean - 3.5)}" y="${r1(y - hh - 4)}" width="7" height="22" rx="3.5" transform="rotate(${r1(lean * 0.25)} ${r1(bx + lean)} ${r1(y - hh + 8)})"/>`;
    }
    return `<g class="ws" fill="none" stroke-width="4" stroke-linecap="round">${blades}</g><g class="ws" fill="#94705a">${tails}</g>`;
  };
  const ripple = (x, y, w) => `<path d="M${x - w} ${y} q${r1(w / 2)} ${r1(-w * 0.16)} ${w} 0 q${r1(w / 2)} ${r1(w * 0.16)} ${w} 0"/>`;
  const ring = (x, y, rx, ry) => `<path d="M${x - rx} ${y} A${rx} ${ry} 0 0 0 ${x + rx} ${y}"/>`;
  const pebbles = scatter(R, 70, 24, 1256, 688, 784, (x, y) => !(x > 390 && x < 890 && y > 700) && !(x > 1100 && x < 1260));

  return `${frame('beek', 9)}<defs>
    ${grad('beek-sky', [[0, '#a6cbd9'], [0.6, '#cbe0de'], [1, '#e8ead4']])}
    ${grad('beek-ground', [[0, '#cfe0b2'], [0.45, '#b3d09c'], [1, '#98be8a']])}
    ${grad('beek-water', [[0, '#a9d2d6'], [0.35, '#bcdde0'], [1, '#a3cdd8']])}
  </defs>
  <g mask="url(#frame-beek)">

  <!-- sky -->
  <path class="xl" fill="url(#beek-sky)" d="M18 22 C 220 16 420 26 640 18 C 860 14 1080 26 1262 20 L1264 360 L16 360Z"/>
  <g class="xl" fill="#98c1d2" opacity=".2"><ellipse cx="900" cy="70" rx="280" ry="46"/><ellipse cx="480" cy="110" rx="220" ry="40"/></g>
  <ellipse class="xl" cx="660" cy="290" rx="560" ry="56" fill="#f1eed6" opacity=".5"/>
  <g class="soft" fill="#f9f2e3" opacity=".95">
    <ellipse cx="560" cy="150" rx="76" ry="18"/><ellipse cx="530" cy="136" rx="38" ry="17"/><ellipse cx="592" cy="132" rx="32" ry="15"/>
    <ellipse cx="1060" cy="172" rx="66" ry="15"/><ellipse cx="1086" cy="160" rx="32" ry="13"/><ellipse cx="820" cy="206" rx="46" ry="10"/>
  </g>

  <!-- forest behind: misty hills, tall trees, birch stems -->
  <path class="xl" fill="#c3d8da" opacity=".75" d="M16 262 C 130 226 250 216 370 246 C 470 214 590 208 700 238 C 810 210 940 206 1050 236 C 1140 216 1210 220 1264 238 L1264 350 L16 350Z"/>
  <g class="wl" fill="#b2cfcb" opacity=".92">${dabRow(R, 34, 1250, 62, 262, 26, 50, 12)}<rect x="20" y="272" width="1240" height="70"/></g>
  <g class="w" fill="#7fa99c" opacity=".85"><path d="M452 336 L478 226 L504 336Z"/><path d="M1096 336 L1120 236 L1146 336Z"/><path d="M768 336 L788 256 L808 336Z"/></g>
  <g class="w" fill="#8fb4a6" opacity=".8"><path d="M604 336 L622 268 L642 336Z"/><path d="M930 336 L948 264 L968 336Z"/><path d="M1206 336 L1222 276 L1240 336Z"/></g>
  <g class="wl" fill="#98c0a4" opacity=".94">
    <circle cx="420" cy="308" r="36"/><circle cx="540" cy="316" r="32"/><circle cx="690" cy="306" r="38"/><circle cx="846" cy="314" r="34"/><circle cx="1000" cy="306" r="38"/>
    <circle cx="1070" cy="318" r="28"/><circle cx="1180" cy="308" r="36"/><circle cx="596" cy="322" r="24"/><circle cx="900" cy="322" r="26"/><circle cx="760" cy="322" r="24"/>
    <rect x="20" y="320" width="1240" height="32"/>
  </g>
  <g class="wl" fill="#7faa8c" opacity=".4"><ellipse cx="410" cy="324" rx="30" ry="15"/><ellipse cx="684" cy="324" rx="32" ry="15"/><ellipse cx="994" cy="324" rx="32" ry="15"/><ellipse cx="1172" cy="326" rx="28" ry="14"/></g>
  <g class="wl" fill="#cfe2c4" opacity=".55"><ellipse cx="440" cy="290" rx="20" ry="10"/><ellipse cx="708" cy="288" rx="20" ry="10"/><ellipse cx="1018" cy="288" rx="20" ry="10"/><ellipse cx="1196" cy="292" rx="18" ry="9"/></g>
  <g ${pen('#8a7460', 0.45)}><path d="M420 326 L420 348"/><path d="M690 326 L691 348"/><path d="M1000 326 L1000 348"/><path d="M1180 326 L1181 348"/></g>

  <!-- bank -->
  <path class="xl" fill="url(#beek-ground)" d="M16 340 C 200 328 400 340 640 334 C 880 328 1080 340 1264 336 L1266 720 L14 720Z"/>
  <ellipse class="xl" cx="660" cy="540" rx="430" ry="100" fill="#e4e8ba" opacity=".5"/>
  <ellipse class="xl" cx="640" cy="378" rx="400" ry="22" fill="#9dc390" opacity=".4"/>
  <ellipse class="xl" cx="120" cy="470" rx="230" ry="150" fill="#86b081" opacity=".34"/>
  <ellipse class="xl" cx="1220" cy="520" rx="130" ry="130" fill="#86b081" opacity=".24"/>
  <g class="wl" fill="#84b07e" opacity=".3">
    <ellipse cx="260" cy="636" rx="130" ry="22"/><ellipse cx="640" cy="640" rx="170" ry="18"/><ellipse cx="1010" cy="626" rx="110" ry="20"/>
    <ellipse cx="240" cy="420" rx="110" ry="18"/><ellipse cx="1060" cy="420" rx="120" ry="16"/><ellipse cx="660" cy="420" rx="160" ry="14"/>
  </g>
  <g class="wl" fill="#eadf9c" opacity=".28"><ellipse cx="520" cy="610" rx="130" ry="22"/><ellipse cx="1110" cy="560" rx="90" ry="30"/><ellipse cx="800" cy="400" rx="130" ry="14"/></g>
  ${tufts(scatter(R, 20, 30, 1250, 348, 362, () => true).map(([x, y]) => [x, y, 0.36]), '#7fa672', 0.45, 1.3)}

  <!-- weeping willow (left) -->
  ${strands(back)}
  <ellipse class="soft" cx="54" cy="460" rx="92" ry="12" fill="#4f7755" opacity=".36"/>
  <path class="w" fill="#ab9c84" d="M62 292 C 94 296 124 288 150 280 C 188 268 220 238 242 194 C 246 184 260 190 256 202 C 238 250 200 288 158 302 C 128 312 100 322 66 346Z"/>
  <path class="ws" fill="#8b7c68" opacity=".45" d="M68 332 C 100 314 130 306 156 298 C 200 284 236 248 254 204 C 238 250 200 288 158 302 C 128 312 100 322 66 346Z"/>
  <path class="w" fill="#ab9c84" d="M-8 458 C 10 440 16 404 18 366 C 20 328 24 290 36 250 C 44 222 50 196 52 150 L88 150 C 86 200 80 232 74 262 C 70 290 72 328 72 374 C 74 412 82 442 96 458 C 66 468 20 468 -8 458Z"/>
  <path class="w" fill="#8b7c68" opacity=".45" d="M52 160 C 50 200 44 226 36 254 C 24 292 20 330 18 368 C 16 406 10 440 -6 456 C 8 462 22 464 34 464 C 34 412 36 338 48 270 C 56 230 62 200 64 160Z"/>
  <path class="ws" fill="#cdbfa4" opacity=".5" d="M78 170 C 76 210 70 240 66 270 C 62 310 64 356 66 394 C 68 356 68 310 72 276 C 78 240 84 210 84 170Z"/>
  <ellipse class="ws" cx="44" cy="384" rx="8" ry="12" fill="#77695a"/>
  <g class="ws" fill="#8fb685" opacity=".75"><ellipse cx="20" cy="452" rx="26" ry="8"/><ellipse cx="78" cy="456" rx="16" ry="6"/><ellipse cx="24" cy="412" rx="8" ry="18"/></g>
  <g ${pen(null, 0.45)}>
    <path d="M42 230 C 34 270 30 310 30 350"/><path d="M62 250 C 56 290 58 330 56 364"/><path d="M32 404 C 28 430 20 444 8 454"/><path d="M60 396 C 62 424 70 444 82 454"/>
    <path d="M90 310 C 112 302 136 296 168 286"/><path d="M186 276 C 208 262 226 242 240 218"/>
  </g>
  <g class="wl" fill="#a6c486" opacity=".95">
    <circle cx="40" cy="92" r="80"/><circle cx="132" cy="62" r="70"/><circle cx="222" cy="88" r="64"/><circle cx="304" cy="128" r="50"/>
    <circle cx="84" cy="160" r="56"/><circle cx="190" cy="156" r="50"/><circle cx="22" cy="196" r="46"/><circle cx="352" cy="166" r="30"/><circle cx="270" cy="176" r="34"/>
  </g>
  <g class="wl" fill="#84ab72" opacity=".45"><ellipse cx="60" cy="150" rx="54" ry="34"/><ellipse cx="180" cy="150" rx="50" ry="28"/><ellipse cx="290" cy="160" rx="36" ry="22"/><ellipse cx="120" cy="70" rx="44" ry="26"/></g>
  <g class="wl" fill="#cfdf9e" opacity=".7"><ellipse cx="200" cy="66" rx="30" ry="16"/><ellipse cx="74" cy="46" rx="30" ry="15"/><ellipse cx="300" cy="110" rx="22" ry="13"/><ellipse cx="140" cy="118" rx="24" ry="12"/></g>
  ${strands(front)}

  <!-- flowers and grass behind the bed -->
  ${tufts(grassBack, '#739a62')}
  ${blues([[196, 520], [210, 528], [186, 532], [1042, 470], [1056, 478], [760, 440], [772, 448]])}
  ${pinks([[352, 438], [366, 446], [1120, 500], [560, 432]])}
  ${daisies([[914, 424], [930, 432], [468, 446], [300, 478], [1236, 500], [1222, 512]])}
  ${butters([[640, 446], [652, 438], [1000, 446], [226, 448]])}

  <!-- the pea bed -->
  ${bed(R, 332, 958, 522, 40, plots, py)}
  ${tufts([[346, 508, 0.8], [494, 486, 0.7], [646, 484, 0.7], [796, 486, 0.7], [946, 510, 0.8], [330, 546, 0.9], [962, 548, 0.9]], '#739a62')}

  <!-- stones of a little path to the bridge -->
  <g class="soft" fill="#4f7755" opacity=".25"><ellipse cx="1080" cy="640" rx="28" ry="6"/><ellipse cx="1132" cy="660" rx="30" ry="6"/></g>
  <g class="w" fill="#d5cab7"><ellipse cx="1078" cy="634" rx="27" ry="8.500"/><ellipse cx="1130" cy="654" rx="30" ry="9.500"/></g>

  <!-- bank plants -->
  ${tufts(grassFront, '#739a62')}
  ${blues([[452, 622], [466, 630], [440, 634], [476, 640], [428, 626], [760, 628], [774, 636], [748, 640], [786, 630], [120, 620], [134, 628], [108, 630]])}
  ${daisies([[600, 610], [616, 620], [588, 622], [1010, 596], [1024, 604], [48, 560], [60, 570]])}
  ${butters([[866, 616], [880, 624], [852, 628], [300, 598], [312, 606], [288, 608]])}
  ${pinks([[690, 630], [702, 638], [1226, 636], [1238, 646], [1216, 648], [394, 606], [406, 614]])}

  <!-- the brook -->
  <path class="xl" fill="url(#beek-water)" d="${EDGE} L1266 792 L14 792Z"/>
  <path class="xl" fill="#7fae9c" opacity=".36" d="${EDGE} L1266 694 C 1100 698 900 704 680 690 C 460 696 220 706 14 704Z"/>
  <path class="xl" fill="#6fa08e" opacity=".3" d="${EDGE} L1266 682 C 1100 684 900 688 680 676 C 460 680 220 690 14 692Z"/>
  <g class="xl" fill="#8fbfd0" opacity=".3"><ellipse cx="640" cy="770" rx="330" ry="20"/><ellipse cx="240" cy="744" rx="160" ry="14"/><ellipse cx="980" cy="740" rx="130" ry="12"/></g>
  <g class="soft" fill="#f4f1e4" opacity=".5"><ellipse cx="560" cy="730" rx="200" ry="9"/><ellipse cx="820" cy="752" rx="150" ry="7"/><ellipse cx="300" cy="722" rx="80" ry="6"/><ellipse cx="1010" cy="716" rx="70" ry="5"/></g>
  <g class="ws" fill="#c7bda6" opacity=".4">${pebbles.map(([x, y], k) => `<ellipse cx="${x}" cy="${y}" rx="${5 + (k % 4) * 2}" ry="${3 + (k % 3)}"/>`).join('')}</g>
  <g class="xl" fill="none" stroke-linecap="round"><path d="${EDGE}" stroke="#86ad74" stroke-width="5" opacity=".8"/><path d="${EDGE}" stroke="#8a7460" stroke-width="2.5" opacity=".4" transform="translate(0 5)"/></g>
  <g ${pen('#fffaf0', 0.85, 2)}>
    ${ripple(470, 712, 22)}${ripple(700, 704, 18)}${ripple(600, 760, 26)}${ripple(820, 734, 20)}${ripple(250, 726, 14)}${ripple(1056, 754, 16)}${ripple(420, 772, 18)}${ripple(880, 776, 14)}${ripple(560, 700, 12)}${ripple(900, 706, 12)}
  </g>
  <g ${pen('#7fb0c2', 0.65, 1.6)}>${ripple(540, 742, 20)}${ripple(760, 770, 22)}${ripple(660, 724, 14)}${ripple(110, 700, 12)}${ripple(1100, 706, 12)}${ripple(450, 744, 12)}</g>
  <!-- plants at the water's edge -->
  ${tufts([[40, 684, 1.3], [118, 674, 1.1], [214, 680, 1.3], [262, 678, 1], [408, 672, 1.2], [470, 668, 1], [566, 670, 1.3], [690, 668, 1.1], [742, 666, 1.3], [846, 672, 1.1], [912, 678, 1.3], [1054, 678, 1.1], [1238, 676, 1.2]], '#6c9660', 0.85, 2.4)}
  ${butters([[556, 650], [570, 656], [544, 658], [582, 648], [836, 652], [850, 660], [824, 660], [204, 662], [218, 668], [192, 668]])}
  ${reeds(506, 680, 5, 74, 21)}${reeds(806, 678, 4, 62, 27)}${reeds(1052, 684, 3, 50, 31)}
  <!-- yellow flag irises -->
  ${[[136, 676, 1], [152, 680, 0.85], [896, 674, 0.95], [690, 670, 0.8]].map(([x, y, s]) => `<g transform="translate(${x} ${y}) scale(${s})"><g class="ws" fill="none" stroke="#86ab76" stroke-width="3.6" stroke-linecap="round"><path d="M0 0 C -1 -18 1 -34 0 -50"/><path d="M-3 0 C -8 -14 -12 -24 -16 -32"/><path d="M3 0 C 8 -12 13 -20 18 -26"/></g><g class="ws" fill="#ecd27c"><ellipse cx="-7" cy="-50" rx="7" ry="4.500" transform="rotate(-28 -7 -50)"/><ellipse cx="7" cy="-50" rx="7" ry="4.500" transform="rotate(28 7 -50)"/><ellipse cx="0" cy="-57" rx="4.500" ry="7"/></g><circle cx="0" cy="-51" r="2.200" fill="#d9a842"/></g>`).join('')}

  <!-- near bank in the bottom corners -->
  <path class="xl" fill="#a5c990" d="M10 800 L10 748 C 50 740 100 752 132 776 C 144 786 150 794 152 800Z"/>
  <path class="xl" fill="#a5c990" d="M1270 800 L1270 746 C 1210 740 1140 750 1080 766 C 1020 780 960 792 900 800Z"/>
  <path class="xl" fill="#8ab47c" opacity=".5" d="M1270 800 L1270 770 C 1210 766 1150 774 1100 786 L1040 800Z"/>

  <!-- stepping stones, lily pads -->
  <g ${pen('#fffaf0', 0.8, 1.8)}>${ring(298, 710, 40, 9)}${ring(350, 744, 44, 10)}${ring(302, 776, 46, 9)}${ring(160, 726, 58, 12)}${ring(986, 742, 40, 9)}</g>
  <g class="w" fill="#d2c8b6"><ellipse cx="298" cy="704" rx="31" ry="10"/><ellipse cx="350" cy="737" rx="35" ry="11.500"/><ellipse cx="302" cy="770" rx="38" ry="11.500"/></g>
  <g fill="#f3ebdb" opacity=".5"><ellipse cx="306" cy="700" rx="14" ry="3.500"/><ellipse cx="360" cy="733" rx="16" ry="3.500"/><ellipse cx="312" cy="766" rx="17" ry="4"/></g>
  ${pad(160, 722, 48, 15, -8)}
  ${pad(92, 706, 26, 9, 20, '#9cc492')}${pad(226, 752, 30, 10, 160, '#9cc492')}${pad(204, 700, 20, 7, 60)}
  ${lily(232, 750, 1)}
  ${pad(930, 714, 30, 10, 10, '#9cc492')}${pad(986, 738, 36, 12, 150)}${pad(1042, 716, 24, 8, 80)}${pad(916, 752, 22, 7.5, 200, '#9cc492')}
  ${lily(980, 736, 1.05, '#f3d9dc')}${lily(1046, 714, 0.75)}

  <!-- reeds -->
  ${reeds(60, 780, 9, 120, 5)}${reeds(104, 792, 5, 84, 8)}
  ${reeds(1010, 792, 7, 96, 12)}${reeds(1062, 782, 5, 78, 15)}

  <!-- little footbridge (far right) -->
  <ellipse class="soft" cx="1156" cy="722" rx="78" ry="36" fill="#4f7f86" opacity=".3"/>
  <path class="pap" d="M1128 656 L1212 656 C 1218 694 1230 730 1246 766 L1112 766 C 1118 730 1124 694 1128 656Z"/>
  <path class="w" fill="#cdb492" d="M1128 656 L1212 656 C 1218 694 1230 730 1246 766 L1112 766 C 1118 730 1124 694 1128 656Z"/>
  <path class="w" fill="#e0cba8" opacity=".6" d="M1152 658 L1204 658 C 1210 694 1220 730 1234 762 L1172 762 C 1164 730 1156 694 1152 658Z"/>
  <g ${pen('#8a6f55', 0.55)}><path d="M1127 667 L1214 667"/><path d="M1125 680 L1217 680"/><path d="M1123 694 L1220 694"/><path d="M1120 710 L1225 710"/><path d="M1117 727 L1231 727"/><path d="M1115 746 L1238 746"/></g>
  <g class="ws" fill="none" stroke="#a58a6c" stroke-width="5" stroke-linecap="round"><path d="M1128 656 C 1124 694 1118 730 1112 766"/><path d="M1212 656 C 1218 694 1230 730 1246 766"/></g>
  <g class="ws" fill="#b89a76"><rect x="1123" y="622" width="9" height="38" rx="2"/><rect x="1207" y="622" width="9" height="38" rx="2"/><rect x="1106" y="708" width="11" height="60" rx="2"/><rect x="1240" y="708" width="11" height="60" rx="2"/></g>
  <g class="ws" fill="none" stroke="#b89a76" stroke-width="6" stroke-linecap="round"><path d="M1127 626 C 1118 650 1112 688 1111 712"/><path d="M1211 626 C 1222 650 1238 688 1245 712"/></g>
  <g fill="#8a7460" opacity=".6"><circle cx="1127.500" cy="630" r="1.600"/><circle cx="1211.500" cy="630" r="1.600"/><circle cx="1111.500" cy="716" r="1.800"/><circle cx="1245.500" cy="716" r="1.800"/></g>

  <!-- mossy stone and ferns at the left bank -->
  <ellipse class="soft" cx="56" cy="652" rx="44" ry="8" fill="#4f7755" opacity=".3"/>
  <path class="w" fill="#cfc6b4" d="M22 648 C 22 626 44 614 62 616 C 82 618 94 632 92 648 C 70 656 40 656 22 648Z"/>
  <path class="ws" fill="#93b885" opacity=".8" d="M28 632 C 38 618 60 614 74 620 C 60 622 44 628 34 640Z"/>
  ${frond(30, 668, -24, 0.6, '#76a06a')}${frond(84, 668, 28, 0.55, '#86ad76')}

  ${marks({ plots: plots.map((x) => [x, py]), objects: [[1205, 590, 100, 150, 50, 142]],
    deco: [[280, 410], [1010, 405], [1170, 470], [130, 470]], cats: [[1090, 610], [230, 600], [640, 365]],
    air: [[300, 280], [950, 260]], ground: [[330, 640], [980, 650], [160, 720]], tree: [[150, 280]], calm: CALM })}
  </g>`;
}

// ---------- bg-tafel: the shelling table ----------

function tafel() {
  const R = rng(3301);
  const ys = [130, 236, 346, 458, 572, 686, 794];
  const cols = ['#e7d5b2', '#e0cca6', '#ebdbba', '#e3d0aa', '#e8d7b4', '#dfc9a2'];
  let planks = '', grain = '', seams = '';
  for (let i = 0; i < 6; i++) {
    const a = ys[i] + 1.5, b = ys[i + 1] - 1.5;
    planks += `<path class="w" fill="${cols[i]}" d="M14 ${a} C 300 ${a - 1.5} 700 ${a + 1.5} 1266 ${a} L1266 ${b} C 800 ${b + 1.5} 400 ${b - 1.5} 14 ${b}Z"/>`
      + `<rect class="softS" x="24" y="${a + 9}" width="1232" height="${b - a - 18}" fill="${cols[i]}" opacity=".45"/>`;
    for (let k = 0; k < 4; k++) {
      const y = a + 12 + (k + R() * 0.8) * (b - a - 20) / 4;
      let x = 20 + R() * 120;
      while (x < 1230) {
        const len = 110 + R() * 330;
        const x2 = Math.min(1256, x + len);
        grain += `<path d="M${r1(x)} ${r1(y)} q${r1((x2 - x) / 4)} ${r1((R() - 0.5) * 6)} ${r1((x2 - x) / 2)} ${r1((R() - 0.5) * 3)} t${r1((x2 - x) / 2)} ${r1((R() - 0.5) * 3)}"/>`;
        x = x2 + 60 + R() * 260;
      }
    }
  }
  // board ends with two nails each, kept out of the middle of the laying area
  for (const [x, i] of [[866, 0], [58, 2], [842, 3], [1218, 1], [330, 5], [1100, 5]]) {
    const a = ys[i] + 3, b = ys[i + 1] - 3;
    seams += `<path ${pen('#8a6f55', 0.5)} d="M${x} ${a} L${x + 1} ${b}"/><g fill="#8a7460" opacity=".5"><circle cx="${x - 12}" cy="${a + 20}" r="2.6"/><circle cx="${x - 12}" cy="${b - 20}" r="2.6"/><circle cx="${x + 13}" cy="${a + 20}" r="2.6"/><circle cx="${x + 13}" cy="${b - 20}" r="2.6"/></g>`;
  }
  const knot = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><ellipse class="ws" rx="11" ry="6.5" fill="#c9aa82" opacity=".7"/><ellipse rx="4.5" ry="2.6" fill="#a08363" opacity=".7"/><g ${pen('#9c7f62', 0.32, 1)}><path d="M-22 -3 C -14 -12 14 -12 22 -3"/><path d="M-22 4 C -14 12 14 12 22 4"/></g></g>`;
  const bx = 1030, by = 440;

  return `${frame('tafel', 17)}<defs>
    ${grad('tafel-mea', [[0, '#cfe0a6'], [1, '#a9c684']])}
    <clipPath id="tafel-cloth"><path d="M10 800 L10 676 C 60 664 130 664 206 678 C 224 716 234 760 232 800Z"/></clipPath>
  </defs>
  <g mask="url(#frame-tafel)">

  <!-- meadow beyond the far edge of the table -->
  <path class="xl" fill="url(#tafel-mea)" d="M18 22 C 220 14 420 24 640 18 C 860 12 1080 24 1262 18 L1264 150 L16 150Z"/>
  <g class="wl" fill="#8fb36b" opacity=".35"><ellipse cx="160" cy="96" rx="130" ry="22"/><ellipse cx="560" cy="60" rx="170" ry="20"/><ellipse cx="960" cy="100" rx="150" ry="20"/><ellipse cx="1200" cy="56" rx="90" ry="18"/></g>
  <g class="wl" fill="#e4ebb6" opacity=".5"><ellipse cx="360" cy="54" rx="120" ry="16"/><ellipse cx="800" cy="50" rx="140" ry="14"/><ellipse cx="1090" cy="76" rx="80" ry="12"/></g>
  <g class="softS" opacity=".75">
    <g fill="#fbf5e6"><circle cx="96" cy="62" r="6"/><circle cx="300" cy="96" r="5"/><circle cx="690" cy="88" r="6"/><circle cx="1010" cy="58" r="5"/><circle cx="1196" cy="100" r="6"/><circle cx="486" cy="44" r="4"/></g>
    <g fill="${P.pink2}"><circle cx="214" cy="56" r="5"/><circle cx="876" cy="94" r="5"/><circle cx="1130" cy="44" r="4"/></g>
    <g fill="#ecd27c"><circle cx="410" cy="100" r="4.500"/><circle cx="600" cy="50" r="4"/><circle cx="1066" cy="104" r="4.500"/><circle cx="44" cy="104" r="4"/></g>
  </g>
  ${daisies([[150, 84], [166, 94], [742, 70], [1150, 88], [1164, 78]])}${pinks([[452, 82], [466, 92], [980, 72]])}${butters([[300, 72], [846, 90], [858, 80], [610, 96]])}
  <rect class="soft" x="10" y="112" width="1260" height="22" fill="#5f7f52" opacity=".38"/>
  ${tufts(scatter(R, 30, 24, 1256, 128, 136, () => true).map(([x, y]) => [x, y, r1(0.8 + R() * 0.5)]), '#7d9d5c', 0.8, 2)}

  <!-- table top: six worn planks -->
  <rect x="12" y="126" width="1256" height="670" fill="#a48a6c"/>
  ${planks}
  <path class="ws" fill="#f3e6c8" opacity=".7" d="M14 129 L1266 129 L1266 136 L14 137Z"/>
  <g class="xl" fill="#f4e9cf" opacity=".4"><ellipse cx="430" cy="400" rx="360" ry="190"/><ellipse cx="900" cy="700" rx="260" ry="60"/></g>
  <g class="xl" fill="#cdab80" opacity=".16"><ellipse cx="1180" cy="220" rx="170" ry="100"/><ellipse cx="90" cy="700" rx="200" ry="110"/><ellipse cx="640" cy="170" rx="420" ry="30"/><ellipse cx="60" cy="300" rx="80" ry="160"/></g>
  <g class="wl" fill="#f1e4c6" opacity=".3"><ellipse cx="250" cy="290" rx="150" ry="30"/><ellipse cx="610" cy="520" rx="170" ry="34"/><ellipse cx="420" cy="620" rx="120" ry="20"/></g>
  <g ${pen('#a58a6c', 0.36, 1.1)}>${grain}</g>
  ${seams}
  ${knot(196, 198, 1)}${knot(742, 612, 0.9)}${knot(1182, 610, 1.1)}${knot(852, 196, 0.8)}${knot(30, 520, 0.8)}

  <!-- gingham cloth, bottom left corner -->
  <path class="soft" fill="#5f4a3a" opacity=".3" d="M6 800 L6 686 C 60 672 130 672 212 690 C 232 726 240 764 238 800Z"/>
  <path class="w" fill="${P.card}" d="M10 800 L10 676 C 60 664 130 664 206 678 C 224 716 234 760 232 800Z"/>
  <g clip-path="url(#tafel-cloth)"><g class="ws" transform="rotate(-8 100 730)" fill="${P.pink2}" fill-opacity=".42">
    ${[-20, 16, 52, 88, 124, 160, 196, 232].map((x) => `<rect x="${x}" y="600" width="18" height="260"/>`).join('')}
    ${[640, 676, 712, 748, 784, 820].map((y) => `<rect x="-60" y="${y}" width="360" height="18"/>`).join('')}
  </g>
  <path class="w" fill="#b9a58c" opacity=".3" d="M150 668 C 176 700 190 750 190 800 L240 800 L226 680Z"/></g>
  <path ${pen(null, 0.45)} d="M12 676 C 60 664 130 664 206 678 C 224 716 234 760 232 792"/>
  <path ${pen(null, 0.3)} d="M150 670 C 172 706 186 750 188 790"/>

  <!-- the bowl -->
  <ellipse class="soft" cx="${bx - 20}" cy="${by + 24}" rx="172" ry="152" fill="#5f4a3a" opacity=".34"/>
  <ellipse class="pap" cx="${bx}" cy="${by + 2}" rx="165" ry="150"/>
  <ellipse class="w" cx="${bx}" cy="${by + 5}" rx="165" ry="150" fill="#c58c68"/>
  <ellipse class="w" cx="${bx}" cy="${by - 2}" rx="164" ry="145" fill="#dba983"/>
  <ellipse class="w" cx="${bx}" cy="${by}" rx="147" ry="128" fill="#f1e9d4"/>
  <!-- inner wall in shade towards the light (upper right), bright towards the lower left -->
  <path class="w" fill="#c3bca4" opacity=".5" d="M${bx - 96} ${by - 96} C ${bx - 40} ${by - 136} ${bx + 70} ${by - 134} ${bx + 122} ${by - 70} C ${bx + 152} ${by - 30} ${bx + 152} ${by + 26} ${bx + 126} ${by + 64} C ${bx + 122} ${by + 20} ${bx + 108} ${by - 20} ${bx + 70} ${by - 46} C ${bx + 20} ${by - 78} ${bx - 50} ${by - 86} ${bx - 96} ${by - 96}Z"/>
  <path class="w" fill="#d9d2bb" opacity=".45" d="M${bx - 120} ${by - 66} C ${bx - 60} ${by - 120} ${bx + 60} ${by - 120} ${bx + 112} ${by - 60} C ${bx + 136} ${by - 26} ${bx + 136} ${by + 30} ${bx + 108} ${by + 76} C ${bx + 100} ${by + 30} ${bx + 80} ${by} ${bx + 50} ${by - 22} C ${bx} ${by - 56} ${bx - 70} ${by - 60} ${bx - 120} ${by - 66}Z"/>
  <ellipse class="soft" cx="${bx - 6}" cy="${by + 14}" rx="84" ry="66" fill="#fbf5e6" opacity=".85"/>
  <path class="ws" fill="#fffaf0" opacity=".75" d="M${bx - 130} ${by + 16} C ${bx - 122} ${by + 68} ${bx - 72} ${by + 108} ${bx - 14} ${by + 118} C ${bx - 64} ${by + 92} ${bx - 104} ${by + 58} ${bx - 130} ${by + 16}Z"/>
  <ellipse class="ws" cx="${bx}" cy="${by}" rx="136" ry="117" fill="none" stroke="${P.blue2}" stroke-width="4" opacity=".8"/>
  <ellipse class="ws" cx="${bx}" cy="${by}" rx="128" ry="109" fill="none" stroke="${P.blue2}" stroke-width="1.5" opacity=".6"/>
  <g ${pen(null, 0.42)}><ellipse cx="${bx}" cy="${by - 2}" rx="164" ry="145"/><ellipse cx="${bx}" cy="${by}" rx="147" ry="128"/></g>
  <path ${pen(null, 0.22)} d="M${bx - 78} ${by + 30} C ${bx - 60} ${by + 66} ${bx + 10} ${by + 82} ${bx + 56} ${by + 52}"/>
  <path class="ws" fill="#f1cfae" opacity=".7" d="M${bx + 60} ${by - 136} C ${bx + 110} ${by - 116} ${bx + 146} ${by - 70} ${bx + 156} ${by - 30} C ${bx + 138} ${by - 74} ${bx + 104} ${by - 112} ${bx + 60} ${by - 136}Z"/>

  <!-- wooden spoon, bottom right -->
  <g transform="translate(1070 708) rotate(-12) scale(1.18)">
    <path class="soft" fill="#5f4a3a" opacity=".3" d="M-150 14 L60 12 C 80 -6 130 -6 142 16 C 130 38 80 38 60 24 L-150 26Z"/>
    <path class="pap" d="M-150 -5 C -90 -8 0 -8 62 -8 C 80 -26 128 -24 140 0 C 128 24 80 26 62 8 C 0 8 -90 8 -150 5 C -156 2 -156 -2 -150 -5Z"/>
    <path class="w" fill="#e3c99c" d="M-150 -5 C -90 -8 0 -8 62 -8 C 80 -26 128 -24 140 0 C 128 24 80 26 62 8 C 0 8 -90 8 -150 5 C -156 2 -156 -2 -150 -5Z"/>
    <ellipse class="ws" cx="100" cy="1" rx="30" ry="15" fill="#cfae7e" opacity=".8"/>
    <path class="ws" fill="#f3e2bd" opacity=".7" d="M-140 -3 C -80 -6 0 -6 56 -6 L56 -3 C 0 -3 -80 -3 -140 0Z"/>
    <path ${pen(null, 0.45)} d="M-150 -5 C -90 -8 0 -8 62 -8 C 80 -26 128 -24 140 0 C 128 24 80 26 62 8 C 0 8 -90 8 -150 5"/>
  </g>

  <!-- pea twig, top right -->
  <g>
    <path class="soft" fill="none" stroke="#5f4a3a" stroke-width="5" opacity=".22" d="M1236 196 C 1160 176 1080 222 1000 200 C 960 190 930 196 900 212"/>
    <path ${pen('#7da25c', 0.95, 3.2)} d="M1240 188 C 1160 168 1080 214 1000 192 C 960 182 930 188 900 204"/>
    ${lp(1180, 180, 8, 1.25, P.pea2)}${lp(1100, 200, -6, 1.3, P.pea3)}${lp(1020, 196, 10, 1.2, P.pea1)}${lp(950, 188, -4, 1.1, P.pea2)}${lp(904, 204, -60, 0.9, P.pea3)}
    <path ${pen('#8fb36b', 0.9, 1.5)} d="M900 204 c -14 4 -22 -8 -14 -13 c 6 -3 9 4 4 7"/>
    <path ${pen('#8fb36b', 0.9, 1.5)} d="M1060 204 c 6 16 -6 24 -11 16 c -3 -6 4 -9 7 -4"/>
    <g transform="translate(1146 190) rotate(160) scale(1.25)">
      <path class="ws" fill="#f4e3e4" d="M0 0 C -17 -4 -19 -23 -7 -25 C -2 -26 0 -22 0 -20 C 0 -22 2 -26 7 -25 C 19 -23 17 -4 0 0Z"/>
      <ellipse class="ws" fill="#d9979f" cx="0" cy="-8" rx="5.5" ry="6.5"/>
    </g>
  </g>

  <!-- a picked daisy beside the cloth -->
  <g transform="translate(318 742) rotate(24)">
    <path class="softS" fill="none" stroke="#5f4a3a" stroke-width="4" opacity=".22" d="M-52 10 C -30 4 -12 6 4 6"/>
    <path ${pen('#7d9d5c', 0.95, 2.6)} d="M-54 4 C -32 -2 -14 0 0 0"/>
    <ellipse class="softS" cx="4" cy="6" rx="15" ry="14" fill="#5f4a3a" opacity=".22"/>
    <g class="ws" fill="${P.card}">${[0, 40, 80, 120, 160, 200, 240, 280, 320].map((a) => `<ellipse cx="11" cy="0" rx="8" ry="3.800" transform="rotate(${a})"/>`).join('')}</g>
    <circle class="ws" r="5.500" fill="#e2b85a"/>
  </g>

  <!-- a fallen leaf at the left edge -->
  <g transform="translate(46 236) rotate(-28)">
    <path class="soft" fill="#5f4a3a" opacity=".25" d="M-22 6 C -8 -8 12 -8 24 6 C 10 18 -10 18 -22 6Z"/>
    <path class="ws" fill="${P.leaf3}" d="M-24 0 C -10 -14 12 -14 24 0 C 12 13 -10 13 -24 0Z"/>
    <path ${pen('#6f8f55', 0.5, 1)} d="M-24 0 L24 0 M-8 0 l6 -7 M4 0 l6 -7 M-6 0 l6 7 M6 0 l6 7"/>
  </g>

  ${MARKS ? `<rect x="80" y="170" width="720" height="470" fill="none" stroke="#c22" stroke-width="2" stroke-dasharray="8 6"/><ellipse cx="1030" cy="440" rx="165" ry="165" fill="none" stroke="#16c" stroke-width="1.5" stroke-dasharray="6 5"/><path d="M1019 440 h22 M1030 429 v22" stroke="#16c" stroke-width="1.5"/>` : ''}
  ${marks({ calm: CALM })}
  </g>`;
}

export default [
  sprite('bg-plek', 1280, 800, 0, 0, plek(), { opaque: true }),
  sprite('bg-beek', 1280, 800, 0, 0, beek(), { opaque: true }),
  sprite('bg-tafel', 1280, 800, 0, 0, tafel(), { opaque: true }),
];
