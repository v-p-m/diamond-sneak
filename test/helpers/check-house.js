// Runs the checks of src/house-check.js on a house from src/levels.js, and tells
// what is wrong in sentences. Also checks what only the houses of the game have.

import './canvas-stub.js';
import * as houseCheck from '../../src/house-check.js';
import { STRINGS } from '../../src/i18n.js';

const round = (value) => Math.round(value * 100) / 100;
const show = ({ x, y, z }) =>
  `(${[x, y, z].filter((value) => value !== undefined).map(round).join(', ')})`;

const SENTENCES = {
  key: () => 'the key cannot be reached',
  lockedDoor: () => 'the locked door cannot be reached',
  hole: ([place]) => `the player can walk out through the walls to ${show(place)}`,
  diamond: ([spot]) => `the diamond at ${show(spot)} cannot be reached`,
  door: () => 'the front door cannot be reached',
  hidingSpot: ([spot]) => `the hiding spot at ${show(spot)} cannot be used`,
  mess: ([spot]) => `the mess at ${show(spot)} cannot be used`,
  lightSwitch: ([spot]) => `the light switch at ${show(spot)} cannot be used`,
  patrolInside: ([point]) => `the patrol point ${show(point)} is inside a wall or furniture`,
  patrolWay: ([from, to]) => `the patrol cannot walk from ${show(from)} to ${show(to)}`,
  cleaning: ([from, to]) => `the homeowner cannot get from ${show(from)} to the mess at ${show(to)}`,
  robotWay: ([from, to]) => `a robot bumps into something between ${show(from)} and ${show(to)}`,
  seesStart: (places) =>
    `a homeowner sees the spawn point from ${places.map(show).join(' or ')} in hard mode`,
  patrolStuck: ([point]) => `the homeowner never gets to the patrol point ${show(point)}`,
  noDiamonds: () => 'there are no diamonds',
  doorWall: () => 'the front door is not in the +z wall',
  tooBig: () => 'the house is too big for sharp shadows',
};

function checkTexts({ intro, difficulty }) {
  const keys = [`difficulty-${difficulty}`, ...(intro ? [`hint-${intro}`] : [])];
  return Object.entries(STRINGS).flatMap(([language, texts]) =>
    keys.filter((key) => !texts[key]).map((key) => `the text "${key}" is missing in "${language}"`),
  );
}

/** Everything that is wrong with a house, as sentences. Empty if it is fine. */
export function checkHouse(layout) {
  return [
    ...checkTexts(layout),
    ...(layout.targetSeconds > 0 ? [] : ['there is no target time']),
    ...houseCheck.checkHouse(layout).map(({ type, spots }) => SENTENCES[type](spots)),
  ];
}
