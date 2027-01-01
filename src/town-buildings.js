// Buildings of the town that nobody can enter: townhouses, a small block of flats and a
// flower shop. The front of the bakery is here too, because it is built like the other
// shop, but the player can go in there. The others fill lots of src/town.js, and have no gate or number, so
// that they look different from the houses to visit.

import * as THREE from 'three';
import { addBlock } from './blocks.js';
import { addDoor, addRoof, addWindow, GLASS } from './street-house.js';
import { createPicture, fillShape } from './street-signs.js';
import { PLOT_WIDTH, TOWN_BUILDINGS } from './town.js';
import { createBush, FLOWER_COLORS } from './yard.js';

const { TOWNHOUSES, FLATS, FLOWER_SHOP } = TOWN_BUILDINGS;
const WHITE = 0xffffff;
const WOOD = 0xc98a4b;
const STONE = 0xd9d4c7;
const LEAVES = 0x3fae49;
const INK = '#23324d';
// Shops are close to the pavement. Homes have a narrow garden.
const SHOP = { z: -1.5, width: 10, depth: 5, door: 1.5 };
const HOME = { z: -3, depth: 4.6 };
// The edge of a lot along the pavement.
const EDGE = { depth: 0.6, hedge: 0.7, box: 0.42 };
const AWNING = { stripes: 11, height: 2.75, depth: 1.2, tilt: 0.32 };

/** A bakery in Finland has a pretzel over the door. */
export function drawPretzel(context) {
  context.fillStyle = '#7a4322';
  context.fillRect(0, 0, 192, 192);
  context.fillStyle = '#fff3d6';
  context.fillRect(9, 9, 174, 174);
  context.lineCap = 'round';
  context.lineJoin = 'round';
  for (const [color, width] of [['#7a4322', 30], ['#e0913a', 20]]) {
    context.strokeStyle = color;
    context.lineWidth = width;
    context.beginPath();
    context.moveTo(58, 146);
    context.bezierCurveTo(84, 128, 128, 104, 148, 78);
    context.bezierCurveTo(166, 46, 122, 26, 96, 62);
    context.bezierCurveTo(70, 26, 26, 46, 44, 78);
    context.bezierCurveTo(64, 104, 108, 128, 134, 146);
    context.stroke();
  }
  context.fillStyle = '#ffffff';
  for (const [x, y] of [[48, 62], [72, 46], [120, 46], [144, 62], [80, 112], [112, 112]]) context.fillRect(x - 3, y - 3, 7, 7);
}

function drawFlower(context) {
  context.fillStyle = '#2b9a3e';
  context.fillRect(0, 0, 192, 192);
  context.fillStyle = '#eafbe0';
  context.fillRect(9, 9, 174, 174);
  context.fillStyle = '#2b9a3e';
  context.fillRect(90, 100, 12, 76);
  fillShape(context, '#2b9a3e', [[96, 164], [52, 146], [46, 122], [76, 130]]);
  fillShape(context, '#2b9a3e', [[96, 164], [140, 146], [146, 122], [116, 130]]);
  const circle = (color, x, y, radius) => {
    context.fillStyle = color;
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.fill();
  };
  for (const [color, radius] of [[INK, 25], ['#ff5da2', 20]]) {
    for (let index = 0; index < 6; index += 1) {
      const angle = (index / 6) * Math.PI * 2;
      circle(color, 96 + Math.sin(angle) * 34, 74 - Math.cos(angle) * 34, radius);
    }
  }
  circle('#ffd43b', 96, 74, 21);
}

/** Windows on both side walls, which are seen from the cross streets. */
function addSideWindows(parent, { width, depth, heights }) {
  for (const side of [-1, 1]) {
    const wall = new THREE.Group();
    wall.position.set((side * width) / 2, 0, -depth / 2);
    wall.rotation.y = (side * Math.PI) / 2;
    for (const y of heights) for (const x of [-1.1, 1.1]) addWindow(wall, GLASS.day, x, y);
    parent.add(wall);
  }
}

/** Striped cloth over the windows of a wall at z = 0. */
export function addAwning(parent, color, width) {
  const stripe = width / AWNING.stripes;
  const cloth = new THREE.Group();
  cloth.position.set(0, AWNING.height, 0);
  cloth.rotation.x = AWNING.tilt;
  for (let index = 0; index < AWNING.stripes; index += 1) {
    const x = -width / 2 + (index + 0.5) * stripe;
    const shade = index % 2 === 0 ? color : WHITE;
    addBlock(cloth, shade, [stripe, 0.08, AWNING.depth], [x, 0, AWNING.depth / 2]);
    addBlock(cloth, shade, [stripe, 0.26, 0.07], [x, -0.12, AWNING.depth]);
  }
  parent.add(cloth);
}

