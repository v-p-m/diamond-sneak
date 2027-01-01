// The places of the town that the player can walk into without leaving the street: a café
// with a patio, and a park with a fountain. They fill two lots of src/town.js side by side,
// with a gap in the hedge between them. The car stays on the street.

import * as THREE from 'three';
import { addBlock } from './blocks.js';
import { addWindow, GLASS } from './street-house.js';
import { SHOP_MODELS } from './shop-furniture.js';
import { createTileTexture } from './textures.js';
import { addAwning, createFlowerBoxes } from './town-buildings.js';
import { PLOT_WIDTH, TOWN_PLACES } from './town.js';
import { createBush, createLawn, createObstacle, createTree, FLOWER_COLORS, TREE_RADIUS } from './yard.js';

const WHITE = 0xffffff;
const WOOD = 0xc98a4b;
const STONE = 0xd9d4c7;
const PATH = 0xf1dcae;
const LEAVES = 0x3fae49;
const WATER = 0x5ccbf5;
const COFFEE = 0x7a4322;
const CORAL = 0xff7a59;
const MINT = 0x63d2c6;

const HALF = PLOT_WIDTH / 2;
// From the pavement to the back of the hedge behind a place.
const DEPTH = 11.6;
const HEDGE = { height: 0.7, depth: 0.6 };
// Wide enough to get past a car that is parked in front of it.
const ENTRANCE = 5.2;
// The gap between the café and the park, along z.
const PASSAGE = { near: -1.7, far: -4.5 };

// The walls of the café. The front one is at `front`, with a doorway in the middle.
const CAFE = { half: 6, front: -6, back: -10.9, height: 3.2, wall: 0.2, door: 2.6 };
const COUNTER = { width: 6, z: -9.6, depth: 0.9 };
const TABLE = { x: 1.05, z: 0.5 };
/** Seen from the gate of the café, as [x, z, colour of the umbrella]. */
export const PATIO_TABLES = [[-5.5, -2.1, CORAL], [-3.2, -4.2, 0x3f8cff], [3.7, -3.4, 0xff5da2]];
const UMBRELLA = { radius: 1.35, height: 0.6, y: 2.35, stripes: 8 };

const FOUNTAIN = { x: 0, z: -6, radius: 1.7, bowl: 1.55 };
const DROPS = { count: 32, seconds: 0.95, reach: 1.15, rise: 1.9, gravity: 5.2 };
const BENCH = { width: 1.9, seat: 0.5, back: 1, depth: 0.6 };
const BENCHES = [[-4.3, -6, Math.PI / 2], [4.3, -6, -Math.PI / 2], [0, -10, 0]];
const TREES = [[-5.8, -9.8], [-2.9, -10.2], [2.9, -10.2], [5.8, -9.8], [5.6, -2.7]];

/** A solid as high as `height`, which the player can jump on. */
function createStep(minX, maxX, minZ, maxZ, height) {
  const step = createObstacle(minX, maxX, minZ, maxZ);
  step.box.max.y = height;
  return step;
}

/**
 * A place is built with its entrance at z = 0 and everything behind it. `scenery` is low
 * and never fades, and each of the `parts` fades on its own,
 * to `faded` in its user data, if any.
 */
function createPlace() {
  const scenery = new THREE.Group();
  const parts = [];
  const solids = [];
  return {
    scenery,
    parts,
    solids,
    addPart() {
      const part = new THREE.Group();
      parts.push(part);
      return part;
    },
    addSolid: (...edges) => solids.push(createObstacle(...edges)),
    addHedge(minX, maxX, minZ, maxZ) {
      addBlock(scenery, LEAVES, [maxX - minX, HEDGE.height, maxZ - minZ], [(minX + maxX) / 2, HEDGE.height / 2, (minZ + maxZ) / 2]);
      solids.push(createObstacle(minX, maxX, minZ, maxZ));
    },
    /** Level with the road. */
    addGround(color, minX, maxX, minZ, maxZ) {
      addBlock(scenery, color, [maxX - minX, 0.06, maxZ - minZ], [(minX + maxX) / 2, -0.03, (minZ + maxZ) / 2]);
    },
  };
}

