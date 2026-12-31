// Block models for the furniture. Every model stands on y = 0, is centred on
// x and z, and has its front towards +z. `peek` in the user data is where the eyes
// of a hidden player show.

import * as THREE from 'three';
import { addBlock, mergeBlocks } from './blocks.js';

const WOOD = 0xc98a4b;
const DARK_WOOD = 0x9c6233;
const GOLD = 0xffd43b;
const WHITE = 0xffffff;

function createWardrobe() {
  const model = new THREE.Group();
  addBlock(model, WOOD, [1.6, 2.1, 0.8], [0, 1.05, 0]);
  addBlock(model, DARK_WOOD, [1.7, 0.12, 0.9], [0, 2.16, 0]);
  for (const side of [-1, 1]) {
    addBlock(model, 0x63d2c6, [0.72, 1.8, 0.06], [side * 0.38, 1.08, 0.41]);
    addBlock(model, GOLD, [0.08, 0.2, 0.06], [side * 0.1, 1.08, 0.46]);
  }
  // Between the doors, above the handles.
  return Object.assign(model, { userData: { peek: [0, 1.6, 0.5] } });
}

function createBed() {
  const model = new THREE.Group();
  for (const x of [-0.8, 0.8]) {
    for (const z of [-1.15, 1.15]) addBlock(model, DARK_WOOD, [0.14, 0.3, 0.14], [x, 0.15, z]);
  }
  addBlock(model, WOOD, [1.8, 0.16, 2.5], [0, 0.32, 0]);
  addBlock(model, WOOD, [1.8, 0.95, 0.1], [0, 0.475, -1.2]);
  addBlock(model, WHITE, [1.7, 0.22, 2.35], [0, 0.5, 0.05]);
  addBlock(model, 0x4dabf7, [1.78, 0.26, 1.6], [0, 0.52, 0.45]);
  addBlock(model, 0xffe066, [1.1, 0.16, 0.5], [0, 0.66, -0.8]);
  // Player stands on the mattress, not level with the headboard.
  return Object.assign(model, { userData: { standHeight: 0.65, peek: [0, 0.8, 0.3] } });
}

function createSofa() {
  const model = new THREE.Group();
  const color = 0xff7a59;
  addBlock(model, color, [2.4, 0.4, 1], [0, 0.2, 0]);
  addBlock(model, color, [2.4, 1.05, 0.25], [0, 0.525, -0.38]);
  for (const side of [-1, 1]) {
    addBlock(model, color, [0.25, 0.68, 1], [side * 1.08, 0.34, 0]);
    addBlock(model, 0xffa38a, [0.9, 0.16, 0.7], [side * 0.47, 0.47, 0.12]);
  }
  return Object.assign(model, { userData: { standHeight: 0.55, peek: [0, 0.75, 0.2] } });
}

function createTable() {
  const model = new THREE.Group();
  addBlock(model, 0x58c4f7, [1.8, 0.12, 1.2], [0, 0.74, 0]);
  for (const x of [-0.78, 0.78]) {
    for (const z of [-0.48, 0.48]) addBlock(model, WHITE, [0.14, 0.68, 0.14], [x, 0.34, z]);
  }
  return model;
}

function createDoor() {
  const model = new THREE.Group();
  addBlock(model, WHITE, [1.5, 2.25, 0.36], [0, 1.125, 0]);
  addBlock(model, 0xff5d5d, [1.2, 2.05, 0.42], [0, 1.025, 0]);
  addBlock(model, 0xbfeaff, [0.7, 0.45, 0.44], [0, 1.55, 0]);
  addBlock(model, GOLD, [0.12, 0.12, 0.52], [0.45, 1, 0]);
  return model;
}

const MODELS = {
  wardrobe: createWardrobe,
  bed: createBed,
  sofa: createSofa,
  table: createTable,
  door: createDoor,
};

/**
 * Build and place one piece. `turn` counts quarter turns to the left, and `floorY`
 * is the height of the floor.
 */
export function createFurniture({ type, x, z, turn = 0, floorY = 0 }) {
  const model = mergeBlocks(MODELS[type]());
  model.position.set(x, floorY, z);
  model.rotation.y = (turn * Math.PI) / 2;
  return model;
}
