import assert from 'node:assert/strict';
import { beforeEach, describe, test } from 'node:test';
import './helpers/canvas-stub.js';
import { createHomeowners } from '../src/homeowners.js';
import { buildHouse } from '../src/house.js';
import { createInteractions } from '../src/interactions.js';
import { LEVELS } from '../src/levels.js';
import { createNoise } from '../src/noise.js';
import { createPlayer } from '../src/player.js';
import { getStorey, STOREY_HEIGHT } from '../src/storeys.js';

const FRAME = 1 / 60;
const STILL = { right: 0, forward: 0, sneak: false, jump: false };
const SILENCE = { reaches: () => false };
const LAYOUT = LEVELS.find(({ upstairs }) => upstairs);

let house;
let noise;
let player;
let homeowners;
let interactions;
beforeEach(() => {
  house = buildHouse(LAYOUT);
  house.reset();
  noise = createNoise();
  player = createPlayer(noise);
  player.spawn(house.spawn);
  homeowners = createHomeowners(house);
  homeowners.reset({ mode: 'normal' });
  interactions = createInteractions({
    house,
    player,
    diamonds: { allFound: false },
    isStairsBusy: () => homeowners.isOnStairs,
  });
});

const standAt = ({ x, y = 0, z }) => player.position.set(x, y, z);
const movePlayer = (controls = {}) => player.update(FRAME, { ...STILL, ...controls }, 0, house.solids);

/** Let the homeowners live until `isDone`. Returns whether that happened in time. */
function runUntil(isDone, { seconds = 120, watched = player, heard = SILENCE } = {}) {
  for (let time = 0; time < seconds; time += FRAME) {
    if (isDone()) return true;
    house.messes.forEach((mess) => mess.animate(FRAME));
    homeowners.update(FRAME, watched, heard);
  }
  return false;
}

/** Climb from one end of the stairs to the other. Returns the seconds it took. */
function climbFrom(end) {
  standAt(end.landing);
  interactions.current().run();
  let seconds = 0;
  while (player.climbing) {
    movePlayer();
    seconds += FRAME;
    assert.ok(seconds < 5, 'The climb never ends');
  }
  return seconds;
}

describe('the player on the stairs', () => {
  test('goes up and down again', () => {
    const [bottom, top] = house.stairs.ends;
    standAt(bottom.landing);
    assert.equal(interactions.current().key, 'goUp');
    assert.ok(climbFrom(bottom) < 2);
    assert.equal(player.position.y, STOREY_HEIGHT);
    assert.equal(interactions.current().key, 'goDown');
    climbFrom(top);
    assert.equal(player.position.y, 0);
  });

  test('stands, jumps and lands upstairs', () => {
    climbFrom(house.stairs.ends[0]);
    movePlayer({ jump: true });
    assert.ok(player.position.y > STOREY_HEIGHT);
    for (let time = 0; time < 1; time += FRAME) movePlayer();
    assert.equal(player.position.y, STOREY_HEIGHT);
  });

  test('cannot jump through the ceiling', () => {
    standAt({ x: 8.4, y: 0.9, z: -2.6 });
    let highest = 0;
    for (let time = 0; time < 3; time += FRAME) {
      movePlayer({ jump: true });
      highest = Math.max(highest, player.position.y);
    }
    assert.ok(highest > 1);
    assert.equal(getStorey({ y: highest }), 0);
  });

  test('is drawn with upstairs only when the player is there', () => {
    assert.equal(house.showStoreys(player), false);
    const downstairs = house.fadeable.length;
    climbFrom(house.stairs.ends[0]);
    assert.equal(house.showStoreys(player), true);
    assert.ok(house.fadeable.length > downstairs);
  });

  test('uses nothing through the floor', () => {
    const [spot] = house.hidingSpots.filter(({ bounds }) => getStorey(bounds.min) === 1);
    const { x, z } = spot.bounds.getCenter(player.position.clone());
    standAt({ x, z });
    assert.notEqual(interactions.current()?.target, spot);
    standAt({ x, y: STOREY_HEIGHT, z });
    assert.equal(interactions.current().target, spot);
  });
});

