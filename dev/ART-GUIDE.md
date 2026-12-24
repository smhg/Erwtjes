# Erwtjes art guide

Erwtjes is a calm forest-garden game about growing peas, with cats, for a 10-year-old who adores cats and nature.
The chosen look is **soft watercolour picture book**. The reference picture is `styles/shots/aquarel.png`
(source `styles/aquarel.html`): look at the picture first, then read how the source builds the cat, the
plants and the trees. Everything you paint must look as if it came from that same book.

## How art gets into the game

The watercolour filters are far too heavy for a tablet, so the game never runs them. You write sprite *sources*
(SVG markup in a JavaScript module); `dev/bake.mjs` paints each one once into `img/<module>/<id>.webp` at 1.5x.
The game only moves those ready-made pictures around. Consequences:

- A sprite is a fixed picture. No text in sprites (the game adds text itself, in two languages).
- Parts that must move separately are separate sprites. Everything else in a sprite is baked together.
- Anything outside the sprite's box is cut off. Washes wobble and bleed: keep **10 px of empty margin** inside the box.
- Filters work in sprite units. If you scale a group, its wobble and dark rim scale with it. Draw shapes at the
  size they will have and pick the wash class by the size of the shape.

## A module

`art/<module>.js`:

```js
import { sprite, P, at, rng } from './wc.js';
import { VARIETIES } from '../js/core/data.js';   // only if you need the content tables

export default [
  sprite('pea-groen', 60, 60, 30, 30, `<circle class="ws" fill="#a1c666" cx="30" cy="30" r="21"/>...`),
  // sprite(id, width, height, anchorX, anchorY, svgMarkup, { opaque: true } for full backgrounds only)
];
```

Width and height are in scene pixels (the whole game scene is 1280 x 800). The anchor is the point the game
positions: for anything standing on the ground it is the bottom centre of its foot, for flying or round things
the centre. Use exactly the ids, sizes and anchors listed for your module below: the game code is written against them.

## The toolkit (`art/wc.js`)

Read it, it is short. Classes to put on shapes (set `fill` or `stroke` on the element or a parent group):

| class | use for |
|---|---|
| `ws` | small shapes, up to about 45 px (leaves, peas, ears, paws, petals) |
| `w` | medium shapes, 45 to 160 px (bodies, heads, pots) |
| `wl` | foliage dabs: loose blotchy edges that stop circles looking like circles |
| `xl` | big background washes (sky, meadow, hills) |
| `pen` | thin wobbly pencil line (brown by default; override `stroke`, `stroke-width`, `opacity`) |
| `soft`, `softS` | plain blur, for cast shadows and glows |
| `pap` | the paper halo (see below) |

`P` is the shared palette. Use it, and stay in its family when you need another colour: muted, slightly greyed,
never neon, never pure black or pure white (darkest `#3f302a`, lightest `#fffaf0`).

## Rules of the look

1. **Washes, not flat fills.** Every coloured area gets a wash class. A shape is usually built from 2 to 4
   overlapping washes (base, a darker or warmer dab, a lighter one), not one flat shape.
2. **Paper halo.** Every foreground subject first paints its whole silhouette in paper colour, slightly larger
   (`<g class="pap">` with the outline paths, see the cat in the mockup). A sliver of paper then shows around it
   and it stays readable on any background. Backgrounds and soft effects (glow, shadow, rain) have no halo.
3. **Pencil.** A thin brown pencil line follows the main outlines loosely (`pen`, opacity .4 to .6) and draws
   small details: whiskers, weave, bark, leaf veins. Never a heavy even outline.
4. **Eyes and faces.** Plain unfiltered dark ellipses `#3f302a` with two paper-white highlights, pink blush
   washes on the cheeks. Only cats and animals have faces. Peas, pods and plants do not.
5. **Ground shadow.** Things standing on the ground get a soft green-grey shadow ellipse under them
   (`class="soft"` or `softS`, fill `#6f8a5c`, opacity .3 to .4), inside the sprite box.
6. **Light comes from the upper right.** Lighter dabs upper right, pooled darker colour lower left.
7. **Calm and cute.** Round, soft, friendly proportions. Nothing scary, nothing busy.

## Working method

Run everything from the project folder, one simple command per call. No `rm`, no installs, no git.
Edit only your own `art/<module>.js`; the bake writes `img/<module>/` and `js/gen/<module>.js` for you.

