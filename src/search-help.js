// Helps a player who cannot find the last diamonds. After a while without finding
// one, src/game.js shows a hint, and src/diamonds.js a beam of light through the
// walls. The texts are the `hint-search` keys in src/i18n.js.

import { getStorey, isSameStorey } from './storeys.js';

// Only for the last ones. Before that, there is still plenty to find.
const LAST_DIAMONDS = 2;
const SEARCH_SECONDS = 30;

export function createSearchHelp() {
  let seconds = 0;
  let lastCount = null;

  return {
    /** Whether the player needs help now. */
    get active() {
      return seconds >= SEARCH_SECONDS;
    },

    /** Start a new try. */
    reset() {
      seconds = 0;
      lastCount = null;
    },

    /** Advance one frame. `missing` lists the places of the diamonds not found yet. */
    update(delta, { missing, hidden }) {
      if (missing.length !== lastCount) seconds = 0;
      lastCount = missing.length;
      const isSearching = missing.length > 0 && missing.length <= LAST_DIAMONDS;
      // Waiting in a wardrobe is not searching.
      if (isSearching && !hidden) seconds += delta;
    },

    /** The key of the hint for a player at `position`, or null. */
    getHint(missing, position) {
      if (!this.active) return null;
      if (missing.some((place) => isSameStorey(place, position))) return 'hint-search';
      return getStorey(position) === 0 ? 'hint-search-up' : 'hint-search-down';
    },
  };
}
