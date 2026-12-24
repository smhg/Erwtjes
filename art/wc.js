// Watercolour toolkit for the sprite sources in art/*.js.
// The game never loads this: dev/bake.mjs paints every sprite once into img/<module>/<id>.webp,
// because these filters are far too heavy to run on a tablet.

// Shared palette (the mockup styles/aquarel.html is the reference picture).
export const P = {
  paper: '#f6eedd', card: '#fbf5e6', halo: '#f8f0df',
  ink: '#5a4636', pencil: '#6f5646',
  sky1: '#aecfda', sky2: '#cfe1dc', sky3: '#efe7cb', sun: '#f1d282',
  far1: '#bbd1c8', far2: '#a2c19c', fir: '#86ab9c',
  meadow1: '#d6dea8', meadow2: '#bfd093', meadow3: '#a3be7d', shade: '#87a868',
  leaf1: '#8fae74', leaf2: '#6f9562', leaf3: '#a9c27c', leafHi: '#c3d494',
  pea1: '#7fa65e', pea2: '#8fb36b', pea3: '#a3c07a', pod: '#a6ca68',
  soil1: '#b48d70', soil2: '#93705a', soilWet: '#7d5c49', stone1: '#d9cfbd', stone2: '#c6bba8',
  wood1: '#b7a089', wood2: '#b89a76', wicker1: '#d6ad6c', wicker2: '#b98c4f', bark: '#a58a72',
  pink: '#d98a90', pink2: '#dc9aa3', blush: '#e9a09c', red: '#cd776d',
  ochre: '#e0ad42', ochre2: '#e5c98c', blue: '#a2c1cf', blue2: '#9cb7d4', lilac: '#b6a0d6',
};

