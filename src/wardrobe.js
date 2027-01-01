// Which hats, clothes and colours of the car there are, how many stars open them, and
// what the player has chosen. The models are in src/outfits.js, the colours in
// src/car.js, and the names in src/i18n.js under `hat-<id>`, `outfit-<id>` and `car-<id>`.

// `stars` is the sum of the best stars of every house. The first item of each
// list is open from the start. The lists take turns, so that something
// new opens every few stars. `icon` is a name from src/icons.js.
export const WARDROBE = {
  hat: [
    { id: 'beanie', stars: 0, icon: 'beanie' },
    { id: 'cap', stars: 2, icon: 'cap' },
    { id: 'bunny', stars: 5, icon: 'bunny' },
    { id: 'chef', stars: 8, icon: 'chef' },
    { id: 'wizard', stars: 12, icon: 'wizard' },
    { id: 'crown', stars: 18, icon: 'crown' },
  ],
  outfit: [
    { id: 'classic', stars: 0, icon: 'backpack' },
    { id: 'sport', stars: 3, icon: 'ball' },
    { id: 'bee', stars: 6, icon: 'bee' },
    { id: 'dino', stars: 10, icon: 'dino' },
    { id: 'space', stars: 15, icon: 'rocket' },
    { id: 'hero', stars: 21, icon: 'bolt' },
  ],
  car: [
    { id: 'red', stars: 0, icon: 'car' },
    { id: 'blue', stars: 4, icon: 'carBlue' },
    { id: 'green', stars: 9, icon: 'carGreen' },
    { id: 'pink', stars: 14, icon: 'carPink' },
    { id: 'purple', stars: 20, icon: 'carPurple' },
    { id: 'gold', stars: 25, icon: 'carGold' },
  ],
};

/** What is changed in one dialog: at the wardrobe of the home, and at its paint pots. */
export const WARDROBE_ROOMS = { clothes: ['hat', 'outfit'], car: ['car'] };

const KINDS = Object.keys(WARDROBE);

const look = Object.fromEntries(KINDS.map((kind) => [kind, WARDROBE[kind][0].id]));

/** What the player has chosen, as { hat, outfit, car }. */
export function getLook() {
  return { ...look };
}

/** Choose an item. Does nothing if there are not enough stars for it. */
export function wear(kind, id, totalStars) {
  const item = WARDROBE[kind].find((candidate) => candidate.id === id);
  if (item && item.stars <= totalStars) look[kind] = id;
}

/** Restore a saved look, ignoring anything unknown or still locked. */
export function restoreLook(saved, totalStars) {
  KINDS.forEach((kind) => wear(kind, saved?.[kind], totalStars));
}

/** The items that open when the stars grow from `before` to `after`. */
export function getNewItems(before, after) {
  return KINDS.flatMap((kind) =>
    WARDROBE[kind]
      .filter(({ stars }) => stars > before && stars <= after)
      .map((item) => ({ ...item, kind })),
  );
}