1. Contact sheet with names, box outlines and a red anchor mark:
   `sh dev/shot.sh "dev/bake.html?mod=<module>&preview" dev/shots/<module>.png 1400 1600`
   Add `&only=id1,id2` or `&only=cat-mies-*` for a few sprites, `&zoom=2` to look closely,
   `&preview=paper` or `&preview=night` for another backdrop. Pick the window size so everything fits.
2. Read the PNG and judge it honestly against `styles/shots/aquarel.png`: same softness, same palette, same
   charm? Is anything cut off at the box edge? Is the anchor where the foot is? Would a child recognise it at once?
3. Fix and repeat. Expect three or more rounds for anything with a face.
4. When the sheet is right: `node dev/bake.mjs <module>` and look at two or three of the written images.

When done, report in a few lines: what you made, anything that deviates from the list, anything you are not happy with.

---

## Module `bg1`: backgrounds, part 1 (opaque, 1280 x 800, anchor 0,0, `{ opaque: true }`)

A background is a full painting with a ragged painted edge and about 14 px of bare paper around it, as in the mockup.
The game lays its own things on top, so the background must leave room:

- Keep calm (sky, plain grass, nothing important): the top strip y < 110, and the bottom centre x 400..880, y > 695.
- Paint the **soil bed** under the plots: each plot is the foot point of a plant; give it a soil mound about
  130 wide, with the bed joined up along a row and edged with stones or planks like the mockup. Plants are
  up to 150 wide and 235 tall above the foot point; nothing important behind them.
- At every "object", "decoration", "cat" and "animal" point the game places a sprite with its foot on that point:
  paint open ground there (grass, moss, path), no props.
- No animals, no cats, no pea plants, no text, no sun or moon (the game adds weather and night itself).

`bg-plek`, the clearing. The scene of the mockup without its cats, plants, basket and HUD: big tree left, birch
right, forest edge behind, meadow, stepping stones, ferns and mushrooms in the corners.
Plots (y 560): x 265, 415, 565, 715, 865, 1015. Objects: rain barrel 95,585; shelling table 215,775;
signpost 1205,610. Decorations: 450,400; 1160,455; 935,755; 250,405. Cats: 1125,750; 640,405; 840,405.
Animals: air 330,250 and 900,230; ground 380,700; 1010,640; 160,660; tree 120,300 (a visible branch or knot hole there).

`bg-beek`, the brook. A clear shallow brook runs across the foreground (roughly y > 660) with stepping stones,
reeds and water lilies, a weeping willow on the left, a little wooden footbridge far right, forest behind.
The bed lies on the bank above the water. Moist, lush, a bit bluer-green than the clearing.
Plots (y 520): x 420, 570, 720, 870. Object: signpost 1205,590. Decorations: 280,410; 1010,405; 1170,470; 130,470.
Cats: 1090,610; 230,600; 640,365. Animals: air 300,280 and 950,260; ground 330,640; 980,650; 160,720 (a lily
pad or stone at the last one, for a frog); tree 150,280.

`bg-tafel`, the shelling table, seen from above at a slight angle: a worn wooden garden table filling the
screen, a strip of gingham cloth or meadow along the top edge. Left and centre (x 80..800, y 170..640) is empty
wood where the game lays pods. On the right a big earthenware bowl seen from above, centre 1030,440, about
330 wide: empty, glazed inside, the game drops peas into it. Calm; small details in the corners only
(a leaf, a ladybird-free twig, a wooden spoon).

## Module `bg2`: backgrounds, part 2 (same rules as `bg1`)

`bg-eik`, the old oak. A huge old oak fills the left third: thick mossy trunk (about x 60..380), big roots,
a dark knot hole at 250,300 (an owl will sit in it) and a strong branch reaching right with a perch at 430,255
(a squirrel will sit there). Dappled shade, deeper greens, mushrooms, acorns, ivy. Bed to the right of the trunk.
Plots (y 590): x 590, 740, 890, 1040. Objects: rain barrel 440,605; signpost 1215,640.
Decorations: 660,410; 900,410; 1150,455; 965,760. Cats: 1130,755; 330,745 (between two roots); 780,415.
Animals: air 700,240 and 1000,220; ground 520,720; 1010,690; 200,690.

