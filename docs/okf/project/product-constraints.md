---
type: Policy
title: "Product constraints and conventions"
description: "Requirements every change must respect: audience, bilingual UI, privacy, static hosting and code language."
tags: [requirements, conventions]
generated: { by: "claude-code/claude-opus-5-6", at: "2026-12-30T18:56:30Z" }
sources:
  - { resource: "repository file CLAUDE.md", last_modified: "2026-12-30T18:47:26Z" }
  - { resource: "repository file README.md", last_modified: "2026-12-30T18:47:26Z" }
  - { resource: "repository file src/i18n.js", last_modified: "2026-12-30T18:47:26Z" }
---

From `CLAUDE.md`, which is the authority for requirements.

# Audience and style

- Children aged 7 and up. Bright, colourful, blocky, inspired by Roblox.
- Nothing scary and no violence. This also applies to sounds and to how being caught looks.

# Technical

- Vanilla JavaScript with Vite. three.js and the Nunito font come from npm. Nothing is loaded from a CDN.
- The result is a static `dist/` folder that works in any subfolder (`base: './'`).
- `version.json` stays in `public/`.
- One roadmap phase per session, with modules kept separate in `src/`.

# Language

- Code, comments, commit messages and documentation are in English.
- The game's UI is in English and Finnish, switched instantly in the menu and the pause dialog. The HUD has no language button.

Required wording:

| English | Finnish |
| --- | --- |
| Diamond Sneak | Timanttihiippari |
| Play | Pelaa |
| Diamonds: X/Y | Timantit: X/Y |
| [E] Hide | [E] Piiloudu |
| [E] Leave Hiding | [E] Poistu piilosta |
| [E] Mess up | [E] Sotke |
| [E] Open the door | [E] Avaa ovi |
| [E] Get in | [E] Nouse autoon |
| [E] Get out | [E] Nouse autosta |
| [E] Go to the house | [E] Mene talolle |
| Caught! | Jäit kiinni! |
| Level Complete! | Taso läpäisty! |
| Try Again | Yritä uudelleen |
| Next House | Seuraava talo |
| Update Now | Päivitä nyt |

"Caught!" and "Try again!" are in the `hint-caught` texts, because a caught player gets a hint instead of a dialog.

# Privacy

- Save only unlocked houses, best stars, badges, the player's own houses, look, language, mode, settings (volumes and camera speed) and the hints already seen, and only after consent. See [storage](../progression/storage-and-consent.md).
- Updating keeps saved data.

Saving anything else changes this requirement, so ask the project owner first.