/** What both shops have. The front wall is at z = 0, and the door is in the middle. */
function createShop({ wall, height, awning, draw, signY }) {
  const shop = new THREE.Group();
  const { width, depth, door } = SHOP;
  addBlock(shop, wall, [width, height, depth], [0, height / 2, -depth / 2]);
  addDoor(shop);
  // Big windows with a shelf inside, at a height that children can look at.
  for (const side of [-1, 1]) {
    const x = side * 2.85;
    addBlock(shop, WHITE, [3.5, 1.9, 0.12], [x, 1.45, 0.02]);
    addBlock(shop, GLASS.day, [3.2, 1.6, 0.12], [x, 1.45, 0.05]);
    addBlock(shop, WOOD, [3.5, 0.14, 0.4], [x, 0.5, 0.16]);
  }
  addAwning(shop, awning, width);
  addBlock(shop, STONE, [width, 0.08, -SHOP.z - EDGE.depth], [0, 0, (-SHOP.z - EDGE.depth) / 2]);
  addBlock(shop, STONE, [door, 0.14, 0.5], [0, 0.07, 0.25]);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.7), createPicture(192, 192, draw));
  sign.position.set(0, signY, 0.12);
  shop.add(sign);
  return shop;
}

/**
 * The front of the bakery in src/levels.js, which the player can enter. It is at z = 0 and
 * faces +z, like those of src/street-house.js. The blocks are not merged yet.
 */
export function createBakery() {
  const wall = 0xffd9a0;
  const height = 5.6;
  const { width, depth } = SHOP;
  const bakery = createShop({ wall, height, awning: 0xff7a59, draw: drawPretzel, signY: 4.1 });
  for (const x of [-3.2, 3.2]) addWindow(bakery, GLASS.day, x, 4.2);
  addSideWindows(bakery, { width, depth, heights: [1.5, 4.2] });
  addBlock(bakery, WOOD, [width + 0.5, 0.35, depth + 0.5], [0, height + 0.1, -depth / 2]);
  addBlock(bakery, 0xb5533c, [1, 1.5, 1], [3, height + 0.9, -depth / 2 - 0.8]);
  addBlock(bakery, STONE, [1.2, 0.2, 1.2], [3, height + 1.7, -depth / 2 - 0.8]);
  // Loaves, buns and a cake.
  for (const side of [-1, 1]) {
    for (const [x, color, size] of [
      [1.7, 0xd98a3d, [0.6, 0.28, 0.24]],
      [2.45, 0xe8a552, [0.34, 0.24, 0.24]],
      [2.95, 0xe8a552, [0.34, 0.24, 0.24]],
      [3.8, 0xff9ecb, [0.6, 0.34, 0.24]],
    ]) addBlock(bakery, color, size, [side * x, 0.57 + size[1] / 2, 0.24]);
    addBlock(bakery, 0xff4d4d, [0.14, 0.14, 0.14], [side * 3.8, 0.98, 0.24]);
  }
  return bakery;
}

function createFlowerShop() {
  const height = 3.2;
  const { width, depth } = SHOP;
  const shop = createShop({ wall: 0xbff0d4, height, awning: 0xff5da2, draw: drawFlower, signY: 4.55 });
  addSideWindows(shop, { width, depth, heights: [1.5] });
  // The sign stands in front of the roof, on a gable of its own.
  addBlock(shop, WHITE, [2.1, 2.1, 0.4], [0, height + 1.35, -0.15]);
  addRoof(shop, 0x8f6bff, { x: 0, width: width + 0.6, depth: depth + 0.5, z: -depth / 2, bottom: height, steps: 4, pointed: true });
  // Buckets of flowers under the windows.
  [-4.3, -3.4, -2.5, -1.6, 1.6, 2.5, 3.4, 4.3].forEach((x, index) => {
    const flower = FLOWER_COLORS[index % FLOWER_COLORS.length];
    addBlock(shop, 0x8fb7d9, [0.44, 0.4, 0.4], [x, 0.24, 0.6]);
    addBlock(shop, LEAVES, [0.5, 0.2, 0.46], [x, 0.52, 0.6]);
    for (const [shiftX, y, shiftZ] of [[-0.15, 0.7, 0.1], [0.14, 0.74, 0.08], [0, 0.8, -0.1]]) {
      addBlock(shop, flower, [0.2, 0.18, 0.2], [x + shiftX, y, 0.6 + shiftZ]);
    }
  });
  return shop;
}

/** Three narrow houses wall to wall, each with its own colour and height. */
function createTownhouses() {
  const row = new THREE.Group();
  const width = 3.9;
  const { depth } = HOME;
  for (const [index, { wall, roof, height }] of [
    { wall: 0xff9a8b, roof: 0x5b6fd6, height: 5.2 },
    { wall: 0xffe27a, roof: 0xe8604c, height: 5.9 },
    { wall: 0x8fd0ff, roof: 0x4f9d69, height: 5.2 },
  ].entries()) {
    const house = new THREE.Group();
    house.position.x = (index - 1) * width;
    addBlock(house, wall, [width, height, depth], [0, height / 2, -depth / 2]);
    addRoof(house, roof, { x: 0, width: width + 0.1, depth: depth + 0.5, z: -depth / 2, bottom: height, steps: 4 });
    const entrance = new THREE.Group();
    entrance.position.x = -0.85;
    addDoor(entrance, roof);
    addBlock(entrance, STONE, [1.6, 0.16, 0.7], [0, 0.08, 0.4]);
    house.add(entrance);
    addWindow(house, GLASS.day, 0.95, 1.5);
    for (const x of [-0.9, 0.9]) {
      addWindow(house, GLASS.day, x, height - 1.1);
      addBlock(house, WOOD, [1.2, 0.22, 0.3], [x, height - 1.85, 0.2]);
      addBlock(house, FLOWER_COLORS[index], [1.05, 0.16, 0.2], [x, height - 1.68, 0.2]);
    }
    row.add(house);
  }
  addSideWindows(row, { width: width * 3, depth, heights: [1.5, 4.1] });
  return row;
}

