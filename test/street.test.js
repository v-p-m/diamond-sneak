import assert from 'node:assert/strict';
import { beforeEach, describe, test } from 'node:test';
import './helpers/canvas-stub.js';
import { steerTowards } from './helpers/drive.js';
import { CAR_COLORS, createCar } from '../src/car.js';
import { LEVELS } from '../src/levels.js';
import { createNoise } from '../src/noise.js';
import { createPlayer } from '../src/player.js';
import { MY_HOUSE_FRONTS } from '../src/my-houses.js';
import { buildStreet, isInAreas } from '../src/street.js';
import { createStreetGame } from '../src/street-game.js';
import { WARDROBE } from '../src/wardrobe.js';

const STEP = 1 / 30;
const IDLE = { right: 0, forward: 0, sneak: false, jump: false, interact: false };

/** The camera is not needed, only the way that it looks. */
const createRig = () => ({ yaw: 0, used: false, reset() {}, glideTo() {}, follow() {}, update() {} });

describe('the street', () => {
  let player;
  let street;
  beforeEach(() => {
    player = createPlayer(createNoise());
    street = createStreetGame({ player, rig: createRig(), levels: LEVELS, myLevels: MY_HOUSE_FRONTS });
  });

  const press = (controls) => street.update(STEP, { ...IDLE, ...controls });
  const getPrompt = () => street.getStatus().prompt?.key ?? null;
  /** Hold the controls until `isDone`, and fail if it takes too long. */
  function hold(controls, isDone, seconds = 40) {
    for (let time = 0; time < seconds; time += STEP) {
      if (isDone()) return;
      press(controls);
    }
    assert.fail(`waited too long, at ${player.position.x}, ${player.position.z}: ${getPrompt()}`);
  }
  /** Drive towards { x, z } in the world until `isDone`. */
  function steer(way, isDone, seconds = 40) {
    for (let time = 0; time < seconds; time += STEP) {
      if (isDone()) return;
      press(steerTowards(street.car, way));
    }
    assert.fail(`drove too long, at ${player.position.x}, ${player.position.z}`);
  }
  const start = (level, unlockedLevel) => street.start({ level, unlockedLevel });

  function getIn() {
    hold({ right: 1 }, () => getPrompt() === 'getIn');
    press({ interact: true });
    assert.equal(street.getStatus().driving, true);
  }

  /** From the car to the gate of a house, and the prompt there. */
  function driveTo(level) {
    const { bay } = buildStreet(LEVELS, MY_HOUSE_FRONTS).plots[level - 1];
    const direction = Math.sign(bay.x - player.position.x);
    // Brakes in time.
    steer({ x: direction, z: 0 }, () => (bay.x - player.position.x) * direction < 7);
    hold({}, () => getPrompt() === 'getOut');
    press({ interact: true });
    assert.equal(street.getStatus().driving, false);
    // Walk to the fence, and along it to the gate.
    // An open gate would let the player in, so stop before it.
    hold({ forward: 1 }, () => player.position.z < 0.7);
    const side = Math.sign(bay.x - player.position.x);
    hold({ right: side }, () => (bay.x - player.position.x) * side < 0.2);
  }

  test('drives from the first house to the last one, and goes in', () => {
    start(1, LEVELS.length);
    getIn();
    driveTo(LEVELS.length);
    assert.equal(getPrompt(), 'visitHouse');
    assert.deepEqual(press({ interact: true }), { level: LEVELS.length });
  });

  test('a locked house only tells that it is locked', () => {
    start(2, 2);
    getIn();
    driveTo(3);
    assert.deepEqual(street.getStatus().prompt, { key: 'visitLocked', enabled: false });
    assert.equal(street.getStatus().hint, null);
    assert.equal(press({ interact: true }), null);
  });

  test('the hints lead to the car, to a house and in through the gate', () => {
    start(1, 2);
    assert.equal(street.getStatus().hint, 'hint-car');
    getIn();
    assert.equal(street.getStatus().hint, 'hint-drive');
    driveTo(2);
    assert.equal(street.getStatus().hint, 'hint-visit');
    assert.deepEqual(press({ interact: true }), { level: 2 });
    // Back from the house.
    start(2, 3);
    assert.equal(street.getStatus().hint, null);
  });

  test('every house has a start where nothing is in the way', () => {
    LEVELS.forEach((_, index) => {
      start(index + 1, LEVELS.length);
      const { x, z } = player.position;
      press({ right: 1 });
      press({ forward: 1 });
      assert.ok(player.position.x > x && player.position.z < z, `house ${index + 1}`);
    });
  });

  test('the player on foot stays on the street and off the car', () => {
    const { walkAreas } = buildStreet(LEVELS, MY_HOUSE_FRONTS);
    start(1, 1);
    for (const controls of [{ forward: 1 }, { right: -1 }, { forward: -1 }, { right: 1, forward: -1 }, { right: 1, forward: 1, jump: true }]) {
      for (let count = 0; count < 200; count += 1) {
        press(controls);
        const { x, y, z } = player.position;
        assert.ok(isInAreas(walkAreas, { x, z }), `${x}, ${z}`);
        assert.ok(y < 1.5);
      }
    }
  });

  const getPart = (name) => street.scene.getObjectByName(name);

  test('an open gate lets the player in without E, and a shut one does not', () => {
    const walkToGate = (level) => {
      start(level, 1);
      const { bay } = buildStreet(LEVELS, MY_HOUSE_FRONTS).plots[level - 1];
      hold({ right: 1 }, () => player.position.x > bay.x - 0.1);
      for (let count = 0; count < 60; count += 1) {
        const visited = press({ forward: 1 });
        if (visited !== null) return visited;
      }
      return null;
    };
    assert.deepEqual(walkToGate(1), { level: 1 });
    assert.equal(walkToGate(2), null);
    assert.ok(player.position.z > 0);
  });

  test('the gate of the next house opens first, and arrows lead to it', () => {
    street.start({ level: 1, unlockedLevel: 2, goal: 2, celebrate: true });
    const { x } = player.position;
    assert.equal(street.getStatus().hint, 'hint-next');
    // The player waits, and cannot do anything yet.
    for (let time = 0; time < 1; time += STEP) press({ right: 1, interact: true });
    assert.equal(player.position.x, x);
    assert.equal(getPrompt(), null);
    hold({}, () => street.getStatus().hint !== 'hint-next', 5);
    assert.equal(street.getStatus().hint, 'hint-car');
    assert.equal(getPart('guide').visible, false);
    getIn();
    press({});
    assert.equal(getPart('guide').visible, true);
    driveTo(2);
    assert.equal(getPart('guide').visible, false);
    assert.equal(getPart('arrow').visible, true);
    assert.ok(Math.abs(getPart('arrow').position.x - buildStreet(LEVELS, MY_HOUSE_FRONTS).plots[1].bay.x) < 0.01);
    assert.deepEqual(press({ interact: true }), { level: 2 });
  });

  test('a new player is sent to the open gate, not to the car', () => {
    street.start({ level: 1, unlockedLevel: 1, goal: 1 });
    press({});
    assert.equal(street.getStatus().hint, 'hint-visit');
    assert.equal(getPart('arrow').position.x, 0);
  });

  test('the camera never turns the car, and follows it only while driving', (t) => {
    const rig = createRig();
    const follow = t.mock.method(rig, 'follow');
    street = createStreetGame({ player, rig, levels: LEVELS, myLevels: MY_HOUSE_FRONTS });
    start(1, 1);
    press({});
    assert.equal(follow.mock.callCount(), 0);
    getIn();
    const { heading } = street.car;
    for (let count = 0; count < 60; count += 1) {
      rig.yaw += 0.3;
      press({ forward: 1 });
    }
    assert.ok(Math.abs(street.car.heading - heading) < 1e-9);
    const [, yaw, isMoving] = follow.mock.calls.at(-1).arguments;
    assert.ok(Math.abs(yaw - heading - Math.PI) < 1e-9);
    assert.equal(isMoving, true);
    hold({}, () => street.car.speed === 0);
    press({});
    assert.equal(follow.mock.calls.at(-1).arguments[2], false);
  });

  test('nobody can get out of a car that goes fast', () => {
    start(1, 1);
    getIn();
    for (const forward of [1, -1]) {
      for (let count = 0; count < 40; count += 1) press({ forward });
      assert.equal(getPrompt(), null);
      press({ forward, interact: true });
      assert.equal(street.getStatus().driving, true);
    }
  });

  const { side, driveAreas, walkAreas, myPlots } = buildStreet(LEVELS, MY_HOUSE_FRONTS);

  test('drives by the side street to every own house, goes in, and finds the way back', () => {
    MY_HOUSE_FRONTS.forEach((_, index) => {
      street.start({ level: 1, unlockedLevel: 1, goal: 1 });
      const { bay } = myPlots[index];
      getIn();
      steer({ x: -1, z: 0 }, () => player.position.x < side.x + 8);
      hold({}, () => getPrompt() === 'getOut');
      // Brakes before the pavement at the first house, and turns at the others.
      steer({ x: 0, z: -1 }, () => player.position.z < bay.z + (index > 0 ? 5 : 11));
      if (index > 0) steer({ x: -1, z: 0 }, () => player.position.x < bay.x + 8);
      hold({}, () => getPrompt() === 'getOut');
      // The arrow over the car leads back to the goal by the side street.
      const { rotation } = getPart('guide');
      assert.equal(getPart('guide').visible, true);
      if (index > 0) assert.ok(Math.sin(rotation.y) > 0.99, 'to the right first');
      else assert.ok(Math.cos(rotation.y) > 0.9, 'to the main road');
      press({ interact: true });
      hold({ forward: 1 }, () => player.position.z < bay.z - 2.6);
      const way = Math.sign(bay.x - player.position.x);
      hold({ right: way }, () => (bay.x - player.position.x) * way < 0.2);
      assert.equal(getPrompt(), 'visitHouse');
      assert.deepEqual(press({ interact: true }), { myHouse: index });

      // Back from the house, and in again without E.
      street.start({ level: 1, myHouse: index, unlockedLevel: 1 });
      assert.ok(isInAreas(walkAreas, player.position));
      hold({ right: 1 }, () => player.position.x > bay.x - 0.1);
      let visited = null;
      hold({ forward: 1 }, () => {
        visited ??= press({ forward: 1 });
        return visited !== null;
      }, 3);
      assert.deepEqual(visited, { myHouse: index });
    });
  });

  test('the car fits on the pavements, and the player gets out on the right side of the fence', () => {
    const { solids } = buildStreet(LEVELS, MY_HOUSE_FRONTS);
    const { car } = street;
    const places = [
      // Between the fence and the road, in front of an open gate and a shut one, and by the lamps.
      { x: 0, z: 1.2 }, { x: 15, z: 1.2 }, { x: 7.5, z: 12.5 },
      { x: myPlots[0].bay.x, z: myPlots[0].gate.max.z + 1.1 },
      { x: side.x + 5.4, z: -5, turn: 0 },
    ];
    for (const { x, z, turn = Math.PI / 2 } of places) {
      start(1, 1);
      getIn();
      car.park({ x, z, turn });
      press({});
      assert.ok(Math.hypot(car.position.x - x, car.position.z - z) < 1e-6, `pushed away from ${x}, ${z}`);
      assert.ok(!solids.some(({ box }) => box.intersectsBox(car.solid.box)), `into something at ${x}, ${z}`);
      assert.equal(press({ interact: true }), null);
      assert.equal(street.getStatus().driving, false);
      assert.ok(isInAreas(walkAreas, player.position), `${player.position.x}, ${player.position.z}`);
      assert.equal(press({}), null);
      assert.equal(getPrompt() === null, false);
    }
  });

  test('nothing solid is where the car can be', () => {
    const { solids } = buildStreet(LEVELS, MY_HOUSE_FRONTS);
    for (const { minX, maxX, minZ, maxZ } of driveAreas) {
      for (const { box } of solids) {
        const isApart = box.min.x >= maxX || box.max.x <= minX || box.min.z >= maxZ || box.max.z <= minZ;
        assert.ok(isApart, JSON.stringify(box));
      }
    }
  });

  test('the car stays on the streets, also where they meet', () => {
    const car = createCar(driveAreas);
    const isOnRoad = () => {
      const { min, max } = car.solid.box;
      return [min.x + 1e-6, max.x - 1e-6].every((x) => [min.z + 1e-6, max.z - 1e-6].every((z) => isInAreas(driveAreas, { x, z })));
    };
    const visited = new Set();
    let seed = 5;
    for (let turn = 0; turn < 400; turn += 1) {
      // In turns from both ends of the side street and from the middle.
      if (turn % 20 === 0) car.park({ x: side.x, z: [side.mainZ, -5, -17][(turn / 20) % 3], turn: 0 });
      seed = (seed * 16807) % 2147483647;
      const angle = (seed / 2147483647) * Math.PI * 2;
      for (let count = 0; count < 30; count += 1) {
        const before = { ...car.position };
        car.update(STEP, steerTowards(car, { x: Math.sin(angle), z: Math.cos(angle) }));
        assert.ok(isOnRoad(), `${car.position.x}, ${car.position.z}`);
        // No jumps from one road to the other.
        assert.ok(Math.hypot(car.position.x - before.x, car.position.z - before.z) < 1);
        driveAreas.forEach((area, index) => isInAreas([area], car.position) && visited.add(index));
      }
    }
    assert.equal(visited.size, driveAreas.length);
  });

  test('the player cannot walk off the side street', () => {
    for (let round = 0; round < 3; round += 1) {
      street.start({ level: 1, myHouse: round, unlockedLevel: 1 });
      for (const controls of [{ right: 1, forward: -1 }, { forward: -1 }, { right: -1, forward: -1, jump: true }, { right: -1 }, { right: 1 }]) {
        for (let count = 0; count < 250; count += 1) {
          press(controls);
          assert.ok(isInAreas(walkAreas, player.position), `${player.position.x}, ${player.position.z}`);
        }
      }
    }
  });

  test('the flag starts the daily challenge, also at a locked house', () => {
    street.start({ level: 1, unlockedLevel: 1 });
    assert.equal(getPart('flag').visible, false);
    LEVELS.forEach((_, index) => {
      street.start({ level: index + 1, unlockedLevel: 1, challengeLevel: index + 1 });
      assert.equal(getPart('flag').visible, true);
      assert.notEqual(getPrompt(), 'playChallenge');
      hold({ right: 1 }, () => getPrompt() === 'playChallenge');
      assert.deepEqual(press({ interact: true }), { challenge: true });
    });
  });

  test('the horn sounds once for each press, and only in the car', (t) => {
    const honk = t.mock.method(street.car, 'honk');
    start(1, 1);
    press({ jump: true });
    getIn();
    for (const jump of [true, true, false, true, false]) press({ jump });
    assert.equal(honk.mock.callCount(), 2);
  });

  test('the car gets every colour that can be chosen', () => {
    assert.deepEqual(WARDROBE.car.map(({ id }) => id).sort(), Object.keys(CAR_COLORS).sort());
  });
});
