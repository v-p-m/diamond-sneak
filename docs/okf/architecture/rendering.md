---
type: Architecture
title: "Rendering and models"
description: "How block models, generated textures, lighting, camera fading and the menu scene work, and the traps when adding meshes."
tags: [architecture, rendering, three.js]
generated: { by: "claude-code/claude-opus-5-6", at: "2026-12-30T18:56:30Z" }
sources:
  - { resource: "repository file src/blocks.js", last_modified: "2026-12-30T15:58:52Z" }
  - { resource: "repository file src/textures.js", last_modified: "2026-12-30T15:58:52Z" }
  - { resource: "repository file src/lighting.js", last_modified: "2026-12-30T18:47:26Z" }
  - { resource: "repository file src/fading.js", last_modified: "2026-12-30T18:16:34Z" }
  - { resource: "repository file src/walls.js", last_modified: "2026-12-30T15:58:52Z" }
  - { resource: "repository file src/yard.js", last_modified: "2026-12-30T15:58:52Z" }
  - { resource: "repository file src/paintings.js", last_modified: "2026-12-30T15:58:52Z" }
  - { resource: "repository file src/character.js", last_modified: "2026-12-30T15:58:52Z" }
  - { resource: "repository file src/faces.js", last_modified: "2026-12-30T15:58:52Z" }
  - { resource: "repository file src/outfits.js", last_modified: "2026-12-30T15:58:52Z" }
  - { resource: "repository file src/menu-scene.js", last_modified: "2026-12-30T18:16:34Z" }
  - { resource: "repository file src/house.js", last_modified: "2026-12-30T18:47:26Z" }
  - { resource: "repository file src/furniture.js", last_modified: "2026-12-30T15:58:52Z" }
---

All models are coloured boxes and simple shapes made in code. All pictures are drawn on canvases by helpers in `src/textures.js`.

# Blocks and merging

`addBlock(parent, color, [w, h, d], [x, y, z])` adds a box. `mergeBlocks(parent)` bakes the plain boxes below `parent` into one mesh with vertex colours, to save draw calls.

- Merged blocks can no longer move or change colour on their own. Give a moving part its own group and merge that, as `createLockedDoorModel()` does for the door leaf.
- Only opaque `MeshLambertMaterial` meshes without a texture are merged. Others stay separate.
- `mergeBlocks(parent, { deep: false })` leaves blocks inside child groups alone. The character's upper body uses this because head and arms move separately.

# Characters

`createCharacter()` in `src/character.js` builds the shared body for the player and the homeowner, and returns the joints `root`, `legs`, `arms`, `upper` and `head`. `src/outfits.js` adds clothes to the joints, `src/faces.js` draws the expressions. Clothes are merged into the body once, when the model is created. See [changing outfits](../guides/change-outfits.md).

# Fading what blocks the view

`createFader()` in `src/fading.js` casts lines from the feet and head of a character to the camera, and lowers the opacity of anything whose `bounds` they cross. Each fadeable object is `{ materials, bounds }`.

- **Materials must not be shared between solids**, or fading one fades the other.
- Something that is see-through to begin with stores its normal opacity in `material.userData.opacity`, as window glass does.

# Lighting and shadows

`createLighting()` in `src/lighting.js` has a `DAY` and a `NIGHT` look, chosen with `setNight()`. Shadows come from one sun whose 2048 px map is fitted to the yard with `fitShadows()`. A bigger house therefore gets blurrier shadows; the comment in `src/levels.js` gives 20 x 14 metres as the limit for sharp ones.

# Flat layers

Floor, rugs, tiles, the vision cone and the noise ring lie almost on top of each other. Small height steps and `renderOrder` keep them from flickering: rugs 0.015, vision cone 0.05 (`FLOOR_OFFSET` in `src/vision.js`), noise ring and diamond rings 0.06. Keep new floor decals below 0.05 so that they never cover the cone.

# Automatic decoration

- `createWalls()` places windows and paintings where nothing tall stands in front. Outer walls alternate windows and paintings, inner walls get paintings only.
- `createYard()` adds lawn, fence, path, trees and flowers around any house. Its random numbers use a fixed seed, so a house always looks the same. It also returns what stops the player there.
- The wall around the front door fades in one piece with the door, see `frontWall` in `src/house.js`.

# Menu scene

`src/menu-scene.js` shows `LEVELS[0]` with both characters walking around it. It has its own renderer and reuses `buildHouse()`, `createPlayerModel()` and `createHomeownerModel()`, so changes to house 1 or to the characters also change the menu. It draws a still picture for players who prefer reduced motion, and the menu falls back to a plain sky if it cannot start.

Phones never create or run it: `src/viewport.js` matches screens narrower than 768 px or lower than 600 px, and `.menu-sky` in `src/style.css` shows a CSS sky with floating diamonds instead. The same media query is written in both files, so change them together. The scene starts or stops when a window or a turned tablet crosses the limit.
