// Finds out whether a house can be played and is fair. The house builder runs
// this before a player's own house starts, and the tests run it for the houses in
// src/levels.js. It builds the real house and uses the collision, reach and
// homeowner code of the game, so the answers follow the game when its rules change.
//
// A problem is { type, spots }: a name, and the places on the floor it is about.

import * as THREE from 'three';
import { BODY_RADIUS, CLEAN_DISTANCE } from './ai.js';
import { disposeModels } from './blocks.js';
import { createDiamonds } from './diamonds.js';
import { isLineClear, toRect } from './floorplan.js';
import { createHomeowners } from './homeowners.js';
import { buildHouse } from './house.js';
import { createInteractions } from './interactions.js';
import { moveWithCollisions } from './physics.js';
import { GRAVITY, JUMP_SPEED, SIZE, WALK_SPEED } from './player.js';
import { createRouteFinder } from './routes.js';
import { getStorey, isSameStorey } from './storeys.js';

export const STEP = 0.25;
// Places closer together than this count as the same place.
export const SAME_PLACE = 0.125;
const FRAME = 1 / 60;
// How far to move during a jump. Stopping in the air is how to land on a box
// instead of flying over it.
export const JUMP_LENGTHS = [0.4, 0.8, 1.2, Infinity];
export const DIRECTIONS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

// See the rules at the top of src/levels.js. The outer walls add 0.6 metres.
const LARGEST = { width: 20.6, depth: 14.6 };
const ROBOT_CLEARANCE = 0.4;

const SIMULATION_FRAME = 1 / 30;
const LONGEST_ROUND_SECONDS = 300;
// The path may end in the middle of the nearest free cell.
const ARRIVED_DISTANCE = 0.4;

const distanceBetween = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const isInside = ({ x, z }, rect) =>
  x > rect.minX && x < rect.maxX && z > rect.minZ && z < rect.maxZ;

/** One step, and straight down to whatever is below. Null if nothing moved. */
export function walk(from, [dirX, dirZ], solids) {
  const position = { ...from };
  // A little downwards, to notice the floor.
  let { grounded } = moveWithCollisions(position, { x: dirX * STEP, y: -0.01, z: dirZ * STEP }, SIZE, solids);
  const blocked = distanceBetween(from, position) < STEP * 0.99;
  while (!grounded) ({ grounded } = moveWithCollisions(position, { x: 0, y: -0.05, z: 0 }, SIZE, solids));
  return { position, blocked };
}

/** Jump, and move `length` metres in one direction before landing. */
export function jump(from, [dirX, dirZ], length, solids, walkSpeed = WALK_SPEED) {
  const position = { ...from };
  let speed = JUMP_SPEED;
  let grounded = false;
  while (!grounded) {
    speed -= GRAVITY * FRAME;
    const step = distanceBetween(from, position) < length ? walkSpeed * FRAME : 0;
    const result = moveWithCollisions(position, { x: dirX * step, y: speed * FRAME, z: dirZ * step }, SIZE, solids);
    if (result.bumpedHead) speed = 0;
    grounded = result.grounded;
  }
  return position;
}

/**
 * Every place where the player can stand, starting from the spawn point.
 * `escaped` is a place outside the walls, if there is a hole in them.
 */
function findStandingPlaces(house) {
  const { solids, spawn, area, stairs } = house;
  const places = [{ x: spawn.x, y: 0, z: spawn.z }];
  const keyOf = ({ x, y, z }) =>
    [x, y, z].map((value) => Math.round(value / SAME_PLACE)).join();
  const known = new Set(places.map(keyOf));
  let escaped = null;

  function add(place) {
    if (!isInside(place, area)) {
      escaped = place;
      return;
    }
    const key = keyOf(place);
    if (known.has(key)) return;
    known.add(key);
    places.push(place);
  }

  const player = { position: new THREE.Vector3() };
  const interactions = createInteractions({ house, player, diamonds: { allFound: false } });
  // The list grows while it is being read.
  for (const place of places) {
    if (stairs) {
      player.position.copy(place);
      const { target } = interactions.current() ?? {};
      if (stairs.ends.includes(target)) add(stairs.ends[1 - target.storey].landing);
    }
    for (const direction of DIRECTIONS) {
      const { position, blocked } = walk(place, direction, solids);
      add(position);
      if (blocked) JUMP_LENGTHS.forEach((length) => add(jump(place, direction, length, solids)));
    }
  }
  return { places, escaped };
}

/** Problems for the player: things out of reach, and holes in the walls. */
function checkPlayer(house) {
  const problems = [];
  const { lock } = house;
  let { places, escaped } = findStandingPlaces(house);

  const player = { position: new THREE.Vector3(), setHidden() {} };
  const interactions = createInteractions({ house, player, diamonds: { allFound: false } });
  /** What E, or walking up to it, offers somewhere in `places`. */
  function findUsable() {
    const usable = new Set();
    for (const place of places) {
      player.position.copy(place);
      const action = interactions.current();
      if (action) usable.add(action.target ?? action.key);
    }
    return usable;
  }

  if (lock) {
    places.forEach((place) => lock.collectNear(place));
    if (!lock.hasKey) problems.push({ type: 'key', spots: [] });
    else if (!findUsable().has(lock)) problems.push({ type: 'lockedDoor', spots: [] });
    else {
      lock.unlock();
      ({ places, escaped } = findStandingPlaces(house));
    }
  }
  if (escaped) problems.push({ type: 'hole', spots: [escaped] });

  for (const spot of house.diamondSpots) {
    const diamond = createDiamonds([spot]);
    if (!places.some((place) => (diamond.collectNear(place), diamond.allFound))) {
      problems.push({ type: 'diamond', spots: [spot] });
    }
  }

  const usable = findUsable();
  if (!usable.has('needDiamonds')) problems.push({ type: 'door', spots: [] });
  const things = { hidingSpots: 'hidingSpot', messes: 'mess', lights: 'lightSwitch' };
  for (const [list, type] of Object.entries(things)) {
    for (const thing of house[list]) {
      if (usable.has(thing)) continue;
      const { x, z } = thing.bounds.getCenter(new THREE.Vector3());
      problems.push({ type, spots: [{ x, z }] });
    }
  }
  return problems;
}

