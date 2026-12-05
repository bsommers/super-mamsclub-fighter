# Changelog

All notable changes to Super Mams Club Fighter. Dates are UTC.

## [Unreleased]

- Code relicensed from MIT to Apache-2.0 (model licences unchanged).
- Fighters no longer overlap at close range: models are drawn at the sim's collision height, and the posed bodies are kept apart (`src/render/separate.js`).

## [0.1.0] - 2026-12-05

First playable release.

### Added
- **Engine**: `src/lib/fighter2d.js`, a generic deterministic 60 Hz 2D fighting engine: motion parser (quarter, half and full
  circles, dragon punch, double-down, charge, double quarter circle), input buffer, hit/hurt/push boxes, high/mid/low/overhead
  blocking, chip, throws and techs, special and super cancels, combo scaling, juggles, knockdowns, stun and dizzy, projectiles that
  clash, super meter, rounds, time-outs and sudden death.
- **Roster**: twelve fighters with original names, bios and move lists (`src/data/roster.js`), generated frame data
  (`docs/FRAME-DATA.md`).
- **CPU**: levels 1 to 8 that type motions through the same parser as players; a level-8 autopilot that must win every arcade match.
- **Arcade ladder** of ten matches (eight regulars, then Jesse and Kujo) with continues and per-fighter endings; clearing it unlocks
  the bosses.
- **Renderer**: three.js r187 view with a side-on zooming camera, hit sparks by strength, block sparks, projectile meshes, super
  flash, dizzy stars, dust; **rig-neutral procedural pose system** covering every base animation and move pose for Mixamo, rigify,
  custom quadruped, part and procedural rigs; pose gallery tool.
- **Six procedural stages**: The Pharmacy Counter, Loading Docks, Tire Center, Food Court, Christmas Tree Aisle, The Rafters.
- **Shell**: title with CPU-vs-CPU attract mode, Arcade, Versus (1P vs 2P, 1P vs CPU, CPU vs CPU), Training (dummy modes, infinite
  health and meter, input display), Quick Match, character select with 3D portraits, stage select, VS splash, HUD, results,
  continue, credits; keyboard for two players, gamepads, touch; remapping; procedural WebAudio sound effects and music per stage.
- **Assets**: twelve web-sized GLBs with a canonical bone manifest, synced from the new
  [super-mamsclub-fighter-assets](https://github.com/bsommers/super-mamsclub-fighter-assets) library; procedural models for Toilet Hat,
  Cujo, Kujo and Tripper Dipper; Super Colby's chest emblem replaced with an original badge.
- **Tools**: `tools/frame-data.mjs`, `tools/sim-balance.mjs`, the asset pipeline in `tools/assets/`, `tools/build-pages.mjs`.
- **Docs and site**: README, how to play, characters, stages, assets, development guide, learnings; GitHub Pages landing page with
  screenshots, roster, stages and a demo video; the game playable at `/play/`.
- **CI**: GitHub Pages build and deploy on push to `main`.

### Changed
- Balance pass: retuned Jesse, Toilet Hat, Tripper Dipper and Super Colby; every CPU-vs-CPU matchup is within 73/27.
