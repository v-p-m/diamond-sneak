// Builds a house from plain layout data: floors, walls, furniture, the exit and
// the yard around it.

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { addBlock } from './blocks.js';
import { toRect } from './floorplan.js';
import { createFrontDoor, cutDoorway } from './front-door.js';
import { createFurniture } from './furniture.js';
import { createHidingSpot } from './hiding.js';
import { createRoomLight, createSwitchModel } from './lights.js';
import { createLock, createLockedDoorModel } from './locks.js';
import { createMess } from './messes.js';
import { createShopSign } from './shop-sign.js';
import { createStairs } from './stairs.js';
import { CEILING_HEIGHT, getStorey, STOREY_HEIGHT } from './storeys.js';
import { createTileTexture } from './textures.js';
import { createWalls, DECORATION_BOTTOM, getWallBounds, WALL_HEIGHT } from './walls.js';
import { createYard } from './yard.js';

// The edge of the floor upstairs, seen from the yard.
const FLOOR_EDGE = { bottom: 2.7, color: 0x5b4257 };

/**
 * The parts of a rectangle that are left around `hole`, both from toRect(). They
 * lie in rows and columns, because parts that do not share their corners would
 * show thin gaps between them.
 */
function cutHole(rect, hole) {
  const isApart =
    hole.minX >= rect.maxX || hole.maxX <= rect.minX || hole.minZ >= rect.maxZ || hole.maxZ <= rect.minZ;
  if (isApart) return [rect];
  const split = (min, max, cuts) => {
    const edges = [min, ...cuts.filter((cut) => cut > min && cut < max), max];
    return edges.slice(1).map((end, index) => [edges[index], end]);
  };
  const columns = split(rect.minX, rect.maxX, [hole.minX, hole.maxX]);
  const rows = split(rect.minZ, rect.maxZ, [hole.minZ, hole.maxZ]);
  const isHole = ({ minX, maxX, minZ, maxZ }) =>
    minX >= hole.minX && maxX <= hole.maxX && minZ >= hole.minZ && maxZ <= hole.maxZ;
  return columns
    .flatMap(([minX, maxX]) => rows.map(([minZ, maxZ]) => ({ minX, maxX, minZ, maxZ })))
    .filter((part) => !isHole(part));
}

/** A flat rectangle around the origin, without the part inside `hole`. */
function createFlatShape({ x, z, w, d }, hole) {
  if (!hole) return new THREE.PlaneGeometry(w, d);
  const rect = { minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 };
  const parts = cutHole(rect, hole).map(({ minX, maxX, minZ, maxZ }) => {
    const part = new THREE.PlaneGeometry();
    const { position, uv } = part.attributes;
    // The plane is still upright here: its y is -z of the house.
    [[minX, minZ], [maxX, minZ], [minX, maxZ], [maxX, maxZ]].forEach(([cornerX, cornerZ], index) => {
      position.setXY(index, cornerX - x, z - cornerZ);
      // The tiles go on as if there were no hole.
      uv.setXY(index, (cornerX - rect.minX) / w, (rect.maxZ - cornerZ) / d);
    });
    return part;
  });
  return mergeGeometries(parts);
}

