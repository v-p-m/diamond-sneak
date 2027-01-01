---
okf_version: "0.3"
title: Diamond Sneak developer knowledge
description: "Architecture, systems, data formats and how-to guides for developing the Diamond Sneak browser game. Use it to find the right module and to change or extend the game."
x-diamond-sneak-version: "0.9.0"
x-diamond-sneak-commit: "d3a7c50"
---

# Guides

* [Guides index](guides/index.md) - Step-by-step instructions for common changes.
* [Add a house](guides/add-a-house.md) - Steps to add a playable house to LEVELS, test it and keep existing saves valid.
* [Add a string or a language](guides/add-a-string.md) - Steps to add bilingual text, a touch variant, or a third language.
* [Add a sound effect](guides/add-a-sound.md) - Steps to add a generated sound and play it, and how to tell sound effects from gameplay noise.
* [Change or add outfits](guides/change-outfits.md) - How hats and outfits are defined, unlocked, worn and drawn, and how to add one.
* [Add an interactive object](guides/add-an-interactive-object.md) - The places to touch when adding something new that the player can use with E.
* [Release a new version](guides/release-a-version.md) - Steps to change the version, build, upload and confirm that open games offer the update.

# Architecture

* [Architecture index](architecture/index.md) - How the code is organised, the frame loop and rendering.
* [Architecture overview](architecture/overview.md) - How the modules in src/ fit together, who owns which state, and where to look for a given change.
* [Game loop and level lifecycle](architecture/game-loop.md) - The order of work in each frame, and how a level is built, reset, paused, resumed and ended.
* [Rendering and models](architecture/rendering.md) - How block models, generated textures, lighting, camera fading and the menu scene work, and the traps when adding meshes.

# Gameplay

* [Gameplay index](gameplay/index.md) - Player, homeowner, senses and everything that can be used or avoided.
* [Player movement, camera and physics](gameplay/player-movement.md) - Movement speeds, jumping, collision boxes and camera behaviour, with the limits they set for level design.
* [Homeowner AI](gameplay/homeowner-ai.md) - The state machine, priorities, path finding and mode-dependent rules of the homeowner.
* [Vision and noise](gameplay/vision-and-noise.md) - How the homeowner sees and hears the player, and the rule that the pictures on the floor match the checks exactly.
* [Interactive objects: diamonds, hiding and messes](gameplay/interactive-objects.md) - How the E key chooses an object, and how diamonds, hiding spots, messes and the exit behave.
* [House mechanics: locks, robots, lights and squeaky floors](gameplay/house-mechanics.md) - The optional mechanics that give houses 4 to 11 their own idea, and the rules a level must follow for each.

# Levels

* [Levels index](levels/index.md) - The house data format and the existing houses.
* [Level definition format](levels/level-format.md) - Every field of an entry in LEVELS in src/levels.js, with units, defaults and the rules for a fair house.
* [The fifteen houses and the bakery](levels/houses.md) - What each existing house teaches and contains, to use as a template or for balancing a new one.
* [House builder](levels/house-builder.md) - How players build houses of their own: the blueprint format, the way to a playable layout, and the checks before playing.

# Interface

* [Interface index](interface/index.md) - UI, languages, hints, input and sound.
* [UI and application state](interface/ui-and-state.md) - How screens, HUD, dialogs and buttons are drawn from one state object, and how user actions reach the game.
* [Bilingual text (EN / FI)](interface/i18n.md) - How translations are stored, looked up and switched, and the key naming conventions.
* [Tutorial and house hints](interface/tutorial-and-hints.md) - The two hint systems: the step-by-step tutorial of house 1 and the single intro hint of later houses.
* [Keyboard, touch and game controller input](interface/input.md) - How keys, joysticks and buttons become one set of controls per frame, and why touch release handling is redundant.
* [Audio](interface/audio.md) - Procedural sound effects and background music with the Web Audio API: the building blocks, unlocking, muting and tension.

# Progression

* [Progression index](progression/index.md) - Unlocking, stars, modes, saving and consent.
* [Progression, stars and game modes](progression/progression-and-modes.md) - How houses unlock, how the three stars are awarded and kept, and where easy, normal and hard take effect.
* [Storage and consent](progression/storage-and-consent.md) - What is saved in localStorage, when it may be written, and how to change the save format safely.

# Project

* [Project index](project/index.md) - Requirements, build, testing and roadmap.
* [Build, versioning and the update checker](project/build-and-versioning.md) - How the build works, where the version comes from, and how a running game notices and loads a new release.
* [Headless browser testing](project/headless-testing.md) - How to check the UI and WebGL rendering with headless Chromium, and the traps of software rendering.
* [Product constraints and conventions](project/product-constraints.md) - Requirements every change must respect: audience, bilingual UI, privacy, static hosting and code language.
* [Roadmap status and known differences](project/roadmap-status.md) - What is implemented, and where documents and code disagree.
