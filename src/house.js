// Builds a house from plain layout data: floors, walls, furniture, the exit and
// the yard around it.

import * as THREE from 'three';
import { addBlock, createArrow } from './blocks.js';
import { toRect } from './floorplan.js';
import { createFurniture } from './furniture.js';
import { createHidingSpot } from './hiding.js';
import { createRoomLight, createSwitchModel } from './lights.js';
import { createLock, createLockedDoorModel } from './locks.js';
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

/** The locked door and its key, or null for a house without them. */
function createHouseLock(layout) {
  if (!layout) return null;
  const { object, leaf } = createLockedDoorModel(layout.door);
  // The homeowner walks through it, see src/ai.js.
  const solid = Object.assign(makeUnclimbable(createSolid(object)), { isDoor: true, isOpen: false });
  return { solid, lock: createLock({ spot: layout.key, solid, leaf }) };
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
  const floors = layout.floors.map((floor) =>
    createFlat(floor, 0, { map: createTileTexture(floor.colors, floor.w, floor.d, floor.tileSize) }),
  );
  const rugs = layout.rugs.map((rug) => createFlat(rug, 0.015, { color: rug.color }));
  group.add(...floors, ...rugs);

  const isInRoom = ({ x, z }, room) =>
    Math.abs(x - room.x) < room.w / 2 && Math.abs(z - room.z) < room.d / 2;
  const lights = layout.floors.flatMap((room, index) => {
    if (!room.lightSwitch) return [];
    const surfaces = [floors[index], ...rugs.filter(({ position }) => isInRoom(position, room))];
    return createRoomLight({ room, surfaces, model: createSwitchModel(room.lightSwitch) });
  });

  const blocks = layout.blocks.map(createBlock);
  const furniture = layout.furniture.map((piece) => createSolid(createFurniture(piece)));
  const hidingSolids = layout.hidingSpots.map((spot) => createSolid(createFurniture(spot)));
  const hidingSpots = hidingSolids.map(createHidingSpot);
  const messes = layout.messes.map(createMess);
  const exit = createExit(layout.exit);
  const doorWithLock = createHouseLock(layout.lock);
  const lock = doorWithLock?.lock ?? null;
  let hasPower = true;
  // Low furniture may stand under a window or a painting.
  const tallBounds = [...blocks, ...hidingSolids, ...lights, exit]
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
    ...(doorWithLock ? [doorWithLock.solid] : []),
  ];
  group.add(
    yard.group,
    ...visibleSolids.map(({ object }) => object),
    ...hidingSpots.flatMap(({ arrow, icon }) => [arrow, icon]),
    ...messes.map((mess) => mess.group),
    ...exit.parts,
    ...(lock?.parts ?? []),
    ...lights.flatMap(({ object, parts }) => [object, ...parts]),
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
    lock,
    lights,
    /** Dark outside, or no power for the lights. */
    get isNight() {
      return !hasPower || (layout.night ?? false);
    },
    /** Whether the light is off in the room around a point. */
    isDarkAt: (position) =>
      !hasPower || lights.some((light) => !light.isOn && light.contains(position)),
    spawn: layout.spawn,
    /** Everybody who lives here, as { patrolSpeed, clothes, hat, patrol }. */
    homeowners: [
      { ...layout.homeowner, patrol: layout.patrol },
      ...(layout.secondHomeowner ? [layout.secondHomeowner] : []),
    ],
    diamondSpots: layout.diamonds,
    squeakySpots: layout.squeakyTiles ?? [],
    robots: layout.robots ?? [],

    /** Tidy everything up for a new try. Without `power` the whole house is dark. */
    reset({ power = true } = {}) {
      hasPower = power;
      hidingSpots.forEach((spot) => spot.reset());
      messes.forEach((mess) => mess.reset());
      lights.forEach((light) => light.reset(power));
      lock?.reset();
      exit.setOpen(false);
    },
    /** Mark the object that E would use, or none with null. */
    highlight(target) {
      [...hidingSpots, ...messes, ...lights].forEach((item) => item.setHighlighted(item === target));
      lock?.setHighlighted(lock === target);
    },
    animate(delta) {
      hidingSpots.forEach((spot) => spot.animate(delta));
      messes.forEach((mess) => mess.animate(delta));
      lights.forEach((light) => light.animate(delta));
      lock?.animate(delta);
      exit.animate(delta);
    },
  };
}
