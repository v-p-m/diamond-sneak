// Level progression. Levels are numbered from 1.

// Phase 5 replaces this with the number of houses defined in src/levels.js.
export const LEVEL_COUNT = 2;

let unlockedLevel = 1;

export function getUnlockedLevel() {
  return unlockedLevel;
}

/** Restore a saved value, ignoring anything that is not a valid level. */
export function restoreUnlockedLevel(value) {
  if (Number.isInteger(value) && value >= 1) {
    unlockedLevel = Math.min(value, LEVEL_COUNT);
  }
}

export function hasNextLevel(level) {
  return level < LEVEL_COUNT;
}

/** Unlock the level after the completed one. Replays never lose progress. */
export function completeLevel(level) {
  if (hasNextLevel(level)) {
    unlockedLevel = Math.max(unlockedLevel, level + 1);
  }
}
