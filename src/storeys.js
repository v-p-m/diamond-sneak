// The storeys of a house. Storey 0 is the ground floor and storey 1 is upstairs.
// Everything stands at its real height, so the height of a place tells its storey.

/** From the floor downstairs to the floor upstairs. */
export const STOREY_HEIGHT = 3.2;
// What stops a jump downstairs, although the floor above is not drawn then. It
// also keeps the player from getting upstairs without the stairs.
export const CEILING_HEIGHT = 3.1;

/**
 * The storey of a place. Without a height it is on the ground floor. Only what is
 * above the ceiling is upstairs: a diamond floating over a tall box, or a player
 * jumping on one, is still downstairs.
 */
export const getStorey = ({ y = 0 }) => (y > CEILING_HEIGHT ? 1 : 0);

/** The height of the floor of the storey that a place is in. */
export const getFloorY = (place) => getStorey(place) * STOREY_HEIGHT;

export const isSameStorey = (a, b) => getStorey(a) === getStorey(b);
