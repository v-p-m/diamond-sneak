// Level progression and stars. Levels are numbered from 1.

import { LEVELS } from './levels.js';

export const LEVEL_COUNT = LEVELS.length;
export const MAX_STARS = LEVEL_COUNT * 3;

let unlockedLevel = 1;
// The most stars from one try, for each level.
const bestStars = LEVELS.map(() => 0);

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

/** The newest open house while it is not finished yet, or null after the last one. */
export function getNextGoal() {
  return bestStars[unlockedLevel - 1] === 0 ? unlockedLevel : null;
}

/**
 * The three stars of a level, and whether a try earns them. `seconds` and
 * `noticed` describe the try. The first star is for escaping.
 */
export function rateRun(level, { seconds, noticed }) {
  const { targetSeconds } = LEVELS[level - 1];
  return [
    { goal: 'escape', earned: true },
    { goal: 'unseen', earned: !noticed },
    { goal: 'fast', earned: seconds <= targetSeconds, targetSeconds },
  ];
}

/** Best result of every level, in order. */
export function getBestStars() {
  return [...bestStars];
}

/** The best results of all levels together. */
export function getTotalStars() {
  return bestStars.reduce((sum, stars) => sum + stars, 0);
}

/**
 * Restore saved stars, ignoring anything that is not valid. Call this after
 * restoreUnlockedLevel().
 */
export function restoreBestStars(values) {
  bestStars.forEach((_, index) => {
    const stars = Array.isArray(values) ? values[index] : 0;
    if (Number.isInteger(stars) && stars >= 0 && stars <= 3) bestStars[index] = stars;
    // Saves from before the stars: an earlier house has been escaped from.
    if (index + 1 < unlockedLevel) bestStars[index] = Math.max(bestStars[index], 1);
    // Saves from before the next house was built: it opens now.
    if (bestStars[index] > 0 && hasNextLevel(index + 1)) {
      unlockedLevel = Math.max(unlockedLevel, index + 2);
    }
  });
}

/**
 * Keep the stars if they are the best so far, and unlock the next level.
 * Replays never lose progress.
 */
export function completeLevel(level, result) {
  const stars = rateRun(level, result).filter(({ earned }) => earned).length;
  bestStars[level - 1] = Math.max(bestStars[level - 1], stars);
  if (hasNextLevel(level)) {
    unlockedLevel = Math.max(unlockedLevel, level + 1);
  }
}