/** From the edge of the entrance to the corner of the lot, on both sides. */
const getFrontEdges = () => [[-HALF, -ENTRANCE / 2], [ENTRANCE / 2, HALF]];

/** Wedges in two colours round a pole through the table. */
function addUmbrella(parent, color) {
  const { radius, height, y, stripes } = UMBRELLA;
  addBlock(parent, WHITE, [0.08, y + height, 0.08], [0, (y + height) / 2, 0]);
  addBlock(parent, color, [0.16, 0.16, 0.16], [0, y + height, 0]);
  const angle = (Math.PI * 2) / stripes;
  for (let index = 0; index < stripes; index += 1) {
    const wedge = new THREE.Mesh(
      new THREE.ConeGeometry(radius, height, 1, 1, false, index * angle, angle),
      new THREE.MeshLambertMaterial({ color: index % 2 === 0 ? color : WHITE }),
    );
    wedge.position.y = y + height / 2;
    wedge.castShadow = true;
    parent.add(wedge);
  }
}

/** A cup that is seen over the roofs. It tells what the place is without words. */
function addGiantCup(parent, y, z) {
  const cup = new THREE.Group();
  cup.position.set(0, y, z);
  const addRound = (color, top, bottom, height, middle) => {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(top, bottom, height, 12), new THREE.MeshLambertMaterial({ color }));
    mesh.position.y = middle;
    mesh.castShadow = true;
    cup.add(mesh);
  };
  addRound(WHITE, 1.5, 1.1, 0.16, 0.08);
  addRound(CORAL, 1.05, 0.7, 1.3, 0.8);
  addRound(WHITE, 1.1, 1.08, 0.16, 1.45);
  addRound(COFFEE, 0.92, 0.92, 0.04, 1.54);
  addBlock(cup, CORAL, [0.5, 0.16, 0.2], [1.15, 1.2, 0]);
  addBlock(cup, CORAL, [0.16, 0.7, 0.2], [1.42, 0.92, 0]);
  addBlock(cup, CORAL, [0.6, 0.16, 0.2], [1.1, 0.62, 0]);
  // A heart on the front.
  for (const [x, height, width] of [[-0.17, 1.02, 0.26], [0.17, 1.02, 0.26], [0, 0.88, 0.6], [0, 0.72, 0.36], [0, 0.59, 0.14]]) {
    addBlock(cup, WHITE, [width, 0.16, 0.3], [x, height, 0.87]);
  }
  // Steam.
  for (const [x, height] of [[-0.35, 1.85], [-0.22, 2.1], [0.3, 1.95], [0.18, 2.2]]) addBlock(cup, WHITE, [0.14, 0.26, 0.14], [x, height, 0]);
  parent.add(cup);
}

