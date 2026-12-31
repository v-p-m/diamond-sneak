// The street with the simple fronts of all the houses. They stand side by side behind
// one long fence, in playing order from left to right, on the far side of the road.
// The near side stays low, because the camera looks over it.

import * as THREE from 'three';
import { addBlock, mergeBlocks } from './blocks.js';
import { CAR_SIZE } from './car.js';
import { createStreetGate, GATE_WIDTH } from './street-gate.js';
import { createStreetHouse, FRONT_SIZE } from './street-house.js';
import { createBush, createLawn, createObstacle, createRandom, createTree, FENCE } from './yard.js';

// Along x, from one house to the next.
export const PLOT_WIDTH = 15;
// Along z, starting from the fence.
const PAVEMENT = 2.4;
const ROAD = { near: PAVEMENT, far: 11.6 };
const WALK_DEPTH = 14;
// Beyond the first and the last house.
const END_MARGIN = 9;
const HOUSE_DISTANCE = 5;
const MEADOW = { margin: 130, depth: 300 };

const GRASS = 0x6fd35a;
const ASPHALT = 0x6b7280;
const SLAB = 0xd9d4c7;
const KERB = 0xf4efe2;
const LINE = 0xffffff;
const LAMP = { pole: 0x4b5b78, light: 0xffe9a0, z: 13.1, radius: 0.2 };
const PLATE = { open: 0xffffff, locked: 0x9aa3b5 };

/** A round plate with the number of a house. */
function createNumberTexture(number) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const context = canvas.getContext('2d');
  context.fillStyle = '#23324d';
  context.fillRect(0, 0, 128, 128);
  context.fillStyle = '#ffd43b';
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

function createLampPost(x) {
  const lamp = new THREE.Group();
  addBlock(lamp, LAMP.pole, [0.16, 3, 0.16], [0, 1.5, 0]);
  addBlock(lamp, LAMP.pole, [0.36, 0.2, 0.36], [0, 0.1, 0]);
  addBlock(lamp, LAMP.light, [0.4, 0.44, 0.4], [0, 3.1, 0]);
  addBlock(lamp, LAMP.pole, [0.54, 0.1, 0.54], [0, 3.36, 0]);
  lamp.position.set(x, 0, LAMP.z);
  const bounds = new THREE.Box3().setFromObject(lamp);
  mergeBlocks(lamp);
  return { object: lamp, bounds, materials: getMaterials(lamp) };
}

function getMaterials(object) {
  const materials = [];
  object.traverse(({ material }) => material && materials.push(material));
  return materials;
}

/**
 * `levels` are the houses of src/levels.js. Returns the `group` to draw, `plots` with
 * the `gate`, its `gateSolid` while it is shut and the parking place `bay` of every
 * house, `driveArea` for the car, `solids` that stop the player on foot, and `fadeable`
 * for the camera. The fence in `solids` has a gap at every gate.
 */
