---
type: Reference
title: "Build, versioning and the update checker"
description: "How the build works, where the version comes from, and how a running game notices and loads a new release."
tags: [build, release, updates]
generated: { by: "claude-code/claude-opus-5-6", at: "2026-12-30T18:56:30Z" }
sources:
  - { resource: "repository file vite.config.js", last_modified: "2026-12-30T15:58:52Z" }
  - { resource: "repository file package.json", last_modified: "2026-12-30T18:47:27Z" }
  - { resource: "repository file public/version.json", last_modified: "2026-12-30T18:47:27Z" }
  - { resource: "repository file src/updater.js", last_modified: "2026-12-28T19:42:50Z" }
  - { resource: "repository file src/main.js", last_modified: "2026-12-30T18:47:26Z" }
  - { resource: "repository file .devcontainer/Dockerfile", last_modified: "2026-12-28T19:01:23Z" }
---

# Commands

| Command | Result |
| --- | --- |
| `npm install` | Needs Node.js 22.12 or newer, according to the README |
| `npm run dev` | Development server, `http://localhost:5173` |
| `npm run build` | Static site in `dist/`, which git ignores |
| `npm run preview` | Serves `dist/` at `http://localhost:4173` |
| `npm test` | House checks, logic tests and a browser test, in `test/`. Builds to a temporary folder, not to `dist/`. |

There are no lint or type-check scripts. See [headless testing](headless-testing.md).

`base: './'` in `vite.config.js` makes all addresses relative, so `dist/` works in any subfolder. It must be served over HTTP. Files in `public/` are copied unchanged. The chunk size limit is raised because three.js alone is larger than the default.

The files in `dist/assets/` have the same names in every build, so copying `dist/` over an older upload leaves nothing behind. A small plugin in `vite.config.js` adds a hash of the contents to their addresses in `index.html`, such as `index.js?v=1a2b3c4d`, because a browser could otherwise run an old cached file with a new page. It covers only files that `index.html` names. A dynamic `import()` would need the same care.

# One version, two uses

`public/version.json` is the source of truth:

1. `vite.config.js` reads it and bakes it into the code as `__APP_VERSION__`, which `src/updater.js` exports as `CURRENT_VERSION`.
2. The same file is served next to the game.

An old cached copy therefore carries its old number and can compare it with the server's.

**In development**, the baked-in number is read when the server starts, but `version.json` is served fresh. After a version change, a dev server that keeps running shows a false "Update Now" notice. Restart it. (Observed on 2026-12-30.)

# Update check

`fetchServerVersion()` fetches `./version.json?t=<timestamp>` without cache, and gives `null` when there is no answer in 10 seconds. Any **different** version counts, not just a higher one, so going back to an older release also prompts players. In the automatic check, network errors count as "no update".

`src/main.js` checks when the menu opens, every 60 seconds while it stays open, and when the page becomes visible again. The last one is for tablets, which keep a page alive for days. It never interrupts a game in progress.

The settings dialog, also from the pause dialog, has a "Check for Updates" button that always asks the server. `state.updateCheck` holds its answer: `checking`, `available`, `latest` or `offline`, with the texts `update-<answer>`. `state.newVersion` is the different version found by either check, and shows the notice in the menu.

# Update

`reloadToUpdate()` first refreshes the cached page at its normal address, so that the next ordinary visit is also new, then loads the page with `?v=<timestamp>`. Saved progress is kept. Other address parameters, such as `?debug`, are dropped.

To publish, follow [release a new version](../guides/release-a-version.md).
