---
type: Game System
title: "Vision and noise"
description: "How the homeowner sees and hears the player, and the rule that the pictures on the floor match the checks exactly."
tags: [gameplay, ai, vision, noise]
generated: { by: "claude-code/claude-opus-5-6", at: "2026-12-30T18:56:30Z" }
sources:
  - { resource: "repository file src/vision.js", last_modified: "2026-12-30T18:47:26Z" }
  - { resource: "repository file src/noise.js", last_modified: "2026-12-30T16:46:20Z" }
  - { resource: "repository file src/ai.js", last_modified: "2026-12-30T18:47:26Z" }
  - { resource: "repository file src/player.js", last_modified: "2026-12-30T18:16:34Z" }
  - { resource: "repository file src/squeaks.js", last_modified: "2026-12-30T16:55:05Z" }
  - { resource: "repository file src/robots.js", last_modified: "2026-12-30T18:47:26Z" }
  - { resource: "repository file src/lights.js", last_modified: "2026-12-30T18:47:26Z" }
---

**Design rule: the picture is the truth.** The cone and the ring on the floor use the same numbers as the checks, so children can trust what they see. Comments in `src/vision.js` and `src/noise.js` state this. If you change a range, change it where both use it.

# Vision

`createVision()` in `src/vision.js`: `RANGE` 4.5 m, `HALF_ANGLE` 32°.

- The check is flat, within one storey. Height does not matter, so climbing or jumping does not hide the player.
- Only the centre point of the player is tested.
- Solids whose `bounds` reach `BLOCKING_HEIGHT` (1.4 m) block sight: walls, doors, wardrobes, fridges and 1.5 m blocks. Tables, beds, sofas and counters do not.
- An open locked door no longer blocks.

`setReach(factor)` scales the cone. The factor is the mode's `reach` times the homeowner's eyesight, which eases to `DARK_REACH` (0.5) while the **homeowner** stands in a dark room. Where the player stands makes no difference.

The colour goes from blue (calm) through yellow (curious) to red (spotting the player).

# Noise

`createNoise()` in `src/noise.js` holds a single circular noise, always centred on the player. It passes through walls, and through the floor to the other storey.

| Source | Radius | Lasts |
| --- | --- | --- |
| Running | up to 3 m, by speed | one frame, repeated |
| Landing from a jump | 4.5 m | 0.3 s |
| [Squeaky tile](house-mechanics.md) | 5 m | 0.4 s |
| [Robot](house-mechanics.md) bumping into the player | 5 m | 0.4 s |
| Sneaking, or landing while sneaking | silent | |

- `make(radius, seconds)` ignores a noise that is quieter than the current one.
- The ring grows gradually, and hearing uses the visible radius. Sudden noises therefore need a duration, or the ring would fade before reaching full size.
- `reaches(position)` is the hearing test used by the [homeowner](homeowner-ai.md).

Noise is separate from sound effects. `playSound()` never alerts the homeowner, and `noise.make()` is silent for the person playing. A new noisy object usually needs both.
