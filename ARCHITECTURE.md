# Super Mams Club Fighter: build spec and binding contract

A 2.5D one-on-one versus fighting game in the browser: 3D rigged GLB characters fight on a single 2D plane, seen side-on.
three.js r187 is vendored in `vendor/three` (import map in `index.html`); everything else is zero-dependency ES modules,
procedural WebAudio sound, and runtime-built 3D stages. Scaffolded by game-factory (`factory new --web --with kits=all --libs 3d`)
and the reference game for the factory's new **`fighter-2.5d`** genre.

> **Original content only.** The genre (best-of-three rounds, a round timer, six attack buttons, motion-input special moves, a
> super meter, an arcade ladder) is generic. No names, move names, characters, art, HUD layouts, announcer lines, music or sounds
> from any existing fighting game. Mams Club is an original parody warehouse store: no real brands, logos or superhero emblems.

## 1. Pitch
After the medicine-truck caper (see `../clubpharmacy/docs/STORY.md`), the Mams Club regional manager announces the
**Mams Club Members' Tournament**: the winner gets a lifetime Executive Membership. Everyone from the sibling games enters.
Ned the Pharmacist fights to keep the pharmacy's honour; the final opponents are Jesse (a ghostly giant cat) and **Kujo**,
Cujo's evil twin, who has rigged the bracket.

## 2. Roster (ids are binding across sim, assets and render)
| id | Name | Model source | Role |
|---|---|---|---|
| `ned` | Ned the Pharmacist | `pharma3D/assets/chars/ned/ned_animated.glb` (Mixamo rig; Running, Walking, All_Night_Dance) | hero, all-rounder |
| `pete` | Perring Parkway Pete | `colbdysseus/assets/meshy/Meshy_AI_Parkway_Pete_Remeshed_..._All_animation.glb` (rigify; Running, Walking, Boxing_Practice) | rushdown rat |
| `super-colby` | Super Colby | `colbdysseus/assets/meshy/Meshy_AI_SuperColby_..._All_animation.glb` (rigify; + _360_Power_Spin_Jump, Angry_Stomp, air_squat) | aerial cat |
| `lady-melanie` | Lady Melanie | `colbdysseus/assets/meshy/melanie_merged.glb` (rigged; Walking, Running, air_squat) | zoner (purse, pill bottles) |
| `dumb-bunny` | Dumb Bunny | `dumb-bunny-assets/.../dumb-bunny.glb` (9 named parts, no skin: part-pivot rig) | unpredictable |
| `fatniss` | Fatniss Colberdeen | `cheesemageddon/assets/models/fatniss_colberdeen.glb` (rigged; Idle, Run, Shoot) | archer-cat zoner |
| `toilet-hat` | Toilet Hat | `colbdysseus/assets/meshy/Meshy_AI_Toilet_Hat_..._Walking.glb` (+ Running, air_squat files share the rig) | plunger grappler |
| `fencing-ferret` | Fencing Ferret | `dumb-bunny-assets/.../fencing-ferret.glb` (part-pivot) | fast pokes |
| `cujo` | Cujo | **new model** (caped tan mastiff, red cape, brown collar; biped stance) | power |
| `tripper-dipper` | Tripper Dipper | **new model** (brown tabby, green-and-black suit, green domino mask, white gloves, original glowing ring emblem) | charge character |
| `jesse` | Jesse (boss) | `cheesemageddon/assets/models/jesse.glb` (rigged; idle, outro, special, summon_intro) | sub-boss, unlock |
| `kujo` | Kujo (final boss) | **new model** = Cujo's build, darker brindle coat, black-red cape, spiked collar, red eyes | final boss, unlock |

Looks: `../clubpharmacy/ARCHITECTURE.md` §5 and `../character-library/assets/*/bible.json` are canonical.

## 3. Layers and file ownership (owns are disjoint)
| Owner | Files |
|---|---|
| `sim` | `src/lib/fighter2d.js` (generic engine, no game names), `src/sim/**`, `src/data/roster.js`, `src/data/stages.js`, `test/sim/**`, `test/lib/fighter2d.test.mjs`, `docs/FRAME-DATA.md` |
| `assets` | `assets/**`, `../super-mamsclub-fighter-assets/**` (the dedicated asset library repo), `tools/assets/**` |
| `view` | `src/render/**` (three.js scene, stages, fighter views, procedural poses, camera, fx), `test/render/**`, `tools/gallery/**` |
| `shell` | `src/main.js`, `src/ui/**`, `src/input/**`, `src/audio/**`, `index.html`, `style.css`, `test/ui/**`, `test/input/**` |
| architect | `ARCHITECTURE.md`, `README.md`, `docs/**` (except FRAME-DATA.md), `package.json`, `scripts/**`, `.github/**` |

