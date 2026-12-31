---
type: Reference
title: "The eleven houses"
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

Outer sizes, walls included, are 16.6 x 12.6 m (house 1), 18.6 x 12.6 m (2, 6 and 11) and 20.6 x 14.6 m (3, 4, 5 and 7 to 10).

# Shared patterns

- Every house has a two-step climb, a 0.8 m block beside a 1.5 m one, with a diamond on top. In house 11 it is upstairs, because the ceiling stops it downstairs.
- Front door and spawn are at the front left.
- Houses 1 to 7 use at most one mechanic each. Houses 8 and 9 combine two.
- House 1 is also the background of the menu, see [rendering](../architecture/rendering.md).
