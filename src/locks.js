// A golden key, and the locked door that it opens. The homeowner has a key too,
// and can follow the player through the door.

import * as THREE from 'three';
import { playSound } from './audio.js';
import { addBlock, mergeBlocks } from './blocks.js';
import { createHighlight } from './highlight.js';
import { createGlowTexture } from './textures.js';

const GOLD = 0xffc21a;
const DOOR_COLOR = 0x9b7bff;
const PANEL_COLOR = 0xc3adff;
const WHITE = 0xffffff;

// The doorway in the wall is DOOR_WIDTH wide, and as high as the wall.
const DOOR_WIDTH = 1.5;
const POST = 0.1;
const LEAF = { width: DOOR_WIDTH - POST * 2, height: 2.2, depth: 0.14 };
const LINTEL_HEIGHT = 0.4;
const OPEN_ANGLE = 1.75;
const OPEN_RATE = 6;

const KEY_HEIGHT = 0.85;
const PICKUP_DISTANCE = 0.75;
const POP_SECONDS = 0.35;

/** The door faces +z and swings open towards -z. `leaf` is the moving part. */
export function createLockedDoorModel({ x, z, turn = 0 }) {
  const object = new THREE.Group();
  const frame = new THREE.Group();
  for (const side of [-1, 1]) {
    const postX = side * (DOOR_WIDTH / 2 - POST / 2);
    addBlock(frame, WHITE, [POST, LEAF.height, 0.36], [postX, LEAF.height / 2, 0]);
  }
  addBlock(frame, WHITE, [DOOR_WIDTH, LINTEL_HEIGHT, 0.36], [0, LEAF.height + LINTEL_HEIGHT / 2, 0]);

  // The leaf turns around its left edge.
  const leaf = new THREE.Group();
  leaf.position.x = -LEAF.width / 2;
  const middle = LEAF.width / 2;
  addBlock(leaf, DOOR_COLOR, [LEAF.width, LEAF.height, LEAF.depth], [middle, LEAF.height / 2, 0]);
  for (const y of [0.55, 1.75]) {
    addBlock(leaf, PANEL_COLOR, [LEAF.width - 0.4, 0.55, LEAF.depth + 0.04], [middle, y, 0]);
  }
  // A big padlock with a keyhole on both sides.
  addBlock(leaf, GOLD, [0.42, 0.36, LEAF.depth + 0.14], [middle, 1.1, 0]);
  addBlock(leaf, 0x5b4257, [0.09, 0.18, LEAF.depth + 0.16], [middle, 1.1, 0]);
  object.add(mergeBlocks(frame), mergeBlocks(leaf));
  object.position.set(x, 0, z);
  object.rotation.y = (turn * Math.PI) / 2;
  return { object, leaf };
}

function createKeyModel() {
  const key = new THREE.Group();
  const bow = new THREE.Mesh(
    new THREE.TorusGeometry(0.17, 0.06, 8, 16),
    new THREE.MeshLambertMaterial({ color: GOLD }),
  );
  bow.position.y = 0.26;
  bow.castShadow = true;
  key.add(bow);
  addBlock(key, GOLD, [0.09, 0.5, 0.09], [0, -0.14, 0]);
  addBlock(key, GOLD, [0.17, 0.08, 0.09], [0.12, -0.33, 0]);
  addBlock(key, GOLD, [0.13, 0.08, 0.09], [0.1, -0.18, 0]);
  // Glow a little, so the key stands out in the shade.
  key.traverse((part) => part.material?.emissive.set(GOLD).multiplyScalar(0.45));
  return key;
}

/**
 * `spot` is the place of the key on the floor. `solid` is the closed door from
 * src/house.js, and `leaf` its moving part.
 */
export function createLock({ spot, solid, leaf }) {
  const { object, bounds, box } = solid;
  const closedBox = box.clone();
  const highlight = createHighlight(object, bounds, 'unlock');

  const key = createKeyModel();
  key.position.set(spot.x, KEY_HEIGHT, spot.z);
  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: createGlowTexture(), color: GOLD, opacity: 0.6, depthWrite: false }),
  );
  halo.scale.setScalar(1.5);
  halo.renderOrder = -1;
  key.add(halo);

  let hasKey = false;
  let pop = 0;
  let time = 0;

  function drawKey() {
    key.visible = pop < 1;
    key.position.y = KEY_HEIGHT + Math.sin(time * 2.5) * 0.08 + pop * 1.2;
    key.rotation.y = time * 2 + pop * 6;
    key.scale.setScalar(Math.max((1 + pop * 2) * (1 - pop), 0.001));
  }

  return {
    bounds,
    parts: [key, highlight.icon],
    setHighlighted: highlight.setActive,
    get hasKey() {
      return hasKey;
    },
    get isOpen() {
      return solid.isOpen;
    },

    reset() {
      hasKey = false;
      pop = 0;
      solid.isOpen = false;
      box.copy(closedBox);
      leaf.rotation.y = 0;
      highlight.reset();
      drawKey();
    },

    /** Take the key by walking to it. */
    collectNear({ x, z }) {
      if (hasKey || Math.hypot(x - spot.x, z - spot.z) > PICKUP_DISTANCE) return;
      hasKey = true;
      playSound('key');
    },

    unlock() {
      solid.isOpen = true;
      // An empty box never overlaps the player.
      box.makeEmpty();
      playSound('unlock');
    },

    animate(delta) {
      time += delta;
      highlight.animate(delta);
      if (hasKey) pop = Math.min(pop + delta / POP_SECONDS, 1);
      drawKey();
      const goal = solid.isOpen ? OPEN_ANGLE : 0;
      leaf.rotation.y += (goal - leaf.rotation.y) * (1 - Math.exp(-OPEN_RATE * delta));
    },
  };
}
