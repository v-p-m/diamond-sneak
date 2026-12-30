---
type: Playbook
title: "Add a string or a language"
description: "Steps to add bilingual text, a touch variant, or a third language."
tags: [how-to, i18n]
generated: { by: "claude-code/claude-opus-5-6", at: "2026-12-30T18:56:30Z" }
sources:
  - { resource: "repository file src/i18n.js", last_modified: "2026-12-30T18:47:26Z" }
  - { resource: "repository file src/ui.js", last_modified: "2026-12-30T18:47:26Z" }
  - { resource: "repository file index.html", last_modified: "2026-12-30T18:47:26Z" }
---

Background: [bilingual text](../interface/i18n.md).

# Add a string

1. Add the key to **both** `en` and `fi` in `STRINGS` in `src/i18n.js`. A missing Finnish text silently shows in English.
2. Use it:
   - Fixed text: `data-i18n="myKey"` in `index.html`. No JavaScript is needed.
   - Changing text: `t('myKey', { count })` inside `render()` in `src/ui.js`, with `{count}` in the string.
3. Check it in both languages and on a narrow screen.

Write for children of 7 and up: short sentences, friendly tone. Begin a prompt with `[E] ` only if pressing E does something; touch mode removes exactly that text.

# Examples

```js
// en
lightOff: '[E] Lights off',
// fi
lightOff: '[E] Sammuta valot',
```

# Add a language

The README mentions the string block and a new button. The code needs more:

1. A new block in `STRINGS`.
2. `toggleLanguage()` in `src/i18n.js`, which switches between exactly `en` and `fi`.
3. `detectLanguage()` in `src/i18n.js`, for the first visit.
4. The button text in `render()` in `src/ui.js`, which also assumes two languages.

Saved languages are validated with `isLanguage()`, which accepts any block in `STRINGS`.
