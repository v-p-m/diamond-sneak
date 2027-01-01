// Furniture of a bakery with a café. The rules are the same as in src/furniture.js,
// which builds and places these too.

import * as THREE from 'three';
import { addBlock } from './blocks.js';

const WOOD = 0xc98a4b;
const DARK_WOOD = 0x9c6233;
const WHITE = 0xffffff;
const CREAM = 0xfff3d6;
const MINT = 0x63d2c6;
const GOLD = 0xffd43b;
const BRICK = 0xd9694a;
const STEEL = 0xb9c6d8;
const INK = 0x3b2a3a;
const BREAD = [0xd98a3d, 0xe8a552, 0xc9772e];
const ICING = [0xff9ecb, 0xfff0c2, 0x9be3ff, 0xb98af0];

/** Low enough for the clerk to look over. */
function createPastryCounter() {
  const model = new THREE.Group();
  addBlock(model, MINT, [3, 0.95, 0.86], [0, 0.475, 0]);
  addBlock(model, WHITE, [3, 0.1, 0.9], [0, 1, 0]);
  // Shelves with pastries on the side of the customers.
  addBlock(model, CREAM, [2.8, 0.66, 0.04], [0, 0.55, 0.425]);
  for (const [row, y] of [0.27, 0.58].entries()) {
    addBlock(model, WOOD, [2.8, 0.05, 0.14], [0, y, 0.48]);
    for (let index = 0; index < 7; index += 1) {
      const colors = row === 0 ? BREAD : ICING;
      addBlock(model, colors[index % colors.length], [0.24, 0.15, 0.12], [-1.2 + index * 0.4, y + 0.1, 0.49]);
    }
  }
  // A cake and a plate of buns on top.
  addBlock(model, ICING[0], [0.4, 0.2, 0.4], [-0.9, 1.15, 0]);
  addBlock(model, 0xff4d4d, [0.1, 0.08, 0.1], [-0.9, 1.29, 0]);
  addBlock(model, WHITE, [0.8, 0.04, 0.4], [0.8, 1.07, 0]);
  for (const x of [0.58, 0.8, 1.02]) addBlock(model, BREAD[1], [0.18, 0.12, 0.2], [x, 1.15, 0]);
  return Object.assign(model, { userData: { standHeight: 1.05 } });
}

/** A small table with a chair on both sides, and two cups. */
function createCafeTable() {
  const model = new THREE.Group();
  addBlock(model, WHITE, [1, 0.08, 1], [0, 0.72, 0]);
  addBlock(model, DARK_WOOD, [0.14, 0.68, 0.14], [0, 0.34, 0]);
  addBlock(model, DARK_WOOD, [0.56, 0.06, 0.56], [0, 0.03, 0]);
  for (const side of [-1, 1]) {
    addBlock(model, 0xff7a59, [0.46, 0.08, 0.46], [side * 0.78, 0.44, 0]);
    addBlock(model, 0xff7a59, [0.08, 0.5, 0.46], [side * 0.98, 0.72, 0]);
    for (const x of [0.6, 0.96]) {
      for (const z of [-0.18, 0.18]) addBlock(model, WOOD, [0.07, 0.4, 0.07], [side * x, 0.2, z]);
    }
    addBlock(model, ICING[2], [0.14, 0.13, 0.14], [side * 0.32, 0.82, 0.3]);
  }
  return Object.assign(model, { userData: { standHeight: 0.76 } });
}

