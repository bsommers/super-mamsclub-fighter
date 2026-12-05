# Development guide

How the game is put together, how to check it, and the tools that come with it. The binding contract (APIs, data shapes, file
ownership) is [ARCHITECTURE.md](../ARCHITECTURE.md); this page is the overview.

## Requirements
- **Node 22+** for the dev server, tests and tools. There is no `npm install`: the game has zero npm dependencies.
- A modern browser with WebGL2. **Google Chrome or Chromium** for the headless screenshot, smoke and gallery tools.
- Optional: ImageMagick and ffmpeg for contact sheets and video; game-factory as a sibling checkout (`../game-factory`) for the
  asset-library import and remote builds.

```sh
npm start          # static server on http://127.0.0.1:4781/ (tools/serve.mjs)
npm test           # every test/**/*.test.mjs (scripts/test.mjs, node:test)
npm run verify     # the full gate, see below
```

## Architecture

```mermaid
flowchart LR
  subgraph input["src/input"]
    KB[keyboard P1/P2] --> MERGE[mergeInputs]
    PAD[Gamepad API] --> MERGE
    TOUCH[touch stick + 6 buttons] --> MERGE
  end
  subgraph sim["src/sim + src/lib/fighter2d.js (pure, 60 Hz, deterministic)"]
    CPU[cpu.js levels 1-8] --> MATCH
    MERGE --> MATCH[createMatch: motions, hitboxes, block, throws, meter, stun, rounds]
    DATA[(src/data: roster, stages, ladder)] --> MATCH
  end
  MATCH -- "snapshot()" --> VIEW
  MATCH -- "bus events: hit, ko, super..." --> VIEW
  MATCH -- "snapshot + events" --> HUD
  MATCH -- "events" --> AUDIO
  subgraph render["src/render (three.js r187)"]
    VIEW[view.js] --> POSE[pose/: rig-neutral poser + pose library]
    VIEW --> STAGE[stages/: 6 procedural arenas]
    VIEW --> FX[fx.js: sparks, projectiles, super flash, dizzy stars]
    MANIFEST[(assets/models/manifest.json + 12 GLBs)] --> VIEW
  end
  subgraph shell["src/main.js + src/ui + src/audio"]
    HUD[ui/hud.js: health, timer, meter, combo]
    SCREENS[ui/screens.js: select, VS, results, endings]
    AUDIO[audio/: procedural WebAudio sfx + music]
  end
```

- **Input → sim**: every frame each player is reduced to held state `{x, y, lp, mp, hp, lk, mk, hk}`. Keyboard, pad and touch merge
  into one input per player; a CPU produces the same shape by "typing" motions frame by frame, so it goes through the same parser.
- **Sim** (`src/lib/fighter2d.js`, generic and game-name free; `src/sim/game.js` wraps it): fixed step `1/60` s, units in
  centimetres and frames, seeded RNG, no DOM, no `Math.random`, no `Date`. `clone()` gives a deep copy for look-ahead. The fighters are
  plain JSON (`src/data/roster.js`) validated by `validateFighterDef`.
- **Sim → view/UI**: the shell drains bus events and hands `snapshot()` + events to `view.render`, the HUD and the audio engine. The
  view and UI never mutate the sim.
- **Render** (`src/render/`): side-on camera that zooms with the fighters' gap and shakes on heavy hits; models scaled to
  `ROSTER[id].height`; the pose system plays `snapshot.fighters[i].anim` at `animFrame / animLen` over any walk/idle clip.
- **Shell** (`src/main.js`): screens, fixed-step loop with accumulator, match lifecycle (attract, arcade, versus, training, quick,
  smoke), publishing `window.__game` for tests.

### Source map

