// Things the player can mess up once: a juice pitcher, a stack of books and a
// bag of flour.

import * as THREE from 'three';
import { playSound } from './audio.js';
import { addBlock, mergeBlocks } from './blocks.js';
import { createHighlight } from './highlight.js';

const JUICE = 0xff9f1c;
const WHITE = 0xffffff;
const BOOK_COLORS = [0xff5d5d, 0x4dabf7, 0xffd43b, 0x58d64a, 0x9b7bff];
const POP_RATE = 5;

function addCylinder(parent, color, [top, bottom, height], y) {
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(top, bottom, height, 10),
    new THREE.MeshLambertMaterial({ color }),
  );
  mesh.position.y = y;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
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

/** A puddle outline with soft round lobes, `radius` metres on average. */
function createPuddleShape(radius) {
  const outline = Array.from({ length: 60 }, (_, index) => {
    const angle = (index / 60) * Math.PI * 2;
    const reach = radius * (1 + 0.15 * Math.sin(angle * 5) + 0.09 * Math.sin(angle * 3 + 1));
    return new THREE.Vector2(Math.cos(angle) * reach, Math.sin(angle) * reach);
  });
  return new THREE.Shape(outline);
}

function addOrangeSlice(parent, [x, y, z], [tiltX, tiltZ]) {
  const slice = new THREE.Group();
  addCylinder(slice, 0xff8c1a, [0.13, 0.13, 0.035], 0);
  addCylinder(slice, 0xfff0c2, [0.115, 0.115, 0.039], 0);
  for (let index = 0; index < 6; index += 1) {
    const segment = new THREE.Mesh(
      new THREE.CylinderGeometry(0.1, 0.1, 0.043, 4, 1, false, (index / 6) * Math.PI * 2 + 0.1, 0.85),
      new THREE.MeshLambertMaterial({ color: JUICE }),
    );
    slice.add(segment);
  }
  slice.position.set(x, y, z);
  slice.rotation.set(tiltX, 0, tiltZ);
  parent.add(slice);
}

function createSpilledJuice() {
  const spill = new THREE.Group();
  const material = new THREE.MeshPhongMaterial({
    color: JUICE,
    emissive: 0x552200,
    specular: 0xffffff,
    shininess: 80,
  });
  // Low enough to stay under the light that shows what the homeowner sees.
  const puddle = new THREE.Mesh(
    new THREE.ExtrudeGeometry(createPuddleShape(0.62), {
      depth: 0.005,
      bevelThickness: 0.015,
      bevelSize: 0.03,
      bevelSegments: 3,
    }),
    material,
  );
  puddle.rotation.x = -Math.PI / 2;
  puddle.position.y = 0.02;
  puddle.receiveShadow = true;
  spill.add(puddle);

  // Round drops that splashed out of the puddle.
  for (const [x, z, radius] of [[0.92, 0.2, 0.1], [0.8, -0.5, 0.07], [-0.9, -0.25, 0.09], [-0.7, 0.6, 0.11], [0.3, 0.92, 0.08], [-0.15, -0.95, 0.07]]) {
    const drop = new THREE.Mesh(new THREE.SphereGeometry(radius, 12, 8), material);
    drop.scale.y = 0.45;
    drop.position.set(x, 0.02, z);
    drop.castShadow = true;
    spill.add(drop);
  }

  const pitcher = createPitcher();
  pitcher.rotation.set(0, 0.6, Math.PI / 2);
  pitcher.position.set(0.15, 0.2, 0);
  spill.add(pitcher);
  addOrangeSlice(spill, [-0.45, 0.06, 0.3], [0.15, 0.1]);
  addOrangeSlice(spill, [0.35, 0.14, 0.42], [1.1, 0.5]);
  for (const [x, z, angle] of [[-0.42, -0.2, 0.4], [-0.2, 0.52, 1.1], [0.4, -0.38, 0.8]]) {
    addBlock(spill, 0xd6f5ff, [0.13, 0.13, 0.13], [x, 0.09, z]).rotation.set(0.15, angle, 0.1);
  }
  return spill;
}

function addBook(parent, color, [x, y, z], angle) {
  const book = new THREE.Group();
  addBlock(book, color, [0.46, 0.1, 0.34], [0, 0, 0]);
  // White pages show on the three open sides.
  addBlock(book, WHITE, [0.44, 0.06, 0.36], [0.02, 0, 0]);
  book.position.set(x, y, z);
  book.rotation.y = angle;
  parent.add(book);
  return book;
}

function createBookStack() {
  const stack = new THREE.Group();
  BOOK_COLORS.forEach((color, index) => {
    addBook(stack, color, [0, 0.05 + index * 0.1, 0], Math.sin(index * 2) * 0.25);
  });
  return stack;
}

/** A book lying open, or standing like a tent when `tent` is true. */
function addOpenBook(parent, color, [x, y, z], turn, tent = false) {
  const book = new THREE.Group();
  for (const side of [-1, 1]) {
    // Each half turns around the spine in the middle.
    const half = new THREE.Group();
    addBlock(half, color, [0.36, 0.03, 0.46], [side * 0.18, 0, 0]);
    addBlock(half, 0xfffdf2, [0.32, 0.05, 0.42], [side * 0.17, tent ? -0.03 : 0.035, 0]);
    if (!tent) {
      for (const line of [-0.12, -0.04, 0.04]) {
        addBlock(half, 0x9fb0c9, [0.22, 0.004, 0.025], [side * 0.17, 0.062, line]);
      }
    }
    half.rotation.z = side * (tent ? -0.95 : 0.14);
    book.add(half);
  }
  book.position.set(x, y, z);
  book.rotation.y = turn;
  parent.add(book);
}