/** The walking routes of the homeowner and the robots, seen from above. */
function checkRoutes(house) {
  const problems = [];
  // The homeowner has a key to every door.
  const obstacles = house.storeys.map(({ solids }) =>
    solids.filter(({ isDoor }) => !isDoor).map(({ bounds }) => toRect(bounds, BODY_RADIUS)),
  );
  const routes = createRouteFinder(house, BODY_RADIUS);

  /** Whether the homeowner gets within `distance` of `to`, through free floor. */
  function canWalk(from, to, distance) {
    let storey = getStorey(from);
    const path = [from, ...routes.findRoute(from, to)];
    return (
      (path.length > 1 || isSameStorey(from, to)) &&
      distanceBetween(path.at(-1), to) <= distance &&
      path.every((point, index) => {
        if (point.climb) storey = getStorey(point);
        return index === 0 || point.climb || isLineClear(obstacles[storey], path[index - 1], point);
      })
    );
  }

  for (const { patrol } of house.homeowners) {
    patrol.forEach((point, index) => {
      const next = patrol[(index + 1) % patrol.length];
      if (obstacles[getStorey(point)].some((rect) => isInside(point, rect))) {
        problems.push({ type: 'patrolInside', spots: [point] });
      } else if (!canWalk(point, next, ARRIVED_DISTANCE)) {
        problems.push({ type: 'patrolWay', spots: [point, next] });
      }
      for (const { spill } of house.messes) {
        if (!canWalk(point, spill, CLEAN_DISTANCE)) {
          problems.push({ type: 'cleaning', spots: [point, spill] });
        }
      }
    });
  }

  const robotObstacles = house.solids.map(({ bounds }) => toRect(bounds, ROBOT_CLEARANCE - 1e-6));
  for (const { route } of house.robots) {
    route.forEach((point, index) => {
      const next = route[(index + 1) % route.length];
      if (!isLineClear(robotObstacles, point, next)) {
        problems.push({ type: 'robotWay', spots: [point, next] });
      }
    });
  }
  return problems;
}

/** Play one whole round, with the player waiting at the start. */
function checkPatrolRound(house, mode) {
  const homeowners = createHomeowners(house);
  const silence = { reaches: () => false };
  const player = { position: { x: house.spawn.x, y: 0, z: house.spawn.z }, hidden: false, sneaking: false };
  homeowners.reset({ mode });

  // Everybody goes round their list and back to the first point.
  const rounds = house.homeowners.map(({ patrol }, index) => ({
    position: homeowners.positions[index],
    goals: [...patrol, patrol[0]],
  }));
  for (let time = 0; time < LONGEST_ROUND_SECONDS; time += SIMULATION_FRAME) {
    homeowners.update(SIMULATION_FRAME, player, silence);
    if (homeowners.hasNoticed) {
      return [{ type: 'seesStart', spots: homeowners.positions.map(({ x, z }) => ({ x, z })) }];
    }
    for (const { position, goals } of rounds) {
      if (goals.length > 0 && isSameStorey(position, goals[0]) && distanceBetween(position, goals[0]) < ARRIVED_DISTANCE) goals.shift();
    }
    if (rounds.every(({ goals }) => goals.length === 0)) return [];
  }
  const { goals } = rounds.find((round) => round.goals.length > 0);
  return [{ type: 'patrolStuck', spots: [goals[0]] }];
}

function checkLayout({ diamonds, exit }, { area, spawn }) {
  const problems = [];
  if (diamonds.length === 0) problems.push({ type: 'noDiamonds', spots: [] });
  if (exit.z < spawn.z || exit.turn !== 2) problems.push({ type: 'doorWall', spots: [exit] });
  const isTooBig =
    area.maxX - area.minX > LARGEST.width + 1e-6 || area.maxZ - area.minZ > LARGEST.depth + 1e-6;
  if (isTooBig) problems.push({ type: 'tooBig', spots: [] });
  return problems;
}

/**
 * Everything that is wrong with a house. Empty if it is fine. `mode` is the one
 * the house has to be fair in. The hardest one covers the others.
 */
export function checkHouse(layout, mode = 'hard') {
  const house = buildHouse(layout);
  // Closes the locked door.
  house.reset();
  const problems = [...checkLayout(layout, house), ...checkRoutes(house)];
  // Without a route there is no round to play.
  if (problems.length === 0) problems.push(...checkPatrolRound(house, mode));
  problems.push(...checkPlayer(house));
  disposeModels(house.group);
  return problems;
}
