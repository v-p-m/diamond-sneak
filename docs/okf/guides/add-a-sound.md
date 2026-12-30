---
type: Playbook
title: "Add a sound effect"
description: "Steps to add a generated sound and play it, and how to tell sound effects from gameplay noise."
tags: [how-to, audio]
generated: { by: "claude-code/claude-opus-5-6", at: "2026-12-30T18:56:30Z" }
sources:
  - { resource: "repository file src/audio.js", last_modified: "2026-12-30T18:47:26Z" }
  - { resource: "repository file src/messes.js", last_modified: "2026-12-30T15:58:52Z" }
---

Background: [audio](../interface/audio.md).

# Steps

1. Add a function to `SOUNDS` in `src/audio.js`. It receives `volume`; multiply every part by it.
2. Call `playSound('name')` from the module where the event happens.
3. If the homeowner should hear it, also call `noise.make(radius, seconds)`. The two are independent, see [vision and noise](../gameplay/vision-and-noise.md).
4. Test with sound on. A wrong name throws only while sound is running.

A new kind of mess needs a sound with the same name as the kind.

# Examples

A rising chirp followed by a soft hiss, in the style of the existing sounds (illustration, not in the code):

```js
chirp: ({ volume }) => {
  tone({ wave: 'triangle', from: 600, to: 900, duration: 0.12, volume: 0.3 * volume });
  noise({ from: 1200, to: 400, at: 0.1, duration: 0.2, volume: 0.2 * volume });
},
```

`from` and `to` must be above zero, because the pitch slides exponentially. Keep sounds friendly, never scary.
