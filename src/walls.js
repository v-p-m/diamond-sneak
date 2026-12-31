// The walls of a house: dark top caps, baseboards, windows and paintings.
// Windows are real holes, so the sun shines through them onto the floor.

import * as THREE from 'three';
import { addBlock, mergeBlocks } from './blocks.js';
import { toRect } from './floorplan.js';
import { createPainting, PAINTING_WIDTH } from './paintings.js';

export const WALL_HEIGHT = 2.6;
export const CAP_COLOR = 0x5b4257;
const BASEBOARD_COLOR = 0xffffff;
const PAINTING_Y = 1.62;
/** Furniture that is lower than this fits under the decorations. */
export const DECORATION_BOTTOM = 1.1;

const WINDOW = { width: 1.4, bottom: 0.95, top: 2.1 };
const WINDOW_BAR = 0.07;
const GLASS_OPACITY = 0.3;

// Roughly one window or painting for this many metres of wall.
const DECORATION_SPACING = 2.7;
// Places to try, measured from the ideal place.
const NUDGES = [0, 0.4, -0.4, 0.8, -0.8];
// Free space needed in front of the wall, and between two decorations.
const CLEAR_DEPTH = 0.6;
const CLEAR_GAP = 0.12;

/** The box that a wall from src/levels.js fills. */
export function getWallBounds({ x, z, w, d, floorY = 0 }) {
  return new THREE.Box3(
    new THREE.Vector3(x - w / 2, floorY, z - d / 2),
    new THREE.Vector3(x + w / 2, floorY + WALL_HEIGHT, z + d / 2),
  );
}

function addRectangle(path, minX, minY, maxX, maxY) {
  path.moveTo(minX, minY);
  path.lineTo(maxX, minY);
  path.lineTo(maxX, maxY);
  path.lineTo(minX, maxY);
  path.closePath();
  return path;
}

/** A flat board with rectangular holes, centred on z = 0. */
function addBoard(parent, color, outline, holes, depth) {
  const shape = addRectangle(new THREE.Shape(), ...outline);
  shape.holes = holes.map((hole) => addRectangle(new THREE.Path(), ...hole));
  const geometry = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
  geometry.translate(0, 0, -depth / 2);
  const mesh = new THREE.Mesh(geometry, new THREE.MeshLambertMaterial({ color }));
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
}

