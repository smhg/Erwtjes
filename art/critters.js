// The nature diary: 16 animals and sights. Painted at diary size, shown about half size in the garden,
// so every shape is bold and simple. Ground animals stand on their anchor, flying ones are centred on it.
import { sprite, P } from './wc.js';

const DARK = '#3f302a';
const HI = '#fffaf0';
const f = (n) => Math.round(n * 10) / 10;

// A friendly eye: plain dark ellipse with two paper-white highlights (as the cats).
const eye = (x, y, r, k = 1.15) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${f(r * k)}" fill="${DARK}"/>`
  + `<circle cx="${f(x - r * 0.36)}" cy="${f(y - r * k * 0.4)}" r="${f(r * 0.4)}" fill="${HI}"/>`
  + `<circle cx="${f(x + r * 0.36)}" cy="${f(y + r * k * 0.42)}" r="${f(r * 0.19)}" fill="${HI}" opacity=".85"/>`;
const blush = (x, y, r) => `<circle class="ws" cx="${x}" cy="${y}" r="${r}" fill="${P.blush}" opacity=".5"/>`;
const shadow = (x, y, rx, ry = 4) => `<ellipse class="softS" cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#6f8a5c" opacity=".4"/>`;

// Point and unit normal on a cubic curve, for little cross strokes.
function bez(p, t) {
  const u = 1 - t;
  const x = u * u * u * p[0] + 3 * u * u * t * p[2] + 3 * u * t * t * p[4] + t * t * t * p[6];
  const y = u * u * u * p[1] + 3 * u * u * t * p[3] + 3 * u * t * t * p[5] + t * t * t * p[7];
  const dx = 3 * u * u * (p[2] - p[0]) + 6 * u * t * (p[4] - p[2]) + 3 * t * t * (p[6] - p[4]);
  const dy = 3 * u * u * (p[3] - p[1]) + 6 * u * t * (p[5] - p[3]) + 3 * t * t * (p[7] - p[5]);
  const l = Math.hypot(dx, dy) || 1;
  return { x, y, nx: -dy / l, ny: dx / l };
}

// ---------------------------------------------------------------- ladybird
function lieveheersbeestje() {
  const shell = `<ellipse cx="6" cy="0" rx="31" ry="26"/>`;
  const head = `<ellipse cx="-27" cy="0" rx="11.500" ry="15.500"/>`;
  const legs = `M-10 -22 L-17 -33 M6 -25 L7 -36 M21 -20 L29 -29 M-10 22 L-17 33 M6 25 L7 36 M21 20 L29 29`;
  const feel = `M-35 -7 C -41 -10 -44 -15 -43 -21 M-35 7 C -41 10 -44 15 -43 21`;
  return sprite('crit-lieveheersbeestje', 110, 100, 55, 50, `<g transform="translate(55 51) rotate(-18)">
    <g class="pap">${shell}${head}<path d="${legs}" fill="none" stroke-width="9"/></g>
    <path class="pen" stroke="#4a3a36" stroke-width="3.200" opacity=".95" d="${legs}"/>
    <path class="pen" stroke="#4a3a36" stroke-width="1.6" opacity=".8" d="${feel}"/>
    <g class="w" fill="#d9685a">${shell}</g>
    <ellipse cx="-27" cy="0" rx="8" ry="12" fill="#55443f"/>
    <g class="ws" fill="#4f3f3b">${head}</g>
    <ellipse class="ws" cx="-2" cy="13" rx="20" ry="9" fill="#c2544b" opacity=".5"/>
    <ellipse class="ws" cx="16" cy="-12" rx="15" ry="8" fill="#eca08a" opacity=".7"/>
    <path class="pen" stroke="#7a3f38" opacity=".6" d="M-24 -1 Q 6 -7 37 -1"/>
    <g class="ws" fill="#4a3a36">
      <circle cx="-7" cy="-3" r="5"/>
      <circle cx="-4" cy="-18" r="4.2"/><circle cx="-4" cy="13" r="5"/>
      <circle cx="13" cy="-14" r="4.8"/><circle cx="13" cy="9" r="5.6"/>
      <circle cx="28" cy="-9" r="3.4"/><circle cx="28" cy="6" r="4"/>
    </g>
    <path class="ws" d="M8 -20 Q 21 -20 29 -12" fill="none" stroke="${HI}" stroke-width="3" stroke-linecap="round" opacity=".5"/>
    <g class="pen" opacity=".4">${shell}</g>
    <circle cx="-31" cy="-7.500" r="5" fill="#f6ecd6"/><circle cx="-31" cy="7.500" r="5" fill="#f6ecd6"/>
    <circle cx="-32" cy="-7" r="2.900" fill="${DARK}"/><circle cx="-32" cy="8" r="2.900" fill="${DARK}"/>
    <circle cx="-33" cy="-8" r="1.100" fill="${HI}"/><circle cx="-33" cy="7" r="1.100" fill="${HI}"/>
  </g>`);
}

// ---------------------------------------------------------------- snail
function slak() {
  const body = `<path d="M12 97 C 14 90 30 88 46 88 L 88 88 C 94 80 93 66 98 58 C 104 48 118 50 120 62 C 121 72 116 80 114 88 C 112 96 106 99 96 99 L 20 99 C 14 99 11 99 12 97Z"/>`;
  const shell = `<circle cx="56" cy="57" r="31"/>`;
  const tent = `M104 54 C 102 46 100 40 98 31 M114 55 C 117 48 120 42 124 35`;
  const pts = [];
  for (let i = 0; i <= 60; i++) {
    const t = i / 60, a = 0.9 - t * 2.3 * Math.PI * 2, r = 30 - 27 * t;
    pts.push(`${f(56 + Math.cos(a) * r)} ${f(58 + Math.sin(a) * r * 0.97)}`);
  }
  const spiral = 'M' + pts.join(' L');
  return sprite('crit-slak', 140, 110, 70, 100, `${shadow(66, 99, 54)}
    <g class="pap">${body}${shell}<path d="${tent}" fill="none" stroke-width="11"/><circle cx="98" cy="31" r="3.500"/><circle cx="124" cy="35" r="3.500"/></g>
    <path class="ws" d="${tent}" fill="none" stroke="#d6bd96" stroke-width="4.500" stroke-linecap="round"/>
    <g class="w" fill="#dcc6a0">${body}</g>
    <path class="ws" d="M16 96 C 40 93 80 94 108 95" fill="none" stroke="#c4a67e" stroke-width="5" stroke-linecap="round" opacity=".6"/>
    <ellipse class="ws" cx="110" cy="60" rx="7" ry="6" fill="#ecdcbc" opacity=".8"/>
    <g class="pen" opacity=".4">${body}</g>
    <g class="w" fill="#dba963">${shell}</g>
    <ellipse class="ws" cx="44" cy="70" rx="17" ry="13" fill="#bf8850" opacity=".5"/>
    <ellipse class="ws" cx="68" cy="42" rx="14" ry="9" fill="#f0d9a2" opacity=".75"/>
    <path class="ws" d="${spiral}" fill="none" stroke="#a9734a" stroke-width="5" stroke-linecap="round" opacity=".55"/>
    <path class="pen" d="${spiral}" opacity=".5"/>
    <g class="pen" opacity=".4">${shell}</g>
    <circle cx="98" cy="31" r="3.600" fill="${DARK}"/><circle cx="124" cy="35" r="3.600" fill="${DARK}"/>
    <circle cx="97" cy="30" r="1.300" fill="${HI}"/><circle cx="123" cy="34" r="1.300" fill="${HI}"/>
    ${blush(103, 71, 5)}
    <path class="pen" stroke="#6b4f40" stroke-width="1.700" opacity=".85" d="M107 73 q 4 4 8 -0.500"/>`);
}

