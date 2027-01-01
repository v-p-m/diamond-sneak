---
type: Reference
title: "Roadmap status and known differences"
description: "What is implemented, and where documents and code disagree."
tags: [roadmap, status]
generated: { by: "claude-code/claude-opus-5-6", at: "2026-12-30T18:56:30Z" }
sources:
  - { resource: "repository file docs/roadmap.md", last_modified: "2026-12-30T18:47:26Z" }
  - { resource: "repository file README.md", last_modified: "2026-12-30T18:47:26Z" }
  - { resource: "repository file src/outfits.js", last_modified: "2026-12-30T15:58:52Z" }
  - { resource: "repository file src/audio.js", last_modified: "2026-12-30T18:47:26Z" }
  - { resource: "repository file src/levels.js", last_modified: "2026-12-30T18:47:26Z" }
  - { resource: "repository file src/ai.js", last_modified: "2026-12-30T18:47:26Z" }
  - { resource: "git log" }
---

The roadmap is in `docs/roadmap.md`. This page records what the code contains after phases 1 to 31 and 33. Phase 32 is planned there.

# Done: phases 1 to 31, and 33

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
| 12 | Hats, outfits and music | [Outfits](../guides/change-outfits.md), [audio](../interface/audio.md) |
| 13 | Automated tests | `test/`, [build](build-and-versioning.md) |
| 14 | Houses 8 to 10, two homeowners | [Houses](../levels/houses.md), [AI](../gameplay/homeowner-ai.md) |
| 15 | Daily challenge | [Progression](../progression/progression-and-modes.md) |
| 16 | House builder | [House builder](../levels/house-builder.md) |
| 17 | Settings, game controllers, touch layout | [Input](../interface/input.md), [audio](../interface/audio.md) |
| 18 | House 11 with two storeys | [Mechanics](../gameplay/house-mechanics.md), [level format](../levels/level-format.md) |
| 19 | Two homeowners who make way and chat | [AI](../gameplay/homeowner-ai.md) |
| 20 | Houses 12 and 13, new layouts for two homeowners | [Houses](../levels/houses.md) |
| 21 | House 14, two homeowners at night | [Houses](../levels/houses.md) |
| 22 | House 15, two homeowners on two storeys | [Houses](../levels/houses.md), [AI](../gameplay/homeowner-ai.md) |
| 23 | Front door to walk through | [Objects](../gameplay/interactive-objects.md), [game loop](../architecture/game-loop.md) |
| 24 | Kicked out into the yard | [Game loop](../architecture/game-loop.md) |
| 25 | Street and car | [Game loop](../architecture/game-loop.md), [movement](../gameplay/player-movement.md) |
| 26 | One connected journey | [Game loop](../architecture/game-loop.md) |
| 27 | Horn, car colours, challenge flag, street of the own houses | [Game loop](../architecture/game-loop.md), [outfits](../guides/change-outfits.md) |
| 28 | Town with a grid of streets | [Game loop](../architecture/game-loop.md) |
| 29 | Town buildings that nobody can enter | [Game loop](../architecture/game-loop.md) |
| 30 | Café and park to walk into from the street | [Game loop](../architecture/game-loop.md) |
| 31 | Townspeople who stroll, sit at the café and wave | [Game loop](../architecture/game-loop.md) |
| 33 | A bakery to sneak into, number 16 | [Houses](../levels/houses.md) |
| 34 | A home to change clothes and paint the car in | [Outfits](../guides/change-outfits.md), [game loop](../architecture/game-loop.md) |

Hard mode, the visual upgrade and the living menu background were added outside the numbered phases. For phase 11, "sleepy dog or robot vacuum" became the robot; there is no dog.

# Known differences between documents and code

The code is the authority for behaviour.

| Document | Says | Code or practice |
| --- | --- | --- |
| `docs/roadmap.md`, phase 4 | Cleaning takes 8 to 10 s | 9 s in easy and normal, 6 s in hard |
| `README.md`, releasing | Change only `public/version.json` | Every version commit also changes `package.json` and `package-lock.json` |
| `README.md`, adding a language | String block and a new button | `toggleLanguage()` and `detectLanguage()` also assume two languages |
| `README.md`, `?debug` | The button completes the house | It also awards three stars, and saves them after consent |
| Comment in `src/levels.js`, house 3 | "Five rooms", "the fastest homeowner" | The menu shows 6 rooms, as it counts the hallway; house 7 has the same speed |
