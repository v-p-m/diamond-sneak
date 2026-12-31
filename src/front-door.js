// The front door. The player opens it from the yard and walks in, and it shuts
// behind them. It opens again when all the diamonds are found, and walking out
// through it finishes the house.

import * as THREE from 'three';
import { playSound } from './audio.js';
import { addBlock, createArrow, mergeBlocks } from './blocks.js';
import { createHighlight } from './highlight.js';
import { CAP_COLOR, WALL_HEIGHT } from './walls.js';

const WHITE = 0xffffff;
const RED = 0xff5d5d;
const GLASS = 0xbfeaff;
const GOLD = 0xffd43b;
const GREEN = 0x58d64a;

/** The gap in the wall. */
export const DOORWAY = { width: 1.5, height: 2.25 };
const POST = 0.12;
const LEAF = { width: DOORWAY.width - POST * 2, height: DOORWAY.height - POST, depth: 0.14 };
const FRAME_DEPTH = 0.36;
const WALL_DEPTH = 0.3;
// What the closed door fills, with its handles.
const DEPTH = 0.52;
// Into the house, so that it never hits a player who opens it from the yard.
const OPEN_ANGLE = 1.75;
const OPEN_RATE = 6;

// The door can shut without touching a player who is this far from it.
const INSIDE_DISTANCE = 1.6;
// Out of the doorway, on the step.
const OUTSIDE_DISTANCE = 0.65;

const ARROW = { inside: 0.6, outside: 0.75, height: 2.35 };

/** The model faces the house, which is +z before it is turned. */
function createDoorModel(wallColor) {
  const frame = new THREE.Group();
  for (const side of [-1, 1]) {
    addBlock(frame, WHITE, [POST, DOORWAY.height, FRAME_DEPTH], [
      side * (DOORWAY.width / 2 - POST / 2),
      DOORWAY.height / 2,
      0,
    ]);
  }
  addBlock(frame, WHITE, [LEAF.width, POST, FRAME_DEPTH], [0, DOORWAY.height - POST / 2, 0]);
  // The wall goes on above the door.
  const above = WALL_HEIGHT - DOORWAY.height;
  addBlock(frame, wallColor, [DOORWAY.width, above, WALL_DEPTH], [0, DOORWAY.height + above / 2, 0]);
  addBlock(frame, CAP_COLOR, [DOORWAY.width, 0.1, WALL_DEPTH + 0.08], [0, WALL_HEIGHT + 0.05, 0]);
  // Between the floor of the house and the lawn.
  addBlock(frame, WHITE, [LEAF.width, 0.06, FRAME_DEPTH], [0, -0.02, 0]);

  // The leaf turns around its edge.
  const leaf = new THREE.Group();
  leaf.position.x = LEAF.width / 2;
  const middle = -LEAF.width / 2;
  addBlock(leaf, RED, [LEAF.width, LEAF.height, LEAF.depth], [middle, LEAF.height / 2 + 0.01, 0]);
  addBlock(leaf, GLASS, [0.7, 0.45, LEAF.depth + 0.03], [middle, 1.55, 0]);
  addBlock(leaf, GOLD, [0.12, 0.12, LEAF.depth + 0.2], [middle * 2 + 0.15, 1, 0]);

  const object = new THREE.Group();
  object.add(mergeBlocks(frame), mergeBlocks(leaf));
  return { object, leaf };
}

/**
 * `exit` is the place of the door in the +z wall, from src/levels.js. The player
 * cannot climb higher than `ceiling` there. `isOpen` in the returned `solid` tells
 * src/vision.js when the door does not block the view.
 */