Data flow: `input` -> `sim` (pure, deterministic, 60 Hz) -> `snapshot()` + bus events -> `render` (three.js) and `ui` (DOM HUD).
The render and UI layers never mutate the sim. The sim never imports DOM, three.js, `Math.random` or `Date`.

## 4. Simulation (owner `sim`)
### 4.1 Units and world
- Fixed step `DT = 1/60`; everything is counted in frames. World units: **1 unit = 1 cm**. `x` along the stage, `y` up, ground `y = 0`.
- Stage walls at `x = ±stage.halfWidth` (default 700). Fighters are pushboxes (`w` ~ 60–90, `h` standing / crouching); they never
  overlap (push apart). Max distance between fighters is `maxGap` = 520 (the camera keeps both in view).
- Start positions `x = ∓150`, P1 on the left facing right. Facing auto-turns to the opponent on the ground when not attacking.

### 4.2 Engine `src/lib/fighter2d.js` (generic, factory-reusable)
```
createMatch({ seed, fighters:[defA, defB], stage:{halfWidth, maxGap}, rounds = 2 /*wins needed*/, roundTime = 99, introFrames, bus })
  -> { update(dt, inputs:[inA, inB]), snapshot(), clone(), t, ticks, outcome }
parseMotion(history, face) / MOTIONS          // input buffer and motion detection
validateFighterDef(def) -> {errors, warnings}
```
- Input per player per frame (held state): `{ x: -1|0|1, y: -1|0|1 /*+1 = up*/, lp, mp, hp, lk, mk, hk }` (booleans).
  The engine edge-detects presses and keeps a 30-frame history per player. Directions are converted to numpad notation relative to
  facing (6 = forward, 4 = back, 2 = down, 8 = up).
- Motions (buffer windows in frames): `236` qcf, `214` qcb, `623` dp, `41236` hcf, `63214` hcb, `22` double-down, `[4]6` charge back
  (45 frames) then forward, `[2]8` charge down then up, `236236` super. `P`/`K` in a command means any punch / kick button.
- Fighter def (plain JSON, validated):
```
{ id, name, health: 1000, walkF, walkB, jumpV, jumpH, gravity, weight, pushbox:{w,h,crouchH},
  hurtbox:{stand:[{x,y,w,h}], crouch:[...], air:[...]},
  normals:{ stand:{lp,mp,hp,lk,mk,hk}, crouch:{...}, air:{...} },   // move objects
  specials:[ {command:'236P', move:{...}}, ... ], super:{command:'236236P', move:{...}},
  throw:{range, damage, pose} }
move = { id, pose /*§6 vocabulary*/, startup, active, recovery, damage, chip, hitstun, blockstun, hitbox:{x,y,w,h} /*relative to
  facing, feet origin*/, level:'high'|'mid'|'low'|'overhead', knockdown?, launch?{vx,vy}, pushback, cancel:'special'|'super'|null,
  motion?:[{from, to, vx, vy}], invuln?:[from,to], projectile?:{speed, life, w, h, y, kind}, meterGain, hits? }
```
- Rules: hold back (4/1) to block high/mid (stand) or low/mid (crouch); overheads must be stand-blocked, lows crouch-blocked.
  Blocked hits deal `chip`. Throws: `6`/`4` + `hp` within `throw.range`, unblockable, throw-tech by pressing `lp+lk` within 7 frames.
  Hitstop 6–12 frames by strength. Combo counter and damage scaling (100, 100, 80, 70, 60 ... min 30 %). Normals cancel into specials
  on hit/block when `cancel` allows. Knockdown -> 40-frame wakeup with invulnerability. A projectile cancels an opposing projectile.
  Super meter 0..1000 (gain on hit, block and whiff); a super costs 1000. Stun/dizzy: a stun meter that fills on hits and decays;
  full = 120-frame dizzy.
- Rounds: `introFrames` (default 90) then FIGHT; round ends at KO or timeout (higher health % wins; equal = draw, both get a point
  unless that would end the match on a draw: then sudden death). Match ends when a side has `rounds` wins.

