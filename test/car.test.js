import assert from 'node:assert/strict';
import { test } from 'node:test';
import './helpers/canvas-stub.js';
import { CAR_SIZE, createCar, MAX_SPEED } from '../src/car.js';
import { steerTowards } from './helpers/drive.js';

const AREA = { minX: 0, maxX: 100, minZ: 0, maxZ: 9 };
const STEP = 1 / 30;
const NONE = { right: 0, forward: 0 };
const GAS = { right: 0, forward: 1 };
const BACK = { right: 0, forward: -1 };
const EAST = Math.PI / 2;

/** Faces +x, where its right is +z. */
function parkCar(x = 50, z = 4.5, turn = EAST, area = AREA) {
  const car = createCar([area]);
  car.park({ x, z, turn });
  return car;
}

function drive(car, controls, seconds, check = () => {}) {
  for (let time = 0; time < seconds - 1e-9; time += STEP) {
    car.update(STEP, controls);
    check();
  }
}

/** The solid of the car has the size that is seen, so it tells what is on the road. */
function assertOnRoad({ solid: { box } }) {
  const inside = box.min.x >= AREA.minX - 1e-9 && box.max.x <= AREA.maxX + 1e-9
    && box.min.z >= AREA.minZ - 1e-9 && box.max.z <= AREA.maxZ + 1e-9;
  assert.ok(inside, JSON.stringify(box));
}

test('the car drives along its own heading', () => {
  for (const turn of [0, 1, EAST, -2]) {
    const car = parkCar(0, 0, turn, { minX: -99, maxX: 99, minZ: -99, maxZ: 99 });
    drive(car, GAS, 2);
    const { x, z } = car.position;
    assert.ok(Math.hypot(x, z) > 8);
    assert.ok(Math.abs(Math.sin(Math.atan2(x, z) - turn)) < 1e-6);
    assert.ok(Math.abs(car.heading - turn) < 1e-9);
    assert.ok(car.speed <= MAX_SPEED);
  }
});

test('the brake stops the car sooner than letting go, and then it backs up', () => {
  const stop = (controls) => {
    const car = parkCar(10);
    drive(car, GAS, 1.5);
    const { x } = car.position;
    let seconds = 0;
    while (car.speed > 0) {
      car.update(STEP, controls);
      seconds += STEP;
      assert.ok(seconds < 2);
    }
    return { car, distance: car.position.x - x };
  };
  const rolling = stop(NONE);
  const braking = stop(BACK);
  assert.ok(braking.distance < rolling.distance * 0.7);
  const { x } = braking.car.position;
  drive(braking.car, BACK, 1.5);
  assert.ok(braking.car.position.x < x - 3);
  assert.ok(Math.abs(braking.car.heading - EAST) < 1e-9);
  assert.ok(Math.abs(braking.car.speed) < MAX_SPEED / 2, 'slower than forwards');
});

test('right and left turn the car, and backwards the other way round', () => {
  for (const right of [1, -1]) {
    for (const forward of [1, -1]) {
      const car = parkCar();
      drive(car, { right, forward }, 0.6);
      // The heading grows to the left.
      assert.equal(Math.sign(car.heading - EAST), -right * forward);
    }
  }
});

test('a car that stands still turns its wheels, but not itself', () => {
  const car = parkCar();
  drive(car, { right: 1, forward: 0 }, 1);
  assert.ok(car.steering < -0.5);
  assert.equal(car.heading, EAST);
  assert.equal(car.position.x, 50);
});

test('the front wheels turn first, and straighten again', () => {
  const car = parkCar(20, 7);
  drive(car, GAS, 0.5);
  car.update(STEP, { right: -1, forward: 1 });
  assert.ok(car.steering > 0.1, 'the wheels turn at once');
  assert.ok(car.heading - EAST < 0.1, 'the car does not');
  drive(car, GAS, 0.5);
  assert.equal(car.steering, 0);
});

test('a fast car needs more room to turn than a slow one', () => {
  const getRadius = (forward) => {
    const car = parkCar(0, 0, 0, { minX: -99, maxX: 99, minZ: -99, maxZ: 99 });
    drive(car, { right: 1, forward }, 3);
    const before = { ...car.position, heading: car.heading };
    car.update(STEP, { right: 1, forward });
    const turned = Math.abs(Math.sin(car.heading - before.heading));
    return Math.hypot(car.position.x - before.x, car.position.z - before.z) / turned;
  };
  const [slow, fast] = [getRadius(0.4), getRadius(1)];
  assert.ok(slow > 1.5 && fast > slow && fast < 4.5, `${slow} and ${fast} m`);
});

