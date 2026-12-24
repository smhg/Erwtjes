// Module `ui`: icons, the paper pieces the interface is built from, and the small effect sprites.
// See dev/ART-GUIDE.md, section "Module `ui`". Baked by dev/bake.mjs into img/ui/.
import { sprite, P } from './wc.js';

// ---------------------------------------------------------------- helpers
// Bare shapes (no class, no colour): the same shape is used for the paper halo and for the paint.
const Pth = (d, x = '') => `<path d="${d}" ${x}/>`;
const E = (cx, cy, rx, ry, rot = 0) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}"${rot ? ` transform="rotate(${rot} ${cx} ${cy})"` : ''}/>`;
const C = (cx, cy, r) => `<circle cx="${cx}" cy="${cy}" r="${r}"/>`;
const R = (x, y, w, h, rx = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}"/>`;
// A brush line. S for the paint, SH for the same line inside a halo group (wider).
const S = (d, w) => `<path d="${d}" fill="none" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const SH = (d, w) => S(d, w + 8);

// Paint: every shape in one call is washed together (one rim around the union).
const ws = (fill, ...shapes) => `<g class="ws" fill="${fill}">${shapes.join('')}</g>`;
const wso = (fill, o, ...shapes) => `<g class="ws" fill="${fill}" opacity="${o}">${shapes.join('')}</g>`;
const wm = (fill, ...shapes) => `<g class="w" fill="${fill}">${shapes.join('')}</g>`;
const wss = (stroke, ...shapes) => `<g class="ws" fill="none" stroke="${stroke}">${shapes.join('')}</g>`;
const pap = (...shapes) => `<g class="pap">${shapes.join('')}</g>`;
// Pencil. The class sets stroke, width and opacity in CSS, so overrides must be inline styles.
const pen = (d, o = {}) => `<path class="pen" d="${d}" style="${o.c ? `stroke:${o.c};` : ''}${o.w ? `stroke-width:${o.w};` : ''}${o.o != null ? `opacity:${o.o};` : ''}${o.dash ? `stroke-dasharray:${o.dash};` : ''}"/>`;
const plain = (fill, o, ...shapes) => `<g fill="${fill}" opacity="${o}">${shapes.join('')}</g>`;

const INK = '#3f302a';
const HI = '#fffaf0';
const SHADOW = '#4a3a2c';

const n1 = (v) => Math.round(v * 10) / 10;
const polar = (r, deg) => [n1(r * Math.cos(deg * Math.PI / 180)), n1(r * Math.sin(deg * Math.PI / 180))];
const starPath = (n, R1, R2, rot = -90) => {
  const pts = [];
  for (let i = 0; i < n * 2; i++) pts.push(polar(i % 2 ? R2 : R1, rot + i * 180 / n).join(' '));
  return 'M' + pts.join(' L') + 'Z';
};
// four-point sparkle with hollow sides
const sparkPath = (r, k = 0.2) => { const c = n1(r * k); return `M0 ${-r} Q${c} ${-c} ${r} 0 Q${c} ${c} 0 ${r} Q${-c} ${c} ${-r} 0 Q${-c} ${-c} 0 ${-r}Z`; };

// ---------------------------------------------------------------- icons (96 x 96, drawn around 0,0, about 76 across)
const ic = (id, body) => sprite(id, 96, 96, 48, 48, `<g transform="translate(48 48)">${body}</g>`);

const BLUE = '#a6c5d2', BLUE_D = '#84a8bb', BLUE_L = '#cfe2e8';
const PEA = '#a6ca68', PEA_D = '#86ad62', PEA_L = '#e3efbb';
const PINK = '#d98a90', PINK_L = '#ecb7b6', PINK_D = '#c2747d';
const OCHRE = '#e0ad42', OCHRE_L = '#f1d282', OCHRE_D = '#c9933a';
const WOOD = '#cba77a', WOOD_D = '#a5855f', WOOD_L = '#dcc198';
const RED = '#cd776d';
const LILAC = '#a48fcd', LILAC_D = '#8a76b6';

const peaDot = (x, y, r, fill = PEA) => ws(fill, C(x, y, r)) + plain(PEA_L, 0.9, C(n1(x + r * 0.32), n1(y - r * 0.36), n1(r * 0.27)));

// watering can
const canBody = Pth('M-22 -11 L13 -11 L16 24 L-25 24Z');
const canSpout = Pth('M10 5 L27 -15 L33 -9 L14 21Z');
const canRose = Pth('M22 -26 L39 -10 L33 -4 L17 -20Z');
const canHandle = 'M-21 -6 C -42 -10 -42 20 -23 16';
const icCan = `<g transform="translate(-2 1)">`
  + pap(SH(canHandle, 6.5), canBody, canSpout, canRose)
  + wss(BLUE_D, S(canHandle, 6.5))
  + ws(BLUE_D, canSpout)
  + ws(BLUE, canBody)
  + wso(BLUE_L, 0.8, Pth('M-1 -6 L9 -6 L11 20 L1 20Z'))
  + wso('#7397ab', 0.55, Pth('M-21 -6 L-13 -6 L-15 21 L-24 21Z'))
  + ws(BLUE_D, E(-4.5, -11, 17, 4.2))
  + ws(BLUE_D, canRose)
  + plain(BLUE_D, 0.9, C(38, 2, 2.7), C(32, 8, 2.7), C(40, 12, 2.7))
  + pen('M-22 -11 L-25 24 L16 24 L13 -11', { o: 0.4 })
  + `</g>`;

// open pod with peas
const podOuter = 'M-39 0 C -26 -29 26 -29 39 0 C 26 29 -26 29 -39 0Z';
const podInner = 'M-31 0 C -21 -21 21 -21 31 0 C 21 21 -21 21 -31 0Z';
const icDoppen = `<g transform="rotate(-18)">`
  + pap(Pth(podOuter), S('M-37 0 C -41 -2 -43 -5 -42 -9', 1))
  + wss('#7fa65e', S('M-37 0 C -41 -2 -43 -5 -42 -9', 4.5))
  + ws('#7fa65e', Pth(podOuter))
  + ws('#e9f1c6', Pth(podInner))
  + peaDot(-19.5, 0, 8.6, '#98c058') + peaDot(0, 0, 10.6, '#a3c95e') + peaDot(19.5, 0, 8.6, '#98c058')
  + pen(podOuter, { c: '#5f7d45', o: 0.4 })
  + `</g>`;

// paw print
const pawPads = [Pth('M0 0 C 10 0 23 13 22 22 C 21 31 10 30 0 27 C -10 30 -21 31 -22 22 C -23 13 -10 0 0 0Z'),
  E(-26, -3, 7.6, 9.8, -28), E(-9.5, -19, 8.2, 10.8, -8), E(9.5, -19, 8.2, 10.8, 8), E(26, -3, 7.6, 9.8, 28)];
const icPaw = `<g transform="translate(0 0)">`
  + pap(...pawPads)
  + pawPads.map((s) => ws(PINK, s)).join('')
  + wso(PINK_L, 0.75, E(7, 11, 8, 5, -20), E(11, -22, 3.2, 4.5, 8), E(-8, -22, 3.2, 4.5, -8), E(27, -6, 3, 4, 28), E(-24.5, -6, 3, 4, -28))
  + `</g>`;

// market stall
const awning = 'M-34 -28 L34 -28 L38 -9 C 32 -1 26 -1 21 -9 C 17 -1 10 -1 5.500 -9 C 1 -1 -6 -1 -10 -9 C -14 -1 -21 -1 -25.500 -9 C -30 -1 -36 -2 -38 -9Z';
const icShop = pap(Pth(awning), R(-27, -8, 6, 38, 2), R(21, -8, 6, 38, 2), R(-31, 7, 62, 10, 2))
  + ws(WOOD, R(-27, -8, 6, 38, 2), R(21, -8, 6, 38, 2))
  + ws('#d6ad6c', R(-31, 7, 62, 10, 2))
  + peaDot(-12, 1, 6.2) + peaDot(0.5, 0.5, 6.4) + peaDot(13, 1, 6.2)
  + ws('#dc9aa3', Pth(awning))
  + plain('#fbf5e6', 0.88, Pth('M-22 -28 L-9.500 -28 L-10 -9 C -14 -2.500 -21 -2.500 -25.500 -9Z'), Pth('M4.500 -28 L16.500 -28 L21 -9 C 17 -2.500 10 -2.500 5.500 -9Z'))
  + pen(awning, { o: 0.4 }) + pen('M-31 7 C -10 6 10 8 31 7', { o: 0.4 });

// folded map
const mapL = 'M-35 -21 L-12 -28 L-12 22 L-35 29Z', mapM = 'M-12 -28 L12 -21 L12 29 L-12 22Z', mapR = 'M12 -21 L35 -28 L35 22 L12 29Z';
const icMap = pap(Pth(mapL), Pth(mapM), Pth(mapR))
  + ws('#cfdfa0', Pth(mapL)) + ws('#b5cd88', Pth(mapM)) + ws('#cfdfa0', Pth(mapR))
  + wss('#8fb7cf', S('M-33 -12 C -24 -17 -18 -6 -12 -9 C -3 -13 2 -1 12 -3 C 20 -5 24 -14 33 -16', 5))
  + pen('M-27 19 C -22 10 -16 12 -12 8 C -5 2 0 16 8 13 C 15 10 17 3 22 3', { c: INK, w: 2.2, o: 0.75, dash: '1 5.500' })
  + ws(RED, C(24, 2, 5.2))
  + plain(HI, 0.85, C(24, 2, 1.8))
  + pen(`${mapL} ${mapR} M-12 -28 L12 -21 M-12 22 L12 29`, { o: 0.5 });

// open book
const bookCL = 'M-37 -19 L-1.500 -13 L-1.500 28 L-37 21Z', bookCR = 'M37 -19 L1.500 -13 L1.500 28 L37 21Z';
const bookPL = 'M-32 -22 L-1.500 -16.500 L-1.500 22 L-32 16Z', bookPR = 'M32 -22 L1.500 -16.500 L1.500 22 L32 16Z';
const icBook = pap(Pth(bookCL), Pth(bookCR), Pth(bookPL), Pth(bookPR))
  + ws('#8fae74', Pth(bookCL), Pth(bookCR))
  + plain('#fbf5e6', 1, Pth(bookPL), Pth(bookPR))
  + wso('#e9dcbf', 0.7, Pth('M-9 -18 L-1.500 -16.500 L-1.500 22 L-9 20.500Z'), Pth('M9 -18 L1.500 -16.500 L1.500 22 L9 20.500Z'))
  + pen('M-26 -11 L-8 -8 M-26 -2 L-8 1 M-26 7 L-8 10 M26 -11 L8 -8 M26 -2 L8 1', { w: 2, o: 0.5 })
  + pen(`${bookPL} ${bookPR}`, { o: 0.55 })
  + ws(PINK, Pth('M14 5 L24 3 L24 31 L19 24 L14 32Z'));

// gear
const gearTeeth = Array.from({ length: 8 }, (_, i) => `<rect x="-7" y="-36" width="14" height="16" rx="3" transform="rotate(${i * 45})"/>`).join('');
const gearRing = 'M0 -26 A26 26 0 1 1 0 26 A26 26 0 1 1 0 -26Z M0 -10.500 A10.500 10.500 0 1 0 0 10.500 A10.500 10.500 0 1 0 0 -10.500Z';
const icGear = pap(gearTeeth, C(0, 0, 26))
  + ws('#b4a18c', gearTeeth, Pth(gearRing))
  + wso('#d2c3ae', 0.8, Pth('M3 -22 A22 22 0 0 1 22 3 L15 4 A15 15 0 0 0 4 -15Z'))
  + wso('#8f7c69', 0.5, Pth('M-3 22 A22 22 0 0 1 -22 -3 L-15 -4 A15 15 0 0 0 -4 15Z'))
  + `<circle class="pen" r="10.500" style="opacity:.5"/>`;

// heart
const heartD = 'M0 31 C -44 4 -36 -31 -15 -29 C -7 -28 -2 -23 0 -17 C 2 -23 7 -28 15 -29 C 36 -31 44 4 0 31Z';
const icHeart = pap(Pth(heartD))
  + ws(PINK, Pth(heartD))
  + wso('#c9737c', 0.5, Pth('M-4 25 C -30 8 -33 -12 -27 -20 C -26 -2 -16 12 -4 25Z'))
  + wso(PINK_L, 0.85, E(17, -14, 9, 6, 35))
  + plain(HI, 0.75, E(20, -17, 3.4, 2.2, 35));

// three peas
const icPeas = pap(C(-16, 12, 16.500), C(16, 12, 16.500), C(0, -15, 16.500))
  + ws('#93b862', C(-16, 12, 16.500)) + ws(PEA, C(16, 12, 16.500)) + ws('#b1d074', C(0, -15, 16.500))
  + wso('#7fa65e', 0.45, E(-21, 19, 8, 5, 30), E(11, 20, 8, 5, 30), E(-5, -8, 8, 5, 30))
  + plain(PEA_L, 0.9, C(-11, 6, 4.2), C(21, 6, 4.2), C(5, -21, 4.2));

// star
const starD = starPath(5, 34, 16.500);
const icStar = `<g transform="translate(0 2)">`
  + pap(Pth(starD))
  + `<path class="ws" fill="${OCHRE}" stroke="${OCHRE}" stroke-width="5" stroke-linejoin="round" d="${starD}"/>`
  + wso(OCHRE_L, 0.9, E(5, -6, 11, 8, -30))
  + wso(OCHRE_D, 0.45, E(-10, 12, 9, 5, -35))
  + `</g>`;

// padlock
const shackle = 'M-14 -5 L-14 -17 C -14 -37 14 -37 14 -17 L14 -5';
const icLock = `<g transform="translate(0 2)">`
  + pap(SH(shackle, 8), R(-25, -8, 50, 39, 9))
  + wss('#a8998b', S(shackle, 8))
  + ws(OCHRE, R(-25, -8, 50, 39, 9))
  + wso(OCHRE_L, 0.85, R(-2, -4, 22, 12, 6))
  + wso(OCHRE_D, 0.45, R(-21, 19, 34, 8, 4))
  + plain('#5a4636', 0.95, C(0, 8, 5.4), Pth('M-2.600 9 L2.600 9 L4 21 L-4 21Z'))
  + `</g>`;

// tick and cross, plus
const checkD = 'M-27 3 L-9 22 L29 -23';
const icCheck = pap(SH(checkD, 13)) + wss('#86ad62', S(checkD, 13)) + wss('#b5d27e', S('M-6 15 L26 -22', 4)).replace('<g ', '<g opacity=".7" ');
const closeA = 'M-22 -22 L22 22', closeB = 'M22 -22 L-22 22';
const icClose = pap(SH(closeA, 13), SH(closeB, 13)) + wss(RED, S(closeA, 13)) + wss(RED, S(closeB, 13))
  + wss('#e2a199', S('M10 -20 L20 -10', 4)).replace('<g ', '<g opacity=".7" ');
const plusA = 'M0 -27 L0 27', plusB = 'M-27 0 L27 0';
const icPlus = pap(SH(plusA, 14), SH(plusB, 14)) + wss('#8fb36b', S(plusA, 14), S(plusB, 14))
  + wso('#bcd787', 0.75, E(3.5, -17, 2.4, 8), E(17, -3, 8, 2.2));

// wooden arrow boards
const arrow = (dir) => {
  const x = (v) => v * dir;
  const d = `M${x(-37)} 0 L${x(-5)} -30 L${x(-5)} -13.500 L${x(31)} -13.500 Q${x(36)} -13.500 ${x(36)} -8.500 L${x(36)} 8.500 Q${x(36)} 13.500 ${x(31)} 13.500 L${x(-5)} 13.500 L${x(-5)} 30Z`;
  return pap(Pth(d))
    + `<path class="ws" fill="${WOOD}" stroke="${WOOD}" stroke-width="4" stroke-linejoin="round" d="${d}"/>`
    + wso(WOOD_L, 0.8, Pth(`M${x(-22)} -8 L${x(30)} -8 L${x(30)} -2 L${x(-28)} -2Z`))
    + wso(WOOD_D, 0.5, Pth(`M${x(-24)} 7 L${x(32)} 7 L${x(32)} 12 L${x(-18)} 12Z`))
    + pen(`M${x(-20)} 2 C ${x(-4)} 4 ${x(14)} 0 ${x(30)} 3 M${x(-12)} -17 L${x(-9)} -6 M${x(-12)} 17 L${x(-9)} 9`, { c: '#7d6248', o: 0.5 });
};

// speaker and note
const speakerD = 'M-33 -9 L-21 -9 L-3 -25 L-3 25 L-21 9 L-33 9Z';
const speaker = (col) => `<path class="ws" fill="${col}" stroke="${col}" stroke-width="5" stroke-linejoin="round" d="${speakerD}"/>`;
const speakerHalo = `<path d="${speakerD}" style="stroke-width:12"/>`;
const wave1 = 'M9 -11 C 14 -4 14 4 9 11', wave2 = 'M20 -21 C 31 -8 31 8 20 21';
const slashD = 'M-27 27 L27 -27';
const slash = `<path d="${slashD}" fill="none" stroke="${P.halo}" stroke-width="16" stroke-linecap="round"/>` + wss(RED, S(slashD, 8));
const icSound = `<g transform="translate(2 0)">` + pap(speakerHalo, SH(wave1, 6), SH(wave2, 6))
  + speaker('#8ea9c6') + wso('#b9cde0', 0.8, Pth('M-8 -16 L-4 -20 L-4 4 L-8 4Z'))
  + wss('#8ea9c6', S(wave1, 6), S(wave2, 6)) + `</g>`;
const icSoundOff = `<g transform="translate(6 0)">` + pap(speakerHalo) + speaker('#b3bcc6') + `</g>` + slash;
const noteHeads = [E(-17, 22, 10.500, 8, -22), E(17, 15, 10.500, 8, -22)];
const noteStems = 'M-8.500 21 L-8.500 -19 M25.500 14 L25.500 -27';
const noteBeam = 'M-11.500 -24 L28.500 -33 L28.500 -19 L-11.500 -10Z';
const note2 = (col) => ws(col, ...noteHeads, Pth(noteBeam), `<path d="${noteStems}" fill="none" stroke="${col}" stroke-width="5.500" stroke-linecap="round"/>`);
const note2Halo = pap(...noteHeads, Pth(noteBeam), SH(noteStems, 5.5));
const icMusic = `<g transform="translate(-5 2)">` + note2Halo + note2(LILAC) + plain('#cdbfe6', 0.8, E(-19, 20, 3.5, 2.2, -22), E(15, 13, 3.5, 2.2, -22)) + `</g>`;
const icMusicOff = `<g transform="translate(-5 2)">` + note2Halo + note2('#bdb6c9') + `</g>` + slash;

// little shed
const roofD = 'M-37 -4 L0 -36 L37 -4 L30 3 L0 -23 L-30 3Z';
const icHome = pap(R(-25, -12, 50, 43, 2), Pth('M-37 -4 L0 -36 L37 -4 L30 3 L-30 3Z'))
  + ws(WOOD, Pth('M-25 0 L0 -24 L25 0 L25 31 L-25 31Z'))
  + wso(WOOD_L, 0.8, R(8, 2, 14, 27, 2))
  + ws('#93745a', Pth('M-9 31 L-9 12 C -9 3 9 3 9 12 L9 31Z'))
  + ws(RED, Pth(roofD))
  + wso('#e2a199', 0.7, Pth('M4 -27 L30 -5 L27 -2 L3 -22Z'))
  + plain(OCHRE_L, 0.95, C(4.5, 19, 2.2))
  + ws('#f3dc98', C(0, -9, 5))
  + pen('M-16 4 L-16 30 M17 4 L17 30', { o: 0.4 }) + pen('M-9 31 L-9 12 C -9 3 9 3 9 12 L9 31', { o: 0.45 });

// water drop
const dropD = 'M0 -35 C 9 -19 25 -5 25 10 C 25 24 14 33 0 33 C -14 33 -25 24 -25 10 C -25 -5 -9 -19 0 -35Z';
const icDrop = pap(Pth(dropD))
  + ws('#9cc3d8', Pth(dropD))
  + wso('#7aa7c0', 0.5, Pth('M-4 29 C -17 27 -22 17 -21 7 C -15 17 -11 23 -4 29Z'))
  + wso('#c9e1ea', 0.9, E(10, 8, 6, 11, -18))
  + plain(HI, 0.85, E(11, 3, 2.6, 5, -18));

// present
const bowL = 'M0 -17 C -8 -34 -27 -33 -24 -21 C -22 -13 -9 -13 0 -17Z', bowR = 'M0 -17 C 8 -34 27 -33 24 -21 C 22 -13 9 -13 0 -17Z';
const icGift = `<g transform="translate(0 2)">`
  + pap(R(-27, -6, 54, 38, 3), R(-31, -16, 62, 14, 3), Pth(bowL), Pth(bowR))
  + ws('#e3a6ab', R(-27, -6, 54, 38, 3))
  + wso('#c9818a', 0.45, R(-27, -4, 54, 7, 1))
  + ws(PINK, R(-31, -16, 62, 14, 3))
  + ws(OCHRE_L, R(-7, -16, 14, 48, 1))
  + ws(OCHRE, Pth(bowL)) + ws(OCHRE, Pth(bowR))
  + wso('#f6e2a3', 0.9, E(-13, -24, 5, 3, 20), E(13, -24, 5, 3, -20))
  + ws(OCHRE_D, C(0, -17, 5))
  + `</g>`;

// pointing hand (finger up-left)
// The index finger stands at the thumb side of the hand, three curled fingers beside it, thumb sticking out.
const handFinger = 'M-12 8 L-12 -36 C -12 -47 3 -47 3 -36 L3 8Z';
const handFist = 'M-12 -2 L3 -2 L3 -6 C 3 -13 10 -13 10.500 -6 C 11 -11 17 -10 17 -4 C 18 -8 23 -6 23 0 L23 20 C 23 28 17 32 8 32 L0 32 C -8 32 -12 27 -12 20Z';
const handThumb = E(-17, 11, 6.5, 13, -24);
const handCuff = R(-9, 28, 29, 12, 4);
const icHand = `<g transform="translate(-3 -3) rotate(-45)">`
  + pap(Pth(handFinger), Pth(handFist), handThumb, handCuff)
  + ws('#9dbdd0', handCuff)
  + ws('#f1cfae', handThumb)
  + ws('#f1cfae', Pth(handFinger), Pth(handFist))
  + wso('#e3b08e', 0.5, E(8, 25, 12, 5, 0), E(-20, 15, 3.5, 7, -24))
  + wso('#fbe6cf', 0.9, E(-1, -28, 2.6, 10, 0), E(18, 8, 3.5, 8, 0))
  + wso('#eba9a0', 0.55, E(-4.5, -39, 5, 4.5, 0))
  + pen('M-12 6 L-12 -36 C -12 -47 3 -47 3 -36 L3 6 M3 -6 C 3 -13 10 -13 10.500 -6 L10.500 5 M10.500 -6 C 11 -11 17 -10 17 -4 L17 5 M17 -4 C 18 -8 23 -6 23 0 L23 20 C 23 28 17 32 8 32 M-12 2 C -18 -6 -24 0 -23 10 C -22 18 -17 24 -12 22', { c: '#8a6248', o: 0.6 })
  + `</g>`;

// crescent moon with a little star
const crescentD = 'M-7.700 -29 A30 30 0 1 0 29 7.700 A26 26 0 0 1 -7.700 -29Z';
const icMoon = `<g transform="translate(-4 4) scale(1.12)">`
  + pap(Pth(crescentD))
  + ws('#f0cf78', Pth(crescentD))
  + wso(OCHRE, 0.45, Pth('M-20 -14 A26 26 0 0 0 4 27 A30 30 0 0 1 -20 -14Z'))
  + wso('#f9eab5', 0.8, E(-12, 14, 5, 7, -40))
  + `</g>`
  + `<g transform="translate(21 -19)">` + pap(Pth(sparkPath(13, 0.26))) + ws(OCHRE, Pth(sparkPath(13, 0.26))) + `</g>`;

// sun
const sunRays = Array.from({ length: 8 }, (_, i) => { const a = polar(25, i * 45 - 90), b = polar(35, i * 45 - 90); return `M${a[0]} ${a[1]} L${b[0]} ${b[1]}`; }).join(' ');
const icSun = pap(C(0, 0, 18), SH(sunRays, 6.5))
  + wss(OCHRE, S(sunRays, 6.5))
  + ws('#f2cc66', C(0, 0, 18))
  + wso('#fae9ac', 0.85, E(5, -5, 8, 6, -30))
  + wso(OCHRE, 0.4, E(-7, 8, 8, 5, -35));

// cloud with drops
const cloudShapes = [C(-15, -8, 14), C(4, -16, 17), C(21, -6, 12.500), R(-29, -8, 63, 17, 8.500)];
const rainDrop = (x, y) => Pth(`M${x + 2.5} ${y - 9} C ${x + 6} ${y - 3} ${x + 6.5} ${y + 6} ${x} ${y + 6} C ${x - 6} ${y + 6} ${x - 5} ${y - 1} ${x + 2.5} ${y - 9}Z`);
const icRain = `<g transform="translate(-1 0)">`
  + pap(...cloudShapes, rainDrop(-16, 24), rainDrop(1, 29), rainDrop(18, 24))
  + ws('#a9bfcd', ...cloudShapes)
  + wso('#8399ab', 0.55, R(-24, 0, 52, 8, 4))
  + wso('#d3e0e6', 0.85, E(8, -22, 10, 5, -15), E(-14, -14, 6, 3.5, -20))
  + ws('#86aecb', rainDrop(-16, 24)) + ws('#86aecb', rainDrop(1, 29)) + ws('#86aecb', rainDrop(18, 24))
  + `</g>`;

// rosette
const rosScallops = Array.from({ length: 10 }, (_, i) => { const p = polar(20, i * 36); return C(p[0], p[1] - 8, 8.2); }).join('');
const ribL = 'M-14 4 L-23 37 L-12.500 31 L-4 38 L1 6Z', ribR = 'M14 4 L23 37 L12.500 31 L4 38 L-1 6Z';
const icSticker = pap(Pth(ribL), Pth(ribR), rosScallops, C(0, -8, 20))
  + ws('#8fb1c2', Pth(ribL)) + ws('#a6c5d2', Pth(ribR))
  + ws('#dc9aa3', rosScallops, C(0, -8, 20))
  + ws('#f7e6b4', C(0, -8, 15.500))
  + `<g transform="translate(0 -7.500)">` + ws(OCHRE, Pth(starPath(5, 10.5, 4.8))) + `</g>`
  + `<circle class="pen" cx="0" cy="-8" r="15.500" style="opacity:.35"/>`;

// ladybird
const icCritter = `<g transform="rotate(-24) translate(0 1)">`
  + pap(E(0, -24, 13.500, 10.500), E(0, 5, 26, 28))
  + pen('M-5 -32 C -8 -38 -12 -40 -16 -39 M5 -32 C 8 -38 12 -40 16 -39', { c: INK, w: 2.4, o: 0.8 })
  + pen('M-24 -6 L-32 -11 M-27 8 L-35 9 M-22 22 L-29 28 M24 -6 L32 -11 M27 8 L35 9 M22 22 L29 28', { c: INK, w: 3, o: 0.75 })
  + ws('#55433b', E(0, -24, 13.500, 10.500))
  + ws('#cf6c60', E(0, 5, 26, 28))
  + wso('#e39a8b', 0.8, E(12, -8, 8, 10, 30))
  + wso('#b0544c', 0.45, E(-13, 19, 9, 9, 30))
  + pen('M0 -22 C 1.500 -4 -1.500 14 0 32', { c: INK, w: 2.2, o: 0.7 })
  + plain(INK, 0.92, C(-12, -6, 5.2), C(12, -5, 5.2), C(-15, 11, 5.2), C(15, 12, 5.2), C(-7, 25, 4.2), C(7, 25, 4.2))
  + plain(HI, 0.95, C(-7.500, -27, 3.2), C(7.500, -27, 3.2))
  + `</g>`;

// cat head
const catEarL = 'M-33 -10 L-31 -39 L-7 -26Z', catEarR = 'M33 -10 L31 -39 L7 -26Z';
const icCat = `<g transform="translate(0 4)">`
  + pap(Pth(catEarL), Pth(catEarR), E(0, 2, 35, 29))
  + ws('#e3a868', Pth(catEarL)) + ws('#e3a868', Pth(catEarR))
  + ws('#e8b3aa', Pth('M-28 -16 L-27 -31 L-14 -24Z')) + ws('#e8b3aa', Pth('M28 -16 L27 -31 L14 -24Z'))
  + ws('#e6ad6e', E(0, 2, 35, 29))
  + wss('#c88446', S('M-9 -25 L-8 -15 M0 -26 L0 -14 M9 -25 L8 -15', 4.5)).replace('<g ', '<g opacity=".85" ')
  + wss('#c88446', S('M-34 0 L-26 2 M34 0 L26 2', 4)).replace('<g ', '<g opacity=".7" ')
  + ws('#f8ecd6', E(0, 14, 16, 10.500))
  + wso(P.blush, 0.6, C(-23, 11, 6.5), C(23, 11, 6.5))
  + plain(INK, 1, E(-14, -1, 5.2, 6.6), E(14, -1, 5.2, 6.6))
  + plain(HI, 1, C(-15.800, -3.600, 2.1), C(12.200, -3.600, 2.1))
  + plain(HI, 0.85, C(-12.300, 2, 1), C(15.700, 2, 1))
  + `<path d="M-3.600 8 L3.600 8 L0 12.500Z" fill="#d8898a" stroke="#d8898a" stroke-width="1.6" stroke-linejoin="round"/>`
  + pen('M0 13.500 L0 15.500 M-6.500 17 q3.200 4.500 6.500 -.5 q3.300 5 6.500 .5', { c: '#6b4f40', w: 1.8, o: 0.85 })
  + `</g>`;

// lantern
const lanternGlass = Pth('M-15 -17 L15 -17 L17 21 L-17 21Z');
const lanternCap = Pth('M-18 -16 L-8 -27 L8 -27 L18 -16Z');
const lanternBase = Pth('M-19 20 L19 20 L15 31 L-15 31Z');
const icDecor = `<g transform="translate(0 2)">`
  + `<circle class="softS" cx="0" cy="2" r="30" fill="#f6e2a3" opacity=".75"/>`
  + pap(lanternGlass, lanternCap, lanternBase, `<circle cx="0" cy="-32" r="5" style="fill:none;stroke-width:11"/>`)
  + wss('#8d7461', `<circle cx="0" cy="-32" r="5" stroke-width="3.500"/>`)
  + ws('#f6dd8f', lanternGlass)
  + wso('#fdf3c8', 0.95, E(0, 4, 9, 13))
  + ws(OCHRE, Pth('M0 -6 C 5 0 7 5 6 9 C 5 14 -5 14 -6 9 C -7 5 -4 1 0 -6Z'))
  + ws('#8d7461', lanternCap) + ws('#8d7461', lanternBase)
  + pen('M-15 -17 L-17 21 M15 -17 L17 21', { c: '#6b5444', w: 2.6, o: 0.75 })
  + `</g>`;

// pea with a sprout
// (a filled shape: a lone thin upright line would be cut off by its own filter box)
const sproutStem = Pth('M-3.400 5 C -6.500 -6 0.500 -12 -3 -23 L3.400 -23 C 7.500 -12 0.500 -6 3.400 5Z');
const icSeed = `<g transform="translate(0 2)">`
  + pap(C(0, 17, 17), sproutStem, E(-12, -25, 12, 8, -28), E(12, -27, 12, 8, 28))
  + ws('#6f9a52', sproutStem)
  + ws('#8fb36b', E(-12, -25, 12, 8, -28)) + ws('#9dc070', E(12, -27, 12, 8, 28))
  + pen('M-3 -22 L-19 -28 M3 -23 L20 -31', { c: '#5f7d45', o: 0.45 })
  + ws(PEA, C(0, 17, 17))
  + wso('#86ad62', 0.5, E(-6, 25, 9, 5, 25))
  + plain(PEA_L, 0.9, C(6, 10, 4.4))
  + `</g>`;

// question mark
const questD = 'M-15 -15 C -16 -36 17 -36 16 -14 C 15 0 0 -1 0 13';
const icQuestion = pap(SH(questD, 12), C(0, 30, 7))
  + wss(LILAC, S(questD, 12)) + ws(LILAC, C(0, 30, 7))
  + wss('#cdbfe6', S('M3 -27 C 8 -26 10 -22 10 -17', 3.5)).replace('<g ', '<g opacity=".8" ');

// wicker basket
const basketD = 'M-35 -4 C -32 17 -28 28 -22 33 L22 33 C 28 28 32 17 35 -4 C 17 3 -17 3 -35 -4Z';
const basketHandle = 'M-28 -5 C -25 -46 25 -46 28 -5';
const icBasket = `<g transform="translate(0 2)">`
  + pap(SH(basketHandle, 7), Pth(basketD), C(-13, -8, 9), C(3, -12, 9), C(18, -7, 8.500))
  + wss('#b98c4f', S(basketHandle, 7))
  + peaDot(-13, -8, 9) + peaDot(3, -12, 9, '#b1d074') + peaDot(18, -7, 8.5)
  + ws('#d6ad6c', Pth(basketD))
  + wso('#e6c88f', 0.8, Pth('M6 4 C 14 3 22 1 30 -1 C 28 12 26 20 21 28 L8 28Z'))
  + pen('M-31 9 C -11 16 11 16 31 9 M-27 21 C -11 27 11 27 27 21 M-13 3 L-11 32 M0 4 L0 32 M13 3 L11 32', { c: '#8c6a3c', w: 1.8, o: 0.6 })
  + pen(basketD, { c: '#8c6a3c', o: 0.4 })
  + `</g>`;

// pennant
const flagD = 'M-17 -33 L34 -18 L-17 -3Z';
const flagPole = Pth('M-22.500 -35 L-17.500 -35 L-17 34 L-23 34Z');
const icFlag = pap(flagPole, Pth(flagD), E(-20, 34, 14, 4.500))
  + ws('#a3be7d', E(-20, 34, 14, 4.500))
  + ws(WOOD_D, flagPole)
  + ws(PINK, Pth(flagD))
  + plain('#fbf5e6', 0.85, Pth('M-3 -29 L7 -26 L7 -10 L-3 -7Z'))
  + wso(PINK_L, 0.7, Pth('M12 -22 L26 -18 L12 -15Z'))
  + ws(OCHRE, C(-20, -36, 4.2));

const icons = [
  ic('ic-can', icCan), ic('ic-doppen', icDoppen), ic('ic-paw', icPaw), ic('ic-shop', icShop), ic('ic-map', icMap),
  ic('ic-book', icBook), ic('ic-gear', icGear), ic('ic-heart', icHeart), ic('ic-peas', icPeas), ic('ic-star', icStar),
  ic('ic-lock', icLock), ic('ic-check', icCheck), ic('ic-close', icClose), ic('ic-back', arrow(1)), ic('ic-next', arrow(-1)),
  ic('ic-sound', icSound), ic('ic-sound-off', icSoundOff), ic('ic-music', icMusic), ic('ic-music-off', icMusicOff),
  ic('ic-home', icHome), ic('ic-drop', icDrop), ic('ic-gift', icGift), ic('ic-plus', icPlus), ic('ic-hand', icHand),
  ic('ic-moon', icMoon), ic('ic-sun', icSun), ic('ic-rain', icRain), ic('ic-sticker', icSticker), ic('ic-critter', icCritter),
  ic('ic-cat', icCat), ic('ic-decor', icDecor), ic('ic-seed', icSeed), ic('ic-question', icQuestion),
  ic('ic-basket', icBasket), ic('ic-flag', icFlag),
];

// ---------------------------------------------------------------- paper pieces
// A piece of cream paper: soft drop shadow, flat paper, a faint warm tint along the edge, pencil edge.
// (The bake squares the alpha of see-through paint, so shadows are written stronger than they end up.)
let clipN = 0;
const paper = (d, { dx = 3, dy = 5, so = 0.5, fill = P.card, tint = 7, penO = 0.6, rule = '' } = {}) => {
  const id = `ui-clip-${++clipN}`;
  const fr = rule ? ` fill-rule="${rule}" clip-rule="${rule}"` : '';
  // A slow, shallow wobble for the cut edge: paper and pencil line move together, and the edge stays
  // even enough to be stretched as a border image.
  return `<defs><clipPath id="${id}"><path d="${d}"${fr}/></clipPath>`
    + `<filter id="${id}-wob" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="0.016" numOctaves="1" seed="4" result="n"/>`
    + `<feDisplacementMap in="SourceGraphic" in2="n" scale="3.2" xChannelSelector="R" yChannelSelector="G"/><feGaussianBlur stdDeviation=".38"/></filter></defs>`
    + `<path d="${d}"${fr} fill="${SHADOW}" opacity="${so}" transform="translate(${dx} ${dy})" filter="url(#shadow)"/>`
    + `<g filter="url(#${id}-wob)"><path d="${d}"${fr} fill="${fill}"/>`
    + (tint ? `<g clip-path="url(#${id})"><path class="softS" d="${d}" fill="none" stroke="#e6d4ac" stroke-width="${tint}" opacity=".7"/></g>` : '')
    + `<path d="${d}" fill="none" stroke="${P.pencil}" stroke-width="1.25" stroke-linejoin="round" opacity="${penO}"/></g>`;
};
const circleD = (cx, cy, r) => `M${cx} ${cy - r} A${r} ${r} 0 1 1 ${cx} ${cy + r} A${r} ${r} 0 1 1 ${cx} ${cy - r}Z`;
const rrectD = (x, y, w, h, r) => `M${x + r} ${y} L${x + w - r} ${y} Q${x + w} ${y} ${x + w} ${y + r} L${x + w} ${y + h - r} Q${x + w} ${y + h} ${x + w - r} ${y + h} L${x + r} ${y + h} Q${x} ${y + h} ${x} ${y + h - r} L${x} ${y + r} Q${x} ${y} ${x + r} ${y}Z`;

const uiDisc = paper(circleD(55, 55, 43), { dx: 2.5, dy: 4.5 });
const uiDiscOn = paper(circleD(62, 62, 49), { dx: 3, dy: 5, tint: 0 })
  + `<circle class="w" cx="62" cy="62" r="45.500" fill="#f3dc98" opacity=".95"/>`
  + `<circle class="ws" cx="62" cy="62" r="42.500" fill="none" stroke="#d9ac4e" stroke-width="4"/>`;

// luggage tag: borders left 44, right 18, top and bottom 16
const tagD = 'M36 5 L165 5 Q170 5 170 10 L170 48 Q170 53 165 53 L36 53 Q33.500 53 31.500 51 L9 31 Q7 29 9 27 L31.500 7 Q33.500 5 36 5Z';
const tagHole = 'M25 24.200 A4.800 4.800 0 1 0 25 33.800 A4.800 4.800 0 1 0 25 24.200Z';
const uiTag = paper(`${tagD} ${tagHole}`, { dx: 2.5, dy: 4, tint: 5, rule: 'evenodd' })
  + `<circle class="ws" cx="25" cy="29" r="7.800" fill="none" stroke="#e2c283" stroke-width="3.600" opacity=".9"/>`;

// card: border 26
const uiCard = paper(rrectD(6, 5, 282, 181, 9), { dx: 3, dy: 5, tint: 8 });

// large sheet with slightly torn corners: border 44
const panelD = 'M8 40 L8 31 L11 27 L10 23 L15 20 L16 16 L21 14 L23 10 L28 9 L30 7'
  + ' L560 7 L563 11 L567 7 L580 7 Q588 7 588 15'
  + ' L588 368 L556 402'
  + ' L36 402 L33 396.500 L29 402 L17 402 Q8 402 8 393 Z';
const panelFold = 'M588 368 L556 402 L561 377 Q562 372 567 371Z';
const uiPanel = paper(panelD, { dx: 4, dy: 7, so: 0.5, tint: 12 })
  + `<path d="${panelFold}" fill="${SHADOW}" opacity=".4" transform="translate(-2 -1)" filter="url(#shadow)"/>`
  + `<path d="${panelFold}" fill="#f1e6cb"/>`
  + pen(panelFold, { o: 0.55 });

// washi tape
const tapeD = 'M10 6 L80 6 L77 8.700 L80 11.300 L77 14 L80 16.700 L77 19.300 L80 22 L10 22 L13 19.300 L10 16.700 L13 14 L10 11.300 L13 8.700Z';
const uiTape = `<path class="ws" d="${tapeD}" fill="#e2a9a9" opacity=".93"/>`
  + `<g stroke="#f6dedb" stroke-width="3.400" opacity=".8">${[22, 34, 46, 58, 70].map((x) => `<path d="M${x + 1.5} 7.500 L${x - 1.5} 20.500"/>`).join('')}</g>`;

// speech bubbles
const bubbleS = 'M45.500 59 A27 27 0 1 0 30.500 59 Q34.500 66 38 75 Q41.500 66 45.500 59Z';
const uiBubbleS = paper(bubbleS, { dx: 2, dy: 3.5, tint: 5 });
const bubbleL = 'M40 6 L110 6 Q142 6 142 38 L142 52 Q142 84 110 84 L85 84 Q80 93 75 102 Q70 93 65 84 L40 84 Q8 84 8 52 L8 38 Q8 6 40 6Z';
const uiBubbleL = paper(bubbleL, { dx: 2.5, dy: 4, tint: 6 });

// wide painted buttons: border 30
const button = (base, light, dark) => paper(rrectD(5, 4, 208, 56, 17), { dx: 2.5, dy: 5, tint: 0 })
  + `<rect class="ws" x="9.500" y="8.500" width="199" height="47" rx="13" fill="${base}"/>`
  + `<rect class="ws" x="18" y="11.500" width="182" height="12" rx="6" fill="${light}" opacity=".6"/>`
  + `<rect class="ws" x="15" y="44" width="188" height="8.500" rx="4.200" fill="${dark}" opacity=".42"/>`;

// number dot
const uiBadge = pap(C(22, 22, 15)) + ws(PINK, C(22, 22, 15)) + wso(PINK_L, 0.7, E(26, 17, 6, 4, 30))
  + `<circle class="pen" cx="22" cy="22" r="15" style="opacity:.4"/>`;

// heading ribbon
const ribBand = 'M48 20 Q190 30 332 20 L332 64 Q190 74 48 64Z';
const ribTailL = 'M16 30 L64 28 L64 74 L16 78 L30 54Z', ribTailR = 'M364 30 L316 28 L316 74 L364 78 L350 54Z';
const uiRibbon = `<path d="M30 40 L350 40 L350 80 L30 80Z" fill="${SHADOW}" opacity=".4" class="softS"/>`
  + pap(Pth(ribBand), Pth(ribTailL), Pth(ribTailR))
  + ws('#d79a9c', Pth(ribTailL)) + ws('#d79a9c', Pth(ribTailR))
  + ws('#bd7f86', Pth('M48 63 L64 64 L64 74Z')) + ws('#bd7f86', Pth('M332 63 L316 64 L316 74Z'))
  + wm('#ecc0bb', Pth(ribBand))
  + `<path class="softS" d="M74 29 Q190 38 306 29 L306 35 Q190 44 74 35Z" fill="#f8e4de" opacity=".75"/>`
  + pen('M56 26 Q190 35.500 324 26 M56 58.500 Q190 68 324 58.500', { c: '#a8686f', w: 1.6, o: 0.55, dash: '6 5' })
  + pen(`${ribBand}`, { o: 0.4 });

// mist over a locked place
const uiMist = `<g class="soft" fill="#fbf6ea">${E(130, 102, 108, 64)}${E(84, 72, 62, 52)}${E(168, 68, 68, 52)}${E(56, 114, 42, 40)}${E(204, 114, 42, 42)}</g>`
  + `<g class="soft" fill="#d6dccf" opacity=".6">${E(110, 128, 60, 14)}${E(64, 96, 22, 14)}${E(190, 100, 30, 10)}</g>`
  + `<g class="soft" fill="${HI}" opacity=".9">${E(170, 62, 44, 20)}${E(92, 66, 34, 16)}${E(140, 104, 40, 12)}</g>`
  + pen('M70 70 C 80 58 98 58 104 70 M150 60 C 162 46 186 48 192 64 M96 118 C 110 110 126 112 134 122 M176 112 C 186 104 200 106 206 116', { c: '#a7b1a8', w: 2, o: 0.5 });

const papers = [
  sprite('ui-disc', 110, 110, 55, 55, uiDisc),
  sprite('ui-disc-on', 124, 124, 62, 62, uiDiscOn),
  sprite('ui-tag', 180, 64, 90, 32, uiTag),
  sprite('ui-card', 300, 200, 150, 100, uiCard),
  sprite('ui-panel', 600, 420, 300, 210, uiPanel),
  sprite('ui-tape', 90, 28, 45, 14, uiTape),
  sprite('ui-bubble-s', 76, 84, 38, 82, uiBubbleS),
  sprite('ui-bubble-l', 150, 112, 75, 110, uiBubbleL),
  sprite('ui-button-green', 220, 72, 110, 36, button('#a9c97a', '#cfe2a2', '#86ad62')),
  sprite('ui-button-ochre', 220, 72, 110, 36, button('#ecc873', '#f8e7b0', '#d9a441')),
  sprite('ui-badge', 44, 44, 22, 22, uiBadge),
  sprite('ui-ribbon', 380, 90, 190, 45, uiRibbon),
  sprite('ui-mist', 260, 190, 130, 95, uiMist),
];

// ---------------------------------------------------------------- effects
const fxHeartD = 'M0 15 C -22 2 -18 -15 -7.500 -14 C -3.500 -13.500 -1 -11 0 -8 C 1 -11 3.500 -13.500 7.500 -14 C 18 -15 22 2 0 15Z';
const fxDropD = 'M0 -13 C 4 -6 9 -1 9 5 C 9 10 5 13 0 13 C -5 13 -9 10 -9 5 C -9 -1 -4 -6 0 -13Z';

// tilted watering can, spout tip at 0,0 before the tilt
const fcBody = Pth('M46 -8 L98 -8 L102 52 L42 52Z');
const fcSpout = Pth('M46 26 L10 -3 L3 6 L44 46Z');
const fcHandle = 'M100 0 C 132 -4 132 46 102 42';
const fxCan = `<g transform="translate(22 93) rotate(-43)">`
  + pap(SH(fcHandle, 8), fcBody, fcSpout, E(5, 2, 5.5, 12, 38))
  + wss(BLUE_D, S(fcHandle, 8))
  + ws(BLUE_D, fcSpout)
  + wm(BLUE, fcBody)
  + wso(BLUE_L, 0.8, Pth('M78 -2 L92 -2 L95 46 L80 46Z'))
  + wso('#7397ab', 0.5, Pth('M48 -2 L60 -2 L57 46 L45 46Z'))
  + ws(BLUE_D, E(72, -8, 25, 5.5))
  + ws('#7da2b6', E(5, 2, 5.5, 12, 38))
  + pen('M46 -8 L42 52 L102 52 L98 -8', { o: 0.4 })
  + `</g>`;

const fxSplash = wso('#9cc3d8', 0.8, E(45, 30, 24, 4.5))
  + wss('#8fb9d0', S('M36 28 C 32 22 27 19 21 19', 3.6), S('M54 28 C 58 22 63 19 69 19', 3.6), S('M45 26 L45 15', 3.6))
  + plain('#8fb9d0', 0.95, C(15, 15, 2.8), C(75, 15, 2.8), C(45, 8, 3), C(30, 9, 2.4), C(60, 9, 2.4));

const fxRain = `<defs><linearGradient id="ui-rain-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d3e6f1" stop-opacity="0"/><stop offset=".3" stop-color="#c2dcec" stop-opacity=".95"/><stop offset="1" stop-color="#86b5d8" stop-opacity="1"/></linearGradient>`
  + `<filter id="ui-blur1" x="-50%" y="-10%" width="200%" height="120%"><feGaussianBlur stdDeviation=".7"/></filter></defs>`
  + `<path d="M14.800 5 L13.200 49 Q10 58 6.800 49 Z" fill="url(#ui-rain-g)" filter="url(#ui-blur1)" transform="rotate(5 10 30)"/>`;

const fxCloud = `<g class="soft" fill="#9db2c1">${E(190, 98, 148, 32)}${E(112, 80, 62, 40)}${E(192, 66, 78, 40)}${E(272, 82, 64, 38)}</g>`
  + `<g class="softS" fill="#8ba2b4" opacity=".5">${E(150, 94, 30, 14)}${E(246, 98, 26, 11)}${E(196, 84, 22, 9)}</g>`
  + `<g class="soft" fill="#7b92a4" opacity=".75">${E(190, 114, 128, 13)}${E(120, 104, 40, 10)}</g>`
  + `<g class="soft" fill="#c9d7de" opacity=".85">${E(206, 52, 48, 14)}${E(286, 68, 34, 12)}${E(118, 64, 34, 12)}</g>`;

const fxCloudWhite = `<g class="soft" fill="#fbf6ea">${E(150, 74, 110, 21)}${E(96, 62, 46, 28)}${E(156, 52, 56, 28)}${E(212, 64, 44, 24)}</g>`
  + `<g class="soft" fill="#c9d6d6" opacity=".7">${E(150, 86, 92, 7)}</g>`
  + `<g class="softS" fill="${HI}" opacity=".9">${E(166, 44, 34, 10)}${E(100, 54, 24, 8)}</g>`;

const fxSun = `<circle class="soft" cx="85" cy="85" r="56" fill="#f6e2a3" opacity=".9"/>`
  + `<circle class="w" cx="85" cy="85" r="33" fill="#f1d282" opacity=".95"/>`
  + `<ellipse class="ws" cx="94" cy="76" rx="13" ry="10" fill="#f9ebb4" opacity=".7" transform="rotate(-30 94 76)"/>`;

const fxMoon = `<defs><radialGradient id="ui-moon-g"><stop offset="0" stop-color="#f6efc9" stop-opacity=".72"/><stop offset=".5" stop-color="#f4ecc4" stop-opacity=".5"/><stop offset="1" stop-color="#f2e9bd" stop-opacity="0"/></radialGradient></defs>`
  + `<circle cx="64" cy="66" r="62" fill="url(#ui-moon-g)"/>`
  + `<g transform="translate(61 69) scale(1.15)">`
  + ws('#f6ecc2', Pth(crescentD))
  + wso('#e3d49a', 0.6, Pth('M-20 -14 A26 26 0 0 0 4 27 A30 30 0 0 1 -20 -14Z'))
  + wso('#e3d49a', 0.5, C(-14, 8, 3.5), C(-6, 19, 2.5))
  + `</g>`;

const fxGlow = `<defs><radialGradient id="ui-glow-g"><stop offset="0" stop-color="#f9e7a6" stop-opacity=".98"/><stop offset=".3" stop-color="#f8e3a0" stop-opacity=".9"/><stop offset=".65" stop-color="#f6dc92" stop-opacity=".55"/><stop offset="1" stop-color="#f4d688" stop-opacity="0"/></radialGradient></defs>`
  + `<circle cx="90" cy="90" r="88" fill="url(#ui-glow-g)"/>`;

const noteD1 = 'M27 38 L27 9 C 31 13 37 15 37 23';
const fxNote = `<g opacity=".8" fill="${P.halo}" stroke="${P.halo}">${E(19, 39, 8.5, 6.5, -20)}<path d="${noteD1}" fill="none" stroke-width="7.500" stroke-linecap="round" stroke-linejoin="round"/></g>`
  + ws(PINK, E(19, 39, 8.5, 6.5, -20), `<path d="${noteD1}" fill="none" stroke="${PINK}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`);