/** A brick oven with bread in the warm light inside. */
function createOven() {
  const model = new THREE.Group();
  addBlock(model, BRICK, [1.9, 1.9, 1], [0, 0.95, 0]);
  addBlock(model, STEEL, [2, 0.12, 1.1], [0, 1.95, 0]);
  addBlock(model, BRICK, [0.6, 0.35, 0.6], [0, 2.18, -0.1]);
  for (const [x, y] of [[-0.75, 0.25], [0.7, 0.4], [-0.6, 1.75], [0.5, 1.72], [0.8, 1.1], [-0.82, 1]]) {
    addBlock(model, 0xee8a68, [0.26, 0.12, 0.03], [x, y, 0.5]);
  }
  addBlock(model, STEEL, [1.34, 0.84, 0.05], [0, 1.1, 0.5]);
  addBlock(model, 0xffb52e, [1.14, 0.64, 0.05], [0, 1.1, 0.515]);
  addBlock(model, INK, [1.14, 0.05, 0.05], [0, 0.95, 0.53]);
  for (const x of [-0.33, 0, 0.33]) addBlock(model, BREAD[2], [0.26, 0.18, 0.05], [x, 1.06, 0.53]);
  addBlock(model, WHITE, [1, 0.07, 0.07], [0, 0.6, 0.55]);
  return model;
}

/** Trays of bread on wheels. */
function createBreadRack() {
  const model = new THREE.Group();
  for (const x of [-0.78, 0.78]) {
    for (const z of [-0.24, 0.24]) addBlock(model, STEEL, [0.08, 1.9, 0.08], [x, 0.95, z]);
  }
  [0.3, 0.75, 1.2, 1.65].forEach((y, row) => {
    addBlock(model, STEEL, [1.6, 0.05, 0.56], [0, y, 0]);
    for (let index = 0; index < 4; index += 1) {
      addBlock(model, BREAD[(index + row) % BREAD.length], [0.3, 0.18, 0.42], [-0.57 + index * 0.38, y + 0.11, 0]);
    }
  });
  return model;
}

/** To hide in: a tall cupboard with a loaf on each door. */
function createBreadCupboard() {
  const model = new THREE.Group();
  addBlock(model, CREAM, [1.6, 2.05, 0.8], [0, 1.025, 0]);
  addBlock(model, 0xff7a59, [1.7, 0.14, 0.9], [0, 2.1, 0]);
  for (const side of [-1, 1]) {
    addBlock(model, 0xffb86b, [0.72, 1.8, 0.06], [side * 0.38, 1.02, 0.41]);
    addBlock(model, BREAD[2], [0.42, 0.22, 0.04], [side * 0.4, 0.75, 0.45]);
    for (const x of [-0.1, 0, 0.1]) addBlock(model, CREAM, [0.03, 0.16, 0.02], [side * 0.4 + x, 0.75, 0.475]);
    addBlock(model, WHITE, [0.08, 0.2, 0.06], [side * 0.1, 1.1, 0.46]);
  }
  return Object.assign(model, { userData: { peek: [0, 1.55, 0.5] } });
}

/** To hide in: a big wooden box of flour. */
function createFlourBin() {
  const model = new THREE.Group();
  addBlock(model, WOOD, [1.7, 0.85, 1], [0, 0.425, 0]);
  addBlock(model, WHITE, [1.56, 0.12, 0.86], [0, 0.88, 0]);
  for (const y of [0.12, 0.72]) addBlock(model, DARK_WOOD, [1.76, 0.1, 1.06], [0, y, 0]);
  // An ear of wheat on the front.
  addBlock(model, CREAM, [0.6, 0.42, 0.03], [0, 0.42, 0.51]);
  addBlock(model, GOLD, [0.04, 0.34, 0.03], [0, 0.42, 0.53]);
  for (const side of [-1, 1]) {
    for (const y of [0.4, 0.5]) addBlock(model, GOLD, [0.05, 0.13, 0.03], [side * 0.07, y, 0.53]).rotation.z = side * -0.6;
  }
  return Object.assign(model, { userData: { standHeight: 0.9, peek: [0, 1, 0.3] } });
}

export const SHOP_MODELS = {
  pastryCounter: createPastryCounter,
  cafeTable: createCafeTable,
  oven: createOven,
  breadRack: createBreadRack,
  breadCupboard: createBreadCupboard,
  flourBin: createFlourBin,
};
