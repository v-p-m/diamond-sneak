# Diamond Sneak / Timanttihiippari

## Tech Stack & Build Workflow
- **Bundler:** Vite (vanilla JavaScript, zero external CDNs).
- **3D Engine:** Local `three` installed via npm (`npm install three`).
- **Deployment Target:** Static `dist/` folder built via `npm run build` (`vite.config.js` must set `base: './'` so `dist/` works in any subfolder on a web server).
- **Build With Every Commit:** When committing, also run `npm run build`, after any version bump, so that `dist/` always matches the latest commit. `dist/` itself is not committed.
- **Static Public Assets:** Place `version.json` inside `public/version.json` so Vite copies it directly to `dist/version.json` untouched.
- **Language Standards:** All code, comments, commit notes, and `README.md` documentation MUST be written in English.

## Game Specifications
- **Target Audience:** 7+ years old. Bright, colorful, cartoonish Roblox-inspired low-poly 3D aesthetic. No scary elements or violence.
- **Bilingual In-Game UI (EN / FI):** Instant toggle in Main Menu and the Pause dialog (not in the HUD, which stays clear for touch controls):
  - Title: "Diamond Sneak" / "Timanttihiippari"
  - Start: "Play" / "Pelaa"
  - HUD: "Diamonds: X/Y" / "Timantit: X/Y"
  - Actions: "[E] Hide" / "[E] Piiloudu", "[E] Leave Hiding" / "[E] Poistu piilosta", "[E] Mess up" / "[E] Sotke", "[E] Open the door" / "[E] Avaa ovi", "[E] Go upstairs" / "[E] Mene yläkertaan", "[E] Go downstairs" / "[E] Mene alakertaan", "[E] Get in" / "[E] Nouse autoon", "[E] Get out" / "[E] Nouse autosta", "[E] Go to the house" / "[E] Mene talolle", "[E] Go to the bakery" / "[E] Mene leipomoon", "[E] Daily challenge" / "[E] Päivän haaste", "[E] Change clothes" / "[E] Vaihda vaatteet", "[E] Paint the car" / "[E] Maalaa auto"
  - States: "Caught!" / "Jäit kiinni!", "Level Complete!" / "Taso läpäisty!", "Try Again" / "Yritä uudelleen", "Next House" / "Seuraava talo"
- **Storage & Consent:** Save unlocked level progression, best stars, daily challenge badges, the player's own houses, chosen hat, outfit and car colour, language, game mode (easy / normal / hard) and settings (music and effects volume, camera speed, camera mode) and the hints already seen in `localStorage` ONLY after user accepts the bilingual Cookie/Storage Consent banner.
- **Update Checker:** Main menu fetches `./version.json?t=<timestamp>`, compares against `CURRENT_VERSION`, and shows a bilingual `[Update Now]` / `[Päivitä nyt]` button that performs a cache-busted reload while keeping `localStorage`.

## Modular Roadmap
The phases, finished and planned, are in `docs/roadmap.md`. Read it before starting a phase, and update its status there when the phase is done.

Build ONLY ONE phase per prompt/session and keep modules separated inside `src/`.

## Headless Browser Testing (Chromium)
- When verifying UI or 3D WebGL rendering via headless Chromium inside this container, always pass:
  `chromium --headless --no-sandbox --disable-gpu-sandbox --use-gl=angle --use-angle=swiftshader --window-size=1280,720`
- Only open local dev/preview URLs (`http://localhost:5173` or `http://localhost:4173`) with `--no-sandbox`.
