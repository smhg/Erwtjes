// The ten cats: sitting, blinking, sleeping and a face for counters and books.
// One drawing, written as functions of the coat (CATS in js/core/data.js), so every cat is the same
// friendly animal in a different coat. Baked by dev/bake.mjs into img/cats/.
import { sprite, P } from './wc.js';
import { CATS } from '../js/core/data.js';

const INK = '#3f302a';
const WHITE = '#fffaf0';

// ---------------------------------------------------------------- small helpers
const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const mix = (a, b, t) => {
  const A = rgb(a), B = rgb(b);
  return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('');
};
const lum = (c) => { const [r, g, b] = rgb(c); return (r * 0.3 + g * 0.59 + b * 0.11) / 255; };
const n = (v) => Math.round(v * 100) / 100;
// pencil line (the .pen class sets stroke, width and opacity in CSS, so overrides go in style)
const pen = (d, o = {}) => `<path class="pen" style="stroke:${o.stroke || P.pencil};stroke-width:${o.w || 1.4};opacity:${o.o ?? 0.45}" d="${d}"/>`;

// Things that differ per cat beyond the coat table.
const LOOK = {
  tijger: { bold: true },
  wolkje: { mitts: true },
};

// Working colours of one coat.
function tones(cat) {
  const c = { ...cat.coat, ...(LOOK[cat.id] || {}) };
  c.id = cat.id;
  c.isDark = lum(c.base) < 0.45;          // dark fur: details are drawn light on dark
  c.isPale = lum(c.base) > 0.85;          // nearly paper-coloured fur: needs more pencil and shading
  c.head = mix(c.base, c.light, c.isDark ? 0.06 : 0.14);
  c.coat = c.kind === 'fluffy' ? mix(c.base, c.dark, 0.6) : c.base;  // body colour (pale fluff needs a tint to show)
  c.shade = c.isPale ? mix(c.base, c.dark, 0.75) : mix(c.base, c.dark, 0.6);
  c.line = c.isDark ? mix(c.base, WHITE, 0.45) : P.pencil;
  c.lineO = c.isDark ? 0.4 : c.isPale ? 0.6 : 0.42;
  c.earIn = c.isDark ? mix('#e8b3aa', c.base, 0.3) : '#e8b3aa';
  c.blush = c.isDark ? '#d9838a' : P.blush;
  c.lidLine = mix(c.eye, WHITE, lum(c.eye) < 0.6 ? 0.65 : 0.25);   // closed eyes on dark fur
  return c;
}

// ---------------------------------------------------------------- head
// Head coordinates: origin in the middle of the skull, 108 wide, 85 high, ears up to y -63.
const HEAD = 'M-54 4 C -56 -26 -31 -43 0 -43 C 31 -43 56 -26 54 4 C 53 31 30 42 0 42 C -30 42 -53 31 -54 4Z';
const EAR_L = 'M-50 -15 C -53 -37 -49 -56 -43 -63 C -31 -57 -18 -48 -10 -38Z';
const EAR_R = 'M10 -38 C 18 -48 31 -57 43 -63 C 49 -56 53 -37 50 -15Z';
const EARIN_L = 'M-45 -24 C -47 -39 -45 -50 -42 -55 C -35 -51 -27 -45 -21 -39Z';
const EARIN_R = 'M21 -39 C 27 -45 35 -51 42 -55 C 45 -50 47 -39 45 -24Z';
const TUFT_L = 'M-47 0 C -55 7 -61 11 -68 12 C -63 17 -61 21 -64 28 C -57 27 -53 31 -52 38 C -45 36 -40 31 -37 24Z';
const TUFT_R = 'M47 0 C 55 7 61 11 68 12 C 63 17 61 21 64 28 C 57 27 53 31 52 38 C 45 36 40 31 37 24Z';
const TOPKNOT = 'M-9 -38 C -8 -47 -4 -52 1 -55 C 1 -51 4 -49 8 -49 C 7 -45 8 -42 9 -38Z';

const EX = 23, EY = 5; // eye position (mirrored)

