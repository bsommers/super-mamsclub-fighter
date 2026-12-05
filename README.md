# Super Mams Club Fighter

**[Play in your browser](https://bsommers.github.io/super-mamsclub-fighter/play/)** | **[Project site](https://bsommers.github.io/super-mamsclub-fighter/)** | **[Model library](https://github.com/bsommers/super-mamsclub-fighter-assets)**

The Mams Club regional manager has announced the **Members' Tournament**: the winner gets a lifetime Executive Membership. Ned the
Pharmacist fights for the honour of the pharmacy counter, a toll-road rat, a coupon queen and a man with a toilet on his head want the
card too, and the final bracket was rigged by **Kujo**, Cujo's evil twin.

A 2.5D one-on-one fighting game that runs in the browser: twelve rigged 3D fighters on a single 2D plane, six attack buttons,
motion-input specials, supers, throws, dizzies and a ten-match arcade ladder. three.js r187 (vendored), zero npm dependencies,
procedural stages, sound and music. Mams Club is an original parody warehouse store: no real brands, logos or superhero emblems.

![Title screen](docs/screens/title.jpg)

## Demo

About 37 seconds of two CPUs fighting on the rafters: Ned vs Kujo, round 1 K.O. into round 2.

[![Demo video: Ned the Pharmacist vs Kujo on the rafters](docs/site/assets/media/demo-poster.jpg)](docs/site/assets/media/demo.mp4)

## Screenshots

| | |
|---|---|
| ![Character select with all twelve fighters](docs/screens/select.jpg) | ![VS splash: Super Colby vs Kujo, final match](docs/screens/vs.jpg) |
| ![Cujo lands his super on Ned](docs/screens/super-cujo.jpg) | ![Pete and Cujo trade hits at the loading docks](docs/screens/stage-loading-docks.jpg) |
| ![Lady Melanie's Clearance Rack Barrage](docs/screens/super-melanie.jpg) | ![Fatniss and Tripper Dipper trade projectiles](docs/screens/projectiles.jpg) |
| ![Toilet Hat plunges at Fencing Ferret in the tire center](docs/screens/stage-tire-shop.jpg) | ![K.O. on the rafters](docs/screens/ko.jpg) |

All six stages: [docs/STAGES.md](docs/STAGES.md). Every fighter in every pose: [docs/ASSETS.md](docs/ASSETS.md).

## Features

- **12 fighters**, each a rigged GLB model with its own style: all-rounder, rushdown, aerial, zoner, archer, grappler, charge, poker,
  power, the unpredictable, and two bosses.
- **Classic six-button fighting**: light/medium/heavy punch and kick, quarter- and half-circle motions, dragon punches, charge moves,
  command grabs, double-quarter-circle **supers** with a 1000-point meter.
- **Real fighting-game rules**: high/mid/low/overhead blocking, chip damage, throws and throw techs, special cancels, combo scaling,
  juggles, knockdowns with invulnerable wake-up, a stun gauge and **dizzies**, projectile clashes, time-outs and sudden death.
- **Arcade, Versus (1P vs 2P, 1P vs CPU, CPU vs CPU), Training and Quick Match.** Clear Arcade to unlock Jesse and Kujo.
- **CPU levels 1 to 8** that input motions frame by frame through the same parser as you.
- **Six procedural stages** with cheering crowds, a side-on camera that zooms and shakes, hit sparks by strength, super flash, dizzy stars.
- **One procedural pose library for five rig families** (Mixamo, rigify, custom quadrupeds, rigid part models, new procedural
  skeletons): every fighter performs every move.
- **Keyboard for two players, gamepads, touch**, all remappable. Procedural WebAudio sound effects and music.
- **Deterministic 60 Hz simulation**, bot-verified: a CPU autopilot must win every arcade match before a commit lands.

## Controls

| Action | Player 1 | Player 2 | Gamepad | Touch |
|---|---|---|---|---|
| Move / jump / crouch | `W A S D` | arrow keys | stick or d-pad | floating stick |
| Light / Medium / Heavy Punch | `U` / `I` / `O` | Numpad `7` / `8` / `9` | X / Y / RB | LP / MP / HP |
| Light / Medium / Heavy Kick | `J` / `K` / `L` | Numpad `4` / `5` / `6` | A / B / RT | LK / MK / HK |
| LP+LK, MP+MK shortcuts | | | LB, LT | |
| Block | hold back | hold back | hold back | hold back |
| Throw | forward or back + `O` | forward or back + Numpad `9` | toward + RB | toward + HP |
| Pause | `Esc` or `P` | `Esc` or `P` | Start | pause button |

Remap keys and pad buttons in **Options → Remap controls**. Motions, blocking, supers and training: [docs/HOW-TO-PLAY.md](docs/HOW-TO-PLAY.md).

## Roster

| Fighter | Title | Style | Model source |
|---|---|---|---|
| Ned the Pharmacist | Keeper of the Counter | all-rounder | pharma3D (Mixamo rig) |
| Perring Parkway Pete | The Toll Road Rat | rushdown | Meshy AI model by Bill Sommers (CC-BY-4.0) |
| Super Colby | The Top-Shelf Tabby | aerial | Meshy AI model by Bill Sommers (CC-BY-4.0), emblem replaced |
| Lady Melanie | Queen of the Coupon Book | zoner | Meshy AI model by Bill Sommers (CC-BY-4.0) |
| Dumb Bunny | Lost in Aisle Twelve | unpredictable | dumb-bunny-assets (part rig) |
| Fatniss Colberdeen | The Cheese-Aisle Archer | archer | cheesemageddon (quadruped rig) |
| Toilet Hat | Sovereign of Aisle Two-Ply | grappler | **new procedural model** |
| Fencing Ferret | The Price-Tag Duelist | poker | dumb-bunny-assets (part rig) |
| Cujo | The Caped Bulk Buyer | power | **new procedural model** |
| Tripper Dipper | The Glow-Ring Avenger | charge | **new procedural model** |
| Jesse (boss) | The Ghost of Aisle Thirteen | boss | cheesemageddon (quadruped rig) |
| Kujo (final boss) | The Bracket Rigger | boss | **new procedural model** |

Bios and move lists: [docs/CHARACTERS.md](docs/CHARACTERS.md). Frame data for every move: [docs/FRAME-DATA.md](docs/FRAME-DATA.md).

## Modes and stages

| Mode | |
|---|---|
| Arcade | 8 regulars with rising CPU levels, then the sub-boss Jesse and the final boss Kujo; continues; an ending per fighter |
| Versus | 1P vs 2P, 1P vs CPU or CPU vs CPU, with stage select |
| Training | dummy stand / crouch / jump / block / CPU, infinite health and meter, input display |
| Quick Match | random fighters and stage, straight into the fight |

Stages: **The Pharmacy Counter**, **Loading Docks**, **Tire Center**, **Food Court**, **Christmas Tree Aisle**, **The Rafters**.

## Quickstart

Node 22+ and a modern browser. No install step.

```sh
git clone https://github.com/bsommers/super-mamsclub-fighter.git
cd super-mamsclub-fighter
npm start          # http://127.0.0.1:4781/
npm test           # unit and system tests
npm run verify     # import lint + tests + level validation + bot plays every arcade match + menu smoke
```

Skip the menus: `http://127.0.0.1:4781/?autostart=1&bot=1&p1=ned&p2=kujo&stage=rafters-rooftop` (two CPUs). Pose gallery:
`http://127.0.0.1:4781/tools/gallery/index.html?char=cujo&pose=super`.

## Project layout

```
index.html, style.css      the game page (import map for vendored three.js)
src/main.js                shell: screens, fixed-step loop, match lifecycle
src/lib/fighter2d.js       generic, deterministic 2D fighting engine
src/sim/                   game wrapper, CPU (levels 1-8), autopilot bot
src/data/                  roster (12 fighters), stages, arcade ladder
src/render/                three.js view, camera, fx, pose/ (rig-neutral poser), stages/ (6 builders)
src/input/ src/ui/ src/audio/   keyboard/pad/touch, menus/HUD/screens, procedural WebAudio
src/levels/                one JSON per arcade match (validated and botplayed by verify)
assets/models/             12 web-sized GLBs + manifest.json
vendor/three/              three.js r187
tools/                     dev server, screenshot driver, gallery, frame-data, sim-balance, asset pipeline, Pages build
docs/                      guides; docs/site/ is the GitHub Pages landing page
```

## How it was built

Super Mams Club Fighter was made with **[game-factory](https://github.com/bsommers/game-factory)**, a toolkit for building browser games with AI
agents, and is the reference game for its new `fighter-2.5d` genre:

1. `factory new --web --with kits=all --libs 3d` scaffolded the project (dev server, screenshot driver, bot-play harness, menus, kits).
2. An architect wrote [ARCHITECTURE.md](ARCHITECTURE.md): a binding contract with APIs, data shapes and **disjoint file ownership**.
3. A **parallel agent swarm** built it at once: `sim` (engine, roster, CPU), `view` (renderer, pose system, stages), `shell` (menus,
   HUD, input, audio) and `assets` (model library and new models), tracked on the swarm dashboard and integrated with the import lint.
4. Models came from the author's sibling games and a new asset library; four were **generated procedurally** from JSON specs.
5. A **procedural pose system** aims each canonical bone at a target direction, so one library of move poses drives every rig.
6. Gates kept it honest: unit tests, determinism checks, a bot that must win every arcade match, frame-data and balance tools,
   headless screenshots that the agents looked at.

Details: [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md) and [docs/LEARNINGS.md](docs/LEARNINGS.md).

## Documentation

| Doc | |
|---|---|
| [HOW-TO-PLAY.md](docs/HOW-TO-PLAY.md) | controls, motion notation, blocking, throws, supers, dizzy, modes, training |
| [CHARACTERS.md](docs/CHARACTERS.md) | bios and move lists for all twelve fighters |
| [FRAME-DATA.md](docs/FRAME-DATA.md) | generated frame data for every move |
| [STAGES.md](docs/STAGES.md) | the six stages |
| [ASSETS.md](docs/ASSETS.md) | model pipeline, library, manifest, rigs, procedural models, licences |
| [DEVELOPMENT.md](docs/DEVELOPMENT.md) | architecture, gates, tools, screenshots, remote builds, Pages |
| [ARCHITECTURE.md](ARCHITECTURE.md) | the binding build contract |
| [LEARNINGS.md](docs/LEARNINGS.md) | what went wrong and the rules that came out of it |
| [BOTPLAY.md](docs/BOTPLAY.md), [MENU.md](docs/MENU.md), [KITS.md](docs/KITS.md) | factory contracts: bot play, start menu, content kits |
| [CHANGELOG.md](CHANGELOG.md), [CREDITS.md](CREDITS.md) | history and credits |

## Credits and licence

Code: **Apache-2.0** ([LICENSE](LICENSE)). Models: **Perring Parkway Pete, Super Colby and Lady Melanie** 3D models by **Bill Sommers**,
generated with Meshy AI from the author's artwork, **CC-BY-4.0**; every other model is CC0-1.0. three.js is MIT (© three.js authors).
Full list: [CREDITS.md](CREDITS.md). All character names, move names and stories are original parody.