export function createFrontDoor(exit, { wallColor, ceiling }) {
  const { object, leaf } = createDoorModel(wallColor);
  object.position.set(exit.x, 0, exit.z);
  object.rotation.y = Math.PI;

  const half = DOORWAY.width / 2;
  const bounds = new THREE.Box3(
    new THREE.Vector3(exit.x - half, 0, exit.z - DEPTH / 2),
    new THREE.Vector3(exit.x + half, WALL_HEIGHT, exit.z + DEPTH / 2),
  );
  const closedBox = bounds.clone();
  closedBox.max.y = ceiling;
  const materials = [];
  object.traverse(({ material }) => material && materials.push(material));
  const solid = { object, materials, bounds, box: closedBox.clone(), isOpen: false };

  // A jump in the doorway stops here, also when the door is open.
  const lintelBox = new THREE.Box3(
    new THREE.Vector3(exit.x - half, DOORWAY.height, exit.z - WALL_DEPTH / 2),
    new THREE.Vector3(exit.x + half, ceiling, exit.z + WALL_DEPTH / 2),
  );
  const lintel = { box: lintelBox, bounds: lintelBox.clone(), materials: [] };

  const mat = new THREE.Mesh(
    new THREE.PlaneGeometry(1.4, 0.8),
    new THREE.MeshLambertMaterial({ color: GREEN }),
  );
  mat.rotation.x = -Math.PI / 2;
  mat.position.set(exit.x, 0.02, exit.z - 0.75);
  mat.receiveShadow = true;

  const arrow = createArrow(GREEN);
  arrow.position.x = exit.x;
  const highlight = createHighlight(leaf, bounds, 'door');
  let highlighted = false;
  let time = 0;

  function setOpen(open) {
    solid.isOpen = open;
    // An empty box never overlaps the player.
    if (open) solid.box.makeEmpty();
    else solid.box.copy(closedBox);
  }

  return {
    solid,
    lintel,
    bounds,
    parts: [mat, arrow, highlight.icon],
    setHighlighted(next) {
      highlighted = next;
      highlight.setActive(next);
    },
    get isOpen() {
      return solid.isOpen;
    },

    /** Shut at once, for a new try. */
    reset() {
      setOpen(false);
      leaf.rotation.y = 0;
      arrow.visible = false;
      highlighted = false;
      highlight.reset();
    },
    open({ silent = false } = {}) {
      setOpen(true);
      if (!silent) playSound('unlock');
    },
    close() {
      setOpen(false);
      playSound('doorClose');
    },

    /**
     * Point at the door from the 'outside' or the 'inside', or not at all with null.
     * The arrow makes way for the sign of the highlight.
     */
    setArrow(side) {
      arrow.visible = side !== null && !highlighted;
      if (side) arrow.position.z = exit.z + (side === 'outside' ? ARROW.outside : -ARROW.inside);
    },

    /** Whether the player has walked in, far enough for the door to shut. */
    isInside: ({ x, z }) => z < exit.z && Math.hypot(x - exit.x, z - exit.z) > INSIDE_DISTANCE,
    /** Whether the player has walked out. */
    isOutside: ({ z }) => z > exit.z + OUTSIDE_DISTANCE,

    animate(delta) {
      time += delta;
      arrow.position.y = ARROW.height + Math.abs(Math.sin(time * 4)) * 0.3;
      arrow.rotation.y = time * 2;
      highlight.animate(delta);
      const goal = solid.isOpen ? OPEN_ANGLE : 0;
      leaf.rotation.y += (goal - leaf.rotation.y) * (1 - Math.exp(-OPEN_RATE * delta));
    },
  };
}

/**
 * The walls of a house with a gap for the front door. The wall that `exit` stands
 * in becomes two. Returns the `walls`, and the pieces beside the door as `front`.
 */
export function cutDoorway(walls, exit) {
  const [left, right] = [exit.x - DOORWAY.width / 2, exit.x + DOORWAY.width / 2];
  const front = [];
  const cut = walls.flatMap((wall) => {
    const [start, end] = [wall.x - wall.w / 2, wall.x + wall.w / 2];
    const hasDoor = Math.abs(wall.z - exit.z) < wall.d / 2 && start < right && end > left;
    if (!hasDoor) return [wall];
    const pieces = [[start, left], [right, end]]
      .filter(([from, to]) => to - from > 1e-6)
      .map(([from, to]) => ({ ...wall, x: (from + to) / 2, w: to - from }));
    front.push(...pieces);
    return pieces;
  });
  return { walls: cut, front };
}
