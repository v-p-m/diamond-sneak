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
- **Storage & Consent:** Save unlocked level progression, best stars, chosen hat and outfit, language and game mode (easy / normal / hard) in `localStorage` ONLY after user accepts the bilingual Cookie/Storage Consent banner.
- **Update Checker:** Main menu fetches `./version.json?t=<timestamp>`, compares against `CURRENT_VERSION`, and shows a bilingual `[Update Now]` / `[Päivitä nyt]` button that performs a cache-busted reload while keeping `localStorage`.

## Modular Roadmap
Build ONLY ONE phase per prompt/session and keep modules separated inside `src/`:
1. **Phase 1:** Vite setup (`package.json`, `vite.config.js` with `base: './'`, `public/version.json`), bilingual UI, Cookie Consent, `localStorage` progression, Main Menu update checker, and a debug "Simulate Level Complete" button.
2. **Phase 2:** Three.js scene (`src/game.js`), room walls/floor, blocky Roblox-style player, 3rd-person rotatable camera, WASD/Arrow movement, Shift sneak, Space jump, and wall collision.
3. **Phase 3:** Spinning diamonds, front door escape, interactive hiding spots (wardrobes/beds/sofas), and single-use mess objects (juice pitcher/book stack).
4. **Phase 4:** Homeowner AI (`src/ai.js`), waypoint patrol, visible floor vision-cone, catch state, and mess distraction behavior (`?` alert + 8–10s cleanup timer bar).
5. **Phase 5:** Multi-house level definitions (`src/levels.js`) with at least 2 distinct houses connected to progression.
6. **Phase 6:** Web Audio API procedural sound effects (`src/audio.js`), mobile touch controls, and complete English `README.md`.

All phases (1-12) are done:

7. **Phase 7:** Star ratings and pause. Up to three stars per house (escaped, never noticed, beat the target time), best result shown in the menu and saved under the existing consent rule. Pause button that keeps the current attempt.
8. **Phase 8:** Noise. Running and landing from a jump nearby make the homeowner stop, show `?` and come to look; sneaking is silent. A soft ring around the player shows how far the noise carries.
9. **Phase 9:** Squeaky-floor house: a new house with floor tiles that make noise when stepped on (uses Phase 8).
10. **Phase 10:** Help for young players: short bilingual tutorial hints in the first house, and an easy mode with a slower homeowner and more time before being caught.
11. **Phase 11:** More houses, each with one new idea: key and locked room, sleepy dog or robot vacuum, night house with light switches that shrink the homeowner's vision.
12. **Phase 12:** Extras: hats and outfits unlocked with stars, and quiet procedural background music that gets tenser when the player is nearly spotted (never scary).

## Headless Browser Testing (Chromium)
- When verifying UI or 3D WebGL rendering via headless Chromium inside this container, always pass:
  `chromium --headless --no-sandbox --disable-gpu-sandbox --use-gl=angle --use-angle=swiftshader --window-size=1280,720`
- Only open local dev/preview URLs (`http://localhost:5173` or `http://localhost:4173`) with `--no-sandbox`.
