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

/** Finds ways around `solids` for a walker with the given radius. */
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

  function nearestFreeCell({ x, z }) {
    let best = null;
    let bestDistance = Infinity;
    for (const cell of freeCells) {
      const point = centre(cell);
      const distance = Math.hypot(point.x - x, point.z - z);
      if (distance < bestDistance) {
        best = cell;
        bestDistance = distance;
      }
    }
    return best;
  }

  function neighbours(cell) {
    const column = cell % columns;
    return [
      column > 0 ? cell - 1 : -1,
      column < columns - 1 ? cell + 1 : -1,
      cell - columns,
      cell + columns,
    ].filter((next) => freeCells.has(next));
  }

  return {
    /** Whether the walker fits in a place. */
    isFree,

    /** Points to walk through in straight lines. Empty if there is no way. */
    findPath(from, to) {
      if (isLineClear(obstacles, from, to)) return [{ x: to.x, z: to.z }];

      // Search from the goal, so that every cell knows the next step to it.
      const start = nearestFreeCell(from);
      const goal = nearestFreeCell(to);
      const next = new Map([[goal, null]]);
      const queue = [goal];
      for (const cell of queue) {
        if (cell === start) break;
        for (const neighbour of neighbours(cell)) {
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
        while (farthest > index && !isLineClear(obstacles, position, steps[farthest])) farthest -= 1;
        position = steps[farthest];
        path.push(position);
        index = farthest + 1;
      }
      return path;
    },
  };
}
