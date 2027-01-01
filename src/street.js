// The street with the simple fronts of all the houses. They stand side by side behind
// one long fence, in playing order from left to right, on the far side of the road.
// The near side stays low, because the camera looks over it. A side street on the left
// leads to the player's own houses, which face the same way.

import * as THREE from 'three';
import { addBlock, mergeBlocks } from './blocks.js';
import { CAR_SIZE } from './car.js';
import { createStreetGate, GATE_WIDTH } from './street-gate.js';
import { createStreetHouse, FRONT_SIZE } from './street-house.js';
import { createHomeSign } from './street-signs.js';
import { createBush, createLawn, createObstacle, createRandom, createTree, FENCE } from './yard.js';

// Along x, from one house to the next.
export const PLOT_WIDTH = 15;
// Along z, starting from the fence.
const PAVEMENT = 2.4;
const ROAD = { near: PAVEMENT, far: 11.6 };
const WALK_DEPTH = 14;
// Beyond the last house of a street.
const END_MARGIN = 9;
const HOUSE_DISTANCE = 5;
// The first of the own houses: the middle of its gate.
const SIDE = { x: -18, z: -24 };
// The flag of the daily challenge, seen from the gate. Farther than the reach of both.
const FLAG_PLACE = { x: 4.2, z: -0.3 };
const MEADOW = { margin: 130, depth: 300 };

const GRASS = 0x6fd35a;
const ASPHALT = 0x6b7280;
const SLAB = 0xd9d4c7;
const KERB = 0xf4efe2;
const LINE = 0xffffff;
// The lamps stand against the hedge, and leave room for the car on the pavement.
const LAMP = { pole: 0x4b5b78, light: 0xffe9a0, z: 13.8, radius: 0.2 };
// The car keeps this far from the barriers and hedges at the sides, from the fence, and
// from the hedge with the lamps.
const CAR_GAP = { side: 0.6, fence: 0.2, lamps: 0.5 };
const HEDGE = { color: 0x3fae49, height: 0.7, depth: 0.6 };
const PLATE = { open: 0xffffff, locked: 0x9aa3b5, frame: '#ffd43b', myFrame: '#9be3ff' };

/** A round plate with the number of a house. */
function createNumberTexture(number, color) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const context = canvas.getContext('2d');
  context.fillStyle = '#23324d';
  context.fillRect(0, 0, 128, 128);
  context.fillStyle = color;
  context.fillRect(8, 8, 112, 112);
  context.fillStyle = '#23324d';
  context.font = '900 78px "Trebuchet MS", Verdana, sans-serif';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(String(number), 64, 68);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

/** The fence with a gap for the gate, the path and the plants between the house and the street. */
function createGarden(random) {
  const garden = new THREE.Group();
  const half = PLOT_WIDTH / 2;
  const count = Math.round(PLOT_WIDTH / FENCE.spacing);
  for (let index = 0; index < count; index += 1) {
    const x = -half + ((index + 0.5) / count) * PLOT_WIDTH;
    if (Math.abs(x) < GATE_WIDTH / 2) continue;
    addBlock(garden, FENCE.color, [FENCE.width, FENCE.height, 0.06], [x, FENCE.height / 2, 0]);
  }
  const railLength = half - GATE_WIDTH / 2;
  for (const y of [0.22, 0.48]) {
    for (const side of [-1, 1]) {
      addBlock(garden, FENCE.railColor, [railLength, 0.08, 0.12], [side * (half - railLength / 2), y, 0]);
    }
  }
  for (const x of [-half, -GATE_WIDTH / 2, GATE_WIDTH / 2]) {
    addBlock(garden, FENCE.railColor, [0.2, 0.9, 0.2], [x, 0.45, 0]);
    addBlock(garden, 0xffffff, [0.26, 0.1, 0.26], [x, 0.95, 0]);
  }
  // The post for the number.
  addBlock(garden, FENCE.railColor, [0.12, 1.5, 0.12], [GATE_WIDTH / 2 + 0.75, 0.75, 0.02]);
  for (let z = -HOUSE_DISTANCE + 0.7; z < -0.3; z += 0.8) addBlock(garden, SLAB, [1.2, 0.08, 0.6], [0, 0, z]);
  for (const x of [-4.6, -2.6, 2.6, 4.6]) {
    const bush = createBush(random);
    bush.position.set(x + (random() - 0.5) * 0.5, 0, -HOUSE_DISTANCE + 1.1);
    garden.add(bush);
  }
  return garden;
}

