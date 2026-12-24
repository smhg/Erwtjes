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

## Status

Style mockups in `styles/` (three candidates, open `styles/index.html`). Game not started yet.
