// Ways through the whole house, also from one storey to the other.

import { createPathFinder } from './floorplan.js';
import { getStorey } from './storeys.js';

/** `storeys` and `stairs` come from src/house.js. The walker has a key to every door. */
export function createRouteFinder({ storeys, stairs }, radius) {
  const finders = storeys.map(({ solids }) =>
    createPathFinder(solids.filter(({ isDoor }) => !isDoor), radius),
  );

  return {
    /** Whether the walker fits in a place. */
    isFree: (place) => finders[getStorey(place)].isFree(place),

    /**
     * Points to walk through in straight lines. Empty if there is no way. The
     * point at the other end of the stairs has `climb: true` and a height `y`.
     */
    findRoute(from, to) {
      const [start, goal] = [getStorey(from), getStorey(to)];
      if (start === goal) return finders[start].findPath(from, to);
      if (!stairs) return [];
      const bottom = stairs.ends[start].landing;
      const top = stairs.ends[goal].landing;
      const before = finders[start].findPath(from, bottom);
      const after = finders[goal].findPath(top, to);
      if (before.length === 0 || after.length === 0) return [];
      return [...before, { ...top, climb: true }, ...after];
    },
  };
}
