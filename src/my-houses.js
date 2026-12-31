// The houses that the player has built: three places for them, and undo.

import { createLayout, EMPTY_BLUEPRINT, isWallAt, restoreBlueprint, useTool } from './blueprint.js';

export const HOUSE_COUNT = 3;
const MAX_UNDO = 100;
// Tools that keep working while the finger moves.
const DRAG_TOOLS = ['wall', 'eraseWall', 'erase'];

// A small house that can be played at once, to start building from.
const STARTER = restoreBlueprint({
  walls: [6, 18, 30, 66, 78, 90, 102, 114],
  pieces: [
    { type: 'sofa', col: 0, row: 4, turn: 1 },
    { type: 'wardrobe', col: 8, row: 0, turn: 0 },
    { type: 'juice', col: 2, row: 1, turn: 0 },
    { type: 'box', col: 11, row: 9, turn: 0 },
  ],
  diamonds: [12, 47, 119],
  route: [33, 81, 55, 38],
});

/** What the houses look like from the street. Only the inside changes when building. */
export const MY_HOUSE_FRONTS = Array.from({ length: HOUSE_COUNT }, (_, index) => ({
  ...createLayout(STARTER, index),
  difficulty: 1,
}));

// Null until the player changes the house.
let blueprints = Array.from({ length: HOUSE_COUNT }, () => null);
// The house before every change, oldest first.
let history = [];
let historyHouse = 0;
// What the finger is doing now, and whether it has changed anything yet.
let stroke = null;

export const getBlueprint = (index) => blueprints[index] ?? STARTER;

function put(index, blueprint) {
  blueprints[index] = blueprint;
}

function remember(index) {
  if (historyHouse !== index) history = [];
  historyHouse = index;
  history.push(getBlueprint(index));
  if (history.length > MAX_UNDO) history.shift();
}

function build(index, place) {
  const tool = stroke.tool === 'eraseWall' ? 'erase' : stroke.tool;
  const { blueprint, problem } = useTool(getBlueprint(index), tool, place);
  if (!blueprint) return problem;
  // Everything that one drag builds is one step to undo.
  if (!stroke.changed) remember(index);
  stroke.changed = true;
  put(index, blueprint);
  return null;
}

/**
 * Use a tool from src/blueprint.js where the finger comes down. On a wall, the wall
 * tool takes walls away. Returns why nothing happened, or null.
 */
export function startBuilding(index, tool, place) {
  const isWall = isWallAt(getBlueprint(index), place);
  stroke = { tool: tool === 'wall' && isWall ? 'eraseWall' : tool, changed: false };
  return build(index, place);
}

/** The finger moved to another cell. Returns whether that changed the house. */
export function continueBuilding(index, place) {
  if (!stroke || !DRAG_TOOLS.includes(stroke.tool)) return false;
  const before = getBlueprint(index);
  if (stroke.tool === 'eraseWall' && !isWallAt(before, place)) return false;
  build(index, place);
  return getBlueprint(index) !== before;
}

export const canUndo = (index) => historyHouse === index && history.length > 0;

export function undo(index) {
  if (canUndo(index)) put(index, history.pop());
}

/** Take everything away. Undo brings it back. */
export function clear(index) {
  if (getBlueprint(index) === EMPTY_BLUEPRINT) return;
  remember(index);
  put(index, EMPTY_BLUEPRINT);
}

/** The part of the save that belongs to these houses. */
export const getMyHousesSave = () => [...blueprints];

/** Restore saved houses, ignoring anything that is not valid. */
export function restoreMyHouses(saved) {
  blueprints = blueprints.map((_, index) =>
    Array.isArray(saved) ? restoreBlueprint(saved[index]) : null,
  );
}
