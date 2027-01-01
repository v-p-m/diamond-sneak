import assert from 'node:assert/strict';
import { beforeEach, describe, test } from 'node:test';
import './helpers/canvas-stub.js';
import { steerTowards } from './helpers/drive.js';
import { CAR_SIZE } from '../src/car.js';
import { LEVELS } from '../src/levels.js';
import { MY_HOUSE_FRONTS } from '../src/my-houses.js';
import { createNoise } from '../src/noise.js';
import { createPlayer } from '../src/player.js';
import { buildStreet } from '../src/street.js';
import { createStreetGame } from '../src/street-game.js';
import { createStrollPaths, LANE } from '../src/stroll-paths.js';
import { isInAreas, TOWN, TOWN_PLACES } from '../src/town.js';

const STEP = 1 / 30;
const IDLE = { right: 0, forward: 0, sneak: false, jump: false, interact: false };
const RIG = { yaw: 0, used: false, reset() {}, glideTo() {}, follow() {}, update() {} };
// Of the body, without the arms.
const BODY = 0.3;

const createRandom = (seed) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};
const getDistance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

describe('the townspeople', () => {
  const { walkAreas, solids } = buildStreet(LEVELS, MY_HOUSE_FRONTS);
  let player;
  let street;
  let people;
  beforeEach(() => {
    player = createPlayer(createNoise());
    street = createStreetGame({ player, rig: RIG, levels: LEVELS, myLevels: MY_HOUSE_FRONTS });
    ({ people } = street);
    street.start({ level: 1, unlockedLevel: 1 });
  });

  const press = (controls = {}) => street.update(STEP, { ...IDLE, ...controls });
  const wait = (seconds) => {
    for (let time = 0; time < seconds; time += STEP) press();
  };
  /** The hand of the waving arm is over the shoulder. */
  const isWaving = (object) => {
    let most = 0;
    object.traverse(({ rotation }) => { most = Math.max(most, rotation.z); });
    return most > 1.8;
  };
  /** On the pavement or the road, and not on the way over the edge. */
  const isOnStreet = ({ position }) => position.y < 0.2 && isInAreas(walkAreas, position);

  function getIn() {
    player.spawn({ x: street.car.position.x, z: street.car.position.z + 1.6 });
    assert.equal(street.getStatus().prompt?.key, 'getIn');
    press({ interact: true });
    assert.equal(street.getStatus().driving, true);
  }

  function isInCar({ x, z }) {
    const { position, heading } = street.car;
    const [dx, dz] = [x - position.x, z - position.z];
    const [sin, cos] = [Math.sin(heading), Math.cos(heading)];
    const ahead = Math.max(Math.abs(dx * sin + dz * cos) - CAR_SIZE.length / 2, 0);
    const beside = Math.max(Math.abs(dx * cos - dz * sin) - CAR_SIZE.width / 2, 0);
    return Math.hypot(ahead, beside) < BODY;
  }

  test('stroll on the pavements, where nothing is in the way', () => {
    for (const path of createStrollPaths()) {
      for (let distance = 0; distance <= path.length; distance += 0.25) {
        const { edge, out } = path.at(distance);
        const [x, z] = [edge.x + out.x * LANE, edge.z + out.z * LANE];
        assert.ok(isInAreas(walkAreas, { x, z }), `${x}, ${z}`);
        assert.ok(!solids.some(({ box }) => (
          x + BODY > box.min.x && x - BODY < box.max.x && z + BODY > box.min.z && z - BODY < box.max.z
        )), `in something at ${x}, ${z}`);
      }
    }
  });

  test('walk smoothly round the blocks, and sit at the café', () => {
    const cafe = TOWN.places.find(({ kind }) => kind === TOWN_PLACES.CAFE);
    player.spawn({ x: 0, z: 7 });
    const visited = people.strollers.map(() => new Set());
    const seats = people.guests.map(({ position }) => position.clone());
    for (let time = 0; time < 130; time += STEP) {
      const before = people.strollers.map(({ position }) => position.clone());
      press();
      people.strollers.forEach((person, index) => {
        assert.ok(person.position.distanceTo(before[index]) < 0.15);
        visited[index].add(`${Math.round(person.position.x / 8)} ${Math.round(person.position.z / 8)}`);
      });
    }
    visited.forEach((places, index) => assert.ok(places.size >= 6, `stroller ${index} saw ${places.size} places`));
    people.guests.forEach(({ position }, index) => {
      assert.deepEqual(position, seats[index]);
      assert.ok(Math.abs(position.x - cafe.x) < 7.5 && position.z < cafe.z && position.z > cafe.z - 6);
    });
  });

  test('somebody comes to meet the player at every house, and waves', () => {
    const starts = [
      ...LEVELS.map((_, index) => ({ level: index + 1 })),
      ...MY_HOUSE_FRONTS.map((_, index) => ({ level: 1, myHouse: index })),
    ];
    for (const place of starts) {
      street.start({ ...place, unlockedLevel: 1 });
      assert.ok(people.strollers.every(({ position }) => getDistance(position, player.position) > 5));
      let time = 0;
      while (!people.strollers.some(isWaving)) {
        press();
        time += STEP;
        assert.ok(time < 8, `nobody came to ${JSON.stringify(place)}`);
      }
    }
  });

  test('a wave ends, and the stroller walks on past the player', () => {
    wait(4);
    const near = people.strollers.find(({ position }) => getDistance(position, player.position) < 8);
    wait(20);
    assert.equal(isWaving(near), false);
    assert.ok(getDistance(near.position, player.position) > 6);
  });

  test('the guests of the café wave too', () => {
    const cafe = TOWN.places.find(({ kind }) => kind === TOWN_PLACES.CAFE);
    player.spawn({ x: cafe.x, z: cafe.z - 2 });
    wait(1);
    assert.ok(people.guests.every(isWaving));
    wait(5);
    assert.ok(!people.guests.some(isWaving));
  });

  test('never slow the player down, and are never walked through', () => {
    const random = createRandom(21);
    let met = 0;
    for (let turn = 0; turn < 400; turn += 1) {
      const person = people.strollers[turn % people.strollers.length];
      const angle = random() * Math.PI * 2;
      const from = { x: person.position.x + Math.sin(angle) * 4, z: person.position.z + Math.cos(angle) * 4 };
      const isFree = isInAreas(walkAreas, from) && !solids.some(({ box }) => (
        from.x + 0.4 > box.min.x && from.x - 0.4 < box.max.x && from.z + 0.4 > box.min.z && from.z - 0.4 < box.max.z
      ));
      if (!isFree || getDistance(from, street.car.position) < 3) continue;
      player.spawn(from);
      // Straight at them, and then wherever the player likes.
      const wobble = (random() - 0.5) * (turn % 3);
      for (let count = 0; count < 60; count += 1) {
        const way = { x: person.position.x - player.position.x, z: person.position.z - player.position.z };
        const direction = Math.atan2(way.x, way.z) + wobble;
        if (press({ right: Math.sin(direction), forward: -Math.cos(direction), jump: turn % 5 === 0 }) !== null) break;
        for (const each of people.strollers) {
          if (!isOnStreet(each)) continue;
          const distance = getDistance(each.position, player.position);
          assert.ok(distance > 0.55, `${distance} m from the player, turn ${turn}`);
          if (distance < 2) met += 1;
        }
      }
    }
    assert.ok(met > 500, `met ${met} times`);
  });

  test('hop away from the car, whoever drives', () => {
    const random = createRandom(8);
    getIn();
    let hops = 0;
    for (let turn = 0; turn < 500; turn += 1) {
      const person = people.strollers[turn % people.strollers.length];
      // From the middle of the road beside them, and from the end of a pavement.
      const road = [...TOWN.streets, ...TOWN.crossStreets].find((area) => isInAreas([area], person.position));
      if (!road) { press(); continue; }
      const isAlongX = road.maxX - road.minX > road.maxZ - road.minZ;
      const shift = (random() < 0.5 ? -1 : 1) * (7 + random() * 9);
      const across = 2 + random() * 10;
      const place = isAlongX
        ? { x: person.position.x + shift, z: road.minZ + across }
        : { x: road.minX + across, z: person.position.z + shift };
      const towards = Math.atan2(person.position.x - place.x, person.position.z - place.z);
      street.car.park({ ...place, turn: towards });
      // The car comes from nowhere here, which no player can do.
      for (let count = 0; count < 15; count += 1) press();
      const wobble = (random() - 0.5) * (turn % 3) * 0.5;
      for (let count = 0; count < 75; count += 1) {
        const direction = Math.atan2(person.position.x - street.car.position.x, person.position.z - street.car.position.z) + wobble;
        press(steerTowards(street.car, { x: Math.sin(direction), z: Math.cos(direction) }));
        for (const each of people.strollers) {
          assert.ok(!isInCar(each.position), `the car is at a stroller, turn ${turn}, ${each.position.y} high`);
          if (!isOnStreet(each) && getDistance(each.position, street.car.position) < 4) hops += 1;
        }
      }
    }
    assert.ok(hops > 500, `${hops} hops`);
  });

  test('a car passing on the road bothers nobody', () => {
    getIn();
    street.car.park({ x: -5, z: 7.5, turn: Math.PI / 2 });
    for (let count = 0; count < 90; count += 1) {
      press({ forward: 1 });
      assert.ok(people.strollers.every(isOnStreet));
    }
  });

  test('a car parked on the pavement makes them turn round, and the way is free again after it', () => {
    wait(1);
    const near = people.strollers.find(({ position }) => getDistance(position, player.position) < 12);
    player.spawn({ x: 0, z: 12 });
    // On top of the lane, between the stroller and the player, and then right at the stroller.
    for (const gap of [-3.5, 0]) {
      street.car.park({ x: near.position.x + gap, z: 1.25, turn: Math.PI / 2 });
      for (let time = 0; time < 12; time += STEP) {
        press();
        if (time > 0.5) assert.ok(!isInCar(near.position));
      }
      street.car.park({ x: 0, z: 7, turn: Math.PI / 2 });
      wait(6);
      assert.ok(isOnStreet(near));
      const { x } = near.position;
      wait(2);
      assert.ok(Math.abs(near.position.x - x) > 1);
    }
  });

  test('the player gets out of the car without anybody in the way', () => {
    getIn();
    for (const person of people.strollers) {
      for (let count = 0; count < 20; count += 1) {
        const { x, z } = person.position;
        street.car.park({ x: x + (count % 5) - 2, z: z + 2, turn: Math.PI / 2 });
        for (let wave = 0; wave < 15; wave += 1) press();
        press({ interact: true });
        assert.equal(street.getStatus().driving, false);
        for (const each of people.strollers) {
          assert.ok(!isOnStreet(each) || getDistance(each.position, player.position) > 0.55);
        }
        press({ interact: true });
        assert.equal(street.getStatus().driving, true);
      }
    }
  });

  test('are light to draw', () => {
    people.object.children.forEach((person) => {
      let meshes = 0;
      person.traverse(({ isMesh }) => { meshes += isMesh ? 1 : 0; });
      assert.ok(meshes <= 7, `${meshes} meshes`);
    });
    // Only those who are near.
    press();
    people.object.children.forEach(({ visible, position }) => {
      assert.equal(visible, getDistance(position, player.position) < 48);
    });
  });
});
