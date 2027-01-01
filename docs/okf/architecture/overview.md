---
type: Architecture
title: "Architecture overview"
description: "How the modules in src/ fit together, who owns which state, and where to look for a given change."
tags: [architecture, modules]
generated: { by: "claude-code/claude-opus-5-6", at: "2026-12-30T18:56:30Z" }
sources:
  - { resource: "repository file src/main.js", last_modified: "2026-12-30T18:47:26Z" }
  - { resource: "repository file src/game.js", last_modified: "2026-12-30T18:47:26Z" }
  - { resource: "repository file src/house.js", last_modified: "2026-12-30T18:47:26Z" }
  - { resource: "repository file src/ui.js", last_modified: "2026-12-30T18:47:26Z" }
  - { resource: "repository file index.html", last_modified: "2026-12-30T18:47:26Z" }
  - { resource: "repository file vite.config.js", last_modified: "2026-12-30T15:58:52Z" }
---

Diamond Sneak is a static single-page game: vanilla JavaScript modules, bundled by Vite, with `three` as the only runtime library and the Nunito font from npm. There is no framework, no server and no asset pipeline. Textures and sounds are generated in code.

# Layers

| Layer | Modules in `src/` | Rule |
| --- | --- | --- |
| Application state | `main.js` | Owns the `state` object and connects the top-level modules. |
| DOM | `ui.js`, `builder-ui.js`, `icons.js`, `i18n.js`, `style.css`, `index.html` | `ui.render(state)` redraws from state. Holds no game rules. |
| House builder | `builder-ui.js`, `my-houses.js`, `blueprint.js`, `house-check.js` | See [house builder](../levels/house-builder.md). Only `builder-ui.js` touches the page. |
| Persistence | `storage.js`, `progress.js`, `challenge.js`, `wardrobe.js`, `settings.js`, `updater.js` | Do not touch page elements or three.js. |
| 3D game | `game.js` | Owns the renderer, the scene and the frame loop. Reports to `main.js` through callbacks only. |
| Level data | `levels.js` | Plain data, no three.js import. |
| House building | `house.js`, `walls.js`, `front-door.js`, `furniture.js`, `yard.js`, `paintings.js`, `lighting.js` | Turn one level into 3D objects and collision boxes. |
| Street | `street-game.js`, `town.js`, `town-buildings.js`, `town-places.js`, `place.js`, `home.js`, `townspeople.js`, `stroll-paths.js`, `street.js`, `street-house.js`, `street-gate.js`, `street-signs.js`, `car.js`, `confetti.js` | A scene of its own, drawn by `game.js` in place of a house. See the [game loop](game-loop.md). |
| Actors | `player.js`, `kick-out.js`, `ai.js`, `meetings.js`, `stairs-turns.js`, `chat.js`, `robots.js`, with `character.js`, `faces.js`, `outfits.js` | Move and animate. |
| Senses and space | `vision.js`, `noise.js`, `floorplan.js`, `routes.js`, `storeys.js`, `physics.js` | Sight, hearing, path finding, storeys, collision. |
| Things to use | `interactions.js`, `highlight.js`, `diamonds.js`, `hiding.js`, `outline.js`, `peek.js`, `messes.js`, `locks.js`, `lights.js`, `squeaks.js`, `stairs.js` | See [interactive objects](../gameplay/interactive-objects.md) and [house mechanics](../gameplay/house-mechanics.md). |
| Input and feedback | `input.js`, `touch.js`, `gamepad.js`, `gamepad-menu.js`, `camera.js`, `mouse-lock.js`, `fading.js`, `signs.js`, `speech-pictures.js`, `hints.js`, `tutorial.js`, `search-help.js`, `audio.js`, `music.js` | |
| Drawing helpers | `blocks.js`, `textures.js` | See [rendering](rendering.md). |
| Menu background | `menu-scene.js` | A second, independent three.js scene. |

# Data flow

1. `main.js` calls `createGame()` lazily, when the first level starts, so the menu works without WebGL. If creation throws, `state.webglFailed` is set and the player gets a message and a menu button.
2. `game.start(layout, { mode, look, twist })` starts a try. `layout` is an entry of `LEVELS`, or comes from the house builder. `twist` is only set in the daily challenge. `game.setMode()` changes the mode in the middle of a try.
3. `game.startStreet({ level, unlockedLevel, goal, celebrate, look })` goes to the street instead.
4. The game reports back with `onStatus(status)`, `onEscape({ seconds, noticed })` and `onVisit(level)`. A caught player starts again [without `main.js`](game-loop.md).
5. `main.js` merges the result into `state` and calls `ui.render()`.
6. UI events go the other way, through the object passed to `ui.bindActions()`.

`onStatus` fires only when the serialized status changes. `seconds` is rounded down, so an idle game re-renders the DOM about once a second, not every frame. Keep values that change every frame out of the status object, or every frame will rebuild the DOM.

# Conventions

- Modules export `createX()` factories that return an object with a small set of methods. There are no classes.
- Tuning values are named constants at the top of the module that uses them.
- Objects that change during a try have a `reset()`. See the [game loop](game-loop.md) for why it matters.
- Lengths are metres, times are seconds, angles are radians, unless a name says otherwise (`UPDATE_CHECK_MS`).
- Finding a module by task: use the [guides](../guides/index.md).
