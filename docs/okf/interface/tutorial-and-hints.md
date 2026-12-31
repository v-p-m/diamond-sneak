---
type: Application System
title: "Tutorial and house hints"
description: "The two hint systems: the step-by-step tutorial of house 1 and the single intro hint of later houses."
tags: [tutorial, ui]
generated: { by: "claude-code/claude-opus-5-6", at: "2026-12-30T18:56:30Z" }
sources:
  - { resource: "repository file src/tutorial.js", last_modified: "2026-12-30T18:47:26Z" }
  - { resource: "repository file src/game.js", last_modified: "2026-12-30T18:47:26Z" }
  - { resource: "repository file src/ui.js", last_modified: "2026-12-30T18:47:26Z" }
  - { resource: "repository file src/i18n.js", last_modified: "2026-12-30T18:47:26Z" }
---

| | Tutorial | Intro hint |
| --- | --- | --- |
| Level field | `tutorial: true` | `intro: '<name>'` |
| Used in | House 1 | Houses 5, 6 and 7 |
| Code | `src/tutorial.js` | `currentHint()` in `src/game.js` |
| Shown | Eight steps, one at a time | First `INTRO_SECONDS` (9) of every try |

In a [daily challenge](../progression/progression-and-modes.md), the text of the twist comes first, the intro hint after it, and the tutorial is off.

If a level had both fields, only the tutorial would show. Both disappear when the player is caught or has all the diamonds.

# Tutorial steps

`STEPS` in `src/tutorial.js` runs in order: `move`, `look`, `diamonds`, `light`, `sneak`, `jump`, `hide`, `mess`. A step ends when the player has done the thing (`measure` reaches `goal`) or after `seconds`, so nobody gets stuck. Steps already done are skipped.

Progress is kept between tries, so a caught player does not read the same hints again. It is never saved, and starts over when the page reloads.

# Adding a step

1. Add an entry to `STEPS`. For something new to measure, add a counter to `done` and update it in `measure()`.
2. Pass any new facts to `tutorial.update()` in `src/game.js`.
3. Add `hint-<key>` in both languages, plus `hint-<key>-touch` and `hint-<key>-gamepad` if the controls differ. See [i18n](i18n.md).

# The reminder about the camera

On touch screens, the pill "Look: drag the picture" fades away after `CAMERA_HINT_SECONDS` (4) of a try, or for good when the player first drags, pinches or turns the camera. `cameraHint` in the status of `src/game.js` decides this. The longer reminder for the keyboard or a controller stays.
