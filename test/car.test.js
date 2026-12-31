import assert from 'node:assert/strict';
import { test } from 'node:test';
import './helpers/canvas-stub.js';
import { CAR_SIZE, createCar, MAX_SPEED } from '../src/car.js';

const AREA = { minX: 0, maxX: 100, minZ: 0, maxZ: 9 };
const STEP = 1 / 30;
const [RIGHT, LEFT, UP, NONE] = [{ x: 1, z: 0 }, { x: -1, z: 0 }, { x: 0, z: -1 }, { x: 0, z: 0 }];

function parkCar(x = 50, z = 4.5, turn = Math.PI / 2) {
  const car = createCar([AREA]);
  car.park({ x, z, turn });
  return car;
}

function drive(car, push, seconds, check = () => {}) {
  for (let time = 0; time < seconds; time += STEP) {
    car.update(STEP, push);
    check();
  }
}

/** The solid of the car has the size that is seen, so it tells what is on the road. */
function assertOnRoad({ solid: { box } }) {
  const inside = box.min.x >= AREA.minX - 1e-9 && box.max.x <= AREA.maxX + 1e-9
    && box.min.z >= AREA.minZ - 1e-9 && box.max.z <= AREA.maxZ + 1e-9;
  assert.ok(inside, JSON.stringify(box));
}

test('the car goes where the player pushes, also backwards', () => {
  const car = parkCar();
  drive(car, RIGHT, 1.5);
  assert.ok(car.position.x > 55);
  assert.ok(car.speed <= MAX_SPEED);
  const turnedAt = car.position.x;
  drive(car, LEFT, 4);
  assert.ok(car.position.x < turnedAt - 10);
  assert.ok(Math.abs(Math.sin(car.heading) + 1) < 0.05, 'it faces left');
});

test('the car stops soon after the player lets go', () => {
  const car = parkCar(10);
  drive(car, RIGHT, 2);
  drive(car, NONE, 1);
  assert.equal(car.speed, 0);
  const { x } = car.position;
  drive(car, NONE, 1);
  assert.equal(car.position.x, x);
});

test('a joystick that is pushed a little drives slowly', () => {
  const car = parkCar(10);
  drive(car, { x: 0.3, z: 0 }, 2);
  assert.ok(Math.abs(car.speed - 0.3 * MAX_SPEED) < 0.01);
});

test('the car bounces softly off the end of the road and stays on it', () => {
  const car = parkCar(70);
  let farthest = 0;
  let back = 0;
  drive(car, RIGHT, 5, () => {
    assertOnRoad(car);
    farthest = Math.max(farthest, car.position.x);
    back = Math.max(back, farthest - car.position.x);
  });
  assert.ok(Math.abs(farthest - (AREA.maxX - CAR_SIZE.length / 2)) < 1e-6);
  assert.ok(back > 0.1 && back < 2, `${back} m back`);
});

test('the car never leaves the road or gets stuck, wherever it is pushed', () => {
  const car = parkCar(2, 2);
  for (let turn = 0; turn < 60; turn += 1) {
    const angle = turn * 2.4;
    drive(car, { x: Math.sin(angle), z: Math.cos(angle) }, 0.8, () => assertOnRoad(car));
  }
  for (const [push, axis, sign] of [[RIGHT, 'x', 1], [LEFT, 'x', -1]]) {
    drive(car, UP, 2, () => assertOnRoad(car));
    const before = car.position[axis];
    drive(car, push, 2, () => assertOnRoad(car));
    assert.ok((car.position[axis] - before) * sign > 5 || Math.min(before, 100 - before) < 8);
  }
});

test('pushing slantwise against an edge drives along it', () => {
  const car = parkCar(20, 1.5);
  drive(car, { x: Math.SQRT1_2, z: -Math.SQRT1_2 }, 4);
  assert.ok(car.position.x > 35, `${car.position.x}`);
});
