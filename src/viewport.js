// The size of the screen, for decisions that CSS cannot make alone.

/**
 * Matches on phones, upright and on their side, and in windows as small as that.
 * src/style.css uses the same query for the menu background. Keep them the same.
 */
export const phoneScreen = window.matchMedia('(max-width: 767.98px), (max-height: 599.98px)');
