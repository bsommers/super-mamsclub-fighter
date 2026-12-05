# Stages

Six arenas, all inside (or on top of) the Mams Club warehouse. Each stage is built at runtime from three.js primitives and canvas
textures in `src/render/stages/<id>.js`: no downloaded scenery, no real brands. Every stage has a cheering crowd of shoppers
(instanced, they bounce on big hits), its own light rig and fog, and its own short procedural music loop (`src/audio/music.js`).
The simulation only needs the width: walls sit at `x = ±halfWidth` centimetres (`src/data/stages.js`).

![All six stages](screens/contact-stages.jpg)

| Stage | Id | Width (cm) | Home of | Tagline |
|---|---|---|---|---|
| The Pharmacy Counter | `pharmacy-counter` | 1280 | Ned | Take a number. Then take a punch. |
| Loading Docks | `loading-docks` | 1520 | Pete, Cujo | Mind the forklifts and the rat who owns them. |
| Tire Center | `tire-shop` | 1400 | Toilet Hat | Free rotation with every beatdown. |
| Food Court | `food-court` | 1440 | Lady Melanie, Fatniss | Hot dog and a soda, one dollar fifty, one round three. |
| Christmas Tree Aisle | `christmas-trees` | 1360 | Dumb Bunny, Fencing Ferret, Jesse | Seasonal from August. Haunted since forever. |
| The Rafters | `rafters-rooftop` | 1400 | Super Colby, Tripper Dipper, Kujo | Forty feet above the bulk paper towels. |

In Arcade mode you fight each opponent on their home stage. In Versus you pick the stage (or Random). Load one directly with
`?autostart=1&stage=<id>` (see [HOW-TO-PLAY.md](HOW-TO-PLAY.md#url-shortcuts-for-testers)).

## The Pharmacy Counter (`pharmacy-counter`)
![Ned vs Lady Melanie at the pharmacy counter](screens/stage-pharmacy-counter.jpg)

Ned's home turf: the pharmacy counter with its DROP OFF / CONSULT / PICK UP signs, long shelves of pill bottles and a waiting-area crowd.
The narrowest stage, so corner pressure comes quickly.

## Loading Docks (`loading-docks`)
![Perring Parkway Pete vs Cujo at the loading docks](screens/stage-loading-docks.jpg)

Roll-up dock doors (one open onto a trailer), dock bumpers, pallets, a pallet jack and the dock crew. The widest stage: zoners love it.

## Tire Center (`tire-shop`)
![Toilet Hat vs Fencing Ferret in the tire center](screens/stage-tire-shop.jpg)

Stacked tire racks, a car up on a lift, service bay doors and tool chests, with mechanics and customers cheering.

## Food Court (`food-court`)
![Fatniss Colberdeen vs Dumb Bunny in the food court](screens/stage-food-court.jpg)

The menu board (hot dog and drink, pizza slice, churro, berry sundae), the red service counter, umbrellas over picnic tables and the
lunch crowd.

## Christmas Tree Aisle (`christmas-trees`)
![Super Colby vs Jesse in the Christmas tree aisle](screens/stage-christmas-trees.jpg)

Rows of netted and standing firs with twinkle lights, a fake-snow carpet, falling snow and holiday signage. Jesse, the ghost cat,
haunts it.

## The Rafters (`rafters-rooftop`)
![Tripper Dipper vs Kujo on the rafters](screens/stage-rafters-rooftop.jpg)

The warehouse roof at night: gravel deck, HVAC units, glowing skylights, giant rooftop MAMS CLUB letters, a steel truss edge and
distant city lights. The final battle against Kujo happens here.

## Adding a stage
1. Add `{ id, name, halfWidth, blurb }` to `STAGES` in `src/data/stages.js` (the sim reads only `halfWidth` and `maxGap`).
2. Write `src/render/stages/<id>.js` returning `{ group, background, fog, rig, crowd, update }` (see `stages/index.js` and the shared
   helpers in `stages/common.js`: signage, racking, pallets, crowd, light rig) and register it in `stages/index.js`.
3. Add a music loop for the id in `src/audio/music.js`.
4. Check it: `tools/gallery/index.html?stage=<id>&char=ned` and a fight screenshot
   (`node tools/shot.mjs --url "/index.html?autostart=1&bot=1&stage=<id>" --wait-for "window.__game && window.__game.t > 6" --out out/shots/x.png`).
