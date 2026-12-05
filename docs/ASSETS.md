# Assets: fighter models, rigs and licences

All twelve fighters are rigged **GLB** models (glTF 2.0 binary). Stages, props, crowds, effects, music and sound are generated at
runtime (three.js primitives, canvas textures, WebAudio), so the models are the only binary art in the game.

![Character-select portraits of all twelve fighters](screens/contact-portraits.jpg)

## Pipeline

```
sibling game repos + procedural specs        asset library (full quality)             this game (web-sized)
---------------------------------------      ---------------------------------        ------------------------------
pharma3D, colbdysseus, cheesemageddon,  -->  super-mamsclub-fighter-assets/       -->  assets/models/<id>.glb
dumb-bunny-assets, tools/assets/specs/        assets/super-mamsclub-fighter.<id>/       assets/models/manifest.json
            tools/assets/import-sources.mjs   (GLB, preview.png, SOURCE.md, asset.json)   tools/assets/sync-from-library.mjs
```

1. **Import** (`node tools/assets/import-sources.mjs [--only id,id]`): reads `tools/assets/roster.json` (source path, clip and bone
   overrides, tint, credit per fighter), copies or builds each GLB, merges animation clips, applies patches
   (`tools/assets/patches/super-colby-emblem.mjs`), and adds it to the library with game-factory's `library.add`. Re-runnable: only
   changed GLBs bump a version.
2. **Sync** (`node tools/assets/sync-from-library.mjs`): copies each library GLB into `assets/models/`, shrinks textures to at most
   1024 px (JPEG when opaque) with `tools/3d/glb-shrink-textures.mjs`, and writes `assets/models/manifest.json`. Geometry, skins and
   clips stay byte-identical to the library copy.
3. **Check** (`node tools/assets/check-manifest.mjs`): every file exists and parses, every mapped bone is a real node or joint, every
   mapped clip exists, and every GLB is at most 6 MiB.
4. **Preview** (`node tools/assets/preview.mjs assets/models/cujo.glb --clip idle --t 0.3 --outdir <dir>`): a posed PNG.

## The asset library

