---
type: Architecture
title: "Game loop and level lifecycle"
description: "The order of work in each frame, and how a level is built, reset, paused, resumed and ended."
tags: [architecture, game-loop]
generated: { by: "claude-code/claude-opus-5-6", at: "2026-12-30T18:56:30Z" }
sources:
  - { resource: "repository file src/game.js", last_modified: "2026-12-30T18:47:26Z" }
  - { resource: "repository file src/main.js", last_modified: "2026-12-30T18:47:26Z" }
  - { resource: "repository file src/house.js", last_modified: "2026-12-30T18:47:26Z" }
---

`createGame()` in `src/game.js` runs one function, `frame(time)`, through `renderer.setAnimationLoop()`.

# Order inside a frame

1. `delta` is computed and capped at `MAX_FRAME_SECONDS` (0.05). After a hidden tab or a slow frame the game slows down instead of jumping ahead.
2. Input is read, and an E press runs the current interaction.
3. If the player is not hidden: movement, squeaky tiles, then pickup of diamonds and the key.
4. Robots move and may make a noise.
5. `noise.update()` grows or shrinks the noise ring.
6. The tutorial measures progress, then `homeowners.update()` senses and acts. It returns `true` when the player is caught.
7. `useFrontDoor()`, `showStoreys()`, animations, camera, `renderer.render()`, and finally `reportStatus()`.

The order matters: every noise source must call `noise.make()` before step 5 so that the homeowner hears it in the same frame. Running noise is requested again each frame and lasts for one frame only.

# In the yard

`outdoors` is true from `start()` until the player has walked in through the [front door](../gameplay/interactive-objects.md). The player moves and makes a noise ring, but homeowners, robots, squeaky tiles, pickups, `elapsed` and the search help all wait. Collisions use `house.outdoorSolids`, which adds the fence, trees and bushes. `house.spawn` is the place inside that the house checks use, and `house.yardSpawn` is where the player starts.

# Being caught

`caughtTime` switches the loop into a short closing scene of `CAUGHT_SECONDS` (1.3): controls are replaced by `NO_CONTROLS`, robots and the clock stop, and the homeowner who caught the player points at them. A second homeowner walks on. Then `onCaught()` opens the dialog.

# Level lifecycle

| Step | What happens |
| --- | --- |
| `start(layout, { mode, look, twist })` | Calls `loadLevel()` only if `layout` differs from the current one, then resets everything. |
| `loadLevel()` | Disposes the old group's geometries, materials and maps, then builds house, diamonds, homeowner, tiles, robots and interactions. |
| `stop()` | Disables input and stops the loop. The last picture stays on screen. |
| `resume()` | Continues exactly where the game was. Paused time is not counted. |

**Retrying a house does not rebuild it.** The same objects are reused, so anything that changes during a try must restore itself in `reset()`. Forgetting this gives bugs that only show on the second try. House parts are reset by `house.reset()`; diamonds, homeowner, tiles, robots, player, noise and camera are reset in `start()`.

The renderer, lighting, noise, player, input, camera and tutorial live as long as the page. The tutorial keeps its place between tries on purpose, see [hints](../interface/tutorial-and-hints.md).

# Pausing

`pause()` and `resume()` in `src/main.js` wrap `stop()` and `resume()`. Hiding the tab does not open the pause dialog. It releases held controls, and the browser stops calling the animation loop.
