---
type: Playbook
title: "Headless browser testing"
description: "How to check the UI and WebGL rendering with headless Chromium, and the traps of software rendering."
tags: [testing, chromium]
generated: { by: "claude-code/claude-opus-5-6", at: "2026-12-30T18:56:30Z" }
sources:
  - { resource: "repository file CLAUDE.md", last_modified: "2026-12-30T18:47:26Z" }
  - { resource: "repository file .devcontainer/Dockerfile", last_modified: "2026-12-28T19:01:23Z" }
  - { resource: "repository file src/game.js", last_modified: "2026-12-30T18:47:26Z" }
  - { resource: "repository file src/main.js", last_modified: "2026-12-30T18:47:26Z" }
  - { resource: "scratch-copy test run on 2026-12-30" }
---

`npm test` starts every house in headless Chromium, see `test/browser.test.js`. Its helper `test/helpers/browser.js` controls the page through the DevTools protocol and can be reused for new browser tests. This page is for looking at changes by hand. The dev container includes Chromium but has no GPU, so WebGL runs in software.

# Command

The flags up to `--window-size` are required by `CLAUDE.md`. Use `--no-sandbox` only with local addresses of this project.

```sh
chromium --headless --no-sandbox --disable-gpu-sandbox \
  --use-gl=angle --use-angle=swiftshader --window-size=1280,720 \
  --virtual-time-budget=6000 --screenshot=/tmp/menu.png \
  http://localhost:5173/
```

This produced a correct picture of the menu with its 3D background. Messages about `dbus` and software WebGL are harmless.

# Going past the menu

The game exposes no global objects. Start Chromium with `--remote-debugging-port` and control the page through the DevTools protocol:

- Click by id, for example `document.getElementById('btn-play').click()`. `#btn-consent-accept` and `#btn-debug-complete` (with `?debug`) work the same way.
- Read results from the page: `#hud-diamonds`, `#hud-time`, `#btn-prompt`, `#tutorial-hint`, and the `diamond-sneak:save` entry in `localStorage`.

# Traps

- **Is it your server?** If port 5173 is taken, you may be testing another, older server. Use `--strictPort` and check the version label in the menu.
- **Time runs slowly.** Each frame counts for at most 0.05 s, so with slow software rendering the game clock falls behind. In one run it still showed 0:00 five seconds after Play. Wait for a state on the page, not for a fixed time.
- **Sound errors stay hidden** until sound is unlocked, see [audio](../interface/audio.md).
- Use a fresh `--user-data-dir` for a first visit without saved data.

# Worth checking after a change

Both languages, touch layout and keyboard, a second try of the same house, an upright phone size, and all three modes if the homeowner changed.
