import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { LEVELS } from '../src/levels.js';
import { MY_HOUSE_FRONTS } from '../src/my-houses.js';
import { getWayPoint, isAtLot, isInAreas, PLOT_WIDTH, TOWN, TOWN_BUILDINGS, TOWN_PLACES } from '../src/town.js';

const { streets, crossStreets, houseLots, shopLots, myHouseLots, buildings, places } = TOWN;
const allLots = [...houseLots, ...Object.values(shopLots), ...myHouseLots, ...buildings, ...places];

describe('the map of the town', () => {
  test('has a lot for every house and building, and the home on a corner before the café and the park', () => {
    assert.ok(houseLots.length >= LEVELS.filter(({ shop }) => !shop).length);
    assert.deepEqual(Object.keys(shopLots), LEVELS.flatMap(({ shop }) => shop ?? []));
    assert.equal(myHouseLots.length, MY_HOUSE_FRONTS.length);
    assert.deepEqual(buildings.map(({ kind }) => kind).sort(), Object.values(TOWN_BUILDINGS).sort());
    const [corner, cafe, park] = places;
    assert.deepEqual(places.map(({ kind }) => kind), [TOWN_PLACES.HOME, TOWN_PLACES.CAFE, TOWN_PLACES.PARK]);
    assert.ok(crossStreets.some(({ maxX }) => maxX === corner.x - PLOT_WIDTH / 2));
    assert.deepEqual([cafe.x, cafe.z], [corner.x + PLOT_WIDTH, corner.z]);
    assert.deepEqual([park.x, park.z], [cafe.x + PLOT_WIDTH, cafe.z]);
  });

  test('no lots overlap each other or a cross street, and each one is at a street', () => {
    allLots.forEach((lot, index) => {
      assert.ok(streets.some(({ minZ }) => minZ === lot.z));
      for (const { minX, maxX } of crossStreets) {
        assert.ok(lot.x + PLOT_WIDTH / 2 <= minX || lot.x - PLOT_WIDTH / 2 >= maxX);
      }
      allLots.slice(index + 1).forEach((other) => {
        assert.ok(other.z !== lot.z || Math.abs(other.x - lot.x) >= PLOT_WIDTH);
      });
    });
  });

  test('the way leads from everywhere to every lot, without turning back', () => {
    const areas = [...streets, ...crossStreets];
    const { area } = TOWN;
    for (const lot of allLots) {
      for (let x = area.minX + 2; x < area.maxX; x += 9) {
        for (let z = area.minZ + 2; z < area.maxZ; z += 5) {
          const place = { x, z };
          if (!isInAreas(areas, place)) continue;
          let last = { x: 0, z: 0 };
          let steps = 0;
          while (!isAtLot(place, lot)) {
            const way = getWayPoint(place, lot);
            const length = Math.hypot(way.x - place.x, way.z - place.z);
            const step = { x: (way.x - place.x) / length, z: (way.z - place.z) / length };
            assert.ok(step.x * last.x + step.z * last.z > -0.8, `turned back at ${place.x}, ${place.z}`);
            last = step;
            place.x += step.x;
            place.z += step.z;
            steps += 1;
            assert.ok(steps < 300, `lost at ${place.x}, ${place.z}`);
            assert.ok(isInAreas(areas, place), `off the street at ${place.x}, ${place.z}`);
          }
        }
      }
    }
  });
});
