// Which hints the player has seen, and the box that shows them. A hint is shown by
// itself only once, also after a new try, in another house or on another day. It is
// saved with the rest of the game, after consent, see save() in src/main.js.

// How long a hint stays, unless the player closes it.
const HINT_SECONDS = 5;
// Time to read a hint, also when the player is quicker than the hint.
const SHORTEST_SECONDS = 1.5;
// A break before the next hint, so that it does not look like the same one.
const GAP_SECONDS = 1;

const seenHints = new Set();
let onSeen = () => {};

/**
 * What has just happened, or a rule of today's challenge, and not a hint that
 * teaches something. The player needs to know it every time.
 */
const isMessage = (key) => key.startsWith('hint-caught') || key.startsWith('twist-');

/** The keys of the hints seen so far, for saving. */
export const getSeenHints = () => [...seenHints];

/** Saves can be old or damaged. Anything that is not a key is ignored. */
export function restoreSeenHints(saved) {
  if (!Array.isArray(saved)) return;
  for (const key of saved) if (typeof key === 'string') seenHints.add(key);
}

/** Show every hint once more, such as for a new player. */
export function resetSeenHints() {
  seenHints.clear();
}

/** Call `listener` whenever a hint is shown for the first time. */
export function onHintSeen(listener) {
  onSeen = listener;
}

/** Shows one hint at a time, for a while. */
export function createHintBox() {
  let hint = null;
  let shownSeconds = 0;
  let gap = 0;
  // The messages shown since clear().
  const told = new Set();

  const isNew = (key) => !(isMessage(key) ? told : seenHints).has(key);

  function show(key) {
    hint = key;
    shownSeconds = 0;
    if (isMessage(key)) {
      told.add(key);
    } else {
      seenHints.add(key);
      onSeen();
    }
  }

  return {
    /** The key of the text to show now, or null. */
    get hint() {
      return hint;
    },

    /** Advance one frame. `wanted` lists the keys that are useful now, the first one first. */
    update(delta, wanted) {
      if (hint !== null) {
        shownSeconds += delta;
        const isUseful = wanted.includes(hint);
        if (shownSeconds < (isUseful ? HINT_SECONDS : SHORTEST_SECONDS)) return;
        hint = null;
        // After something the player has done, the next hint may come at once.
        gap = isUseful ? GAP_SECONDS : 0;
      } else {
        gap = Math.max(gap - delta, 0);
      }
      if (gap > 0) return;
      const next = wanted.find(isNew);
      if (next !== undefined) show(next);
    },

    /** The player has closed the hint. */
    dismiss() {
      if (hint === null) return;
      hint = null;
      gap = GAP_SECONDS;
    },

    /** Start with an empty box, in a new place or for an important message. */
    clear() {
      hint = null;
      gap = 0;
      told.clear();
    },
  };
}
