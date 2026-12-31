import './helpers/canvas-stub.js';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createDiamonds } from '../src/diamonds.js';
import { buildHouse } from '../src/house.js';
import { STRINGS } from '../src/i18n.js';
import { LEVELS } from '../src/levels.js';
import { createSearchHelp } from '../src/search-help.js';

const DOWN = { x: 0, y: 0.6, z: 0 };
const UP = { x: 0, y: 3.8, z: 0 };
const LONG = 60;

function search(help, missing, seconds, hidden = false) {
  for (let time = 0; time < seconds; time += 0.5) help.update(0.5, { missing, hidden });
}

test('help comes only after a while, and only for the last diamonds', () => {
  const help = createSearchHelp();
  search(help, [DOWN, DOWN, DOWN], LONG);
  assert.equal(help.active, false);
  search(help, [DOWN, DOWN], 20);
  assert.equal(help.getHint([DOWN, DOWN], DOWN), null);
  search(help, [DOWN, DOWN], 15);
  assert.equal(help.getHint([DOWN, DOWN], DOWN), 'hint-search');
});

test('finding a diamond or a new try starts the wait again', () => {
  const help = createSearchHelp();
  search(help, [DOWN, DOWN], LONG);
  search(help, [DOWN], 1);
  assert.equal(help.active, false);
  search(help, [DOWN], LONG);
  assert.equal(help.active, true);
  search(help, [], LONG);
  assert.equal(help.active, false);
  search(help, [DOWN], LONG);
  help.reset();
  assert.equal(help.active, false);
});

test('waiting in a hiding spot is not searching', () => {
  const help = createSearchHelp();
  search(help, [DOWN], LONG, true);
  assert.equal(help.active, false);
});

test('the hint tells about the other storey', () => {
  const help = createSearchHelp();
  search(help, [DOWN], LONG);
  const hints = [help.getHint([UP], DOWN), help.getHint([DOWN], UP), help.getHint([DOWN, UP], UP)];
  assert.deepEqual(hints, ['hint-search-up', 'hint-search-down', 'hint-search']);
  for (const hint of hints) assert.ok(STRINGS.en[hint] && STRINGS.fi[hint], hint);
});

test('beams show only the missing diamonds of one storey', () => {
  const diamonds = createDiamonds([{ x: 0, z: 0 }, { x: 5, z: 0 }, { x: 0, y: 3.2, z: 5 }]);
  const countBeams = () => {
    diamonds.animate(0.1);
    return diamonds.group.children.filter(({ material, visible }) => visible && material?.depthTest === false).length;
  };
  assert.equal(countBeams(), 0);
  diamonds.showBeams(0);
  assert.equal(countBeams(), 2);
  diamonds.collectNear({ x: 0, y: 0, z: 0 });
  assert.equal(diamonds.missing.length, 2);
  assert.equal(countBeams(), 1);
  diamonds.showBeams(1);
  assert.equal(countBeams(), 1);
  diamonds.showBeams(null);
  assert.equal(countBeams(), 0);
});

test('every diamond downstairs can be seen, also on top of a tall box', () => {
  LEVELS.forEach((layout, index) => {
    const diamonds = createDiamonds(buildHouse(layout).diamondSpots);
    diamonds.showUpstairs(false);
    diamonds.showBeams(0);
    diamonds.animate(0.1);
    const count = (test) => diamonds.group.children.filter((child) => child.visible && test(child)).length;
    const beams = count(({ material }) => material?.depthTest === false);
    const gems = count(({ isGroup, children }) => isGroup || children.length > 0);
    assert.equal(beams, layout.diamonds.length, `beams in house ${index + 1}`);
    assert.equal(gems, layout.diamonds.length, `gems in house ${index + 1}`);
  });
});
