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
  globalThis.document = { pointerLockElement: null };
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

test('a locked mouse turns the camera without a button, and a finger still drags', () => {
  const move = (movementX) =>
    send(canvas, 'pointermove', { pointerId: 1, pointerType: 'mouse', clientX: 0, clientY: 0, movementX, movementY: 0 });
  const start = rig.yaw;
  move(100);
  assert.equal(rig.yaw, start);
  document.pointerLockElement = canvas;
  move(100);
  assert.ok(rig.yaw < start);
  assert.equal(rig.used, true);
  assert.ok(drag(2, 100) > 0);
});

test('the right mouse button drags the camera when the mouse is not locked', () => {
  const mouse = { pointerId: 1, pointerType: 'mouse', button: 2, clientY: 0 };
  const start = rig.yaw;
  send(canvas, 'pointerdown', { ...mouse, clientX: 0 });
  send(canvas, 'pointermove', { ...mouse, clientX: 100 });
  const turned = rig.yaw;
  assert.ok(turned < start);
  send(window, 'pointerup', mouse);
  send(canvas, 'pointermove', { ...mouse, clientX: 200 });
  assert.equal(rig.yaw, turned);
  const menu = new Event('contextmenu', { cancelable: true });
  canvas.dispatchEvent(menu);
  assert.equal(menu.defaultPrevented, true);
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

const STEP = 1 / 30;
const BEHIND = 2;
function follow(seconds, isMoving = true) {
  for (let time = 0; time < seconds - 1e-9; time += STEP) rig.follow(STEP, BEHIND, isMoving);
}
const isBehind = () => Math.abs(Math.sin((rig.yaw - BEHIND) / 2)) < 0.02;

test('the camera swings behind the car at once, and comes back a while after looking around', () => {
  rig.glideTo({ distance: 12 });
  follow(3, false);
  assert.ok(isBehind(), 'also before the car moves');

  drag(1, 300);
  const looked = rig.yaw;
  follow(1.1);
  assert.equal(rig.yaw, looked);
  follow(0.3);
  const started = Math.abs(rig.yaw - looked);
  assert.ok(started > 0 && started < 0.3, `a gentle start, ${started}`);
  follow(3);
  assert.ok(isBehind());
});

test('the camera stays where the player looks while the car stands still or a finger holds it', () => {
  drag(1, 300);
  const looked = rig.yaw;
  follow(5, false);
  assert.equal(rig.yaw, looked);
  touch('pointerdown', 1, 0);
  touch('pointermove', 1, 50);
  const held = rig.yaw;
  follow(5);
  assert.equal(rig.yaw, held);
  send(window, 'pointerup', { pointerId: 1 });
  follow(5);
  assert.ok(isBehind());
});

test('the camera takes the shortest way round behind the car', () => {
  rig.glideTo({});
  // Almost a whole turn away.
  for (let time = 0; time < 1; time += STEP) rig.follow(STEP, rig.yaw + Math.PI * 2 - 0.5, true);
  assert.ok(rig.yaw < 0);
});

test('getting in moves the camera back and up, and getting out restores it', () => {
  const place = { x: 0, y: 0, z: 0 };
  const settle = (goal) => {
    rig.glideTo(goal);
    for (let time = 0; time < 4; time += STEP) rig.update(STEP, place, []);
    return rig.camera.position.clone();
  };
  rig.update(0, place, []);
  const onFoot = rig.camera.position.clone();
  const driving = settle({ pitch: 0.6, distance: 12 });
  assert.ok(driving.y > onFoot.y + 1 && driving.z > onFoot.z + 1);
  drag(1, 200);
  assert.ok(settle({ yaw: 0, pitch: 0.65, distance: 7.5 }).distanceTo(onFoot) < 0.01);
});