// ---------------------------------------------------------------- butterfly
function vlinder() {
  const upper = `M3 -7 C 10 -32 36 -47 55 -40 C 62 -26 54 -8 38 0 C 26 5 10 3 3 -1Z`;
  const lower = `M3 0 C 16 2 36 4 42 17 C 46 31 32 42 19 36 C 9 30 4 15 3 5Z`;
  const both = (d, extra = '') => `<path d="${d}" ${extra}/><path d="${d}" transform="scale(-1 1)" ${extra}/>`;
  const feel = `M-1.500 -22 C -5 -32 -10 -39 -16 -42 M1.500 -22 C 5 -32 10 -39 16 -42`;
  return sprite('crit-vlinder', 140, 120, 70, 60, `<g transform="translate(75 62.500) rotate(-10)">
    <g class="pap">${both(upper)}${both(lower)}<ellipse cx="0" cy="-2" rx="4" ry="19"/></g>
    <g class="w" fill="#ecb06a">${both(lower)}</g>
    <g class="w" fill="#e4914f">${both(upper)}</g>
    <g class="ws" fill="#f4cd8e" opacity=".8">${both('M5 -6 C 10 -20 20 -28 30 -30 C 30 -18 22 -8 10 -4Z')}${both('M5 4 C 14 6 24 10 26 18 C 20 22 10 16 5 8Z')}</g>
    <g class="ws" fill="none" stroke="#8a6550" stroke-width="6" stroke-linecap="round" opacity=".8">
      ${both('M27 -37 C 39 -41.500 48 -40 50 -36 C 53 -26 48 -13 38 -5.500')}${both('M38 18 C 40 27 31 35.500 22 31.500')}</g>
    <g class="ws" fill="#6f5644" opacity=".85">${both('M19 -27 a 4.600 4.200 0 1 0 0.100 0Z')}${both('M33 -17 a 3.600 3.400 0 1 0 0.100 0Z')}</g>
    <g fill="#f8ecd2">${[[35, -39.500], [46, -38.500], [51, -30], [49, -19], [43, -10]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2"/><circle cx="${-x}" cy="${y}" r="2"/>`).join('')}</g>
    <g fill="#a9c6dc">${[[39, 22], [35, 30], [27, 33.500]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.100"/><circle cx="${-x}" cy="${y}" r="2.100"/>`).join('')}</g>
    <g class="pen" opacity=".35">${both(upper)}${both(lower)}</g>
    <g class="pen" opacity=".3">${both('M5 -6 L34 -30 M6 -4 L40 -14 M6 3 L30 18')}</g>
    <path class="pen" stroke="#5a4636" opacity=".8" d="${feel}"/>
    <circle cx="-16" cy="-42" r="1.700" fill="#5a4636"/><circle cx="16" cy="-42" r="1.700" fill="#5a4636"/>
    <ellipse class="ws" cx="0" cy="0" rx="4" ry="17" fill="#6b5444"/>
    <circle class="ws" cx="0" cy="-19" r="4.600" fill="#6b5444"/>
    <path class="pen" stroke="#f0dcc0" opacity=".5" d="M-3 -6 L3 -6 M-3 0 L3 0 M-3 6 L3 6"/>
  </g>`);
}

// ---------------------------------------------------------------- honey bee
function bij() {
  const abdomen = `<ellipse cx="76" cy="62" rx="25" ry="20" transform="rotate(12 76 62)"/>`;
  const thorax = `<circle cx="50" cy="58" r="17"/>`;
  const head = `<circle cx="31" cy="61" r="13.500"/>`;
  const wings = `<ellipse cx="68" cy="37" rx="22" ry="11" transform="rotate(-28 68 37)"/><ellipse cx="84" cy="42" rx="17" ry="8.500" transform="rotate(-12 84 42)"/>`;
  return sprite('crit-bij', 120, 110, 60, 55, `<defs><filter id="critBlur" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="1.3"/></filter></defs>
    <g class="pap">${abdomen}${thorax}${head}</g>
    <g filter="url(#critBlur)" fill="#f6f9f4" opacity=".92">${wings}</g>
    <g class="ws" fill="#cfe0e4" opacity=".35">${wings}</g>
    <g class="pen" opacity=".4">${wings}</g>
    <path class="pen" opacity=".3" d="M44 26 C 46 22 50 19 54 18 M96 28 C 100 30 102 33 103 37"/>
    <path class="pen" stroke="#5a4636" stroke-width="2.200" opacity=".8" d="M44 73 L41 83 M52 75 L52 85 M60 74 L64 83"/>
    <path class="pen" stroke="#5a4636" stroke-width="1.600" opacity=".8" d="M26 50 C 23 43 19 39 14 38 M33 48 C 32 41 30 36 26 32"/>
    <g class="w" fill="#ecc060">${abdomen}</g>
    <g transform="rotate(12 76 62) translate(76 62)">
      <ellipse class="ws" cx="-4" cy="9" rx="17" ry="8" fill="#dba548" opacity=".55"/>
      <g class="ws" fill="none" stroke="#6f5644" stroke-width="6.500" stroke-linecap="round" opacity=".9">
        <path d="M-9 -15 Q -5 0 -9 15"/><path d="M4 -16 Q 9 0 4 16"/><path d="M16 -11.500 Q 20 0 16 11.500"/></g>
      <ellipse class="ws" cx="2" cy="-12" rx="14" ry="4" fill="#f8e3a2" opacity=".5"/>
    </g>
    <g class="w" fill="#a67a48">${thorax}</g>
    <ellipse class="ws" cx="54" cy="50" rx="9" ry="6" fill="#cba06a" opacity=".7"/>
    <path class="pen" opacity=".4" d="M38 46 l-2 -4 M44 42 l-1 -4 M51 40 l0 -4 M58 42 l2 -4 M40 72 l-2 3 M47 75 l-1 3 M56 75 l1 3"/>
    <g class="ws" fill="#d7ab62">${head}</g>
    <ellipse class="ws" cx="34" cy="55" rx="6" ry="4" fill="#ecd09a" opacity=".7"/>
    <g class="pen" opacity=".35">${head}</g>
    ${eye(27, 60, 5)}${blush(34, 68, 4)}
    <path class="pen" stroke="#6b4f40" stroke-width="1.500" opacity=".85" d="M21 68 q 3.500 3 6.500 -0.500"/>`);
}

// ---------------------------------------------------------------- earthworm
function regenworm() {
  const heap = `M14 79 C 20 62 42 51 70 51 C 98 51 120 62 126 79 C 100 83 40 83 14 79Z`;
  const c1 = [58, 70, 48, 52, 52, 28, 70, 24], c2 = [70, 24, 82, 22, 91, 27, 96, 35];
  const worm = `M58 70 C 48 52 52 28 70 24 C 82 22 91 27 96 35`;
  const box = `<rect x="10" y="6" width="120" height="76" fill="none" stroke="none"/>`;   // keeps wide strokes inside the filter region
  let ticks = '';
  for (const [c, ts] of [[c1, [0.24, 0.66, 0.78, 0.9]], [c2, [0.1, 0.3, 0.5]]]) {
    for (const t of ts) { const b = bez(c, t); ticks += `M${f(b.x - b.nx * 7)} ${f(b.y - b.ny * 7)} L${f(b.x + b.nx * 7)} ${f(b.y + b.ny * 7)} `; }
  }
  return sprite('crit-regenworm', 140, 90, 70, 80, `${shadow(70, 79, 58)}
    <g class="pap"><path d="${heap}"/><path d="${worm}" fill="none" stroke-width="24"/><circle cx="96" cy="35" r="10"/></g>
    <path class="w" d="${heap}" fill="${P.soil1}"/>
    <ellipse class="ws" cx="100" cy="63" rx="15" ry="6.500" fill="#cdaa8c" opacity=".7"/>
    <path d="M58 70 C 53 61 51.500 50.500 53.500 41.750" fill="none" stroke="#e2a59a" stroke-width="12.500"/>
    <g class="w">${box}<path d="${worm}" fill="none" stroke="#dd9a90" stroke-width="17" stroke-linecap="round"/><circle cx="96" cy="35" r="10" fill="#dd9a90"/></g>
    <g class="ws">${box}<path d="M49.500 46 C 49.800 41 51 36.500 53.500 32.500" fill="none" stroke="#c9817a" stroke-width="5" stroke-linecap="round" opacity=".4"/>
      <path d="M53.200 51 C 52.900 47 53.300 43.500 54.300 40" fill="none" stroke="#efc6b2" stroke-width="18.500"/>
      <path d="M64 28 C 72 24 82 24.500 89 29" fill="none" stroke="#f3cfc2" stroke-width="4.500" stroke-linecap="round" opacity=".75"/></g>
    <path class="pen" stroke="#a8645e" opacity=".4" d="${ticks}"/>
    <path fill="#b08a70" d="M40 77 C 44 66 73 64 80 77 C 68 80 50 80 40 77Z"/>
    <path class="ws" fill="#bb957a" d="M34 78 C 38 61 78 59 86 78 C 70 82 48 82 34 78Z"/>
    <ellipse class="ws" cx="54" cy="77" rx="20" ry="3.500" fill="${P.soil2}" opacity=".45"/>
    <path class="pen" opacity=".45" d="M22 79 l-3 -8 M26 79 l1 -9 M30 79 l4 -7 M110 79 l3 -8 M114 79 l-1 -6"/>
    <g class="ws" fill="${P.soil2}"><circle cx="88" cy="72" r="3"/><circle cx="106" cy="74" r="2.400"/><circle cx="70" cy="58" r="2.200"/><circle cx="118" cy="80" r="2.600"/><circle cx="16" cy="81" r="2.400"/></g>
    <path class="pen" opacity=".4" d="${heap}"/>
    ${eye(94, 31.500, 2.500)}${eye(101, 33, 2.500)}${blush(91, 38, 3)}
    <path class="pen" stroke="#8a4f48" stroke-width="1.500" opacity=".85" d="M95 39 q 3.500 3 7 0"/>`);
}

// ---------------------------------------------------------------- frog
function kikker() {
  const body = `<path d="M38 110 C 26 88 34 56 75 52 C 116 56 124 88 112 110 C 98 119 52 119 38 110Z"/>`;
  const bumps = `<circle cx="52" cy="41" r="16"/><circle cx="98" cy="41" r="16"/>`;
  const thighs = `<ellipse cx="34" cy="98" rx="19" ry="15" transform="rotate(-20 34 98)"/><ellipse cx="116" cy="98" rx="19" ry="15" transform="rotate(20 116 98)"/>`;
  const toes = `M38 112 L16 115 M38 112 L21 107 M38 112 L27 117 M112 112 L134 115 M112 112 L129 107 M112 112 L123 117`;
  const arms = `M62 88 C 60 98 60 104 60 112 M88 88 C 90 98 90 104 90 112`;
  const hands = `M60 113 L51 116 M60 113 L60 117.500 M60 113 L69 116 M90 113 L81 116 M90 113 L90 117.500 M90 113 L99 116`;
  return sprite('crit-kikker', 150, 130, 75, 120, `${shadow(75, 118, 62)}
    <g class="pap">${body}${bumps}${thighs}<path d="${toes}" fill="none" stroke-width="13"/><path d="${hands}" fill="none" stroke-width="11"/></g>
    <path class="ws" d="${toes}" fill="none" stroke="#86b062" stroke-width="6.500" stroke-linecap="round"/>
    <g class="w" fill="#86b062">${thighs}</g>
    <g class="w" fill="#96be6e">${body}</g>
    <g class="ws" fill="#96be6e">${bumps}</g>
    <ellipse class="w" cx="56" cy="92" rx="22" ry="18" fill="#7aa65a" opacity=".45"/>
    <ellipse class="w" cx="92" cy="60" rx="20" ry="9" fill="#bcd88e" opacity=".6"/>
    <ellipse class="w" cx="75" cy="94" rx="24" ry="19" fill="#eeeac4" opacity=".9"/>
    <g class="ws" fill="#6f9a55" opacity=".6"><circle cx="64" cy="55" r="3.600"/><circle cx="87" cy="57" r="2.800"/><circle cx="28" cy="94" r="4"/><circle cx="121" cy="96" r="3.400"/><circle cx="112" cy="88" r="2.400"/></g>
    <path class="ws" d="${arms}" fill="none" stroke="#8ab666" stroke-width="10" stroke-linecap="round"/>
    <path class="ws" d="${hands}" fill="none" stroke="#8ab666" stroke-width="4.800" stroke-linecap="round"/>
    <g class="pen" opacity=".4">${body}${bumps}</g>
    <path class="pen" opacity=".4" d="M20 92 C 22 84 32 82 40 86 M130 92 C 128 84 118 82 110 86"/>
    <circle class="ws" cx="52" cy="41" r="10.800" fill="#e8ca6a"/><circle class="ws" cx="98" cy="41" r="10.800" fill="#e8ca6a"/>
    ${eye(52, 41, 8, 1.1)}${eye(98, 41, 8, 1.1)}
    ${blush(42, 73, 7)}${blush(108, 73, 7)}
    <circle cx="70" cy="62" r="1.400" fill="#4f6b3c"/><circle cx="80" cy="62" r="1.400" fill="#4f6b3c"/>
    <path class="pen" stroke="#4f5c3a" stroke-width="2" opacity=".8" d="M46 69 C 56 80 94 80 104 69"/>`);
}

// ---------------------------------------------------------------- dragonfly
function libel() {
  const fore = `M31 -5 C 28 -20 34 -42 42 -45 C 50 -44 50 -24 37 -5Z`;
  const hind = `M22 -5 C 10 -18 4 -38 11 -44 C 20 -46 30 -26 29 -5Z`;
  const both = (d, extra = '') => `<path d="${d}" ${extra}/><path d="${d}" transform="scale(1 -1)" ${extra}/>`;
  const tail = `M24 -4.800 L-58 -2.600 C -63 -1.500 -63 1.500 -58 2.600 L24 4.800Z`;
  const bodyParts = `<path d="${tail}"/><ellipse cx="32" cy="0" rx="13" ry="9.500"/><circle cx="48" cy="0" r="8"/><circle cx="51" cy="-6" r="5.500"/><circle cx="51" cy="6" r="5.500"/>`;
  let rings = '';
  for (let x = 14; x > -56; x -= 10) rings += `M${x} -4.500 L${x} 4.500 `;
  return sprite('crit-libel', 160, 120, 80, 60, `<g transform="translate(84 64) rotate(-8)">
    <g class="pap">${both(fore)}${both(hind)}${bodyParts}</g>
    <g class="ws" fill="#d3e6ea" opacity=".9">${both(hind)}</g>
    <g class="ws" fill="#dcecee" opacity=".9">${both(fore)}</g>
    <g class="pen" opacity=".35">${both(fore)}${both(hind)}</g>
    <g class="pen" opacity=".28" stroke-width="1">${both('M33 -7 L43 -42 M36 -20 L46 -24 M35 -30 L47 -33 M25 -7 L12 -41 M18 -18 L26 -22 M12 -29 L24 -32')}</g>
    <g class="ws" fill="#86aabb" opacity=".7">${both('M41 -40.500 l4.500 0.800 l0 2.600 l-4.500 -0.800Z')}${both('M10.500 -39.500 l4.500 -0.800 l0.800 2.600 l-4.500 0.800Z')}</g>
    <path class="ws" d="${tail}" fill="#64a9bd"/>
    <g class="ws" fill="#3f7f96" opacity=".55"><rect x="-6" y="-4.500" width="10" height="9"/><rect x="-26" y="-4" width="10" height="8"/><rect x="-46" y="-3.500" width="10" height="7"/></g>
    <path class="pen" stroke="#35606c" opacity=".45" d="${rings}"/>
    <ellipse class="ws" cx="32" cy="0" rx="13" ry="9.500" fill="#6db39a"/>
    <path class="ws" d="M24 -5 C 30 -7 36 -7 41 -5" fill="none" stroke="#b6dcc0" stroke-width="3" stroke-linecap="round" opacity=".8"/>
    <circle class="ws" cx="48" cy="0" r="8" fill="#6db39a"/>
    <circle class="ws" cx="51" cy="-6" r="5.800" fill="#4f8f96"/><circle class="ws" cx="51" cy="6" r="5.800" fill="#4f8f96"/>
    <g transform="rotate(8 51 0)">${eye(51.500, -6, 3.800, 1.05)}${eye(51.500, 6, 3.800, 1.05)}</g>
  </g>`);
}

// ---------------------------------------------------------------- robin
function roodborstje() {
  const body = `M22 66 C 22 44 38 32 56 32 C 74 32 86 42 90 56 C 98 66 100 82 92 94 C 84 106 68 109 54 107 C 34 104 22 88 22 66Z`;
  const tail = `M86 78 C 98 72 110 64 119 59 C 122 63 122 69 119 72 C 110 82 100 90 90 96Z`;
  const beak = `M24 59.500 L10.500 64.500 L25 67.500Z`;
  const legs = `M52 105 L50 119 M50 119 L43 120.500 M50 119 L56.500 120.500 M70 105 L70 119 M70 119 L63 120.500 M70 119 L76.500 120.500`;
  return sprite('crit-roodborstje', 130, 130, 65, 122, `${shadow(62, 120, 36)}
    <g class="pap"><path d="${body}"/><path d="${tail}"/><path d="${beak}"/><path d="${legs}" fill="none" stroke-width="9"/></g>
    <path class="pen" stroke="#7b6452" stroke-width="2.400" opacity=".9" d="${legs}"/>
    <path class="ws" d="${tail}" fill="#9a8468"/>
    <path class="pen" opacity=".4" d="M92 84 L117 64 M94 90 L119 70"/>
    <path class="w" d="${body}" fill="#ab9474"/>
    <ellipse class="ws" cx="68" cy="42" rx="15" ry="7" fill="#c8b592" opacity=".7"/>
    <path class="ws" fill="#f4ead6" d="M46 100 C 56 92 76 92 88 96 C 82 105 66 108 54 106.500 C 50 105 47 103 46 100Z"/>
    <path class="ws" fill="none" stroke="#b4bcb8" stroke-width="5" stroke-linecap="round" opacity=".7" d="M54 38 C 62 46 62 56 65 66 C 69 76 70 82 67 90"/>
    <path class="w" fill="#e18a4c" d="M23 64 C 23 50 32 39 44 37.500 C 54 38 60 46 60 56 C 62 66 69 74 67 86 C 65 98 53 104 43 100 C 30 94 23 80 23 64Z"/>
    <ellipse class="ws" cx="50" cy="76" rx="11" ry="13" fill="#eeab6c" opacity=".7"/>
    <ellipse class="ws" cx="34" cy="80" rx="8" ry="11" fill="#cf7440" opacity=".4"/>
    <path class="ws" fill="#927c60" d="M64 58 C 80 54 94 66 96 84 C 86 92 72 88 64 76 C 60 70 60 62 64 58Z"/>
    <path class="pen" opacity=".4" d="M68 66 C 76 68 84 74 90 82 M66 74 C 72 78 78 82 84 86"/>
    <path class="pen" opacity=".4" d="${body}"/>
    <path d="${beak}" fill="#6b5444" stroke="#6b5444" stroke-width="1.500" stroke-linejoin="round"/>
    ${eye(41, 53, 5.200)}${blush(36, 68, 5)}`);
}

// ---------------------------------------------------------------- hedgehog
function egel() {
  const cx = 98, cy = 78, rx = 51, ry = 43;
  const rad = Math.PI / 180;
  const pts = [];
  const n = 14;
  for (let i = 0; i <= n * 2; i++) {
    const a = (192 + (i / (n * 2)) * (388 - 192)) * rad;
    const out = i % 2 ? 10 : 0;
    const aa = a + (i % 2 ? 4 * rad : 0);
    pts.push(`${f(cx + Math.cos(aa) * (rx + out))} ${f(cy + Math.sin(aa) * (ry + out))}`);
  }
  const spikes = `M${pts.join(' L')} L140 101 L58 101Z`;
  let quillsD = '', quillsL = '';
  const r = (function () { let s = 77; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; })();
  [0.14, 0.3, 0.46, 0.62, 0.78, 0.93].forEach((k, row) => {
    const m = Math.round(4 + k * 15);
    for (let i = 0; i < m; i++) {
      const a = (196 + ((i + (row % 2) * 0.5 + r() * 0.4) / m) * (386 - 196)) * rad;
      const lean = 0.3 * (1 - k);
      const x0 = cx + Math.cos(a) * rx * k, y0 = cy + Math.sin(a) * ry * k;
      const x1 = cx + Math.cos(a + lean) * rx * (k + 0.15), y1 = cy + Math.sin(a + lean) * ry * (k + 0.15);
      if (x0 < 72 && y0 > 62) continue;
      const seg = `M${f(x0)} ${f(y0)} L${f(x1)} ${f(y1)} `;
      if ((i + row) % 2 === 0) quillsL += seg; else quillsD += seg;
    }
  });
  const face = `M62 64 C 46 64 30 80 20 89 C 15 94 18 100 26 101 C 40 104 58 103 70 98 C 76 88 72 70 62 64Z`;
  const feet = `<ellipse cx="60" cy="105" rx="7.500" ry="4"/><ellipse cx="78" cy="106" rx="7.500" ry="4"/><ellipse cx="118" cy="106" rx="7.500" ry="4"/><ellipse cx="135" cy="104" rx="7.500" ry="4"/>`;
  return sprite('crit-egel', 170, 120, 85, 110, `${shadow(88, 108, 62)}
    <g class="pap"><path d="${spikes}"/><path d="${face}"/>${feet}<circle cx="19" cy="93" r="5"/><circle cx="64" cy="63" r="9"/></g>
    <g class="ws" fill="#d9b892">${feet}</g>
    <ellipse class="ws" cx="100" cy="98" rx="44" ry="7.500" fill="#e6cfa8"/>
    <path class="ws" d="${spikes}" fill="#967a62"/>
    <ellipse class="w" cx="112" cy="58" rx="30" ry="20" fill="#b39a7e" opacity=".55"/>
    <ellipse class="w" cx="100" cy="92" rx="42" ry="8" fill="#7d6452" opacity=".3"/>
    <g class="ws" fill="none" stroke-linecap="round" stroke-width="2.600">
      <path d="${quillsD}" stroke="#6b5444" opacity=".7"/><path d="${quillsL}" stroke="#eddcba" opacity=".9"/></g>
    <path class="w" d="${face}" fill="#e8d2ac"/>
    <ellipse class="ws" cx="56" cy="78" rx="10" ry="8" fill="#f2e4c6" opacity=".7"/>
    <path class="pen" opacity=".4" d="${face}"/>
    <circle class="ws" cx="64" cy="63" r="9" fill="#c9a480"/><circle class="ws" cx="64" cy="64" r="4.800" fill="#e3aaa0"/>
    <circle class="ws" cx="19" cy="93" r="5" fill="#4a3a36"/><circle cx="17.500" cy="91.500" r="1.400" fill="${HI}" opacity=".9"/>
    ${eye(43, 81, 4.800)}${blush(52, 92, 6)}
    <path class="pen" stroke="#6b4f40" stroke-width="1.600" opacity=".85" d="M27 99 q 6 3 11 -2.500"/>`);
}

// ---------------------------------------------------------------- little owl
function uil() {
  const body = `M30 66 C 28 40 48 24 75 24 C 102 24 122 40 120 66 C 124 100 120 132 104 148 C 92 156 58 156 46 148 C 30 132 26 100 30 66Z`;
  const wing = `M32 84 C 25 104 29 132 44 147 C 51 136 53 112 47 90 C 43 84 36 82 32 84Z`;
  const branch = `M20 153 C 50 148 100 150 130 154 C 135 158 133 163 128 165 C 100 162 50 162 24 166 C 17 164 16 156 20 153Z`;
  const mir = (d, extra = '') => `<path d="${d}" ${extra}/><path d="${d}" transform="translate(150 0) scale(-1 1)" ${extra}/>`;
  const dots = [[50, 38], [62, 33], [75, 31], [88, 33], [100, 38], [42, 46], [108, 46], [68, 40], [82, 40]];
  const wdots = [[37, 100], [40, 114], [44, 128], [36, 124], [45, 102]];
  const streaks = [[62, 104], [75, 100], [88, 104], [68, 118], [82, 118], [60, 130], [75, 132], [90, 130]];
  return sprite('crit-uil', 150, 180, 75, 170, `<ellipse class="softS" cx="75" cy="166" rx="48" ry="3" fill="#6f8a5c" opacity=".3"/>
    <g class="pap"><path d="${body}"/><path d="${branch}"/></g>
    <path class="w" d="${branch}" fill="${P.bark}"/>
    <path class="pen" opacity=".45" d="M30 157 C 50 154 70 155 90 156 M100 160 C 110 160 118 160 126 161"/>
    <path class="w" d="${body}" fill="#a38a6c"/>
    <ellipse class="w" cx="96" cy="38" rx="20" ry="9" fill="#bda688" opacity=".6"/>
    <path class="w" fill="#f1e5ca" d="M54 92 C 49 112 53 138 66 150 L 84 150 C 97 138 101 112 96 92 C 84 84 66 84 54 92Z"/>
    <g class="ws" fill="#9a8064" opacity=".75">${streaks.map(([x, y]) => `<path d="M${x} ${y - 5} C ${x + 3} ${y - 1} ${x + 2.500} ${y + 4} ${x} ${y + 6} C ${x - 2.500} ${y + 4} ${x - 3} ${y - 1} ${x} ${y - 5}Z"/>`).join('')}</g>
    <g class="ws" fill="#866e56">${mir(wing)}</g>
    <g fill="#f1e5ca" opacity=".9">${wdots.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.600"/><circle cx="${150 - x}" cy="${y}" r="2.600"/>`).join('')}</g>
    <g fill="#f1e5ca" opacity=".9">${dots.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.200"/>`).join('')}</g>
    <g class="ws" fill="#f0e3c8"><circle cx="55" cy="67" r="21"/><circle cx="95" cy="67" r="21"/></g>
    <g class="ws" fill="none" stroke="#fbf3e0" stroke-width="4.500" stroke-linecap="round"><path d="M33 51 C 44 40 62 42 73 54"/><path d="M117 51 C 106 40 88 42 77 54"/></g>
    <path class="pen" opacity=".4" d="${body}"/>
    <circle class="ws" cx="55" cy="68" r="14" fill="#ecc650"/><circle class="ws" cx="95" cy="68" r="14" fill="#ecc650"/>
    ${eye(55, 68, 9.500, 1.08)}${eye(95, 68, 9.500, 1.08)}
    ${blush(42, 86, 6.500)}${blush(108, 86, 6.500)}
    <path class="ws" fill="#dcae5c" d="M75 73 C 69.500 77 70.500 85 75 90 C 79.500 85 80.500 77 75 73Z"/>
    <g class="ws" fill="none" stroke="#dcae5c" stroke-width="4" stroke-linecap="round"><path d="M57.500 151 L56.500 156.500 M62.500 151 L62.500 157.500 M67.500 151 L68.500 156.500 M82.500 151 L81.500 156.500 M87.500 151 L87.500 157.500 M92.500 151 L93.500 156.500"/></g>`);
}

// ---------------------------------------------------------------- firefly
function vuurvliegje() {
  return sprite('crit-vuurvliegje', 90, 90, 45, 45, `<defs><radialGradient id="critGlow">
      <stop offset="0" stop-color="#fffbd0" stop-opacity="1"/><stop offset=".3" stop-color="#fbea86" stop-opacity=".95"/>
      <stop offset=".58" stop-color="#f7de72" stop-opacity=".62"/><stop offset=".82" stop-color="#f4d976" stop-opacity=".22"/>
      <stop offset="1" stop-color="#f1d282" stop-opacity="0"/></radialGradient></defs>
    <circle cx="45" cy="49" r="40" fill="url(#critGlow)"/>
    <g transform="translate(46 43) rotate(-32) scale(1.2)">
      <g class="ws" fill="#f6f1e2" opacity=".75"><ellipse cx="-11" cy="2" rx="9" ry="4.500" transform="rotate(38 -11 2)"/><ellipse cx="11" cy="2" rx="9" ry="4.500" transform="rotate(-38 11 2)"/></g>
      <path class="pen" stroke="#5a4636" stroke-width="1.300" opacity=".8" d="M-3 -15 C -5 -20 -8 -22 -11 -22 M3 -15 C 5 -20 8 -22 11 -22"/>
      <ellipse class="ws" cx="0" cy="13" rx="7.500" ry="7" fill="#f8f58c"/>
      <ellipse cx="0" cy="15" rx="4.500" ry="3.800" fill="#fffde6"/>
      <ellipse class="ws" cx="0" cy="2" rx="7" ry="11" fill="#6f5848"/>
      <path class="pen" stroke="#3f302a" stroke-width="1" opacity=".5" d="M0 -7 Q 0.800 2 0 11"/>
      <ellipse class="ws" cx="0" cy="-11" rx="6.800" ry="5" fill="#d98f70"/>
      <circle cx="-2.800" cy="-12.500" r="1.700" fill="${DARK}"/><circle cx="2.800" cy="-12.500" r="1.700" fill="${DARK}"/>
      <circle cx="-3.300" cy="-13" r=".6" fill="${HI}"/><circle cx="2.300" cy="-13" r=".6" fill="${HI}"/>
    </g>`);
}

// ---------------------------------------------------------------- red squirrel
function eekhoorn() {
  const tail = `M94 152 C 116 158 140 142 142 112 C 144 88 142 62 134 46 C 126 30 108 27 101 38 C 97 46 103 52 109 54 C 114 62 114 80 110 96 C 106 114 102 126 96 134Z`;
  const body = `M62 150 C 52 140 50 118 56 100 C 58 88 64 80 74 80 C 90 82 104 100 108 122 C 110 138 104 152 90 154 C 80 156 68 155 62 150Z`;
  const head = `M84 62 C 84 48 72 42 60 42 C 48 42 38 50 34 60 C 30 64 27 70 30 74 C 33 79 40 80 46 82 C 54 86 66 86 74 82 C 80 78 84 72 84 62Z`;
  const earF = `M67 46 C 65 37 68 28 73 21 C 78 28 80 38 79 50Z`;
  const earB = `M53 45 C 51 37 53 30 57 25 C 61 31 63 38 64 44Z`;
  const foot = `<ellipse cx="66" cy="153" rx="20" ry="6.500"/>`;
  const nut = `<g transform="rotate(-18 42 100)"><ellipse cx="42" cy="104" rx="8" ry="10"/><path d="M32.500 100 C 32.500 91 51.500 91 51.500 100 C 46 103 38 103 32.500 100Z"/></g>`;
  return sprite('crit-eekhoorn', 160, 170, 80, 160, `${shadow(82, 158, 48)}
    <g class="pap"><path d="${tail}"/><path d="${body}"/><path d="${head}"/><path d="${earF}"/><path d="${earB}"/>${foot}${nut}</g>
    <path class="w" d="${tail}" fill="#c9774a"/>
    <path class="w" d="M106 140 C 122 136 131 122 131 106 C 133 86 130 64 124 52 C 120 44 114 40 109 42" fill="none" stroke="#e6a676" stroke-width="10" stroke-linecap="round" opacity=".7"/>
    <path class="ws" d="M100 146 C 112 148 124 142 130 132" fill="none" stroke="#b0633c" stroke-width="6" stroke-linecap="round" opacity=".4"/>
    <path class="pen" opacity=".4" d="M138 126 l4 5 M142 104 l5 2 M142 82 l5 -1 M139 60 l5 -3 M130 42 l4 -5 M116 32 l1 -6 M102 36 l-5 -3"/>
    <path class="pen" opacity=".35" d="${tail}"/>
    <path class="ws" d="${earB}" fill="#b9693f"/>
    <path class="w" d="${body}" fill="#cf7e50"/>
    <ellipse class="w" cx="90" cy="128" rx="18" ry="22" fill="#b9693f" opacity=".45"/>
    <path class="pen" opacity=".4" d="M74 118 C 82 106 100 110 104 126"/>
    <path class="ws" fill="#f6ead2" d="M60 92 C 53 108 55 132 66 147 C 73 140 77 120 75 100 C 73 92 66 88 60 92Z"/>
    <g class="ws" fill="#dd9462">${foot}</g>
    <path class="pen" opacity=".4" d="${body}"/>
    <path class="ws" d="${earF}" fill="#cf7e50"/>
    <path class="ws" d="M70.500 45 C 69.500 38 71 32 73.500 27 C 76 33 77 39 76.500 46Z" fill="#e8b3aa" opacity=".8"/>
    <path class="pen" opacity=".5" d="M73 22 l-2 -5 M73.500 21 l1.500 -5 M57 26 l-1.500 -4 M57.500 25.500 l1.500 -4"/>
    <path class="w" d="${head}" fill="#d48556"/>
    <ellipse class="ws" cx="68" cy="50" rx="11" ry="6" fill="#e6a878" opacity=".7"/>
    <path class="ws" fill="#f6ead2" d="M31 72 C 35 80 48 85 60 81 C 58 73 48 68 38 68Z"/>
    <path class="pen" opacity=".4" d="${head}"/>
    <g class="ws">${nut.replace('<ellipse', '<ellipse fill="#dab06a"').replace('<path', '<path fill="#9a7a5a"')}</g>
    <path class="pen" opacity=".5" d="M38 89 l-3 -5"/>
    <path class="ws" d="M80 96 C 72 102 64 106 54 106" fill="none" stroke="#c9774a" stroke-width="10" stroke-linecap="round"/>
    <circle class="ws" cx="52" cy="106" r="5.500" fill="#dd9462"/>
    <circle class="ws" cx="46" cy="96" r="4.500" fill="#dd9462"/>
    ${eye(50, 61, 6.200)}${blush(60, 73, 6)}
    <circle class="ws" cx="30" cy="71" r="3.200" fill="#7a5548"/>
    <path class="pen" stroke="#6b4f40" stroke-width="1.500" opacity=".8" d="M32 76 q 4 3 8 0"/>
    <path class="pen" opacity=".35" stroke-width="1.100" d="M38 72 L20 68 M38 74 L22 78"/>`);
}

// ---------------------------------------------------------------- mole
function mol() {
  const hill = `M12 108 C 18 86 44 66 80 66 C 116 66 142 86 148 108 C 120 113 40 113 12 108Z`;
  const mole = `M51 88 C 46 54 58 28 80 28 C 102 28 114 54 109 88Z`;
  const paw = `M38 84 C 31 76 36 64 47 64 C 56 64 61 74 56 85Z`;
  const mir = (d, extra = '') => `<path d="${d}" ${extra}/><path d="${d}" transform="translate(160 0) scale(-1 1)" ${extra}/>`;
  return sprite('crit-mol', 160, 120, 80, 110, `${shadow(80, 108, 70)}
    <g class="pap"><path d="${hill}"/><path d="${mole}"/>${mir(paw)}</g>
    <path class="w" d="${hill}" fill="${P.soil1}"/>
    <ellipse class="w" cx="46" cy="98" rx="26" ry="9" fill="${P.soil2}" opacity=".55"/>
    <ellipse class="w" cx="116" cy="84" rx="20" ry="8" fill="#cba98a" opacity=".7"/>
    <path class="w" d="${mole}" fill="#857874"/>
    <ellipse class="ws" cx="92" cy="40" rx="13" ry="7" fill="#a59994" opacity=".7"/>
    <ellipse class="ws" cx="64" cy="72" rx="10" ry="12" fill="#6f6360" opacity=".4"/>
    <path class="pen" opacity=".4" d="${mole}"/>
    <path class="ws" fill="${P.soil2}" d="M40 90 C 56 80 104 80 120 90 C 104 97 56 97 40 90Z"/>
    <g class="ws" fill="#e9b1a8">${mir(paw)}</g>
    <g class="ws" fill="none" stroke="#f8eedb" stroke-width="3.400" stroke-linecap="round">${mir('M39 80 L35 87 M44 83 L42 90 M50 84 L50 91 M55 82 L57 89')}</g>
    <g class="pen" opacity=".4">${mir(paw)}</g>
    <path class="ws" fill="#ecb6ac" d="M67 58 C 68 48 92 48 93 58 C 93 68 86 73 80 73 C 74 73 67 68 67 58Z"/>
    <ellipse class="ws" cx="80" cy="55.500" rx="5.200" ry="4" fill="#d47f86"/>
    <circle cx="78.500" cy="54.300" r="1.200" fill="${HI}" opacity=".8"/>
    ${eye(65, 47, 3.200)}${eye(95, 47, 3.200)}
    ${blush(59, 60, 5.500)}${blush(101, 60, 5.500)}
    <path class="pen" stroke="#8a5f58" stroke-width="1.500" opacity=".85" d="M80 59.500 L80 63 M74.500 64 q 2.800 3.800 5.500 -0.800 q 2.800 4.600 5.500 0.800"/>
    <path class="pen" opacity=".35" stroke-width="1.100" d="M68 64 L54 66 M68 67 L56 72 M92 64 L106 66 M92 67 L104 72"/>
    <g class="ws" fill="${P.soil2}"><circle cx="26" cy="100" r="3"/><circle cx="132" cy="98" r="3.400"/><circle cx="100" cy="103" r="2.400"/><circle cx="64" cy="104" r="2.600"/><circle cx="142" cy="109" r="2.600"/><circle cx="14" cy="110" r="2.400"/></g>
    <path class="pen" opacity=".4" d="${hill}"/>`);
}

// ---------------------------------------------------------------- wood mouse
function muis() {
  const body = `<ellipse cx="74" cy="64" rx="33" ry="25"/>`;
  const head = `M58 50 C 50 40 34 44 24 54 C 18 60 13 65 14 69 C 16 74 26 78 38 78 C 50 78 60 70 60 60 C 60 56 60 53 58 50Z`;
  const ears = `<circle cx="34" cy="37" r="10.500"/><circle cx="52" cy="37" r="13.500"/>`;
  const tail = `M104 78 C 116 85 121 70 113 59 C 108 51 111 44 117 41`;
  const feet = `<ellipse cx="46" cy="87" rx="6.500" ry="3.600"/><ellipse cx="84" cy="88.500" rx="11" ry="4"/>`;
  return sprite('crit-muis', 130, 100, 65, 92, `${shadow(66, 90, 44)}
    <g class="pap">${body}<path d="${head}"/>${ears}${feet}<path d="${tail}" fill="none" stroke-width="11"/></g>
    <path class="ws" d="${tail}" fill="none" stroke="#d9aa9a" stroke-width="4.200" stroke-linecap="round"/>
    <circle class="ws" cx="34" cy="37" r="10.500" fill="#ae875e"/><circle class="ws" cx="34" cy="38" r="6.500" fill="#e8b3aa"/>
    <g class="w" fill="#b98f64">${body}</g>
    <ellipse class="w" cx="84" cy="50" rx="18" ry="9" fill="#d3b088" opacity=".6"/>
    <ellipse class="w" cx="62" cy="74" rx="18" ry="10" fill="#a07850" opacity=".35"/>
    <path class="ws" fill="#f7eedc" d="M46 80 C 60 86 86 88 102 80 C 94 91 56 92 46 86Z"/>
    <g class="ws" fill="#e9b7aa">${feet}</g>
    <path class="pen" opacity=".4" d="M44 66 C 46 46 70 36 90 42 C 104 48 110 64 104 78"/>
    <path class="w" d="${head}" fill="#bf9569"/>
    <path class="ws" fill="#f7eedc" d="M15 70 C 22 78 38 80 50 76 C 44 70 30 66 20 66Z"/>
    <path class="pen" opacity=".4" d="${head}"/>
    <circle class="ws" cx="52" cy="37" r="13.500" fill="#b98f64"/><circle class="ws" cx="52" cy="38" r="8.800" fill="#e8b3aa"/>
    <g class="pen" opacity=".35"><circle cx="52" cy="37" r="13.500"/></g>
    ${eye(33, 58, 5)}${blush(42, 68, 5)}
    <circle class="ws" cx="14" cy="68" r="3.200" fill="#d98a90"/>
    <path class="pen" stroke="#6b4f40" stroke-width="1.400" opacity=".8" d="M18 73 q 4 3 8 0"/>
    <path class="pen" opacity=".35" stroke-width="1.100" d="M21 68 L9 62 M21 70 L8 71 M22 72 L11 79"/>`);
}

// ---------------------------------------------------------------- bat
function vleermuis() {
  const wing = `M75 55 C 64 45 54 37 46 33 C 34 33 22 39 13 47 C 20 51 26 57 30 69 C 36 63 44 63 51 77 C 57 69 66 69 74 79Z`;
  const arm = `M75 55 C 64 45 54 37 46 33 C 34 33 22 39 13 47`;
  const ear = `M72 40 C 65 31 65 20 69 14 C 78 18 82 28 83 36Z`;
  const mir = (d, extra = '') => `<path d="${d}" ${extra}/><path d="${d}" transform="translate(170 0) scale(-1 1)" ${extra}/>`;
  return sprite('crit-vleermuis', 170, 110, 85, 55, `
    <g class="pap">${mir(wing)}${mir(ear)}<circle cx="85" cy="46" r="16.500"/><ellipse cx="85" cy="67" rx="15" ry="19"/></g>
    <g class="w" fill="#b59c8c">${mir(wing)}</g>
    <g class="ws" fill="#c9b3a2" opacity=".6">${mir('M48 40 C 40 40 30 44 24 50 C 30 52 34 56 36 60 C 40 54 46 48 48 40Z')}</g>
    <g class="pen" opacity=".4">${mir('M46 33 L30 69 M46 33 L51 77 M46 33 L74 79')}</g>
    <g class="ws" fill="none" stroke="#8a705e" stroke-width="4" stroke-linecap="round" opacity=".85">${mir(arm)}</g>
    <g class="pen" opacity=".35">${mir(wing)}</g>
    <path class="pen" stroke="#6b5444" stroke-width="2" opacity=".8" d="M80 84 L79 90 M90 84 L91 90"/>
    <ellipse class="ws" cx="85" cy="67" rx="15" ry="19" fill="#8f7462"/>
    <ellipse class="ws" cx="85" cy="70" rx="9" ry="12" fill="#bca08a" opacity=".8"/>
    <g class="ws" fill="#8f7462">${mir(ear)}</g>
    <g class="ws" fill="#ddb0a2" opacity=".85">${mir('M73 37 C 69 31 69 24 71 19 C 76 23 79 29 80 35Z')}</g>
    <circle class="ws" cx="85" cy="46" r="16.500" fill="#997d69"/>
    <ellipse class="ws" cx="91" cy="37" rx="7" ry="4" fill="#b59a86" opacity=".7"/>
    <g class="pen" opacity=".35"><circle cx="85" cy="46" r="16.500"/></g>
    ${eye(78.500, 46, 4.600)}${eye(91.500, 46, 4.600)}
    ${blush(73.500, 54, 4)}${blush(96.500, 54, 4)}
    <ellipse cx="85" cy="52" rx="2" ry="1.500" fill="#6b4f40"/>
    <path class="pen" stroke="#5a4036" stroke-width="1.400" opacity=".85" d="M81 55.500 q 4 3.500 8 0"/>`);
}

// ---------------------------------------------------------------- rainbow
function regenboog() {
  const cols = ['#dc8f86', '#e8b07c', '#eed88e', '#aacb8c', '#9ac4d2', '#9aa8d4', '#b8a2d2'];
  const arcs = cols.map((c, i) => {
    const r = 338 - i * 15;
    return `<path d="M${380 - r} 374 A ${r} ${r} 0 0 1 ${380 + r} 374" fill="none" stroke="${c}" stroke-width="16.500"/>`;
  }).join('');
  return sprite('crit-regenboog', 760, 380, 380, 370, `<defs>
      <linearGradient id="critRbFade" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="380">
        <stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="#fff"/><stop offset=".93" stop-color="#fff" stop-opacity="0"/></linearGradient>
      <mask id="critRbMask" maskUnits="userSpaceOnUse" x="0" y="0" width="760" height="380"><rect width="760" height="380" fill="url(#critRbFade)"/></mask>
      <filter id="critRbSoft" x="-5%" y="-8%" width="110%" height="116%" color-interpolation-filters="sRGB">
        <feTurbulence type="fractalNoise" baseFrequency="0.011" numOctaves="3" seed="4" result="n"/>
        <feDisplacementMap in="SourceGraphic" in2="n" scale="9" xChannelSelector="R" yChannelSelector="G"/>
        <feGaussianBlur stdDeviation="2.8" result="d"/>
        <feColorMatrix in="n" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 1.6 0 -0.2" result="bl"/>
        <feComposite in="d" in2="bl" operator="arithmetic" k1=".42" k2=".7" k3="0" k4="0"/>
      </filter>
    </defs>
    <g mask="url(#critRbMask)"><g filter="url(#critRbSoft)" opacity=".7">${arcs}</g></g>`);
}

export default [
  lieveheersbeestje(), slak(), vlinder(), bij(), regenworm(), kikker(), libel(), roodborstje(),
  egel(), uil(), vuurvliegje(), eekhoorn(), mol(), muis(), vleermuis(), regenboog(),
];