describe('the homeowner on the stairs', () => {
  const getPosition = () => homeowners.positions[0];

  test('visits both storeys, and warns before coming', () => {
    assert.ok(runUntil(() => homeowners.arrivalStoreys.includes(1)));
    assert.equal(homeowners.isOnStairs, false);
    assert.equal(homeowners.getElsewhere({ position: { x: 0, y: STOREY_HEIGHT, z: 0 } }).place, 'stairs');
    let warned = 0;
    assert.ok(runUntil(() => {
      warned += FRAME;
      return getPosition().y === STOREY_HEIGHT;
    }));
    assert.ok(warned > 2, `Only ${warned} seconds of warning`);
    assert.equal(homeowners.getElsewhere(player).place, 'up');
    assert.ok(runUntil(() => getPosition().y === 0 && !homeowners.isOnStairs));
    assert.equal(homeowners.getElsewhere(player), null);
  });

  test('keeps the player off the stairs, and waits for a player who is on them', () => {
    standAt(house.stairs.ends[0].landing);
    const hiding = { position: player.position, hidden: true, sneaking: false };
    assert.ok(runUntil(() => homeowners.isOnStairs, { watched: hiding }));
    assert.equal(interactions.current().key, 'stairsBusy');
    assert.equal(interactions.current().run, null);

    homeowners.reset({ mode: 'normal' });
    const climbing = { ...hiding, climbing: true };
    assert.equal(runUntil(() => homeowners.isOnStairs, { watched: climbing, seconds: 40 }), false);
    assert.equal(runUntil(() => homeowners.isOnStairs, { watched: hiding, seconds: 5 }), true);
  });

  test('does not notice a player on the other storey, or one who has just climbed', () => {
    const { x, z } = getPosition();
    const visitor = { position: { x: x + 0.3, y: STOREY_HEIGHT, z }, hidden: false, sneaking: false };
    assert.equal(homeowners.update(FRAME, visitor, SILENCE), false);
    visitor.position.y = 0;
    visitor.safe = true;
    assert.equal(homeowners.update(FRAME, visitor, SILENCE), false);
    visitor.safe = false;
    assert.equal(homeowners.update(FRAME, visitor, SILENCE), true);
  });

  test('the player is safe for a moment after the stairs, and not for long', () => {
    climbFrom(house.stairs.ends[0]);
    movePlayer();
    assert.equal(player.safe, true);
    for (let time = 0; time < 1.1; time += FRAME) movePlayer();
    assert.equal(player.safe, false);
  });

  test('comes to look at a noise from the other storey', () => {
    const { x, z } = getPosition();
    // Right above the homeowner.
    noise.make(4.5, 0.3);
    for (let time = 0; time < 0.2; time += FRAME) noise.update(FRAME, { x, y: STOREY_HEIGHT, z });
    homeowners.update(FRAME, player, noise);
    assert.equal(homeowners.getElsewhere({ position: { y: STOREY_HEIGHT } }).curious, true);
    const place = noise.position;
    const isThere = () =>
      getPosition().y === STOREY_HEIGHT && Math.hypot(getPosition().x - place.x, getPosition().z - place.z) < 0.5;
    assert.ok(runUntil(isThere, { seconds: 40 }));
  });

  test('changes plans on the stairs without leaving them', () => {
    assert.ok(runUntil(() => homeowners.isOnStairs && getPosition().y > 1));
    // Downstairs, while the homeowner is on the way up.
    const [mess] = house.messes;
    mess.makeMess();
    let before = getPosition().y;
    const done = runUntil(() => {
      assert.ok(Math.abs(getPosition().y - before) < 0.2, 'The homeowner fell');
      before = getPosition().y;
      return !mess.needsCleaning;
    });
    assert.ok(done, 'The mess was never cleaned up');
    assert.equal(getPosition().y, 0);
  });

  test('cleans up a mess upstairs', () => {
    const mess = house.messes.at(-1);
    assert.equal(getStorey(mess.spill), 1);
    mess.makeMess();
    assert.ok(runUntil(() => !mess.needsCleaning));
    assert.equal(getStorey(getPosition()), 1);
  });
});
