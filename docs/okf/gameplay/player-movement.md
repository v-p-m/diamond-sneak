---
type: Game System
title: "Player movement, camera and physics"
description: "Movement speeds, jumping, collision boxes and camera behaviour, with the limits they set for level design."
tags: [gameplay, player, camera, physics]
generated: { by: "claude-code/claude-opus-5-6", at: "2026-12-30T18:56:30Z" }
sources:
  - { resource: "repository file src/player.js", last_modified: "2026-12-30T18:16:34Z" }
  - { resource: "repository file src/physics.js", last_modified: "2026-12-28T19:42:50Z" }
  - { resource: "repository file src/camera.js", last_modified: "2026-12-30T18:16:34Z" }
  - { resource: "repository file src/house.js", last_modified: "2026-12-30T18:47:26Z" }
  - { resource: "repository file src/furniture.js", last_modified: "2026-12-30T15:58:52Z" }
---

# Movement

Constants in `src/player.js`:

| Constant | Value | Effect |
| --- | --- | --- |
| `WALK_SPEED` | 4.5 m/s | Normal speed, faster than the homeowner in every mode |
| `SNEAK_SPEED` | 2 m/s | Silent, and gives more time before being caught |
| `JUMP_SPEED`, `GRAVITY` | 7, 20 | Peak of about 1.2 m (calculated: 7² / (2 × 20)) |
| `SIZE` | 0.7 x 1.75 m | Collision box |

Movement is relative to the camera yaw. A half-pushed joystick gives a slower walk, and is silent when it is no faster than sneaking. Animation and noise use the distance really covered, so running against a wall makes no sound.

Jump height is why climbing works in two steps: the houses use a 0.8 m block next to a 1.5 m block. The top one cannot be reached from the floor.

# The car

`src/car.js` uses the same push as the player on foot, from `getPushDirection()` in `src/physics.js`: the car turns towards it and drives, up to `MAX_SPEED` (11 m/s). The front wheels turn first, up to `MOST_STEERING`, and the car follows them in a curve, so it never turns on the spot. A U-turn goes round on the roomier side of the road. It is only kept inside a list of rectangles, the roads, so keep anything solid out of there. The whole car has to fit inside one of them, so they overlap where roads meet. The jump control sounds the horn, once for each press. A fast hit bounces, and within `EDGE_DISTANCE` (1.2 m) of an edge the push against it fades away, which makes the car turn along the road. `player.ride()` seats the player, and `player.spawn()` ends it.

# Collision

`moveWithCollisions()` in `src/physics.js` moves one axis at a time against axis-aligned boxes, which makes the player slide along walls. There are no rotated colliders, which is why `turn` in level data counts quarter turns.

A solid only stops a move that enters it, with a small tolerance for rounding. It never pushes out a player who already overlaps it: with the infinitely high walls below, that could send the player and the camera to an infinite height, which leaves only the sky on screen.

A **solid**, made by `createSolid()` in `src/house.js`, has two boxes:

| Box | Used for |
| --- | --- |
| `box` | Stopping the player |
| `bounds` | Everything else: sight, homeowner path finding, reach, camera fading |

They differ on purpose:

- Beds and sofas set `userData.standHeight`, so the player stands on the mattress and not level with the headboard.
- `makeUnclimbable()` gives walls and doors an infinitely high `box`, or one up to the ceiling below a second storey.
- An opened door or a used mess empties its `box` with `makeEmpty()`, which never overlaps the player. `reset()` restores it.

# Hidden state

`player.hidden` is simply "the model is invisible". A hidden player keeps the position from which they climbed in, and is neither moved, seen nor touched. See [interactive objects](interactive-objects.md).

# Camera

`createCameraRig()` in `src/camera.js` orbits the player: drag or move a [locked mouse](../interface/input.md) to turn, wheel or pinch to zoom (3.5 to 12 m). Upright phones get a wider view. `reset()` returns to yaw 0, looking towards -z. The player also spawns facing -z, which is why every front door belongs in the +z wall. Objects between camera and player [fade](../architecture/rendering.md).
