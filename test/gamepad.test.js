import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { createGamepad } from '../src/gamepad.js';
import { findNext } from '../src/gamepad-menu.js';
import { createInput } from '../src/input.js';
import { createTouchControls } from '../src/touch.js';
import { FakeElement } from './helpers/fake-element.js';

const SOUTH = 0;
const WEST = 2;
const DOWN = 13;

let pad;
let gamepad;
let presses;
let nextFrame;
let time;

/** Draw one frame, `ms` after the one before. */
function frame(ms = 16) {
  time += ms;
  nextFrame(time);
}
function hold(...indexes) {
  pad.buttons = Array.from({ length: 17 }, (_, index) => ({ pressed: indexes.includes(index) }));
}

beforeEach(() => {
  time = 0;
  pad = { id: 'Xbox', connected: true, mapping: 'standard', axes: [0, 0, 0, 0] };
  hold();
  globalThis.window = new EventTarget();
  globalThis.document = new EventTarget();
  globalThis.requestAnimationFrame = (handler) => {
    nextFrame = handler;
  };
  Object.defineProperty(globalThis, 'navigator', {
    value: { getGamepads: () => [null, pad] },
    configurable: true,
  });
  gamepad = createGamepad();
  presses = [];
  gamepad.onPress((name) => presses.push(name));
  window.dispatchEvent(new Event('gamepadconnected'));
  frame();
});

test('the sticks move and look, and a worn stick does nothing', () => {
  pad.axes = [0.1, -0.1, 0.15, 0];
  frame();
  const { right, lookRight } = gamepad.read();
  assert.equal(right, 0);
  assert.equal(lookRight, 0);
  pad.axes = [0, -1, 1, 0];
  frame();
  assert.equal(gamepad.read().forward, 1);
  assert.equal(gamepad.read().lookRight, 1);
});

test('a button is pressed once, but a direction repeats', () => {
  hold(SOUTH, DOWN);
  for (let index = 0; index < 40; index += 1) frame();
  assert.equal(presses.filter((name) => name === 'south').length, 1);
  assert.ok(presses.filter((name) => name === 'down').length > 1);
});

test('a controller with an unknown layout does not spin the camera', () => {
  pad.mapping = '';
  pad.axes = [1, 0, -1, -1];
  frame();
  assert.equal(gamepad.read().right, 1);
  assert.equal(gamepad.read().lookRight, 0);
});

test('the buttons have the names that are written on them', () => {
  for (const [id, jump] of [['Xbox 360', 'A'], ['Pad (Vendor: 054c Product: 0ce6)', '✕'], ['057e-2009-Pro', 'B']]) {
    pad.id = id;
    hold(SOUTH);
    frame();
    assert.equal(gamepad.labels.jump, jump);
  }
});

test('the press that starts a house is not a jump', () => {
  const parts = {};
  const root = new FakeElement();
  root.querySelector = (selector) => (parts[selector] ??= new FakeElement());
  let input = null;
  // Like the menu: the press creates the game and starts it.
  gamepad.onPress((name) => {
    if (input || name !== 'south') return;
    input = createInput(createTouchControls(root), gamepad);
    input.setEnabled(true);
  });
  hold(SOUTH);
  frame();
  assert.equal(input.read().jump, false);
  frame();
  assert.equal(input.read().jump, false);
  hold();
  frame();
  hold(SOUTH, WEST);
  frame();
  const controls = input.read();
  assert.equal(controls.jump, true);
  assert.equal(controls.interact, true);
  assert.equal(input.read().interact, false);
});

test('the menu moves to the nearest choice straight ahead', () => {
  const box = (left, top) => ({ left, top, right: left + 10, bottom: top + 10 });
  const from = box(0, 0);
  const [beside, below, slanted] = [box(20, 0), box(0, 40), box(20, 20)];
  const boxes = [from, beside, below, slanted];
  assert.equal(findNext(from, boxes, { x: 1, y: 0 }), beside);
  assert.equal(findNext(from, boxes, { x: 0, y: 1 }), below);
  assert.equal(findNext(from, boxes, { x: -1, y: 0 }), null);
});
