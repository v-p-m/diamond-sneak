import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import * as THREE from 'three';
import './helpers/canvas-stub.js';
import { MODES } from '../src/ai.js';
import { createHomeowners } from '../src/homeowners.js';
import { buildHouse } from '../src/house.js';
import { LEVELS } from '../src/levels.js';
import { createVision } from '../src/vision.js';

const LAYOUT = LEVELS.find(({ shop }) => shop === 'bakery');
const [CAFE, BAKERY] = LAYOUT.floors;
const STEP = 1 / 30;
const ROUND_SECONDS = 90;
const SILENCE = { reaches: () => false };

const isIn = ({ x, z }, room) => Math.abs(x - room.x) < room.w / 2 && Math.abs(z - room.z) < room.d / 2;

/** Call `look` with the place and the heading of the clerk during a whole round. */
function watchRound(mode, look) {
  const house = buildHouse(LAYOUT);
  house.reset();
  const homeowners = createHomeowners(house);
  homeowners.reset({ mode });
  const vision = createVision(house.storeys[0].solids);
  vision.setReach(MODES[mode].reach);
  const nobody = { position: { x: 100, y: 0, z: 100 }, hidden: true, sneaking: true };
  const [{ children: [{ position, rotation }] }] = homeowners.group.children;
  for (let time = 0; time < ROUND_SECONDS; time += STEP) {
    homeowners.update(STEP, nobody, SILENCE);
    look(position, (place) => vision.canSee(position, rotation.y, place));
  }
}

describe('the bakery', () => {
  test('has one diamond, in the bakery behind the café with the front door', () => {
    assert.equal(LAYOUT.diamonds.length, 1);
    assert.ok(isIn(LAYOUT.diamonds[0], BAKERY));
    assert.ok(isIn(LAYOUT.spawn, CAFE));
  });

  for (const mode of Object.keys(MODES)) {
    test(`the clerk minds both rooms in ${mode} mode, and looks over the counter`, () => {
      const counter = LAYOUT.furniture.find(({ type }) => type === 'pastryCounter');
      const customer = { x: counter.x, z: counter.z + 1 };
      const visited = new Set();
      let seesCustomer = false;
      let seesDoor = false;
      watchRound(mode, (position, canSee) => {
        if (isIn(position, CAFE)) visited.add('café');
        if (isIn(position, BAKERY)) visited.add('bakery');
        if (position.z < counter.z && isIn(position, CAFE)) seesCustomer ||= canSee(customer);
        seesDoor ||= canSee(LAYOUT.spawn);
      });
      assert.deepEqual([...visited].sort(), ['bakery', 'café']);
      assert.equal(seesCustomer, true);
      assert.equal(seesDoor, false);
    });
  }

  test('no window or painting is behind an oven', () => {
    const house = buildHouse(LAYOUT);
    const ovens = LAYOUT.furniture.filter(({ type }) => type === 'oven');
    const back = house.walls.find(({ bounds }) => bounds.max.z < -6.9).object;
    back.updateWorldMatrix(true, true);
    for (const { x } of ovens) {
      // The wall itself is hit first, and not the meadow through a window.
      const ray = new THREE.Raycaster(new THREE.Vector3(x, 1.5, -6.5), new THREE.Vector3(0, 0, -1));
      const [hit] = ray.intersectObject(back);
      assert.ok(hit && Math.abs(hit.point.z + 7) < 0.05, `the wall behind the oven at ${x}`);
    }
  });
});