function eye(c, x, mode, onDark, s) {
  const y = EY;
  if (mode === 'happy') {   // closed, smiling: an arch
    return pen(`M${n(x - 9 * s)} ${n(y + 4)} q${n(9 * s)} ${n(-12 * s)} ${n(18 * s)} 0`,
      { stroke: onDark ? c.lidLine : '#4f3d33', w: onDark ? 3 : 2.5, o: onDark ? 1 : 0.92 });
  }
  if (mode === 'sleep') {   // closed, asleep: a little bowl
    return pen(`M${n(x - 8.5 * s)} ${n(y + 1)} q${n(8.5 * s)} ${n(8 * s)} ${n(17 * s)} 0`,
      { stroke: onDark ? c.lidLine : '#4f3d33', w: onDark ? 2.8 : 2.4, o: onDark ? 1 : 0.9 });
  }
  const ring = c.eye.toLowerCase() !== INK;
  let m = '';
  if (ring && onDark) {
    m += `<ellipse cx="${x}" cy="${y}" rx="${n(10.6 * s)}" ry="${n(12.6 * s)}" fill="${c.eye}"/>`
      + `<ellipse cx="${x}" cy="${n(y - 0.3)}" rx="${n(7.7 * s)}" ry="${n(9.9 * s)}" fill="${INK}"/>`;
  } else if (ring) {
    m += `<ellipse cx="${x}" cy="${y}" rx="${n(10.4 * s)}" ry="${n(12.4 * s)}" fill="${INK}"/>`
      + `<ellipse cx="${x}" cy="${n(y + 0.2)}" rx="${n(9.3 * s)}" ry="${n(11.3 * s)}" fill="${c.eye}"/>`
      + `<ellipse cx="${x}" cy="${n(y - 0.6)}" rx="${n(7.4 * s)}" ry="${n(9.5 * s)}" fill="${INK}"/>`;
  } else {
    m += `<ellipse cx="${x}" cy="${y}" rx="${n(9.8 * s)}" ry="${n(12 * s)}" fill="${INK}"/>`;
  }
  m += `<circle cx="${n(x - 3.6 * s)}" cy="${n(y - 5 * s)}" r="${n(3.6 * s)}" fill="${WHITE}"/>`
    + `<circle cx="${n(x + 3.7 * s)}" cy="${n(y + 5.6 * s)}" r="${n(1.8 * s)}" fill="${WHITE}" opacity=".85"/>`;
  return m;
}

