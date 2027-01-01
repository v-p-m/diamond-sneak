// The simple front of a house, as it is seen from the street. The real house is only
// built when the player goes there. The shapes and the colours are the same as on the
// house buttons in the menu.

import * as THREE from 'three';
import { addBlock } from './blocks.js';

const WHITE = 0xffffff;
const DOOR = 0xff5d5d;
const GOLD = 0xffd43b;
const CHIMNEY = 0xc98a4b;
export const GLASS = { day: 0x9fdcff, night: 0xffdf6b };
const DEPTH = 4;
const STOREY = 2.6;
const ROOF_STEP = 0.42;

/** How far a front reaches to both sides and up, for the camera. */
export const FRONT_SIZE = { width: 10.4, height: 7.6, depth: DEPTH };

/**
 * A roof of shrinking blocks round `x` and `z`. It gets narrower along x, and along z too
 * when `pointed`.
 */
export function addRoof(parent, color, { x, z = -DEPTH / 2, width, depth, bottom, steps, pointed = false }) {
  for (let step = 0; step < steps; step += 1) {
    const share = 1 - step / steps;
    const size = [width * share, ROOF_STEP, pointed ? depth * share : depth];
    addBlock(parent, color, size, [x, bottom + (step + 0.5) * ROOF_STEP, z]);
  }
}

/** Its middle is at `x` and `y`, on a wall at z = 0. */
export function addWindow(parent, glass, x, y) {
  addBlock(parent, WHITE, [1.3, 1.2, 0.1], [x, y, 0.02]);
  addBlock(parent, glass, [1.06, 0.96, 0.1], [x, y, 0.05]);
  addBlock(parent, WHITE, [0.08, 0.96, 0.1], [x, y, 0.07]);
  addBlock(parent, WHITE, [1.06, 0.08, 0.1], [x, y, 0.07]);
}

/** In the middle of a wall at z = 0. */
export function addDoor(parent, color = DOOR) {
  addBlock(parent, WHITE, [1.5, 2.25, 0.12], [0, 1.12, 0.02]);
  addBlock(parent, color, [1.26, 2.1, 0.12], [0, 1.06, 0.06]);
  addBlock(parent, GLASS.day, [0.7, 0.45, 0.12], [0, 1.55, 0.08]);
  addBlock(parent, GOLD, [0.12, 0.12, 0.2], [0.45, 1, 0.1]);
}

/**
 * `level` is a house from src/levels.js. The front is at z = 0 with the door in the
 * middle, and faces +z. The blocks are not merged yet.
 */
export function createStreetHouse({ difficulty, wallColor, homeowner, night, upstairs }) {
  const house = new THREE.Group();
  const roof = homeowner.hat;
  const glass = night ? GLASS.night : GLASS.day;
  const isVilla = difficulty === 3;
  const storeys = difficulty === 2 || upstairs ? 2 : 1;
  const width = isVilla ? 6 : 7.4;
  const height = storeys * STOREY + 0.3;

  addBlock(house, wallColor, [width, height, DEPTH], [0, height / 2, -DEPTH / 2]);
  addDoor(house);
  const sides = isVilla ? [-1.9, 1.9] : [-2.3, 2.3];
  for (const x of sides) addWindow(house, glass, x, 1.5);
  if (storeys === 2) for (const x of [sides[0], 0, sides[1]]) addWindow(house, glass, x, 1.5 + STOREY);
  addBlock(house, CHIMNEY, [0.7, 1.6, 0.7], [width / 4, height + 0.9, -DEPTH / 2 - 0.6]);
  addRoof(house, roof, { x: 0, width: width + 0.8, depth: DEPTH + 0.6, bottom: height, steps: 4 });

  if (isVilla) {
    const tower = height + 0.9;
    for (const side of [-1, 1]) {
      const x = side * (width / 2 + 0.9);
      addBlock(house, wallColor, [2.2, tower, DEPTH + 0.2], [x, tower / 2, -DEPTH / 2]);
      const windows = new THREE.Group();
      windows.position.z = 0.1;
      for (let y = 1.5; y + 0.6 < tower; y += 1.75) addWindow(windows, glass, x, y);
      house.add(windows);
      addRoof(house, roof, { x, width: 2.7, depth: DEPTH + 0.6, bottom: tower, steps: 4, pointed: true });
    }
  }
  return house;
}
