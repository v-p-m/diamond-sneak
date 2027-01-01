---
type: Reference
title: "The fifteen houses and the bakery"
description: "What each existing house teaches and contains, to use as a template or for balancing a new one."
tags: [levels, reference]
generated: { by: "claude-code/claude-opus-5-6", at: "2026-12-30T18:56:30Z" }
sources:
  - { resource: "repository file src/levels.js", last_modified: "2026-12-30T18:47:26Z" }
---

Values from `LEVELS` in `src/levels.js`. "Floors" is the number shown as rooms in the menu.

| House | New idea | Floors | Difficulty | Target | Patrol speed | Diamonds | Hiding spots | Messes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Basics, with `tutorial` | 2 | 1 | 60 s | 1.6 | 5 | 4 | 2 |
| 2 | Four rooms in a ring, always another way round | 4 | 2 | 70 s | 1.8 | 6 | 7 | 2 |
| 3 | Rooms along a hallway | 6 | 3 | 90 s | 2 | 8 | 10 | 3 |
| 4 | `squeakyTiles` | 5 | 3 | 90 s | 1.8 | 7 | 9 | 2 |
| 5 | `lock`, `intro: 'key'` | 6 | 2 | 90 s | 1.8 | 7 | 10 | 2 |
| 6 | `robots`, `intro: 'robot'` | 4 | 3 | 80 s | 1.8 | 7 | 9 | 2 |
| 7 | `night`, a `lightSwitch` in every room, `intro: 'lights'` | 6 | 3 | 110 s | 2 | 8 | 10 | 2 |
| 8 | Combines `night` and `squeakyTiles`, `intro: 'night-squeak'` | 5 | 3 | 120 s | 1.8 | 8 | 9 | 2 |
| 9 | Combines `lock` and `robots`, `intro: 'key-robot'` | 8 | 3 | 120 s | 1.8 | 8 | 11 | 2 |
| 10 | `secondHomeowner`, `intro: 'two'` | 6 | 3 | 110 s | 1.7 and 1.5 | 8 | 12 | 3 |
| 11 | `upstairs` and `stairs`, `intro: 'stairs'` | 3 + 4 | 3 | 130 s | 1.8 | 4 + 4 | 6 + 8 | 2 + 2 |
| 12 | Neighbours, one person in each half, `intro: 'neighbours'` | 4 | 2 | 90 s | 1.35 and 1.6 | 7 | 10 | 2 |
| 13 | Follow the leader, two people on one ring, `intro: 'ring'` | 7 | 3 | 120 s | 1.6 and 1.6 | 8 | 10 | 3 |
| 14 | Combines `night` and `secondHomeowner`, `intro: 'night-two'` | 6 | 3 | 120 s | 1.5 and 1.65 | 8 | 12 | 3 |
| 15 | Combines `upstairs` and `secondHomeowner`, `intro: 'two-floors'` | 5 + 6 | 3 | 150 s | 1.6 and 1.5 | 4 + 5 | 9 + 10 | 2 + 2 |
| 16 | A bakery with a café, `shop: 'bakery'`, `intro: 'bakery'` | 3 | 2 | 60 s | 1.6 | 1 | 8 | 2 |

Outer sizes, walls included, are 16.6 x 12.6 m (house 1), 18.6 x 12.6 m (2, 6 and 11), 20.6 x 12.6 m (12), 18.6 x 14.6 m (16) and 20.6 x 14.6 m (3, 4, 5, 7 to 10 and 13 to 15).

# Shared patterns

- Every house but the bakery has a two-step climb, a 0.8 m block beside a 1.5 m one, with a diamond on top. In houses 11 and 15 it is upstairs, because the ceiling stops it downstairs.
- Front door and spawn are at the front left.
- Houses 1 to 7 use at most one mechanic each. Houses 8, 9, 14 and 15 combine two.
- The two people in houses 12 and 13 have as many patrol points and nearly the same walking time as each other. That keeps them in step in every mode, because the 2 s at each point do not change with the speed. A mess or a noise changes the timing. In house 12 a chat brings them back in step.
- In house 14 both rounds have the big room in the middle as their second point, so the two meet and chat there. With its light off, neither of them sees a player at the doorway to the front right room, and with the light on one of them does. The diamond in front of the sofa needs that cover: in the middle of the room, a sneaking player got trapped in normal mode.
- In house 15 each person goes twice round their own storey before a visit to the other one. The one who lives downstairs goes past the stairs to the back left room, because the straight way through the front left room shows the spawn point. The wardrobe in the back left corner upstairs gives cover: without it, a sneaking player got trapped there in hard mode.
- In house 12 the wardrobe in the back left corner gives cover. Without it, a sneaking player can get trapped there.
- In the bakery the clerk turns back at the ovens, and a cupboard stands near the diamond. Without both, a sneaking player got trapped in that corner in normal mode.
- House 1 is also the background of the menu, see [rendering](../architecture/rendering.md).
