// The player's own home in the town. The wardrobe inside opens the clothes, and the paint
// pots in the garden the colours of the car. It is one of the places of src/town-places.js.

import * as THREE from 'three';
import { addBlock } from './blocks.js';
import { CAR_COLORS } from './car.js';
import { MODELS } from './furniture.js';
import { addRoom, createPlace, DEPTH, getFrontEdges, HALF, HEDGE } from './place.js';
import { addRoof } from './street-house.js';
import { createTileTexture } from './textures.js';
import { createBush, createLawn, FLOWER_COLORS } from './yard.js';

const WHITE = 0xffffff;
const WOOD = 0xc98a4b;
const DARK_WOOD = 0x9c6233;
const GRASS = 0x7ddc68;
const STONE = 0xd9d4c7;
const GLASS = 0xc4ecff;
const PURPLE = 0x7a3cff;
const PINK = 0xff5da2;
const GOLD = 0xffd43b;

const ROOM = { half: 5.6, front: -5.7, back: -10.9, height: 3, wall: 0.2, door: 2.6, color: 0xffe9b8, trim: 0xb79bff };
const ROOF_STEPS = 4;
// Seen from the gate, as the middle of each.
const WARDROBE = { x: -2.3, z: -10.3, width: 1.7, depth: 0.9 };
const MIRROR = { x: -0.6, width: 0.9 };
const BED = { x: 4.3, z: -9.5, width: 1.8, depth: 2.5 };
const PAINT = { x: 4.3, z: -4.7, width: 3.4, depth: 0.8, pots: 0.5 };

/** What the player has to be near, for something `width` x `depth` in size. */
const getBox = ({ x, z, width, depth }) =>
  new THREE.Box3(new THREE.Vector3(x - width / 2, 0, z - depth / 2), new THREE.Vector3(x + width / 2, 1, z + depth / 2));

/** A shirt that is seen over the roofs. It tells what the home is for without words. */
function addGiantShirt(parent, y, z) {
  const shirt = new THREE.Group();
  shirt.position.set(0, y, z);
  addBlock(shirt, WOOD, [0.16, 0.5, 0.16], [0, 0.1, 0]);
  addBlock(shirt, PINK, [1.1, 1.3, 0.4], [0, 0.9, 0]);
  for (const side of [-1, 1]) addBlock(shirt, PINK, [0.5, 0.75, 0.38], [side * 0.72, 1.22, 0]).rotation.z = side * 0.5;
  addBlock(shirt, WHITE, [0.5, 0.14, 0.42], [0, 1.5, 0]);
  addBlock(shirt, GOLD, [0.42, 0.42, 0.44], [0, 0.85, 0]).rotation.z = Math.PI / 4;
  parent.add(shirt);
}

function addFurniture({ scenery, addSolid }, rear) {
  const { back, wall } = ROOM;
  const wardrobe = MODELS.wardrobe();
  wardrobe.position.set(WARDROBE.x, 0, WARDROBE.z);
  // High, so they fade with the wall behind them.
  rear.add(wardrobe);
  addBlock(rear, GOLD, [MIRROR.width, 1.9, 0.08], [MIRROR.x, 1.1, back + wall / 2 + 0.06]);
  addBlock(rear, GLASS, [MIRROR.width - 0.16, 1.74, 0.08], [MIRROR.x, 1.1, back + wall / 2 + 0.08]);
  // A shelf with hats.
  addBlock(rear, WOOD, [2, 0.08, 0.4], [1.4, 1.7, back + 0.3]);
  for (const [x, color] of [[0.8, 0xff4b4b], [1.4, PURPLE], [2, 0x3f8cff]]) {
    addBlock(rear, color, [0.42, 0.06, 0.34], [x, 1.77, back + 0.3]);
    addBlock(rear, color, [0.28, 0.2, 0.26], [x, 1.88, back + 0.28]);
  }
  addSolid(WARDROBE.x - WARDROBE.width / 2, WARDROBE.x + WARDROBE.width / 2, back, WARDROBE.z + WARDROBE.depth / 2);

  const bed = MODELS.bed();
  bed.position.set(BED.x, 0, BED.z);
  scenery.add(bed);
  // Up to both walls, where nobody fits.
  addSolid(BED.x - BED.width / 2, HALF, back, BED.z + BED.depth / 2);
  addBlock(scenery, PINK, [2.6, 0.04, 1.7], [-0.6, 0.03, -8.3]);
  addBlock(scenery, 0xffc2dc, [2.1, 0.04, 1.2], [-0.6, 0.04, -8.3]);
}

