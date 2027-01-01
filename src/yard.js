// The yard around the house: lawn, stepping stones, picket fence and plants.
// The player starts here. The fence, trees and bushes keep them on the lawn.

import * as THREE from 'three';
import { addBlock, mergeBlocks } from './blocks.js';
import { createTileTexture } from './textures.js';

// Free space between the house and the fence.
const MARGIN = { side: 3.6, back: 3.6, front: 4.6 };
const MEADOW_SIZE = 260;
const GATE_WIDTH = 1.9;
const PATH_CLEARANCE = 1.4;
// How far from the house the player starts.
const SPAWN_DISTANCE = 2.9;
// Half the width of what stops the player. The leaves are wider.
export const TREE_RADIUS = 0.45;
const BUSH_RADIUS = 0.35;

const PICKET = { width: 0.2, height: 0.72, depth: 0.06, spacing: 0.36 };
const FENCE_COLOR = 0xffe9c7;
const RAIL_COLOR = 0xc98a4b;
/** For the simpler fence of src/street.js. */
export const FENCE = { ...PICKET, color: FENCE_COLOR, railColor: RAIL_COLOR };
const STONE_COLORS = [0xd9d4c7, 0xc4c2bd, 0xe6dcc6];
const LEAF_COLORS = [0x3fae49, 0x2f9e5b, 0x5cc04a, 0x7ccf4e, 0x2d8a4e];
export const FLOWER_COLORS = [0xff5da2, 0xffd43b, 0xffffff, 0xff7a59, 0xb38bff];

/** Random numbers from 0 to 1 that are the same every time. */
export function createRandom(seed) {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
}

export function createLawn(width, depth, y, materialOptions) {
  const lawn = new THREE.Mesh(
    new THREE.PlaneGeometry(width, depth),
    new THREE.MeshLambertMaterial(materialOptions),
  );
  lawn.rotation.x = -Math.PI / 2;
  lawn.position.y = y;
  lawn.receiveShadow = true;
  return lawn;
}

/** Something that stops the player, however high they jump. */
export function createObstacle(minX, maxX, minZ, maxZ) {
  const box = new THREE.Box3(new THREE.Vector3(minX, 0, minZ), new THREE.Vector3(maxX, Infinity, maxZ));
  return { box };
}

/** Many copies of one shape, drawn together. `items` have { matrix, color }. */
function createCopies(geometry, items) {
  const copies = new THREE.InstancedMesh(geometry, new THREE.MeshLambertMaterial(), items.length);
  const color = new THREE.Color();
  items.forEach((item, index) => {
    copies.setMatrixAt(index, item.matrix);
    copies.setColorAt(index, color.set(item.color));
  });
  copies.castShadow = true;
  copies.receiveShadow = true;
  return copies;
}

const placed = (x, y, z, turn = 0, scale = 1) =>
  new THREE.Matrix4().compose(
    new THREE.Vector3(x, y, z),
    new THREE.Quaternion().setFromAxisAngle(THREE.Object3D.DEFAULT_UP, turn),
    new THREE.Vector3(scale, scale, scale),
  );

function createPicketGeometry() {
  const { width, height, depth } = PICKET;
  const shape = new THREE.Shape();
  shape.moveTo(-width / 2, 0);
  shape.lineTo(width / 2, 0);
  shape.lineTo(width / 2, height - 0.12);
  shape.lineTo(0, height);
  shape.lineTo(-width / 2, height - 0.12);
  shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
  return geometry.translate(0, 0, -depth / 2);
}

function createFence({ minX, maxX, minZ, maxZ }, gateX) {
  const fence = new THREE.Group();
  const pickets = [];
  const gate = [gateX - GATE_WIDTH / 2, gateX + GATE_WIDTH / 2];

  /** One straight piece between two corners. */
  function addPiece(fromX, fromZ, toX, toZ) {
    const length = Math.hypot(toX - fromX, toZ - fromZ);
    const alongX = fromZ === toZ;
    const count = Math.max(Math.round(length / PICKET.spacing), 1);
    for (let index = 0; index < count; index += 1) {
      const share = (index + 0.5) / count;
      const x = fromX + (toX - fromX) * share;
      const z = fromZ + (toZ - fromZ) * share;
      pickets.push({ matrix: placed(x, 0, z, alongX ? 0 : Math.PI / 2), color: FENCE_COLOR });
    }
    for (const y of [0.22, 0.48]) {
      const size = alongX ? [length, 0.08, 0.12] : [0.12, 0.08, length];
      addBlock(fence, RAIL_COLOR, size, [(fromX + toX) / 2, y, (fromZ + toZ) / 2]);
    }
  }

  addPiece(minX, minZ, maxX, minZ);
  addPiece(minX, minZ, minX, maxZ);
  addPiece(maxX, minZ, maxX, maxZ);
  addPiece(minX, maxZ, gate[0], maxZ);
  addPiece(gate[1], maxZ, maxX, maxZ);
  // The gate is shut.
  addPiece(gate[0], maxZ, gate[1], maxZ);
  fence.add(createCopies(createPicketGeometry(), pickets));

  const posts = [[minX, minZ], [maxX, minZ], [minX, maxZ], [maxX, maxZ], [gate[0], maxZ], [gate[1], maxZ]];
  for (const [x, z] of posts) {
    addBlock(fence, RAIL_COLOR, [0.2, 0.9, 0.2], [x, 0.45, z]);
    addBlock(fence, 0xffffff, [0.26, 0.1, 0.26], [x, 0.95, z]);
  }
  return fence;
}

