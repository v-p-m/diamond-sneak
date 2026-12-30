---
type: Application System
title: "Audio"
description: "Procedural sound effects with the Web Audio API: the building blocks, unlocking, muting and current limits."
tags: [audio]
generated: { by: "claude-code/claude-opus-5-6", at: "2026-12-30T18:56:30Z" }
sources:
  - { resource: "repository file src/audio.js", last_modified: "2026-12-30T18:47:26Z" }
  - { resource: "repository file src/main.js", last_modified: "2026-12-30T18:47:26Z" }
  - { resource: "repository file src/ai.js", last_modified: "2026-12-30T18:47:26Z" }
---

Every sound is generated in `src/audio.js`. There are no sound files. To add one, see [add a sound](../guides/add-a-sound.md).

# Building blocks

`SOUNDS` maps names to functions made from `tone()` (a note), `noise()` (a hiss or thud) and `melody()` (a series of notes). `from` and `to` are frequencies in hertz, `at` is a delay in seconds. This `noise()` is unrelated to [gameplay noise](../gameplay/vision-and-noise.md).

`playSound(name, { volume, ...options })` plays one. `diamond` takes a `count` so each pickup sounds higher than the last. Homeowner sounds pass a volume based on distance.

# Rules

- Browsers allow sound only after a user action. `main.js` calls `unlockAudio()` on every `pointerup` and `keydown`, which also wakes sound that a phone has paused.
- Before that, `playSound()` does nothing. **A misspelt name throws only once sound is running and not muted**, so test with sound on.
- Mute is not saved, by design: the README says the sound setting is never saved.
- Sounds stay friendly. The code calls the `caught` sound "a silly trombone, not a scary alarm".

# Limits

There is no background music and no support for looping or long-running sound: `playSource()` plays a sound once and fades it out. Music is part of phase 12, see [roadmap status](../project/roadmap-status.md).