`bg-wei`, the flower meadow. Open and sunny: rolling meadow full of wildflowers (poppies, daisies, cornflowers,
buttercups, kept soft), distant forest and hills, a straw beehive (skep) on a little stand in the middle at
about 650,545 with its top near 650,470. Two beds side by side with the beehive between them.
Plots (y 575): left bed x 230, 380, 530; right bed x 770, 920, 1070. Objects: rain barrel 95,605; signpost 1215,615.
Decorations: 330,405; 650,400; 970,405; 1010,760. Cats: 1180,765; 215,775; 800,410.
Animals: air 420,250 and 860,230; ground 650,700; 1100,660; 330,690.

`bg-kaart`, the map: a hand-painted map of the forest garden on paper, seen from above like a treasure map.
Four little places joined by a dotted footpath, each a vignette about 230 x 170 around its centre:
the clearing 300,540 (tiny bed and big tree), the brook 560,300 (blue stream, bridge), the old oak 870,520
(one big round oak), the flower meadow 1060,260 (flowers, beehive). Forest dabs, hills, a compass rose in a
corner, a few footprints. Leave 60 px of plain paper under each vignette (the game writes the name there).
The usual keep-calm strips apply.

## Module `plants` (anchor = foot point)

All pea plants are 150 x 250 with anchor 75,232. The game swaps one stage picture for the next on the same
spot, so the soil heap and (from the vine stage on) the stick trellis must sit in exactly the same place in
every picture: write the plant as functions of (variety, stage) and reuse the parts. The background already has
the soil bed; the plant brings only a small heap of loose soil at its foot. No ground shadow needed.
Varieties, colours and shapes come from `VARIETIES` in `js/core/data.js` (pod, pea, flower, heart, leaf colours).

- `plant-seed`: a small heap of fresh soil with a pea half buried in it. Generic.
- `plant-sprout`: a seedling with two round leaves, about 60 high. Generic.
- `plant-vine-<id>` (16 varieties + `plant-vine-wonder`): young vine climbing two thirds up a three-stick
  trellis, leaves in the variety's leaf colour, tendrils.
- `plant-flower-<id>` (16 + `plant-flower-wonder`): full vine with 5 to 7 pea blossoms in the variety's
  flower and heart colours.
- `plant-pods-<id>` (16): full vine hung with 5 or 6 fat ripe pods in the variety's pod colour, a few
  blossoms left. This is the "ready" picture: the pods must be the first thing the eye sees.
- The `wonder` plant grows from a mystery pea: pale pearly leaves with a hint of lilac and tiny ochre sparkles,
  so it looks special without giving the child away.
- Make the special shapes show in the pod and flower pictures: `flat` thin flat pods, `plump` extra fat,
  `speckled` brown speckles, `dew` glassy with dewdrops, `sun` flowers like little suns, `rose` flowers like
  small roses, `heart` heart-shaped bumps, `moon` pale with a soft glow, `star` dark blue with ochre specks,
  `rainbow` soft bands of colour along the pod, `gold` warm gold with sparkle marks, `cat` pods with two tiny
  cat ears at the stem end.
- `soil-wet` 150 x 56, anchor 75,34: a dark moist soil patch (it lies under a watered plant).
- `plot-locked` 150 x 130, anchor 75,112: an overgrown plot, grass tufts, clover and a daisy, with a small
  blank wooden sign on a stick (the game writes the price on it; keep the board about 60 x 40, centred near 75,45).

## Module `peas` (for the shelling table, the counters and the books)

For each of the 16 varieties in `VARIETIES`:

- `pea-<id>` 60 x 60, anchor 30,30: one pea, about 44 across, in the variety's pea colour with a light spot.
  Shape specials: `heart` heart-shaped, `star` dark blue with a few ochre specks, `moon` pale with a faint halo,
  `rainbow` soft swirled bands, `gold` golden with a sparkle, `cat` with two tiny ears, `dew` glassy with a
  highlight, `speckled` speckled, `flat` a little smaller.
- `pod-<id>` 240 x 90, anchor 120,45: a closed pod lying on its side, stem end left, fat, with the pea bumps showing.
- `podopen-<id>` 240 x 110, anchor 120,55: the same pod split open along its seam, both halves visible,
  the hollows empty (the peas hop out as separate sprites).