export function buildStreet(levels) {
  const random = createRandom(777);
  const group = new THREE.Group();
  const area = {
    minX: -END_MARGIN,
    maxX: (levels.length - 1) * PLOT_WIDTH + END_MARGIN,
    minZ: 0,
    maxZ: WALK_DEPTH,
  };
  const length = area.maxX - area.minX;
  const middleX = (area.minX + area.maxX) / 2;

  /** A flat strip along the whole street. */
  function addStrip(color, fromZ, toZ, y, stripLength = length) {
    const strip = createLawn(stripLength, toZ - fromZ, y, { color });
    strip.position.x = middleX;
    strip.position.z = (fromZ + toZ) / 2;
    group.add(strip);
  }
  // The small height steps keep the flat layers from flickering.
  addStrip(GRASS, -MEADOW.depth / 2, MEADOW.depth / 2, -0.06, length + MEADOW.margin * 2);
  addStrip(SLAB, 0, WALK_DEPTH, -0.03);
  addStrip(ASPHALT, ROAD.near, ROAD.far, 0);

  const solids = [
    createObstacle(area.minX - 1, area.maxX + 1, WALK_DEPTH, WALK_DEPTH + 0.5),
    createObstacle(area.minX - 0.5, area.minX, 0, WALK_DEPTH),
    createObstacle(area.maxX, area.maxX + 0.5, 0, WALK_DEPTH),
  ];
  const fenceEnds = levels.flatMap((_, index) => [-1, 1].map((side) => index * PLOT_WIDTH + (side * GATE_WIDTH) / 2));
  fenceEnds.unshift(area.minX - 1);
  fenceEnds.push(area.maxX + 1);
  for (let index = 0; index < fenceEnds.length; index += 2) {
    solids.push(createObstacle(fenceEnds[index], fenceEnds[index + 1], -0.1, 0.1));
  }
  const fadeable = [];

  const bayZ = ROAD.near + CAR_SIZE.width / 2 + 0.35;
  const plots = levels.map((level, index) => {
    const x = index * PLOT_WIDTH;
    // The house and its trees fade together when the camera is behind them.
    const house = createStreetHouse(level);
    house.position.set(x, 0, -HOUSE_DISTANCE);
    for (const side of [-1, 1]) {
      const tree = createTree(random);
      tree.position.set(side * (6.6 + random() * 0.6), 0, -1.5 - random() * 4);
      house.add(tree);
    }
    group.add(mergeBlocks(house));
    fadeable.push({
      materials: getMaterials(house),
      bounds: new THREE.Box3(
        new THREE.Vector3(x - FRONT_SIZE.width / 2, 0, -HOUSE_DISTANCE - FRONT_SIZE.depth),
        new THREE.Vector3(x + FRONT_SIZE.width / 2, FRONT_SIZE.height, -HOUSE_DISTANCE),
      ),
    });

    const garden = createGarden(random);
    garden.position.x = x;
    // Kerbs, the line in the middle of the road, and the parking place.
    for (const z of [ROAD.near, ROAD.far]) addBlock(garden, KERB, [PLOT_WIDTH, 0.1, 0.16], [0, 0.02, z]);
    const middleZ = (ROAD.near + ROAD.far) / 2 + 0.9;
    for (let lineX = -PLOT_WIDTH / 2 + 1.25; lineX < PLOT_WIDTH / 2; lineX += 2.5) {
      addBlock(garden, LINE, [1.3, 0.02, 0.16], [lineX, 0.01, middleZ]);
    }
    const bay = { length: CAR_SIZE.length + 1.2, near: bayZ - CAR_SIZE.width / 2 - 0.2, far: bayZ + CAR_SIZE.width / 2 + 0.25 };
    addBlock(garden, LINE, [bay.length, 0.02, 0.1], [0, 0.01, bay.far]);
    for (const side of [-1, 1]) {
      addBlock(garden, LINE, [0.1, 0.02, bay.far - bay.near], [(side * bay.length) / 2, 0.01, (bay.near + bay.far) / 2]);
    }
    // A low hedge on the near side.
    addBlock(garden, 0x3fae49, [PLOT_WIDTH, 0.7, 0.6], [0, 0.35, WALK_DEPTH + 0.35]);
    group.add(mergeBlocks(garden));

    const plate = new THREE.Mesh(
      new THREE.PlaneGeometry(0.95, 0.95),
      new THREE.MeshLambertMaterial({ map: createNumberTexture(index + 1), side: THREE.DoubleSide }),
    );
    plate.position.set(x + GATE_WIDTH / 2 + 0.75, 1.75, 0.1);
    plate.castShadow = true;
    group.add(plate);
    const gate = createStreetGate();
    gate.object.position.x = x;
    group.add(gate.object);

    const lamp = createLampPost(x + PLOT_WIDTH / 2);
    group.add(lamp.object);
    fadeable.push(lamp);
    const { radius, z } = LAMP;
    const lampX = lamp.object.position.x;
    solids.push(createObstacle(lampX - radius, lampX + radius, z - radius, z + radius));

    // Far trees on both sides, out of the way of the camera.
    const grove = new THREE.Group();
    for (const [near, far] of [[-13, -22], [28, 42]]) {
      for (let count = 0; count < 2; count += 1) {
        const tree = createTree(random);
        tree.position.set((random() - 0.5) * PLOT_WIDTH, 0, near + random() * (far - near));
        grove.add(tree);
      }
    }
    grove.position.x = x;
    group.add(mergeBlocks(grove));

    return {
      /** From 0, locked with a grey number, to 1, open. */
      setOpen(share) {
        gate.setOpen(share);
        plate.material.color.set(share > 0 ? PLATE.open : PLATE.locked);
      },
      gateSolid: createObstacle(x - GATE_WIDTH / 2, x + GATE_WIDTH / 2, -0.1, 0.1),
      gate: new THREE.Box3(
        new THREE.Vector3(x - GATE_WIDTH / 2, 0, -0.1),
        new THREE.Vector3(x + GATE_WIDTH / 2, 1, 0.1),
      ),
      bay: { x, z: bayZ, turn: Math.PI / 2 },
    };
  });

  // Colourful barriers at both ends of the road.
  const barriers = new THREE.Group();
  for (const x of [area.minX + 0.25, area.maxX - 0.25]) {
    const count = 8;
    const depth = (ROAD.far - ROAD.near) / count;
    for (let index = 0; index < count; index += 1) {
      const color = index % 2 === 0 ? 0xff7a59 : 0xffffff;
      addBlock(barriers, color, [0.5, 0.7, depth], [x, 0.35, ROAD.near + (index + 0.5) * depth]);
    }
  }
  group.add(mergeBlocks(barriers));

  return {
    group,
    area,
    driveArea: { minX: area.minX + 0.6, maxX: area.maxX - 0.6, minZ: ROAD.near + 0.1, maxZ: ROAD.far - 0.1 },
    plots,
    solids,
    fadeable,
    /** Open the gates of the first houses, and shut the others. */
    setUnlocked(unlockedLevel) {
      plots.forEach(({ setOpen }, index) => setOpen(index < unlockedLevel ? 1 : 0));
    },
  };
}
