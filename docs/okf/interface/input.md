---
type: Application System
title: "Keyboard, touch and game controller input"
description: "How keys, joysticks and buttons become one set of controls per frame, and why touch release handling is redundant."
tags: [input, touch]
generated: { by: "claude-code/claude-opus-5-6", at: "2026-12-30T18:56:30Z" }
sources:
  - { resource: "repository file src/input.js", last_modified: "2026-12-30T17:24:43Z" }
  - { resource: "repository file src/touch.js", last_modified: "2026-12-30T17:24:43Z" }
  - { resource: "repository file src/mouse-lock.js" }
  - { resource: "repository file src/camera.js", last_modified: "2026-12-30T18:16:34Z" }
  - { resource: "repository file src/ui.js", last_modified: "2026-12-30T18:47:26Z" }
  - { resource: "git commit d72dee5" }
---

`createInput().read()` returns `{ right, forward, sneak, jump, interact, lookRight, lookDown, zoomIn }` once per frame, combining the keyboard, touch and game controllers. The last three only come from controllers and go to `rig.steer()` in `src/camera.js`. [Player movement](../gameplay/player-movement.md) sees no difference between them.

# Keyboard

`BINDINGS` in `src/input.js` uses physical key codes, so WASD stays in place on every keyboard layout. Quick taps on jump and interact are remembered until the next frame. Interact fires once per press, so holding E does not hide and leave in turns. Pause keys are handled in `src/ui.js`, not here.

# Mouse

`src/mouse-lock.js` locks the mouse when the canvas is clicked, and `src/camera.js` turns by `movementX` and `movementY` while it is locked. Dragging with any button works when it is not, also in lock mode: the browser refuses a new lock for a moment after Escape.

- `canLockMouse()` in `src/main.js` is the only rule for when the lock is allowed: while playing, not with touch, and only if the `cameraMode` setting is `lock`. Every `render()` frees the mouse when it is not allowed, so a new dialog needs no code for it, only a state that the rule knows.
- The lock stays on from the street into a house, and while a caught player is thrown out, because no dialog opens there.
- The browser takes the Escape that frees the mouse, so that one does not pause.
- `getMouseLook()` in `src/ui.js` gives `drag`, `lock` or `locked`, which picks the texts `look-<state>` and `hint-look-<state>`.
- `setPointerCapture()` throws while the mouse is locked.

# Touch

`createTouchControls()` in `src/touch.js` runs the joystick, a sneak **switch** (holding it would take a third finger) and jump. Camera drag and pinch are in `src/camera.js`.

`watchControls()` follows the last thing used, as `state.controls`: a touch shows the controls, a key press or a controller hides them. A pressed game key also resets the touch controls, so nothing hidden stays switched on.

Each finger belongs to the element it started on: the stick, a button or the canvas. The HUD lies on top of the canvas and lets drags through (`pointer-events: none`), except on its buttons. Buttons that are used while playing need `onPress()`, since browsers send no click while another finger is down.

The sizes and places are variables of `.touch-controls` in `src/style.css`. Both sides have the same margin, and the jump button is 25% larger than the sneak button.

The right thumb has an arc of three buttons at least 12px apart: jump in the corner, sneak diagonally above it, and the yellow action button to the left of jump. `renderTouchAction()` in `src/ui.js` shows the action button only when there is something to do, with an icon from `ACTION_ICONS`. While the player hides it glows, and jump is dimmed with `aria-disabled`. Do not use `disabled` there: browsers may not report the release of a finger on a disabled button. In the car, sneak and jump are hidden. `test/browser.test.js` checks the distances on several phone sizes.

# Game controllers

`createGamepad()` in `src/gamepad.js` looks at the controllers on every frame, only while one is connected. It gives the state of the sticks, and calls `onPress()` handlers with names such as `south` (A or ✕).

- `release()` makes held buttons do nothing until they are let go. Without it, the press on "Play" would also be a jump.
- With a layout that the browser does not know, only the left stick and four buttons are used. A trigger at rest could otherwise spin the camera.
- `src/gamepad-menu.js` moves the keyboard focus in the menus, the dialogs and the house builder. A new button or slider works without changes there.

# Do not simplify the release handling

`onRelease()` listens to several pointer and touch events for the same release. Commit `d72dee5` added this after the joystick, which relied on `lostpointercapture` alone, got stuck: the player kept walking and new touches were ignored. Handlers may therefore run more than once and must tolerate it.

Input also resets on blur, `pagehide` and a hidden page, since key releases are not reported in the background.