function addWindow(parent, along, thickness) {
  const { width, bottom, top } = WINDOW;
  const middle = (bottom + top) / 2;
  const [left, right] = [along - width / 2, along + width / 2];
  const half = WINDOW_BAR / 2;
  addBoard(
    parent,
    0xffffff,
    [left, bottom, right, top],
    [
      [left + WINDOW_BAR, bottom + WINDOW_BAR, along - half, middle - half],
      [along + half, bottom + WINDOW_BAR, right - WINDOW_BAR, middle - half],
      [left + WINDOW_BAR, middle + half, along - half, top - WINDOW_BAR],
      [along + half, middle + half, right - WINDOW_BAR, top - WINDOW_BAR],
    ],
    0.1,
  );
  addBlock(parent, 0xffffff, [width + 0.16, 0.06, thickness + 0.16], [along, bottom - 0.02, 0]);

  const glass = new THREE.Mesh(
    new THREE.PlaneGeometry(width, top - bottom),
    new THREE.MeshLambertMaterial({
      color: 0xc9f1ff,
      emissive: 0x4aa3c7,
      transparent: true,
      opacity: GLASS_OPACITY,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  // The camera fades the wall, and brings the glass back to this.
  glass.material.userData.opacity = GLASS_OPACITY;
  glass.position.set(along, middle, 0);
  parent.add(glass);
}

/**
 * Finds places for windows and paintings. `along` is measured from the middle
 * of the wall, and `side` (1 or -1) is the face of the wall.
 */
function planDecorations(wall, house, obstacles, startIndex) {
  const lengthwise = wall.w >= wall.d;
  const length = Math.max(wall.w, wall.d);
  const thickness = Math.min(wall.w, wall.d);
  // Where the wall stands, across its own direction.
  const across = lengthwise ? wall.z : wall.x;
  const [low, high] = lengthwise ? [house.minZ, house.maxZ] : [house.minX, house.maxX];
  const isOuter = across - thickness < low || across + thickness > high;
  const sides = isOuter ? [across < (low + high) / 2 ? 1 : -1] : [1, -1];

  function isClear(along, side, width) {
    const half = width / 2 + CLEAR_GAP;
    if (Math.abs(along) + half > length / 2) return false;
    const near = across + (side * thickness) / 2;
    const far = near + side * CLEAR_DEPTH;
    // Walls along z are turned, which makes `along` run towards -z.
    const centre = lengthwise ? wall.x + along : wall.z - along;
    const area = {
      minAlong: centre - half,
      maxAlong: centre + half,
      minAcross: Math.min(near, far),
      maxAcross: Math.max(near, far),
    };
    return !obstacles.some((rect) => {
      const [minAlong, maxAlong] = lengthwise ? [rect.minX, rect.maxX] : [rect.minZ, rect.maxZ];
      const [minAcross, maxAcross] = lengthwise ? [rect.minZ, rect.maxZ] : [rect.minX, rect.maxX];
      return (
        area.minAlong < maxAlong &&
        area.maxAlong > minAlong &&
        // A small margin, because everything stands right against the wall.
        area.minAcross < maxAcross - 0.01 &&
        area.maxAcross > minAcross + 0.01
      );
    });
  }

  const slots = Math.max(Math.floor(length / DECORATION_SPACING), 1);
  const decorations = [];
  for (const side of sides) {
    for (let slot = 0; slot < slots; slot += 1) {
      const kind = isOuter && slot % 2 === 0 ? 'window' : 'painting';
      const width = kind === 'window' ? WINDOW.width : PAINTING_WIDTH;
      const ideal = ((slot + 0.5) / slots - 0.5) * length;
      const nudge = NUDGES.find((offset) => isClear(ideal + offset, side, width));
      if (nudge === undefined) continue;
      decorations.push({ kind, side, along: ideal + nudge, index: startIndex + decorations.length });
    }
  }
  return decorations;
}

function createWall(wall, color, decorations) {
  const model = new THREE.Group();
  const length = Math.max(wall.w, wall.d);
  const thickness = Math.min(wall.w, wall.d);
  const windows = decorations.filter(({ kind }) => kind === 'window');
  addBoard(
    model,
    color,
    [-length / 2, 0, length / 2, WALL_HEIGHT],
    windows.map(({ along }) => [
      along - WINDOW.width / 2,
      WINDOW.bottom,
      along + WINDOW.width / 2,
      WINDOW.top,
    ]),
    thickness,
  );
  addBlock(model, CAP_COLOR, [length + 0.08, 0.1, thickness + 0.08], [0, WALL_HEIGHT + 0.05, 0]);
  // Thinner than the frame of the front door, which stands inside a wall.
  addBlock(model, BASEBOARD_COLOR, [length + 0.04, 0.16, thickness + 0.04], [0, 0.08, 0]);

  windows.forEach(({ along }) => addWindow(model, along, thickness));
  for (const { kind, side, along, index } of decorations) {
    if (kind !== 'painting') continue;
    const painting = createPainting(index);
    painting.position.set(along, PAINTING_Y, (side * thickness) / 2);
    if (side < 0) painting.rotation.y = Math.PI;
    model.add(painting);
  }

  model.position.set(wall.x, wall.floorY ?? 0, wall.z);
  if (wall.d > wall.w) model.rotation.y = Math.PI / 2;
  return mergeBlocks(model);
}

/**
 * Build all the walls, in the same order as in the layout. `house` is the area
 * of the whole house. `furniture` lists the bounds of things to keep clear of.
 * `firstPainting` is where to start in the list of paintings.
 */
export function createWalls({ walls, wallColor }, house, furniture, firstPainting = 0) {
  const wallRects = walls.map((wall) => toRect(getWallBounds(wall)));
  const furnitureRects = furniture.map((bounds) => toRect(bounds));
  let paintingIndex = firstPainting;
  return walls.map((wall, wallIndex) => {
    const obstacles = [...furnitureRects, ...wallRects.filter((_, index) => index !== wallIndex)];
    const decorations = planDecorations(wall, house, obstacles, paintingIndex);
    paintingIndex += decorations.length;
    return createWall(wall, wallColor, decorations);
  });
}
