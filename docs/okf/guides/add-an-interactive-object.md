---
type: Playbook
title: "Add an interactive object"
description: "The places to touch when adding something new that the player can use with E."
tags: [how-to, interactions]
generated: { by: "claude-code/claude-opus-5-6", at: "2026-12-30T18:56:30Z" }
sources:
  - { resource: "repository file src/interactions.js", last_modified: "2026-12-30T18:47:26Z" }
  - { resource: "repository file src/house.js", last_modified: "2026-12-30T18:47:26Z" }
  - { resource: "repository file src/highlight.js", last_modified: "2026-12-30T18:47:26Z" }
  - { resource: "repository file src/lights.js", last_modified: "2026-12-30T18:47:26Z" }
  - { resource: "repository file src/messes.js", last_modified: "2026-12-30T15:58:52Z" }
  - { resource: "repository file src/locks.js", last_modified: "2026-12-30T18:47:26Z" }
---

Read [interactive objects](../gameplay/interactive-objects.md) first. `src/lights.js` is the best small example to copy.

# Object interface

`house.js` and `interactions.js` expect:

| Member | Purpose |
| --- | --- |
| `bounds` | `Box3` for reach and highlight |
| `setHighlighted(active)` | Usually `createHighlight(...).setActive` |
| `reset()` | Back to the start of a try. Required, because houses are [reused](../architecture/game-loop.md). |
| `animate(delta)` | Each frame, including `highlight.animate(delta)` |

# Steps

1. Create the module in `src/` with a `createX()` factory.
2. In `buildHouse()` in `src/house.js`: build it from level data with a default for houses without it, add its models **and the highlight icon** to `group`, and return it.
3. In the same file, include it in `reset()`, `highlight()` and `animate()`.
4. If it stops the player, wrap it with `createSolid()` and add it to `visibleSolids`. That also makes it an obstacle for the homeowner, and a sight blocker if it is 1.4 m or taller.
5. If it is tall and stands at a wall, add it to `tallBounds` to keep windows and paintings away.
6. Add an option to `options()` in `src/interactions.js`.
7. Add the prompt text in [both languages](add-a-string.md), an icon in `DRAWINGS` in `src/highlight.js`, one for the touch button in `ACTION_ICONS` in `src/ui.js`, and a [sound](add-a-sound.md).
8. Document the level field in the comment in `src/levels.js` and in the [level format](../levels/level-format.md).

# If the homeowner should react

- Attract them: call `noise.make()`. `createInteractions()` does not receive `noise`; robots and tiles get it from `src/game.js`.
- Change what they see: follow `isDarkAt`, which `house.js` passes to `src/ai.js`.
- Give them a job: messes are polled through `needsCleaning`. A new job needs a new state in the [homeowner](../gameplay/homeowner-ai.md).

Objects that act by themselves, such as robots, are created, reset, updated and animated in `src/game.js` instead of `house.js`.