// mode: 'open' | 'happy' | 'sleep'. Returns the halo shapes and the painting.
function head(c, uid, mode) {
  const k = c.kind;
  const clip = `ch-${uid}`;
  const es = c.kitten ? 1.08 : 1;
  let earL = c.base, earR = c.base;
  if (k === 'point') { earL = c.dark; earR = c.dark; }
  if (k === 'calico') { earL = c.dark; earR = c.mid; }
  if (k === 'moon') { earL = mix(c.base, c.dark, 0.5); earR = earL; }

  let halo = `<path d="${EAR_L}"/><path d="${EAR_R}"/><path d="${HEAD}"/>`;
  let m = `<clipPath id="${clip}"><path d="${HEAD}"/></clipPath>`;

  // ears
  m += `<path class="ws" fill="${earL}" d="${EAR_L}"/><path class="ws" fill="${earR}" d="${EAR_R}"/>`;
  m += `<path class="ws" fill="${c.earIn}" d="${EARIN_L}"/><path class="ws" fill="${c.earIn}" d="${EARIN_R}"/>`;
  if (k === 'fluffy') {
    halo += `<path d="${TUFT_L}"/><path d="${TUFT_R}"/><path d="${TOPKNOT}"/>`;
    m += `<path class="ws" fill="${c.base}" d="${TUFT_L}"/><path class="ws" fill="${c.base}" d="${TUFT_R}"/>`;
    m += pen('M-43 -28 L-36 -44 M-38 -27 L-30 -40 M43 -28 L36 -44 M38 -27 L30 -40', { stroke: WHITE, w: 1.6, o: 0.9 });
  }

  // skull
  m += `<path class="w" fill="${c.head}" d="${HEAD}"/>`;

  // coat pattern, cut to the skull and washed together with it
  let pat = '';
  if (k === 'tabby') {
    const sw = c.bold ? 6.5 : 5.5;
    pat += `<g fill="none" stroke="${c.dark}" stroke-width="${sw}" stroke-linecap="round" opacity="${c.bold ? 0.9 : 0.82}">`
      + '<path d="M-12 -48 L-11 -30"/><path d="M0 -49 L0 -26"/><path d="M12 -48 L11 -30"/>'
      + '<path d="M-60 -4 L-44 -2"/><path d="M-60 10 L-45 9"/><path d="M60 -4 L44 -2"/><path d="M60 10 L45 9"/>'
      + (c.bold ? '<path d="M-58 23 L-46 20"/><path d="M58 23 L46 20"/>' : '')
      + '</g>';
  }
  if (k === 'calico') {
    pat += `<path fill="${c.dark}" opacity=".9" d="M-64 -52 L-5 -52 C -4 -36 -10 -22 -22 -15 C -36 -8 -50 -10 -64 -4Z"/>`;
    pat += `<path fill="${c.mid}" opacity=".95" d="M9 -52 L64 -52 L64 12 C 56 22 46 26 38 20 C 46 8 44 -8 30 -14 C 18 -19 10 -32 9 -52Z"/>`;
  }
  if (k === 'point') {
    pat += `<ellipse cx="0" cy="9" rx="36" ry="25" fill="${c.dark}" opacity=".4"/>`;
    pat += `<ellipse cx="0" cy="20" rx="24" ry="18" fill="${c.dark}" opacity=".62"/>`;
  }
  if (k === 'moon') {
    pat += `<ellipse cx="-30" cy="24" rx="26" ry="18" fill="${c.dark}" opacity=".35"/>`;
  }
  if (k === 'fluffy') {
    pat += `<ellipse cx="-34" cy="26" rx="22" ry="16" fill="${c.dark}" opacity=".5"/>`;
  }
  if (pat) m += `<g class="w"><g clip-path="url(#${clip})">${pat}</g></g>`;

  // light from the upper right
  if (k !== 'calico') {
    m += `<ellipse class="ws" cx="22" cy="-24" rx="20" ry="11" fill="${mix(c.head, c.light, 0.6)}" opacity="${c.isDark ? 0.3 : 0.45}"/>`;
  }
  if (k === 'fluffy') m += `<path class="ws" fill="${c.light}" d="${TOPKNOT}"/>`;
  m += pen(HEAD, { stroke: c.line, o: c.isPale ? 0.55 : c.isDark ? 0.3 : 0.4 });

  // muzzle
  if (k === 'tuxedo') {
    m += `<path class="ws" fill="${c.light}" d="M0 -14 C 4 -4 9 5 20 13 C 28 20 27 33 15 38 C 6 41 -6 41 -15 38 C -27 33 -28 20 -20 13 C -9 5 -4 -4 0 -14Z"/>`;
  } else if (k === 'solid') {
    m += `<ellipse class="ws" cx="0" cy="25" rx="21" ry="13" fill="${mix(c.light, WHITE, 0.14)}" opacity="${c.kitten ? 0.85 : 0.6}"/>`;
  } else if (k === 'point') {
    m += `<ellipse class="ws" cx="0" cy="26" rx="17" ry="10.5" fill="${mix(c.dark, c.base, 0.5)}" opacity=".75"/>`;
  } else {
    m += `<ellipse class="ws" cx="0" cy="24" rx="23" ry="14" fill="${c.light}"/>`;
  }

  // moon mark
  if (k === 'moon') {
    m += `<path class="ws" fill="${P.ochre}" d="M-2 -37 C -10 -34 -12 -24 -5 -19 C 1 -15 9 -17 11 -24 C 6 -20 0 -21 -2 -26 C -4 -30 -4 -34 -2 -37Z"/>`;
  }

  // blush
  m += `<circle class="ws" cx="-38" cy="21" r="9.5" fill="${c.blush}" opacity="${c.isDark ? 0.42 : 0.5}"/>`
    + `<circle class="ws" cx="38" cy="21" r="9.5" fill="${c.blush}" opacity="${c.isDark ? 0.42 : 0.5}"/>`;

  // eyes
  m += eye(c, -EX, mode, c.isDark, es) + eye(c, EX, mode, c.isDark, es);

  // nose, mouth, whiskers
  const mouthOnDark = c.isDark && k !== 'tuxedo';
  m += `<path d="M-4.5 15.5 L4.5 15.5 L0 21Z" fill="${c.nose}" stroke="${c.nose}" stroke-width="2" stroke-linejoin="round"/>`;
  m += pen(mode === 'sleep' ? 'M0 22.5 L0 24.5 M-6 25.5 q3 3.5 6 -1 q3 4.500 6 1' : 'M0 22.5 L0 25 M-7.5 26 q3.7 5 7.5 -1 q3.8 6 7.5 1',
    { stroke: mouthOnDark ? mix(c.base, WHITE, 0.72) : k === 'point' ? INK : '#6b4f40', w: 1.7, o: 0.85 });
  m += pen('M-34 24 L-62 19 M-34 28 L-60 33 M34 24 L62 19 M34 28 L60 33',
    { stroke: c.isDark ? WHITE : P.pencil, w: 1.1, o: c.isDark ? 0.5 : 0.4 });
  return { halo, paint: m };
}

