// The house with one homeowner on each storey, and what the footprints and the HUD
// tell about them.

import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { createScene, createWatch, FRAME, hideOn, MODES } from './helpers/two-storeys.js';
import { getStorey } from '../src/storeys.js';

describe('the house with one person on each storey', () => {
  for (const mode of MODES) {
    test(`both stay mostly at home, and sometimes visit the other storey in ${mode} mode`, () => {
      const { homeowners, run } = createScene(mode);
      const watch = createWatch(homeowners);
      const atHome = [0, 0];
      let frames = 0;
      run(240, {
        check(time) {
          watch.check(time);
          frames += 1;
          homeowners.positions.forEach((position, index) => {
            if (getStorey(position) === index) atHome[index] += 1;
          });
        },
      });
      assert.ok(Math.min(...watch.changes) >= 2, `They took the stairs only ${watch.changes} times`);
      atHome.forEach((count) => assert.ok(count / frames > 0.6, `Only ${count / frames} of the time at home`));
    });
  }

  test('the HUD counts who is on the other storey, and the footprints show who comes', () => {
    const { homeowners, run } = createScene('normal');
    const seen = new Set();
    let warned = [0, 0];
    let storeys = homeowners.positions.map(getStorey);
    run(240, {
      check() {
        const { positions, arrivalStoreys } = homeowners;
        for (const here of [0, 1]) {
          const other = here === 0 ? 'up' : 'down';
          const status = homeowners.getElsewhere(hideOn(here));
          // Nobody is on their way: the numbers must match the places.
          if (arrivalStoreys.length === 0) {
            const count = positions.filter((position) => getStorey(position) !== here).length;
            assert.deepEqual(status, count === 0 ? null : { place: other, count, curious: false });
          }
          if (status) seen.add(`${here}: ${status.count} ${status.place}`);
          else seen.add(`${here}: nobody`);
          if (status?.place === 'stairs') assert.ok(arrivalStoreys.includes(here));
          warned[here] = arrivalStoreys.includes(here) ? warned[here] + FRAME : 0;
        }
        positions.forEach((position, index) => {
          const storey = getStorey(position);
          if (storey !== storeys[index]) {
            assert.ok(warned[storey] > 1, `Only ${warned[storey]} seconds of footprints`);
          }
        });
        storeys = positions.map(getStorey);
      },
    });
    for (const status of [
      '0: 1 up', '0: 2 up', '0: 1 stairs', '0: nobody', '1: 1 down', '1: 1 stairs', '1: nobody',
    ]) assert.ok(seen.has(status), `Never "${status}", only ${[...seen].join(', ')}`);
  });

  test('a new try starts with free stairs', () => {
    const { homeowners, run } = createScene('normal');
    for (let time = 0; !homeowners.isOnStairs; time += FRAME) {
      assert.ok(time < 90, 'Nobody took the stairs');
      run(FRAME);
    }
    homeowners.reset({ mode: 'normal' });
    assert.equal(homeowners.isOnStairs, false);
    assert.deepEqual(homeowners.positions.map(getStorey), [0, 1]);
    const watch = createWatch(homeowners);
    run(90, { check: watch.check });
    assert.ok(Math.max(...watch.changes) > 0);
  });
});
