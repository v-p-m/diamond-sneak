---
type: Application System
title: "UI and application state"
description: "How screens, HUD, dialogs and buttons are drawn from one state object, and how user actions reach the game."
tags: [ui, state]
generated: { by: "claude-code/claude-opus-5-6", at: "2026-12-30T18:56:30Z" }
sources:
  - { resource: "repository file src/ui.js", last_modified: "2026-12-30T18:47:26Z" }
  - { resource: "repository file src/main.js", last_modified: "2026-12-30T18:47:26Z" }
  - { resource: "repository file index.html", last_modified: "2026-12-30T18:47:26Z" }
  - { resource: "repository file src/style.css", last_modified: "2026-12-30T18:47:26Z" }
---

All UI is static HTML in `index.html`, filled in by `render(state)` in `src/ui.js`. `state` lives in `src/main.js`. No other module writes to the page, apart from `src/builder-ui.js`, which draws the [house builder](../levels/house-builder.md), adding a canvas, the joystick handling in `src/touch.js`, and page-level text in `src/i18n.js`.

# Changing the UI

1. Add the element to `index.html`. Fixed text gets a `data-i18n` attribute, see [i18n](i18n.md).
2. Add it to `elements` in `src/ui.js` and set it in `render()`.
3. For a button, connect it in `bindActions()` and add the handler to the object passed from `src/main.js`.
4. Change `state` only in `src/main.js`, then call `render()`.

Buttons that exist in several places (language, sound, mode) use `data-action` attributes instead of ids.

# Behaviour that is easy to break

- **Dialogs** are native `<dialog>` elements opened with `showModal()`. Escape would close them without a state change, so `complete` and `caught` treat it as leaving the house (to the menu, or to the builder from the player's own house), and closing `pause` resumes the game.
- **P and Escape** open the pause dialog only when no dialog is open. `preventDefault()` keeps the same key press from closing it again.
- **`onPress()`** from `src/touch.js` is used instead of `click` for the prompt and pause buttons, because browsers send no click while another finger is on the joystick.
- **Screen readers** announce the prompt and the hint whenever their text is written, so `render()` writes them only when they change.
- Buttons outside `.game-controls` get a click sound automatically.
- The house list is rebuilt on every render. Do not keep references to its buttons.

# Text shown by situation

The touch layout removes `[E] ` from prompts, since a phone has no E key. The controls hint gives way to a [tutorial hint](tutorial-and-hints.md), so there is one thing to read at a time.

# Debug button

Adding `?debug` to the address shows "Simulate Level Complete", in every build. It finishes with 0 seconds and unnoticed, so it **awards three stars and saves them** if storage is allowed.
