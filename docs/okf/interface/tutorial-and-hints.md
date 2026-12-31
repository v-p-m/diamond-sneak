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

If a level had both fields, only the tutorial would show. Both disappear when the player has all the diamonds. A caught player sees one of the `hint-caught` texts instead, from the catch until they walk in again.

# In the yard

Only the steps with `outdoors: true` (`move` and `look`) run before the player walks in. After them, `hint-enter` tells to open the door. In other houses the first hint of the house shows in the yard for as long as the player stays there, or `hint-enter` if there is none.

# Tutorial steps

`STEPS` in `src/tutorial.js` runs in order: `move`, `look`, `diamonds`, `light`, `sneak`, `jump`, `hide`, `mess`. A step ends when the player has done the thing (`measure` reaches `goal`) or after `seconds`, so nobody gets stuck. Steps already done are skipped.

Progress is kept between tries, so a caught player does not read the same hints again. It is never saved, and starts over when the page reloads.

# Adding a step

1. Add an entry to `STEPS`. For something new to measure, add a counter to `done` and update it in `measure()`.
2. Pass any new facts to `tutorial.update()` in `src/game.js`.
3. Add `hint-<key>` in both languages, plus `hint-<key>-touch` and `hint-<key>-gamepad` if the controls differ. See [i18n](i18n.md).

# On the street

`src/street-game.js` shows `hint-car`, `hint-drive` and `hint-visit` until the player has driven, got out and gone to a house once. In front of the next house to finish, `hint-visit` comes before `hint-car`, so a new player walks straight in. `hint-next` shows while a gate opens, and after that to a player who already knows the car. Like the tutorial, they start over when the page reloads.

# Help with the last diamonds

`src/search-help.js` starts helping when one or two diamonds are left and none has been found for `SEARCH_SECONDS` (30). Time in a hiding spot does not count. Finding a diamond or a new try starts the wait again.

- `hint-search` shows until the next diamond is found, and goes before the tutorial and the other hints. If all the missing diamonds are on the other storey, it is `hint-search-up` or `hint-search-down`.
- `showBeams()` in `src/diamonds.js` draws a beam of light through the walls on every missing diamond on the storey of the player. Front walls hide some diamonds, because they only turn see-through when they block the view of the player.

# The reminder about the camera

On touch screens, the pill "Look: drag the picture" fades away after `CAMERA_HINT_SECONDS` (4) of a try, or for good when the player first drags, pinches or turns the camera. `cameraHint` in the status of `src/game.js` decides this. The longer reminder for the keyboard or a controller stays.