### 4.3 Snapshot (binding for render/UI)
```
{ t, ticks, phase:'intro'|'fight'|'roundEnd'|'matchEnd', round, timer /*whole seconds*/, wins:[a,b], hitstop,
  fighters:[{ id, x, y, face /*±1*/, vx, vy, hp, maxHp, meter, stun, combo, state, anim, animFrame, animLen, blocking, crouching,
              airborne, invuln, flash /*frames since last hit*/ }],
  projectiles:[{ owner, x, y, face, kind, age }], outcome:null|{winner:0|1|null, reason:'ko'|'time'|'draw'} }
```
`state` in `idle|walkF|walkB|crouch|jumpSquat|air|attack|block|hitstun|knockdown|getup|throw|thrown|dizzy|ko|win|lose|intro`.
`anim` is the pose name to show (§6): either a base anim (`idle`, `walk`, `walkBack`, `crouch`, `jump`, `block`, `crouchBlock`,
`hitHigh`, `hitLow`, `airHit`, `knockdown`, `getup`, `dizzy`, `ko`, `win`, `lose`, `intro`, `throw`, `thrown`) or the
current move's `pose`. `animFrame/animLen` give progress (move frames: startup+active+recovery).

### 4.4 Bus events (`bus.emit(type, payload)`)
`roundStart{round}`, `fight`, `hit{attacker, defender, x, y, damage, blocked, strength:'light'|'medium'|'heavy'|'super', combo}`,
`whiff{fighter, move}`, `special{fighter, move}`, `super{fighter}`, `projectile{owner, kind}`, `throw{fighter}`, `tech`, `jump{fighter}`,
`land{fighter}`, `knockdown{fighter}`, `dizzy{fighter}`, `ko{loser}`, `timeUp`, `roundEnd{winner, reason}`, `matchEnd{winner}`.

### 4.5 Game wrapper `src/sim/game.js` (keeps the factory BOTPLAY contract)
`createGame({ seed, level, bus })` where `level` = a ladder entry `{ id, p1, p2, stage, cpuLevel, rounds, roundTime }` from
`src/data/ladder.js` (via `src/levels/*.json` too, one per arcade stage, so `npm run verify` validates + botplays them).
Returns `{ update(dt, input), snapshot(), clone(), t, ticks, score, outcome }` with `outcome = {win: p1 won, reason}`.
`input` is P1's input; P2 is driven by `src/sim/cpu.js` unless `level.p2human`. `createMatchFromSelection({seed, p1, p2, stage,
cpu:[null|lvl, null|lvl], rounds, roundTime, bus})` is what the shell uses (versus mode, either side human or CPU).

### 4.6 CPU `src/sim/cpu.js` and autopilot
`createCpu({ level: 1..8, seed }) -> { next(snapshot, me /*0|1*/) -> input }`: deterministic (own seeded RNG), reaction delay
`(9 - level) * 3` frames, blocks on reaction, anti-airs, punishes whiffs, spaces with pokes and specials (via motion sequences it
types out frame by frame, so it goes through the same input parser as a human). `src/sim/autopilot.js` (`createBot`) = a level-8 CPU
for P1, so botplay proves each ladder match is winnable. Gate: bot wins >= 80 % of seeds 1..5 against each ladder opponent at the
ladder's cpuLevel; `tools/balance.mjs` reports the CPU-vs-CPU win matrix across the roster (no pairing above 75/25).

### 4.7 Data
`src/data/roster.js` exports `ROSTER` (fighter defs + `{ name, title, bio, home /*stage id*/, color, model /*= id*/, height /*m*/,
unlock?:'boss'}`), `src/data/stages.js` exports `STAGES` `[{id, name, halfWidth}]`: `pharmacy-counter`, `loading-docks`,
`tire-shop`, `food-court`, `christmas-trees`, `rafters-rooftop`. `src/data/ladder.js`: 8 opponents then `jesse` then `kujo`.
Every move name and the move list in `docs/FRAME-DATA.md` (generated by `tools/frame-data.mjs`) are original.

## 5. Assets (owner `assets`)
- The dedicated library is a sibling repo `../super-mamsclub-fighter-assets` in game-factory library format (`templates/asset-library`,
  `library.json`, one folder per asset `super-mamsclub-fighter.<id>/` with the GLB, `meta`/preview PNG, license and source notes).
- The game gets web-sized copies in `assets/models/<id>.glb` (textures shrunk to <= 1024 px with factory `glb-shrink-textures.mjs`,
  target < 6 MB each) and **`assets/models/manifest.json`**, binding for the view:
```
{ "<id>": { "file": "assets/models/<id>.glb", "rig": "mixamo"|"rigify"|"skinned"|"parts", "height": 1.7 /*native bbox m*/,
  "forward": "+Z", "bones": { hips, spine, chest, neck, head, lUpperArm, lForearm, lHand, rUpperArm, rForearm, rHand,
  lThigh, lShin, lFoot, rThigh, rShin, rFoot, tail? }  /* node names in the file; parts rigs map to mesh-part node names; missing = null */,
  "clips": { idle?, walk?, run?, win?, special?, intro? } /* clip names in the file */, "tint"?: "#hex", "source": "..." } }
