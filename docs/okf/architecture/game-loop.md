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

`outdoors` is true from `start()`, or from being thrown out, until the player has walked in through the [front door](../gameplay/interactive-objects.md). The player moves and makes a noise ring, but homeowners, robots, squeaky tiles, pickups, `elapsed` and the search help all wait. Collisions use `house.outdoorSolids`, which adds the fence, trees and bushes. `house.spawn` is the place inside that the house checks use, and `house.yardSpawn` is where the player starts.

# Being caught

There is no dialog, and `src/main.js` is not told. The game throws the player out and starts the next try by itself:

1. `caughtTime` starts a short scene of `CAUGHT_SECONDS` (1.3): controls are replaced by `NO_CONTROLS`, robots and the clock stop, and the homeowner who caught the player points at them. A second homeowner walks on. `getLoot()` decides which diamonds are kept and which hint is shown until the player walks in again.
2. In the last `CURTAIN_SECONDS` the status has `curtain: true`, and a round hole in `src/style.css` closes over the picture. It hides the jump from the house to the yard.
3. `throwOut()` calls `prepareTry()`, which tidies up the house, and starts `src/kick-out.js`. While `kickOut.active`, it moves the player (`player.fall()`) and the homeowner in the doorway (`homeowners.showOut()`), and `play()` is skipped. The camera and the pause still work, and moving gets the player up sooner.
4. The homeowner backs into the house and the door shuts. Behind it `homeowners.reset()` puts everybody back to the start of the round. Then the door opens again, and the player is in the yard as after `start()`.

In easy mode the player keeps the diamonds found so far, but never all of them. Then `elapsed` goes on and `wasNoticed` keeps the "unseen" star lost, so that the stars stay fair.

# Level lifecycle

| Step | What happens |
| --- | --- |
| `start(layout, { mode, look, twist })` | Calls `loadLevel()` only if `layout` differs from the current one, then resets everything. |
| `loadLevel()` | Disposes the old group's geometries, materials and maps, then builds house, diamonds, homeowner, tiles, robots and interactions. |
| `stop()` | Disables input and stops the loop. The last picture stays on screen. |
| `resume()` | Continues exactly where the game was. Paused time is not counted. |

**Retrying a house does not rebuild it.** The same objects are reused, so anything that changes during a try must restore itself in `reset()`. Forgetting this gives bugs that only show on the second try. House parts are reset by `house.reset()`; diamonds, tiles, robots, noise and camera are reset in `prepareTry()`, and the homeowners and the player in `start()` or at the end of the kick-out.

The renderer, lighting, noise, player, input, camera and tutorial live as long as the page. The tutorial remembers between tries what the player has done, see [hints](../interface/tutorial-and-hints.md).

# On the street

`startStreet()` unloads the house, so that a phone never holds more than one, and creates `src/street-game.js` the first time. While `onStreet`, `frame()` only runs `frameOnStreet()`: the street has its own scene, car, rules and status, and shares the renderer, the input, the camera rig and the player. `player.object` moves between the two scenes, in `start()` and in `street.start()`.

