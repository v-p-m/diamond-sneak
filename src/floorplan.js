// The house seen from above: line checks and path finding on the floor.

const CELL = 0.25;

/** The floor area under a 3D box, grown by `margin` on every side. */
export function toRect({ min, max }, margin = 0) {
  return {
    minX: min.x - margin,
    maxX: max.x + margin,
    minZ: min.z - margin,
    maxZ: max.z + margin,
  };
}

/**
 * How far a line gets from `from` before it enters one of `rects`, at most
 * `range`. The direction (dirX, dirZ) must have a length of one.
 */
export function castRay(rects, from, dirX, dirZ, range) {
  let nearest = range;
  for (const { minX, maxX, minZ, maxZ } of rects) {
    let enter = 0;
    let leave = nearest;
    for (const [start, dir, min, max] of [
      [from.x, dirX, minX, maxX],
      [from.z, dirZ, minZ, maxZ],
    ]) {
      if (Math.abs(dir) < 1e-9) {
        if (start <= min || start >= max) leave = -1;
        continue;
      }
      const a = (min - start) / dir;
      const b = (max - start) / dir;
      enter = Math.max(enter, Math.min(a, b));
      leave = Math.min(leave, Math.max(a, b));
    }
    if (enter < leave) nearest = enter;
  }
  return nearest;
}

/** Whether nothing in `rects` is on the straight line between two points. */
export function isLineClear(rects, from, to) {
  const dx = to.x - from.x;
  const dz = to.z - from.z;
  const distance = Math.hypot(dx, dz);
  if (distance === 0) return true;
  return castRay(rects, from, dx / distance, dz / distance, distance) === distance;
}

/** How far a place is from the straight line between two points. */
export function distanceToLine(place, from, to) {
  const dx = to.x - from.x;
  const dz = to.z - from.z;
  const lengthSquared = dx * dx + dz * dz;
  const along =
    lengthSquared === 0 ? 0 : ((place.x - from.x) * dx + (place.z - from.z) * dz) / lengthSquared;
  const nearest = Math.min(Math.max(along, 0), 1);
  return Math.hypot(from.x + dx * nearest - place.x, from.z + dz * nearest - place.z);
}

/**
 * Finds ways around `solids` for a walker with the given radius. `avoid` is one
 * more round obstacle, { x, z, radius }, that is there only for this one question.
 */
export function createPathFinder(solids, radius) {
  const obstacles = solids.map(({ bounds }) => toRect(bounds, radius));
  const minX = Math.min(...obstacles.map((rect) => rect.minX));
  const minZ = Math.min(...obstacles.map((rect) => rect.minZ));
  const columns = Math.ceil((Math.max(...obstacles.map((rect) => rect.maxX)) - minX) / CELL);
  const rows = Math.ceil((Math.max(...obstacles.map((rect) => rect.maxZ)) - minZ) / CELL);

  const centre = (cell) => ({
    x: minX + ((cell % columns) + 0.5) * CELL,
    z: minZ + (Math.floor(cell / columns) + 0.5) * CELL,
  });
  const isFree = ({ x, z }) =>
    !obstacles.some((rect) => x > rect.minX && x < rect.maxX && z > rect.minZ && z < rect.maxZ);
  const freeCells = new Set();
  for (let cell = 0; cell < columns * rows; cell += 1) {
    if (isFree(centre(cell))) freeCells.add(cell);
  }

  const isAvoided = (place, avoid) =>
    avoid !== null && Math.hypot(place.x - avoid.x, place.z - avoid.z) < avoid.radius;
  const canWalk = (from, to, avoid) =>
    isLineClear(obstacles, from, to) && !(avoid && distanceToLine(avoid, from, to) < avoid.radius);

  function nearestFreeCell({ x, z }, avoid) {
    let best = null;
    let bestDistance = Infinity;
    for (const cell of freeCells) {
      const point = centre(cell);
      if (isAvoided(point, avoid)) continue;
      const distance = Math.hypot(point.x - x, point.z - z);
      if (distance < bestDistance) {
        best = cell;
        bestDistance = distance;
      }
    }
    return best;
  }

  function neighbours(cell, avoid) {
    const column = cell % columns;
    return [
      column > 0 ? cell - 1 : -1,
      column < columns - 1 ? cell + 1 : -1,
      cell - columns,
      cell + columns,
    ].filter((next) => freeCells.has(next) && !isAvoided(centre(next), avoid));
  }

  return {
    /** Whether the walker can go straight from one place to another. */
    isClear: (from, to) => isLineClear(obstacles, from, to),

    /** Points to walk through in straight lines. Empty if there is no way. */
    findPath(from, to, avoid = null) {
      if (canWalk(from, to, avoid)) return [{ x: to.x, z: to.z }];

      // Search from the goal, so that every cell knows the next step to it.
      const start = nearestFreeCell(from, avoid);
      const goal = nearestFreeCell(to, avoid);
      if (start === null || goal === null) return [];
      // Somebody stands on the goal.
      if (isAvoided(to, avoid)) return [];
      const next = new Map([[goal, null]]);
      const queue = [goal];
      for (const cell of queue) {
        if (cell === start) break;
        for (const neighbour of neighbours(cell, avoid)) {
          if (next.has(neighbour)) continue;
          next.set(neighbour, cell);
          queue.push(neighbour);
        }
      }
      if (!next.has(start)) return [];

      const steps = [];
      for (let cell = start; cell !== null; cell = next.get(cell)) steps.push(centre(cell));

      // Cut the corners: always head for the farthest step in a clear line.
      const path = [];
      let position = from;
      let index = 0;
      while (index < steps.length) {
        let farthest = steps.length - 1;
        while (farthest > index && !canWalk(position, steps[farthest], avoid)) farthest -= 1;
        position = steps[farthest];
        path.push(position);
        index = farthest + 1;
      }
      return path;
    },

    /** The nearest place on foot where `isGood` is true, or null. */
    findPlace(from, isGood, avoid = null) {
      const start = nearestFreeCell(from, avoid);
      if (start === null) return null;
      const known = new Set([start]);
      for (const cell of known) {
        const place = centre(cell);
        if (isGood(place)) return place;
        // A set also visits what is added on the way.
        neighbours(cell, avoid).forEach((next) => known.add(next));
      }
      return null;
    },
  };
}