function createLampPost(x, z) {
  const lamp = new THREE.Group();
  addBlock(lamp, LAMP.pole, [0.16, 3, 0.16], [0, 1.5, 0]);
  addBlock(lamp, LAMP.pole, [0.36, 0.2, 0.36], [0, 0.1, 0]);
  addBlock(lamp, LAMP.light, [0.4, 0.44, 0.4], [0, 3.1, 0]);
  addBlock(lamp, LAMP.pole, [0.54, 0.1, 0.54], [0, 3.36, 0]);
  lamp.position.set(x, 0, z);
  const bounds = new THREE.Box3().setFromObject(lamp);
  mergeBlocks(lamp);
  return { object: lamp, bounds, materials: getMaterials(lamp) };
}

function getMaterials(object) {
  const materials = [];
  object.traverse(({ material }) => material && materials.push(material));
  return materials;
}

/** `areas` are rectangles on the ground, as { minX, maxX, minZ, maxZ }. */
export const isInAreas = (areas, { x, z }) =>
  areas.some(({ minX, maxX, minZ, maxZ }) => x >= minX && x <= maxX && z >= minZ && z <= maxZ);

/**
 * `levels` are the houses of src/levels.js, and `myLevels` the player's own houses with
 * the same colours and shapes. Returns the `group` to draw, `plots` with the `gate`, its
 * `gateSolid` while it is shut, the parking place `bay` and the place of the `flag` of
 * every house, the same as `myPlots` for the own houses, `walkAreas` for the player and
 * `driveAreas` for the car, `solids` that stop the player on foot, `fadeable` for the
 * camera, and `side`, where the middle of the side street and of the main road are.
 * The fence in `solids` has a gap at every gate.
 */
