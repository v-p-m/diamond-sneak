import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { createTouchControls } from '../src/touch.js';
import { FakeElement, send } from './helpers/fake-element.js';

let parts;
let controls;
beforeEach(() => {
  globalThis.window = new EventTarget();
  parts = Object.fromEntries(
    ['stick', 'knob', 'sneak', 'jump'].map((name) => [name, new FakeElement()]),
  );
  const root = new FakeElement();
  root.querySelector = (selector) => parts[selector.match(/"(\w+)"/)[1]];
  controls = createTouchControls(root);
});

const pushForward = (pointerId) =>
  send(parts.stick, 'pointerdown', { pointerId, clientX: 50, clientY: 0 });

test('the joystick walks until the finger lets go', () => {
  pushForward(1);
  assert.equal(controls.forward, 1);
  send(window, 'pointerup', { pointerId: 2 });
  assert.equal(controls.forward, 1);
  send(window, 'pointerup', { pointerId: 1 });
  assert.equal(Math.abs(controls.forward), 0);
});

// These once left the player walking for ever.
test('the joystick stops when only the touch event reports the release', () => {
  pushForward(1);
  send(window, 'touchend', { touches: [{ target: parts.jump }] });
  assert.equal(Math.abs(controls.forward), 0);
});

test('a new finger takes over a joystick that missed a release', () => {
  pushForward(1);
  send(parts.stick, 'pointerdown', { pointerId: 2, clientX: 50, clientY: 100 });
  assert.equal(controls.forward, -1);
  send(window, 'pointerup', { pointerId: 2 });
  assert.equal(Math.abs(controls.forward), 0);
});

test('the jump button lets go', () => {
  send(parts.jump, 'pointerdown', { pointerId: 1, button: 0 });
  assert.equal(controls.jump, true);
  send(window, 'pointercancel', { pointerId: 1 });
  assert.equal(controls.jump, false);
});

test('the jump button does nothing while the player is hiding', () => {
  parts.jump.setAttribute('aria-disabled', 'true');
  send(parts.jump, 'pointerdown', { pointerId: 1, button: 0 });
  assert.equal(controls.jump, false);
  parts.jump.setAttribute('aria-disabled', 'false');
  assert.equal(controls.jump, false);
});
