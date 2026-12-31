// Two homeowners who want to use the stairs at the same time.

import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { createScene, createWatch, MODES, SILENCE } from './helpers/two-storeys.js';

describe('two people at the stairs', () => {
  const up = { x: 0, z: 4, storey: 1 };
  const down = { x: 0.6, z: 3.4 };
  for (const [name, first, second] of [
    ['from opposite ends', [down, up], [up, down]],
    ['from the same end', [down, up], [{ x: -0.8, z: 3.4 }, { x: 6.6, z: 3, storey: 1 }]],
    // The first point is right at the upper end.
    ['when one stops at the end', [down, { x: 0, z: -5.8, storey: 1 }], [up, down]],
  ]) {
    for (const mode of MODES) {
      test(`they take turns ${name} in ${mode} mode`, () => {
        const { homeowners, run } = createScene(mode, (layout) => {
          layout.patrol = first;
          layout.secondHomeowner.patrol = second;
        });
        const watch = createWatch(homeowners);
        run(150, { check: watch.check });
        assert.ok(Math.min(...watch.changes) >= 4, `They took the stairs only ${watch.changes} times`);
      });
    }
  }

  test('they take turns also with messes and noises on both storeys', () => {
    const { house, homeowners, run } = createScene('hard', (layout) => {
      layout.patrol = [down, up];
      layout.secondHomeowner.patrol = [up, down];
    });
    const watch = createWatch(homeowners);
    const [bottom, top] = house.stairs.ends;
    run(180, {
      noise(time) {
        const mess = house.messes[Math.floor(time / 20)];
        if (mess && !mess.used) mess.makeMess();
        // A short noise right at one end of the stairs, and then at the other.
        const position = Math.floor(time / 11) % 2 === 0 ? bottom.landing : top.landing;
        return time % 11 < 0.2 ? { reaches: () => true, position } : SILENCE;
      },
      check: watch.check,
    });
    assert.ok(house.messes.every(({ used, needsCleaning }) => used && !needsCleaning), 'A mess was left');
  });
});