function createFlat({ x, z, w, d }, y, materialOptions, hole = null) {
  const mesh = new THREE.Mesh(
    createFlatShape({ x, z, w, d }, hole),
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

function createBlock({ x, z, w, h, d, color, floorY = 0 }) {
  const group = new THREE.Group();
  addBlock(group, color, [w, h, d], [x, floorY + h / 2, z]);
  return createSolid(group);
}

/** Nobody can climb over a wall, however high they jump from. */
function makeUnclimbable(solid, ceiling = Infinity) {
  solid.box.max.y = ceiling;
  return solid;
}

/** The locked door and its key, or null for a house without them. */
function createHouseLock(layout, ceiling) {
  if (!layout) return null;
  const { object, leaf } = createLockedDoorModel(layout.door);
  // The homeowner walks through it, see src/ai.js.
  const solid = Object.assign(makeUnclimbable(createSolid(object), ceiling), { isDoor: true, isOpen: false });
  return { solid, lock: createLock({ spot: layout.key, solid, leaf }) };
}

/** The area of the whole house, seen from above. */
function getHouseArea(walls) {
  const bounds = new THREE.Box3();
  walls.forEach((wall) => bounds.union(getWallBounds(wall)));
  return toRect(bounds);
}

/**
 * What both storeys have: rooms, furniture and things to use. `part` is the layout
 * of one storey, and `ceiling` is what keeps the player from climbing over a wall.
 */
function buildStorey(part, { area, wallColor, floorY, ceiling, hole = null, tall = [], firstPainting }) {
  const lift = (piece) => ({ ...piece, floorY });
  // The small height steps keep the flat layers from flickering.
  const floors = part.floors.map((floor) =>
    createFlat(floor, floorY, { map: createTileTexture(floor.colors, floor.w, floor.d, floor.tileSize) }, hole),
  );
  const rugs = part.rugs.map((rug) => createFlat(rug, floorY + 0.015, { color: rug.color }));
  const blocks = part.blocks.map((block) => createBlock(lift(block)));
  const furniture = part.furniture.map((piece) => createSolid(createFurniture(lift(piece))));
  const hidingSolids = part.hidingSpots.map((spot) => createSolid(createFurniture(lift(spot))));
  const hidingSpots = hidingSolids.map(createHidingSpot);
  const messes = part.messes.map((mess) => createMess(lift(mess)));
  // Low furniture may stand under a window or a painting.
  const tallBounds = [...blocks, ...furniture, ...hidingSolids, ...tall]
    .map(({ bounds }) => bounds)
    .filter(({ max }) => max.y - floorY > DECORATION_BOTTOM);
  const wallPieces = part.walls.map(lift);
  const walls = createWalls({ walls: wallPieces, wallColor }, area, tallBounds, firstPainting).map(
    (object, index) => makeUnclimbable(createSolid(object, getWallBounds(wallPieces[index])), ceiling),
  );
  const visibleSolids = [...walls, ...blocks, ...furniture, ...hidingSolids];
  return {
    floors,
    rugs,
    walls,
    hidingSpots,
    messes,
    visibleSolids,
    solids: [...visibleSolids, ...messes.map(({ solid }) => solid)],
    parts: [
      ...floors,
      ...rugs,
      ...visibleSolids.map(({ object }) => object),
      ...hidingSpots.flatMap(({ arrow, icon }) => [arrow, icon]),
      ...messes.map((mess) => mess.group),
    ],
  };
}

/** The floor between the storeys: the edge that is seen, and what stops the player. */
function createSlab(area, hole) {
  // In one piece. Sides inside the floor would cast shadows through it.
  const trace = (path, { minX, maxX, minZ, maxZ }) =>
    path.moveTo(minX, -maxZ).lineTo(maxX, -maxZ).lineTo(maxX, -minZ).lineTo(minX, -minZ).closePath();
  const shape = trace(new THREE.Shape(), area);
  shape.holes = [trace(new THREE.Path(), hole)];
  // Just under the floors of the rooms.
  const depth = STOREY_HEIGHT - 0.02 - FLOOR_EDGE.bottom;
  const object = new THREE.Mesh(
    new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false }),
    new THREE.MeshLambertMaterial({ color: FLOOR_EDGE.color }),
  );
  object.rotation.x = -Math.PI / 2;
  object.position.y = FLOOR_EDGE.bottom;
  object.castShadow = true;
  object.receiveShadow = true;
  // Also over the opening. Only the stairs lead through it.
  const box = new THREE.Box3(
    new THREE.Vector3(area.minX, CEILING_HEIGHT, area.minZ),
    new THREE.Vector3(area.maxX, STOREY_HEIGHT, area.maxZ),
  );
  return { object, solid: { box, bounds: box.clone(), materials: [] } };
}

/** Shows, hides and fades everything in `group` at once. */
function createCurtain(group) {
  const looks = new Map();
  group.traverse(({ material }) => {
    if (!material || looks.has(material)) return;
    const { opacity, transparent, depthWrite } = material;
    looks.set(material, { opacity, transparent, depthWrite });
  });
  let shown = 1;

  return {
    get shown() {
      return shown;
    },
    /** From 0, hidden, to 1, as usual. */
    set(share) {
      if (share === shown) return;
      const isRising = share > shown;
      shown = share;
      group.visible = share > 0;
      looks.forEach((look, material) => {
        const opacity = look.opacity * share;
        // A wall that the camera has faded does not come back on the way down.
        material.opacity = isRising ? opacity : Math.min(material.opacity, opacity);
        const transparent = look.transparent || share < 1;
        if (material.transparent === transparent) return;
        Object.assign(material, { transparent, depthWrite: look.depthWrite, needsUpdate: true });
      });
    },
  };
}

