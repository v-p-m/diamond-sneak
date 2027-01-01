// Short hints for new players, in houses with `tutorial: true`. This knows which
// ones are still useful, and src/hints.js shows each of them once. Other houses can
// show one hint about their new idea, see `intro` in src/levels.js. The texts are
// the `hint-` keys in src/i18n.js.

// In showing order. `goal` is how much of the measured thing counts as done.
// Hints without one only tell something. Those with `outdoors` come already in
// the yard.
const STEPS = [
  { key: 'move', measure: 'walked', goal: 2, outdoors: true },
  { key: 'look', measure: 'turned', goal: 0.5, outdoors: true },
  { key: 'diamonds', measure: 'diamonds', goal: 1 },
  { key: 'light' },
  { key: 'sneak', measure: 'sneaked', goal: 1 },
  { key: 'jump', measure: 'jumped', goal: 1 },
  { key: 'hide', measure: 'hidden', goal: 1 },
  { key: 'mess', measure: 'messes', goal: 1 },
];
const NOTHING_DONE = { walked: 0, turned: 0, diamonds: 0, sneaked: 0, jumped: 0, hidden: 0, messes: 0 };

/** Remembers between tries what the player has done already. */
export function createTutorial() {
  const done = { ...NOTHING_DONE };
  let last = null;

  const isDone = ({ measure, goal }) => measure !== undefined && done[measure] >= goal;

  return {
    /** The keys of the hints that are still useful, in order. Only some are for the yard. */
    getHints(isOutdoors) {
      return STEPS.filter((step) => !isDone(step) && (step.outdoors || !isOutdoors)).map(({ key }) => `hint-${key}`);
    },

    /** Start a new try. Jumping back to the start is not walking. */
    restart() {
      last = null;
    },

    /** Forget what the player has done, for a new player. */
    reset() {
      Object.assign(done, NOTHING_DONE);
      last = null;
    },

    /** Measure what the player does, once a frame. */
    update({ player, yaw, diamondsFound, messesMade }) {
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
    },
  };
}
