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
| Meeting somebody | `patrol` or `look` → `chat` (`CHAT_SECONDS`, 5.2 s) → `patrol` |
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
- **Meeting:** see below.
- **Catching:** either one can catch the player. Only the one who did points at the player.

# Meeting and chatting

- **Distance:** `walk()` in `src/ai.js` never takes a step that brings two people closer than `KEEP_DISTANCE` (0.85 m), except on the stairs. That alone would leave them stuck face to face.
- **Making way:** `src/meetings.js` looks 1.2 s ahead. If two people would collide, or one has just been stopped by the other, one walks around the other who stands still, or steps aside until the way is free. The less urgent one steps aside (round, then noise, then mess), or the one with the shorter way to a free place. After 5 s of waiting they change roles.
- **Stepping aside** is not a state: `aside` in `src/ai.js` pauses the current one until `goOn()`. Entering any state clears it.
- **Stairs:** `src/stairs-turns.js` gives one person at a time the turn, from 2.6 m before the stairs until they have left the other end. They start only when nobody stands at the other end. Anybody else who wants the stairs waits 1.8 m away, and steps aside when they stand where the other one arrives.
- **Chat:** starts within `CHAT_DISTANCE` (2.2 m) with nothing between them, when both are on their round, and at least `CHAT_PAUSE_SECONDS` (25) after the last one. A mess, a noise or seeing the player ends it for both. They still see what is in their light.
- **Nothing is random** in how they move, because the sneaking tests play the same round twice. Only the sound of the gibberish varies.
- **Speech:** `src/chat.js` takes turns, plays `babble` in the voice of the speaker, and picks a picture from `src/speech-pictures.js`. The voices are in `src/homeowners.js`.

# Being caught

`update()` returns `true` in two independent cases:

- `notice` reaches 1. It fills while the player is in sight and drains over `FORGET_SECONDS` (1.2).
- The homeowner is within `TOUCH_DISTANCE` (0.7 m) and the player is below `PLAYER_JUMP_CLEARANCE` (1.7 m).

Sight is switched off during `clean`, so the player can slip past. Touching still catches.

`hasNoticed` turns true on the first frame in sight, even without being caught, and costs the "unseen" [star](../progression/progression-and-modes.md).

What happens next is in the [game loop](../architecture/game-loop.md).

# Modes

`MODES` in `src/ai.js` has what a mode changes in the homeowners:

| Mode | `speed` | `notice` | `reach` | `cleanSeconds` | `followsGlimpses` |
| --- | --- | --- | --- | --- | --- |
| `easy` | 0.7 | 2 | 1 | 9 | no |
| `normal` | 1 | 1 | 1 | 9 | no |
| `hard` | 1.3 | 0.75 | 1.28 | 6 | yes |

In easy mode a caught player also keeps diamonds, see `getLoot()` in `src/kick-out.js`.

`speed` also multiplies `HURRY_SPEED` (2.4 m/s). `notice` multiplies the time before being caught: 0.45 s walking, 1 s sneaking.

# Path finding

`createRouteFinder()` in `src/routes.js` has one path finder for each storey, see [two storeys](house-mechanics.md). `createPathFinder()` in `src/floorplan.js` runs a breadth-first search over a 0.25 m grid, then cuts corners where the line is clear. The grid is built once per storey from its solids, grown by `BODY_RADIUS` (0.4 m).

- **An unreachable waypoint fails silently.** `findPath()` returns an empty path, and the homeowner stops and looks around as if they had arrived.
- Locked doors are left out: the homeowner has a key and walks through them, even while they are closed. A noise in a locked room can bring them in.
- Robots are not obstacles here. They wait for the homeowner instead.

# Signs and sounds

`src/signs.js` draws `?`, `!` and the cleaning timer above the head, visible through walls. Footsteps and scrubbing get louder within `HEARING_DISTANCE` (11 m), so players can hear the homeowner coming.
