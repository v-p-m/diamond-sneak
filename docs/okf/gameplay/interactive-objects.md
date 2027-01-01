---
type: Game System
title: "Interactive objects: diamonds, hiding and messes"
description: "How the E key chooses an object, and how diamonds, hiding spots, messes and the exit behave."
tags: [gameplay, interactions]
generated: { by: "claude-code/claude-opus-5-6", at: "2026-12-30T18:56:30Z" }
sources:
  - { resource: "repository file src/interactions.js", last_modified: "2026-12-30T18:47:26Z" }
  - { resource: "repository file src/highlight.js", last_modified: "2026-12-30T18:47:26Z" }
  - { resource: "repository file src/diamonds.js", last_modified: "2026-12-30T15:58:52Z" }
  - { resource: "repository file src/hiding.js", last_modified: "2026-12-30T15:58:52Z" }
  - { resource: "repository file src/messes.js", last_modified: "2026-12-30T15:58:52Z" }
  - { resource: "repository file src/house.js", last_modified: "2026-12-30T18:47:26Z" }
---

# Choosing what E does

`createInteractions()` in `src/interactions.js` lists every possible action in the generator `options()`. `current()` returns the nearest one within `REACH` (1.1 m, from the player's centre to the closest side of the object). House walls block reach; furniture does not.

An option is `{ key, bounds, run, target }`:

- `key` is a text key in [i18n](../interface/i18n.md), shown as the prompt.
- `run` performs the action. `null` makes the prompt a message only, such as `needKey` or `needDiamonds`.
- `target` is the object to highlight. `createHighlight()` in `src/highlight.js` makes it pulse and shows an icon from `DRAWINGS`.

A hidden player can only leave. The prompt is also a button, so touch players use the same path through `game.interact()`.

To add a new kind, follow [add an interactive object](../guides/add-an-interactive-object.md).

# Diamonds

Picked up by touching, without E. A diamond floats 0.6 m above its `y`, and must be within 0.6 m sideways and between the player's feet and head. That is why one on a 1.5 m block cannot be taken from the floor. When the last is found, the door sound plays and the front door opens.

# Hiding spots

Any furniture type can be a hiding spot, and wardrobes, beds and sofas are used, with bread cupboards and flour bins in the bakery. While hidden, the player cannot be seen or touched, and the clock keeps running. There is no limit on time spent inside.

While the player is inside, `src/hiding.js` shows three things: the bouncing arrow, a golden outline (`src/outline.js`) and the blinking eyes of the player (`src/peek.js`). The outline and the eyes show through walls.

- The outline is made of bigger copies of the boxes, and the stencil buffer cuts out the furniture itself. It only works for models from `mergeBlocks()` that contain nothing but boxes, and in a renderer with `stencil: true`.
- New furniture that can be a hiding spot needs `peek`, the place of the eyes, in its `userData` in `src/furniture.js`.

# Messes

`KINDS` in `src/messes.js` has `juice`, `books` and `flour`. Each works once per try:

1. `makeMess()` hides the tidy model, shows the messy one at `spill`, and frees the space it filled.
2. `needsCleaning` becomes true, which the [homeowner](homeowner-ai.md) polls. Distance does not matter: a mess is noticed anywhere in the house.
3. `clean(progress)` shrinks the mess until it is gone. It cannot be made again before `reset()`.

The kind name doubles as the sound name in [audio](../interface/audio.md).

# Exit

`createFrontDoor()` in `src/front-door.js` makes the door, and `cutDoorway()` the gap in the wall of the layout.

- In the yard, `current({ outdoors: true })` offers only `openDoor`. The leaf swings into the house, away from the player.
- `isInside()` is true 1.6 m from the door, where the leaf can shut without touching the player. `src/game.js` then shuts it and starts the house.
- Until every diamond is found, the door says `needDiamonds`. After that it opens by itself, and `isOutside()` ends the level through `onEscape`.
- An open door has an empty `box` and `isOpen`, so the player and the light of the homeowner pass. The homeowner never walks out: path finding still treats it as a wall.
