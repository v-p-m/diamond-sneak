---
type: Application System
title: "Storage and consent"
description: "What is saved in localStorage, when it may be written, and how to change the save format safely."
tags: [storage, consent, privacy]
generated: { by: "claude-code/claude-opus-5-6", at: "2026-12-30T18:56:30Z" }
sources:
  - { resource: "repository file src/storage.js", last_modified: "2026-12-28T19:42:50Z" }
  - { resource: "repository file src/main.js", last_modified: "2026-12-30T18:47:26Z" }
  - { resource: "repository file src/progress.js", last_modified: "2026-12-30T16:55:05Z" }
  - { resource: "repository file src/i18n.js", last_modified: "2026-12-30T18:47:26Z" }
---

**Nothing is written before the player accepts.** This is a product requirement, see [product constraints](../project/product-constraints.md).

# The save

One `localStorage` entry, `diamond-sneak:save`, written by `save()` in `src/main.js`:

```json
{ "language": "en", "unlockedLevel": 2, "stars": [3, 0, 0, 0, 0, 0, 0], "look": { "hat": "cap", "outfit": "classic", "car": "red" }, "mode": "normal", "challenge": { "badges": 3, "lastBadgeDay": 20818 }, "myHouses": [null, null, null], "settings": { "music": 10, "effects": 10, "camera": 5, "cameraMode": "lock" }, "seenHints": ["hint-visit", "hint-car"] }
```

Older saves may have `easyMode: true` instead of `mode`; `main.js` still reads it. Saves without `look`, or with an item that is unknown or still locked, get the first hat, outfit and car colour. Saves without a valid `challenge` start with no badges. `lastBadgeDay` counts days since 1970. `myHouses` holds a [blueprint](../levels/house-builder.md) for each house that the player has changed, and null for the others. `settings` is checked value by value in `src/settings.js`; what is wrong or missing keeps its start value. `seenHints` lists the keys of the [hints](../interface/tutorial-and-hints.md) shown so far; older saves have none, so each hint comes once more.

# Consent

There is no separate consent flag. **The existence of the save entry is the record of consent.**

- `acceptStorage()` allows writing, and `main.js` saves at once so that the entry exists.
- `declineStorage()` removes the entry. The refusal is not stored either, so the banner returns on the next visit.
- `writeSave()` does nothing without consent, so callers can always call `save()`.
- An unreadable save counts as no consent, and the banner shows again.

Blocked or full storage is caught everywhere. The game then works without remembering.

# Changing what is saved

1. Add the field in `save()` in `src/main.js`.
2. Restore it at the bottom of `main.js`, checking the value. Saves can be old or edited.
3. Update `consentText` in both languages, because it lists exactly what is saved, and the "Saved data" section of `README.md`.

`stars` is stored by position. Inserting or reordering houses in `LEVELS` would give players' stars to the wrong house (follows from the code), so add new houses at the end.
