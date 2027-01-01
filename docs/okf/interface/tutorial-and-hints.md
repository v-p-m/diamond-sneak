---
type: Application System
title: "Tutorial and house hints"
description: "How every hint is shown only once, and where the hints come from: the street, the tutorial of house 1 and the intro hints of later houses."
tags: [tutorial, ui]
generated: { by: "claude-code/claude-opus-5-6", at: "2026-12-30T18:56:30Z" }
sources:
  - { resource: "repository file src/hints.js", last_modified: "2027-01-01T00:00:00Z" }
  - { resource: "repository file src/tutorial.js", last_modified: "2026-12-30T18:47:26Z" }
  - { resource: "repository file src/game.js", last_modified: "2026-12-30T18:47:26Z" }
  - { resource: "repository file src/ui.js", last_modified: "2026-12-30T18:47:26Z" }
  - { resource: "repository file src/i18n.js", last_modified: "2026-12-30T18:47:26Z" }
---

# Shown once

`src/game.js` and `src/street-game.js` only list the hints that are useful now. The box from `createHintBox()` in `src/hints.js` decides what the player sees:

- It shows the first useful hint that is not in `seenHints`, and adds it there at once. `main.js` then saves the game, if the player has accepted. Otherwise the hints are remembered until the page is closed.
- A hint goes away after `HINT_SECONDS` (5) of playing, or with the × button. If it is no longer useful, it only stays for `SHORTEST_SECONDS` (1.5).
- After a hint that ran out or was closed, the next one waits for `GAP_SECONDS` (1).
- **Reset Hints** in the settings empties `seenHints`. `resetHints()` in `src/game.js` also forgets what the player has done, so that the hints start from the beginning.

The `hint-caught` and `twist-` texts use the same box, but are not hints: they tell what happened or what the rule is today. They are never in `seenHints`, and come once a try.

# In a house

`getHints()` in `src/game.js` lists them in this order:

1. After a catch, only the `hint-caught` text, until the player walks in again.
2. With all the diamonds, only `hint-escape`.
3. The help with the last diamonds, see below.
4. The twist of a [daily challenge](../progression/progression-and-modes.md).
5. The tutorial, in a level with `tutorial: true` (house 1) and no twist.
6. `hint-<intro>`, in a level with `intro: '<name>'`.
7. `hint-enter`, in the yard.

# Tutorial steps

`STEPS` in `src/tutorial.js`, in order: `move`, `look`, `diamonds`, `light`, `sneak`, `jump`, `hide`, `mess`. In the yard only the steps with `outdoors: true` (`move` and `look`) come. A step that the player has already done (`measure` reaches `goal`) is left out.

# Adding a step

1. Add an entry to `STEPS`. For something new to measure, add a counter to `NOTHING_DONE` and update it in `update()`.
2. Pass any new facts to `tutorial.update()` in `src/game.js`.
3. Add `hint-<key>` in both languages, plus `hint-<key>-touch` and `hint-<key>-gamepad` if the controls differ. See [i18n](i18n.md).

The key is what players have saved as seen. A new key shows a hint again to everybody.

# On the street

`src/street-game.js` suggests `hint-car`, `hint-drive` and `hint-visit` until the player has driven, got out and gone to a house. In front of the next house to finish, `hint-visit` comes before `hint-car`, so a new player walks straight in. `hint-next` comes while a gate opens, and after that to a player who already knows the car. `hint-home` tells about the home to a player who drives again after getting out once.

# Help with the last diamonds

`src/search-help.js` starts helping when one or two diamonds are left and none has been found for `SEARCH_SECONDS` (30). Time in a hiding spot does not count. Finding a diamond or a new try starts the wait again.

- `hint-search` tells to look for the beam of light. If all the missing diamonds are on the other storey, it is `hint-search-up` or `hint-search-down`. Each of the three is shown once, like all hints.
- `showBeams()` in `src/diamonds.js` draws a beam of light through the walls on every missing diamond on the storey of the player, every time. Front walls hide some diamonds, because they only turn see-through when they block the view of the player.

# The reminder about the camera

On touch screens, the pill "Look: drag the picture" fades away after `CAMERA_HINT_SECONDS` (4) of a try, or for good when the player first drags, pinches or turns the camera. `cameraHint` in the status of `src/game.js` decides this. The longer reminder for the keyboard or a controller stays.
