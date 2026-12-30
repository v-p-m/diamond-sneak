// Builds a house from plain layout data: floors, walls, furniture, the exit and
// the yard around it.

import * as THREE from 'three';
import { addBlock, createArrow } from './blocks.js';
import { toRect } from './floorplan.js';
import { createFurniture } from './furniture.js';
import { createHidingSpot } from './hiding.js';
import { createMess } from './messes.js';
import { createTileTexture } from './textures.js';
import { createWalls, DECORATION_BOTTOM, getWallBounds } from './walls.js';
import { createYard } from './yard.js';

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
 * `materials`, which must not be shared with other solids. Give `bounds` when
 * the object has decorations that should not get in the way.
 */
function createSolid(object, bounds = new THREE.Box3().setFromObject(object)) {
  const materials = [];
  object.traverse((part) => {
    if (part.material) materials.push(part.material);
  });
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

/** The area of the whole house, seen from above. */
function getHouseArea(walls) {
  const bounds = new THREE.Box3();
  walls.forEach((wall) => bounds.union(getWallBounds(wall)));
  return toRect(bounds);
}

/** `layout` is one of the houses in src/levels.js. */
export function buildHouse(layout) {
  const group = new THREE.Group();

  const area = getHouseArea(layout.walls);
  const yard = createYard(area, layout.exit, layout.ground);

  // The small height steps keep the flat layers from flickering.
  for (const floor of layout.floors) {
    group.add(createFlat(floor, 0, { map: createTileTexture(floor.colors, floor.w, floor.d) }));
  }
  for (const rug of layout.rugs) {
    group.add(createFlat(rug, 0.015, { color: rug.color }));
  }

  const blocks = layout.blocks.map(createBlock);
  const furniture = layout.furniture.map((piece) => createSolid(createFurniture(piece)));
  const hidingSolids = layout.hidingSpots.map((spot) => createSolid(createFurniture(spot)));
  const hidingSpots = hidingSolids.map(createHidingSpot);
  const messes = layout.messes.map(createMess);
  const exit = createExit(layout.exit);
  // Low furniture may stand under a window or a painting.
  const tallBounds = [...blocks, ...hidingSolids, exit]
    .map(({ bounds }) => bounds)
    .filter(({ max }) => max.y > DECORATION_BOTTOM);
  const walls = createWalls(layout, area, tallBounds).map((object, index) =>
    makeUnclimbable(createSolid(object, getWallBounds(layout.walls[index]))),
  );

  const visibleSolids = [
    ...walls,
    ...blocks,
    ...furniture,
    ...hidingSolids,
    exit.solid,
  ];
  group.add(
    yard.group,
    ...visibleSolids.map(({ object }) => object),
    ...hidingSpots.flatMap(({ arrow, icon }) => [arrow, icon]),
    ...messes.map((mess) => mess.group),
    ...exit.parts,
  );

  return {
    group,
    solids: [...visibleSolids, ...messes.map(({ solid }) => solid)],
    /** Everything the camera fades when it is in front of the player. */
    fadeable: [...visibleSolids, ...yard.trees],
    /** The area inside the outer walls and the area inside the fence. */
    area,
    yardArea: yard.area,
    trees: yard.trees,
    walls,
    hidingSpots,
    messes,
    exit,
    spawn: layout.spawn,
    patrol: layout.patrol,
    homeowner: layout.homeowner,
    diamondSpots: layout.diamonds,
    squeakySpots: layout.squeakyTiles ?? [],

    /** Tidy everything up for a new try. */
    reset() {
      hidingSpots.forEach((spot) => spot.reset());
      messes.forEach((mess) => mess.reset());
      exit.setOpen(false);
    },
    /** Mark the hiding spot or mess that E would use, or none with null. */
    highlight(target) {
      [...hidingSpots, ...messes].forEach((item) => item.setHighlighted(item === target));
    },
    animate(delta) {
      hidingSpots.forEach((spot) => spot.animate(delta));
      messes.forEach((mess) => mess.animate(delta));
      exit.animate(delta);
    },
  };
}