Also `pea-wonder` 60 x 60, anchor 30,30: the mystery pea, pearly with a lilac sheen and a tiny ochre sparkle.
These are seen small (counters use them at about 30 px), so keep them simple, round and clearly coloured.

## Module `cats`

Ten cats, coats in `CATS` in `js/core/data.js` (`coat.kind`: tabby, fluffy, calico, tuxedo, solid, point, moon;
`base`, `dark`, `light`, `mid` colours, `eye`, `nose`; `kitten: true` is drawn smaller and rounder).
Proportions as the mockup cat: big head, small body, large dark eyes with two highlights (iris colour may show
as a thin ring), blush, tiny triangle nose. `fluffy` has a ruff and a plume tail, `point` has dark ears, mask,
paws and tail, `moon` is silvery with a small ochre crescent on the forehead, `tuxedo` has a white bib and socks.
Write the cat as a function of the coat and reuse it. For each cat id:

- `cat-<id>-sit` 180 x 200, anchor 90,190: sitting, facing the viewer, head slightly tilted, tail curled up at one side.
- `cat-<id>-blink` 180 x 200, anchor 90,190: exactly the same drawing with happy closed eyes (two soft arcs).
  The game swaps the two for blinking and when the cat is stroked, so nothing else may move.
- `cat-<id>-sleep` 190 x 120, anchor 95,108: curled up asleep, eyes closed.
- `cat-<id>-face` 100 x 100, anchor 50,50: just the head, for counters and books.

## Module `critters` (the nature diary)

Painted at diary size; the game shows them smaller in the garden, so keep shapes bold and simple.
Ground animals: anchor at the foot. Flying ones: anchor at the centre. Friendly faces, real colours.
Ids are `crit-<id>`:

| id | size | anchor | what |
|---|---|---|---|
| lieveheersbeestje | 110 x 100 | 55,50 | ladybird, seen from above at a slight angle |
| slak | 140 x 110 | 70,100 | garden snail with a spiral shell |
| vlinder | 140 x 120 | 70,60 | butterfly, wings open (orange or soft blue) |
| bij | 120 x 110 | 60,55 | round honey bee, wings a pale blur |
| regenworm | 140 x 90 | 70,80 | earthworm peeping out of a little soil heap |
| kikker | 150 x 130 | 75,120 | green frog sitting |
| libel | 160 x 120 | 80,60 | dragonfly, blue-green |
| roodborstje | 130 x 130 | 65,122 | robin, round, orange breast |
| egel | 170 x 120 | 85,110 | hedgehog |
| uil | 150 x 180 | 75,170 | little owl, big eyes, perched |
| vuurvliegje | 90 x 90 | 45,45 | firefly: a tiny beetle in a soft yellow glow (reads well on a dark backdrop) |
| eekhoorn | 160 x 170 | 80,160 | red squirrel with an acorn |
| mol | 160 x 120 | 80,110 | mole peeping out of a molehill |
| muis | 130 x 100 | 65,92 | wood mouse |
| vleermuis | 170 x 110 | 85,55 | small bat, wings spread, cute not spooky |
| regenboog | 760 x 380 | 380,370 | a soft watercolour rainbow arc, fading at both feet, no halo |

## Module `decor` (decorations and garden objects, anchor = foot point, bottom centre unless given)

