---
type: Game System
title: "House mechanics: locks, robots, lights and squeaky floors"
description: "The optional mechanics that make houses 4 to 10 special, and the rules a level must follow for each."
tags: [gameplay, levels, mechanics]
generated: { by: "claude-code/claude-opus-5-6", at: "2026-12-30T18:56:30Z" }
sources:
  - { resource: "repository file src/locks.js", last_modified: "2026-12-30T18:47:26Z" }
  - { resource: "repository file src/robots.js", last_modified: "2026-12-30T18:47:26Z" }
  - { resource: "repository file src/lights.js", last_modified: "2026-12-30T18:47:26Z" }
  - { resource: "repository file src/squeaks.js", last_modified: "2026-12-30T16:55:05Z" }
  - { resource: "repository file src/house.js", last_modified: "2026-12-30T18:47:26Z" }
  - { resource: "repository file src/ai.js", last_modified: "2026-12-30T18:47:26Z" }
  - { resource: "repository file src/levels.js", last_modified: "2026-12-30T18:47:26Z" }
---

Each mechanic is optional and switched on by data in a [level](../levels/level-format.md). They can be combined, as in houses 8 and 9.

# Locked room (`lock`)

A key on the floor and one locked door. The key is taken by walking within 0.75 m; the door then offers `unlock`. The HUD shows a key symbol only in houses with a lock, because `hasKey` is `null` elsewhere.

- The gap in the wall must be 1.5 m wide (`DOOR_WIDTH`), and the door opens towards its back.
- Keep the patrol out of the room. The homeowner can still enter after a noise, because path finding ignores locked doors.
- A house can have only one lock.

# Robot vacuums (`robots`)

A robot drives a closed `route` in straight lines and turns on the spot. On touching the player it beeps for 1.1 s, makes a [noise](vision-and-noise.md) and reverses direction.

- **Robots do not check for collisions.** A route through a table drives through the table. Keep 0.4 m free on both sides.
- They wait while the homeowner is within 1 m.
- Jumping over them, or hiding, avoids the bump.

# Room lights (`lightSwitch` on a floor, and `night`)

These are two separate settings:

- `night: true` changes only the sky and the overall lighting.
- `lightSwitch: { x, z, turn }` on an entry of `floors` creates a lamp and a switch for that floor area.

Switching off a light halves the homeowner's sight while the homeowner stands in that room. Lights can be switched off but not on again during a try, and the homeowner never turns them on.

The room is the floor rectangle, so a room made of two `floors` entries would need two switches. Walls keep decorations away from switches automatically.

# Squeaky tiles (`squeakyTiles`)

One-metre tiles that make a noise when stepped on, also when sneaking. Only the player triggers them.

- Being in the air (`y > 0`) avoids them, so a row one tile deep can be jumped.
- Each new tile squeaks again. Standing still does not.
- Tile edges count as part of the tile, so there is no silent gap between two.

# Two homeowners (`secondHomeowner`)

One more person like `homeowner`, with a `patrol` of their own. How they share the work is in [homeowner AI](homeowner-ai.md).

- Keep the two rounds mostly apart, so that some part of the house is always empty.
- Neither may see the spawn point. The house checks cover both.
- Give them different `clothes` and `hat` colours.
