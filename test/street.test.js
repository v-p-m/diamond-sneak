import assert from 'node:assert/strict';
import { beforeEach, describe, test } from 'node:test';
import './helpers/canvas-stub.js';
import { LEVELS } from '../src/levels.js';
import { createNoise } from '../src/noise.js';
import { createPlayer } from '../src/player.js';
import { buildStreet } from '../src/street.js';
import { createStreetGame } from '../src/street-game.js';

const STEP = 1 / 30;
const IDLE = { right: 0, forward: 0, sneak: false, jump: false, interact: false };

/** The camera is not needed, only the way that it looks. */
const createRig = () => ({ yaw: 0, used: false, reset() {}, glideTo() {}, update() {} });

describe('the street', () => {
  let player;
  let street;
  beforeEach(() => {
    player = createPlayer(createNoise());
    street = createStreetGame({ player, rig: createRig(), levels: LEVELS });
  });

  const press = (controls) => street.update(STEP, { ...IDLE, ...controls });
  const getPrompt = () => street.getStatus().prompt?.key ?? null;
  /** Hold the controls until `isDone`, and fail if it takes too long. */
  function hold(controls, isDone, seconds = 40) {
    for (let time = 0; time < seconds; time += STEP) {
      if (isDone()) return;
      press(controls);
    }
    assert.fail(`waited too long, at ${player.position.x}, ${player.position.z}: ${getPrompt()}`);
  }
  const start = (level, unlockedLevel) => street.start({ level, unlockedLevel });

  function getIn() {
    hold({ right: 1 }, () => getPrompt() === 'getIn');
    press({ interact: true });
    assert.equal(street.getStatus().driving, true);
  }

  /** From the car to the gate of a house, and the prompt there. */
  function driveTo(level) {
    const { bay } = buildStreet(LEVELS).plots[level - 1];
    const direction = Math.sign(bay.x - player.position.x);
    // Brakes in time.
    hold({ right: direction }, () => (bay.x - player.position.x) * direction < 4);
    hold({}, () => getPrompt() === 'getOut');
    press({ interact: true });
    assert.equal(street.getStatus().driving, false);
    // Walk to the fence, and along it to the gate.
    for (let count = 0; count < 60; count += 1) press({ forward: 1 });
    const side = Math.sign(bay.x - player.position.x);
    hold({ right: side }, () => (bay.x - player.position.x) * side < 0.2);
  }

  test('drives from the first house to the last one, and goes in', () => {
    start(1, LEVELS.length);
    getIn();
    driveTo(LEVELS.length);
    assert.equal(getPrompt(), 'visitHouse');
    assert.equal(press({ interact: true }), LEVELS.length);
  });

  test('a locked house only tells that it is locked', () => {
    start(2, 2);
    getIn();
    driveTo(3);
    assert.deepEqual(street.getStatus().prompt, { key: 'visitLocked', enabled: false });
    assert.equal(street.getStatus().hint, null);
    assert.equal(press({ interact: true }), null);
  });

  test('the hints lead to the car, to a house and in through the gate', () => {
    start(1, 2);
    assert.equal(street.getStatus().hint, 'hint-car');
    getIn();
    assert.equal(street.getStatus().hint, 'hint-drive');
    driveTo(2);
    assert.equal(street.getStatus().hint, 'hint-visit');
    assert.equal(press({ interact: true }), 2);
    // Back from the house.
    start(2, 3);
    assert.equal(street.getStatus().hint, null);
  });

  test('every house has a start where nothing is in the way', () => {
    LEVELS.forEach((_, index) => {
      start(index + 1, LEVELS.length);
      const { x, z } = player.position;
      press({ right: 1 });
      press({ forward: 1 });
      assert.ok(player.position.x > x && player.position.z < z, `house ${index + 1}`);
    });
  });

  test('the player on foot stays on the street and off the car', () => {
    const { area } = buildStreet(LEVELS);
    start(1, 1);
    for (const controls of [{ forward: 1 }, { right: -1 }, { forward: -1 }, { right: 1, forward: -1 }, { right: 1, forward: 1, jump: true }]) {
      for (let count = 0; count < 200; count += 1) {
        press(controls);
        const { x, y, z } = player.position;
        assert.ok(x > area.minX && x < area.maxX && z > area.minZ && z < area.maxZ, `${x}, ${z}`);
        assert.ok(y < 1.5);
      }
    }
  });

  test('nobody can get out of a car that goes fast', () => {
    start(1, 1);
    getIn();
    for (let count = 0; count < 30; count += 1) press({ right: 1 });
    assert.equal(getPrompt(), null);
    press({ right: 1, interact: true });
    assert.equal(street.getStatus().driving, true);
  });
});
