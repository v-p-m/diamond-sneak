---
type: Playbook
title: "Release a new version"
description: "Steps to change the version, build, upload and confirm that open games offer the update."
tags: [how-to, release]
generated: { by: "claude-code/claude-opus-5-6", at: "2026-12-30T18:56:30Z" }
sources:
  - { resource: "repository file public/version.json", last_modified: "2026-12-30T18:47:27Z" }
  - { resource: "repository file package.json", last_modified: "2026-12-30T18:47:27Z" }
  - { resource: "repository file vite.config.js", last_modified: "2026-12-30T15:58:52Z" }
  - { resource: "repository file src/updater.js", last_modified: "2026-12-28T19:42:50Z" }
  - { resource: "repository file README.md", last_modified: "2026-12-30T18:47:26Z" }
  - { resource: "git log" }
---

Background: [build, versioning and updates](../project/build-and-versioning.md).

# Steps

1. Change `version` in `public/version.json`. This is the only one the game uses.
2. Change it in `package.json` and `package-lock.json` too. The README does not mention this, but every "Bump version" commit so far changes all three files.
3. Run `npm run build`.
4. Check `dist/` with `npm run preview`, at `http://localhost:4173`.
5. Copy the contents of `dist/` to the web server.
6. Open an older copy, or wait up to a minute in an open menu. It should show "Update Now".

In the history, the version change is a commit of its own, after the feature commit. New features raised the second number and a bug fix raised the third (0.5.0 to 0.5.1).

# If players see no update

- The version was not changed. The update check compares only that.
- The server or a proxy ignores the cache settings for `version.json`.
- The player is in a house. The check runs only in the main menu.
