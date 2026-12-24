# Erwtjes: design record

A cozy forest-garden game about growing, harvesting and shelling peas, with cats. Built from a child's idea
("a game where you grow peas and harvest them") and filled in with common cozy-game patterns.
This file is the record: read it before changing anything.

## Who it is for

A 10-year-old who adores cats, likes nature and being outdoors, and likes to feel she got something done.
So the game must stay calm:

- no timers that can be lost, no fail states, nothing ever dies or is taken away
- no flashing, no sudden loud sounds; soft short-note music
- everything waits for the player: thirsty plants pause, ripe plants stay ripe, orders never expire
- a session of 15 to 30 minutes should end with visible progress (a level, a discovery, a new friend)

## The loops

**Seconds: the garden.** Tap an empty plot and pick a pea to plant (a pea is its own seed, planting costs 1 pea).
Water it. It grows through five stages: seed, sprout, vine, flowers, pods. A watering lasts two stages, so a crop
wants water twice; a thirsty plant shows a droplet and simply waits. Tap a ripe plant to pick its pods.

**Minutes: shelling and orders.** Pods go to the shelling table ("doppen"): swipe or tap a pod, it pops open and
the peas hop into the bowl with rising notes. Peas are both goods and money, counted per variety.
Cats visit with orders ("8 yellow peas please"); delivering gives hearts and experience.

**Sessions: growing the garden.** Experience raises the garden level, each level unlocks something.
Peas buy plots, tools and areas; hearts buy decorations and cat things. Small tasks ("opdrachtjes", three at a
time) always point at a next thing to do.

**Long term: collecting and exploring.** Four books to fill:

- *Erwtenboek*: 16 pea varieties. New ones come from gifts, from new areas, and from **crossing**: plant two
  different varieties next to each other; when both are in flower a bee flies between them and one of them
  later carries a wonder pea. Plant it to find out what it becomes. Cats whisper recipe hints as they become friends.
- *Poezenboek*: 10 cats, each with a coat, a favourite pea, five friendship levels, gifts, and (once moved in)
  a small helper habit that takes over a chore.
- *Natuurdagboek*: 16 animals and sights to spot (ladybird, snail, frog, hedgehog, owl, fireflies, rainbow ...),
  each with a short true fact. Some only show up at night, after rain, in one area, or near a certain decoration.
- *Stickers*: milestones.

The garden has four areas, unlocked one by one from a map: the clearing, the brook (soil stays moist),
the old oak (slower, but more pods), the flower meadow (two rows of plots, bees everywhere).
A slow day and night cycle and the occasional rain shower (waters everything, may leave a rainbow) change
what can be seen.

## Pea varieties

| id | Dutch name | how you get it |
|---|---|---|
| groen | Groene erwt | start; the shed always has one if you run out |
| geel | Gele erwt | gift from the first cat |
| peul | Peultje | found when the brook opens |
| blauw | Blauwschokker | gift from the second cat |
| kapu | Kapucijner | found when the old oak opens |
| suiker | Suikererwt | groen x geel |
| dauw | Dauwerwt | groen x peul |
| lila | Lavendelerwt | blauw x peul |
| zon | Zonne-erwt | geel x kapu |
| roos | Rozenerwt | lila x zon |
| hart | Hartjeserwt | roos x suiker |
| maan | Maanerwt | lila x dauw |
| ster | Sterrenerwt | maan x zon |
| regenboog | Regenboogerwt | dauw x zon |
| goud | Gouden erwt | regenboog x ster |
| poes | Poezenerwt | gift when a cat reaches full friendship |

## Decisions

- Plain HTML, CSS and JavaScript modules. No build step, no dependencies, nothing installed.
- Installable PWA, works offline (service worker caches every file), hosted on GitHub Pages.
- Progress lives in localStorage on the tablet. Plants keep growing while the game is closed.
- Tablet landscape.
- Style A, watercolour ("Aquarel"), chosen from the three mockups in `styles/`.
- Languages: Dutch and Hungarian (`js/text/nl.js`, `js/text/hu.js`), chosen on the title screen.
- Made for a slow tablet: the watercolour look is painted once, on the desk, into ready-made pictures.
  The game itself never runs an SVG filter; it only moves pictures (transform and opacity) and the rules
  tick four times a second.
