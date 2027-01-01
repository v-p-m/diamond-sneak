// The map of the town: where the streets, the cross streets and the lots are, and the
// way through them. Streets run along x and cross streets along z. src/street.js builds
// what is seen of it.

// Along x, from one lot to the next.
export const PLOT_WIDTH = 15;
export const PAVEMENT = 2.4;
// Along z from the fence, and the same across a cross street.
export const ROAD = { near: PAVEMENT, far: 11.6 };
// The road with both pavements.
export const STREET_WIDTH = 14;
// From one street to the next. There is room for a house and for the camera behind it.
const STREET_DISTANCE = 30;

// Each street from left to right, and from the back to the front. A gap is a cross
// street. Lots are for the next house of src/levels.js, for the next one that the player
// has built, for a shop of src/levels.js, for a building that nobody can enter, or for a
// place to walk into from the street.
const HOUSE = 'house';
const MY_HOUSE = 'myHouse';
/** The same as `shop` of a level. */
const BAKERY = 'bakery';
/** The buildings of src/town-buildings.js. */
export const TOWN_BUILDINGS = {
  TOWNHOUSES: 'townhouses',
  FLOWER_SHOP: 'flowerShop',
};
/**
 * The places of src/town-places.js. The hedge between the café and the park has a gap, and
 * HOME is where the player changes clothes and paints the car.
 */
export const TOWN_PLACES = { CAFE: 'cafe', PARK: 'park', HOME: 'home' };
const { TOWNHOUSES, FLOWER_SHOP } = TOWN_BUILDINGS;
const { CAFE, PARK, HOME } = TOWN_PLACES;
const STREETS = [
  [[MY_HOUSE, MY_HOUSE, MY_HOUSE], [HOME, CAFE, PARK]],
  [[HOUSE, HOUSE, HOUSE], [HOUSE, HOUSE, FLOWER_SHOP]],
  [[BAKERY, HOUSE, HOUSE], [HOUSE, HOUSE, HOUSE]],
  [[HOUSE, HOUSE, TOWNHOUSES], [HOUSE, HOUSE, HOUSE]],
];
const LOTS_IN_BLOCK = STREETS[0][0].length;
const BLOCK_WIDTH = LOTS_IN_BLOCK * PLOT_WIDTH;
// The gate of the first house is at x = 0 and z = 0.
const FIRST_BLOCK_X = -PLOT_WIDTH / 2;
const FIRST_STREET_Z = -STREET_DISTANCE;

// This close to the middle of a cross street, the car can turn there.
const CORNER_REACH = 5.7;

/**
 * The streets and cross streets are rectangles on the ground, { minX, maxX, minZ, maxZ },
 * and the fence of a street is at its `minZ`. `blocks` are between the cross streets, as
 * { minX, maxX }. Lots are { x, z }, the middle of their gate, or of their edge along the
 * street. `shopLots` has one for each `shop` of the levels. `buildings` are lots too, with
 * the `kind`, and so are `places`.
 */
function createMap() {
  const blocks = STREETS[0].map((_, index) => {
    const minX = FIRST_BLOCK_X + index * (BLOCK_WIDTH + STREET_WIDTH);
    return { minX, maxX: minX + BLOCK_WIDTH };
  });
  const minX = blocks[0].minX - STREET_WIDTH;
  const maxX = blocks.at(-1).maxX + STREET_WIDTH;
  const streets = STREETS.map((_, index) => {
    const minZ = FIRST_STREET_Z + index * STREET_DISTANCE;
    return { minX, maxX, minZ, maxZ: minZ + STREET_WIDTH };
  });
  const [minZ, maxZ] = [streets[0].minZ, streets.at(-1).maxZ];
  const crossStreets = [minX, ...blocks.map((block) => block.maxX)].map((left) => ({
    minX: left,
    maxX: left + STREET_WIDTH,
    minZ,
    maxZ,
  }));
  const lots = { [HOUSE]: [], [MY_HOUSE]: [] };
  const shopLots = { [BAKERY]: null };
  const buildings = [];
  const places = [];
  STREETS.forEach((street, row) =>
    street.forEach((block, column) =>
      block.forEach((use, index) => {
        const lot = { x: blocks[column].minX + (index + 0.5) * PLOT_WIDTH, z: streets[row].minZ };
        if (lots[use]) lots[use].push(lot);
        else if (use in shopLots) shopLots[use] = lot;
        else if (Object.values(TOWN_PLACES).includes(use)) places.push({ ...lot, kind: use });
        else buildings.push({ ...lot, kind: use });
      }),
    ),
  );
  return {
    area: { minX, maxX, minZ, maxZ },
    streets,
    crossStreets,
    blocks,
    houseLots: lots[HOUSE],
    shopLots,
    myHouseLots: lots[MY_HOUSE],
    buildings,
    places,
  };
}

export const TOWN = createMap();

/** `areas` are rectangles on the ground, as { minX, maxX, minZ, maxZ }. */
export const isInAreas = (areas, { x, z }) =>
  areas.some(({ minX, maxX, minZ, maxZ }) => x >= minX && x <= maxX && z >= minZ && z <= maxZ);

const isAlong = ({ minZ, maxZ }, z) => z >= minZ && z <= maxZ;
const getMiddleX = ({ minX, maxX }) => (minX + maxX) / 2;

/** Whether { x, z } is on the street in front of the `lot`, or behind its fence. */
export const isAtLot = ({ x, z }, lot) =>
  Math.abs(x - lot.x) < PLOT_WIDTH / 2 && z > lot.z - PLOT_WIDTH / 2 && z < lot.z + STREET_WIDTH;

/** Where to drive next from { x, z } on the way to a lot: straight ahead, or to a corner. */
export function getWayPoint({ x, z }, lot) {
  const street = TOWN.streets.find((area) => isAlong(area, z));
  if (street?.minZ === lot.z) return { x: lot.x, z: lot.z };
  let best = null;
  let shortest = Infinity;
  for (const crossStreet of TOWN.crossStreets) {
    const middle = getMiddleX(crossStreet);
    const distance = Math.abs(x - middle);
    const isHere = distance < CORNER_REACH;
    // Between two streets there is only the cross street that the car is on. At a corner,
    // turning there is never given up for another corner that is as good.
    let way = distance;
    if (street) way += Math.abs(lot.x - middle) - (isHere ? CORNER_REACH * 2 : 0);
    if (way >= shortest) continue;
    shortest = way;
    best = isHere || !street
      ? { x: middle, z: lot.z + STREET_WIDTH / 2 }
      : { x: middle, z };
  }
  return best;
}
