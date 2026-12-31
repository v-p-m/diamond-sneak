// Plays a whole house by sneaking, against the homeowners and robots of the
// game. The player here knows the future, so this shows that a house can be
// finished without being seen, and not how hard that is.

import './canvas-stub.js';
import * as THREE from 'three';
import { MODES } from '../../src/ai.js';
import { createDiamonds } from '../../src/diamonds.js';
import { createHomeowners } from '../../src/homeowners.js';
import { DIRECTIONS, jump, JUMP_LENGTHS, SAME_PLACE, STEP, walk } from '../../src/house-check.js';
import { buildHouse } from '../../src/house.js';
import { createInteractions } from '../../src/interactions.js';
import { GRAVITY, JUMP_SPEED, SNEAK_SPEED, WALK_SPEED } from '../../src/player.js';
import { createRobots } from '../../src/robots.js';
import { getStorey, isSameStorey } from '../../src/storeys.js';
import { createVision } from '../../src/vision.js';

// The time to sneak one step. Everything here is counted in these.
const TICK = STEP / SNEAK_SPEED;
const FRAMES_PER_TICK = 4;
const JUMP_TICKS = Math.ceil((2 * JUMP_SPEED) / GRAVITY / TICK);
// Give up when one thing takes longer than this to reach.
const LONGEST_WAIT_TICKS = 150 / TICK;

// A little more than in the game, to be on the safe side.
const HOMEOWNER_DISTANCE = 0.8;
const ROBOT_DISTANCE = 0.75;
const ROBOT_HEIGHT = 0.3;
const TILE_HALF = 0.5;
// Farther than one step or jump. Only solids this close can be in the way.
const NEARBY = 2.5;

const NOBODY = { position: { x: 100, y: 0, z: 100 }, hidden: true, sneaking: true };
const SILENT = { reaches: () => false, make() {} };

/** The time it takes to climb the stairs from a place, whatever happens around. */
const countClimbTicks = (place, { entry }, { landing }) =>
  Math.ceil((distanceBetween(place, entry) + distanceBetween(entry, landing)) / WALK_SPEED / TICK);

const distanceBetween = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

/** Where everybody is at every tick, as long as nobody notices the player. */
function createTimeline(house, mode) {
  const homeowners = createHomeowners(house);
  const robots = createRobots(house.robots, SILENT);
  homeowners.reset({ mode });
  robots.reset();
  const ticks = [];

  function record() {
    ticks.push({
      // The model comes first in the group of a homeowner, see src/ai.js.
      homeowners: homeowners.group.children.map(({ children: [{ position, rotation }] }) => ({
        x: position.x,
        y: position.y,
        z: position.z,
        heading: rotation.y,
      })),
      // Somebody is on the stairs, or about to be.
      stairsBusy: homeowners.isOnStairs || homeowners.arrivalStoreys.length > 0,
      robots: robots.group.children.map(({ position: { x, z } }) => ({ x, z })),
    });
  }

  record();
  return (tick) => {
    while (ticks.length <= tick) {
      for (let frame = 0; frame < FRAMES_PER_TICK; frame += 1) {
        robots.update(TICK / FRAMES_PER_TICK, NOBODY, homeowners.positions);
        homeowners.update(TICK / FRAMES_PER_TICK, NOBODY, SILENT);
      }
      record();
    }
    return ticks[tick];
  };
}

/** Every place the player can sneak to without a sound, and the ways between. */
function createMap(house, getAction) {
  const { spawn, solids, squeakySpots, stairs } = house;
  const places = [];
  const known = new Map();

  const squeaks = ({ x, y, z }) =>
    y === 0 &&
    squeakySpots.some((tile) => Math.abs(tile.x - x) <= TILE_HALF && Math.abs(tile.z - z) <= TILE_HALF);

  function getPlace({ x, y, z }) {
    const key = [x, y, z].map((value) => Math.round(value / SAME_PLACE)).join();
    if (!known.has(key)) {
      known.set(key, { x, y, z, ways: null, hidingSpot: false });
      places.push(known.get(key));
    }
    return known.get(key);
  }

  /** Look for the ways out of a place only when somebody gets there. */
  function getWays(place) {
    if (place.ways) return place.ways;
    place.ways = [];
    const nearby = solids.filter(
      ({ box: { min, max } }) =>
        place.x > min.x - NEARBY &&
        place.x < max.x + NEARBY &&
        place.z > min.z - NEARBY &&
        place.z < max.z + NEARBY,
    );
    for (const direction of DIRECTIONS) {
      const { position, blocked } = walk(place, direction, nearby);
      const quiet = !squeaks(position);
      if (quiet) {
        const fall = Math.sqrt((2 * (place.y - position.y)) / GRAVITY);
        place.ways.push({ to: getPlace(position), ticks: 1 + Math.ceil(fall / TICK) });
      }
      if (quiet && !blocked) continue;
      for (const length of JUMP_LENGTHS) {
        const landing = jump(place, direction, length, nearby, SNEAK_SPEED);
        if (!squeaks(landing)) place.ways.push({ to: getPlace(landing), ticks: JUMP_TICKS });
      }
    }
    const action = stairs && getAction(place);
    if (action === 'goUp' || action === 'goDown') {
      const from = stairs.ends[getStorey(place)];
      const to = stairs.ends[1 - from.storey];
      place.ways.push({
        to: getPlace(to.landing),
        ticks: countClimbTicks(place, from, to),
        climb: true,
      });
    }
    return place.ways;
  }

  return { start: getPlace({ x: spawn.x, y: 0, z: spawn.z }), getPlace, getWays };
}