- No fail states: nothing dies, a known pea can always be planted (the seed box gives one for free),
  cats wait for ever.

## How the pictures are made

1. Each picture is SVG markup in `art/<module>.js`, using the brushes in `art/wc.js`.
   `dev/ART-GUIDE.md` is the contract: ids, sizes, anchor points, what each picture must show.
2. `node dev/bake.mjs <module> [ids]` paints them with headless Chrome into `img/<module>/<id>.webp`
   (1.5x size) and writes `js/gen/<module>.js` (size and anchor of every picture). Never edit `js/gen`.
3. Look at a module before baking: open `dev/bake.html?mod=<module>&preview` (`=paper` or `=night` for
   another backdrop, `&only=id,prefix*`, `&zoom=2`).

Modules: `bg1` `bg2` (backgrounds, table, map), `plants`, `peas`, `cats`, `critters`, `decor`, `ui`.
Traps the painters ran into: `.pen` and `.pap` set their colours in CSS, so override with an inline
`style`, not attributes; a lone straight line with a wash filter can vanish (use a filled shape);
see-through paint bakes fainter than written.

## Code map

| File | What it does |
|---|---|
| `js/core/data.js` | All tables: peas, crossings, cats, animals, decorations, places and their coordinates, levels, stickers |
| `js/core/sim.js` | The rules, no browser code: `Sim` changes the saved state and emits events |
| `js/main.js` | Start-up, title screen, the clock, and what happens on each event (sounds, cards, toasts) |
| `js/scene.js` | The garden on screen: plots, cats, animals, decorations, sky, day and night, rain |
| `js/hud.js` | Counters, buttons, the task card |
| `js/panels.js` | Seed box, cat and order panels, stall, book, tasks, settings, map, celebration cards |
| `js/shell.js` | The shelling table |
| `js/fx.js` | Flying peas, sparkles, toasts, the pointing hand |
| `js/audio.js` | All sounds and the music, synthesised (no sound files) |
| `js/sprites.js`, `js/gen/` | Picture lookup |
| `js/store.js`, `js/i18n.js`, `js/text/` | Saving (localStorage key `erwtjes.save.v1`), languages |
| `sw.js`, `sw-files.js` | Offline: every file is stored on the first visit |

## Checking and publishing

- `node dev/test-core.mjs [minutes] [seed]`: checks the tables and rules, then a robot plays and prints
  the pacing (when each level, pea and friendship arrives).
- `node dev/cdp.mjs dev/tests/<name>.json`: plays the real game in headless Chrome and saves screenshots
  in `dev/shots/`. `first` and `flow` (first minutes), `early` (Hungarian, cards), `late` (all places,
  stall, map, night, rain), `misc` (crossing, wonder pea, locked map), `audio`, and `live` (the
  published site: loads, stores itself for offline use). Add `?debug` to the address for the `EW` object (`EW.fast(60)`).
- `offline`: start `node dev/serve.mjs`, then run the `offline` test: it stores the game, switches the
  server off and reloads. Stop the server with `http://localhost:8377/__quit`.
- **Before every publish run `node dev/filelist.mjs`.** It rewrites `sw-files.js` (file list and
  version); without it installed tablets keep the old game.
- Icons: `sh dev/shot.sh "dev/icon.html?size=512" icons/icon-512.png 512 512` (also 192, and
  `&maskable=1`).
- Hosting: GitHub Pages from the `main` branch.

## Status

Playable from first seed to the last sticker. Robot pacing: first steps done in about 3 minutes,
level 5 at 5, level 10 at about 28, all four places by 30, all 16 peas at 47 minutes (the robot knows
the recipes, a child has to find them), level 20 and all ten cats as best friends after about six
hours of play.

Not checked yet: sound by ear on the tablet, the Hungarian wording by a native reader, speed on the
real tablet.

Ideas kept for later: more things to spend hearts and peas on late in the game (leftovers pile up),
seasons, a photo mode, cats visiting each other.
