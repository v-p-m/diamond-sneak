import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { LEVELS } from '../src/levels.js';
import { checkHouse } from './helpers/check-house.js';
import { sneakThrough } from './helpers/sneak-through.js';

describe('the house checks notice a mistake', () => {
  /** Check a copy of a house after `change` has broken it. */
  function expectProblem(number, change, expected) {
    const layout = structuredClone(LEVELS[number - 1]);
    change(layout);
    const problems = checkHouse(layout);
    assert.ok(problems.some((problem) => expected.test(problem)), `Found only: ${problems.join('; ')}`);
  }

  test('a diamond on something too high to climb', () => {
    expectProblem(1, (house) => {
      house.blocks.push({ x: 5, z: 0, w: 1.2, h: 2, d: 1.2, color: 0xffffff });
      house.diamonds[0] = { x: 5, y: 2, z: 0 };
    }, /diamond at \(5, 2, 0\) cannot be reached/);
  });

  test('a diamond outside the house', () => {
    expectProblem(1, (house) => {
      house.diamonds[0] = { x: 12, z: 0 };
    }, /diamond at \(12, 0\) cannot be reached/);
  });

  test('a doorway that is blocked', () => {
    expectProblem(1, (house) => {
      house.blocks.push({ x: 1, z: 0, w: 1, h: 2.5, d: 2.5, color: 0xffffff });
    }, /diamond at .* cannot be reached/);
  });

  test('stairs that are blocked upstairs', () => {
    expectProblem(11, (house) => {
      house.upstairs.blocks.push({ x: -7.7, z: -4.6, w: 2.4, h: 2.5, d: 2.7, color: 0xffffff });
    }, /patrol cannot walk/);
  });

  test('a diamond upstairs without a way to it', () => {
    expectProblem(11, (house) => {
      house.upstairs.blocks.push({ x: 6, z: 0, w: 2, h: 2.5, d: 1, color: 0xffffff });
      house.upstairs.blocks.push({ x: -1, z: -2.5, w: 1, h: 2.5, d: 2, color: 0xffffff });
    }, /diamond at .* cannot be reached/);
  });

  test('a key behind its own door', () => {
    expectProblem(5, (house) => {
      house.lock.key = { x: 2, z: -1 };
    }, /key cannot be reached/);
  });

  test('a hole in the outer wall', () => {
    expectProblem(1, (house) => {
      house.walls[3].d = 6;
    }, /walk out through the walls/);
  });

  test('a patrol point inside furniture', () => {
    expectProblem(1, (house) => {
      house.patrol[0] = { x: 5.8, z: -3.5 };
    }, /patrol point \(5.8, -3.5\) is inside/);
  });

  test('a patrol that sees the player at the start', () => {
    expectProblem(1, (house) => {
      house.patrol = [{ x: -5, z: -2 }, { x: -5, z: 2 }];
    }, /sees the spawn point/);
  });

  test('a robot route through a wall', () => {
    expectProblem(6, (house) => {
      house.robots[0].route = [{ x: -5, z: 3.6 }, { x: 0, z: -3 }];
    }, /robot bumps into something/);
  });

  test('a hint without a text', () => {
    expectProblem(5, (house) => {
      house.intro = 'missing';
    }, /"hint-missing" is missing in "fi"/);
  });

  test('a homeowner who never leaves a diamond', () => {
    const layout = structuredClone(LEVELS[0]);
    layout.diamonds = [{ x: 7.2, z: -5.2 }];
    layout.patrol = [{ x: 7.2, z: -5.2 }];
    assert.match(sneakThrough(layout, 'easy').problem, /cannot sneak to any of the diamonds at \(7.2, -5.2\)/);
  });
});
