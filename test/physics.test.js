import assert from 'node:assert/strict';
import { test } from 'node:test';
import { moveWithCollisions } from '../src/physics.js';
import { SIZE } from '../src/player.js';

const HALF = SIZE.width / 2;

const createBox = (minX, maxX, minZ, maxZ, height) => ({
  box: { min: { x: minX, y: 0, z: minZ }, max: { x: maxX, y: height, z: maxZ } },
});
const wall = createBox(1, 1.3, -5, 5, Infinity);

function assertNear(actual, expected) {
  assert.ok(Math.abs(actual - expected) < 1e-4, `${actual} is not ${expected}`);
}

test('a wall stops the player, who slides along it', () => {
  const position = { x: 0, y: 0, z: 0 };
  for (let frame = 0; frame < 60; frame += 1) {
    moveWithCollisions(position, { x: 0.05, y: -0.01, z: 0.05 }, SIZE, [wall]);
  }
  assertNear(position.x, 1 - HALF);
  assertNear(position.z, 3);
  assert.equal(position.y, 0);
});

test('the player lands on a box and falls off its side', () => {
  const box = createBox(-0.6, 0.6, -0.6, 0.6, 0.8);
  const position = { x: 0, y: 2, z: 0 };
  const fall = () => moveWithCollisions(position, { x: 0, y: -0.1, z: 0 }, SIZE, [box]);
  while (!fall().grounded);
  assert.equal(position.y, 0.8);
  position.x = 2;
  assert.equal(fall().grounded, false);
  while (!fall().grounded);
  assert.equal(position.y, 0);
});

test('a ceiling stops a jump', () => {
  const shelf = { box: { min: { x: -1, y: 2, z: -1 }, max: { x: 1, y: 2.2, z: 1 } } };
  const position = { x: 0, y: 0, z: 0 };
  const { bumpedHead } = moveWithCollisions(position, { x: 0, y: 1, z: 0 }, SIZE, [shelf]);
  assert.equal(bumpedHead, true);
  assertNear(position.y, 2 - SIZE.height);
});

// This once threw the player across the room, or on top of the endless wall,
// which left a blank screen.
test('a player who is a little inside a wall can slide along it', () => {
  for (const depth of [1e-12, 1e-6, 0.01, 0.2]) {
    const position = { x: 1 - HALF + depth, y: 0, z: 0 };
    moveWithCollisions(position, { x: 0, y: -0.01, z: 0.05 }, SIZE, [wall]);
    assertNear(position.z, 0.05);
    assert.equal(position.y, 0);
  }
});

test('a player who is a little inside a wall does not land on top of it', () => {
  const position = { x: 1 - HALF + 1e-12, y: 0, z: 0 };
  moveWithCollisions(position, { x: 0, y: -0.01, z: 0 }, SIZE, [wall]);
  assert.equal(position.y, 0);
});
