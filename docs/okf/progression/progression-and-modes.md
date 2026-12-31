---
type: Application System
title: "Progression, stars and game modes"
description: "How houses unlock, how the three stars are awarded and kept, and where easy, normal and hard take effect."
tags: [progression, stars, modes]
generated: { by: "claude-code/claude-opus-5-6", at: "2026-12-30T18:56:30Z" }
sources:
  - { resource: "repository file src/progress.js", last_modified: "2026-12-30T16:55:05Z" }
  - { resource: "repository file src/main.js", last_modified: "2026-12-30T18:47:26Z" }
  - { resource: "repository file src/ai.js", last_modified: "2026-12-30T18:47:26Z" }
  - { resource: "repository file src/ui.js", last_modified: "2026-12-30T18:47:26Z" }
---

# Unlocking

Finishing a house unlocks the next, and its gate opens on the [street](../architecture/game-loop.md). `src/progress.js` keeps one number, `unlockedLevel`, and an array `bestStars`. Levels are numbered from 1 in the code and in the UI, so house `n` is `LEVELS[n - 1]`.

# Stars

`rateRun(level, { seconds, noticed })` returns the three goals:

| Goal | Earned when |
| --- | --- |
| `escape` | Always, for a finished try |
| `unseen` | The homeowner never saw the player, not even for one frame |
| `fast` | `seconds <= targetSeconds`, with seconds rounded down |

The menu shows the most stars from a **single** try. Stars from different tries are not combined. The same function feeds the pause dialog, which shows the stars that can still be earned.

The sum of the best stars, `getTotalStars()`, opens [hats and outfits](../guides/change-outfits.md).

# Daily challenge

`getChallenge(date)` in `src/challenge.js` turns the player's local calendar date into `{ day, level, twist }`. It needs no server. Houses come in shuffled rounds, and neither the house nor the twist repeats on two days in a row. Adding a house changes the order for every date.

`state.challenge` in `src/main.js` is null in a normal try. During a challenge, `completeLevel()` gives a badge instead of calling `progress.completeLevel()`, so stars and unlocked houses stay as they are. The house may be one that is still locked. A challenge belongs to the day it was started, also after midnight.

| Twist | What it changes |
| --- | --- |
| `running` | `src/game.js` always reads the sneak key as pressed |
| `lights` | `house.reset({ power: false })`: night, all lamps off, and `isDarkAt()` is true everywhere |
| `hiding` | `src/interactions.js` offers no hiding spots |
| `messes` | `src/interactions.js` offers no messes |

A house with `needsHiding: true` gets `running` instead of `hiding`. To add a twist, add it to `TWISTS`, give it a `twist-<name>` text and an icon in `TWIST_ICONS` in `src/ui.js`, and make sure that every house can still be finished.

# Restoring old saves

Call `restoreUnlockedLevel()` before `restoreBestStars()`, as `main.js` does. The second one also repairs older saves:

- Unlocked houses from before stars existed count as one star.
- When a new house is added after the last one, players who had finished that one get it unlocked.

# Modes

`easy`, `normal` and `hard` earn the same stars. A mode name appears in four places that must agree:

| Place | Purpose |
| --- | --- |
| `MODES` in `src/ai.js` | The rules, see [homeowner AI](../gameplay/homeowner-ai.md) |
| `MODES` in `src/main.js` | Order of the button, and validation of saved data |
| `MODE_ICONS` in `src/ui.js` | Icon |
| `mode-<name>` in `src/i18n.js` | Label |

The button is in the main menu, the house builder and the pause dialog, and a change works at once. In easy mode a caught player keeps the diamonds, but the clock goes on and `unseen` stays lost.

The mode is a player setting, separate from a level's `difficulty`, which is only a label.
