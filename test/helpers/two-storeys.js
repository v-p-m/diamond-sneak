// The house with two homeowners on two storeys, for the tests of the stairs.

import assert from 'node:assert/strict';
import './canvas-stub.js';
import { KEEP_DISTANCE } from '../../src/ai.js';
import { createHomeowners } from '../../src/homeowners.js';
import { buildHouse } from '../../src/house.js';
import { LEVELS } from '../../src/levels.js';
import { getStorey, isSameStorey, STOREY_HEIGHT } from '../../src/storeys.js';

// Seeing takes time to work out, so not more often than needed.
export const FRAME = 1 / 30;
export const SILENCE = { reaches: () => false };
export const MODES = ['easy', 'normal', 'hard'];
const LAYOUT = LEVELS.find(({ upstairs, secondHomeowner }) => upstairs && secondHomeowner);
/** A player in a hiding spot on one of the storeys. */
export const hideOn = (storey) => ({ position: { x: 100, y: storey * STOREY_HEIGHT, z: 100 }, hidden: true, sneaking: false });

const distanceBetween = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const isClimbing = ({ y }) => y > 0 && y < STOREY_HEIGHT;

export function createScene(mode, change = () => {}) {
  const layout = structuredClone(LAYOUT);
  change(layout);
  const house = buildHouse(layout);
  house.reset();
  const homeowners = createHomeowners(house);
  homeowners.reset({ mode });
  function run(seconds, { player = hideOn(0), noise = () => SILENCE, check = () => {} } = {}) {
    for (let time = 0; time < seconds; time += FRAME) {
      house.messes.forEach((mess) => mess.animate(FRAME));
      homeowners.update(FRAME, player, noise(time));
      check(time);
    }
  }
  return { house, homeowners, run };
}

/** Check in every frame that they are apart, take turns on the stairs and keep moving. */
export function createWatch({ positions }, longestStand = 25) {
  const before = positions.map((position) => position.clone());
  const standing = [0, 0];
  const changes = [0, 0];
  const storeys = positions.map(getStorey);
  return {
    changes,
    check(time) {
      const when = `after ${time.toFixed(1)} seconds`;
      assert.ok(!positions.every(isClimbing), `Both are on the stairs ${when}`);
      if (isSameStorey(...positions) && !positions.some(isClimbing)) {
        const distance = distanceBetween(...positions);
        assert.ok(distance > KEEP_DISTANCE - 0.01, `They are ${distance} metres apart ${when}`);
      }
      positions.forEach((position, index) => {
        standing[index] = position.distanceTo(before[index]) > 1e-4 ? 0 : standing[index] + FRAME;
        before[index].copy(position);
        assert.ok(standing[index] < longestStand, `Number ${index + 1} is stuck ${when}`);
        if (getStorey(position) === storeys[index]) return;
        storeys[index] = getStorey(position);
        changes[index] += 1;
      });
    },
  };
}