/** Stepping stones from the front door to the gate, and a step at the door. */
function createPath(doorX, doorZ, gateZ, random) {
  const path = new THREE.Group();
  addBlock(path, STONE_COLORS[0], [1.9, 0.12, 0.8], [doorX, 0.02, doorZ + 0.55]);
  const stones = [];
  let row = 0;
  for (let z = doorZ + 1.35; z < gateZ + 1.6; z += 0.72) {
    const x = doorX + (row % 2 === 0 ? -0.24 : 0.24) + (random() - 0.5) * 0.1;
    stones.push({
      matrix: placed(x, 0, z, random() * Math.PI, 0.9 + random() * 0.25),
      color: STONE_COLORS[row % STONE_COLORS.length],
    });
    row += 1;
  }
  path.add(createCopies(new THREE.CylinderGeometry(0.4, 0.44, 0.1, 7), stones));
  return path;
}

/** Not merged yet, because the street merges its trees with other things. */
export function createTree(random) {
  const tree = new THREE.Group();
  const leaves = LEAF_COLORS[Math.floor(random() * LEAF_COLORS.length)];
  const lighter = new THREE.Color(leaves).lerp(new THREE.Color(0xd8f36a), 0.25).getHex();
  const trunk = 1 + random() * 0.4;
  addBlock(tree, 0x9c6233, [0.34, trunk + 0.2, 0.34], [0, trunk / 2, 0]);
  if (random() < 0.4) {
    // A pointed tree made of shrinking blocks.
    [1.7, 1.25, 0.8, 0.36].forEach((width, index) => {
      const color = index % 2 === 0 ? leaves : lighter;
      addBlock(tree, color, [width, 0.6, width], [0, trunk + 0.2 + index * 0.55, 0]);
    });
  } else {
    // A round one: a big block with smaller ones growing out of it.
    addBlock(tree, leaves, [1.6, 1.2, 1.6], [0, trunk + 0.5, 0]);
    addBlock(tree, lighter, [1.1, 0.6, 1.1], [0.08, trunk + 1.3, -0.05]);
    addBlock(tree, lighter, [0.7, 0.6, 0.7], [0.72, trunk + 0.4, 0.4]);
    addBlock(tree, leaves, [0.7, 0.55, 0.7], [-0.7, trunk + 0.65, -0.35]);
  }
  tree.scale.setScalar(0.9 + random() * 0.35);
  return tree;
}

export function createBush(random) {
  const bush = new THREE.Group();
  const leaves = LEAF_COLORS[Math.floor(random() * LEAF_COLORS.length)];
  const other = LEAF_COLORS[Math.floor(random() * LEAF_COLORS.length)];
  addBlock(bush, leaves, [0.9, 0.6, 0.75], [0, 0.3, 0]);
  addBlock(bush, other, [0.55, 0.45, 0.55], [0.5, 0.22, 0.12]);
  addBlock(bush, other, [0.5, 0.38, 0.5], [-0.45, 0.19, 0.1]);
  const berry = FLOWER_COLORS[Math.floor(random() * FLOWER_COLORS.length)];
  for (const [x, y, z] of [[0.15, 0.62, 0.2], [-0.25, 0.6, -0.1], [0.2, 0.35, 0.39], [-0.2, 0.42, 0.39]]) {
    addBlock(bush, berry, [0.11, 0.11, 0.11], [x, y, z]);
  }
  bush.scale.setScalar(0.85 + random() * 0.35);
  return bush;
}

/** Evenly spread numbers between two ends, each moved a little at random. */
function scatter(from, to, spacing, random) {
  const count = Math.max(Math.round((to - from) / spacing), 1);
  return Array.from(
    { length: count },
    (_, index) => from + ((index + 0.5 + (random() - 0.5) * 0.5) / count) * (to - from),
  );
}

/**
 * `house` is the area of the house as { minX, maxX, minZ, maxZ }, and `door` is
 * the front door in its +z wall. Returns the area inside the fence as `area`,
 * `spawn` for the player, `solids` that stop the player, and `trees` for the camera,
 * which fades them like walls.
 */
