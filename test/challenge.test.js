import './helpers/canvas-stub.js';
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import * as THREE from 'three';
import { getChallenge, TWISTS } from '../src/challenge.js';
import { buildHouse } from '../src/house.js';
import { STRINGS } from '../src/i18n.js';
import { createInteractions } from '../src/interactions.js';
import { LEVELS } from '../src/levels.js';

const YEAR = 365;
const challenges = Array.from({ length: 3 * YEAR }, (_, index) =>
  getChallenge(new Date(2027, 0, 1 + index)),
);

let copies = 0;
/** A new copy of the module, as after opening the game again. */
function load() {
  copies += 1;
  return import(`../src/challenge.js?copy=${copies}`);
}

test('the whole day has the same challenge, and midnight changes it', () => {
  const start = getChallenge(new Date(2027, 2, 28, 0, 0));
  assert.deepEqual(getChallenge(new Date(2027, 2, 28, 23, 59)), start);
  assert.equal(getChallenge(new Date(2027, 2, 29, 0, 0)).day, start.day + 1);
});

test('the same date gives the same challenge in every time zone', () => {
  const before = process.env.TZ;
  const seen = ['Pacific/Kiritimati', 'Europe/Helsinki', 'UTC', 'Pacific/Pago_Pago'].map((zone) => {
    process.env.TZ = zone;
    return getChallenge(new Date(2027, 6, 1, 12));
  });
  if (before === undefined) delete process.env.TZ;
  else process.env.TZ = before;
  seen.forEach((challenge) => assert.deepEqual(challenge, seen[0]));
});

test('the challenge of a date never changes by accident', () => {
  // Update these only when a new house changes the order on purpose.
  const { level, twist } = getChallenge(new Date(2027, 0, 1));
  assert.deepEqual({ level, twist }, { level: 11, twist: 'messes' });
});

test('two days in a row have a different house and a different twist', () => {
  challenges.slice(1).forEach((challenge, index) => {
    const yesterday = challenges[index];
    assert.equal(challenge.day, yesterday.day + 1);
    assert.notEqual(challenge.level, yesterday.level);
    assert.notEqual(challenge.twist, yesterday.twist);
  });
});

test('every house gets every twist that is fair in it', () => {
  LEVELS.forEach(({ needsHiding }, index) => {
    const seen = new Set(challenges.filter(({ level }) => level === index + 1).map(({ twist }) => twist));
    const fair = TWISTS.filter((twist) => !(needsHiding && twist === 'hiding'));
    assert.deepEqual([...seen].sort(), [...fair].sort());
  });
});

test('every twist has a text', () => {
  for (const twist of TWISTS) assert.ok(STRINGS.en[`twist-${twist}`], twist);
});

test('a challenge gives one badge a day', async () => {
  const { completeChallenge, getBadges, hasBadge } = await load();
  assert.equal(completeChallenge(challenges[0]), true);
  assert.equal(completeChallenge(challenges[0]), false);
  assert.equal(getBadges(), 1);
  assert.equal(hasBadge(challenges[1]), false);
  assert.equal(completeChallenge(challenges[1]), true);
  assert.equal(getBadges(), 2);
});

test('badges are restored, and wrong values are ignored', async () => {
  const first = await load();
  first.completeChallenge(challenges[0]);
  const later = await load();
  later.restoreChallenge(JSON.parse(JSON.stringify(first.getChallengeSave())));
  assert.equal(later.getBadges(), 1);
  assert.equal(later.hasBadge(challenges[0]), true);
  for (const wrong of [undefined, null, 3, { badges: '5', lastBadgeDay: 1 }, { badges: -1, lastBadgeDay: 1 }, { badges: 2 }]) {
    const fresh = await load();
    fresh.restoreChallenge(wrong);
    assert.equal(fresh.getBadges(), 0);
  }
});

describe('what a twist takes away', () => {
  const house = buildHouse(LEVELS[0]);
  const player = { position: new THREE.Vector3(), setHidden() {} };
  const interactions = createInteractions({ house, player, diamonds: { allFound: false } });
  /** What E does right next to something, with a twist. */
  function getAction({ bounds }, twist) {
    bounds.getCenter(player.position).setY(0);
    interactions.reset(twist);
    return interactions.current()?.key;
  }

  test('hiding', () => {
    const [spot] = house.hidingSpots;
    assert.equal(getAction(spot), 'hide');
    assert.notEqual(getAction(spot, 'hiding'), 'hide');
  });

  test('messes', () => {
    const [mess] = house.messes;
    assert.equal(getAction(mess), 'messUp');
    assert.notEqual(getAction(mess, 'messes'), 'messUp');
  });

  test('lights, and they are back in the next normal try', () => {
    for (const layout of [LEVELS[0], LEVELS.find(({ night }) => night)]) {
      const dark = buildHouse(layout);
      dark.reset({ power: false });
      assert.equal(dark.isNight, true);
      assert.equal(dark.isDarkAt(layout.spawn), true);
      assert.ok(dark.lights.every(({ isOn }) => !isOn));
      dark.reset();
      assert.equal(dark.isNight, layout.night ?? false);
      assert.equal(dark.isDarkAt(layout.spawn), false);
    }
  });
});