Ids are `decor-<id>`: kussen 150 x 80 (cat cushion) · bloempot 100 x 130 (flower pot with flowers) ·
bankje 200 x 130 (garden bench) · vogelbad 120 x 160 (bird bath) · paddenstoelen 170 x 100 (ring of toadstools) ·
lantaarn 90 x 180 (lantern on a short post, warm light) · slakkenhotel 130 x 150 (a tiny snail hotel: stacked
flower pots and bark with a little sign board, no text) · vogelhuisje 110 x 210 (birdhouse on a pole) ·
kabouter 90 x 130 (garden gnome, kind face) · krabpaal 130 x 190 (cat scratching post with a platform) ·
kruiwagen 190 x 140 (wheelbarrow full of flowers) · slingers 300 x 120 (bunting between two sticks) ·
vijvertje 220 x 110 (tiny pond with a lily) · wolmand 130 x 110 (basket of wool balls) ·
bijenhotel 120 x 180 (insect hotel on a post) · windgong 90 x 190 (wind chime on a shepherd's hook) ·
zonnewijzer 110 x 130 (sundial) · schommel 170 x 210 (small wooden swing) · picknick 220 x 110 (picnic blanket
with a basket) · kattenhuisje 180 x 170 (a little wooden cat house with a round door).
Anchor for all of these: horizontally centred, 10 px above the bottom edge.

Garden objects the player taps:

- `obj-barrel` 110 x 150, anchor 55,142: wooden rain barrel with a small hand pump or tap, water visible on top.
- `obj-table` 200 x 140, anchor 100,132: low wooden table with a wicker basket of pea pods on it (as the mockup basket).
- `obj-sign` 100 x 150, anchor 50,142: wooden signpost with two blank arrow boards.

## Module `ui` (paper pieces, icons, effects)

Icons, 96 x 96, anchor 48,48, a clear simple painted picture with halo, drawn to fill about 76 px:
`ic-can` watering can · `ic-doppen` an open pod with peas · `ic-paw` cat paw print · `ic-shop` market stall ·
`ic-map` folded map · `ic-book` open book · `ic-gear` · `ic-heart` · `ic-peas` three peas together ·
`ic-star` · `ic-lock` padlock · `ic-check` tick · `ic-close` cross · `ic-back` arrow left · `ic-next` arrow right ·
`ic-sound` speaker · `ic-sound-off` · `ic-music` note · `ic-music-off` · `ic-home` little shed ·
`ic-drop` water drop · `ic-gift` present · `ic-plus` · `ic-hand` pointing hand (finger pointing up-left) ·
`ic-moon` · `ic-sun` · `ic-rain` cloud with drops · `ic-sticker` rosette · `ic-critter` ladybird ·
`ic-cat` cat head · `ic-decor` lantern · `ic-seed` pea with a sprout · `ic-question` question mark ·
`ic-basket` wicker basket · `ic-flag` small pennant.

Paper pieces (soft drop shadow inside the box, pencil edge; those marked 9 are stretched by the game from their
borders, so keep corners within the given border and the middle plain):
`ui-disc` 110 x 110, anchor 55,55: round paper button · `ui-disc-on` 124 x 124, anchor 62,62: the same with a
painted ochre ring (selected) · `ui-tag` 180 x 64 (9, borders left 44, right 18, top and bottom 16): luggage
tag, pointed end left with a hole · `ui-card` 300 x 200 (9, border 26): paper card ·
`ui-panel` 600 x 420 (9, border 44): large sheet with slightly torn edges · `ui-tape` 90 x 28: strip of pink
washi tape · `ui-bubble-s` 76 x 84, anchor 38,82: small round speech bubble, tail at the bottom centre ·
`ui-bubble-l` 150 x 112, anchor 75,110: bigger bubble, same tail · `ui-button-green` and `ui-button-ochre`
220 x 72 (9, border 30): wide painted buttons · `ui-badge` 44 x 44, anchor 22,22: small round dusty-pink
dot for a number · `ui-ribbon` 380 x 90, anchor 190,45: banner ribbon for headings ·
`ui-mist` 260 x 190, anchor 130,95: a soft paper-white mist cloud that hides a locked place on the map.

Effects (no halo unless said): `fx-spark` 48 x 48 four-point ochre sparkle · `fx-heart` 48 x 48 pink heart
(halo) · `fx-drop` 30 x 40 water drop · `fx-poof` 120 x 100 soft puff · `fx-leaf` 36 x 28 one pea leaf ·
`fx-zzz` 56 x 56 pencil "z z" · `fx-can` 150 x 120, anchor 20,95: watering can tilted to pour to the left,
spout tip at the anchor (halo) · `fx-splash` 90 x 40 little splash · `fx-rain` 20 x 60 one slanted rain streak ·
`fx-cloud` 380 x 160 grey-blue rain cloud · `fx-cloud-white` 300 x 120 fair-weather cloud ·
`fx-sun` 170 x 170 · `fx-moon` 130 x 130 (crescent, soft glow) · `fx-star` 30 x 30 small pale star ·
`fx-glow` 180 x 180 soft warm yellow glow, fading to nothing at the edge · `fx-ring` 120 x 120 a thin ochre
pencil ring (tap feedback) · `fx-note` 44 x 52 a music note.
Anchor is the centre unless given.
