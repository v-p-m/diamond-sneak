---
type: Application System
title: "House builder"
description: "How players build houses of their own: the blueprint format, the way to a playable layout, and the checks before playing."
tags: [levels, builder, data]
generated: { by: "claude-code/claude-opus-5-6", at: "2026-12-31T12:00:00Z" }
sources:
  - { resource: "repository file src/blueprint.js" }
  - { resource: "repository file src/my-houses.js" }
  - { resource: "repository file src/builder-ui.js" }
  - { resource: "repository file src/house-check.js" }
  - { resource: "repository file src/main.js" }
---

# Modules

| Module | Task |
| --- | --- |
| `src/blueprint.js` | The data, the rules for changing it, and `createLayout()`. No page elements, no three.js. |
| `src/my-houses.js` | The three houses, drags, undo and the save. |
| `src/builder-ui.js` | The page: an SVG floor plan, tools and messages. |
| `src/house-check.js` | Finds out if a layout can be finished. The tests use it for `LEVELS` too. |

# Blueprint

The floor is 12 x 10 cells of 1.25 m. A cell number is `row * 12 + col`, from the back left corner.

```json
{ "walls": [6, 18], "pieces": [{ "type": "sofa", "col": 0, "row": 4, "turn": 1 }], "diamonds": [12], "route": [33, 81] }
```

`route` is the patrol of the homeowner, in order. The front door and the two cells in front of it are fixed. A blueprint is never changed in place: `useTool()` returns a new one, or the reason why not as the end of a `cannot-` text key.

This is a **save format**. Changing the size of the grid or the meaning of a number breaks the houses of players. `restoreBlueprint()` leaves out whatever breaks the rules.

# From blueprint to game

`createLayout()` makes the same kind of object as an entry of `LEVELS`, without `difficulty` and `targetSeconds`. See the [level format](level-format.md). Walls are 0.3 m thick, run through the middle of their cells, and join neighbours and the outer walls. The floor plan draws this layout, so it cannot differ from the 3D house.

# Playing

`playMyHouse()` in `src/main.js` runs `findMissing()`, then `checkHouse(layout, mode)`. A problem is `{ type, spots }`: the text is `problem-<type>`, and the spots are circled on the plan. `state.myHouse` is the number of the house while it is played, and null otherwise. Own houses give no stars, badges or unlocks.

The check shows that everything can be reached, that the homeowner can walk the route, and that nobody sees the start. It does not show that a player can get past the homeowner.

# Adding a piece

1. Add its size to `PIECES` in `src/blueprint.js`, and put it in the layout in `createLayout()`.
2. Draw it in `DRAWINGS` in `src/builder-ui.js`.
3. Add `tool-` and `tip-` texts in both languages, and `problem-` texts for new checks.
