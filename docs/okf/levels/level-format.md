---
type: Data Format
title: "Level definition format"
description: "Every field of an entry in LEVELS in src/levels.js, with units, defaults and the rules for a fair house."
tags: [levels, data, reference]
generated: { by: "claude-code/claude-opus-5-6", at: "2026-12-30T18:56:30Z" }
sources:
  - { resource: "repository file src/levels.js", last_modified: "2026-12-30T18:47:26Z" }
  - { resource: "repository file src/house.js", last_modified: "2026-12-30T18:47:26Z" }
  - { resource: "repository file src/furniture.js", last_modified: "2026-12-30T15:58:52Z" }
  - { resource: "repository file src/messes.js", last_modified: "2026-12-30T15:58:52Z" }
  - { resource: "repository file src/ui.js", last_modified: "2026-12-30T18:47:26Z" }
  - { resource: "repository file src/game.js", last_modified: "2026-12-30T18:47:26Z" }
---

A house is one plain object in the `LEVELS` array in `src/levels.js`. `buildHouse()` in `src/house.js` turns it into 3D. The comment at the top of `src/levels.js` is the original statement of the rules. For the steps, see [add a house](../guides/add-a-house.md).

**Units:** metres. `x` and `z` are the centre of a piece, `w` its size along x and `d` along z. `turn` counts quarter turns: 0 faces +z, 1 faces +x, 2 faces -z, 3 faces -x. Colours are numbers such as `0xffd9a0`.

# Schema

Required fields. The arrays may be empty unless noted, but must exist.

| Field | Shape | Notes |
| --- | --- | --- |
| `difficulty` | 1 to 3 | Label and house picture in the menu only. Does not change the game. |
| `targetSeconds` | number | Time for the "fast" star. |
| `ground`, `wallColor` | colour | The wall colour also colours the menu icon. |
| `homeowner` | `{ patrolSpeed, clothes, hat }` | Speed in m/s before the mode multiplier. `hat` is also the roof colour in the menu icon. |
| `spawn` | `{ x, z }` | Inside, straight in front of the front door. The player walks in here from the yard. |
| `floors` | `{ x, z, w, d, colors: [a, b], lightSwitch?, tileSize? }` | The menu shows the number of entries as "rooms", hallways included. |
| `rugs` | `{ x, z, w, d, color }` | Decoration only. |
| `walls` | `{ x, z, w, d }` | At least the outer walls: they define the house area, the yard and the path grid. Doorways are gaps. |
| `blocks` | `{ x, z, w, h, d, color }` | Solid boxes: steps, counters, fridges. |
| `exit` | `{ x, z, turn: 2 }` | The front door, in the +z wall. The gap in the wall is made automatically. |
| `furniture` | `{ type, x, z, turn? }` | A key of `MODELS` in `src/furniture.js`. |
| `hidingSpots` | same as `furniture` | Existing houses use `wardrobe`, `bed` and `sofa`, and the bakery also `breadCupboard` and `flourBin` of `src/shop-furniture.js`. |
| `messes` | `{ type: 'juice', 'books' or 'flour', x, y, z, spill: { x, z } }` | `y` is the table top (0.8). `spill` must be reachable floor. |
| `patrol` | `[{ x, z }, ...]` | A loop. At least one point; the homeowner starts at the first. |
| `diamonds` | `{ x, z, y? }` | `y` is the height of the surface below, default 0. At least one, or the exit is open from the start. |

Optional fields, explained in [house mechanics](../gameplay/house-mechanics.md) and [hints](../interface/tutorial-and-hints.md):

| Field | Shape |
| --- | --- |
| `squeakyTiles` | `[{ x, z }]` |
| `lock` | `{ key: { x, z }, door: { x, z, turn? } }` |
| `robots` | `[{ speed, route: [{ x, z }, ...] }]` |
| `night` | `true` |
| `secondHomeowner` | `{ patrolSpeed, clothes, hat, patrol }`, one more person with a round of their own |
| `shop` | `'bakery'` for a shop instead of a home. It picks the lot in `shopLots` of `src/town.js`, the name and the icon in the menu, the prompt at the gate and the sign over the door. Its `homeowner` has `isBaker: true` for the clothes of a clerk |
| `upstairs` | `{ floors, rugs, walls, blocks, furniture, hidingSpots, messes, diamonds }`, a second storey inside the same outer walls. Heights are measured from its floor |
| `stairs` | `{ x, z, turn? }`, needed with `upstairs`. The middle of a 1.4 x 3.8 m area; the lowest step faces `turn` |
| `storey` in a `patrol` point | `1` for upstairs |
| `needsHiding` | `true` if the house is too hard without its hiding spots. The daily challenge then never closes them |
| `tutorial` | `true` |
| `intro` | name of a `hint-` text, without the prefix |

# Rules for a fair house

From the comment in `src/levels.js`. `npm test` checks the first three, and that everything can be reached (`src/house-check.js`). It also sneaks through the house in every mode (`test/helpers/sneak-through.js`). Judge the target time by playing:

- The patrol never looks at the spawn point, also in hard mode, where the light reaches 5.8 m.
- The front door is in the +z wall with the spawn in front of it.
- Up to 20 x 14 m, to keep shadows sharp.
- `targetSeconds` is about five times a perfect run without hiding.
- Squeaky tiles leave a way around, or form a row one tile deep.

# Pitfalls

- Waypoints, `spill` points and doorways must leave room for the homeowner, who is 0.8 m wide. An unreachable point gives no error, see [homeowner AI](../gameplay/homeowner-ai.md).
- Things lower than 1.4 m do not block sight.
- Order is identity: progress is stored by position in the array, see [storage](../progression/storage-and-consent.md).