/** Three storeys with a balcony for everybody upstairs. */
function createFlats() {
  const flats = new THREE.Group();
  const storey = 2.35;
  const [width, height] = [11, storey * 3 + 0.1];
  const { depth } = HOME;
  addBlock(flats, 0xfff0d9, [width, height, depth], [0, height / 2, -depth / 2]);
  addBlock(flats, 0x36b5a2, [3, height + 0.3, 0.3], [0, (height + 0.3) / 2, 0]);
  addBlock(flats, 0x36b5a2, [width + 0.4, 0.3, depth + 0.4], [0, height + 0.15, -depth / 2]);
  const entrance = new THREE.Group();
  entrance.position.z = 0.15;
  addDoor(entrance, 0xffa62b);
  addBlock(entrance, 0xffa62b, [2.1, 0.16, 0.9], [0, 2.45, 0.4]);
  addBlock(entrance, STONE, [2, 0.12, 0.9], [0, 0.06, 0.45]);
  for (const level of [1, 2]) addWindow(entrance, GLASS.day, 0, 1.4 + level * storey);
  flats.add(entrance);
  const railings = [0xff7a59, 0x5aa9ff, 0xffd43b, 0xff8cc6];
  for (let level = 0; level < 3; level += 1) {
    for (const side of [-1, 1]) {
      const y = level * storey;
      for (const x of [2.5, 4.3]) addWindow(flats, GLASS.day, side * x, y + 1.4);
      if (level === 0) continue;
      const color = railings[(level - 1) * 2 + (side > 0 ? 1 : 0)];
      addBlock(flats, WHITE, [3.5, 0.14, 1], [side * 3.4, y + 0.1, 0.5]);
      addBlock(flats, color, [3.5, 0.55, 0.1], [side * 3.4, y + 0.42, 0.95]);
      for (const end of [-1, 1]) addBlock(flats, color, [0.1, 0.55, 0.9], [side * 3.4 + end * 1.7, y + 0.42, 0.5]);
    }
  }
  addSideWindows(flats, { width, depth, heights: [0, 1, 2].map((level) => level * storey + 1.4) });
  return flats;
}

const KINDS = {
  [TOWNHOUSES]: { create: createTownhouses, z: HOME.z },
  [FLATS]: { create: createFlats, z: HOME.z },
  [FLOWER_SHOP]: { create: createFlowerShop, z: SHOP.z, isShop: true },
};

/** Low boxes with flowers along the pavement. */
export function createFlowerBoxes(width = PLOT_WIDTH) {
  const boxes = new THREE.Group();
  const z = -EDGE.depth / 2;
  addBlock(boxes, WOOD, [width, EDGE.box, EDGE.depth], [0, EDGE.box / 2, z]);
  addBlock(boxes, LEAVES, [width - 0.2, 0.2, EDGE.depth - 0.16], [0, EDGE.box + 0.06, z]);
  const count = Math.round((width / PLOT_WIDTH) * 20);
  for (let index = 0; index < count; index += 1) {
    const x = ((index + 0.5) / count - 0.5) * (width - 0.4);
    const color = FLOWER_COLORS[index % FLOWER_COLORS.length];
    addBlock(boxes, color, [0.2, 0.18, 0.2], [x, EDGE.box + 0.22, z + (index % 2 === 0 ? 0.1 : -0.1)]);
  }
  return boxes;
}

function createFrontGarden(random) {
  const garden = new THREE.Group();
  addBlock(garden, LEAVES, [PLOT_WIDTH, EDGE.hedge, EDGE.depth], [0, EDGE.hedge / 2, -EDGE.depth / 2]);
  for (const x of [-6.6, 6.6]) {
    const bush = createBush(random);
    bush.position.set(x, 0, HOME.z + 0.9);
    garden.add(bush);
  }
  return garden;
}

/**
 * `kind` is one of TOWN_BUILDINGS in src/town.js. The pavement is at z = 0, and everything
 * is behind it. Returns the `building`, which faces +z, and the low `edge` along the
 * pavement, which needs no fading. The blocks are not merged yet.
 */
export function createTownBuilding(kind, random) {
  const { create, z, isShop = false } = KINDS[kind];
  const model = create();
  model.position.z = z;
  const building = new THREE.Group();
  building.name = kind;
  building.add(model);
  return { building, edge: isShop ? createFlowerBoxes() : createFrontGarden(random) };
}
