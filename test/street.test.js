import assert from 'node:assert/strict';
import { beforeEach, describe, test } from 'node:test';
import * as THREE from 'three';
import './helpers/canvas-stub.js';
import { steerTowards } from './helpers/drive.js';
import { CAR_COLORS, createCar } from '../src/car.js';
import { LEVELS } from '../src/levels.js';
import { createFader } from '../src/fading.js';
import { createNoise } from '../src/noise.js';
import { createPlayer } from '../src/player.js';
import { MY_HOUSE_FRONTS } from '../src/my-houses.js';
import { buildStreet } from '../src/street.js';
import { createStreetGame } from '../src/street-game.js';
import { getWayPoint, isAtLot, isInAreas, PLOT_WIDTH, TOWN } from '../src/town.js';
import { WARDROBE, WARDROBE_ROOMS } from '../src/wardrobe.js';

const STEP = 1 / 30;
// From the gate to the back of a house.
const HOUSE_BACK = 9;
const IDLE = { right: 0, forward: 0, sneak: false, jump: false, interact: false };

/** The camera is not needed, only the way that it looks. */
const createRig = () => ({ yaw: 0, used: false, reset() {}, glideTo() {}, follow() {}, update() {} });

describe('the street', () => {
  const { driveAreas, walkAreas, placeAreas, plots, myPlots, solids, fadeable, group } = buildStreet(LEVELS, MY_HOUSE_FRONTS);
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
  const getVisitKey = (level) => (LEVELS[level - 1].shop ? 'visitBakery' : 'visitHouse');
  const start = (level, unlockedLevel) => street.start({ level, unlockedLevel });

  function getIn() {
    hold({ right: 1 }, () => getPrompt() === 'getIn');
    press({ interact: true });
    assert.equal(street.getStatus().driving, true);
  }

  /** From the car to a gate, and the prompt there. `getWay` tells where to drive next. */
  function driveToPlot({ bay, lot }, getWay = () => getWayPoint(street.car.position, lot)) {
    const isNear = () => isAtLot(player.position, lot) || (
      Math.abs(player.position.z - lot.z - 7) < 7 && Math.abs(bay.x - player.position.x) < 7 + Math.abs(street.car.speed) / 2
    );
    for (let time = 0; !isNear(); time += STEP) {
      assert.ok(time < 60, `drove too long, at ${player.position.x}, ${player.position.z}`);
      const { x, z } = getWay();
      const { position } = street.car;
      // Along the street of the house, and not towards its fence.
      const isThere = Math.abs(position.z - lot.z - 7) < 7;
      const way = isThere ? { x: bay.x - position.x, z: 0 } : { x: x - position.x, z: z - position.z };
      press(steerTowards(street.car, way));
      assert.ok(isInAreas(walkAreas, player.position), `${player.position.x}, ${player.position.z}`);
    }
    hold({}, () => getPrompt() === 'getOut');
    press({ interact: true });
    assert.equal(street.getStatus().driving, false);
    // Walk to the fence, and along it to the gate.
    // An open gate would let the player in, so stop before it.
    hold({ forward: 1 }, () => player.position.z < lot.z + 0.7);
    const side = Math.sign(bay.x - player.position.x);
    hold({ right: side }, () => (bay.x - player.position.x) * side < 0.2);
  }
  const driveTo = (level) => driveToPlot(plots[level - 1]);

  test('drives from the first house to the last one, and goes in', () => {
    start(1, LEVELS.length);
    getIn();
    driveTo(LEVELS.length);
    assert.equal(getPrompt(), getVisitKey(LEVELS.length));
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
      const { bay } = plots[level - 1];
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
    assert.ok(Math.abs(getPart('arrow').position.x - plots[1].bay.x) < 0.01);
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

  test('the arrow over the car leads from each house to the next one', () => {
    for (let level = 1; level < LEVELS.length; level += 1) {
      street.start({ level, unlockedLevel: level + 1, goal: level + 1 });
      getIn();
      press({});
      const guide = getPart('guide');
      assert.equal(guide.visible, true);
      driveToPlot(plots[level], () => {
        const { x, z } = street.car.position;
        return { x: x + Math.sin(guide.rotation.y), z: z + Math.cos(guide.rotation.y) };
      });
      assert.equal(guide.visible, false);
      assert.equal(getPrompt(), getVisitKey(level + 1));
      assert.deepEqual(press({ interact: true }), { level: level + 1 });
    }
  });

  test('the gate of the next house is celebrated on every street', () => {
    const rig = createRig();
    const seen = [];
    rig.update = (_, { x, z }) => seen.push({ x, z });
    street = createStreetGame({ player, rig, levels: LEVELS, myLevels: MY_HOUSE_FRONTS });
    for (let level = 1; level < LEVELS.length; level += 1) {
      street.start({ level, unlockedLevel: level + 1, goal: level + 1, celebrate: true });
      seen.length = 0;
      let confettiPlace = null;
      const confetti = street.scene.children.find((child) => child.isInstancedMesh);
      hold({}, () => {
        if (confetti.visible) confettiPlace ??= confetti.position.clone();
        return street.getStatus().hint !== 'hint-next';
      }, 9);
      const { lot } = plots[level];
      assert.ok(seen.some(({ x, z }) => Math.hypot(x - lot.x, z - lot.z) < 0.01), `the camera at gate ${level + 1}`);
      assert.ok(confettiPlace && Math.hypot(confettiPlace.x - lot.x, confettiPlace.z - lot.z) < 0.01);
      // And back to the player.
      const last = seen.at(-1);
      assert.ok(Math.hypot(last.x - player.position.x, last.z - player.position.z) < 0.01);
    }
  });

  test('the shadows are where the player is, on every street', () => {
    const sun = street.scene.children.find((child) => child.isDirectionalLight);
    [...plots, ...myPlots].forEach(({ gate }, index) => {
      const isMine = index >= plots.length;
      street.start({ level: isMine ? 1 : index + 1, myHouse: isMine ? index - plots.length : null, unlockedLevel: 1 });
      press({});
      const { camera } = sun.shadow;
      sun.updateMatrixWorld();
      // The way of the sunlight in src/lighting.js.
      const toSun = new THREE.Matrix4().lookAt(sun.position, new THREE.Vector3(), THREE.Object3D.DEFAULT_UP)
        .setPosition(sun.position).invert();
      for (const z of [-HOUSE_BACK, 0, 14]) {
        const place = new THREE.Vector3((gate.min.x + gate.max.x) / 2, 0, gate.max.z + z).applyMatrix4(toSun);
        assert.ok(place.x > camera.left && place.x < camera.right, `house ${index + 1}, ${z}`);
        assert.ok(place.y > camera.bottom && place.y < camera.top, `house ${index + 1}, ${z}`);
      }
    });
  });

  test('drives to every own house, goes in, and finds the way back', () => {
    myPlots.forEach((plot, index) => {
      street.start({ level: 1, unlockedLevel: 1, goal: 1 });
      getIn();
      driveToPlot(plot);
      assert.equal(getPrompt(), 'visitHouse');
      assert.deepEqual(press({ interact: true }), { myHouse: index });

      // Back from the house, and in again without E.
      street.start({ level: 1, myHouse: index, unlockedLevel: 1 });
      assert.ok(isInAreas(walkAreas, player.position));
      hold({ right: 1 }, () => player.position.x > plot.bay.x - 0.1);
      let visited = null;
      hold({ forward: 1 }, () => {
        visited ??= press({ forward: 1 });
        return visited !== null;
      }, 3);
      assert.deepEqual(visited, { myHouse: index });

      // And by car to the last house.
      street.start({ level: 1, myHouse: index, unlockedLevel: LEVELS.length });
      getIn();
      driveTo(LEVELS.length);
      assert.equal(getPrompt(), getVisitKey(LEVELS.length));
    });
  });

  test('the car fits on the pavements, and the player gets out on the right side of the fence', () => {
    const { car } = street;
    const [, crossStreet] = TOWN.crossStreets;
    const places = [
      // Between the fence and the road, in front of an open gate and a shut one, and by the lamps.
      { x: 0, z: 1.2 }, { x: 15, z: 1.2 }, { x: 7.5, z: 12.5 },
      { x: myPlots[0].bay.x, z: myPlots[0].gate.max.z + 1.1 },
      // At the side of a cross street, and on a zebra crossing.
      { x: crossStreet.maxX - 1.6, z: -9, turn: 0 }, { x: crossStreet.minX + 7, z: 1.2 },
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
    const middle = ({ minX, maxX, minZ, maxZ }) => ({ x: (minX + maxX) / 2, z: (minZ + maxZ) / 2 });
    const corners = TOWN.streets.flatMap((along) => TOWN.crossStreets.map((across) => ({ x: middle(across).x, z: middle(along).z })));
    let seed = 5;
    for (let turn = 0; turn < 600; turn += 1) {
      // In turns from all the crossings.
      if (turn % 10 === 0) car.park({ ...corners[(turn / 10) % corners.length], turn: 0 });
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

  test('the player cannot walk off any street, except into the café, the park and the home', () => {
    // A step into an open gate, before the street notices it.
    const gateways = [...plots, ...myPlots].map(({ gate }) => (
      { minX: gate.min.x, maxX: gate.max.x, minZ: gate.min.z - 0.2, maxZ: gate.max.z }
    ));
    for (let index = 0; index < plots.length + myPlots.length; index += 1) {
      const isMine = index >= plots.length;
      const place = { level: isMine ? 1 : index + 1, myHouse: isMine ? index - plots.length : null };
      for (const towards of [{ right: 1 }, { right: -1 }]) {
        street.start({ ...place, unlockedLevel: 1 });
        // Past the crossings, to the hedges on both sides of the cross streets.
        for (const controls of [{ forward: -1 }, towards, { ...towards, forward: -1, jump: true }, { ...towards, forward: 1 }]) {
          for (let count = 0; count < 400; count += 1) {
            if (press(controls) !== null) break;
            assert.ok(isInAreas([...walkAreas, ...placeAreas, ...gateways], player.position), `${player.position.x}, ${player.position.z}`);
          }
        }
      }
    }
  });

  test('the buildings of the town stop the player, and nothing can be done there', () => {
    for (const { kind, x, z } of TOWN.buildings) {
      for (const shift of [-7, -3, 0, 3, 7]) {
        start(1, LEVELS.length);
        player.spawn({ x: x + shift, z: z + 1.3 });
        for (let count = 0; count < 90; count += 1) {
          assert.equal(press({ forward: 1, jump: count % 2 === 0, interact: count % 20 === 0 }), null);
          assert.ok(player.position.z > z, `in the ${kind}`);
        }
        assert.equal(getPrompt(), null, kind);
      }
    }
  });

  test('the buildings of the town stay on their lots, and are light to draw', () => {
    for (const { kind, x, z } of TOWN.buildings) {
      const building = group.getObjectByName(kind);
      const { min, max } = new THREE.Box3().setFromObject(building);
      assert.ok(min.x > x - PLOT_WIDTH / 2 && max.x < x + PLOT_WIDTH / 2 && max.z < z && min.z > z - 12, kind);
      // No higher than the area with shadows.
      assert.ok(max.y > 3 && max.y < 8, `${kind} is ${max.y} high`);
      let meshes = 0;
      building.traverse(({ isMesh }) => { meshes += isMesh ? 1 : 0; });
      assert.ok(meshes <= 2, `${kind} has ${meshes} meshes`);
    }
  });

  test('a building of the town fades only while it is in front of the player', () => {
    const camera = new THREE.PerspectiveCamera();
    const fader = createFader(camera);
    for (const { kind, x, z } of TOWN.buildings) {
      const { materials } = fadeable.find(({ bounds }) => bounds.containsPoint(new THREE.Vector3(x, 1, z - 4)));
      const look = (from, to) => {
        camera.position.set(x, 5, from);
        for (let count = 0; count < 60; count += 1) fader.update(STEP, [new THREE.Vector3(x, 0, to)], fadeable);
        return materials.map(({ opacity }) => opacity);
      };
      assert.ok(look(z - 2, z - 12).every((opacity) => opacity < 0.5), kind);
      assert.ok(look(z + 8, z + 2).every((opacity) => opacity === 1), kind);
    }
  });

  describe('the home, the café and the park', () => {
    const [home, cafe, park] = TOWN.places;
    /** Walk straight to { x, z }, seen from the gate of a place. */
    function walkTo(place, x, z) {
      const goal = { x: place.x + x, z: place.z + z };
      const getWay = () => ({ x: goal.x - player.position.x, z: goal.z - player.position.z });
      for (let time = 0; time < 12; time += STEP) {
        const way = getWay();
        const length = Math.hypot(way.x, way.z);
        if (length < 0.2) return;
        assert.equal(press({ right: way.x / length, forward: -way.z / length }), null);
      }
      assert.fail(`stuck at ${player.position.x - place.x}, ${player.position.z - place.z}, on the way to ${x}, ${z}`);
    }

    test('the player walks into the café, over to the park, round the fountain and out', () => {
      start(1, 1);
      player.spawn({ x: cafe.x, z: cafe.z + 1.3 });
      walkTo(cafe, 0, -3);
      walkTo(cafe, 0, -8.3);
      for (const x of [-2.6, 2.6, 0]) walkTo(cafe, x, -8.4);
      walkTo(cafe, 0, -5.2);
      walkTo(cafe, 5.3, -5.2);
      walkTo(cafe, 5.6, -4);
      walkTo(cafe, 7.5, -3.1);
      for (const [x, z] of [[-2.5, -3.3], [-2.5, -8.4], [2.5, -8.4], [2.5, -3.3], [0, -3.3], [0, 1.3]]) walkTo(park, x, z);
      assert.ok(isInAreas(walkAreas, player.position));
      assert.equal(getPrompt(), null);
    });

    test('a car parked in front of an entrance leaves room to walk in', () => {
      for (const place of [home, cafe, park]) {
        start(1, 1);
        street.car.park({ x: place.x, z: place.z + 1.2, turn: Math.PI / 2 });
        player.spawn({ x: place.x + 2.15, z: place.z + 2.8 });
        walkTo(place, 2.15, -1);
      }
    });

    test('the player gets nowhere else from there, and never gets stuck', () => {
      let seed = 11;
      const random = () => {
        seed = (seed * 16807) % 2147483647;
        return seed / 2147483647;
      };
      for (const place of [home, cafe, park]) {
        start(1, 1);
        // Visits every corner and jumps on the benches.
        for (let turn = 0; turn < 500; turn += 1) {
          if (turn % 10 === 0) player.spawn({ x: place.x, z: place.z - 1.5 });
          const angle = random() * Math.PI * 2;
          const from = player.position.clone();
          const controls = { right: Math.cos(angle), forward: Math.sin(angle), jump: turn % 2 === 0 };
          for (let count = 0; count < 45; count += 1) {
            assert.equal(press(controls), null);
            const { x, y, z } = player.position;
            assert.ok(isInAreas([...walkAreas, ...placeAreas], { x, z }), `${x - place.x}, ${z - place.z}`);
            assert.ok(y < 2.3, `${y} high`);
          }
          if (player.position.distanceTo(from) > 0.1) continue;
          const around = [{ right: 1 }, { right: -1 }, { forward: 1 }, { forward: -1 }].some((way) => {
            for (let count = 0; count < 10; count += 1) press(way);
            return player.position.distanceTo(from) > 0.3;
          });
          assert.ok(around, `stuck at ${from.x - place.x}, ${from.z - place.z}`);
        }
      }
    });

    test('the player changes clothes and paints the car at home, and stays there', () => {
      start(1, 1);
      player.spawn({ x: home.x, z: home.z + 1.3 });
      assert.equal(getPrompt(), null);
      walkTo(home, 2.5, -3);
      walkTo(home, 4.3, -3.6);
      assert.equal(getPrompt(), 'paintCar');
      assert.deepEqual(press({ interact: true }), { room: 'car' });
      walkTo(home, 0, -4.6);
      assert.equal(getPrompt(), null);
      walkTo(home, 0, -7.5);
      walkTo(home, -1.5, -9.2);
      assert.equal(getPrompt(), 'changeClothes');
      assert.deepEqual(press({ interact: true }), { room: 'clothes' });
      for (const [x, z] of [[0, -7.5], [0, 1.3]]) walkTo(home, x, z);
      assert.ok(isInAreas(walkAreas, player.position));
    });

    test('the way home is told to a player who knows the car', () => {
      start(1, 1);
      getIn();
      assert.equal(street.getStatus().hint, 'hint-drive');
      press({ interact: true });
      getIn();
      assert.equal(street.getStatus().hint, 'hint-home');
    });

    for (const [name, place] of [['home', home], ['café', cafe]]) test(`what hides the player in the ${name} fades, and comes back outside`, () => {
      const camera = new THREE.PerspectiveCamera();
      const fader = createFader(camera);
      const roof = fadeable.find(({ bounds }) => bounds.containsPoint(new THREE.Vector3(place.x, 4, place.z - 8)));
      const look = (z) => {
        // As src/camera.js does on foot.
        camera.position.set(place.x, 5.7, place.z + z + 6);
        for (let count = 0; count < 60; count += 1) fader.update(STEP, [new THREE.Vector3(place.x, 0, place.z + z)], fadeable);
        return roof.materials.map(({ opacity }) => opacity);
      };
      assert.ok(look(-8.3).every((opacity) => opacity < 0.5));
      assert.ok(look(1.3).every((opacity) => opacity === 1));
    });

    test('the water of the fountain moves, and stays in the pool', () => {
      const getDrops = () => {
        const drops = street.scene.getObjectByName('drops');
        const matrix = new THREE.Matrix4();
        return Array.from({ length: drops.count }, (_, index) => {
          drops.getMatrixAt(index, matrix);
          return new THREE.Vector3().setFromMatrixPosition(matrix);
        });
      };
      start(1, 1);
      const before = getDrops();
      for (let count = 0; count < 100; count += 1) {
        press({});
        for (const { x, y, z } of getDrops()) assert.ok(Math.hypot(x, z) < 1.5 && y > 0.3 && y < 2.6);
      }
      assert.ok(getDrops().some((drop, index) => drop.distanceTo(before[index]) > 0.1));
    });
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

  test('everything in the wardrobe can be changed in one room', () => {
    assert.deepEqual(Object.values(WARDROBE_ROOMS).flat().sort(), Object.keys(WARDROBE).sort());
  });

  test('the car gets every colour that can be chosen', () => {
    assert.deepEqual(WARDROBE.car.map(({ id }) => id).sort(), Object.keys(CAR_COLORS).sort());
  });
});
