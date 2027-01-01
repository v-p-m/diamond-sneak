// What the places of src/town-places.js and src/home.js are built from: the edges of their
// lot, their solids, and a room that is open towards the street.

import * as THREE from 'three';
import { addBlock } from './blocks.js';
import { addWindow, GLASS } from './street-house.js';
import { PLOT_WIDTH } from './town.js';
import { createObstacle } from './yard.js';

const WHITE = 0xffffff;
const WOOD = 0xc98a4b;
const LEAVES = 0x3fae49;

/** Half the width of a lot. */
export const HALF = PLOT_WIDTH / 2;
/** From the pavement to the back of the hedge behind a place. */
export const DEPTH = 11.6;
export const HEDGE = { height: 0.7, depth: 0.6 };
// Wide enough to get past a car that is parked in front of it.
const ENTRANCE = 5.2;

/** A solid as high as `height`, which the player can jump on. */
export function createStep(minX, maxX, minZ, maxZ, height) {
  const step = createObstacle(minX, maxX, minZ, maxZ);
  step.box.max.y = height;
  return step;
}

/**
 * A place is built with its entrance at z = 0 and everything behind it. `scenery` is low
 * and never fades, and each of the `parts` fades on its own,
 * to `faded` in its user data, if any.
 */
export function createPlace() {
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
export const getFrontEdges = () => [[-HALF, -ENTRANCE / 2], [ENTRANCE / 2, HALF]];

/**
 * A room as wide as 2 * `half`, from the wall at `back` to the one at `front`, with a
 * doorway in the middle. The front is open above a low wall, so that the inside is seen
 * from the street. Returns the `facade` and the `rear` wall, which fade on their own.
 */
export function addRoom({ addPart, addSolid }, { half, front, back, height, wall, door, color, trim }) {
  const middle = (front + back) / 2;
  const depth = front - back;

  const facade = addPart();
  for (const side of [-1, 1]) {
    const width = half - door / 2;
    addBlock(facade, trim, [width, 0.9, wall], [side * (half - width / 2), 0.45, front]);
    addBlock(facade, WOOD, [width, 0.1, 0.4], [side * (half - width / 2), 0.95, front]);
    for (const x of [door / 2, half]) addBlock(facade, WHITE, [0.2, height, 0.24], [side * x, height / 2, front]);
    addSolid(...(side < 0 ? [-HALF, -door / 2] : [door / 2, HALF]), front - wall / 2, front + wall / 2);
  }
  addBlock(facade, color, [half * 2 + wall, 0.5, wall], [0, height - 0.25, front]);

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
  addBlock(rear, trim, [half * 2 - wall, 0.9, 0.04], [0, 0.45, back + wall / 2 + 0.02]);
  return { facade, rear };
}
