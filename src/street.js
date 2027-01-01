// The streets of the town with the simple fronts of all the houses, on the map of
// src/town.js, and the other buildings there. Every house stands behind a fence on the far side of its street, and faces
// the same way. The near side stays low, because the camera looks over it.

import * as THREE from 'three';
import { addBlock, mergeBlocks } from './blocks.js';
import { CAR_SIZE } from './car.js';
import { createStreetGate, GATE_WIDTH } from './street-gate.js';
import { createStreetHouse, FRONT_SIZE } from './street-house.js';
import { createTownSigns } from './street-signs.js';
import { createBakery, createTownBuilding } from './town-buildings.js';
import { createTownPlace } from './town-places.js';
import { PAVEMENT, PLOT_WIDTH, ROAD, TOWN } from './town.js';
import { createBush, createLawn, createObstacle, createRandom, createTree, FENCE } from './yard.js';

const HOUSE_DISTANCE = 5;
// The flag of the daily challenge, seen from the gate. Farther than the reach of both.
const FLAG_PLACE = { x: 4.2, z: -0.3 };
const MEADOW_MARGIN = 130;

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
const GROVES = { width: 15, trees: 2 };
const HEDGE = { color: 0x3fae49, height: 0.7, depth: 0.6 };
const DASH = { length: 1.3, spacing: 2.5, width: 0.16 };
// The lines of the streets leave room for the parking places.
const LINE_SHIFT = 0.9;
const ZEBRA = { stripes: 8, width: 0.62, length: 1.9 };
// From the corner of a block to a sign there, along the street and behind the hedge.
const SIGN_GAP = { x: 1.1, z: 0.6 };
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