The full-quality sources live in a separate repository in game-factory library format:
**[bsommers/super-mamsclub-fighter-assets](https://github.com/bsommers/super-mamsclub-fighter-assets)**. One folder per asset
(`assets/super-mamsclub-fighter.<id>/`) with the GLB, `preview.png`, a posed view, `SOURCE.md` (source, credit, rig, clips, canonical
bone map) and `asset.json` (version, tags, licence, file hashes). `INDEX.md` / `INDEX.json` and `ATTRIBUTION.md` are generated.
Other games can pull a fighter from there with game-factory's library tools.

## The manifest (`assets/models/manifest.json`)

Binding for the renderer (ARCHITECTURE.md §5). One entry per fighter id:

| Field | Meaning |
|---|---|
| `file` | `assets/models/<id>.glb` |
| `rig` | `mixamo`, `rigify`, `skinned` (custom or procedural skeleton) or `parts` (no skin: rigid mesh parts) |
| `height` | native bind-pose height in metres (the view scales to `ROSTER[id].height`) |
| `forward` | axis the face points along (`+Z` for all but Jesse, `-Z`) |
| `bones` | canonical key (`hips spine chest neck head lUpperArm lForearm lHand rUpperArm rForearm rHand lThigh lShin lFoot rThigh rShin rFoot tail`) to node name in the file, `null` when missing |
| `clips` | `idle walk run win special intro` to clip names in the file, or `null` |
| `tint`, `source` | UI colour and provenance/credit text |
| `allClips`, `attach` | every clip in the file; for part rigs, extra parts that follow a bone (the ferret's mask follows its head) |

## Rigs

| Fighter | Rig | Clips used | Notes |
|---|---|---|---|
| Ned | Mixamo | Running, Walking, All_Night_Dance (win) | |
| Pete | Blender rigify (Meshy) | Running, Walking, Boxing_Practice | |
| Super Colby | rigify (Meshy) | Running, Walking, _360_Power_Spin_Jump, Angry_Stomp (intro) | emblem patched |
| Lady Melanie | rigify (Meshy) | Walking, Running, air_squat | |
| Dumb Bunny | parts (9 meshes) | none | posed by pivots |
| Fatniss | custom quadruped | Idle, Run, Shoot | front legs act as arms |
| Toilet Hat | procedural canonical | idle, walk, win | new model |
| Fencing Ferret | parts (32 meshes) | none | posed by pivots |
| Cujo, Kujo, Tripper Dipper | procedural canonical | idle, walk, win | new models; tail and cape bones |
| Jesse | custom quadruped | idle, outro (win), special, summon_intro (intro) | faces -Z |

Five rig families, one pose library: the view never authors per-rig rotations. `src/render/pose/` measures each rig once in bind
pose (left/right landmarks, limb tips, hinge directions) and then **aims** each canonical bone at the direction a pose asks for, so
T-pose, A-pose, rigify bone roll and quadruped skeletons all take the same `jab`, `sweep` or `super` key frames. Part rigs (no skin)
re-parent each mesh under a pivot at its joint. Details: `src/render/pose/README.md`.

![Ned in every pose of the shared pose library](screens/contact-ned-poses.jpg)

Browse any fighter in any pose with the gallery: `npm start`, then open
`http://127.0.0.1:4781/tools/gallery/index.html?char=<id>&pose=<pose>&stage=<id>` (add `&t=0.4` to freeze, `&mode=fight&char2=<id>` for
two fighters, `&portrait=256` for the select-screen portrait).

## New procedural models

Toilet Hat, Cujo, Kujo and Tripper Dipper had no usable source model, so they are generated from JSON specs in
`tools/assets/specs/<id>.json` by `tools/assets/lib/build-character-glb.mjs` (a copy of game-factory's generic builder):

- The spec gives species, height, proportions (leg and torso length, head radius, shoulder and hip width, thickness multipliers),
  materials (flat PBR colours plus vertex-colour patterns: stripes, brindle, tabby, two-tone suits), and accessories (capes, collars,
  masks, the ring emblem, the toilet-bowl hat and plunger).
- The output is a **skinned** GLB in metres, Y up, facing +Z, feet on the floor, with the canonical bone set (plus `tail*` and
  `cape*` bones) and **identity rest rotations**, so a bone can be posed directly with parent-space Euler angles.
- It ships three clips (idle guard bounce, walk, win). Everything else comes from the procedural pose library.

Kujo is Cujo's spec with a darker brindle coat, black-red cape, spiked collar and red eyes. Toilet Hat is procedural because the
Meshy "Toilet Hat" export turned out to be byte-identical to Lady Melanie's model.

## Licences and credits

| Fighter | Source | Licence |
|---|---|---|
| Perring Parkway Pete | Meshy AI model by **Bill Sommers** from his own artwork ([colbdysseus](https://github.com/bsommers/colbdysseus)) | **CC-BY-4.0** |
| Super Colby | Meshy AI model by **Bill Sommers** from his own artwork (colbdysseus); emblem replaced | **CC-BY-4.0** |
| Lady Melanie | Meshy AI model by **Bill Sommers** from his own artwork (colbdysseus) | **CC-BY-4.0** |
| Ned the Pharmacist | pharma3D (bsommers), Mixamo rig and clips | CC0-1.0 |
| Dumb Bunny, Fencing Ferret | dumb-bunny-assets (bsommers) | CC0-1.0 |
| Fatniss Colberdeen, Jesse | cheesemageddon-assets | CC0-1.0 |
| Toilet Hat, Cujo, Kujo, Tripper Dipper | new procedural models (this repo) | CC0-1.0 |

The three CC-BY-4.0 models may be reused if you credit them, for example: *"Perring Parkway Pete, Super Colby and Lady Melanie 3D
models by Bill Sommers, generated with Meshy AI from the author's artwork, CC-BY-4.0."* The full list is in [CREDITS.md](../CREDITS.md)
and the library's `ATTRIBUTION.md`.

The game's code is Apache-2.0 ([LICENSE](../LICENSE)); the licences above cover the model files. Nothing in the game uses real brands, logos or
superhero emblems: Super Colby's source model carried a chest shield that read like one, so `tools/assets/patches/super-colby-emblem.mjs`
repaints it and adds an original paw-print badge.