function addCafeWalls({ addPart, addSolid }) {
  const { half, front, back, height, wall, door } = CAFE;
  const color = 0xfff0c9;
  const middle = (front + back) / 2;
  const depth = front - back;

  // Open above a low wall, so that the inside is seen from the street.
  const facade = addPart();
  for (const side of [-1, 1]) {
    const width = half - door / 2;
    addBlock(facade, MINT, [width, 0.9, wall], [side * (half - width / 2), 0.45, front]);
    addBlock(facade, WOOD, [width, 0.1, 0.4], [side * (half - width / 2), 0.95, front]);
    for (const x of [door / 2, half]) addBlock(facade, WHITE, [0.2, height, 0.24], [side * x, height / 2, front]);
    addSolid(...(side < 0 ? [-HALF, -door / 2] : [door / 2, HALF]), front - wall / 2, front + wall / 2);
  }
  addBlock(facade, color, [half * 2 + wall, 0.5, wall], [0, height - 0.25, front]);
  const awning = new THREE.Group();
  awning.position.z = front + wall / 2;
  addAwning(awning, CORAL, half * 2);
  facade.add(awning);

  for (const side of [-1, 1]) {
    const part = addPart();
    addBlock(part, color, [wall, height, depth], [side * half, height / 2, middle]);
    const windows = new THREE.Group();
    windows.position.set(side * (half + wall / 2), 0, middle);
    windows.rotation.y = (side * Math.PI) / 2;
    for (const x of [-1.2, 1.2]) addWindow(windows, GLASS.day, x, 1.6);
    part.add(windows);
    // Also keeps the player out of the narrow strip between the wall and the hedge.
    addSolid(...(side < 0 ? [-HALF, wall / 2 - half] : [half - wall / 2, HALF]), back, front);
  }

  const rear = addPart();
  addBlock(rear, color, [half * 2 + wall, height, wall], [0, height / 2, back]);
  addBlock(rear, MINT, [half * 2 - wall, 0.9, 0.04], [0, 0.45, back + wall / 2 + 0.02]);
  for (const [row, y] of [1.5, 2.1].entries()) {
    addBlock(rear, WOOD, [5.4, 0.08, 0.34], [0, y, back + 0.27]);
    for (let index = 0; index < 9; index += 1) {
      const cup = [CORAL, WHITE, MINT][(index + row) % 3];
      addBlock(rear, cup, [0.24, 0.24, 0.22], [-2.4 + index * 0.6, y + 0.16, back + 0.27]);
    }
  }

  const roof = addPart();
  // Gone while the player is under it. It would cover the whole picture.
  roof.userData.faded = 0;
  addBlock(roof, CORAL, [half * 2 + 0.6, 0.24, depth + 0.6], [0, height + 0.12, middle]);
  addBlock(roof, WHITE, [half * 2 + 0.2, 0.16, depth + 0.2], [0, height + 0.32, middle]);
  addGiantCup(roof, height + 0.4, middle);
}

function createCafe(random) {
  const place = createPlace();
  const { scenery, addPart, addSolid, addHedge, addGround } = place;
  const { half, front, back, wall } = CAFE;

  addGround(STONE, -HALF, HALF, back, 0);
  const floor = createLawn(half * 2, front - back, 0.01, {
    map: createTileTexture([0xfff6e0, 0xffc9a8], half * 2, front - back, 0.8),
  });
  floor.position.z = (front + back) / 2;
  addCafeWalls(place);

  for (const [minX, maxX] of getFrontEdges()) {
    const boxes = createFlowerBoxes(maxX - minX);
    boxes.position.x = (minX + maxX) / 2;
    scenery.add(boxes);
    addSolid(minX, maxX, -HEDGE.depth, 0);
  }
  addHedge(-HALF, HALF, -DEPTH, back - wall / 2);
  addHedge(-HALF, -HALF + HEDGE.depth, back - wall / 2, -HEDGE.depth);
  addHedge(HALF - HEDGE.depth, HALF, back - wall / 2, PASSAGE.far);
  addHedge(HALF - HEDGE.depth, HALF, PASSAGE.near, -HEDGE.depth);

  for (const side of [-1, 1]) {
    const counter = SHOP_MODELS.pastryCounter();
    counter.position.set((side * COUNTER.width) / 4, 0, COUNTER.z);
    scenery.add(counter);
  }
  // Nobody fits behind the counter.
  addSolid(-COUNTER.width / 2, COUNTER.width / 2, back, COUNTER.z + COUNTER.depth / 2 + 0.1);

  const addTable = (x, z) => {
    const table = SHOP_MODELS.cafeTable();
    table.position.set(x, 0, z);
    scenery.add(table);
    addSolid(x - TABLE.x, x + TABLE.x, z - TABLE.z, z + TABLE.z);
  };
  for (const x of [-4.4, 4.4]) addTable(x, front - 1.7);
  for (const [x, z, color] of PATIO_TABLES) {
    addTable(x, z);
    const umbrella = new THREE.Group();
    umbrella.position.set(x, 0, z);
    addUmbrella(umbrella, color);
    addPart().add(umbrella);
  }
  for (const side of [-1, 1]) {
    const bush = createBush(random);
    bush.position.set(side * (half + 0.75), 0, front - 0.5);
    scenery.add(bush);
  }
  return { ...place, extra: floor };
}

