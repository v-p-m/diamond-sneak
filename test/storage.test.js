import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { LEVELS } from '../src/levels.js';

const KEY = 'diamond-sneak:save';
const saved = new Map();
globalThis.localStorage = {
  getItem: (key) => saved.get(key) ?? null,
  setItem: (key, value) => saved.set(key, value),
  removeItem: (key) => saved.delete(key),
};
beforeEach(() => saved.clear());

/** A new copy of a module, as after opening the game again. */
let copies = 0;
function load(name) {
  copies += 1;
  return import(`../src/${name}.js?copy=${copies}`);
}

test('nothing is saved before the player agrees', async () => {
  const storage = await load('storage');
  assert.equal(storage.loadSave(), null);
  storage.writeSave({ unlockedLevel: 2 });
  assert.equal(saved.size, 0);
  assert.equal(storage.hasConsent(), false);
});

test('the game is saved after the player agrees, and found again', async () => {
  const storage = await load('storage');
  storage.acceptStorage();
  storage.writeSave({ unlockedLevel: 2 });
  const later = await load('storage');
  assert.deepEqual(later.loadSave(), { unlockedLevel: 2 });
  assert.equal(later.hasConsent(), true);
});

test('taking back the permission erases the save and stops saving', async () => {
  const storage = await load('storage');
  storage.acceptStorage();
  storage.writeSave({ unlockedLevel: 2 });
  storage.declineStorage();
  storage.writeSave({ unlockedLevel: 3 });
  assert.equal(saved.size, 0);
});

test('a damaged save is not permission to save', async () => {
  for (const damaged of ['{', 'null', '3']) {
    saved.set(KEY, damaged);
    const storage = await load('storage');
    assert.equal(storage.loadSave(), null);
    assert.equal(storage.hasConsent(), false);
  }
});

test('finishing a house opens the next one and keeps the best stars', async () => {
  const progress = await load('progress');
  const { targetSeconds } = LEVELS[0];
  progress.completeLevel(1, { seconds: targetSeconds, noticed: false });
  progress.completeLevel(1, { seconds: targetSeconds + 1, noticed: true });
  assert.equal(progress.getUnlockedLevel(), 2);
  assert.equal(progress.getBestStars()[0], 3);
});

test('wrong values in a save are ignored', async () => {
  const progress = await load('progress');
  progress.restoreUnlockedLevel('5');
  progress.restoreBestStars([9, -1, 'x']);
  assert.equal(progress.getUnlockedLevel(), 1);
  assert.equal(progress.getTotalStars(), 0);
  progress.restoreUnlockedLevel(999);
  assert.equal(progress.getUnlockedLevel(), LEVELS.length);
});