test('a joystick that is pushed a little drives slowly, and a sideways one does not back up', () => {
  const car = parkCar(10);
  drive(car, { right: 0, forward: 0.3 }, 2);
  assert.ok(Math.abs(car.speed - 0.3 * MAX_SPEED) < 0.01);
  const parked = parkCar();
  drive(parked, { right: 0.98, forward: -0.15 }, 1);
  assert.equal(parked.speed, 0);
});

test('a turning car keeps most of its speed, with keys and with a joystick', () => {
  for (const push of [1, Math.SQRT1_2]) {
    const car = parkCar(0, 0, 0, { minX: -99, maxX: 99, minZ: -99, maxZ: 99 });
    drive(car, GAS, 2);
    drive(car, { right: push, forward: push }, 2);
    assert.ok(car.speed > 0.75 * MAX_SPEED && car.speed < MAX_SPEED, `${car.speed} m/s`);
  }
});

test('the car bounces softly off the end of the road, and then waits there quietly', () => {
  const car = parkCar(70);
  let farthest = 0;
  let back = 0;
  drive(car, GAS, 5, () => {
    assertOnRoad(car);
    farthest = Math.max(farthest, car.position.x);
    back = Math.max(back, farthest - car.position.x);
  });
  assert.ok(Math.abs(farthest - (AREA.maxX - CAR_SIZE.length / 2)) < 1e-6);
  assert.ok(back > 0.1 && back < 2, `${back} m back`);
  assert.ok(car.speed < 0.5);
});

test('an edge turns the car along the road, without bumping again and again', () => {
  for (const turn of [0.3, 0.8, 1.2]) {
    const car = parkCar(20, 4.5, EAST + turn);
    let hits = 0;
    let before = 0;
    drive(car, GAS, 4, () => {
      assertOnRoad(car);
      // A hit takes speed at once.
      if (car.speed < before - 0.6) hits += 1;
      before = car.speed;
    });
    assert.ok(car.position.x > 35, `${car.position.x}`);
    assert.ok(Math.abs(Math.cos(car.heading)) < 0.1, `${car.heading}`);
    assert.ok(hits <= 2, `${hits} hits`);
  }
});

test('the car never leaves the road, however it is driven', () => {
  const car = parkCar(8, 3);
  let seed = 7;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed / 2147483647) * 2 - 1;
  };
  for (let turn = 0; turn < 300; turn += 1) {
    drive(car, { right: random() * 1.5, forward: random() + 0.3 }, 0.6, () => assertOnRoad(car));
  }
});

test('a U-turn fits on the road from both sides', () => {
  for (const [z, right] of [[1.2, 1], [7.8, -1]]) {
    const car = parkCar(50, z);
    drive(car, GAS, 1);
    const isBack = () => Math.sin(car.heading) < -0.95;
    let seconds = 0;
    while (!isBack()) {
      car.update(STEP, { right, forward: 1 });
      assertOnRoad(car);
      seconds += STEP;
      assert.ok(seconds < 3.5, `${car.heading}`);
    }
  }
});

test('a car with its nose against the edge gets away to both sides and backwards', () => {
  for (const controls of [{ right: 1, forward: 1 }, { right: -1, forward: 1 }]) {
    const car = parkCar(50, 1.7, Math.PI);
    drive(car, controls, 1.5, () => assertOnRoad(car));
    drive(car, GAS, 1.5, () => assertOnRoad(car));
    assert.ok((car.position.x - 50) * controls.right > 3, `${car.position.x}`);
  }
  const car = parkCar(50, 1.7, Math.PI);
  drive(car, BACK, 1.5, () => assertOnRoad(car));
  assert.ok(car.position.z > 4);
});

test('a player who looks where the road goes drives straight', () => {
  const car = parkCar(10, 7, 0.9);
  drive(car, NONE, 0.1);
  for (let time = 0; time < 4; time += STEP) car.update(STEP, steerTowards(car, { x: 1, z: 0 }));
  assert.ok(Math.abs(car.heading - EAST) < 0.05);
  assert.ok(Math.abs(car.steering) < 0.05);
});
