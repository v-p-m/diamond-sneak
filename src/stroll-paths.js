// Where the townspeople walk: round the blocks of src/town.js, on the pavement, so that
// they never cross a road. A path follows the edge between the pavement and the gardens.

import { PLOT_WIDTH, TOWN, TOWN_PLACES } from './town.js';

// Where people walk, in metres from the edge towards the road.
export const LANE = 1.25;
// People turn this far from the ends of a path that does not go round a block.
const END_GAP = 1;
// From the corner of a block, this far along both hedges, there is a hedge at the edge.
const CORNER = 0.9;
// Beyond the edge: on the lawn behind a fence, on a hedge, or on a corner of two hedges.
const LAWN = { out: -0.6, height: 0 };
const HEDGE = { out: -0.32, height: 0.7 };
const HEDGE_CORNER = { out: -0.45, height: 0.7 };
// Half of the gap in the hedge in front of the café and the park.
const ENTRANCE = 2.6;

/** Where to hop to at the front edge of the lots, where the car cannot go. */
function getLotRefuge(x, z) {
  const isHere = (lot) => lot.z === z && Math.abs(x - lot.x) <= PLOT_WIDTH / 2;
  if (TOWN.buildings.some(isHere)) return HEDGE;
  const place = TOWN.places.find(isHere);
  if (place) return Math.abs(x - place.x) < ENTRANCE - 0.6 ? LAWN : HEDGE;
  return LAWN;
}

/**
 * A straight part from { x, z }, `length` long in the direction `along`. `out` points from
 * the edge to the road. Both are { x, z } of length 1.
 */
const createSide = ({ x, z }, along, out, length, getRefuge) => ({
  length,
  at: (distance) => {
    const edge = { x: x + along.x * distance, z: z + along.z * distance };
    const isCorner = Math.min(distance, length - distance) < CORNER;
    return { edge, along, out, refuge: isCorner ? HEDGE : getRefuge(edge) };
  },
});

/** A quarter of a circle round the corner { x, z }, from the direction `from` to `to`. */
const createCorner = (edge, from, to) => {
  const length = (LANE * Math.PI) / 2;
  return {
    length,
    at: (distance) => {
      const angle = distance / LANE;
      const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
      return {
        edge,
        out: { x: from.x * cos + to.x * sin, z: from.z * cos + to.z * sin },
        along: { x: to.x * cos - from.x * sin, z: to.z * cos - from.z * sin },
        refuge: HEDGE_CORNER,
      };
    },
  };
};

/**
 * `parts` follow each other. at(distance) tells where the `edge` is, the directions
 * `along` the path and `out` to the road, and the `refuge` from the car, as { out, height }.
 */
function createPath(parts, closed) {
  const length = parts.reduce((sum, part) => sum + part.length, 0);
  return {
    closed,
    length,
    /** From 0 to `length`, as it is on the path. */
    wrap: (distance) => (closed ? ((distance % length) + length) % length : Math.min(Math.max(distance, 0), length)),
    at(distance) {
      let left = distance;
      const part = parts.find((each) => {
        if (left <= each.length) return true;
        left -= each.length;
        return false;
      });
      return part ? part.at(left) : parts.at(-1).at(parts.at(-1).length);
    },
  };
}

const [LEFT, RIGHT, BACK, FRONT] = [{ x: -1, z: 0 }, { x: 1, z: 0 }, { x: 0, z: -1 }, { x: 0, z: 1 }];

/** Round the block between two streets, clockwise on the map. */
function createRound({ minX, maxX }, minZ, maxZ) {
  const [width, depth] = [maxX - minX, maxZ - minZ];
  const onHedge = () => HEDGE;
  return createPath([
    createSide({ x: minX, z: minZ }, RIGHT, BACK, width, onHedge),
    createCorner({ x: maxX, z: minZ }, BACK, RIGHT),
    createSide({ x: maxX, z: minZ }, FRONT, RIGHT, depth, onHedge),
    createCorner({ x: maxX, z: maxZ }, RIGHT, FRONT),
    createSide({ x: maxX, z: maxZ }, LEFT, FRONT, width, ({ x, z }) => getLotRefuge(x, z)),
    createCorner({ x: minX, z: maxZ }, FRONT, LEFT),
    createSide({ x: minX, z: maxZ }, BACK, LEFT, depth, onHedge),
    createCorner({ x: minX, z: minZ }, LEFT, BACK),
  ], true);
}

/** To and fro in front of the lots of the street at the back, which has no block behind it. */
function createFrontWalk({ minX, maxX }, z) {
  const from = { x: minX + END_GAP, z };
  const length = maxX - minX - END_GAP * 2;
  return createPath([{
    length,
    at: (distance) => {
      const edge = { x: from.x + distance, z };
      return { edge, along: RIGHT, out: FRONT, refuge: getLotRefuge(edge.x, z) };
    },
  }], false);
}

/** One path for everybody who strolls, so that they never meet on the same pavement. */
export function createStrollPaths() {
  const { streets, blocks } = TOWN;
  return [
    ...blocks.map((block) => createFrontWalk(block, streets[0].minZ)),
    ...streets.slice(1).flatMap((street, row) =>
      blocks.map((block) => createRound(block, streets[row].maxZ, street.minZ))),
  ];
}

export const CAFE_LOT = TOWN.places.find(({ kind }) => kind === TOWN_PLACES.CAFE);