```
- New models (`cujo`, `kujo`, `tripper-dipper`) are built by a generalizable factory tool (procedural character spec JSON ->
  skinned GLB with the canonical bone set above) and committed to both the library and `assets/models/`.

## 6. View (owner `view`)
`src/render/view.js`: `createView(canvas, { manifest, quality }) -> { loadFighters([idA, idB]) : Promise, setStage(id) : Promise,
render(snapshot, events, dtSeconds), resize(w, h), portrait(id, size) : Promise<dataURL>, dispose() }`.
- Mapping: three X = x/100, Y = y/100, fight plane Z = 0; models scaled so their height = `ROSTER[id].height` metres; yaw faces +X
  for `face = 1`. Camera side-on (looks along -Z), FOV ~ 30°, frames the midpoint and zooms with the fighters' gap, clamped to the
  stage; shake on heavy hits and supers.
- **Procedural pose system** `src/render/pose/`: a canonical humanoid bone map (manifest `bones`) and a pose library that sets bone
  rotations for every §4.3 anim and every move pose in the vocabulary: `jab, straight, hook, uppercut, lowKick, midKick, highKick,
  roundhouse, sweep, crouchJab, crouchPunch, crouchKick, airPunch, airKick, divekick, projectile, spinAttack, risingAttack,
  dashAttack, headbutt, slam, grab, super, taunt`. Keyframes `{t01: {bone: [x,y,z] euler deg}}` blended over the clip-driven base
  (walk/run clips when present) and played by `animFrame/animLen`. Works for skinned rigs and part rigs. Unknown pose -> idle.
  Generic enough to lift into the factory as `tools/web/3d/pose-lib` + `src/lib/pose-humanoid.js`.
- Stages: one builder per stage in `src/render/stages/<id>.js` (procedural geometry + lights, background crowd of simple Mams Club
  shoppers, original signage), PBR-lite toon look, soft shadows. FX: hit sparks by strength, block sparks, projectile meshes per
  `kind`, super flash/darken, KO slow-mo hint, dust on land.
- `tools/gallery/index.html?char=<id>&pose=<pose>` shows any fighter in any pose (QA and docs screenshots).

## 7. Shell (owner `shell`)
- Screens: title (attract demo = CPU vs CPU), mode select (Arcade, Versus, Training, Options, Controls), character select grid with
  3D portraits and bios, stage select (versus), VS splash, fight HUD (health bars with delayed red drain, round pips, timer, super meter,
  combo counter, names, announcer text: original lines "ROUND 1", "GO!", "K.O.", "TIME!"), pause, results/continue, arcade ending
  cards (text + portrait). DOM overlays on top of the WebGL canvas, styled in `style.css` with Mams Club red/navy branding.
- Input `src/input/`: keyboard P1 `WASD` + `U I O` (LP MP HP) / `J K L` (LK MK HK); P2 arrows + numpad `7 8 9` / `4 5 6`;
  Gamepad API for both (standard mapping); touch (floating stick + 6 buttons). Remappable in Options (saved in localStorage).
- Audio `src/audio/`: procedural WebAudio sfx (hits by strength, block, whoosh, projectile, KO, announcer stingers as synth jingles)
  and a short procedural music loop per stage.
- Smoke convention: `?autostart=1&seed=N&bot=1&p1=<id>&p2=<id>&stage=<id>` starts a match at once; `window.__game` is published.
  `?attract=1` runs CPU vs CPU.

## 8. Gates (`npm run verify`, all must pass)
`lint:imports`, unit tests (`node scripts/test.mjs`: engine frame data, motion parser, block/throw/combo rules, determinism + clone,
roster validation, CPU determinism, manifest/roster id parity), level validation, botplay of every ladder match, headless screenshot
smoke (`tools/smoke_web.sh` / `tools/shot.mjs`) showing a fight frame with both models loaded.