- `street.update()` returns `{ level }` or `{ myHouse }` when the player goes in at a gate, with E or by walking through it, and `{ challenge: true }` for E at the flag. `onVisit` then starts that house in the same frame, so nothing may follow it there.
- `lastStatus` is cleared on the way between the street and a house. Otherwise an unchanged status would leave the prompt of the other place on the screen.
- `state.viaStreet` in `src/main.js` makes leaving a house lead back to the street, in front of that house. `state.onStreet` hides what belongs to houses in the HUD and the pause dialog.
- `state.openedHouse` in `src/main.js` is the house that the last try opened. The next `openStreet()` clears it, puts the player at the house before it, and passes `celebrate`. It is not saved, so after a reload the gate is simply open.
- During the celebration (`PARTY` in `src/street-game.js`) the player stands still, and the camera follows `focus` instead of the player. Moving after the gate has opened ends it sooner.
- `goal` is the newest open house while it is not finished, from `progress.getNextGoal()`. The arrows lead there. It is null after the last house.
- The fence has a gap at every gate, filled by `gateSolid` while the house is locked. `start()` collects those into `walkSolids`.
- The fronts are made from `difficulty`, `wallColor`, `homeowner.hat`, `night` and `upstairs` of `LEVELS`, so a new house gets one automatically.
- The shadows follow the player, or the camera during the celebration, in steps of 8 metres along both axes, because one shadow map for the whole town would be blurry.
- `src/town.js` is the map: `STREETS` lists the lots of every street, from left to right, as houses, own houses, shops, buildings or places to walk into, and `TOWN` has the rectangles and places made from it. House 1 has its gate at x = 0, z = 0. Every house faces +z, so the camera works the same way on all streets, and the 30 m between two streets leave room for it behind the houses. `walkAreas` and `driveAreas` list the rectangles of all the streets and cross streets.
- `src/town-buildings.js` makes the front of the bakery, which is a level with `shop`, and the buildings that nobody can enter, one function for each kind in `TOWN_BUILDINGS` of `src/town.js`. `createStreets()` places them, adds one solid for the whole lot, and lists them in `fadeable`. They must stay lower than `SHADOWS.height` in `src/street-game.js`, about 7.6 m, or their shadows are cut.
- `src/town-places.js` makes the café, the park and, with `src/home.js`, the player's own home, one function for each kind in `TOWN_PLACES` of `src/town.js`. `src/place.js` has their shared parts, such as a room that is open towards the street. Each returns low `scenery` that is merged with the roadside, `parts` that fade one by one, and its own `solids`. The hedge between the two has a gap and belongs to the café, so the park has to be on its right. `placeAreas` of `buildStreet()` lists their lots. They are not in `walkAreas`, which also decides on which side the player gets out of the car. A part with `userData.faded = 0`, the roof of the café or the home, is not drawn at all once it has faded, because a see-through roof over the whole picture is slow without a graphics card. `street.animate()` moves the water. A place may have `spots`, where E returns `{ room }` from `street.update()`, see [outfits](../guides/change-outfits.md).
- `src/townspeople.js` makes the people of the town, and `src/stroll-paths.js` the paths of those who stroll: one round each block, so that nobody crosses a road or meets another, and two on the street at the back. They are never in `walkSolids`. A stroller has a distance along the path and a place `out` from the edge towards the road, and only the latter changes to make way: a step aside for a player on foot, and a hop to the `refuge` beyond the edge, behind the fence or on a hedge, when the car comes within its next 0.75 seconds or there is no room beside the player. A player who runs after them pushes them along. A new kind of edge along a pavement needs its refuge in `getLotRefuge()`. `reset()` sends the nearest stroller to meet the player.
- Each person is up to 7 meshes. Those farther than `VISIBLE_DISTANCE` from what the camera looks at are not drawn, and arms cast no shadows, which keeps the town as fast as before without a graphics card.
- `getWayPoint()` in `src/town.js` tells the arrow over the car where to go next: along the street to the best cross street, along that to the street of the goal, and then to the gate. At a corner it does not change its mind for another one that is as good.
- When the next gate is not on the next lot, `planParty()` makes the celebration longer, and the camera flies over the roofs (`FLIGHT`).
- The layers of the ground are drawn last, the top one first (`renderOrder` in `src/street.js`), which saves work without a graphics card. Road markings cast no shadows.
- The fronts of the own houses are `MY_HOUSE_FRONTS` in `src/my-houses.js`, and never change. `visitMyHouse()` in `src/main.js` closes the curtain, checks the house, and opens either the house or the builder. `state.visiting` is true meanwhile.
- The flag stands at the house of `state.today`, which `openStreet()` renews. Leaving the challenge leads back to the street, also in front of a locked house.

# Pausing

`pause()` and `resume()` in `src/main.js` wrap `stop()` and `resume()`. Hiding the tab does not open the pause dialog. It releases held controls, and the browser stops calling the animation loop.
