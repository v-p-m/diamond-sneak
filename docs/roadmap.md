# Diamond Sneak roadmap

Build one phase per session and keep modules separated inside `src/`. When a
phase is finished, move it to **Done**.

| Phase | Content | Status |
| --- | --- | --- |
| 1-12 | The game as it is in version 0.10.1 | Done |
| 13 | Automated tests and house checks | Next |
| 14 | More houses | Planned |
| 15 | Daily challenge | Planned |
| 16 | House builder | Planned |
| 17 | Settings and accessibility | Planned |

## Planned

### Phase 13: Automated tests and house checks

Catch broken houses and old bugs before players do. The project has no tests yet.

- An `npm test` command.
- House checks for every entry in `LEVELS`: all diamonds, keys and doors can be
  reached, patrol routes do not pass through walls or furniture, and all texts
  exist in English and Finnish.
- Logic tests for collision, vision, noise, and saving only after consent.
- A quick browser test that starts each house and fails on errors.

**Done when:** `npm test` passes for all existing houses, and fails if a diamond
is moved to a place that cannot be reached.

### Phase 14: More houses

New houses that combine ideas the game already has.

- For example, a night house with squeaky floors, or a robot vacuum in a house
  with a locked room.
- Possibly a house with two homeowners. This needs changes to the homeowner code.
- New houses go to the end of `LEVELS`, because progress is saved by position.

**Done when:** the new houses pass the phase 13 checks and can be finished in
easy, normal and hard mode.

### Phase 15: Daily challenge

A reason to come back: one house a day with a twist.

- The date picks the house and the twist, so no server is needed.
- Twists such as "no running" or "lights out".
- A small badge as the reward, saved only after storage consent.

**Done when:** everyone gets the same challenge on the same date, and it does not
change the normal stars or unlocked houses.

### Phase 16: House builder

Players place walls, furniture and diamonds, and then play their own house. This
is the largest planned phase and may need to be split.

- Simple building on a grid, with mouse and touch.
- The phase 13 house checks tell the player, in friendly words, if the house
  cannot be finished.
- Houses are saved on the device only, and only after storage consent.

**Done when:** a player can build, save, reopen and finish a house without help.

### Phase 17: Settings and accessibility

- Separate volumes for music and sound effects.
- Camera sensitivity.
- Gamepad support.

**Done when:** all settings work in both languages, and are saved only after
storage consent.

## Done

1. **Phase 1:** Vite setup (`package.json`, `vite.config.js` with `base: './'`, `public/version.json`), bilingual UI, Cookie Consent, `localStorage` progression, Main Menu update checker, and a debug "Simulate Level Complete" button.
2. **Phase 2:** Three.js scene (`src/game.js`), room walls/floor, blocky Roblox-style player, 3rd-person rotatable camera, WASD/Arrow movement, Shift sneak, Space jump, and wall collision.
3. **Phase 3:** Spinning diamonds, front door escape, interactive hiding spots (wardrobes/beds/sofas), and single-use mess objects (juice pitcher/book stack).
4. **Phase 4:** Homeowner AI (`src/ai.js`), waypoint patrol, visible floor vision-cone, catch state, and mess distraction behavior (`?` alert + 8–10s cleanup timer bar).
5. **Phase 5:** Multi-house level definitions (`src/levels.js`) with at least 2 distinct houses connected to progression.
6. **Phase 6:** Web Audio API procedural sound effects (`src/audio.js`), mobile touch controls, and complete English `README.md`.
7. **Phase 7:** Star ratings and pause. Up to three stars per house (escaped, never noticed, beat the target time), best result shown in the menu and saved under the existing consent rule. Pause button that keeps the current attempt.
8. **Phase 8:** Noise. Running and landing from a jump nearby make the homeowner stop, show `?` and come to look; sneaking is silent. A soft ring around the player shows how far the noise carries.
9. **Phase 9:** Squeaky-floor house: a new house with floor tiles that make noise when stepped on (uses Phase 8).
10. **Phase 10:** Help for young players: short bilingual tutorial hints in the first house, and an easy mode with a slower homeowner and more time before being caught.
11. **Phase 11:** More houses, each with one new idea: key and locked room, sleepy dog or robot vacuum, night house with light switches that shrink the homeowner's vision.
12. **Phase 12:** Extras: hats and outfits unlocked with stars, and quiet procedural background music that gets tenser when the player is nearly spotted (never scary).
