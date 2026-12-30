---
type: Playbook
title: "Change or add outfits"
description: "How clothes attach to the characters today, and what selectable outfits (phase 12) would still need."
tags: [how-to, outfits, characters]
generated: { by: "claude-code/claude-opus-5-6", at: "2026-12-30T18:56:30Z" }
sources:
  - { resource: "repository file src/outfits.js", last_modified: "2026-12-30T15:58:52Z" }
  - { resource: "repository file src/character.js", last_modified: "2026-12-30T15:58:52Z" }
  - { resource: "repository file src/player.js", last_modified: "2026-12-30T18:16:34Z" }
  - { resource: "repository file src/ai.js", last_modified: "2026-12-30T18:47:26Z" }
  - { resource: "repository file src/menu-scene.js", last_modified: "2026-12-30T18:16:34Z" }
  - { resource: "repository file src/levels.js", last_modified: "2026-12-30T18:47:26Z" }
---

`src/outfits.js` holds one fixed outfit per character. **There is no outfit selection, unlocking or saving yet.** That is phase 12, see [roadmap status](../project/roadmap-status.md).

# How it works

`createCharacter()` calls `dress(model)` once with the joints. `dressPlayer()` and `dressHomeowner()` add blocks to `head`, `upper` and `legs`. Positions are relative to the joint, the front is +z, and clothes follow the joint's animation.

After dressing, plain blocks are [merged](../architecture/rendering.md) into the body, so clothes cannot be changed on a finished model.

# Change what exists

| To change | Edit |
| --- | --- |
| Player's hat, bag | `dressPlayer()` in `src/outfits.js` |
| Player's body colours | `COLORS` in `src/player.js` |
| Homeowner's clothes and nightcap colour in one house | `homeowner.clothes` and `homeowner.hat` in `src/levels.js` |
| Homeowner's apron, glasses, slippers | `dressHomeowner()` in `src/outfits.js` |
| Expressions | `src/faces.js`; every face needs `calm` and `blink` |

The menu scene uses the same models, so check it as well as the game.

# What selectable outfits would touch

Inferred from the code, not an agreed design:

1. `createPlayerModel()` in `src/player.js` always uses `dressPlayer`. It would need the chosen outfit as a parameter.
2. The player is created once per page in `createGame()`, and once in `src/menu-scene.js`. A change needs a new model or separate, unmerged clothes.
3. Stars are available from `getBestStars()` in `src/progress.js`. There is no function for the total.
4. The choice must follow the [save format steps](../progression/storage-and-consent.md), including the consent text.