// ---------------------------------------------------------------- sitting
// Cat coordinates: origin between the paws on the ground, y up is negative. The cat faces the viewer.
const BODY = 'M-36 -6 C -42 -34 -30 -76 0 -79 C 30 -76 42 -34 36 -6 C 34 2 -34 2 -36 -6Z';
const LEG_L = 'M-17 -50 C -20 -34 -19.500 -12 -19.500 -5 C -19.500 3 -0.500 3 -0.500 -5 C -0.500 -14 0 -34 -3 -50 C -6 -58 -14 -58 -17 -50Z';
const LEG_R = 'M17 -50 C 20 -34 19.500 -12 19.500 -5 C 19.500 3 0.500 3 0.500 -5 C 0.500 -14 0 -34 3 -50 C 6 -58 14 -58 17 -50Z';
// chest fluff: starts under the chin and ends in a little point
const CHEST = 'M-23 -82 C -30 -62 -25 -49 -13 -45 C -8 -43 -3 -40 0 -35 C 3 -40 8 -43 13 -45 C 25 -49 30 -62 23 -82Z';
const BIB = 'M-27 -82 C -35 -58 -28 -42 -14 -37 C -8 -35 -3 -31 0 -26 C 3 -31 8 -35 14 -37 C 28 -42 35 -58 27 -82Z';
const TAIL = 'M28 -10 C 60 -4 80 -32 71 -58 C 66 -72 50 -70 53 -58';
const TAIL_FLUFFY = 'M28 -13 C 54 -8 72 -32 65 -56 C 61 -71 45 -68 48 -57';

