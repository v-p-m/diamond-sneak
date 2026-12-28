// Builds a house from plain layout data: floors, walls and solid blocks.

import * as THREE from 'three';

const WALL_HEIGHT = 2.6;

// All sizes are in metres. x and z are the centre of each piece, w is its size
// along x and d its size along z. Phase 5 moves layouts to src/levels.js.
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
    { x: -1.5, z: -4.2, w: 2.4, h: 0.8, d: 1.2, color: 0x4dabf7 },
    { x: 5.5, z: -3.5, w: 1.6, h: 0.8, d: 1.6, color: 0x58d64a },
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
 * A solid has a mesh, the box it fills on screen (`bounds`) and the box that
 * stops the player (`box`).
 */
function createSolid({ x, z, w, h, d, color }) {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    // Each solid needs its own material, because the camera fades them one by one.
    new THREE.MeshLambertMaterial({ color }),
  );
  mesh.position.set(x, h / 2, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  const bounds = new THREE.Box3().setFromObject(mesh);
  return { mesh, bounds, box: bounds.clone() };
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

  const walls = layout.walls.map((wall) => {
    const solid = createSolid({ ...wall, h: WALL_HEIGHT, color: 0xfff3d6 });
    // Nobody can climb over a wall, however high they jump from.
    solid.box.max.y = Infinity;
    return solid;
  });
  const solids = [...walls, ...layout.blocks.map(createSolid)];
  solids.forEach(({ mesh }) => group.add(mesh));

  return { group, solids, spawn: layout.spawn };
}
