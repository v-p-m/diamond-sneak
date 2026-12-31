// Ways through the whole house, also from one storey to the other.

import { createPathFinder } from './floorplan.js';
import { getStorey } from './storeys.js';

/** `storeys` and `stairs` come from src/house.js. The walker has a key to every door. */
export function createRouteFinder({ storeys, stairs }, radius) {
  const finders = storeys.map(({ solids }) =>
    createPathFinder(solids.filter(({ isDoor }) => !isDoor), radius),
  );

  return {
    /** Whether the walker can go straight to another place on the same storey. */
    isClear: (from, to) => finders[getStorey(from)].isClear(from, to),

    /** The nearest place on the same storey where `isGood` is true, or null. */
    findPlace: (from, isGood, avoid) => finders[getStorey(from)].findPlace(from, isGood, avoid),

    /**
     * Points to walk through in straight lines. Empty if there is no way. The
     * point at the other end of the stairs has `climb: true` and a height `y`.
     * `avoid` is somebody to walk around, on the storey of `from`.
     */
    findRoute(from, to, avoid) {
      const [start, goal] = [getStorey(from), getStorey(to)];
      if (start === goal) return finders[start].findPath(from, to, avoid);
      if (!stairs) return [];
      const bottom = stairs.ends[start].landing;
      const top = stairs.ends[goal].landing;
      const before = finders[start].findPath(from, bottom, avoid);
      const after = finders[goal].findPath(top, to);
      if (before.length === 0 || after.length === 0) return [];
      return [...before, { ...top, climb: true }, ...after];
    },
  };
}
