// Short hints for new players, one at a time, in houses with `tutorial: true`.
// A hint goes away when the player has done what it says, or after a while, so
// nobody gets stuck. Other houses can show one hint about their new idea, see
// `intro` in src/levels.js. The texts are the `hint-` keys in src/i18n.js.

// Time to read a hint, also when the player is quicker than the hint.
const SHORTEST_SECONDS = 1.5;

// In showing order. `goal` is how much of the measured thing counts as done.
// Hints without one only tell something. `seconds` is the longest time to show.
// Those with `outdoors` come already in the yard.
const STEPS = [
  { key: 'move', measure: 'walked', goal: 2, seconds: 20, outdoors: true },
  { key: 'look', measure: 'turned', goal: 0.5, seconds: 10, outdoors: true },
  { key: 'diamonds', measure: 'diamonds', goal: 1, seconds: 12 },
  { key: 'light', seconds: 7 },
  { key: 'sneak', measure: 'sneaked', goal: 1, seconds: 12 },
  { key: 'jump', measure: 'jumped', goal: 1, seconds: 10 },
  { key: 'hide', measure: 'hidden', goal: 1, seconds: 15 },
  { key: 'mess', measure: 'messes', goal: 1, seconds: 15 },
];

/**
 * Keeps its place between tries, so a player who gets caught does not have to
 * read the same hints again.
 */
export function createTutorial() {
  const done = { walked: 0, turned: 0, diamonds: 0, sneaked: 0, jumped: 0, hidden: 0, messes: 0 };
  let index = 0;
  let shownSeconds = 0;
  let last = null;

  const isDone = ({ measure, goal }) => measure !== undefined && done[measure] >= goal;

  function measure({ player, yaw, diamondsFound, messesMade }) {
    const { x, y, z } = player.position;
    if (last) {
      const distance = Math.hypot(x - last.x, z - last.z);
      done.walked += distance;
      if (player.sneaking) done.sneaked += distance;
      done.turned += Math.abs(yaw - last.yaw);
    }
    last = { x, z, yaw };
    if (y > 0.3) done.jumped = 1;
    if (player.hidden) done.hidden = 1;
    done.diamonds = Math.max(done.diamonds, diamondsFound);
    done.messes = Math.max(done.messes, messesMade);
  }

  return {
    /** The key of the hint to show now, or null after the last one. */
    get hint() {
      return STEPS[index]?.key ?? null;
    },

    /** Whether the hint to show now is one for the yard. */
    get isOutdoors() {
      return STEPS[index]?.outdoors ?? false;
    },

    /** Start a new try. Jumping back to the start is not walking. */
    restart() {
      last = null;
    },

    /** Advance one frame. */
    update(delta, facts) {
      if (index === STEPS.length) return;
      measure(facts);
      shownSeconds += delta;
      const step = STEPS[index];
      if (shownSeconds < (isDone(step) ? SHORTEST_SECONDS : step.seconds)) return;
      shownSeconds = 0;
      index += 1;
      // Skip what the player has already found out.
      while (index < STEPS.length && isDone(STEPS[index])) index += 1;
    },
  };
}