| Path | What |
|---|---|
| `src/lib/fighter2d.js` | generic 2D fighting engine: motions, input buffer, hit/hurt boxes, block, throws, combos, meter, stun, rounds |
| `src/sim/game.js`, `cpu.js`, `autopilot.js` | game wrapper (`createGame`, `createMatchFromSelection`), CPU levels 1-8, the botplay bot |
| `src/data/roster.js`, `stages.js`, `ladder.js` | the 12 fighters, 6 stages and the arcade ladder |
| `src/levels/*.json` | one file per arcade match, so `npm run verify` validates and botplays each |
| `src/render/view.js`, `camera.js`, `fighter.js`, `fx.js` | three.js view |
| `src/render/pose/` | `bones.js` (rig resolution), `library.js` (every pose as key frames), `poser.js` (skinned + part posers) |
| `src/render/stages/` | one builder per stage plus shared building blocks |
| `src/input/` | keymap, gamepad, touch, input history display |
| `src/ui/` | start menu, HUD, character/stage select, VS, results, endings, progress (boss unlock) |
| `src/audio/` | WebAudio engine, sfx recipes, procedural music per stage |
| `src/kits/`, `src/lib/*` (others) | game-factory kits and engine libraries shipped with the scaffold |
| `vendor/three/` | three.js r187, vendored (import map in `index.html`; no CDN) |
| `assets/models/` | the 12 web-sized GLBs + `manifest.json` ([ASSETS.md](ASSETS.md)) |
| `tools/` | dev server, screenshot driver, gallery, balance and frame-data tools, asset pipeline, build and packaging |

## Gates

`npm run verify` (`scripts/verify.mjs`) must pass before a commit; it stops at the first failure:

| Step | What it proves |
|---|---|
| `lint:imports` (`tools/check-imports.mjs`) | every import resolves to a real export (modules written in parallel drift on names) |
| `npm test` | unit and system tests: engine frame data and rules, motion parser, block/throw/combo, determinism and `clone()`, roster validation, CPU determinism, manifest/roster id parity, pose library and bone map, camera, input mapping, HUD formatting, menu |
| lore (`tools/validate-lore.mjs`) | when `src/lore/lore.json` exists |
| validate levels (`tools/validate-level.mjs`) | each `src/levels/*.json` is well formed |
| botplay (`tools/botplay.mjs --seeds 1,2,3,4,5`) | the level-8 autopilot wins at least 80 % of seeds against every ladder opponent at its CPU level, so the ladder is winnable |
| menu click-through (`tools/menu-smoke.mjs`) | the start menu opens and every view is reachable in headless Chrome |

Extra checks:

```sh
node tools/frame-data.mjs --check          # docs/FRAME-DATA.md is up to date with src/data/roster.js (rewrite: drop --check)
node tools/sim-balance.mjs --level 6 --seeds 8 [--strict]   # CPU-vs-CPU win matrix, flags pairings beyond 75/25
node tools/assets/check-manifest.mjs       # models: files, bones, clips, size budget
node tools/build-pages.mjs --check         # the Pages site inputs exist and the game's index.html references resolve
```

CI (`.github/workflows/pages.yml`) runs the tests and deploys the Pages site on every push to `main`.

## Tools

| Tool | Use |
|---|---|
| `tools/serve.mjs` | zero-dependency static server (`npm start`, port 4781; `node tools/serve.mjs <port>` for another) |
| `tools/shot.mjs` | headless Chrome over CDP: `--url`, `--wait-for <js>`, `--eval`, `--keys`, `--click`, `--frames N --interval ms`, `--touch`, `--gpu` |
| `tools/gallery/index.html` | any fighter in any pose on any stage: `?char=ned&pose=sweep&stage=food-court[&t=0.4][&mode=fight&char2=pete][&portrait=256]` |
| `tools/frame-data.mjs` | regenerates [FRAME-DATA.md](FRAME-DATA.md) from the roster |
| `tools/sim-balance.mjs` | matchup matrix: every pair, both sides, N seeds, both CPUs at the same level |
| `tools/botplay.mjs`, `tools/balance.mjs` | the generic factory bot-play harness and clear-rate table ([BOTPLAY.md](BOTPLAY.md)) |
| `tools/assets/*` | model import, sync, manifest check and previews ([ASSETS.md](ASSETS.md)) |
| `tools/3d/*` | GLB inspect, preview, texture shrink, round-trip check, three.js node loader |
| `tools/build-pages.mjs` | assembles the GitHub Pages site (below) |
| `tools/build-web.mjs`, `tools/package-desktop.mjs` | single-file web build + zip (`npm run build`), desktop archives (`npm run package`) |
| `tools/swarm-tracker/` | the agent-swarm plan and live dashboard (`npm run plan`, `npm run tracker`) |

