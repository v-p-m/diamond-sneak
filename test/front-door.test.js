import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import './helpers/canvas-stub.js';
import * as THREE from 'three';
import { createLayout, EMPTY_BLUEPRINT } from '../src/blueprint.js';
import { createHomeowners } from '../src/homeowners.js';
import { DIRECTIONS, jump, walk } from '../src/house-check.js';
import { buildHouse } from '../src/house.js';
import { createInteractions } from '../src/interactions.js';
import { LEVELS } from '../src/levels.js';

const [, , OUT, IN] = DIRECTIONS;
const STEPS = 60;

/** Walk one way until `isDone`, or until something is in the way. */
function walkTo(from, direction, solids, isDone) {
  let place = { y: 0, ...from };
  for (let step = 0; step < STEPS && !isDone(place); step += 1) {
    place = walk(place, direction, solids).position;
  }
  return place;
}

function openHouse(layout) {
  const house = buildHouse(layout);
  house.reset();
  return house;
}

const HOUSES = [
  ...LEVELS.map((layout, index) => [`house ${index + 1}`, layout]),
  ['a house of the player', createLayout(EMPTY_BLUEPRINT, 0)],
];

describe('the front door', () => {
  for (const [name, layout] of HOUSES) {
    test(`leads straight into ${name} and out again`, () => {
      const house = openHouse(layout);
      const { exit, outdoorSolids, solids, yardSpawn } = house;
      const inside = (place) => exit.isInside(place);
      const outside = (place) => exit.isOutside(place);

      const atDoor = walkTo(yardSpawn, IN, outdoorSolids, inside);
      assert.ok(outside(atDoor) || atDoor.z > exit.bounds.max.z, 'the closed door stops the player');
      assert.equal(inside(atDoor), false);
      exit.open();
      const entered = walkTo(atDoor, IN, outdoorSolids, inside);
      assert.equal(inside(entered), true);

      exit.close();
      assert.equal(outside(walkTo(entered, OUT, solids, outside)), false);
      exit.open();
      assert.equal(outside(walkTo(entered, OUT, solids, outside)), true);

      // The same house again, when the player starts over.
      house.reset();
      assert.equal(exit.isOpen, false);
      assert.equal(inside(walkTo(yardSpawn, IN, outdoorSolids, inside)), false);
    });
  }

  test('nobody sees the player who has just walked in', () => {
    LEVELS.forEach((layout, index) => {
      const house = openHouse(layout);
      const { exit } = house;
      const place = { x: layout.exit.x, y: 0, z: layout.exit.z - 1.65 };
      assert.equal(exit.isInside(place), true);
      const homeowners = createHomeowners(house);
      homeowners.reset({ mode: 'hard' });
      const player = { position: place, hidden: false, sneaking: false };
      // Time to look around.
      for (let time = 0; time < 5; time += 1 / 30) {
        homeowners.update(1 / 30, player, { reaches: () => false });
        assert.equal(homeowners.hasNoticed, false, `house ${index + 1} after ${time.toFixed(1)} s`);
      }
    });
  });

  test('only the front door can be used from the yard', () => {
    const house = openHouse(LEVELS[0]);
    const { exit } = house;
    const player = { position: new THREE.Vector3(LEVELS[0].exit.x, 0, exit.bounds.max.z + 0.5) };
    const interactions = createInteractions({ house, player, diamonds: { allFound: false } });
    const action = interactions.current({ outdoors: true });
    assert.equal(action.key, 'openDoor');
    action.run();
    assert.equal(exit.isOpen, true);
    assert.equal(interactions.current({ outdoors: true }), null);
  });

  test('nobody walks or jumps out of the yard, or into the house beside the door', () => {
    for (const layout of [LEVELS[0], LEVELS[10]]) {
      const { outdoorSolids, yardSpawn, yardArea, area } = openHouse(layout);
      const known = new Set();
      const places = [{ ...yardSpawn, y: 0 }];
      for (const place of places) {
        const isInYard =
          place.x > yardArea.minX && place.x < yardArea.maxX && place.z > yardArea.minZ && place.z < yardArea.maxZ;
        const isInHouse =
          place.x > area.minX && place.x < area.maxX && place.z > area.minZ && place.z < area.maxZ;
        assert.ok(isInYard && !isInHouse, JSON.stringify(place));
        assert.equal(place.y, 0, 'nothing in the yard can be climbed');
        for (const direction of DIRECTIONS) {
          const { position, blocked } = walk(place, direction, outdoorSolids);
          const next = [position];
          if (blocked) next.push(jump(place, direction, Infinity, outdoorSolids));
          for (const to of next) {
            const key = `${Math.round(to.x / 0.25)},${Math.round(to.z / 0.25)}`;
            if (known.has(key)) continue;
            known.add(key);
            places.push(to);
          }
        }
      }
      // All the way round the house.
      assert.ok(places.some(({ z }) => z < area.minZ), 'the back yard can be reached');
    }
  });
});