export function buildStreet(levels, myLevels) {
  const random = createRandom(777);
  const group = new THREE.Group();
  const roadHalf = (ROAD.far - ROAD.near) / 2;
  const sideHalf = roadHalf + PAVEMENT;
  const main = {
    minX: SIDE.x - sideHalf,
    maxX: (levels.length - 1) * PLOT_WIDTH + END_MARGIN,
    minZ: 0,
    maxZ: WALK_DEPTH,
  };
  // The street of the own houses, and the short one that leads there.
  const home = {
    minX: SIDE.x - (myLevels.length - 1) * PLOT_WIDTH - END_MARGIN,
    maxX: SIDE.x + END_MARGIN,
    minZ: SIDE.z,
    maxZ: SIDE.z + WALK_DEPTH,
  };
  const side = { minX: SIDE.x - sideHalf, maxX: SIDE.x + sideHalf, minZ: home.maxZ, maxZ: 0 };
  const sideRoad = { minX: SIDE.x - roadHalf, maxX: SIDE.x + roadHalf };
  const solids = [];
  const fadeable = [];

  function addStrip(color, { minX, maxX, minZ, maxZ }, y) {
    const strip = createLawn(maxX - minX, maxZ - minZ, y, { color });
    strip.position.x = (minX + maxX) / 2;
    strip.position.z = (minZ + maxZ) / 2;
    group.add(strip);
  }
  const roadOf = ({ minX, maxX, minZ }) => ({ minX, maxX, minZ: minZ + ROAD.near, maxZ: minZ + ROAD.far });
  // The small height steps keep the flat layers from flickering.
  addStrip(GRASS, {
    minX: home.minX - MEADOW.margin,
    maxX: main.maxX + MEADOW.margin,
    minZ: -MEADOW.depth / 2,
    maxZ: MEADOW.depth / 2,
  }, -0.06);
  for (const area of [main, side, home]) addStrip(SLAB, area, -0.03);
  addStrip(ASPHALT, roadOf(main), 0);
  addStrip(ASPHALT, roadOf(home), 0);
  addStrip(ASPHALT, { ...sideRoad, minZ: home.minZ + ROAD.far, maxZ: ROAD.near }, 0);

  // Kerbs, lines and hedges, all in one mesh.
  const roadside = new THREE.Group();
  /** A long block on the ground, from one corner to the opposite one. */
  function addBar(color, height, y, minX, maxX, minZ, maxZ) {
    addBlock(roadside, color, [maxX - minX, height, maxZ - minZ], [(minX + maxX) / 2, y, (minZ + maxZ) / 2]);
  }
  /** What stops the player, and the hedge there. */
  function addHedge(minX, maxX, minZ, maxZ) {
    addBar(HEDGE.color, HEDGE.height, HEDGE.height / 2, minX, maxX, minZ, maxZ);
    solids.push(createObstacle(minX, maxX, minZ, maxZ));
  }
  const kerbAlong = (minX, maxX, z) => addBar(KERB, 0.1, 0.02, minX, maxX, z - 0.08, z + 0.08);
  for (const { minX, maxX, minZ } of [main, home]) {
    const middleZ = minZ + (ROAD.near + ROAD.far) / 2 + 0.9;
    for (let x = minX + 1.25; x < maxX; x += 2.5) addBar(LINE, 0.02, 0.01, x - 0.65, x + 0.65, middleZ - 0.08, middleZ + 0.08);
  }
  kerbAlong(main.minX, main.maxX, ROAD.far);
  kerbAlong(home.minX, home.maxX, home.minZ + ROAD.near);
  // Open where the side street meets the others.
  for (const [{ minX, maxX }, z] of [[main, ROAD.near], [home, home.minZ + ROAD.far]]) {
    kerbAlong(minX, sideRoad.minX, z);
    kerbAlong(sideRoad.maxX, maxX, z);
  }
  for (const x of [sideRoad.minX, sideRoad.maxX]) {
    addBar(KERB, 0.1, 0.02, x - 0.08, x + 0.08, home.minZ + ROAD.far, ROAD.near);
  }
  for (let z = side.minZ + 1.25; z < side.maxZ; z += 2.5) addBar(LINE, 0.02, 0.01, SIDE.x - 0.08, SIDE.x + 0.08, z - 0.65, z + 0.65);
  const { depth } = HEDGE;
  // The low near sides, both sides of the side street, and the ends.
  addHedge(main.minX - depth, main.maxX + depth, main.maxZ, main.maxZ + depth);
  addHedge(home.minX - depth, side.minX, home.maxZ, home.maxZ + depth);
  addHedge(side.maxX, home.maxX + depth, home.maxZ, home.maxZ + depth);
  addHedge(side.minX - depth, side.minX, side.minZ, main.maxZ);
  addHedge(side.maxX, side.maxX + depth, side.minZ, 0.1);
  addHedge(main.maxX, main.maxX + depth, 0, main.maxZ);
  addHedge(home.minX - depth, home.minX, home.minZ, home.maxZ);
  addHedge(home.maxX, home.maxX + depth, home.minZ, home.maxZ);
  // From the corner to the first garden.
  addHedge(side.maxX, -PLOT_WIDTH / 2, -depth / 2, 0);
  // Colourful barriers where a road ends.
  for (const [x, road] of [
    [main.minX + 0.25, roadOf(main)],
    [main.maxX - 0.25, roadOf(main)],
    [home.minX + 0.25, roadOf(home)],
    [home.maxX - 0.25, roadOf(home)],
  ]) {
    const count = 8;
    const step = (road.maxZ - road.minZ) / count;
    for (let index = 0; index < count; index += 1) {
      const z = road.minZ + index * step;
      addBar(index % 2 === 0 ? 0xff7a59 : 0xffffff, 0.7, 0.35, x - 0.25, x + 0.25, z, z + step);
    }
  }
  group.add(mergeBlocks(roadside));

  /** A fence along the houses, with a gap at each of the gates. */
  function addFence({ minX, maxX, minZ }, gates) {
    const ends = gates.flatMap((x) => [x - GATE_WIDTH / 2, x + GATE_WIDTH / 2]).sort((a, b) => a - b);
    const all = [minX, ...ends, maxX];
    for (let index = 0; index < all.length; index += 2) {
      solids.push(createObstacle(all[index], all[index + 1], minZ - 0.1, minZ + 0.1));
    }
  }

  /** One house with its garden, gate, lamp and parking place. The fence is at `z`. */
  function addPlot(level, { number, x, z, plateColor, groves }) {
    // The house and its trees fade together when the camera is behind them.
    const house = createStreetHouse(level);
    house.position.set(x, 0, z - HOUSE_DISTANCE);
    for (const treeSide of [-1, 1]) {
      const tree = createTree(random);
      tree.position.set(treeSide * (6.6 + random() * 0.6), 0, -1.5 - random() * 4);
      house.add(tree);
    }
    group.add(mergeBlocks(house));
    fadeable.push({
      materials: getMaterials(house),
      bounds: new THREE.Box3(
        new THREE.Vector3(x - FRONT_SIZE.width / 2, 0, z - HOUSE_DISTANCE - FRONT_SIZE.depth),
        new THREE.Vector3(x + FRONT_SIZE.width / 2, FRONT_SIZE.height, z - HOUSE_DISTANCE),
      ),
    });

    const garden = createGarden(random);
    garden.position.set(x, 0, z);
    // The parking place.
    const bayZ = ROAD.near + CAR_SIZE.width / 2 + 0.35;
    const bay = { length: CAR_SIZE.length + 1.2, near: bayZ - CAR_SIZE.width / 2 - 0.2, far: bayZ + CAR_SIZE.width / 2 + 0.25 };
    addBlock(garden, LINE, [bay.length, 0.02, 0.1], [0, 0.01, bay.far]);
    for (const end of [-1, 1]) {
      addBlock(garden, LINE, [0.1, 0.02, bay.far - bay.near], [(end * bay.length) / 2, 0.01, (bay.near + bay.far) / 2]);
    }
    group.add(mergeBlocks(garden));

    const plate = new THREE.Mesh(
      new THREE.PlaneGeometry(0.95, 0.95),
      new THREE.MeshLambertMaterial({ map: createNumberTexture(number, plateColor), side: THREE.DoubleSide }),
    );
    plate.position.set(x + GATE_WIDTH / 2 + 0.75, 1.75, z + 0.1);
    plate.castShadow = true;
    group.add(plate);
    const gate = createStreetGate();
    gate.object.position.set(x, 0, z);
    group.add(gate.object);

    const lamp = createLampPost(x + PLOT_WIDTH / 2, z + LAMP.z);
    group.add(lamp.object);
    fadeable.push(lamp);
    const { radius } = LAMP;
    const { x: lampX, z: lampZ } = lamp.object.position;
    solids.push(createObstacle(lampX - radius, lampX + radius, lampZ - radius, lampZ + radius));

    // Far trees, out of the way of the camera.
    const grove = new THREE.Group();
    for (const [near, far] of groves) {
      for (let count = 0; count < 2; count += 1) {
        const tree = createTree(random);
        tree.position.set((random() - 0.5) * PLOT_WIDTH, 0, near + random() * (far - near));
        grove.add(tree);
      }
    }
    grove.position.set(x, 0, z);
    group.add(mergeBlocks(grove));

    return {
      /** From 0, locked with a grey number, to 1, open. */
      setOpen(share) {
        gate.setOpen(share);
        plate.material.color.set(share > 0 ? PLATE.open : PLATE.locked);
      },
      gateSolid: createObstacle(x - GATE_WIDTH / 2, x + GATE_WIDTH / 2, z - 0.1, z + 0.1),
      gate: new THREE.Box3(
        new THREE.Vector3(x - GATE_WIDTH / 2, 0, z - 0.1),
        new THREE.Vector3(x + GATE_WIDTH / 2, 1, z + 0.1),
      ),
      bay: { x, z: z + bayZ, turn: Math.PI / 2 },
      flag: { x: x + FLAG_PLACE.x, z: z + FLAG_PLACE.z },
    };
  }

  const plots = levels.map((level, index) =>
    addPlot(level, {
      number: index + 1,
      x: index * PLOT_WIDTH,
      z: 0,
      plateColor: PLATE.frame,
      groves: [[-13, -22], [28, 42]],
    }),
  );
  // The first one is straight ahead on the side street.
  const myPlots = myLevels.map((level, index) =>
    addPlot(level, {
      number: index + 1,
      x: SIDE.x - index * PLOT_WIDTH,
      z: SIDE.z,
      plateColor: PLATE.myFrame,
      // The main street is on the near side.
      groves: [[-13, -22]],
    }),
  );
  myPlots.forEach(({ setOpen }) => setOpen(1));
  addFence({ ...main, minX: side.maxX }, plots.map(({ bay }) => bay.x));
  addFence(home, myPlots.map(({ bay }) => bay.x));

  const sign = createHomeSign();
  // Behind the hedge at the corner, out of the way of the car.
  sign.position.set(side.maxX + 1.5, 0, -0.7);
  group.add(sign);

  /** Where the car can be on a street: on the road and on both pavements. */
  const getDriveArea = ({ minX, maxX, minZ, maxZ }) => ({
    minX: minX + CAR_GAP.side,
    maxX: maxX - CAR_GAP.side,
    minZ: minZ + CAR_GAP.fence,
    maxZ: maxZ - CAR_GAP.lamps,
  });
  return {
    group,
    walkAreas: [main, side, home],
    // They overlap where the streets meet, so that the car fits from one to the next.
    driveAreas: [main, { ...side, minZ: home.minZ, maxZ: main.maxZ }, home].map(getDriveArea),
    side: { x: SIDE.x, mainZ: (ROAD.near + ROAD.far) / 2 },
    plots,
    myPlots,
    solids,
    fadeable,
    /** Open the gates of the first houses, and shut the others. */
    setUnlocked(unlockedLevel) {
      plots.forEach(({ setOpen }, index) => setOpen(index < unlockedLevel ? 1 : 0));
    },
  };
}