export function createYard(house, door, groundColor) {
  const random = createRandom(4242);
  const group = new THREE.Group();
  const area = {
    minX: house.minX - MARGIN.side,
    maxX: house.maxX + MARGIN.side,
    minZ: house.minZ - MARGIN.back,
    maxZ: house.maxZ + MARGIN.front,
  };
  const width = area.maxX - area.minX;
  const depth = area.maxZ - area.minZ;

  // The small height steps keep the flat layers from flickering.
  group.add(createLawn(MEADOW_SIZE, MEADOW_SIZE, -0.06, { color: groundColor }));
  const stripe = new THREE.Color(groundColor).lerp(new THREE.Color(0xffffff), 0.14).getHex();
  const lawn = createLawn(width, depth, -0.03, {
    map: createTileTexture([groundColor, stripe], width, depth, 1.5),
  });
  lawn.position.x = (area.minX + area.maxX) / 2;
  lawn.position.z = (area.minZ + area.maxZ) / 2;
  group.add(lawn);
  // Everything that never moves or fades. It becomes one mesh at the end.
  const scenery = new THREE.Group();
  scenery.add(createFence(area, door.x), createPath(door.x, house.maxZ, area.maxZ, random));

  const half = 0.1;
  const solids = [
    createObstacle(area.minX - half, area.maxX + half, area.minZ - half, area.minZ + half),
    createObstacle(area.minX - half, area.maxX + half, area.maxZ - half, area.maxZ + half),
    createObstacle(area.minX - half, area.minX + half, area.minZ, area.maxZ),
    createObstacle(area.maxX - half, area.maxX + half, area.minZ, area.maxZ),
  ];
  const addObstacle = (x, z, radius) =>
    solids.push(createObstacle(x - radius, x + radius, z - radius, z + radius));

  const trees = [];
  function addTree(x, z) {
    const object = mergeBlocks(createTree(random));
    object.position.set(x, 0, z);
    object.rotation.y = random() * Math.PI;
    group.add(object);
    const materials = [];
    object.traverse(({ material }) => material && materials.push(material));
    trees.push({ materials, bounds: new THREE.Box3().setFromObject(object) });
    // Nobody gets to the trees in the meadow.
    if (x > area.minX && x < area.maxX && z > area.minZ && z < area.maxZ) addObstacle(x, z, TREE_RADIUS);
  }
  function addBush(x, z) {
    const bush = createBush(random);
    bush.position.set(x, 0, z);
    bush.rotation.y = random() * Math.PI * 2;
    scenery.add(bush);
    addObstacle(x, z, BUSH_RADIUS);
  }
  const isOnPath = (x) => Math.abs(x - door.x) < PATH_CLEARANCE;

  // Trees behind the house and on both sides, with bushes in between.
  const strip = MARGIN.side / 2;
  scatter(area.minX + 1, area.maxX - 1, 2.4, random).forEach((x, index) => {
    if (index % 2 === 0) addTree(x, area.minZ + strip - 0.2);
    else addBush(x, area.minZ + strip - 0.6 + random());
  });
  for (const x of [area.minX + strip - 0.2, area.maxX - strip + 0.2]) {
    scatter(house.minZ + 0.5, area.maxZ - 1, 2.6, random).forEach((z, index) => {
      if (index % 2 === 0) addTree(x, z);
      else addBush(x, z);
    });
  }
  // Only low plants in front, because the camera looks over them.
  scatter(house.minX, house.maxX, 2, random)
    .filter((x) => !isOnPath(x))
    .forEach((x) => addBush(x, house.maxZ + 0.75));

  // A few trees out in the meadow that fade into the haze.
  const centreX = lawn.position.x;
  const centreZ = lawn.position.z;
  for (let index = 0; index < 18; index += 1) {
    const angle = ((index + random() * 0.6) / 18) * Math.PI * 2;
    const distance = 7 + random() * 16;
    addTree(
      centreX + Math.sin(angle) * (width / 2 + distance),
      centreZ + Math.cos(angle) * (depth / 2 + distance),
    );
  }

  const flowers = [];
  while (flowers.length < 70) {
    const x = area.minX + 0.4 + random() * (width - 0.8);
    const z = area.minZ + 0.4 + random() * (depth - 0.8);
    const inHouse =
      x > house.minX - 0.3 && x < house.maxX + 0.3 && z > house.minZ - 0.3 && z < house.maxZ + 0.3;
    if (inHouse || (z > house.maxZ && isOnPath(x))) continue;
    flowers.push({
      matrix: placed(x, 0.1, z, random() * Math.PI, 0.8 + random() * 0.6),
      color: FLOWER_COLORS[flowers.length % FLOWER_COLORS.length],
    });
  }
  const stems = flowers.map(({ matrix }) => ({ matrix, color: 0x3fae49 }));
  group.add(
    mergeBlocks(scenery),
    createCopies(new THREE.BoxGeometry(0.16, 0.08, 0.16).translate(0, 0.08, 0), flowers),
    createCopies(new THREE.BoxGeometry(0.05, 0.2, 0.05).translate(0, -0.03, 0), stems),
  );

  return { group, area, trees, solids, spawn: { x: door.x, z: house.maxZ + SPAWN_DISTANCE } };
}
