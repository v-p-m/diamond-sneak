---
type: Game System
title: "Homeowner AI"
description: "The state machine, priorities, path finding and mode-dependent rules of the homeowner."
tags: [gameplay, ai, homeowner]
generated: { by: "claude-code/claude-opus-5-6", at: "2026-12-30T18:56:30Z" }
sources:
  - { resource: "repository file src/ai.js", last_modified: "2026-12-30T18:47:26Z" }
  - { resource: "repository file src/floorplan.js", last_modified: "2026-12-29T05:01:11Z" }
  - { resource: "repository file src/signs.js", last_modified: "2026-12-29T05:01:11Z" }
---

`createHomeowner()` in `src/ai.js` runs a small state machine for one person. What the homeowner can perceive is described in [vision and noise](vision-and-noise.md).

# States

| Reason | Sequence |
| --- | --- |
| Normal round | `patrol` → `look` (2 s, left and right) → next waypoint |
| Mess | `alert` (1 s) → `hurry` → `clean` → `patrol` |
| Noise, or a glimpse in hard mode | `wonder` (0.7 s) → `alert` (1 s) → `approach` → `search` (2.5 s) → `patrol` |

`wonder` exists to give the player a moment to get away before the homeowner turns round.

# Priorities

1. A mess that needs cleaning wins over everything and interrupts any state. `cleanUp()` starts it.
2. While `mess` is set, noises and glimpses are ignored.
3. Otherwise a noise starts an investigation, or redirects one when it has moved more than `NOISE_MOVED_DISTANCE` (0.7 m).

# One or two people

`createHomeowners()` in `src/homeowners.js` is what the game loop uses, also in a house with one homeowner. It creates one `createHomeowner()` for each entry of `house.homeowners`, and decides who does what:

- **Mess:** the nearest person without a mess cleans it. If everybody is busy, it waits.
- **Noise:** only the nearest person who hears it, and has no mess, reacts.
- **Glimpse** (hard mode): everybody acts on what they see themselves.
- **Meeting:** people closer than `PERSONAL_SPACE` (0.9 m) step aside, unless a wall or furniture is in the way. In a narrow doorway they may overlap for a moment.
- **Catching:** either one can catch the player. Only the one who did points at the player.

# Being caught

`update()` returns `true` in two independent cases:

- `notice` reaches 1. It fills while the player is in sight and drains over `FORGET_SECONDS` (1.2).
- The homeowner is within `TOUCH_DISTANCE` (0.7 m) and the player is below `PLAYER_JUMP_CLEARANCE` (1.7 m).

Sight is switched off during `clean`, so the player can slip past. Touching still catches.

`hasNoticed` turns true on the first frame in sight, even without being caught, and costs the "unseen" [star](../progression/progression-and-modes.md).

# Modes

`MODES` in `src/ai.js` is the only place where a mode changes gameplay:

| Mode | `speed` | `notice` | `reach` | `cleanSeconds` | `followsGlimpses` |
| --- | --- | --- | --- | --- | --- |
| `easy` | 0.7 | 2 | 1 | 9 | no |
| `normal` | 1 | 1 | 1 | 9 | no |
| `hard` | 1.3 | 0.75 | 1.28 | 6 | yes |

`speed` also multiplies `HURRY_SPEED` (2.4 m/s). `notice` multiplies the time before being caught: 0.45 s walking, 1 s sneaking.

# Path finding

`createRouteFinder()` in `src/routes.js` has one path finder for each storey, see [two storeys](house-mechanics.md). `createPathFinder()` in `src/floorplan.js` runs a breadth-first search over a 0.25 m grid, then cuts corners where the line is clear. The grid is built once per storey from its solids, grown by `BODY_RADIUS` (0.4 m).

- **An unreachable waypoint fails silently.** `findPath()` returns an empty path, and the homeowner stops and looks around as if they had arrived.
- Locked doors are left out: the homeowner has a key and walks through them, even while they are closed. A noise in a locked room can bring them in.
- Robots are not obstacles here. They wait for the homeowner instead.

# Signs and sounds

`src/signs.js` draws `?`, `!` and the cleaning timer above the head, visible through walls. Footsteps and scrubbing get louder within `HEARING_DISTANCE` (11 m), so players can hear the homeowner coming.