/** Drops that fly from the top of the fountain into the pool, all in one mesh. */
function createDrops() {
  const drops = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.13, 0.13, 0.13),
    new THREE.MeshLambertMaterial({ color: 0xd9f6ff }),
    DROPS.count,
  );
  drops.name = 'drops';
  const matrix = new THREE.Matrix4();
  const animate = (time) => {
    for (let index = 0; index < DROPS.count; index += 1) {
      const angle = (index / 8) * Math.PI * 2;
      const share = (time / DROPS.seconds + Math.floor(index / 8) / (DROPS.count / 8)) % 1;
      const seconds = share * DROPS.seconds;
      const reach = share * DROPS.reach;
      const y = FOUNTAIN.bowl + 0.45 + DROPS.rise * seconds - DROPS.gravity * seconds * seconds / 1.6;
      matrix.makeTranslation(Math.sin(angle) * reach, Math.max(y, 0.4), Math.cos(angle) * reach);
      drops.setMatrixAt(index, matrix);
    }
    drops.instanceMatrix.needsUpdate = true;
  };
  animate(0);
  // Round all the places where drops fly.
  drops.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.3, 0), 2);
  return { drops, animate };
}

function addFountain({ scenery, addSolid }) {
  const { x, z, radius, bowl } = FOUNTAIN;
  const fountain = new THREE.Group();
  fountain.position.set(x, 0, z);
  const addRound = (color, top, bottom, height, y) => {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(top, bottom, height, 8), new THREE.MeshLambertMaterial({ color }));
    mesh.rotation.y = Math.PI / 8;
    mesh.position.y = y;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    fountain.add(mesh);
  };
  addRound(0xb9c6d8, radius, radius + 0.08, 0.46, 0.23);
  addRound(WHITE, radius + 0.08, radius + 0.08, 0.1, 0.48);
  addRound(WATER, radius - 0.22, radius - 0.22, 0.04, 0.53);
  addRound(STONE, 0.2, 0.3, bowl, bowl / 2);
  addRound(WHITE, 0.72, 0.28, 0.24, bowl);
  addRound(WATER, 0.6, 0.6, 0.04, bowl + 0.12);
  addRound(0xd9f6ff, 0.07, 0.11, 0.45, bowl + 0.3);
  scenery.add(fountain);
  // Three boxes are close enough to a round one.
  for (const [halfX, halfZ] of [[radius, radius * 0.5], [radius * 0.5, radius], [radius * 0.78, radius * 0.78]]) {
    addSolid(x - halfX, x + halfX, z - halfZ, z + halfZ);
  }
}

/** Faces +z when `turn` is 0. */
function addBench({ scenery, solids }, [x, z, turn]) {
  const { width, seat, back, depth } = BENCH;
  const bench = new THREE.Group();
  bench.position.set(x, 0, z);
  bench.rotation.y = turn;
  for (const shift of [-0.2, 0, 0.2]) addBlock(bench, CORAL, [width, 0.08, 0.17], [0, seat - 0.04, shift]);
  for (const y of [0.72, 0.92]) addBlock(bench, CORAL, [width, 0.15, 0.08], [0, y, -depth / 2 + 0.04]);
  for (const side of [-1, 1]) {
    addBlock(bench, WHITE, [0.1, seat - 0.08, depth - 0.1], [side * 0.75, (seat - 0.08) / 2, 0]);
    addBlock(bench, WHITE, [0.1, back - seat, 0.06], [side * 0.75, (back + seat) / 2, -depth / 2 - 0.03]);
  }
  scenery.add(bench);
  const along = Math.abs(Math.cos(turn)) > 0.5;
  const [halfX, halfZ] = along ? [width / 2, depth / 2] : [depth / 2, width / 2];
  solids.push(createStep(x - halfX, x + halfX, z - halfZ, z + halfZ, seat));
}

