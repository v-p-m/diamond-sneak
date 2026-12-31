import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import './helpers/canvas-stub.js';
import {
  COLUMNS,
  createLayout,
  EMPTY_BLUEPRINT,
  findMissing,
  getInnerWalls,
  restoreBlueprint,
  ROWS,
  useTool,
} from '../src/blueprint.js';
import { checkHouse } from '../src/house-check.js';
import { STRINGS } from '../src/i18n.js';
import * as myHouses from '../src/my-houses.js';
import { sneakThrough } from './helpers/sneak-through.js';

const starter = myHouses.getBlueprint(0);

/** Use tools one after another. Every step is [tool, col, row]. */
function build(steps, blueprint = EMPTY_BLUEPRINT) {
  return steps.reduce((before, [tool, col, row]) => {
    const { blueprint: after, problem } = useTool(before, tool, { col, row });
    assert.ok(after, `${tool} at ${col}, ${row}: ${problem}`);
    return after;
  }, blueprint);
}
const line = (from, to, place) =>
  Array.from({ length: to - from + 1 }, (_, index) => ['wall', ...place(from + index)]);
const getProblem = (blueprint, tool, col, row) => useTool(blueprint, tool, { col, row }).problem;
const getTypes = (blueprint, mode) => checkHouse(createLayout(blueprint, 0), mode).map(({ type }) => type);

describe('building', () => {
  test('nothing goes on top of something else, outside, or in front of the door', () => {
    const house = build([['wall', 5, 5], ['bed', 0, 0]]);
    for (const [col, row] of [[5, 5], [0, 0], [1, 1]]) {
      assert.equal(getProblem(house, 'box', col, row), 'taken');
      assert.equal(getProblem(house, 'diamond', col, row), 'taken');
    }
    assert.equal(getProblem(house, 'wall', 2, ROWS - 1), 'door');
    assert.equal(useTool(house, 'wall', { col: COLUMNS, row: 0 }).blueprint, null);
  });

  test('big furniture moves aside to fit, or turns', () => {
    const right = COLUMNS - 1;
    assert.deepEqual(build([['bed', right, ROWS - 1]]).pieces[0], { type: 'bed', col: right - 1, row: ROWS - 2, turn: 2 });
    // Only one column is free here, so a sofa has to stand along it.
    const house = build([...line(0, 3, (row) => [1, row]), ['sofa', 0, 0]]);
    assert.equal(house.pieces[0].turn % 2, 1);
  });

  test('the same furniture again turns it, and a box does not turn', () => {
    const house = build([['sofa', 5, 5], ['sofa', 5, 5], ['box', 8, 8]]);
    assert.deepEqual(house.pieces[0], { type: 'sofa', col: 5, row: 5, turn: 1 });
    assert.equal(getProblem(house, 'turn', 8, 8), 'nothingToTurn');
  });

  test('a diamond on a box goes before the box', () => {
    let house = build([['box', 4, 4], ['diamond', 4, 4]]);
    assert.ok(createLayout(house, 0).diamonds[0].y > 0);
    house = build([['erase', 4, 4]], house);
    assert.deepEqual([house.diamonds.length, house.pieces.length], [0, 1]);
    assert.equal(build([['erase', 4, 4]], house).pieces.length, 0);
  });

  test('walls join, and never overlap', () => {
    // A cross, a wall along the edge, and one that stands alone.
    const house = build([
      ...line(3, 8, (col) => [col, 4]),
      ...[2, 3, 5, 6].map((row) => ['wall', 6, row]),
      ...line(0, 3, (row) => [0, row]),
      ['wall', 9, 8],
    ]);
    const walls = getInnerWalls(house);
    walls.forEach((a, index) => {
      assert.ok(a.w > 0 && a.d > 0);
      for (const b of walls.slice(index + 1)) {
        const overlaps =
          Math.abs(a.x - b.x) < (a.w + b.w) / 2 - 1e-6 && Math.abs(a.z - b.z) < (a.d + b.d) / 2 - 1e-6;
        assert.ok(!overlaps, JSON.stringify([a, b]));
      }
    });
    assert.equal(walls.length, 5);
  });
});