const zzzD = 'M12 30 L24 30 L12 46 L25 46 M30 12 L46 12 L30 32 L47 32';
const fx = [
  sprite('fx-spark', 48, 48, 24, 24, `<circle class="softS" cx="24" cy="24" r="10" fill="#f6e2a3" opacity=".7"/><g transform="translate(24 24)">${ws(OCHRE, Pth(sparkPath(18, 0.22)))}${plain('#f9ebb4', 0.8, C(0, 0, 3))}</g>`),
  sprite('fx-heart', 48, 48, 24, 24, `<g transform="translate(24 24)">${pap(Pth(fxHeartD))}${ws(PINK, Pth(fxHeartD))}${wso(PINK_L, 0.85, E(8, -7, 4.5, 3, 35))}</g>`),
  sprite('fx-drop', 30, 40, 15, 20, `<g transform="translate(15 21)">${ws('#9cc3d8', Pth(fxDropD))}${plain(HI, 0.85, E(3.500, 3, 1.6, 3.4, -18))}</g>`),
  sprite('fx-poof', 120, 100, 60, 50, `<g class="softS" fill="${HI}">${C(44, 54, 24)}${C(70, 44, 26)}${C(84, 60, 20)}${C(58, 66, 20)}</g>`
    + `<g class="softS" fill="#d9d3c0" opacity=".6">${E(52, 70, 22, 7)}${E(84, 68, 12, 5)}</g>`
    + pen('M30 50 C 34 38 48 36 54 44 M62 30 C 74 24 88 32 88 44 M72 70 C 80 74 92 70 96 60', { c: '#a89c8a', w: 2, o: 0.5 })),
  sprite('fx-leaf', 36, 28, 18, 14, `<g transform="translate(18 14) rotate(-14)">${ws('#8fb36b', Pth('M-12 0 C -7 -9 6 -9 12 0 C 6 9 -7 9 -12 0Z'))}${wso('#b5d27e', 0.8, E(2, -3, 5, 2.200))}${pen('M-11 0 C -4 1 4 -1 10 0', { c: '#4f6d3a', w: 1.2, o: 0.6 })}</g>`),
  sprite('fx-zzz', 56, 56, 28, 28, `<path d="${zzzD}" fill="none" stroke="${P.halo}" stroke-width="6.500" stroke-linecap="round" stroke-linejoin="round" opacity=".85"/>` + pen(zzzD, { w: 2.8, o: 0.85 })),
  sprite('fx-can', 150, 120, 20, 95, fxCan),
  sprite('fx-splash', 90, 40, 45, 20, fxSplash),
  sprite('fx-rain', 20, 60, 10, 30, fxRain),
  sprite('fx-cloud', 380, 160, 190, 80, fxCloud),
  sprite('fx-cloud-white', 300, 120, 150, 60, fxCloudWhite),
  sprite('fx-sun', 170, 170, 85, 85, fxSun),
  sprite('fx-moon', 130, 130, 65, 65, fxMoon),
  sprite('fx-star', 30, 30, 15, 15, `<circle class="softS" cx="15" cy="15" r="5" fill="#f8efc6" opacity=".8"/><g transform="translate(15 15)"><path d="${sparkPath(9, 0.24)}" fill="#f8efc6"/></g>`),
  sprite('fx-glow', 180, 180, 90, 90, fxGlow),
  sprite('fx-ring', 120, 120, 60, 60, `<circle class="pen" cx="60" cy="60" r="47" style="stroke:${OCHRE};stroke-width:3.200;opacity:.9"/><ellipse class="pen" cx="60.500" cy="59.500" rx="48.500" ry="46" transform="rotate(20 60 60)" style="stroke:${OCHRE_L};stroke-width:1.800;opacity:.8"/>`),
  sprite('fx-note', 44, 52, 22, 26, fxNote),
];

export default [...icons, ...papers, ...fx];
