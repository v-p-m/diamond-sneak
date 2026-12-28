# Diamond Sneak / Timanttihiippari

## Tech Stack & Build Workflow
- **Bundler:** Vite (vanilla JavaScript, zero external CDNs).
- **3D Engine:** Local `three` installed via npm (`npm install three`).
- **Deployment Target:** Static `dist/` folder built via `npm run build` (`vite.config.js` must set `base: './'` so `dist/` works in any subfolder on a web server).
- **Static Public Assets:** Place `version.json` inside `public/version.json` so Vite copies it directly to `dist/version.json` untouched.
- **Language Standards:** All code, comments, commit notes, and `README.md` documentation MUST be written in English.

## Game Specifications
- **Target Audience:** 7+ years old. Bright, colorful, cartoonish Roblox-inspired low-poly 3D aesthetic. No scary elements or violence.
- **Bilingual In-Game UI (EN / FI):** Instant toggle in Main Menu and HUD:
  - Title: "Diamond Sneak" / "Timanttihiippari"
  - Start: "Play" / "Pelaa"
  - HUD: "Diamonds: X/Y" / "Timantit: X/Y"
  - Actions: "[E] Hide" / "[E] Piiloudu", "[E] Leave Hiding" / "[E] Poistu piilosta", "[E] Mess up" / "[E] Sotke", "[E] Escape!" / "[E] Pakene!"
  - States: "Caught!" / "Jäit kiinni!", "Level Complete!" / "Taso läpäisty!", "Try Again" / "Yritä uudelleen", "Next House" / "Seuraava talo"
- **Storage & Consent:** Save unlocked level progression and language in `localStorage` ONLY after user accepts the bilingual Cookie/Storage Consent banner.
- **Update Checker:** Main menu fetches `./version.json?t=<timestamp>`, compares against `CURRENT_VERSION`, and shows a bilingual `[Update Now]` / `[Päivitä nyt]` button that performs a cache-busted reload while keeping `localStorage`.

## 6-Phase Modular Roadmap
Build ONLY ONE phase per prompt/session and keep modules separated inside `src/`:
1. **Phase 1:** Vite setup (`package.json`, `vite.config.js` with `base: './'`, `public/version.json`), bilingual UI, Cookie Consent, `localStorage` progression, Main Menu update checker, and a debug "Simulate Level Complete" button.
2. **Phase 2:** Three.js scene (`src/game.js`), room walls/floor, blocky Roblox-style player, 3rd-person rotatable camera, WASD/Arrow movement, Shift sneak, Space jump, and wall collision.
3. **Phase 3:** Spinning diamonds, front door escape, interactive hiding spots (wardrobes/beds/sofas), and single-use mess objects (juice pitcher/book stack).
4. **Phase 4:** Homeowner AI (`src/ai.js`), waypoint patrol, visible floor vision-cone, catch state, and mess distraction behavior (`?` alert + 8–10s cleanup timer bar).
5. **Phase 5:** Multi-house level definitions (`src/levels.js`) with at least 2 distinct houses connected to progression.
6. **Phase 6:** Web Audio API procedural sound effects (`src/audio.js`), mobile touch controls, and complete English `README.md`.

## Headless Browser Testing (Chromium)
- When verifying UI or 3D WebGL rendering via headless Chromium inside this container, always pass:
  `chromium --headless --no-sandbox --disable-gpu-sandbox --use-gl=angle --use-angle=swiftshader --window-size=1280,720`
- Only open local dev/preview URLs (`http://localhost:5173` or `http://localhost:4173`) with `--no-sandbox`.
