---
type: Application System
title: "Audio"
description: "Procedural sound effects and background music with the Web Audio API: the building blocks, unlocking, muting and tension."
tags: [audio]
generated: { by: "claude-code/claude-opus-5-6", at: "2026-12-30T18:56:30Z" }
sources:
  - { resource: "repository file src/audio.js", last_modified: "2026-12-30T18:47:26Z" }
  - { resource: "repository file src/music.js", last_modified: "2026-12-30" }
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
- Mute is not saved, by design. The volumes of the music and the effects are, see `src/settings.js`. `setVolume()` sets them, each on a gain node of its own.
- The music fades on a separate node, so `fadeMusic()` never changes the volume that the player chose.
- Sounds stay friendly. The code calls the `caught` sound "a silly trombone, not a scary alarm".

# Music

`src/music.js` makes the music note by note. A timer hands over the notes of the next 0.2 seconds to `playMusicNote()` and `playMusicTick()` in `src/audio.js`, which have a volume of their own so that music can fade.

There are two tunes of eight bars: a calm music box and a tiptoeing one. The tension, from 0 to 1, blends between them and raises the tempo. It rises quickly and falls slowly.

- `getTension()` in `src/ai.js` decides the tension: how close the homeowner is, whether they are looking for the player, and how much they have seen. It is 0 while they are busy with a mess. `src/game.js` passes it on every frame.
- `main.js` starts the music in the menu and in a house, and stops it for the pause and level complete dialogs. It plays while the settings are open on top of the pause dialog, so that the volume can be heard. `src/game.js` stops it at the moment of a catch, so that the trombone is heard.
- No notes are made in a hidden tab or while muted.
- Keep it quieter than the effects, and never scary: no low drones and no harsh chords.
