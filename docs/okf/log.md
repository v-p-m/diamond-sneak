# Update log

## 2027-01-01

* **Update**: Phase 34: a [home](guides/change-outfits.md) in the town where the player changes clothes and paints the car, `src/home.js` and `src/place.js`. The **Outfits** button of the menu and the block of flats are gone.
* **Update**: The [car](gameplay/player-movement.md) keeps more of its speed in bends, also with a joystick.
* **Update**: Every [hint](interface/tutorial-and-hints.md) is shown only once, `src/hints.js` and the `seenHints` field of the save, with a × button and **Reset Hints** in the settings.
* **Update**: Phase 31: [townspeople](architecture/game-loop.md) who stroll, sit at the café and wave, `src/townspeople.js` and `src/stroll-paths.js`.
* **Update**: Phase 30: a [café and a park](architecture/game-loop.md) to walk into from the street, `src/town-places.js`.
* **Update**: Phase 33: a [bakery](levels/houses.md) to sneak into, number 16, with `shop` in the [level format](levels/level-format.md), `src/shop-furniture.js` and `src/shop-sign.js`.
* **Update**: Phase 29: [town buildings](architecture/game-loop.md) that nobody can enter, `src/town-buildings.js`.
* **Update**: Phase 28: a [town](architecture/game-loop.md) with a grid of streets instead of one road, `src/town.js`, with zebra crossings and traffic signs.
* **Update**: The [car](gameplay/player-movement.md) can drive on the pavements. The lamps stand against the hedge and the sign behind it, out of its way.
* **Update**: The [car](gameplay/player-movement.md) is steered along its own heading, with a brake and a reverse, instead of going where the player pushes. The camera no longer turns it, and swings back behind it, `rig.follow()` in `src/camera.js`.
* **Update**: A click [locks the mouse](interface/input.md) to the picture, `src/mouse-lock.js`, and the settings have a camera mode, `cameraMode`.

## 2026-12-31

* **Update**: The [car](gameplay/player-movement.md) steers with its front wheels and drives in curves, instead of turning on the spot.
* **Update**: Phase 27: a horn, [car colours](guides/change-outfits.md) that open with stars, a flag that starts the daily challenge, and a [side street](architecture/game-loop.md) to the player's own houses, `src/street-signs.js`. `onVisit` now gets an object, and `createCar()` a list of roads.
* **Update**: Phase 26: Play starts on the [street](architecture/game-loop.md), and the gate of the next house opens there, `src/street-gate.js` and `src/confetti.js`. The Drive a car button is gone.
* **Update**: Phase 25: a [street with a car](architecture/game-loop.md), `src/street-game.js`, `src/street.js`, `src/street-house.js` and `src/car.js`. `onVisit` tells `src/main.js` which house the player goes to.
* **Update**: The results dialog [fits on a phone](interface/ui-and-state.md) without scrolling.
* **Update**: The game picture [fills the whole screen](interface/ui-and-state.md) of a phone with a notch, and only the buttons keep clear of it.
* **Update**: Phase 24: a caught player is [thrown out into the yard](architecture/game-loop.md), `src/kick-out.js`, instead of seeing a dialog. The mode button is in the pause dialog, and `setMode()` works in the middle of a try.
* **Update**: Phase 23: the player starts in the yard and walks in and out through the [front door](gameplay/interactive-objects.md), `src/front-door.js`. `openDoor` replaces `escape`.
* **Update**: Phases 23 to 27 are planned in `docs/roadmap.md`: a front door to walk through, getting kicked out, and a car between the houses.
* **Update**: Phase 22: [house 15](levels/houses.md), two people on two storeys, who [take turns on the stairs](gameplay/homeowner-ai.md), `src/stairs-turns.js`.
* **Update**: Phase 21: [house 14](levels/houses.md), two people in a night house.
* **Update**: Phase 20: [houses 12 and 13](levels/houses.md), the neighbours and follow the leader.
* **Update**: Phase 19: two homeowners [make way for each other and chat](gameplay/homeowner-ai.md), `src/meetings.js`, `src/chat.js` and `src/speech-pictures.js`. House 10 has a new second round.
* **Update**: [Help with the last diamonds](interface/tutorial-and-hints.md): a hint and beams of light, `src/search-help.js`.
* **Update**: The settings dialog looks like the menu card, and has a button for the [update check](project/build-and-versioning.md).
* **Update**: On touch screens the actions are on a round yellow button in the [arc of the right thumb](interface/input.md), instead of the prompt.
* **Update**: The HUD, the prompt and the controls hint look like the menu card, with [keys](interface/ui-and-state.md) as `<kbd>`. A [hiding spot](gameplay/interactive-objects.md) with the player inside has an outline, `src/outline.js`, and peeking eyes, `src/peek.js`.
* **Update**: The sound, language and settings buttons of the menu are dark pills inside the card, `.menu-top`, on both sides of the diamond. A narrow card shows FI or EN from `data-short`.
* **Update**: Inline SVG [icons](interface/ui-and-state.md) in `src/icons.js` instead of emojis.
* **Update**: Built files keep [the same names](project/build-and-versioning.md), with a content hash in their addresses instead.
* **Update**: New look for the menu and all buttons in `src/style.css`. A button variant sets only `--face`, `--lip`, `--gloss` and `--depth`, and `.btn` does the pressing. The Nunito font is bundled from npm, with its license in `public/fonts/`.
* **Update**: Phones get a CSS [menu background](architecture/rendering.md) instead of the 3D scene, `src/viewport.js`, and a menu that fits on a phone on its side.
* **Update**: Phase 18: house 11 with [two storeys](gameplay/house-mechanics.md), `src/storeys.js`, `src/stairs.js` and `src/routes.js`.
* **Update**: Phase 17: `src/settings.js` and the `settings` field of the save, [game controllers](interface/input.md), and a new layout for the HUD and the touch controls.
* **Update**: Phase 16: the [house builder](levels/house-builder.md), the `myHouses` field of the save, and the house checks in `src/house-check.js`.
* **Update**: Phase 15: the daily challenge, `src/challenge.js`, and the `challenge` field of the save.
* **Update**: Phase 14: houses 8 to 10, `src/homeowners.js`, and tests that sneak through every house.

## 2026-12-30

* **Update**: Phase 13: `npm test`, with house checks, logic tests and a browser test.
* **Update**: Phase 12: outfits, music, the `look` field of the save, and the roadmap status.
* **Creation**: First version of the bundle, written from the source code at version 0.9.0. Start at the [architecture overview](architecture/overview.md) or the [guides](guides/index.md).
