import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

/** A new copy of the module, as after opening the game again. */
let copies = 0;
let settings;
beforeEach(async () => {
  copies += 1;
  settings = await import(`../src/settings.js?copy=${copies}`);
});

test('the game starts at full volume and the usual camera speed', () => {
  assert.equal(settings.getVolume('music'), 1);
  assert.equal(settings.getVolume('effects'), 1);
  assert.equal(settings.getCameraSpeed(), 1);
  assert.equal(settings.usesMouseLock(), true);
});

test('music and effects have separate volumes, down to silence', () => {
  settings.setSetting('music', 0);
  assert.equal(settings.getVolume('music'), 0);
  assert.equal(settings.getVolume('effects'), 1);
});

test('saved settings are found again', () => {
  const saved = { music: 3, effects: 0, camera: 10, cameraMode: 'drag' };
  settings.restoreSettings(saved);
  assert.deepEqual(settings.getSettings(), saved);
  assert.equal(settings.usesMouseLock(), false);
  assert.equal(settings.getCameraSpeed(), 2);
});

test('wrong values in a save are ignored', () => {
  const start = settings.getSettings();
  for (const wrong of [undefined, null, 'loud', { music: 11, effects: '5', camera: 0 }, { music: 2.5, other: 1 }, { cameraMode: 'spin' }]) {
    settings.restoreSettings(wrong);
    assert.deepEqual(settings.getSettings(), start);
  }
});
