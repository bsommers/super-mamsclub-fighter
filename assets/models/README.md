# assets/models: fighter GLBs + manifest (owner: `assets`)

Web-sized copies of the 12 fighters from the dedicated library `../super-mamsclub-fighter-assets` (full-quality sources live
there). Textures are shrunk to <= 1024 px (JPEG when opaque); skins, geometry and clips are byte-identical to the library copy.
`manifest.json` is binding for the view (ARCHITECTURE.md §5). Generated: do not edit by hand, re-run the tools below.

| id | MB | rig | height m | forward | clips |
|---|---|---|---|---|---|
| ned | 2.5 | mixamo | 1.70 | +Z | Running, Walking, All_Night_Dance (win) |
| pete | 3.8 | rigify | 1.70 | +Z | Running, Walking, Boxing_Practice (special) |
| super-colby | 2.7 | rigify | 1.70 | +Z | Running, Walking, _360_Power_Spin_Jump (special), Angry_Stomp (intro), air_squat |
| lady-melanie | 2.0 | rigify | 1.70 | +Z | Walking, Running, air_squat (special) |
| dumb-bunny | 1.6 | parts | 0.18 | +Z | none (pose the part nodes) |
| fatniss | 1.1 | skinned | 0.66 | +Z | Idle, Run, Shoot (special); quadruped rig: front legs map to arms |
| toilet-hat | 1.0 | skinned | 1.80 | +Z | idle, walk, win (procedural) |
| fencing-ferret | 0.4 | parts | 1.53 | +Z | none (pose the part nodes) |
| cujo | 1.3 | skinned | 1.90 | +Z | idle, walk, win (procedural) |
| tripper-dipper | 1.0 | skinned | 1.68 | +Z | idle, walk, win (procedural) |
| jesse | 2.6 | skinned | 3.28 | **-Z** | idle, outro (win), special, summon_intro (intro); quadruped |
| kujo | 1.3 | skinned | 1.95 | +Z | idle, walk, win (procedural) |

## Manifest fields
`file`, `rig` (`mixamo|rigify|skinned|parts`), `height` (bind-pose bbox, metres, native: scale in the view), `forward` (axis the
face points along), `bones` (canonical key -> node name, `null` when the model has no such bone), `clips` (`idle|walk|run|win|special|intro`
-> clip name or `null`), `tint` (UI colour), `source`. Extras: `allClips` (every clip in the file) and, for `parts` rigs, `attach`
(bone key -> extra part nodes that must move with that part, e.g. the ferret's mask and eyes follow `head`).

- Procedural models (cujo, kujo, tripper-dipper, toilet-hat): bones have identity rest rotations, Y up, +Z forward, character's left = +X,
  so `bone.rotation.set(x, y, z)` in parent space poses them directly (-X raises a limb forward, +Z/-Z lifts the left/right arm sideways).
  Extra bones: `tail tail.001 tail.002`, `cape cape.001`; a `headfront` marker node.
- `parts` rigs have no skin: re-parent each part under a pivot at its joint and rotate the pivots (see game-factory LEARNINGS-DUMB-BUNNY).
- `toilet-hat`: the Meshy "Toilet_Hat_Character_Sheet" files merged with `anim.merge` are byte-identical to `melanie_merged.glb`
  (that export is Lady Melanie), so Toilet Hat is built procedurally from `tools/assets/specs/toilet-hat.json`.
- `super-colby`: the source's chest shield read like a real superhero shield; `tools/assets/patches/super-colby-emblem.mjs` replaces it
  with an original paw-print badge (skinned to the chest).

## Tools (`tools/assets/`)
```sh
node tools/assets/import-sources.mjs            # rebuild the library from sources/specs, then sync + previews + SOURCE.md (re-runnable)
node tools/assets/sync-from-library.mjs         # library -> assets/models/*.glb (shrunk) + manifest.json (re-runnable)
node tools/assets/check-manifest.mjs            # gate: files exist + parse, bones are nodes/joints, clips exist, <= 6 MiB
node tools/assets/preview.mjs assets/models/cujo.glb --clip idle --t 0.3 --outdir <dir>   # posed preview PNG
```
`roster.json` holds sources, clip/bone overrides and tints; `specs/*.json` are the build-character-glb specs; `lib/` holds copies of
game-factory's `build-character-glb.mjs` and `glb-rig-map.mjs`.