function createScatteredBooks() {
  const books = new THREE.Group();
  const [red, blue, yellow, green, purple] = BOOK_COLORS;
  addOpenBook(books, red, [-0.45, 0.03, 0.25], 0.5);
  addOpenBook(books, yellow, [0.55, 0.32, -0.1], -0.6, true);
  addBook(books, blue, [0.1, 0.07, 0.6], 2.6);
  addBook(books, green, [0, 0.07, -0.45], 1.9);
  // The last one leans on the green one.
  addBook(books, purple, [-0.22, 0.17, -0.42], 0.3).rotation.z = 0.35;
  for (const [x, z, angle] of [[0.62, 0.5, 0.4], [-0.75, -0.3, 1.2], [0.4, -0.75, 2.1]]) {
    addBlock(books, WHITE, [0.24, 0.01, 0.32], [x, 0.035, z]).rotation.set(0.04, angle, 0.05);
  }
  return books;
}

function createFlourBag() {
  const bag = new THREE.Group();
  addBlock(bag, 0xfff3d6, [0.42, 0.44, 0.3], [0, 0.22, 0]);
  addBlock(bag, 0xfff3d6, [0.34, 0.1, 0.2], [0, 0.49, 0]);
  addBlock(bag, 0xff7a59, [0.43, 0.08, 0.31], [0, 0.34, 0]);
  // An ear of wheat.
  addBlock(bag, JUICE, [0.05, 0.18, 0.02], [0, 0.17, 0.155]);
  for (const side of [-1, 1]) addBlock(bag, JUICE, [0.05, 0.1, 0.02], [side * 0.06, 0.2, 0.155]).rotation.z = side * -0.6;
  return bag;
}

/** A soft white heap, with the bag on its side and a rolling pin. */
function createSpilledFlour() {
  const spill = new THREE.Group();
  const powder = new THREE.Mesh(
    new THREE.ExtrudeGeometry(createPuddleShape(0.66), { depth: 0.01, bevelThickness: 0.015, bevelSize: 0.04, bevelSegments: 2 }),
    new THREE.MeshLambertMaterial({ color: 0xfffdf5 }),
  );
  powder.rotation.x = -Math.PI / 2;
  powder.position.y = 0.015;
  powder.receiveShadow = true;
  spill.add(powder);
  for (const [x, z, radius] of [[-0.15, 0.1, 0.34], [0.25, -0.15, 0.22], [0.85, 0.35, 0.1], [-0.85, -0.3, 0.12], [-0.3, 0.85, 0.09]]) {
    const heap = new THREE.Mesh(new THREE.SphereGeometry(radius, 12, 8), new THREE.MeshLambertMaterial({ color: WHITE }));
    heap.scale.y = 0.5;
    heap.position.set(x, 0.02, z);
    heap.castShadow = true;
    spill.add(heap);
  }
  const bag = createFlourBag();
  bag.rotation.set(0, -0.5, Math.PI / 2);
  bag.position.set(0.6, 0.22, 0.05);
  spill.add(bag);
  const pin = new THREE.Group();
  addBlock(pin, 0xc98a4b, [0.5, 0.13, 0.13], [0, 0, 0]);
  addBlock(pin, 0xff5d5d, [0.74, 0.06, 0.06], [0, 0, 0]);
  pin.position.set(-0.35, 0.1, -0.5);
  pin.rotation.y = 0.5;
  spill.add(pin);
  return spill;
}

// Each kind also has a sound with the same name in src/audio.js.
const KINDS = {
  juice: { createTidy: createPitcher, createMessy: createSpilledJuice },
  books: { createTidy: createBookStack, createMessy: createScatteredBooks },
  flour: { createTidy: createFlourBag, createMessy: createSpilledFlour },
};

/**
 * `y` is the height of the table top above the floor at `floorY`. `spill` is the place on the floor where
 * the mess lands, and where the homeowner comes to clean it up.
 */
export function createMess({ type, x, y, z, spill, floorY = 0 }) {
  const tidy = mergeBlocks(KINDS[type].createTidy());
  tidy.position.set(x, floorY + y, z);
  const messy = mergeBlocks(KINDS[type].createMessy());
  messy.position.set(spill.x, floorY, spill.z);
  const bounds = new THREE.Box3().setFromObject(tidy);
  const highlight = createHighlight(tidy, bounds, 'mess');
  const group = new THREE.Group();
  group.add(tidy, messy, highlight.icon);
  const box = bounds.clone();
  let used = false;
  let cleaned = false;
  let pop = 0;

  return {
    group,
    bounds,
    /** Stops the player while the object stands. The camera never fades it. */
    solid: { box, bounds, materials: [] },
    spill: floorY === 0 ? spill : { ...spill, y: floorY },
    setHighlighted: highlight.setActive,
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
      highlight.reset();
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
      highlight.animate(delta);
      if (!used || pop === 1) return;
      pop = Math.min(pop + delta * POP_RATE, 1);
      messy.scale.setScalar(0.2 + 0.8 * pop);
    },
  };
}