function body(c, uid) {
  const k = c.kind;
  const clip = `cb-${uid}`;
  const fluffy = k === 'fluffy';
  const tailD = fluffy ? TAIL_FLUFFY : TAIL;
  const tailW = fluffy ? 23 : 14;
  const hauL = `<ellipse cx="-31" cy="-17" rx="16" ry="19"/>`;
  const hauR = `<ellipse cx="31" cy="-17" rx="16" ry="19"/>`;
  const footL = `<ellipse cx="-31" cy="-4" rx="12.500" ry="6.500"/>`;
  const footR = `<ellipse cx="31" cy="-4" rx="12.500" ry="6.500"/>`;

  let halo = `<path d="${tailD}" style="fill:none;stroke-width:${tailW + 7}px"/><path d="${BODY}"/>${hauL}${hauR}${footL}${footR}`
    + `<ellipse cx="-10" cy="-4" rx="10.500" ry="7"/><ellipse cx="10" cy="-4" rx="10.500" ry="7"/>`;
  let m = `<clipPath id="${clip}"><path d="${BODY}"/></clipPath>`;

  // ---- tail (behind the body)
  let tailCol = mix(c.base, c.dark, 0.3), tipCol = c.dark, tipLen = 26, rings = false;
  if (k === 'tabby') rings = true;
  if (fluffy) { tailCol = mix(c.dark, P.wood1, 0.22); tipCol = null; }
  if (k === 'calico') { tailCol = c.mid; tipCol = c.dark; tipLen = 34; }
  if (k === 'tuxedo') { tailCol = c.base; tipCol = c.light; tipLen = 20; }
  if (k === 'solid') { tailCol = c.base; tipCol = mix(c.base, c.dark, 0.7); }
  if (k === 'point') { tailCol = c.dark; tipCol = null; }
  if (k === 'moon') { tailCol = mix(c.base, c.dark, 0.35); tipCol = mix(c.dark, P.lilac, 0.25); }
  const tailBase = `fill="none" stroke-linecap="round" d="${tailD}" pathLength="100"`;
  m += `<path class="ws" ${tailBase} stroke="${tailCol}" stroke-width="${tailW}"/>`;
  if (fluffy) {
    // plume: soft tufts along the outside and a lighter core
    halo += '<circle cx="70" cy="-34" r="12"/><circle cx="68" cy="-50" r="12"/><circle cx="58" cy="-65" r="11"/><circle cx="62" cy="-20" r="11"/>';
    m += `<g class="ws" fill="${tailCol}"><circle cx="70" cy="-34" r="12"/><circle cx="68" cy="-50" r="12"/><circle cx="58" cy="-65" r="11"/><circle cx="62" cy="-20" r="11"/></g>`;
    m += `<path class="ws" fill="none" stroke-linecap="round" d="${tailD}" stroke="${c.light}" stroke-width="9" opacity=".8"/>`;
    m += pen('M70 -11 q9 -4 9 -14 M80 -29 q5 -8 1 -16 M78 -49 q2 -9 -6 -15 M66 -71 q-6 -7 -15 -4 M46 -72 q-7 5 -5 13', { o: 0.55 });
  }
  if (rings) {
    m += `<path class="ws" fill="none" d="${tailD}" pathLength="100" stroke="${c.dark}" stroke-width="${tailW}" stroke-dasharray="5 9.500" stroke-dashoffset="-22" opacity="${c.bold ? 0.9 : 0.8}"/>`;
  }
  if (tipCol) {
    m += `<path class="ws" ${tailBase} stroke="${tipCol}" stroke-width="${tailW}" stroke-dasharray="${tipLen} 200" stroke-dashoffset="${-(100 - tipLen)}"/>`;
  }

  // ---- haunches
  let hL = c.coat, hR = c.coat;
  if (k === 'calico') { hL = c.dark; hR = c.base; }
  m += `<g class="ws" fill="${hL}">${hauL}</g><g class="ws" fill="${hR}">${hauR}</g>`;

  // ---- trunk
  m += `<path class="w" fill="${c.coat}" d="${BODY}"/>`;
  let pat = '';
  if (k === 'tabby') {
    pat += `<g fill="none" stroke="${c.dark}" stroke-width="${c.bold ? 6 : 5}" stroke-linecap="round" opacity="${c.bold ? 0.9 : 0.8}">`
      + '<path d="M-46 -56 C -36 -55 -30 -52 -26 -46"/><path d="M-46 -43 C -37 -43 -31 -40 -27 -34"/>'
      + '<path d="M46 -56 C 36 -55 30 -52 26 -46"/><path d="M46 -43 C 37 -43 31 -40 27 -34"/>'
      + '</g>';
  }
  if (k === 'calico') {
    pat += `<path fill="${c.mid}" opacity=".95" d="M6 -84 C 8 -66 16 -52 30 -48 C 38 -46 46 -50 50 -56 L50 -84Z"/>`;
    pat += `<path fill="${c.dark}" opacity=".9" d="M-50 -46 C -38 -48 -26 -42 -24 -30 C -23 -20 -30 -10 -50 -8Z"/>`;
  }
  // pooled colour lower left, light upper right
  pat += `<ellipse cx="-26" cy="-22" rx="20" ry="24" fill="${c.shade}" opacity="${c.isPale ? 0.4 : 0.3}"/>`;
  m += `<g class="w"><g clip-path="url(#${clip})">${pat}</g></g>`;
  if (k === 'tabby') {
    m += `<g class="ws" fill="none" stroke="${c.dark}" stroke-width="4.500" stroke-linecap="round" opacity="${c.bold ? 0.85 : 0.7}">`
      + '<path d="M-45 -24 C -40 -27 -35 -27 -31 -25"/><path d="M-46 -13 C -41 -16 -36 -16 -32 -14"/>'
      + '<path d="M45 -24 C 40 -27 35 -27 31 -25"/><path d="M46 -13 C 41 -16 36 -16 32 -14"/></g>';
  }
  m += pen(BODY, { stroke: c.line, o: c.lineO });

  // ---- front legs
  const legCol = k === 'tuxedo' ? mix(c.base, c.light, 0.14) : k === 'solid' ? mix(c.base, c.light, 0.3) : mix(c.coat, c.light, 0.3);
  m += `<path class="ws" fill="${legCol}" d="${LEG_L}"/><path class="ws" fill="${legCol}" d="${LEG_R}"/>`;

  // ---- chest
  if (fluffy) {
    // ruff: a collar of soft tufts
    const ruff = '<circle cx="-30" cy="-64" r="13"/><circle cx="-19" cy="-52" r="14"/><circle cx="0" cy="-46" r="16"/><circle cx="19" cy="-52" r="14"/><circle cx="30" cy="-64" r="13"/>'
      + '<path d="M-10 -36 L0 -24 L10 -36Z"/><path d="M-28 -46 L-24 -32 L-14 -40Z"/><path d="M28 -46 L24 -32 L14 -40Z"/>';
    halo += '<circle cx="-30" cy="-64" r="13"/><circle cx="30" cy="-64" r="13"/><circle cx="-19" cy="-52" r="14"/><circle cx="19" cy="-52" r="14"/>';
    m += `<g class="ws" fill="${mix(c.base, c.dark, 0.55)}" transform="translate(0 3)">${ruff}</g>`;
    m += `<g class="ws" fill="${c.light}">${ruff}</g>`;
  } else if (k === 'tuxedo') {
    m += `<path class="ws" fill="${c.light}" d="${BIB}"/>`;
  } else if (k === 'solid') {
    m += `<path class="ws" fill="${mix(c.base, c.light, 0.75)}" d="${CHEST}"/>`;
  } else {
    m += `<path class="ws" fill="${c.light}" d="${CHEST}"/>`;
  }

  // ---- paws
  let paw = c.light;
  if (k === 'solid') paw = mix(c.base, c.light, 0.7);
  if (k === 'point') paw = c.dark;
  if (k === 'tabby' && !c.mitts) paw = mix(c.base, c.light, 0.75);
  if (k === 'tuxedo' || c.mitts) {
    m += `<g class="ws" fill="${c.light}"><ellipse cx="-10" cy="-10" rx="9.500" ry="11"/></g><g class="ws" fill="${c.light}"><ellipse cx="10" cy="-10" rx="9.500" ry="11"/></g>`;
  }
  if (k === 'point') {
    m += `<g class="ws" fill="${c.dark}" opacity=".85"><ellipse cx="-10" cy="-12" rx="9.500" ry="14"/></g><g class="ws" fill="${c.dark}" opacity=".85"><ellipse cx="10" cy="-12" rx="9.500" ry="14"/></g>`;
  }
  m += `<g class="ws" fill="${paw}">${footL}</g><g class="ws" fill="${paw}">${footR}</g>`;
  m += `<ellipse class="ws" cx="-10" cy="-4" rx="10.500" ry="7" fill="${paw}"/><ellipse class="ws" cx="10" cy="-4" rx="10.500" ry="7" fill="${paw}"/>`;
  const toeLine = lum(paw) < 0.5 ? mix(paw, WHITE, 0.5) : P.pencil;
  m += pen('M-13 -2 L-13 1.5 M-7 -2 L-7 1.5 M7 -2 L7 1.5 M13 -2 L13 1.5 M-34 -2.500 L-34 1 M-28 -2.500 L-28 1 M28 -2.500 L28 1 M34 -2.500 L34 1',
    { stroke: toeLine, o: 0.5 });
  m += pen('M0 -30 L0 -9', { stroke: c.line, o: c.lineO * 0.8 });
  return { halo, paint: m };
}

