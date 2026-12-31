import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import './helpers/canvas-stub.js';
import { createHomeowners } from '../src/homeowners.js';
import { buildHouse } from '../src/house.js';
import { LEVELS } from '../src/levels.js';

const FRAME = 1 / 60;
const FAR_AWAY = { position: { x: 100, y: 0, z: 100 }, hidden: false, sneaking: false };
const SILENCE = { reaches: () => false };
const TWO_PEOPLE = LEVELS.find(({ secondHomeowner }) => secondHomeowner);

const distanceBetween = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

describe('two homeowners', () => {
  function createScene(change = () => {}) {
    const layout = structuredClone(TWO_PEOPLE);
    change(layout);
    const house = buildHouse(layout);
    house.reset();
    const homeowners = createHomeowners(house);
    homeowners.reset({ mode: 'normal' });
    /** Let time pass, and call `check` after every frame. */
    function run(seconds, { noise = SILENCE, player = FAR_AWAY, check = () => {} } = {}) {
      for (let time = 0; time < seconds; time += FRAME) {
        house.messes.forEach((mess) => mess.animate(FRAME));
        homeowners.update(FRAME, player, noise);
        check();
      }
    }
    return { house, homeowners, run };
  }

  /** How close each of them gets to a place in some seconds. */
  function measureNearest({ homeowners, run }, place, seconds) {
    const nearest = homeowners.positions.map(() => Infinity);
    run(seconds, {
      check() {
        homeowners.positions.forEach((position, index) => {
          nearest[index] = Math.min(nearest[index], distanceBetween(position, place));
        });
      },
    });
    return nearest;
  }

  test('only the nearest one cleans up a mess', () => {
    const scene = createScene();
    const mess = scene.house.messes[1];
    mess.makeMess();
    const nearest = measureNearest(scene, mess.spill, 25);
    assert.equal(mess.needsCleaning, false);
    assert.equal(nearest.filter((distance) => distance < 1).length, 1);
  });

  test('two messes are cleaned up at the same time, and a third one has to wait', () => {
    const { house, run } = createScene();
    house.messes.forEach((mess) => mess.makeMess());
    let mostLeftAtOnce = 0;
    let previous = 3;
    run(60, {
      check() {
        const left = house.messes.filter(({ needsCleaning }) => needsCleaning).length;
        if (left !== previous) mostLeftAtOnce = Math.max(mostLeftAtOnce, left);
        previous = left;
      },
    });
    assert.equal(previous, 0);
    assert.equal(mostLeftAtOnce, 2);
  });

  test('a new try forgets the messes of the last one', () => {
    const { house, homeowners, run } = createScene();
    const mess = house.messes[1];
    for (let round = 0; round < 2; round += 1) {
      house.reset();
      homeowners.reset({ mode: 'normal' });
      mess.makeMess();
      run(25);
      assert.equal(mess.needsCleaning, false, `Not cleaned in try ${round + 1}`);
    }
  });

  test('only the nearest one goes to look at a noise', () => {
    const scene = createScene();
    // Close to the second one, who starts in the back left room.
    const place = { x: -6, z: -3.5 };
    scene.homeowners.update(FRAME, FAR_AWAY, { reaches: () => true, position: place });
    const [first, second] = measureNearest(scene, place, 5);
    assert.ok(second < 0.1, `The nearest one only got within ${second} metres`);
    assert.ok(first > 5, `The other one came too, to ${first} metres`);
  });

  test('they get past each other when they meet', () => {
    // The same way in opposite directions, so that they have to meet.
    const ends = [{ x: 0, z: 4.4 }, { x: 7, z: 4.4 }];
    const { homeowners, run } = createScene((layout) => {
      layout.patrol = ends;
      layout.secondHomeowner.patrol = [...ends].reverse();
    });
    let closest = Infinity;
    const visited = [0, 1].map(() => new Set());
    run(20, {
      check() {
        const [a, b] = homeowners.positions;
        closest = Math.min(closest, distanceBetween(a, b));
        homeowners.positions.forEach((position, index) => {
          ends.forEach((end, name) => {
            if (distanceBetween(position, end) < 0.4) visited[index].add(name);
          });
        });
      },
    });
    assert.ok(visited.every(({ size }) => size === 2), 'Somebody did not get to the other end');
    assert.ok(closest > 0.5, `They walked through each other, ${closest} metres apart`);
  });

  test('both of them can catch the player', () => {
    for (const index of [0, 1]) {
      const { homeowners } = createScene();
      const { x, z } = homeowners.positions[index];
      const player = { position: { x: x + 0.3, y: 0, z }, hidden: false, sneaking: false };
      assert.equal(homeowners.update(FRAME, player, SILENCE), true);
      assert.equal(homeowners.hasNoticed || homeowners.getTension(player) > 0, true);
    }
  });
});
