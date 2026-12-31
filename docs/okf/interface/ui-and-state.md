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

# Icons

Do not use emojis: every device draws them differently, and `test/icons.test.js` rejects them. All pictures are inline SVG in `src/icons.js`, on a 24 x 24 grid with a shared dark outline. Add a drawing to `SQUARE` there, and use it by name:

- Fixed icons: `<span data-icon="gear"></span>` in `index.html`. `fillIcons()` replaces it when the page starts.
- Icons that change: `setContent(element, { icon: 'timer' }, ' 0:01')`. It writes only when something changes.
- On the floor plan: `drawIcon()` in `src/builder-ui.js`, sized in metres.

An icon is 1.2em, so the font size of the text around it sets its size. The houses in the house list depend on `difficulty`, and get the colours of the level from the CSS variables `--wall` and `--roof`. `public/diamond.svg` is only the icon of the browser tab, and is the same drawing as `diamond`.

# Keys

Texts name keys in brackets, such as `[Shift] Sneak`. `splitKeys()` in `src/icons.js` makes parts for `setContent()` from them, and each key becomes a `<kbd>`. In the controls hint, ` · ` separates the pairs, and a pair never breaks over two lines.

# Behaviour that is easy to break

- **Dialogs** are native `<dialog>` elements opened with `showModal()`. Escape would close them without a state change, so `complete` treats it as leaving the house (`getWayOut()` in `src/main.js`: to the menu, to the street, or to the builder from the player's own house), and closing `pause` resumes the game.
- **P and Escape** open the pause dialog only when no dialog is open. `preventDefault()` keeps the same key press from closing it again.
- **`onPress()`** from `src/touch.js` is used instead of `click` for the prompt, the touch action button, the pause button and the speaker button of the HUD, because browsers send no click while another finger is on the joystick.
- **Screen readers** announce the prompt and the hint whenever their text is written, so `render()` writes them only when they change.
- **The settings dialog can open on top of the pause dialog.** It must come after it in `index.html`, because `src/gamepad-menu.js` takes the last open dialog as the top one.
- **The pause and results dialogs do not scroll on phones**, down to 568 x 320 and 320 x 568. They have their own small layouts in `src/style.css`, and the results leave out the diamond picture on a phone on its side. `test/browser.test.js` checks both languages.
- The question about saving is not shown in a house, where it would cover the touch controls. It waits in the menu.
- **The game picture fills the whole screen of a phone.** `.game` has no padding for the notch and the home bar. Everything on top of the picture adds `--safe-top`, `--safe-right`, `--safe-bottom` or `--safe-left` to its own distance from the edge, and so must anything new there. `test/browser.test.js` checks this with the insets of an iPhone.
- **The menu does not scroll on a phone on its side.** The card becomes a grid with the houses on the right, down to 568 x 320. The houses are in five columns, and there is height for three rows, so a 16th house needs another layout. Something new in the card needs a place in that grid in `src/style.css`; `test/browser.test.js` checks that everything fits in both languages. The question about saving still adds its own height until it is answered.
- Buttons outside `.game-controls` get a click sound automatically.
- The house list is rebuilt on every render. Do not keep references to its buttons.

# Text shown by situation

The touch layout shows actions on a [round button](input.md) by the right thumb instead of the prompt, without `[E] `, since a phone has no E key. Only messages without an action stay in the prompt there. With a game controller it becomes the name of the button, such as `[X] `. A prompt without an action is dark like the HUD, and the golden button always does something. The controls hint gives way to a [tutorial hint](tutorial-and-hints.md), so there is one thing to read at a time.

# Debug button

Adding `?debug` to the address shows "Simulate Level Complete", in every build. It finishes with 0 seconds and unnoticed, so it **awards three stars and saves them** if storage is allowed.