### Screenshots and video

```sh
# a mid-fight frame: two CPUs, fixed seed, wait until 7 s of fight time, grab 8 frames 300 ms apart
node tools/shot.mjs --url "/index.html?autostart=1&bot=1&seed=4&p1=ned&p2=lady-melanie&stage=pharmacy-counter" \
  --wait-for "window.__game && window.__game.t > 7" --frames 8 --interval 300 --out out/shots/pharmacy.png
# wait for a super in progress
node tools/shot.mjs --url "/index.html?autostart=1&bot=1&seed=7&p1=cujo&p2=ned" \
  --wait-for "window.__game.snapshot().fighters.some(f => f.anim === 'super' && f.animFrame > 4)" --frames 4 --interval 120 --out out/shots/super.png
# demo video: capture frames, then encode (about 8 frames per second of real time)
node tools/shot.mjs --url "/index.html?autostart=1&bot=1&seed=11&p1=ned&p2=kujo&stage=rafters-rooftop" --size 960x540 \
  --wait-for "window.__game && window.__game.t > 0.5" --frames 450 --interval 40 --out out/demo/f.png
ffmpeg -framerate 8 -i out/demo/f-%03d.png -vf "trim=end_frame=300,fps=30,format=yuv420p" -c:v libx264 -crf 26 demo.mp4
```

Set `SCRATCH=<dir>` to keep Chrome profiles off a RAM-backed `/tmp`.

### Remote builds and parallel screenshots

game-factory's remote runner syncs the project to another machine, runs a command there and fetches results back. Hosts are
configured outside the repo (`~/.config/game-factory/hosts.json` or `$GAME_FACTORY_HOSTS`).

```sh
node ../game-factory/tools/remote/run-remote.mjs --doctor                       # reachability + node/chrome/ffmpeg per host
node ../game-factory/tools/remote/run-remote.mjs --host <name> --project . --fetch out/shots/docs -- "sh <script>"
```

`out/` is not synced to the host, so pass scripts inline or keep them under a synced path. The docs screenshots for all six stages were
captured this way, in parallel with local captures.

## GitHub Pages

`node tools/build-pages.mjs` writes `out/pages/`:

| Source | Lands at |
|---|---|
| `docs/site/**` | `/` (landing page, CSS, images, portraits, demo video) |
| `index.html`, `style.css`, `src/`, `assets/`, `vendor/` | `/play/` (the game, served as-is: no bundling step) |
| `README.md`, `ARCHITECTURE.md`, `docs/*.md` | `/md/` (raw markdown for the site's doc viewer) |

All site links are relative, so it works under `https://bsommers.github.io/super-mamsclub-fighter/`. Preview locally:

```sh
node tools/build-pages.mjs && (cd out/pages && python3 -m http.server 8080)   # then http://127.0.0.1:8080/
```

## Adding a fighter (checklist)
1. Model: add a source or spec to `tools/assets/roster.json`, run `import-sources.mjs --only <id>`, then `check-manifest.mjs`.
2. Data: add a `fighter({...})` entry to `src/data/roster.js` (original names only), then `node tools/frame-data.mjs`.
3. Look: `tools/gallery/index.html?char=<id>&pose=<pose>` for every pose; fix bone overrides in `roster.json` if a limb misbehaves.
4. Balance: `node tools/sim-balance.mjs --ids <id>,ned,pete,...`; keep every pairing within 75/25.
5. Docs: regenerate [CHARACTERS.md](CHARACTERS.md), add a portrait to `docs/site/assets/portraits/` and the site roster.
6. `npm run verify`.
