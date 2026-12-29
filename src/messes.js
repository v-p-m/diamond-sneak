// Things the player can mess up once: a juice pitcher and a stack of books.

import * as THREE from 'three';
import { playSound } from './audio.js';
import { addBlock } from './blocks.js';

const JUICE = 0xff9f1c;
const BOOK_COLORS = [0xff5d5d, 0x4dabf7, 0xffd43b, 0x58d64a, 0x9b7bff];
const POP_RATE = 5;

function addCylinder(parent, color, [top, bottom, height], y) {
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(top, bottom, height, 10),
    new THREE.MeshLambertMaterial({ color }),
  );
  mesh.position.y = y;
  mesh.castShadow = true;
  parent.add(mesh);
}

function createPitcher() {
  const pitcher = new THREE.Group();
  addCylinder(pitcher, 0xe8fbff, [0.15, 0.19, 0.12], 0.06);
  addCylinder(pitcher, JUICE, [0.15, 0.18, 0.24], 0.24);
  addCylinder(pitcher, 0xe8fbff, [0.17, 0.15, 0.08], 0.4);
  addBlock(pitcher, 0xe8fbff, [0.06, 0.26, 0.06], [0.27, 0.24, 0]);
  addBlock(pitcher, 0xe8fbff, [0.14, 0.05, 0.06], [0.21, 0.35, 0]);
  addBlock(pitcher, 0xe8fbff, [0.14, 0.05, 0.06], [0.21, 0.13, 0]);
  return pitcher;
}

function createSpilledJuice() {
  const spill = new THREE.Group();
  const material = new THREE.MeshLambertMaterial({ color: JUICE });
  // Overlapping circles make one splat. Height steps avoid flickering.
  const circles = [[0, 0, 0.55], [0.5, 0.15, 0.3], [-0.45, 0.25, 0.32], [0.1, 0.5, 0.26], [-0.2, -0.45, 0.24], [0.75, -0.25, 0.1]];
  circles.forEach(([x, z, radius], index) => {
    const circle = new THREE.Mesh(new THREE.CircleGeometry(radius, 20), material);
    circle.rotation.x = -Math.PI / 2;
    circle.position.set(x, 0.03 + index * 0.002, z);
    circle.receiveShadow = true;
    spill.add(circle);
  });
  const pitcher = createPitcher();
  pitcher.rotation.set(0, 0.6, Math.PI / 2);
  pitcher.position.set(0.1, 0.2, 0);
  spill.add(pitcher);
  return spill;
}

function addBook(parent, color, [x, y, z], angle) {
  const book = new THREE.Group();
  addBlock(book, color, [0.46, 0.1, 0.34], [0, 0, 0]);
  // White pages show on the three open sides.
  addBlock(book, 0xffffff, [0.44, 0.06, 0.36], [0.02, 0, 0]);
  book.position.set(x, y, z);
  book.rotation.y = angle;
  parent.add(book);
}

function createBookStack() {
  const stack = new THREE.Group();
  BOOK_COLORS.forEach((color, index) => {
    addBook(stack, color, [0, 0.05 + index * 0.1, 0], Math.sin(index * 2) * 0.25);
  });
  return stack;
}

function createScatteredBooks() {
  const books = new THREE.Group();
  const places = [[-0.5, 0.07, 0.1, 0.5], [0.45, 0.07, 0.25, -0.7], [0.05, 0.07, -0.3, 1.9], [0, 0.07, 0.5, 2.6], [0.25, 0.17, 0.1, 0.2]];
  places.forEach(([x, y, z, angle], index) => addBook(books, BOOK_COLORS[index], [x, y, z], angle));
  return books;
}

// Each kind also has a sound with the same name in src/audio.js.
const KINDS = {
  juice: { createTidy: createPitcher, createMessy: createSpilledJuice },
  books: { createTidy: createBookStack, createMessy: createScatteredBooks },
};

/**
 * `y` is the height of the table top. `spill` is the place on the floor where
 * the mess lands, and where the homeowner comes to clean it up.
 */
export function createMess({ type, x, y, z, spill }) {
  const tidy = KINDS[type].createTidy();
  tidy.position.set(x, y, z);
  const messy = KINDS[type].createMessy();
  messy.position.set(spill.x, 0, spill.z);
  const group = new THREE.Group();
  group.add(tidy, messy);

  const bounds = new THREE.Box3().setFromObject(tidy);
  const box = bounds.clone();
  let used = false;
  let cleaned = false;
  let pop = 0;

  return {
    group,
    bounds,
    /** Stops the player while the object stands. The camera never fades it. */
    solid: { box, bounds, materials: [] },
    spill,
    get used() {
      return used;
    },
    /** True from the moment of the mess until it has been cleaned up. */
    get needsCleaning() {
      return used && !cleaned;
    },

    reset() {
      used = false;
      cleaned = false;
      tidy.visible = true;
      messy.visible = false;
      box.copy(bounds);
    },

    makeMess() {
      used = true;
      pop = 0;
      tidy.visible = false;
      messy.visible = true;
      messy.scale.setScalar(0.2);
      // An empty box never overlaps the player.
      box.makeEmpty();
      playSound(type);
    },

    /** Shrink the mess as cleaning goes on. `progress` runs from 0 to 1. */
    clean(progress) {
      pop = 1;
      messy.scale.setScalar(1 - 0.7 * progress);
      if (progress < 1) return;
      cleaned = true;
      messy.visible = false;
    },

    animate(delta) {
      if (!used || pop === 1) return;
      pop = Math.min(pop + delta * POP_RATE, 1);
      messy.scale.setScalar(0.2 + 0.8 * pop);
    },
  };
}
