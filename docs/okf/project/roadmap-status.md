---
type: Reference
title: "Roadmap status and known differences"
description: "What is implemented as of version 0.9.0, what phase 12 still needs, and where documents and code disagree."
tags: [roadmap, status]
generated: { by: "claude-code/claude-opus-5-6", at: "2026-12-30T18:56:30Z" }
sources:
  - { resource: "repository file CLAUDE.md", last_modified: "2026-12-30T18:47:26Z" }
  - { resource: "repository file README.md", last_modified: "2026-12-30T18:47:26Z" }
  - { resource: "repository file src/outfits.js", last_modified: "2026-12-30T15:58:52Z" }
  - { resource: "repository file src/audio.js", last_modified: "2026-12-30T18:47:26Z" }
  - { resource: "repository file src/levels.js", last_modified: "2026-12-30T18:47:26Z" }
  - { resource: "repository file src/ai.js", last_modified: "2026-12-30T18:47:26Z" }
  - { resource: "git log" }
---

The roadmap is in `CLAUDE.md`. This page records what the code contained at version 0.9.0.

# Done: phases 1 to 11

| Phase | Result | Where |
| --- | --- | --- |
| 1 | Menu, languages, consent, progression, updates | [UI](../interface/ui-and-state.md), [storage](../progression/storage-and-consent.md) |
| 2 | 3D scene, player, camera, collision | [Player](../gameplay/player-movement.md) |
| 3 | Diamonds, hiding, messes, exit | [Objects](../gameplay/interactive-objects.md) |
| 4 | Homeowner | [AI](../gameplay/homeowner-ai.md) |
| 5 | House data and progression | [Levels](../levels/level-format.md) |
| 6 | Sound, touch, README | [Audio](../interface/audio.md), [input](../interface/input.md) |
| 7 | Stars and pause | [Progression](../progression/progression-and-modes.md) |
| 8, 9 | Noise, squeaky floors | [Noise](../gameplay/vision-and-noise.md) |
| 10 | Tutorial and easy mode | [Hints](../interface/tutorial-and-hints.md) |
| 11 | Key, robot vacuum and night houses | [Mechanics](../gameplay/house-mechanics.md) |

Hard mode, the visual upgrade and the living menu background were added outside the numbered phases. For phase 11, "sleepy dog or robot vacuum" became the robot; there is no dog.

# Not done: phase 12

Hats and outfits unlocked with stars, and quiet background music that gets tenser when the player is nearly spotted.

- `src/outfits.js` exists, but dates from the visual upgrade. It dresses the characters in fixed clothes. Nothing can be chosen, unlocked or saved. See [outfits](../guides/change-outfits.md).
- `src/audio.js` has only short effects. The value that would drive tension, `notice` in `src/ai.js`, is private to the homeowner. `hasNoticed` is readable from outside, but only tells whether the player has been seen at all in this try.

# Known differences between documents and code

The code is the authority for behaviour.

| Document | Says | Code or practice |
| --- | --- | --- |
| `CLAUDE.md`, phase 4 | Cleaning takes 8 to 10 s | 9 s in easy and normal, 6 s in hard |
| `CLAUDE.md`, roadmap | "Next phases" lists 7 to 12 | The line above it says 1 to 11 are done, and the code agrees |
| `README.md`, releasing | Change only `public/version.json` | Every version commit also changes `package.json` and `package-lock.json` |
| `README.md`, adding a language | String block and a new button | `toggleLanguage()` and `detectLanguage()` also assume two languages |
| `README.md`, `?debug` | The button completes the house | It also awards three stars, and saves them after consent |
| Comment in `src/levels.js`, house 3 | "Five rooms", "the fastest homeowner" | The menu shows 6 rooms, as it counts the hallway; house 7 has the same speed |
