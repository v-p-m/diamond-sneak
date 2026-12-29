// Builds a house from plain layout data: floors, walls, furniture and the exit.

import * as THREE from 'three';
import { addBlock, createArrow } from './blocks.js';
import { createFurniture } from './furniture.js';
import { createHidingSpot } from './hiding.js';
import { createMess } from './messes.js';

const WALL_HEIGHT = 2.6;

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

/** `layout` is one of the houses in src/levels.js. */
export function buildHouse(layout) {
  const group = new THREE.Group();

  // The small height steps keep the flat layers from flickering.
  group.add(createFlat({ x: 0, z: 0, w: 120, d: 120 }, -0.04, { color: layout.ground }));
  for (const floor of layout.floors) {
    group.add(createFlat(floor, 0, { map: createTileTexture(floor.colors, floor.w, floor.d) }));
  }
  for (const rug of layout.rugs) {
    group.add(createFlat(rug, 0.015, { color: rug.color }));
  }

  const walls = layout.walls.map((wall) =>
    makeUnclimbable(createBlock({ ...wall, h: WALL_HEIGHT, color: layout.wallColor })),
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
    homeowner: layout.homeowner,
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
