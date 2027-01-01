---
type: Playbook
title: "Add a house"
description: "Steps to add a playable house to LEVELS, test it and keep existing saves valid."
tags: [how-to, levels]
generated: { by: "claude-code/claude-opus-5-6", at: "2026-12-30T18:56:30Z" }
sources:
  - { resource: "repository file src/levels.js", last_modified: "2026-12-30T18:47:26Z" }
  - { resource: "repository file src/house.js", last_modified: "2026-12-30T18:47:26Z" }
  - { resource: "repository file src/progress.js", last_modified: "2026-12-30T16:55:05Z" }
  - { resource: "repository file src/ui.js", last_modified: "2026-12-30T18:47:26Z" }
---

Fields and rules are in the [level format](../levels/level-format.md). The [existing houses](../levels/houses.md) are good starting points.

# Steps

1. Copy a similar house to the **end** of `LEVELS` in `src/levels.js`. Progress is stored by position, so do not insert or reorder.
2. Draw outer `walls`, then `floors`, then inner walls with gaps for doorways. Existing walls are 0.3 m thick, with outer ones just outside the floor.
3. Place `exit` in the +z wall and `spawn` about two metres in front of it.
4. Add hiding spots, furniture, blocks, messes and diamonds.
5. Add the `patrol`, keeping its view away from the spawn point.
6. Set `difficulty`, `targetSeconds`, `homeowner` and the colours.
7. For a new idea, add its data from [house mechanics](../gameplay/house-mechanics.md) and an `intro` with matching `hint-` texts in both languages.

The town has room for 15 houses. For one more, change a building or a `FREE` lot, which is kept for phase 30, to `HOUSE` in `STREETS` in `src/town.js`. Houses fill the lots in reading order, so a lot before the last house moves the later ones. A level with `shop` has a lot of its own and does not count.

The menu, unlocking, windows, paintings and yard need no changes. Players who finished the previous last house get the new one unlocked.

# Test

- Run `node --test test/houses.test.js`. Also run `node --test test/sneak-hard.test.js`, which sneaks through every house against the real homeowner. The first finds things out of reach, blocked routes, a homeowner who sees the spawn point, and missing texts. They cannot tell if the house is fun, so also play it:
- Open the game with `?debug`. The debug button completes each house and unlocks the next, until you reach yours. Accept storage to keep the unlocks.
- Watch a full patrol. A homeowner who stops early or skips a point has an unreachable waypoint.
- Make every mess and check that the homeowner reaches it.
- Play it in hard mode: the light must never touch the spawn point.
- Collect every diamond, on foot and by climbing, and escape. Then try again after being caught.
- If the door or the shadows look wrong, check the front wall and the size limit.

# Also update

`README.md` states the number of houses and describes special ones. The [houses](../levels/houses.md) table here needs a row.
