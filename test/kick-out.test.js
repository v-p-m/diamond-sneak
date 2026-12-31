import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import './helpers/canvas-stub.js';
import { createDiamonds } from '../src/diamonds.js';
import { createHomeowners } from '../src/homeowners.js';
import { buildHouse } from '../src/house.js';
import { createKickOut, getFall, getLoot } from '../src/kick-out.js';
import { LEVELS } from '../src/levels.js';
import { createNoise } from '../src/noise.js';
import { createPlayer } from '../src/player.js';

const FRAME = 1 / 30;
const SILENCE = { reaches: () => false };
const getPlaces = (homeowners) => homeowners.positions.map(({ x, y, z }) => [x, y, z]);

/** A house where somebody has just caught the player. */
function catchPlayer(layout, mode = 'normal') {
  const house = buildHouse(layout);
  house.reset();
  const homeowners = createHomeowners(house);
  homeowners.reset({ mode });
  const start = getPlaces(homeowners);
  const player = createPlayer(createNoise());
  // Right in front of the last person, who is upstairs in some houses.
  player.position.copy(homeowners.positions.at(-1));
  assert.equal(homeowners.update(FRAME, player, SILENCE), true);
  homeowners.sendHome({ mode });
  const kickOut = createKickOut(player);
  kickOut.start({ house, homeowners });
  return { house, homeowners, player, kickOut, start };
}

/** Returns how long it takes until the player can move again. */
function finish({ kickOut }, isEager = false, onFrame = () => {}) {
  let time = 0;
  let done = false;
  while (!done) {
    done = kickOut.update(FRAME, isEager);
    time += FRAME;
    onFrame(done);
    assert.ok(time < 5, 'the player gets up again');
  }
  return time;
}

describe('a caught player', () => {
  LEVELS.forEach((layout, index) => {
    test(`lands on the lawn of house ${index + 1}, and can walk straight in again`, () => {
      const scene = catchPlayer(layout);
      const { house, homeowners, player, kickOut, start } = scene;
      const { exit, yardArea, yardSpawn } = house;
      let wasShut = false;
      finish(scene, false, (done) => {
        const { x, y, z } = player.position;
        assert.ok(z > exit.bounds.max.z && z < yardArea.maxZ, 'stays in the yard');
        assert.equal(x, yardSpawn.x);
        assert.ok(y >= 0);
        if (!exit.isOpen) wasShut = true;
        // Nobody disappears in plain sight.
        if (done) assert.equal(wasShut, true);
      });
      assert.equal(kickOut.active, false);
      assert.equal(exit.isOpen, true);
      assert.deepEqual({ x: player.position.x, z: player.position.z }, yardSpawn);
      assert.equal(player.position.y, 0);

      homeowners.reset({ mode: 'normal' });
      assert.deepEqual(getPlaces(homeowners), start);
      assert.equal(homeowners.hasNoticed, false);
    });
  });

  test('can get up sooner by moving', () => {
    const patient = finish(catchPlayer(LEVELS[0]));
    const eager = finish(catchPlayer(LEVELS[0]), true);
    assert.ok(eager < patient - 0.3, `${eager} s and ${patient} s`);
  });

  test('moves smoothly, without any jumps', () => {
    let last = getFall(0);
    for (let time = 0.01; time < 2.5; time += 0.01) {
      const next = getFall(time);
      assert.ok(Math.abs(next.way - last.way) < 0.03, `way at ${time}`);
      assert.ok(Math.abs(next.y - last.y) < 0.1, `height at ${time}`);
      assert.ok(Math.abs(Math.sin(next.pitch) - Math.sin(last.pitch)) < 0.1, `pitch at ${time}`);
      last = next;
    }
    assert.deepEqual(getFall(3), { way: 1, y: 0, pitch: 0, turn: Math.PI, sit: 0 });
  });
});

describe('the diamonds of a caught player', () => {
  test('go back, except in easy mode, where one is always left to find', () => {
    for (const mode of ['normal', 'hard']) assert.equal(getLoot(mode, 3, 5).kept, 0);
    assert.deepEqual(getLoot('easy', 0, 5), { kept: 0, hint: 'hint-caught' });
    assert.deepEqual(getLoot('easy', 3, 5), { kept: 3, hint: 'hint-caught-kept' });
    assert.deepEqual(getLoot('easy', 5, 5), { kept: 4, hint: 'hint-caught-dropped' });
    assert.deepEqual(getLoot('easy', 1, 1), { kept: 0, hint: 'hint-caught' });
  });

  test('the ones found first are kept', () => {
    const spots = [{ x: 0, z: 0 }, { x: 5, z: 0 }, { x: 10, z: 0 }];
    const diamonds = createDiamonds(spots);
    for (const x of [10, 0, 5]) diamonds.collectNear({ x, y: 0, z: 0 });
    assert.equal(diamonds.allFound, true);
    diamonds.reset(2);
    assert.deepEqual(diamonds.missing.map(({ x }) => x), [5]);
    diamonds.collectNear({ x: 5, y: 0, z: 0 });
    assert.equal(diamonds.allFound, true);
    diamonds.reset();
    assert.equal(diamonds.found, 0);
  });
});
