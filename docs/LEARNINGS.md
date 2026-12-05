# Learnings, mistakes and fixes

Running log for Super Mams Club Fighter. Format: **what happened → why → fix / rule for next time**. Per-agent detail lives in
`docs/swarm/reports/<agentId>.md` when a swarm wrote it. Add new entries at the end.

## Parallel module integration
- **What happened:** modules written in parallel against `ARCHITECTURE.md` drifted on export names; the browser showed a blank page.
- **Why:** a contract in prose does not stop two agents from spelling an export differently.
- **Fix / rule:** run `tools/check-imports.mjs` (`npm run lint:imports`) after every wave; it finds the drift in a second. It is the
  first step of `npm run verify`. Use `swarm-next.mjs` instead of counting agents by hand; it enforces the caps.

## One pose library for five rig families
- **What happened:** the roster mixes Mixamo, Blender rigify (Meshy), custom quadrupeds (Fatniss, Jesse), rigid part models (Dumb
  Bunny, Fencing Ferret) and new procedural skeletons. Authoring local bone rotations per rig would have meant five pose libraries.
- **Why:** local bone axes differ (T-pose vs A-pose, rigify roll, quadruped chains); the same Euler angles bend limbs the wrong way.
- **Fix / rule:** describe poses as segment *directions* in a character frame and **aim** bones at them after measuring the rig once
  in bind pose (`src/render/pose/`). Rigs then differ only in the bone-name map in the manifest. Part rigs re-parent meshes under
  pivots at their joints. Review every pose for every fighter with `tools/gallery` contact sheets before trusting it.

## A source model that was not what its name said
- **What happened:** the Meshy "Toilet_Hat_Character_Sheet" walk/run/squat files, once merged, were byte-identical to
  `melanie_merged.glb`: they were Lady Melanie.
- **Why:** the export was mislabelled upstream.
- **Fix / rule:** hash imported files and compare against the rest of the roster; when a model is wrong or missing, build it
  procedurally from a spec (`tools/assets/specs/*.json`) instead of shipping a duplicate. Toilet Hat, Cujo, Kujo and Tripper Dipper are
  procedural for this reason.

## Real-world emblems hide in "original" models
- **What happened:** Super Colby's source model wore a chest shield that read like a real superhero emblem, which the project forbids.
- **Fix / rule:** patch it in the import pipeline (`tools/assets/patches/super-colby-emblem.mjs` repaints the shield and skins an
  original paw-print badge to the chest) so every rebuild stays clean. Check emblems, logos and signage on every imported model.

## Stale screenshots after an asset change
- **What happened:** the gallery contact sheets and select-screen portraits in `out/gallery/` were rendered minutes before the
  emblem patch landed, so they still showed the old shield. Publishing them would have shipped the very thing the patch removed.
- **Fix / rule:** compare image timestamps with `assets/models/*.glb` before publishing, and regenerate portraits from the current
  models (`tools/gallery/index.html?char=<id>&portrait=320`, read the `<img>` data URL with `tools/shot.mjs --eval`).

## Generated docs go stale when data changes
- **What happened:** a roster tuning pass changed move numbers; `test/sim/frame-data.test.mjs` failed because `docs/FRAME-DATA.md`
  no longer matched.
- **Fix / rule:** that test is the point: rerun `node tools/frame-data.mjs` after any edit to `src/data/roster.js`, and regenerate
  `docs/CHARACTERS.md` the same way.

## Timing screenshots of a real-time fight
- **What happened:** fixed `--wait` delays gave screenshots of the intro, of neutral walking, or of the results screen.
- **Fix / rule:** wait on the sim, not the clock: `--wait-for "window.__game && window.__game.t > 7"` for mid-fight,
  `...snapshot().fighters.some(f => f.anim === 'super')` for a super, `...snapshot().projectiles.length > 1` for a projectile trade,
  `...snapshot().phase === 'roundEnd'` for a K.O. Then take 4 to 8 frames a few hundred ms apart and pick the one with a hit spark.
  Two CPUs with a fixed `seed` replay the same fight, so a good moment can be recaptured.
- Headless capture with `--frames` runs at about 8 frames per second of real time at 960x540; encode at `-framerate 8` for real-time
  playback rather than guessing.

## Remote runner does not sync `out/`
- **What happened:** a capture script placed in `out/` was missing on the remote host (`sh: out/fights.sh: No such file`).
- **Why:** the runner excludes build output from the sync.
- **Fix / rule:** pass short scripts inline (base64 in the command line) or keep them in a synced folder; fetch results back with
  `--fetch out/...`. Never write host names or paths into repo files.

## Keep big scratch output off `/tmp`
- **What happened:** Chrome profiles and frame dumps add up quickly; `/tmp` can be RAM-backed.
- **Fix / rule:** set `SCRATCH=<disk dir>` for `tools/shot.mjs` and keep frame dumps and contact sheets in a disk scratch folder.
  Use a scratch folder of your own: shared scratch folders collide with other agents' files.

## Huge fighters and the camera
- **What happened:** Jesse (2.6 m) fills the frame at close range, so many Christmas-tree screenshots showed mostly ghost cat.
- **Fix / rule:** for docs shots, pick frames where the fighters are apart; for gameplay, the play height is compressed
  (`playHeight` in `roster.js`) so hitboxes stay fair even when the model is huge.
