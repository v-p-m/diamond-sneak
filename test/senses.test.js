import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import './helpers/canvas-stub.js';
import { createHomeowners } from '../src/homeowners.js';
import { buildHouse } from '../src/house.js';
import { LEVELS } from '../src/levels.js';
import { createNoise } from '../src/noise.js';
import { createPlayer } from '../src/player.js';
import { createVision } from '../src/vision.js';

const FRAME = 1 / 60;
const STILL = { right: 0, forward: 0, sneak: false, jump: false };

describe('vision', () => {
  const EYE = { x: 0, z: 0 };
  const createSolid = (height) => ({
    bounds: { min: { x: -1, y: 0, z: 1 }, max: { x: 1, y: height, z: 1.3 } },
  });
  // Heading 0 looks towards +z.
  const sees = (vision, x, z) => vision.canSee(EYE, 0, { x, z });

  test('reaches 4.5 metres ahead, and not to the side or behind', () => {
    const vision = createVision([]);
    assert.equal(sees(vision, 0, 4.4), true);
    assert.equal(sees(vision, 0, 4.6), false);
    assert.equal(sees(vision, 1, 2), true);
    assert.equal(sees(vision, 2, 2), false);
    assert.equal(sees(vision, 0, -1), false);
  });

  test('is shorter with a smaller reach, as in a dark room', () => {
    const vision = createVision([]);
    vision.setReach(0.5);
    assert.equal(sees(vision, 0, 2.2), true);
    assert.equal(sees(vision, 0, 2.3), false);
  });

  test('is blocked by walls and closed doors, but not by low furniture', () => {
    assert.equal(sees(createVision([createSolid(2.6)]), 0, 3), false);
    assert.equal(sees(createVision([createSolid(0.8)]), 0, 3), true);
    const door = { ...createSolid(2.6), isOpen: false };
    const vision = createVision([door]);
    assert.equal(sees(vision, 0, 3), false);
    door.isOpen = true;
    assert.equal(sees(vision, 0, 3), true);
  });
});

describe('noise', () => {
  /** Whether somebody `distance` metres from the player hears them at any time. */
  function isHeard(controls, distance, seconds = 1) {
    const noise = createNoise();
    const player = createPlayer(noise);
    player.spawn({ x: 0, z: 0 });
    let heard = false;
    for (let time = 0; time < seconds; time += FRAME) {
      // Jump only once.
      const jump = controls.jump === true && time === 0;
      player.update(FRAME, { ...STILL, ...controls, jump }, 0, []);
      noise.update(FRAME, player.position);
      heard ||= noise.reaches({ x: player.position.x + distance, z: player.position.z });
    }
    return heard;
  }

  test('running is heard up to 3 metres away', () => {
    assert.equal(isHeard({ forward: 1 }, 2.8), true);
    assert.equal(isHeard({ forward: 1 }, 3.1), false);
  });

  test('sneaking, standing still and a sneaky landing are silent', () => {
    assert.equal(isHeard({ forward: 1, sneak: true }, 0), false);
    assert.equal(isHeard({}, 0), false);
    assert.equal(isHeard({ jump: true, sneak: true }, 0), false);
  });

  test('landing is heard farther away than running', () => {
    assert.equal(isHeard({ jump: true }, 4), true);
    assert.equal(isHeard({ jump: true }, 4.6), false);
  });
});

describe('homeowner', () => {
  const FAR_AWAY = { position: { x: 100, y: 0, z: 100 }, hidden: false, sneaking: false };
  const silence = { reaches: () => false };

  function createScene() {
    const house = buildHouse(LEVELS[0]);
    house.reset();
    const homeowner = createHomeowners(house);
    homeowner.reset({ mode: 'normal' });
    return { house, homeowner };
  }

  test('comes to look at a noise', () => {
    const { homeowner } = createScene();
    const noise = { reaches: () => true, position: { x: -4, z: 2 } };
    homeowner.update(FRAME, FAR_AWAY, noise);
    let nearest = Infinity;
    for (let time = 0; time < 15; time += FRAME) {
      homeowner.update(FRAME, FAR_AWAY, silence);
      const { x, z } = homeowner.positions[0];
      nearest = Math.min(nearest, Math.hypot(x - noise.position.x, z - noise.position.z));
    }
    assert.ok(nearest < 0.1, `Only got within ${nearest} metres`);
  });

  test('cleans up a mess', () => {
    const { house, homeowner } = createScene();
    const [mess] = house.messes;
    mess.makeMess();
    for (let time = 0; time < 2; time += FRAME) {
      mess.animate(FRAME);
      homeowner.update(FRAME, FAR_AWAY, silence);
    }
    assert.equal(mess.needsCleaning, true);
    for (let time = 0; time < 28; time += FRAME) homeowner.update(FRAME, FAR_AWAY, silence);
    assert.equal(mess.needsCleaning, false);
  });

  test('catches a player who comes too close, but not one who hides', () => {
    for (const hidden of [false, true]) {
      const { homeowner } = createScene();
      const { x, z } = homeowner.positions[0];
      const player = { position: { x: x + 0.3, y: 0, z }, hidden, sneaking: false };
      assert.equal(homeowner.update(FRAME, player, silence), !hidden);
    }
  });
});