function sit(c, uid, mode) {
  const kit = !!c.kitten;
  const s = kit ? 0.86 : 1;
  const hy = kit ? -103 : -112;
  const hs = kit ? 1.07 : 1;
  const H = head(c, uid, mode);
  const B = body(c, uid);
  const T = `translate(0 ${hy}) rotate(-5 0 37) scale(${hs})`;
  return `<g transform="translate(90 190)">`
    + `<ellipse class="softS" cx="-2" cy="0" rx="${n(62 * s)}" ry="4.500" fill="#6f8a5c" opacity=".4"/>`
    + `<g transform="translate(-7 0) scale(${s})">`
    + `<g class="pap">${B.halo}<g transform="${T}">${H.halo}</g></g>`
    + B.paint
    + `<g transform="${T}">${H.paint}</g>`
    + `</g></g>`;
}

// ---------------------------------------------------------------- sleeping
const SBODY = 'M-46 -30 C -46 -56 -14 -69 18 -69 C 52 -69 77 -53 77 -30 C 77 -10 54 -1 14 -1 C -20 -1 -46 -8 -46 -30Z';
const STAIL = 'M66 -17 C 78 7 30 5 -6 -5';
const STAIL_FLUFFY = 'M62 -19 C 74 3 30 1 -2 -8';