/** The second storey and the stairs to it, or null for a house without them. */
function createUpstairs({ upstairs, stairs: stairsLayout, wallColor }, area) {
  if (!upstairs) return null;
  const stairs = createStairs(stairsLayout);
  const hole = toRect(stairs.openingBounds);
  const storey = buildStorey(upstairs, {
    area,
    wallColor,
    floorY: STOREY_HEIGHT,
    ceiling: Infinity,
    hole,
    // Other paintings than downstairs.
    firstPainting: 5,
  });
  const slab = createSlab(area, hole);
  const steps = makeUnclimbable(createSolid(stairs.steps, stairs.stepsBounds), CEILING_HEIGHT);
  const railing = makeUnclimbable(createSolid(stairs.railing, stairs.openingBounds));
  const group = new THREE.Group();
  group.add(slab.object, ...storey.parts, railing.object, ...stairs.ends[1].parts);
  return { storey, stairs, slab, steps, railing, group, curtain: createCurtain(group) };
}

/** `layout` is one of the houses in src/levels.js. */
export function buildHouse(layout) {
  const group = new THREE.Group();

  const area = getHouseArea(layout.walls);
  const yard = createYard(area, layout.exit, layout.ground);
  const upstairs = createUpstairs(layout, area);
  const stairs = upstairs?.stairs ?? null;
  const ceiling = upstairs ? CEILING_HEIGHT : Infinity;

  const switches = layout.floors.map(({ lightSwitch }) => lightSwitch && createSwitchModel(lightSwitch));
  const exit = createFrontDoor(layout.exit, { wallColor: layout.wallColor, ceiling });
  const { walls: groundWalls, front } = cutDoorway(layout.walls, layout.exit);
  const shopSign = layout.shop ? createShopSign(layout.exit) : null;
  const doorWithLock = createHouseLock(layout.lock, ceiling);
  const lock = doorWithLock?.lock ?? null;
  let hasPower = true;
  const ground = buildStorey({ ...layout, walls: groundWalls }, {
    area,
    wallColor: layout.wallColor,
    floorY: 0,
    ceiling,
    tall: [
      ...switches.filter(Boolean).map(({ object }) => ({ bounds: new THREE.Box3().setFromObject(object) })),
      exit,
      ...(upstairs ? [upstairs.steps] : []),
    ],
  });

  const isInRoom = ({ x, z }, room) =>
    Math.abs(x - room.x) < room.w / 2 && Math.abs(z - room.z) < room.d / 2;
  const lights = layout.floors.flatMap((room, index) => {
    if (!switches[index]) return [];
    const surfaces = [
      ground.floors[index],
      ...ground.rugs.filter(({ position }) => isInRoom(position, room)),
    ];
    return createRoomLight({ room, surfaces, model: switches[index] });
  });

  // Things that only the ground floor has.
  const extraSolids = [
    exit.solid,
    ...(doorWithLock ? [doorWithLock.solid] : []),
    ...(upstairs ? [upstairs.steps] : []),
  ];
  group.add(
    yard.group,
    ...ground.parts,
    ...extraSolids.map(({ object }) => object),
    ...exit.parts,
    ...(shopSign ? [shopSign.object] : []),
    ...(lock?.parts ?? []),
    ...lights.flatMap(({ object, parts }) => [object, ...parts]),
    ...(upstairs ? [...stairs.ends[0].parts, upstairs.group] : []),
  );

  const storeys = [
    { solids: [...ground.solids, ...extraSolids] },
    ...(upstairs ? [{ solids: [...upstairs.storey.solids, upstairs.railing] }] : []),
  ];
  // The wall around the front door fades in one piece with it, so that the camera
  // can look through the whole wall when the player walks in.
  const frontSolids = [...front.map((wall) => ground.walls[groundWalls.indexOf(wall)]), exit.solid];
  const frontWall = {
    materials: [...frontSolids, ...(shopSign ? [shopSign] : [])].flatMap(({ materials }) => materials),
    bounds: frontSolids.reduce((bounds, solid) => bounds.union(solid.bounds), new THREE.Box3()),
  };
  const groundFadeable = [
    ...[...ground.visibleSolids, ...extraSolids].filter((solid) => !frontSolids.includes(solid)),
    frontWall,
    ...yard.trees,
  ];
  const allFadeable = upstairs
    ? [...groundFadeable, ...upstairs.storey.visibleSolids, upstairs.railing]
    : groundFadeable;
  const hidingSpots = [...ground.hidingSpots, ...(upstairs?.storey.hidingSpots ?? [])];
  const messes = [...ground.messes, ...(upstairs?.storey.messes ?? [])];
  const ends = stairs?.ends ?? [];

  const toFloor = ({ storey = 0, ...point }) =>
    storey === 0 ? point : { ...point, y: storey * STOREY_HEIGHT };
  const placePatrol = (person) => ({ ...person, patrol: person.patrol.map(toFloor) });

  const solids = [
    ...storeys.flatMap(({ solids }) => solids),
    exit.lintel,
    ...(upstairs ? [upstairs.slab.solid] : []),
  ];

  return {
    group,
    /** Everything that stops the player, in the whole house. */
    solids,
    /** The same with the yard, for a player who is not in the house yet. */
    outdoorSolids: [...solids, ...yard.solids],
    /** The solids of each storey, for walking and looking around on it. */
    storeys,
    /** From src/stairs.js, or null. */
    stairs,
    /** Everything the camera fades when it is in front of the player. */
    get fadeable() {
      return upstairs?.curtain.shown === 1 ? allFadeable : groundFadeable;
    },
    /** The area inside the outer walls and the area inside the fence. */
    area,
    yardArea: yard.area,
    /** The highest point of the walls. */
    height: (storeys.length - 1) * STOREY_HEIGHT + WALL_HEIGHT,
    trees: yard.trees,
    walls: [...ground.walls, ...(upstairs?.storey.walls ?? [])],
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
      !hasPower ||
      (getStorey(position) === 0 && lights.some((light) => !light.isOn && light.contains(position))),
    /** The place in front of the door inside, where the player must be safe. */
    spawn: layout.spawn,
    /** Where the player starts, on the path between the gate and the door. */
    yardSpawn: yard.spawn,
    /** Everybody who lives here, as { patrolSpeed, clothes, hat, patrol }. */
    homeowners: [
      { ...layout.homeowner, patrol: layout.patrol },
      ...(layout.secondHomeowner ? [layout.secondHomeowner] : []),
    ].map(placePatrol),
    diamondSpots: [
      ...layout.diamonds,
      ...(layout.upstairs?.diamonds ?? []).map((spot) => ({ ...spot, y: (spot.y ?? 0) + STOREY_HEIGHT })),
    ],
    squeakySpots: layout.squeakyTiles ?? [],
    robots: layout.robots ?? [],

    /** Tidy everything up for a new try. Without `power` the whole house is dark. */
    reset({ power = true } = {}) {
      hasPower = power;
      hidingSpots.forEach((spot) => spot.reset());
      messes.forEach((mess) => mess.reset());
      lights.forEach((light) => light.reset(power));
      ends.forEach((end) => end.reset());
      lock?.reset();
      exit.reset();
      upstairs?.curtain.set(0);
    },
    /** Mark the object that E would use, or none with null. */
    highlight(target) {
      [...hidingSpots, ...messes, ...lights, ...ends, exit].forEach((item) => item.setHighlighted(item === target));
      lock?.setHighlighted(lock === target);
    },
    /**
     * Draw the storeys that the player should see: upstairs only from upstairs, and
     * something in between on the stairs. Returns whether upstairs can be seen.
     */
    showStoreys({ position, climbing }) {
      if (!upstairs) return false;
      const { smoothstep } = THREE.MathUtils;
      upstairs.curtain.set(climbing ? smoothstep(position.y, 0.8, STOREY_HEIGHT - 0.2) : getStorey(position));
      return upstairs.curtain.shown > 0.5;
    },
    animate(delta) {
      hidingSpots.forEach((spot) => spot.animate(delta));
      messes.forEach((mess) => mess.animate(delta));
      lights.forEach((light) => light.animate(delta));
      ends.forEach((end) => end.animate(delta));
      lock?.animate(delta);
      exit.animate(delta);
    },
  };
}
