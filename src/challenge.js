// The daily challenge: one house a day with a twist. Everything follows from the
// date, so everybody gets the same challenge without a server. Badges are kept
// apart from the stars and the unlocked houses in src/progress.js.

import { LEVELS } from './levels.js';

// Every twist takes something away. src/game.js knows what each one means, and
// the texts are the `twist-` keys in src/i18n.js.
export const TWISTS = ['running', 'lights', 'hiding', 'messes'];

const DAY_MS = 24 * 60 * 60 * 1000;

let badges = 0;
// The number of the day that gave the latest badge.
let lastBadgeDay = null;

/** Random numbers from 0 to 1 that are the same on every device. */
function createRandom(seed) {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), state | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 2 ** 32;
  };
}

/** All the houses in the order of one round. */
function shuffleHouses(round) {
  const random = createRandom(round);
  const houses = LEVELS.map((_, index) => index + 1);
  for (let last = houses.length - 1; last > 0; last -= 1) {
    const other = Math.floor(random() * (last + 1));
    [houses[last], houses[other]] = [houses[other], houses[last]];
  }
  return houses;
}

/**
 * The challenge of a date, as { day, level, twist }. Uses the date that the
 * player sees in their own calendar. Every house comes once in a round, and
 * neither the house nor the twist is the same on two days in a row.
 */
export function getChallenge(date) {
  // Counted from the calendar date alone, so summer time cannot move it.
  const day = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY_MS;
  const round = Math.floor(day / LEVELS.length);
  const houses = shuffleHouses(round);
  if (houses[0] === shuffleHouses(round - 1).at(-1)) {
    [houses[0], houses[1]] = [houses[1], houses[0]];
  }
  const level = houses[day % LEVELS.length];
  const twist = TWISTS[day % TWISTS.length];
  // Two steps on is a twist that comes neither the day before nor the day after.
  const isUnfair = twist === 'hiding' && LEVELS[level - 1].needsHiding;
  return { day, level, twist: isUnfair ? TWISTS[(day + 2) % TWISTS.length] : twist };
}

export function getBadges() {
  return badges;
}

/** Whether the challenge of a day has already given its badge. */
export function hasBadge({ day }) {
  return lastBadgeDay === day;
}

/** Give the badge of a challenge. Returns false if the player already has it. */
export function completeChallenge(challenge) {
  if (hasBadge(challenge)) return false;
  badges += 1;
  lastBadgeDay = challenge.day;
  return true;
}

/** The part of the save that belongs to the challenges. */
export function getChallengeSave() {
  return { badges, lastBadgeDay };
}

/** Restore saved badges, ignoring anything that is not valid. */
export function restoreChallenge(saved) {
  if (!Number.isInteger(saved?.badges) || saved.badges < 1) return;
  if (!Number.isInteger(saved.lastBadgeDay)) return;
  ({ badges, lastBadgeDay } = saved);
}
