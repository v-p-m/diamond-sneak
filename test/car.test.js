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
    // Long enough for a U-turn first.
    drive(car, push, 3, () => assertOnRoad(car));
    assert.ok((car.position[axis] - before) * sign > 5 || Math.min(before, 100 - before) < 8);
  }
});

test('pushing slantwise against an edge drives along it', () => {
  const car = parkCar(20, 1.5);
  drive(car, { x: Math.SQRT1_2, z: -Math.SQRT1_2 }, 4);
  assert.ok(car.position.x > 35, `${car.position.x}`);
});

test('the front wheels turn first, and the car follows them in a curve', () => {
  const car = parkCar(50, 7);
  const before = car.heading;
  car.update(STEP, UP);
  assert.ok(car.steering > 0.1, 'the wheels turn at once');
  assert.ok(Math.abs(car.heading - before) < 0.1, 'the car does not');
  const { x } = car.position;
  drive(car, UP, 0.7);
  assert.ok(car.heading > before + 0.5);
  assert.ok(car.position.x > x + 0.5, 'it goes forwards on the way round');
});

test('the wheels are straight again after a bend, without swinging from side to side', () => {
  for (const fps of [20, 60]) {
    const car = parkCar(10, 7);
    const push = { x: 0.9, z: -0.3 };
    let swings = 0;
    let side = 0;
    for (let frame = 0; frame < fps * 4; frame += 1) {
      car.update(1 / fps, push);
      const next = Math.abs(car.steering) > 0.03 ? Math.sign(car.steering) : side;
      if (side !== 0 && next !== side) swings += 1;
      side = next;
    }
    assert.ok(swings <= 1, `${swings} swings at ${fps} fps`);
    assert.ok(Math.abs(car.steering) < 0.05);
  }
});

test('a U-turn goes round on the roomier side of the road and fits on it', () => {
  for (const z of [1.2, 7.8]) {
    const car = parkCar(50, z);
    drive(car, RIGHT, 1);
    drive(car, LEFT, 0.4);
    assert.equal(Math.sign(car.position.z - z), z < 4.5 ? 1 : -1);
    drive(car, LEFT, 2, () => assertOnRoad(car));
    assert.ok(Math.abs(Math.sin(car.heading) + 1) < 0.05, `${car.heading}`);
  }
});

test('a car with its nose against the edge gets away in every direction', () => {
  for (const push of [RIGHT, LEFT, { x: 0, z: 1 }]) {
    const car = parkCar(50, 1.7, Math.PI);
    drive(car, push, 2.5, () => assertOnRoad(car));
    const moved = (car.position.x - 50) * push.x + (car.position.z - 1.7) * push.z;
    assert.ok(moved > 3, `${moved} m`);
  }
});