/** What lies on the ground, the hedges, the signs at the corners, the town buildings and the places. */
function createStreets(random) {
  const group = new THREE.Group();
  const solids = [];
  const fadeable = [];
  const placeAreas = [];
  const spots = [];
  const animations = [];
  const { area, streets, crossStreets, blocks, buildings, places } = TOWN;

  function addStrip(color, { minX, maxX, minZ, maxZ }, y) {
    const strip = createLawn(maxX - minX, maxZ - minZ, y, { color });
    strip.position.x = (minX + maxX) / 2;
    strip.position.z = (minZ + maxZ) / 2;
    // After everything that stands on it, and the top layer first. What is hidden is then
    // never coloured, which is a big part of the work without a graphics card.
    strip.renderOrder = 1 - y;
    group.add(strip);
  }
  const roadsAlongX = streets.map(({ minZ }) => ({ minZ: minZ + ROAD.near, maxZ: minZ + ROAD.far }));
  const roadsAlongZ = crossStreets.map(({ minX }) => ({ minX: minX + ROAD.near, maxX: minX + ROAD.far }));
  const ends = {
    minX: roadsAlongZ[0].minX,
    maxX: roadsAlongZ.at(-1).maxX,
    minZ: roadsAlongX[0].minZ,
    maxZ: roadsAlongX.at(-1).maxZ,
  };
  // The small height steps keep the flat layers from flickering.
  addStrip(GRASS, {
    minX: area.minX - MEADOW_MARGIN,
    maxX: area.maxX + MEADOW_MARGIN,
    minZ: area.minZ - MEADOW_MARGIN,
    maxZ: area.maxZ + MEADOW_MARGIN,
  }, -0.06);
  for (const street of [...streets, ...crossStreets]) addStrip(SLAB, street, -0.03);
  for (const road of roadsAlongX) addStrip(ASPHALT, { ...ends, ...road }, 0);
  for (const road of roadsAlongZ) addStrip(ASPHALT, { ...ends, ...road }, 0);

  // Kerbs and lines in one mesh, and hedges and plants in another.
  const markings = new THREE.Group();
  const roadside = new THREE.Group();
  /** A long block on the ground, from one corner to the opposite one. */
  function addBar(parent, color, height, y, minX, maxX, minZ, maxZ) {
    addBlock(parent, color, [maxX - minX, height, maxZ - minZ], [(minX + maxX) / 2, y, (minZ + maxZ) / 2]);
  }
  const addLine = (minX, maxX, minZ, maxZ) => addBar(markings, LINE, 0.02, 0.01, minX, maxX, minZ, maxZ);
  /** What stops the player, and the hedge there. */
  function addHedge(minX, maxX, minZ, maxZ) {
    addBar(roadside, HEDGE.color, HEDGE.height, HEDGE.height / 2, minX, maxX, minZ, maxZ);
    solids.push(createObstacle(minX, maxX, minZ, maxZ));
  }
  const kerbAlongX = (minX, maxX, z) => addBar(markings, KERB, 0.1, 0.02, minX, maxX, z - 0.08, z + 0.08);
  const kerbAlongZ = (x, minZ, maxZ) => addBar(markings, KERB, 0.1, 0.02, x - 0.08, x + 0.08, minZ, maxZ);
  /** The middle of every dash between two ends. */
  function getDashes(from, to) {
    const count = Math.floor((to - from) / DASH.spacing);
    return Array.from({ length: count }, (_, index) => from + ((index + 0.5) / count) * (to - from));
  }
  const halfDash = DASH.length / 2;
  const halfLine = DASH.width / 2;

  // The streets from one cross street to the next.
  streets.forEach((street, row) => {
    const road = roadsAlongX[row];
    const lineZ = (road.minZ + road.maxZ) / 2 + LINE_SHIFT;
    blocks.forEach((block, column) => {
      for (const z of [road.minZ, road.maxZ]) kerbAlongX(roadsAlongZ[column].maxX, roadsAlongZ[column + 1].minX, z);
      for (const x of getDashes(block.minX, block.maxX)) addLine(x - halfDash, x + halfDash, lineZ - halfLine, lineZ + halfLine);
      // Low, for the camera. The one along the last street is longer.
      if (row < streets.length - 1) addHedge(block.minX, block.maxX, street.maxZ, street.maxZ + HEDGE.depth);
    });
  });
  // The cross streets from one street to the next, with a hedge at the side of each block.
  streets.slice(1).forEach((street, row) => {
    const before = streets[row];
    crossStreets.forEach((crossStreet, column) => {
      const road = roadsAlongZ[column];
      const lineX = (road.minX + road.maxX) / 2;
      for (const x of [road.minX, road.maxX]) kerbAlongZ(x, roadsAlongX[row].maxZ, roadsAlongX[row + 1].minZ);
      for (const z of getDashes(before.maxZ, street.minZ)) addLine(lineX - halfLine, lineX + halfLine, z - halfDash, z + halfDash);
      if (column > 0) addHedge(crossStreet.minX - HEDGE.depth, crossStreet.minX, before.maxZ, street.minZ + 0.1);
      if (column < blocks.length) addHedge(crossStreet.maxX, crossStreet.maxX + HEDGE.depth, before.maxZ, street.minZ + 0.1);
    });
  });
  // The edges of the town. The fences of the first street leave gaps at the cross streets.
  const { depth } = HEDGE;
  addHedge(area.minX - depth, area.minX, area.minZ - depth, area.maxZ);
  addHedge(area.maxX, area.maxX + depth, area.minZ - depth, area.maxZ);
  addHedge(area.minX - depth, area.maxX + depth, area.maxZ, area.maxZ + depth);
  for (const { minX, maxX } of crossStreets) addHedge(minX, maxX, area.minZ - depth, area.minZ + 0.1);

  // Zebra crossings where a road meets another, and a kerb where it ends there.
  streets.forEach((street, row) => {
    crossStreets.forEach((crossStreet, column) => {
      const alongX = roadsAlongX[row];
      const alongZ = roadsAlongZ[column];
      const step = (ROAD.far - ROAD.near) / ZEBRA.stripes;
      const halfStripe = ZEBRA.width / 2;
      const margin = (PAVEMENT - ZEBRA.length) / 2;
      for (const [isOpen, edge, kerbZ] of [
        [row > 0, street.minZ, alongX.minZ],
        [row < streets.length - 1, alongX.maxZ, alongX.maxZ],
      ]) {
        if (!isOpen) kerbAlongX(alongZ.minX, alongZ.maxX, kerbZ);
        for (let index = 0; isOpen && index < ZEBRA.stripes; index += 1) {
          const x = alongZ.minX + (index + 0.5) * step;
          addLine(x - halfStripe, x + halfStripe, edge + margin, edge + margin + ZEBRA.length);
        }
      }
      for (const [isOpen, edge, kerbX] of [
        [column > 0, crossStreet.minX, alongZ.minX],
        [column < blocks.length, alongZ.maxX, alongZ.maxX],
      ]) {
        if (!isOpen) kerbAlongZ(kerbX, alongX.minZ, alongX.maxZ);
        for (let index = 0; isOpen && index < ZEBRA.stripes; index += 1) {
          const z = alongX.minZ + (index + 0.5) * step;
          addLine(edge + margin, edge + margin + ZEBRA.length, z - halfStripe, z + halfStripe);
        }
      }
    });
  });

  for (const lot of places) {
    const place = createTownPlace(lot, random);
    roadside.add(place.scenery);
    group.add(place.extra);
    for (const part of place.parts) {
      const bounds = new THREE.Box3().setFromObject(part);
      group.add(mergeBlocks(part));
      fadeable.push({ materials: getMaterials(part), bounds, faded: part.userData.faded });
    }
    solids.push(...place.solids);
    placeAreas.push(place.area);
    spots.push(...place.spots);
    animations.push(place.animate);
  }
  // The player cannot get past the front edge of a building that nobody can enter.
  for (const { kind, x, z } of buildings) {
    const { building, edge } = createTownBuilding(kind, random);
    edge.position.set(x, 0, z);
    roadside.add(edge);
    building.position.set(x, 0, z);
    const bounds = new THREE.Box3().setFromObject(building);
    group.add(mergeBlocks(building));
    fadeable.push({ materials: getMaterials(building), bounds });
    solids.push(createObstacle(x - PLOT_WIDTH / 2, x + PLOT_WIDTH / 2, bounds.min.z, z));
  }
  group.add(mergeBlocks(markings), mergeBlocks(roadside));
  // Too flat for a shadow.
  for (const mesh of markings.children) mesh.castShadow = false;

  // Behind the hedges at the corners of the blocks, out of the way of the car. Traffic
  // keeps to the right, so each sign is on the right before the crossing.
  const signs = [];
  streets.forEach((street, row) => {
    const behind = street.minZ - SIGN_GAP.z;
    const front = street.maxZ + SIGN_GAP.z / 2;
    crossStreets.forEach(({ minX, maxX }, column) => {
      const left = minX - SIGN_GAP.x;
      const right = maxX + SIGN_GAP.x;
      const hasLeft = column > 0;
      const hasRight = column < blocks.length;
      const hasFront = row < streets.length - 1;
      if (hasRight && row > 0) signs.push({ kind: 'home', x: right, z: behind, turn: 0 });
      if (hasLeft) signs.push({ kind: 'zebra', x: left, z: behind, turn: 0 });
      if (hasRight && hasFront) signs.push({ kind: 'giveWay', x: right, z: front, turn: 0 });
      if (hasLeft && hasFront) signs.push({ kind: 'zebra', x: left, z: front, turn: -Math.PI / 2 });
    });
  });
  group.add(createTownSigns(signs));
  return { group, solids, fadeable, placeAreas, spots, animations };
}

