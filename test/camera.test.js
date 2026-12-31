import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { createCameraRig } from '../src/camera.js';
import { setSetting } from '../src/settings.js';
import { createTouchControls } from '../src/touch.js';
import { FakeElement, send } from './helpers/fake-element.js';

let canvas;
let parts;
let controls;
let rig;
beforeEach(() => {
  globalThis.window = new EventTarget();
  setSetting('camera', 5);
  parts = Object.fromEntries(['stick', 'knob', 'sneak', 'jump'].map((name) => [name, new FakeElement()]));
  const root = new FakeElement();
  root.querySelector = (selector) => parts[selector.match(/"(\w+)"/)[1]];
  controls = createTouchControls(root);
  canvas = new FakeElement();
  rig = createCameraRig(canvas);
});

const touch = (type, pointerId, clientX, clientY = 0) =>
  send(canvas, type, { pointerId, clientX, clientY });
/** Turn the camera with one finger and return how far it turned. */
function drag(pointerId, pixels) {
  const before = rig.yaw;
  touch('pointerdown', pointerId, 0);
  touch('pointermove', pointerId, pixels);
  send(window, 'pointerup', { pointerId });
  return Math.abs(rig.yaw - before);
}

test('the camera speed changes how far a drag turns', () => {
  const usual = drag(1, 100);
  setSetting('camera', 10);
  assert.ok(Math.abs(drag(1, 100) - 2 * usual) < 1e-9);
});

test('a tap does not count as using the camera, but a drag and a pinch do', () => {
  drag(1, 3);
  assert.equal(rig.used, false);
  drag(1, 60);
  assert.equal(rig.used, true);
  rig = createCameraRig(canvas);
  touch('pointerdown', 1, 0);
  touch('pointerdown', 2, 100);
  touch('pointermove', 2, 150);
  assert.equal(rig.used, true);
});

test('walking, looking, jumping and sneaking work at the same time', () => {
  send(parts.stick, 'pointerdown', { pointerId: 1, clientX: 50, clientY: 0 });
  touch('pointerdown', 2, 0);
  touch('pointermove', 2, 50);
  const turned = rig.yaw;
  send(parts.jump, 'pointerdown', { pointerId: 3, button: 0 });
  send(parts.sneak, 'pointerdown', { pointerId: 4, button: 0 });
  assert.equal(controls.jump, true);
  assert.equal(controls.sneak, true);

  // Letting go of the buttons stops nothing else.
  for (const pointerId of [3, 4]) send(window, 'pointerup', { pointerId });
  send(window, 'touchend', { touches: [{ target: parts.stick }, { target: canvas }] });
  assert.equal(controls.jump, false);
  assert.equal(controls.forward, 1);
  touch('pointermove', 2, 100);
  assert.notEqual(rig.yaw, turned);

  // Neither does letting go of the picture.
  send(window, 'pointerup', { pointerId: 2 });
  send(window, 'touchend', { touches: [{ target: parts.stick }] });
  assert.equal(controls.forward, 1);
});
