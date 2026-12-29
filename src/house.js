// Builds a house from plain layout data: floors, walls, furniture and the exit.

import * as THREE from 'three';
import { addBlock, createArrow } from './blocks.js';
import { createFurniture } from './furniture.js';
import { createHidingSpot } from './hiding.js';
import { createMess } from './messes.js';

const WALL_HEIGHT = 2.6;

// All sizes are in metres. x and z are the centre of each piece, w is its size
// along x and d its size along z. `turn` counts quarter turns: 0 faces +z,
// 1 faces +x, 2 faces -z and 3 faces -x. Phase 5 moves layouts to src/levels.js.
export const TEST_HOUSE = {
  spawn: { x: -5, z: 4 },
  floors: [
    { x: -3.5, z: 0, w: 9, d: 12, colors: [0xffd9a0, 0xffcb85] },
    { x: 4.5, z: 0, w: 7, d: 12, colors: [0xbfeaff, 0xa3dcf7] },
  ],
  rugs: [
    { x: -4, z: 0, w: 4, d: 3, color: 0xff7eb6 },
    { x: 4.8, z: 2.5, w: 3, d: 3, color: 0x9b7bff },
  ],
  walls: [
    { x: 0, z: -6.15, w: 16.6, d: 0.3 },
    { x: 0, z: 6.15, w: 16.6, d: 0.3 },
    { x: -8.15, z: 0, w: 0.3, d: 12 },
    { x: 8.15, z: 0, w: 0.3, d: 12 },
    // Inner wall with a doorway in the middle.
    { x: 1, z: -3.5, w: 0.3, d: 5 },
    { x: 1, z: 3.5, w: 0.3, d: 5 },
  ],
  blocks: [
    { x: -6.8, z: -4.8, w: 1.2, h: 0.8, d: 1.2, color: 0xff5d5d },
    { x: -5.6, z: -4.8, w: 1.2, h: 1.5, d: 1.2, color: 0xffd43b },
  ],
  // The front door sits inside the wall behind the starting point.
  exit: { x: -5, z: 6.15, turn: 2 },
  furniture: [
    { type: 'table', x: -1.5, z: -4.2 },
    { type: 'table', x: 5.8, z: -3.5 },
  ],
  hidingSpots: [
    { type: 'sofa', x: -7.45, z: 0, turn: 1 },
    { type: 'wardrobe', x: 0.35, z: 4, turn: 3 },
    { type: 'wardrobe', x: 3, z: -5.5 },
    { type: 'bed', x: 6.7, z: 4.4, turn: 3 },
  ],
  messes: [
    { type: 'juice', x: -1.5, y: 0.8, z: -4, spill: { x: -1.5, z: -2.7 } },
    { type: 'books', x: 5.8, y: 0.8, z: -3.3, spill: { x: 5.8, z: -2 } },
  ],
  // The homeowner starts at the first point and walks round the list for ever.
  // The route never looks at the starting point of the player.
  patrol: [
    { x: 4.2, z: -1.5 },
    { x: 6.8, z: 1.5 },
    { x: 3.2, z: 3 },
    { x: 2, z: 0 },
    { x: -1.2, z: -0.5 },
    { x: -4.8, z: -2.4 },
    { x: -1.2, z: -1.5 },
  ],
  // y is the height of whatever the diamond floats above.
  diamonds: [
    { x: -4, z: 0 },
    { x: -5.6, y: 1.5, z: -4.8 },
    { x: -1.5, z: -5.4 },
    { x: 7.2, z: -5.2 },
    { x: 2.4, z: 4.8 },
  ],
};

/** Two-colour checkerboard with one-metre tiles. */
function createTileTexture(colors, width, depth) {
  const [a, b] = colors.map((color) => [
    (color >> 16) & 255,
    (color >> 8) & 255,
    color & 255,
    255,
  ]);
  const texture = new THREE.DataTexture(new Uint8Array([...a, ...b, ...b, ...a]), 2, 2);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(width / 2, depth / 2);
  texture.needsUpdate = true;
  return texture;
}