// Filters. wash = medium shapes, washS = small shapes, washL = foliage dabs, washXL = big background washes.
// Each one wobbles the edge, pools darker pigment at the rim and adds granulation.
export const DEFS = `
  <filter id="wash" x="-15%" y="-15%" width="130%" height="130%" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="3" seed="7" result="n"/>
    <feDisplacementMap in="SourceGraphic" in2="n" scale="8" xChannelSelector="R" yChannelSelector="G"/>
    <feGaussianBlur stdDeviation="0.6" result="d"/>
    <feGaussianBlur in="d" stdDeviation="4" result="b"/>
    <feComponentTransfer in="b" result="inner"><feFuncA type="linear" slope="2.4" intercept="-1.3"/></feComponentTransfer>
    <feColorMatrix in="d" type="saturate" values="1.35" result="sat"/>
    <feComponentTransfer in="sat" result="dark"><feFuncR type="linear" slope=".8"/><feFuncG type="linear" slope=".8"/><feFuncB type="linear" slope=".8"/></feComponentTransfer>
    <feComposite in="dark" in2="inner" operator="out" result="edge"/>
    <feComposite in="d" in2="inner" operator="in" result="mid"/>
    <feMerge result="m"><feMergeNode in="edge"/><feMergeNode in="mid"/></feMerge>
    <feColorMatrix in="n" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 2.4 0 -0.7" result="bl"/>
    <feComposite in="m" in2="bl" operator="arithmetic" k1=".3" k2=".74" k3="0" k4="0" result="m2"/>
    <feTurbulence type="fractalNoise" baseFrequency="0.7" numOctaves="2" seed="3" result="g"/>
    <feColorMatrix in="g" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  2.2 0 0 0 -0.6" result="gr"/>
    <feComposite in="m2" in2="gr" operator="arithmetic" k1=".12" k2=".9" k3="0" k4="0"/>
  </filter>
  <filter id="washL" x="-15%" y="-15%" width="130%" height="130%" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency="0.024" numOctaves="3" seed="31" result="n"/>
    <feDisplacementMap in="SourceGraphic" in2="n" scale="30" xChannelSelector="R" yChannelSelector="G"/>
    <feGaussianBlur stdDeviation="0.8" result="d"/>
    <feGaussianBlur in="d" stdDeviation="5" result="b"/>
    <feComponentTransfer in="b" result="inner"><feFuncA type="linear" slope="2.4" intercept="-1.3"/></feComponentTransfer>
    <feColorMatrix in="d" type="saturate" values="1.35" result="sat"/>
    <feComponentTransfer in="sat" result="dark"><feFuncR type="linear" slope=".8"/><feFuncG type="linear" slope=".8"/><feFuncB type="linear" slope=".8"/></feComponentTransfer>
    <feComposite in="dark" in2="inner" operator="out" result="edge"/>
    <feComposite in="d" in2="inner" operator="in" result="mid"/>
    <feMerge result="m"><feMergeNode in="edge"/><feMergeNode in="mid"/></feMerge>
    <feColorMatrix in="n" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 2.8 0 -0.9" result="bl"/>
    <feComposite in="m" in2="bl" operator="arithmetic" k1=".42" k2=".64" k3="0" k4="0"/>
  </filter>
  <filter id="washS" x="-25%" y="-25%" width="150%" height="150%" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves="2" seed="5" result="n"/>
    <feDisplacementMap in="SourceGraphic" in2="n" scale="3.5" xChannelSelector="R" yChannelSelector="G"/>
    <feGaussianBlur stdDeviation="0.45" result="d"/>
    <feGaussianBlur in="d" stdDeviation="1.8" result="b"/>
    <feComponentTransfer in="b" result="inner"><feFuncA type="linear" slope="2.4" intercept="-1.3"/></feComponentTransfer>
    <feColorMatrix in="d" type="saturate" values="1.3" result="sat"/>
    <feComponentTransfer in="sat" result="dark"><feFuncR type="linear" slope=".8"/><feFuncG type="linear" slope=".8"/><feFuncB type="linear" slope=".8"/></feComponentTransfer>
    <feComposite in="dark" in2="inner" operator="out" result="edge"/>
    <feComposite in="d" in2="inner" operator="in" result="mid"/>
    <feMerge result="m"><feMergeNode in="edge"/><feMergeNode in="mid"/></feMerge>
    <feTurbulence type="fractalNoise" baseFrequency="0.7" numOctaves="2" seed="3" result="g"/>
    <feColorMatrix in="g" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  2.2 0 0 0 -0.6" result="gr"/>
    <feComposite in="m" in2="gr" operator="arithmetic" k1=".1" k2=".92" k3="0" k4="0"/>
  </filter>
  <filter id="washXL" x="-5%" y="-5%" width="110%" height="110%" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency="0.012" numOctaves="4" seed="21" result="n"/>
    <feDisplacementMap in="SourceGraphic" in2="n" scale="26" xChannelSelector="R" yChannelSelector="G"/>
    <feGaussianBlur stdDeviation="1.2" result="d"/>
    <feGaussianBlur in="d" stdDeviation="7" result="b"/>
    <feComponentTransfer in="b" result="inner"><feFuncA type="linear" slope="2.4" intercept="-1.3"/></feComponentTransfer>
    <feColorMatrix in="d" type="saturate" values="1.3" result="sat"/>
    <feComponentTransfer in="sat" result="dark"><feFuncR type="linear" slope=".86"/><feFuncG type="linear" slope=".86"/><feFuncB type="linear" slope=".86"/></feComponentTransfer>
    <feComposite in="dark" in2="inner" operator="out" result="edge"/>
    <feComposite in="d" in2="inner" operator="in" result="mid"/>
    <feMerge result="m"><feMergeNode in="edge"/><feMergeNode in="mid"/></feMerge>
    <feColorMatrix in="n" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 2.6 0 -0.8" result="bl"/>
    <feComposite in="m" in2="bl" operator="arithmetic" k1=".34" k2=".7" k3="0" k4="0" result="m2"/>
    <feTurbulence type="fractalNoise" baseFrequency="0.6" numOctaves="2" seed="9" result="g"/>
    <feColorMatrix in="g" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  2.2 0 0 0 -0.6" result="gr"/>
    <feComposite in="m2" in2="gr" operator="arithmetic" k1=".1" k2=".92" k3="0" k4="0"/>
  </filter>
  <filter id="pencil" x="-20%" y="-20%" width="140%" height="140%">
    <feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="2" seed="11" result="n"/>
    <feDisplacementMap in="SourceGraphic" in2="n" scale="3" xChannelSelector="R" yChannelSelector="G"/>
  </filter>
  <filter id="soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="9"/></filter>
  <filter id="softS" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="4"/></filter>
  <filter id="shadow" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="3"/></filter>
  <!-- paper grain, multiplied onto whatever is painted (the bake wraps every sprite in this) -->
  <filter id="paperOn" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="3" seed="2" result="t"/>
    <feColorMatrix in="t" type="matrix" values="0 0 0 0 .42  0 0 0 0 .34  0 0 0 0 .24  0.36 0 0 0 -0.125" result="g"/>
    <feBlend in="g" in2="SourceGraphic" mode="multiply" result="m"/>
    <feComposite in="m" in2="SourceGraphic" operator="in"/>
  </filter>
  <!-- the same plus soft large mottling, for full backgrounds -->
  <filter id="paperBg" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency="0.006 0.012" numOctaves="3" seed="14" result="t0"/>
    <feColorMatrix in="t0" type="matrix" values="0 0 0 0 .55  0 0 0 0 .45  0 0 0 0 .3  0.24 0 0 0 -0.1" result="mo"/>
    <feBlend in="mo" in2="SourceGraphic" mode="multiply" result="m0"/>
    <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="3" seed="2" result="t"/>
    <feColorMatrix in="t" type="matrix" values="0 0 0 0 .42  0 0 0 0 .34  0 0 0 0 .24  0.36 0 0 0 -0.125" result="g"/>
    <feBlend in="g" in2="m0" mode="multiply" result="m"/>
    <feComposite in="m" in2="SourceGraphic" operator="in"/>
  </filter>
`;

// Classes for sprite markup. Put a fill (or stroke) on the element or a parent; the class adds the paint look.
export const CSS = `
  .xl { filter: url(#washXL); }
  .w  { filter: url(#wash); }
  .ws { filter: url(#washS); }
  .wl { filter: url(#washL); }
  .pen { filter: url(#pencil); fill: none; stroke: ${P.pencil}; stroke-width: 1.4; stroke-linecap: round; stroke-linejoin: round; opacity: .62; }
  .soft { filter: url(#soft); }
  .softS { filter: url(#softS); }
  .pap { fill: ${P.halo}; stroke: ${P.halo}; stroke-width: 7; stroke-linejoin: round; stroke-linecap: round; }
  .ink { fill: ${P.ink}; }
`;

// One sprite. w, h: size in scene pixels (the scene is 1280 x 800). ax, ay: the anchor inside the sprite,
// the point the game positions (for anything standing on the ground: bottom centre of its foot).
// body: SVG markup in 0..w, 0..h coordinates. opaque: true for full backgrounds (no transparency).
export function sprite(id, w, h, ax, ay, body, opts = {}) {
  return { id, w, h, ax, ay, body, opaque: !!opts.opaque };
}

// Small helpers for building markup.
export const g = (attrs, ...kids) => `<g ${attrs}>${kids.join('')}</g>`;
export const at = (x, y, body, extra = '') => `<g transform="translate(${x} ${y}) ${extra}">${body}</g>`;

// Deterministic random numbers, so a sprite looks the same on every bake.
export function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}