/**
 * `levels` are the houses of src/levels.js, and `myLevels` the player's own houses with
 * the same colours and shapes. Returns the `group` to draw, `plots` with the `lot` of
 * src/town.js, the `gate`, its `gateSolid` while it is shut, the parking place `bay` and
 * the place of the `flag` of every house, the same as `myPlots` for the own houses,
 * `walkAreas` of the streets and `placeAreas` of the café, the park and the home for the
 * player, `spots` where E does something in those, see createTownPlace(),
 * `driveAreas` for the car, `solids` that stop the player on foot, and `fadeable` for the
 * camera. The fence in `solids` has a gap at every gate.
 */
export function buildStreet(levels, myLevels) {
  const { area, streets, crossStreets, houseLots, shopLots, myHouseLots } = TOWN;
  const homes = levels.filter(({ shop }) => !shop);
  if (homes.length > houseLots.length || myLevels.length > myHouseLots.length) {
    throw new Error('There are more houses than lots. Add some to STREETS in src/town.js.');
  }
  const random = createRandom(777);
  const group = new THREE.Group();
  const ground = createStreets(random);
  group.add(ground.group);
  const { solids, fadeable, placeAreas, spots, animations } = ground;

  /** One house with its garden, gate, lamp and parking place. The fence is at `z`. */
  function addPlot(level, lot, { number, plateColor }) {
    const { x, z } = lot;
    // The house and its trees fade together when the camera is behind them.
    const house = level.shop ? createBakery() : createStreetHouse(level);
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

    // The fence, with a gap at the gate.
    for (const [minX, maxX] of [
      [x - PLOT_WIDTH / 2, x - GATE_WIDTH / 2],
      [x + GATE_WIDTH / 2, x + PLOT_WIDTH / 2],
    ]) solids.push(createObstacle(minX, maxX, z - 0.1, z + 0.1));

    return {
      lot,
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
    addPlot(level, level.shop ? shopLots[level.shop] : houseLots[homes.indexOf(level)], { number: index + 1, plateColor: PLATE.frame }),
  );
  const myPlots = myLevels.map((level, index) =>
    addPlot(level, myHouseLots[index], { number: index + 1, plateColor: PLATE.myFrame }),
  );
  myPlots.forEach(({ setOpen }) => setOpen(1));

  // Far trees round the town, out of the way of the camera.
  for (let x = area.minX; x < area.maxX; x += GROVES.width) {
    for (const [near, far] of [[area.minZ - 13, area.minZ - 22], [area.maxZ + 14, area.maxZ + 28]]) {
      const grove = new THREE.Group();
      for (let count = 0; count < GROVES.trees; count += 1) {
        const tree = createTree(random);
        tree.position.set(random() * GROVES.width, 0, near + random() * (far - near));
        grove.add(tree);
      }
      grove.position.x = x;
      group.add(mergeBlocks(grove));
    }
  }

  return {
    group,
    walkAreas: [...streets, ...crossStreets],
    placeAreas,
    spots,
    // They cross each other, so the car fits from one to the next. It can be on the road
    // and on both pavements.
    driveAreas: [...streets, ...crossStreets].map(({ minX, maxX, minZ, maxZ }) => ({
      minX: minX + CAR_GAP.side,
      maxX: maxX - CAR_GAP.side,
      minZ: minZ + CAR_GAP.fence,
      maxZ: maxZ - CAR_GAP.lamps,
    })),
    plots,
    myPlots,
    solids,
    fadeable,
    /** Move the water of the fountain. `time` in seconds. */
    animate(time) {
      animations.forEach((animate) => animate(time));
    },
    /** Open the gates of the first houses, and shut the others. */
    setUnlocked(unlockedLevel) {
      plots.forEach(({ setOpen }, index) => setOpen(index < unlockedLevel ? 1 : 0));
    },
  };
}