function createFlat({ x, z, w, d }, y, materialOptions) {
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(w, d),
    new THREE.MeshLambertMaterial(materialOptions),
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(x, y, z);
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * A solid is an object that stops the player. `bounds` is the box it fills on
 * screen, `box` is the box that stops the player, and the camera fades
 * `materials`, which must not be shared with other solids.
 */
function createSolid(object) {
  const materials = [];
  object.traverse((part) => {
    if (part.material) materials.push(part.material);
  });
  const bounds = new THREE.Box3().setFromObject(object);
  const box = bounds.clone();
  box.max.y = object.userData.standHeight ?? box.max.y;
  return { object, materials, bounds, box };
}

function createBlock({ x, z, w, h, d, color }) {
  const group = new THREE.Group();
  addBlock(group, color, [w, h, d], [x, h / 2, z]);
  return createSolid(group);
}

/** Nobody can climb over a wall, however high they jump from. */
function makeUnclimbable(solid) {
  solid.box.max.y = Infinity;
  return solid;
}

function createExit(layout) {
  const solid = makeUnclimbable(createSolid(createFurniture({ ...layout, type: 'door' })));
  const { object, bounds } = solid;
  const inwards = new THREE.Vector3(0, 0, 1).applyQuaternion(object.quaternion);

  const mat = createFlat({ x: 0, z: 0, w: 1.4, d: 0.8 }, 0, { color: 0x58d64a });
  mat.position.copy(object.position).addScaledVector(inwards, 0.75).setY(0.02);
  // Turn the mat with the door, keeping it flat on the floor.
  mat.rotation.set(-Math.PI / 2, 0, object.rotation.y);

  const arrow = createArrow(0x58d64a);
  arrow.position.copy(object.position).addScaledVector(inwards, 0.6);
  let time = 0;

  return {
    solid,
    bounds,
    parts: [mat, arrow],
    /** The arrow shows the way out once the door can be used. */
    setOpen(open) {
      arrow.visible = open;
    },
    animate(delta) {
      time += delta;
      arrow.position.y = 2.1 + Math.abs(Math.sin(time * 4)) * 0.3;
      arrow.rotation.y = time * 2;
    },
  };
}

export function buildHouse(layout) {
  const group = new THREE.Group();

  // The small height steps keep the flat layers from flickering.
  group.add(createFlat({ x: 0, z: 0, w: 120, d: 120 }, -0.04, { color: 0x6fd35a }));
  for (const floor of layout.floors) {
    group.add(createFlat(floor, 0, { map: createTileTexture(floor.colors, floor.w, floor.d) }));
  }
  for (const rug of layout.rugs) {
    group.add(createFlat(rug, 0.015, { color: rug.color }));
  }

  const walls = layout.walls.map((wall) =>
    makeUnclimbable(createBlock({ ...wall, h: WALL_HEIGHT, color: 0xfff3d6 })),
  );
  const hidingSolids = layout.hidingSpots.map((spot) => createSolid(createFurniture(spot)));
  const hidingSpots = hidingSolids.map(createHidingSpot);
  const messes = layout.messes.map(createMess);
  const exit = createExit(layout.exit);

  const visibleSolids = [
    ...walls,
    ...layout.blocks.map(createBlock),
    ...layout.furniture.map((piece) => createSolid(createFurniture(piece))),
    ...hidingSolids,
    exit.solid,
  ];
  group.add(
    ...visibleSolids.map(({ object }) => object),
    ...hidingSpots.map(({ arrow }) => arrow),
    ...messes.map((mess) => mess.group),
    ...exit.parts,
  );

  return {
    group,
    solids: [...visibleSolids, ...messes.map(({ solid }) => solid)],
    walls,
    hidingSpots,
    messes,
    exit,
    spawn: layout.spawn,
    patrol: layout.patrol,
    diamondSpots: layout.diamonds,

    /** Tidy everything up for a new try. */
    reset() {
      hidingSpots.forEach((spot) => spot.reset());
      messes.forEach((mess) => mess.reset());
      exit.setOpen(false);
    },
    animate(delta) {
      hidingSpots.forEach((spot) => spot.animate(delta));
      messes.forEach((mess) => mess.animate(delta));
      exit.animate(delta);
    },
  };
}
