---
type: Playbook
title: "Change or add outfits"
description: "How hats and outfits are defined, unlocked, worn and drawn, and how to add one."
tags: [how-to, outfits, characters]
generated: { by: "claude-code/claude-opus-5-6", at: "2026-12-30T18:56:30Z" }
sources:
  - { resource: "repository file src/outfits.js", last_modified: "2026-12-30T15:58:52Z" }
  - { resource: "repository file src/wardrobe.js", last_modified: "2026-12-30" }
  - { resource: "repository file src/character.js", last_modified: "2026-12-30T15:58:52Z" }
  - { resource: "repository file src/player.js", last_modified: "2026-12-30T18:16:34Z" }
  - { resource: "repository file src/ai.js", last_modified: "2026-12-30T18:47:26Z" }
  - { resource: "repository file src/menu-scene.js", last_modified: "2026-12-30T18:16:34Z" }
  - { resource: "repository file src/levels.js", last_modified: "2026-12-30T18:47:26Z" }
---

The player wears one hat and one outfit and has one colour for the car, which all open with stars. The homeowner has one fixed outfit.

# How it works

| Part | Where |
| --- | --- |
| Items, their star prices and what is worn | `WARDROBE` and the functions in `src/wardrobe.js` |
| Blocks and body colours | `HATS` and `OUTFITS` in `src/outfits.js`, with the same ids |
| Names | `hat-<id>` and `outfit-<id>` in `src/i18n.js` |
| What one dialog shows | `WARDROBE_ROOMS` in `src/wardrobe.js`: `clothes` at the wardrobe, `car` at the paint pots |
| Where the dialogs open | `spots` of `src/home.js`, the player's own home in the town |
| Dialog buttons | `renderOutfits()` in `src/ui.js` |
| Turning picture in the dialog | `src/wardrobe-scene.js` |

Prices are compared with `getTotalStars()` in `src/progress.js`, the sum of the best stars of every house. The highest price must not exceed `MAX_STARS`.

`createCharacter()` calls `dress(model)` once with the joints. Positions are relative to the joint, the front is +z, and clothes follow the joint's animation. After dressing, plain blocks are [merged](../architecture/rendering.md) into the body, so clothes cannot be changed on a finished character. `setLook()` in `createPlayerModel()` therefore builds a new character inside the same `root`, and frees the old one. Code may keep a reference to `root`, but not to the joints of the player.

The menu has no button for this. E at a spot of the home makes `street.update()` return `{ room }`, and `openWardrobe()` in `src/main.js` stops the game and opens the dialog with that room, `state.room`. Closing it goes on with the game.

`main.js` passes the look to `game.start()`, `game.setLook()` while the dialog is open, the menu scene and the dialog picture.

# Add a hat or an outfit

1. Add `{ id, stars, icon }` to `WARDROBE` in `src/wardrobe.js`. `icon` is the name of a drawing in `src/icons.js`. Keep the first item of each list at 0 stars.
2. Add the same id to `HATS` or `OUTFITS` in `src/outfits.js`. The player is mostly seen from behind, so give an outfit something on the back.
3. Add the name in both languages. Finnish names are long: check a 320 pixel wide screen.
4. Check it in the menu, the dialog at home and a house, also while sneaking and jumping.

Changing an id takes the item off players who had chosen it: unknown ids in a save are ignored.

# Add a colour for the car

Add it to `car` in `WARDROBE`, the same id to `CAR_COLORS` in `src/car.js`, an icon made with `drawCar()` in `src/icons.js`, and the name `car-<id>` in both languages. The paint bench in `src/home.js` gets a pot for it by itself, and has room for six. The picture in the dialog shows the car after a colour is chosen. `src/street-game.js` gets the colour from `look.car`.

# Change the homeowner

| To change | Edit |
| --- | --- |
| Clothes and nightcap colour in one house | `homeowner.clothes` and `homeowner.hat` in `src/levels.js` |
| Apron, glasses, slippers | `dressHomeowner()` in `src/outfits.js` |
| Expressions, also of the player | `src/faces.js`; every face needs `calm` and `blink` |
