# Diamond Sneak roadmap

Build one phase per session and keep modules separated inside `src/`. When a
phase is finished, move it to **Done**.

| Phase | Content | Status |
| --- | --- | --- |
| 1-12 | The game as it is in version 0.10.1 | Done |
| 13 | Automated tests and house checks | Done |
| 14 | More houses | Done |
| 15 | Daily challenge | Done |
| 16 | House builder | Done |
| 17 | Settings and accessibility | Done |
| 18 | A house with two floors | Done |
| 19 | Two people meet and chat | Done |
| 20 | Two people, new layouts | Done |
| 21 | Two people in a night house | Done |
| 22 | Two people on two floors | Done |
| 23 | Walk in through the front door | Done |
| 24 | Kicked out | Done |
| 25 | Street and car | Done |
| 26 | One connected journey | Done |
| 27 | Car extras | Done |
| 28 | Town streets | Done |
| 29 | Town buildings | Done |
| 30 | Café and park | Done |
| 31 | Townspeople | Done |
| 32 | Traffic | Planned |
| 33 | Sneak into the bakery | Done |
| 34 | A home of the player's own | Done |

## Planned

Phase 32 goes on turning the street into a small, colourful town. These rules hold for it:

- Only one real house is in memory at a time. The town has simple fronts, as now.
- Everything is made in code, with no outside assets. Signs use pictures instead of words, so that they work in both languages.
- Nobody chases the player outdoors, so there are no hiding spots there.
- The town has to run smoothly with software WebGL too. Measure it in each phase.

1. **Phase 32: Traffic.** One or two slow cars drive round the blocks, and stop politely for the player, on foot or in the car. The car of the player bounces softly off them, which is new, because until now it only knows the edges of the roads. Tests check that nobody gets stuck.

New houses go to the end of `LEVELS`, because progress is saved by house number. Each one gets its own colours, a pair of homeowners who look different, and a short hint in both languages. It has to pass the house checks and the sneaking tests in every mode.

Ideas for later:

- Stairs and a second floor in the house builder.
- A second homeowner in the house builder.
- More hats and outfits for the stars of the new houses.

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
13. **Phase 13:** Automated tests (`npm test`): checks that every house can be finished and is fair, logic tests for collision, vision, noise, touch controls and saving only after consent, and a browser test that starts each house in headless Chromium.
14. **Phase 14:** Three houses that combine earlier ideas: a night house with squeaky floors, a locked room with a robot vacuum around the key, and a house with two homeowners (`src/homeowners.js`). New tests sneak through every house in easy, normal and hard mode without being seen.
15. **Phase 15:** Daily challenge (`src/challenge.js`): the date picks a house and a twist (no running, lights out, no hiding or no messes), with one badge a day. It does not change stars or unlocked houses. New tests sneak through the houses without hiding.
16. **Phase 16:** House builder (`src/blueprint.js`, `src/my-houses.js`, `src/builder-ui.js`): three houses of the player's own on a grid of 12 x 10 cells, with walls, furniture, hiding spots, messes, diamonds and the footsteps of the homeowner. The house checks moved to `src/house-check.js`, and tell in friendly words what to repair before the house can be played. Own houses give no stars. Locks, robots, light switches, squeaky tiles and a second homeowner cannot be built.
17. **Phase 17:** Settings (`src/settings.js`): separate volumes for music and sound effects, and the camera speed, in a dialog in the main menu and the pause dialog, saved only after consent. Game controllers (`src/gamepad.js`) work in the houses, and in all menus and the house builder (`src/gamepad-menu.js`). The touch controls and the HUD were rearranged for thumbs, and the language button moved from the HUD to the pause dialog.
18. **Phase 18:** House 11 has two floors (`src/storeys.js`, `src/stairs.js`, `src/routes.js`). Only the floor of the player is drawn, and upstairs fades in on the stairs. E climbs the stairs, and nobody notices the player there or for a second after. The homeowner walks round both floors, hears noises through the floor, and is announced by footprints at the stairs and in the HUD. The house checks and the sneaking tests also use the stairs. The house builder still makes houses with one floor.
19. **Phase 19:** Two homeowners who meet (`src/meetings.js`). They never walk through each other: one of them steps aside, or walks around the other. Sometimes they stop to chat (`src/chat.js`), with gibberish in two voices and pictures in speech bubbles (`src/speech-pictures.js`). A mess, a noise or seeing the player ends the chat. In house 10 the second round now goes through the front room, where the two meet.
20. **Phase 20:** Two more houses with two homeowners. House 12, neighbours: two halves joined by two doorways, with one person in each. They keep meeting at the doorway at the back, and while they chat the one at the front is free. House 13, follow the leader: both walk the same ring round the room in the middle, on opposite sides, and the player moves in the gap between them. New tests check that the neighbours meet and that the two on the ring stay apart in every mode.
21. **Phase 21:** House 14, two people in a night house. Every room has a light switch, and the rounds of the two share the big room in the middle, where they meet and chat. With the light off there, the player can slip past both of them. New tests check in every mode that they chat in that room, and that the dark hides the player from both.
22. **Phase 22:** House 15, two people on two floors. One lives downstairs and the other upstairs, and now and then each of them visits the other floor. They take turns on the stairs (`src/stairs-turns.js`): one waits a little way off while the other comes, and sometimes they chat there. The HUD shows one person for everybody on the other floor. New tests check in every mode that they pass at the stairs without getting stuck, and that the footprints and the HUD are right when both of them move between the floors.
23. **Phase 23:** Walk in through the front door (`src/front-door.js`). The player starts in the yard, opens the door with E and walks in, and the door shuts behind them. The clock, the homeowners and the robots wait until then. With all the diamonds the door opens again, and walking out completes the house, so the "Escape!" action is gone. The fence, trees and bushes stop the player, the gate is shut, and the whole front wall fades with the door. New tests walk through the door of every house, and check that nobody sees a player who has just come in.
24. **Phase 24:** Kicked out (`src/kick-out.js`). A caught player somersaults out of the front door, lands sitting on the lawn with stars around the head, and gets up again, while the homeowner waves them off from the doorway. The "Caught!" dialog is gone: a hint says it instead, the door swings open again, and the player walks straight in for a new try. The diamonds go back, but in easy mode the player keeps the ones found so far. Then the clock goes on and the "never noticed" star is lost, and if all were found, the last one falls back into the house. The mode button moved to the pause dialog, and works at once. New tests throw the player out of every house.
25. **Phase 25:** Street and car (`src/street-game.js`). **Drive a car** in the menu opens a street with simple fronts of all the houses (`src/street.js`, `src/street-house.js`), in the shapes and colours of the house buttons, and a car (`src/car.js`). The car goes where the player pushes, with keyboard, touch and game controller, and bounces softly off the edges of the road. At the gate of an open house, E loads the real house, and only one house is in memory at a time. A locked house has a grey number and says that it is locked. Leaving a house leads back to the street. New tests drive from the first house to the last one, and check that the car stays on the road.
26. **Phase 26:** One connected journey. **Play** starts on the street, in front of the newest open house, and replaces the **Drive a car** button. After a finished house, **Next House** leads to the street, where the camera shows the gate of the next house swinging open with confetti (`src/confetti.js`) and a fanfare. An arrow over the car points the way, and another one bounces at the gate. The player walks in through an open gate, with or without E. Locked houses have a shut gate with a smiling padlock on it (`src/street-gate.js`). Saved progress carries over, and the house list in the menu still goes straight into a house. New tests walk through open and shut gates, and follow the arrows to the next house.
27. **Phase 27:** Car extras. **Space**, or the jump button on a touch screen, sounds the horn. Five more colours for the car open with stars, in the **Outfits** dialog (`car` in `src/wardrobe.js`), and the colour is saved with the outfit. A flag with a medal (`src/street-signs.js`) waves at the house of the daily challenge, and E there starts the challenge, also at a locked house. Left of the first house, a side street with a sign leads to the three houses that the player has built. They are checked at the gate, and one that cannot be finished opens in the builder. New tests drive to every own house and back, and check that the car stays on the roads where they meet.
28. **Phase 28:** Town streets (`src/town.js`). Three streets with five houses each, the street of the player's own houses behind them, and three cross streets, instead of one long road. The crossings have zebra stripes, and signs for crossings, for giving way and for the way to the own houses, out of reach of the car. Six lots are free for phases 29 and 30: three in a row on the street of the own houses, and one on each of the others. They have a hedge instead of a fence. The arrow over the car finds the way along the streets and round the corners. When the next house is on another street, the camera flies over the roofs to its gate. New tests follow the arrow from each house to the next one, drive to every own house, and look for the way from everywhere to every lot. Measured with software WebGL at 960 x 540: 119 ms a frame when standing at the first house and 126 ms when driving, before it about 108 and 111 ms. There are 111 and 157 draw calls instead of 88 and 120.
29. **Phase 29:** Town buildings (`src/town-buildings.js`). Three townhouses wall to wall, a block of flats with balconies, a bakery with a pretzel over the door and a flower shop with buckets of flowers fill four of the free lots. They have no gate, number or arrow, and a hedge or flower boxes along the pavement stop the player there. Each one is one or two meshes, and fades when it is in front of the camera. The two lots that are left, on the street of the own houses, are side by side with one at a corner, for the café and the park of phase 30. New tests walk at every building, and check its size, its fading and how light it is. Measured with software WebGL at 960 x 540, before and after: 108 and 109 ms a frame at the first house, 116 and 119 ms in the car, and about 12 ms more right in front of a building. There are at most 6 more draw calls.
30. **Phase 30:** Café and park (`src/town-places.js`), on the two free lots beside each other. The player walks straight in from the street, without E. The café has a patio with three striped umbrellas, a pastry counter inside and a giant cup on the roof, which disappears while the player is under it. The park has a fountain with moving water, benches to jump on, trees and flowers. A gap in the hedge joins the two, and both entrances are wide enough to get past a parked car. The car stays on the street. New tests walk through the café and the park, wander around them at random without getting out or stuck, and check the fading and the water. Measured with software WebGL at 960 x 540, before and after: 102 and 103 ms a frame at the first house, 72 and 101 ms in front of the café, 77 and 96 ms in front of the park, and 120 ms inside the café. There are at most 27 more draw calls.
31. **Phase 31:** Townspeople (`src/townspeople.js`, `src/stroll-paths.js`). Eight people stroll on the pavements, one round each block and two on the street at the back, and three sit under the umbrellas of the café. They turn to the player and wave once when the player comes near, and one of them comes to meet the player at the start. They are not solid: they step aside for a player on foot, turn round when a parked car is in the way, and hop over the fence or onto the hedge when the car comes. New tests run and drive after them at random, and check that nobody is ever walked through or run over, that they wave at every house, and that they find the way again after a car has been parked on them. Measured with software WebGL at 960 x 540, before and after, the time to draw one frame: 134 and 131 ms at the first house, 121 and 122 ms in front of the café, and 134 and 137 ms on its patio, which is within the noise. There are at most 39 more draw calls, because people who are far away are not drawn.
33. **Phase 33:** Sneak into the bakery, built before phases 30 to 32. The bakery of phase 29 is now number 16, the last place to open. The café with its counter is in front, the bakery with the ovens and a storeroom are behind it, and the only diamond is at the far end. The clerk, in a chef hat, walks along the counter and round the back rooms. There is new furniture (`src/shop-furniture.js`), with bread cupboards and flour bins to hide in, a bag of flour to tip over, and a pretzel over the door (`src/shop-sign.js`). A level with `shop` has its own lot in `src/town.js`, so the houses keep theirs. New tests check that the clerk minds both rooms in every mode, sees over the counter, and never sees the front door.
34. **Phase 34:** A home of the player's own (`src/home.js`), built before phase 32, on the street at the back beside the café, in place of the block of flats. The player walks straight in from the street. E at the wardrobe opens the hats and clothes, and E at the paint pots in the garden opens the colours of the car, in the dialog that the **Outfits** button in the menu opened before. That button is gone. The street waits behind the dialog, and shows the new look at once. A hint tells about the home to a player who already knows the car. New tests walk to both places, wander around the home at random, and drive there in the browser to paint the car.