describe('the house checks for the player', () => {
  test('an empty house needs diamonds and a route', () => {
    assert.deepEqual(findMissing(EMPTY_BLUEPRINT).map(({ type }) => type), ['noDiamonds', 'noRoute']);
    assert.deepEqual(findMissing(starter), []);
  });

  for (const mode of ['easy', 'normal', 'hard']) {
    test(`the first house can be finished in ${mode} mode`, () => {
      assert.deepEqual(getTypes(starter, mode), []);
      assert.equal(sneakThrough(createLayout(starter, 0), mode).problem, undefined);
    });
  }

  const route = [['route', 9, 1], ['route', 9, 3]];
  const wallAcross = line(0, COLUMNS - 1, (col) => [col, 5]);

  test('a wall without a doorway', () => {
    assert.deepEqual(getTypes(build([...wallAcross, ...route, ['diamond', 5, 2]])), ['diamond']);
    const withDoorway = build([...wallAcross, ['erase', 6, 5], ...route, ['diamond', 5, 2]]);
    assert.deepEqual(getTypes(withDoorway), []);
  });

  test('a homeowner behind a wall', () => {
    const house = build([...wallAcross, ...route, ['route', 9, 8], ['juice', 6, 8], ['diamond', 5, 8]]);
    const types = getTypes(house);
    assert.ok(types.includes('patrolWay') && types.includes('cleaning'), types.join());
  });

  test('a homeowner who sees the start', () => {
    assert.deepEqual(getTypes(build([['route', 2, 2], ['route', 2, 5], ['diamond', 9, 9]])), ['seesStart']);
  });

  test('a hiding spot that is walled in', () => {
    const house = build([
      ['wardrobe', 5, 0],
      ...line(4, 7, (col) => [col, 1]),
      ['wall', 4, 0],
      ['wall', 7, 0],
      ...route,
      ['diamond', 0, 0],
    ]);
    assert.deepEqual(getTypes(house), ['hidingSpot']);
  });

  test('every problem has a text', () => {
    const own = ['key', 'lockedDoor', 'lightSwitch', 'robotWay', 'doorWall', 'tooBig'];
    const types = ['noDiamonds', 'noRoute', 'diamond', 'door', 'hidingSpot', 'mess', 'patrolInside',
      'patrolWay', 'cleaning', 'seesStart', 'patrolStuck', 'hole'];
    for (const type of types) assert.ok(STRINGS.en[`problem-${type}`], type);
    // These belong to things that players cannot build.
    for (const type of own) assert.ok(!STRINGS.en[`problem-${type}`], type);
  });
});

describe('saving a house', () => {
  test('a house is the same after saving', () => {
    assert.deepEqual(restoreBlueprint(JSON.parse(JSON.stringify(starter))), starter);
  });

  test('damaged saves are repaired or ignored', () => {
    for (const damaged of [undefined, null, 3, 'x', [], {}]) assert.equal(restoreBlueprint(damaged), null);
    const restored = restoreBlueprint({
      walls: [0, 0, -1, 999, 1.5, 'x', 98, 110],
      pieces: [null, { type: 'dragon', col: 1, row: 1, turn: 0 }, { type: 'bed', col: 11, row: 0, turn: 0 },
        { type: 'constructor', col: 1, row: 1, turn: 0 }, { type: 'sofa', col: 0, row: 0, turn: 0 }],
      diamonds: [0, 5, 5],
      route: 'x',
    });
    assert.deepEqual(restored, { walls: [0], pieces: [], diamonds: [5], route: [] });
  });

  test('one drag is one step to undo, and a wall can be dragged away', () => {
    myHouses.startBuilding(1, 'wall', { col: 8, row: 7 });
    myHouses.continueBuilding(1, { col: 9, row: 7 });
    assert.equal(myHouses.getBlueprint(1).walls.length, starter.walls.length + 2);
    myHouses.startBuilding(1, 'wall', { col: 8, row: 7 });
    myHouses.continueBuilding(1, { col: 9, row: 7 });
    assert.equal(myHouses.getBlueprint(1).walls.length, starter.walls.length);
    myHouses.undo(1);
    myHouses.undo(1);
    assert.equal(myHouses.canUndo(1), false);
    assert.deepEqual(myHouses.getBlueprint(1), starter);
  });

  test('only houses that the player changed are saved', () => {
    myHouses.restoreMyHouses(null);
    assert.deepEqual(myHouses.getMyHousesSave(), [null, null, null]);
    myHouses.clear(2);
    const save = JSON.parse(JSON.stringify(myHouses.getMyHousesSave()));
    myHouses.restoreMyHouses(save);
    assert.deepEqual(myHouses.getBlueprint(2), EMPTY_BLUEPRINT);
    assert.deepEqual(myHouses.getBlueprint(0), starter);
  });
});
