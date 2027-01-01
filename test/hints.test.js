import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { createTutorial } from '../src/tutorial.js';

/** A new copy of the module, as after opening the game again. */
let copies = 0;
let hints;
const load = () => {
  copies += 1;
  return import(`../src/hints.js?copy=${copies}`);
};
beforeEach(async () => {
  hints = await load();
});

const STEP = 0.05;
function run(box, seconds, wanted) {
  for (let time = 0; time < seconds; time += STEP) box.update(STEP, wanted);
}

test('a hint counts as seen at once, and goes away by itself', () => {
  let saves = 0;
  hints.onHintSeen(() => { saves += 1; });
  const box = hints.createHintBox();
  box.update(0, ['hint-car']);
  assert.equal(box.hint, 'hint-car');
  assert.deepEqual(hints.getSeenHints(), ['hint-car']);
  run(box, 4.5, ['hint-car']);
  assert.equal(box.hint, 'hint-car');
  run(box, 1, ['hint-car']);
  assert.equal(box.hint, null);
  run(box, 20, ['hint-car']);
  assert.equal(box.hint, null);
  assert.equal(saves, 1);
});

test('a seen hint never comes back, in a new place or after opening the game again', async () => {
  const box = hints.createHintBox();
  box.update(0, ['hint-car']);
  box.clear();
  run(box, 3, ['hint-car']);
  assert.equal(box.hint, null);

  const later = await load();
  later.restoreSeenHints(JSON.parse(JSON.stringify(hints.getSeenHints())));
  const laterBox = later.createHintBox();
  run(laterBox, 3, ['hint-car']);
  assert.equal(laterBox.hint, null);
});

test('a closed hint stays closed, and the next one waits for a moment', () => {
  const box = hints.createHintBox();
  box.update(0, ['hint-light', 'hint-sneak']);
  box.dismiss();
  box.update(STEP, ['hint-light', 'hint-sneak']);
  assert.equal(box.hint, null);
  run(box, 1.5, ['hint-light', 'hint-sneak']);
  assert.equal(box.hint, 'hint-sneak');
});

test('a hint that is no longer useful makes way for the next one', () => {
  const box = hints.createHintBox();
  box.update(0, ['hint-car']);
  box.update(STEP, ['hint-drive']);
  assert.equal(box.hint, 'hint-car');
  run(box, 1.6, ['hint-drive']);
  assert.equal(box.hint, 'hint-drive');
});

test('resetting shows the hints once more', () => {
  const box = hints.createHintBox();
  box.update(0, ['hint-car']);
  hints.resetSeenHints();
  box.clear();
  assert.deepEqual(hints.getSeenHints(), []);
  box.update(0, ['hint-car']);
  assert.equal(box.hint, 'hint-car');
});

test('being caught and the rule of a challenge are told every time, but only once a try', () => {
  const box = hints.createHintBox();
  for (const key of ['hint-caught', 'twist-lights', 'hint-caught']) {
    box.clear();
    box.update(0, [key]);
    assert.equal(box.hint, key);
    run(box, 10, [key]);
    assert.equal(box.hint, null);
  }
  assert.deepEqual(hints.getSeenHints(), []);
});

test('wrong values in a save are ignored', () => {
  for (const wrong of [undefined, null, 'hint-car', { 0: 'hint-car' }, [1, null]]) hints.restoreSeenHints(wrong);
  assert.deepEqual(hints.getSeenHints(), []);
});

test('the tutorial leaves out what the player has done, until it is reset', () => {
  const tutorial = createTutorial();
  assert.deepEqual(tutorial.getHints(true), ['hint-move', 'hint-look']);
  const facts = { yaw: 0, diamondsFound: 0, messesMade: 1 };
  tutorial.update({ ...facts, player: { position: { x: 0, y: 0, z: 0 }, hidden: true } });
  tutorial.update({ ...facts, player: { position: { x: 3, y: 0, z: 0 } } });
  assert.deepEqual(tutorial.getHints(false), ['hint-look', 'hint-diamonds', 'hint-light', 'hint-sneak', 'hint-jump']);
  tutorial.reset();
  assert.equal(tutorial.getHints(false).length, 8);
});