/**
 * `twist` comes from src/challenge.js. Only the one without hiding needs a test:
 * the player here never runs, makes a mess or switches off a light.
 * Returns `seconds`, the time it took to finish the house, or `problem`, which
 * says where it went wrong.
 */
export function sneakThrough(layout, mode, twist = null) {
  const house = buildHouse(layout);
  house.reset();
  const timeline = createTimeline(house, mode);
  const visions = house.storeys.map(({ solids }) => createVision(solids));
  visions.forEach((vision) => vision.setReach(MODES[mode].reach));

  const player = { position: new THREE.Vector3(), setHidden() {} };
  const interactions = createInteractions({ house, player, diamonds: { allFound: false } });
  interactions.reset(twist);
  /** The text key of what E does in a place. Slow, so remember it. */
  let actions = new Map();
  function getAction(place) {
    if (!actions.has(place)) {
      player.position.copy(place);
      actions.set(place, interactions.current()?.key ?? null);
    }
    return actions.get(place);
  }

  // One diamond for each spot, and the places from where it can be taken.
  const diamonds = house.diamondSpots.map((spot) => ({
    spot,
    diamond: createDiamonds([spot]),
    places: new Map(),
  }));
  function isNear({ diamond, places }, place) {
    if (!places.has(place)) {
      diamond.reset();
      diamond.collectNear(place);
      places.set(place, diamond.allFound);
    }
    return places.get(place);
  }

  function isSafe(place, tick) {
    const { homeowners, robots } = timeline(tick);
    return (
      homeowners.every(
        (homeowner) =>
          !isSameStorey(homeowner, place) ||
          (distanceBetween(homeowner, place) > HOMEOWNER_DISTANCE &&
            !visions[getStorey(place)].canSee(homeowner, homeowner.heading, place)),
      ) &&
      (place.y > ROBOT_HEIGHT || robots.every((robot) => distanceBetween(robot, place) > ROBOT_DISTANCE))
    );
  }

  let map = createMap(house, getAction);
  let place = map.start;
  let tick = 0;

  /**
   * Go to the first place where `isGoal` is true. Follows every possible way at
   * the same time, also waiting and hiding.
   */
  function goTo(isGoal) {
    // Who can be where: a map from tick to a set of places.
    const arrivals = new Map([[tick, new Set([place])]]);
    const goals = new Map();
    const hideouts = new Set();
    const lastTick = tick + LONGEST_WAIT_TICKS;
    const arrive = (at, to) => {
      if (!arrivals.has(at)) arrivals.set(at, new Set());
      arrivals.get(at).add(to);
    };

    for (let now = tick; now <= lastTick; now += 1) {
      const here = arrivals.get(now) ?? new Set();
      arrivals.delete(now);
      // Out of the hiding spot again, on the side where the player went in.
      hideouts.forEach((hideout) => here.add(hideout));
      for (const candidate of here) {
        if (!isSafe(candidate, now)) continue;
        if (!goals.has(candidate)) {
          goals.set(candidate, isGoal(candidate));
          if (getAction(candidate) === 'hide') hideouts.add(candidate);
        }
        if (goals.get(candidate)) {
          place = candidate;
          tick = now;
          return true;
        }
        arrive(now + 1, candidate);
        for (const { to, ticks, climb } of map.getWays(candidate)) {
          // Another way led there already.
          if (here.has(to)) continue;
          // In the air, the player is seen between the two places.
          let safe = true;
          if (climb) {
            // Nobody sees the player on the stairs, but they must be free. The
            // homeowner would also wait for the player, which the timeline does not know.
            for (let step = 0; step <= ticks && safe; step += 1) safe = !timeline(now + step).stairsBusy;
            if (safe) arrive(now + ticks, to);
            continue;
          }
          for (let step = 1; step < ticks && safe; step += 1) {
            safe = isSafe(step * 2 < ticks ? candidate : to, now + step);
          }
          if (safe) arrive(now + ticks, to);
        }
      }
    }
    return false;
  }

  const { lock } = house;
  if (lock) {
    if (!goTo((candidate) => (lock.collectNear(candidate), lock.hasKey))) {
      return { problem: 'cannot sneak to the key' };
    }
    // The door has something else to say now.
    actions = new Map();
    if (!goTo((candidate) => getAction(candidate) === 'unlock')) {
      return { problem: 'cannot sneak to the locked door' };
    }
    lock.unlock();
    // There are new ways now.
    actions = new Map();
    map = createMap(house, getAction);
    place = map.getPlace(place);
  }

  let left = diamonds;
  while (left.length > 0) {
    if (!goTo((candidate) => left.some((item) => isNear(item, candidate)))) {
      const spots = left.map(({ spot: { x, z } }) => `(${x}, ${z})`).join(', ');
      return { problem: `cannot sneak to any of the diamonds at ${spots}` };
    }
    left = left.filter((item) => !isNear(item, place));
  }
  if (!goTo((candidate) => getAction(candidate) === 'needDiamonds')) {
    return { problem: 'cannot sneak to the front door' };
  }
  return { seconds: Math.round(tick * TICK) };
}