function createPark(random) {
  const place = createPlace();
  const { scenery, addPart, addSolid, addHedge, addGround } = place;

  for (const [minX, maxX] of getFrontEdges()) addHedge(minX, maxX, -HEDGE.depth, 0);
  addHedge(-HALF, HALF, -DEPTH, -DEPTH + HEDGE.depth);
  addHedge(HALF - HEDGE.depth, HALF, -DEPTH + HEDGE.depth, -HEDGE.depth);
  // The hedge of the café is on the left.

  // From the street and from the café to the fountain, and round it.
  const middle = (PASSAGE.near + PASSAGE.far) / 2;
  addGround(PATH, -1.1, 1.1, FOUNTAIN.z, 0);
  addGround(PATH, -HALF, -1.1, middle - 0.8, middle + 0.8);
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(3.3, 3.3, 0.06, 16), new THREE.MeshLambertMaterial({ color: PATH }));
  ring.position.set(FOUNTAIN.x, -0.03, FOUNTAIN.z);
  ring.receiveShadow = true;
  scenery.add(ring);

  addFountain(place);
  for (const bench of BENCHES) addBench(place, bench);
  for (const [x, z] of TREES) {
    const tree = createTree(random);
    tree.position.set(x, 0, z);
    addPart().add(tree);
    addSolid(x - TREE_RADIUS, x + TREE_RADIUS, z - TREE_RADIUS, z + TREE_RADIUS);
  }
  // Flowers to walk through, beside the paths.
  for (const [bedX, bedZ] of [[-4.6, -1.3], [3.4, -1.4], [-5.6, -7.6], [5.7, -7.3], [-1.7, -10.3], [1.7, -10.3]]) {
    for (let index = 0; index < 7; index += 1) {
      const x = bedX + (random() - 0.5) * 1.6;
      const z = bedZ + (random() - 0.5) * 0.8;
      addBlock(scenery, LEAVES, [0.06, 0.24, 0.06], [x, 0.06, z]);
      addBlock(scenery, FLOWER_COLORS[index % FLOWER_COLORS.length], [0.2, 0.1, 0.2], [x, 0.22, z]);
    }
  }
  const { drops, animate } = createDrops();
  drops.position.set(FOUNTAIN.x, 0, FOUNTAIN.z);
  return { ...place, extra: drops, animate };
}

const KINDS = {
  [TOWN_PLACES.CAFE]: createCafe,
  [TOWN_PLACES.PARK]: createPark,
};

/**
 * `place` is one of `places` in src/town.js. Everything is where it belongs in the town,
 * and no blocks are merged yet. Returns the low `scenery`, the `parts` that the camera
 * fades one by one, `solids` that stop the player, the `area` of the whole place, an
 * `extra` object that cannot be merged, and animate(seconds).
 */
export function createTownPlace({ kind, x, z }, random) {
  const { scenery, parts, solids, extra, animate = () => {} } = KINDS[kind](random);
  const shift = new THREE.Vector3(x, 0, z);
  for (const object of [scenery, extra, ...parts]) object.position.add(shift);
  for (const { box } of solids) box.translate(shift);
  return {
    scenery,
    parts,
    solids,
    extra,
    animate,
    area: { minX: x - HALF, maxX: x + HALF, minZ: z - DEPTH, maxZ: z },
  };
}