function sleep(c, uid) {
  const k = c.kind;
  const clip = `cs-${uid}`;
  const fluffy = k === 'fluffy';
  const s = c.kitten ? 0.84 : 1;
  const tailD = fluffy ? STAIL_FLUFFY : STAIL;
  const tailW = fluffy ? 20 : 13;
  const H = head(c, uid + 'h', 'sleep');
  const T = `translate(-41 -34) rotate(-7) scale(${c.kitten ? 0.72 : 0.66})`;
  const pawE = '<ellipse cx="-20" cy="-6" rx="11" ry="6"/>';

  let halo = `<path d="${SBODY}"/><path d="${tailD}" style="fill:none;stroke-width:${tailW + 7}px"/>${pawE}`;
  let m = `<clipPath id="${clip}"><path d="${SBODY}"/></clipPath>`;

  // body
  m += `<path class="w" fill="${c.coat}" d="${SBODY}"/>`;
  let pat = '';
  if (k === 'tabby') {
    pat += `<g fill="none" stroke="${c.dark}" stroke-width="${c.bold ? 6.5 : 5.5}" stroke-linecap="round" opacity="${c.bold ? 0.9 : 0.8}">`
      + '<path d="M0 -76 q9 12 5 27"/><path d="M19 -78 q9 13 5 29"/><path d="M38 -76 q9 12 5 27"/><path d="M57 -70 q7 10 3 22"/>'
      + '</g>';
  }
  if (k === 'calico') {
    pat += `<path fill="${c.dark}" opacity=".9" d="M-12 -80 C -10 -58 4 -46 20 -48 C 32 -50 36 -64 34 -80Z"/>`;
    pat += `<path fill="${c.mid}" opacity=".95" d="M44 -52 C 56 -58 70 -52 84 -44 L84 -6 C 70 -8 56 -12 48 -22 C 40 -32 38 -46 44 -52Z"/>`;
  }
  if (k === 'point') {
    pat += `<ellipse cx="70" cy="-22" rx="20" ry="24" fill="${c.dark}" opacity=".45"/>`;
  }
  pat += `<ellipse cx="2" cy="-10" rx="50" ry="14" fill="${c.shade}" opacity="${k === 'calico' ? 0.22 : c.isPale ? 0.4 : 0.3}"/>`;
  pat += `<ellipse cx="40" cy="-58" rx="28" ry="9" fill="${mix(c.base, c.light, 0.6)}" opacity="${k === 'calico' ? 0 : c.isDark ? 0.25 : 0.4}"/>`;
  m += `<g class="w"><g clip-path="url(#${clip})">${pat}</g></g>`;
  m += pen(SBODY, { stroke: c.line, o: c.lineO });
  // haunch
  m += pen('M36 -5 C 24 -24 38 -47 62 -45', { stroke: c.line, o: c.lineO });
  if (fluffy) {
    const fl = '<circle cx="-4" cy="-66" r="9"/><circle cx="14" cy="-70" r="9"/><circle cx="34" cy="-69" r="9"/><circle cx="54" cy="-63" r="9"/><circle cx="69" cy="-50" r="9"/><circle cx="76" cy="-33" r="9"/>';
    halo += fl;
    m = `<g class="ws" fill="${c.coat}">${fl}</g>` + m;
    m += pen('M4 -73 q8 -5 14 0 M24 -77 q8 -4 14 1 M46 -74 q8 -2 13 5 M66 -62 q8 2 9 10', { o: 0.5 });
  }

  // tail, wrapped round to the chin
  let tailCol = mix(c.base, c.dark, 0.3), tipCol = c.dark, tipLen = 24;
  if (fluffy) { tailCol = mix(c.dark, P.wood1, 0.22); tipCol = null; }
  if (k === 'calico') { tailCol = c.mid; tipCol = c.dark; tipLen = 22; }
  if (k === 'tuxedo') { tailCol = mix(c.base, c.light, 0.08); tipCol = c.light; tipLen = 18; }
  if (k === 'solid') { tailCol = mix(c.base, c.light, 0.25); tipCol = null; }
  if (k === 'point') { tailCol = c.dark; tipCol = null; }
  if (k === 'moon') { tailCol = mix(c.base, c.dark, 0.35); tipCol = mix(c.dark, P.lilac, 0.25); tipLen = 16; }
  const tailBase = `fill="none" stroke-linecap="round" d="${tailD}" pathLength="100"`;
  m += `<path class="ws" ${tailBase} stroke="${tailCol}" stroke-width="${tailW}"/>`;
  if (fluffy) {
    m += `<path class="ws" fill="none" stroke-linecap="round" d="${tailD}" stroke="${c.light}" stroke-width="8" opacity=".8"/>`;
  }
  if (k === 'tabby') {
    m += `<path class="ws" fill="none" d="${tailD}" pathLength="100" stroke="${c.dark}" stroke-width="${tailW}" stroke-dasharray="5 9.500" stroke-dashoffset="-14" opacity="${c.bold ? 0.9 : 0.8}"/>`;
  }
  if (tipCol) {
    m += `<path class="ws" ${tailBase} stroke="${tipCol}" stroke-width="${tailW}" stroke-dasharray="${tipLen} 200" stroke-dashoffset="${-(100 - tipLen)}"/>`;
  }

  // one paw under the chin
  let paw = c.light;
  if (k === 'solid') paw = mix(c.base, c.light, 0.7);
  if (k === 'point') paw = c.dark;
  if (k === 'tabby' && !c.mitts) paw = mix(c.base, c.light, 0.75);
  m += `<g class="ws" fill="${paw}">${pawE}</g>`;

  return `<g transform="translate(95 108)">`
    + `<ellipse class="softS" cx="4" cy="-1" rx="${n(70 * s)}" ry="5" fill="#6f8a5c" opacity=".38"/>`
    + `<g transform="scale(${s})">`
    + `<g class="pap">${halo}<g transform="${T}">${H.halo}</g></g>`
    + m
    + `<g transform="${T}">${H.paint}</g>`
    + `</g></g>`;
}

// ---------------------------------------------------------------- face
function face(c, uid) {
  const H = head(c, uid, 'open');
  const T = c.kind === 'fluffy' ? 'translate(50 56.500) rotate(-4) scale(0.61)' : 'translate(50 57.500) rotate(-4) scale(0.7)';
  return `<g transform="${T}"><g class="pap">${H.halo}</g>${H.paint}</g>`;
}

// ---------------------------------------------------------------- the forty pictures
const out = [];
for (const cat of CATS) {
  const c = tones(cat);
  out.push(sprite(`cat-${cat.id}-sit`, 180, 200, 90, 190, sit(c, `${cat.id}-sit`, 'open')));
  out.push(sprite(`cat-${cat.id}-blink`, 180, 200, 90, 190, sit(c, `${cat.id}-blink`, 'happy')));
  out.push(sprite(`cat-${cat.id}-sleep`, 190, 120, 95, 108, sleep(c, `${cat.id}-sleep`)));
  out.push(sprite(`cat-${cat.id}-face`, 100, 100, 50, 50, face(c, `${cat.id}-face`)));
}
export default out;