/** A bench with a pot of every colour of the car. */
function addPaintBench({ scenery, addSolid }) {
  const { x, z, width, depth, pots } = PAINT;
  const bench = new THREE.Group();
  bench.position.set(x, 0, z);
  addBlock(bench, WOOD, [width, 0.1, depth], [0, 0.65, 0]);
  for (const side of [-1, 1]) addBlock(bench, DARK_WOOD, [0.14, 0.6, depth - 0.1], [side * (width / 2 - 0.2), 0.3, 0]);
  const colors = Object.values(CAR_COLORS);
  colors.forEach((color, index) => {
    const pot = (index - (colors.length - 1) / 2) * pots;
    addBlock(bench, WHITE, [0.36, 0.36, 0.36], [pot, 0.88, 0]);
    addBlock(bench, color, [0.38, 0.16, 0.38], [pot, 0.99, 0]);
    // Some of it has run down the side.
    addBlock(bench, color, [0.1, 0.14, 0.02], [pot - 0.06, 0.86, 0.19]);
  });
  // A roller with fresh paint leans on the bench.
  addBlock(bench, WHITE, [0.07, 1, 0.07], [-0.9, 0.45, depth / 2 + 0.16]).rotation.x = -0.25;
  addBlock(bench, CAR_COLORS.red, [0.46, 0.17, 0.17], [-0.9, 1, depth / 2 + 0.03]);
  scenery.add(bench);
  addSolid(x - width / 2, HALF, ROOM.front, z + depth / 2);
}

/** For createTownPlace() in src/town-places.js. */
export function createHome(random) {
  const place = createPlace();
  const { scenery, addPart, addHedge, addGround, addSolid } = place;
  const { half, front, back, height, wall } = ROOM;
  const middle = (front + back) / 2;
  const depth = front - back;

  addGround(GRASS, -HALF, HALF, back, 0);
  for (let z = front + 0.5; z < -0.3; z += 0.85) addBlock(scenery, STONE, [1.8, 0.06, 0.62], [0, 0, z]);
  for (const [minX, maxX] of getFrontEdges()) addHedge(minX, maxX, -HEDGE.depth, 0);
  addHedge(-HALF, HALF, -DEPTH, back - wall / 2);
  addHedge(-HALF, -HALF + HEDGE.depth, back - wall / 2, -HEDGE.depth);
  addHedge(HALF - HEDGE.depth, HALF, back - wall / 2, -HEDGE.depth);

  const floor = createLawn(half * 2, depth, 0.01, {
    map: createTileTexture([0xe9b878, 0xdfa864], half * 2, depth, 0.8),
  });
  floor.position.z = middle;
  const { rear } = addRoom(place, ROOM);
  addFurniture(place, rear);
  const roof = addPart();
  // Gone while the player is under it, like the one of the café.
  roof.userData.faded = 0;
  addRoof(roof, PURPLE, { x: 0, z: middle, width: half * 2 + 0.8, depth: depth + 0.6, bottom: height, steps: ROOF_STEPS });
  addGiantShirt(roof, height + 1.6, middle);

  addPaintBench(place);
  // Flowers and bushes on the other side of the garden.
  for (const [x, z] of [[-5.9, -4.9], [-4.6, -5]]) {
    const bush = createBush(random);
    bush.position.set(x, 0, z);
    scenery.add(bush);
  }
  addSolid(-HALF, -3.9, front, -4.4);
  for (let index = 0; index < 9; index += 1) {
    const [x, z] = [-5.9 + (index % 5) * 0.75, index < 5 ? -1.2 : -1.7];
    addBlock(scenery, 0x3fae49, [0.06, 0.24, 0.06], [x, 0.1, z]);
    addBlock(scenery, FLOWER_COLORS[index % FLOWER_COLORS.length], [0.2, 0.1, 0.2], [x, 0.26, z]);
  }

  return {
    ...place,
    extra: floor,
    // `room` is one of WARDROBE_ROOMS in src/wardrobe.js.
    spots: [
      { key: 'changeClothes', room: 'clothes', box: getBox(WARDROBE), reach: 1.2 },
      // Not as far as the other side of the wall behind it.
      { key: 'paintCar', room: 'car', box: getBox(PAINT), reach: 0.9 },
    ],
  };
}
