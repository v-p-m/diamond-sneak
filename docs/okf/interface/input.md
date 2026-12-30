---
type: Application System
title: "Keyboard and touch input"
description: "How keys, joystick and buttons become one set of controls per frame, and why touch release handling is redundant."
tags: [input, touch]
generated: { by: "claude-code/claude-opus-5-6", at: "2026-12-30T18:56:30Z" }
sources:
  - { resource: "repository file src/input.js", last_modified: "2026-12-30T17:24:43Z" }
  - { resource: "repository file src/touch.js", last_modified: "2026-12-30T17:24:43Z" }
  - { resource: "repository file src/camera.js", last_modified: "2026-12-30T18:16:34Z" }
  - { resource: "repository file src/ui.js", last_modified: "2026-12-30T18:47:26Z" }
  - { resource: "git commit d72dee5" }
---

`createInput().read()` returns `{ right, forward, sneak, jump, interact }` once per frame, combining the keyboard and touch. [Player movement](../gameplay/player-movement.md) sees no difference between them.

# Keyboard

`BINDINGS` in `src/input.js` uses physical key codes, so WASD stays in place on every keyboard layout. Quick taps on jump and interact are remembered until the next frame. Interact fires once per press, so holding E does not hide and leave in turns. Pause keys are handled in `src/ui.js`, not here.

# Touch

`createTouchControls()` in `src/touch.js` runs the joystick, a sneak **switch** (holding it would take a third finger) and jump. Camera drag and pinch are in `src/camera.js`.

`watchTouchMode()` follows the last thing used: a touch shows the controls, a key press hides them. A pressed game key also resets the touch controls, so nothing hidden stays switched on.

# Do not simplify the release handling

`onRelease()` listens to several pointer and touch events for the same release. Commit `d72dee5` added this after the joystick, which relied on `lostpointercapture` alone, got stuck: the player kept walking and new touches were ignored. Handlers may therefore run more than once and must tolerate it.

Input also resets on blur, `pagehide` and a hidden page, since key releases are not reported in the background.
