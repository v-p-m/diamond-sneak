// A house built by the player: plain data on a grid, the rules for changing it,
// and the way to a layout like the ones in src/levels.js.
//
// A blueprint is { walls, pieces, diamonds, route }. Walls, diamonds and the route
// of the homeowner are lists of cell numbers. A piece is { type, col, row, turn },
// where col and row are its corner towards -x and -z. A blueprint never changes:
// every change makes a new one, which makes undo easy.

export const COLUMNS = 12;
export const ROWS = 10;
/** Metres. Wide enough for the homeowner to walk between two things. */
export const CELL = 1.25;
export const WIDTH = COLUMNS * CELL;
export const DEPTH = ROWS * CELL;
export const WALL_THICKNESS = 0.3;
export const BOX_SIZE = 1.2;

const BOX_HEIGHT = 0.8;
const TABLE_HEIGHT = 0.8;
// The front door never moves. The player walks in through the cells in front of it.
const DOOR_COLUMN = 2;
const MAX_DIAMONDS = 10;
const MAX_ROUTE = 8;
const MIN_ROUTE = 2;

// Size in cells, across and from back to front.
const PIECES = {
  box: [1, 1],
  table: [2, 1],
  juice: [2, 1],
  books: [2, 1],
  sofa: [2, 1],
  wardrobe: [2, 1],
  bed: [2, 2],
};
const HIDING_SPOTS = ['sofa', 'wardrobe', 'bed'];
const MESSES = ['juice', 'books'];

/** In the order of the buttons. */
export const TOOLS = ['wall', ...Object.keys(PIECES), 'diamond', 'route', 'turn', 'erase'];

// Where the front of a piece points, for every `turn`. See src/levels.js.
const FRONTS = [[0, 1], [1, 0], [0, -1], [-1, 0]];

// Every house of the player has colours of its own.
const STYLES = [
  { ground: 0x6fd35a, wallColor: 0xe6ecff, floor: [0xffd9a0, 0xffcb85], clothes: 0x3fb8c9, hat: 0x3f7de0 },
  { ground: 0xa5d84a, wallColor: 0xffe6f0, floor: [0xbfeaff, 0xa3dcf7], clothes: 0x9b7bff, hat: 0x58d64a },
  { ground: 0x4fc48a, wallColor: 0xfff3d6, floor: [0xe2d4ff, 0xd2bfff], clothes: 0xffc53d, hat: 0xff7a1a },
];
const BOX_COLORS = [0xff5d5d, 0xffd43b, 0x4dabf7, 0x58d64a];

const toCell = (col, row) => row * COLUMNS + col;
const colOf = (cell) => cell % COLUMNS;
const rowOf = (cell) => Math.floor(cell / COLUMNS);
const isInside = (col, row) => col >= 0 && col < COLUMNS && row >= 0 && row < ROWS;

/** The middle of a column or a row, in metres from the middle of the house. */
const xOf = (col) => (col + 0.5) * CELL - WIDTH / 2;
const zOf = (row) => (row + 0.5) * CELL - DEPTH / 2;
const placeOf = (cell) => ({ x: xOf(colOf(cell)), z: zOf(rowOf(cell)) });

const DOOR_CELLS = [toCell(DOOR_COLUMN, ROWS - 1), toCell(DOOR_COLUMN, ROWS - 2)];
export const DOOR = { x: xOf(DOOR_COLUMN), z: (DEPTH + WALL_THICKNESS) / 2, turn: 2 };
export const SPAWN = { x: xOf(DOOR_COLUMN), z: zOf(ROWS - 2) };

export const EMPTY_BLUEPRINT = { walls: [], pieces: [], diamonds: [], route: [] };

/** Columns and rows that a piece covers. */
function getSpan({ type, turn }) {
  const [across, deep] = PIECES[type];
  return turn % 2 === 0 ? [across, deep] : [deep, across];
}

function getCells(piece) {
  const [columns, rows] = getSpan(piece);
  return Array.from({ length: columns * rows }, (_, index) =>
    toCell(piece.col + (index % columns), piece.row + Math.floor(index / columns)),
  );
}

/** The middle of a piece, in metres. */
export function getPiecePlace(piece) {
  const [columns, rows] = getSpan(piece);
  return { x: xOf(piece.col + (columns - 1) / 2), z: zOf(piece.row + (rows - 1) / 2) };
}

const findPiece = ({ pieces }, cell) => pieces.find((piece) => getCells(piece).includes(cell));

/** Whether a wall or a piece stands in a cell. */
const isBuilt = (blueprint, cell) => blueprint.walls.includes(cell) || !!findPiece(blueprint, cell);

const isFree = (blueprint, cell) =>
  !DOOR_CELLS.includes(cell) &&
  !isBuilt(blueprint, cell) &&
  !blueprint.diamonds.includes(cell) &&
  !blueprint.route.includes(cell);

function fits(blueprint, piece) {
  const [columns, rows] = getSpan(piece);
  return (
    isInside(piece.col, piece.row) &&
    isInside(piece.col + columns - 1, piece.row + rows - 1) &&
    getCells(piece).every((cell) => isFree(blueprint, cell))
  );
}

/** The first way to put a piece over a cell, trying `turns` in order, or null. */
function findPlace(blueprint, type, cell, turns) {
  for (const turn of turns) {
    const [columns, rows] = getSpan({ type, turn });
    for (let index = 0; index < columns * rows; index += 1) {
      const col = colOf(cell) - (index % columns);
      const row = rowOf(cell) - Math.floor(index / columns);
      const piece = { type, col, row, turn };
      if (fits(blueprint, piece)) return piece;
    }
  }
  return null;
}

/** Next to an outer wall, furniture has its back against it. */
function getTurns(cell) {
  let best = 0;
  if (rowOf(cell) === 0) best = 0;
  else if (rowOf(cell) === ROWS - 1) best = 2;
  else if (colOf(cell) === 0) best = 1;
  else if (colOf(cell) === COLUMNS - 1) best = 3;
  return [best, 0, 1, 2, 3];
}

const without = (list, item) => list.filter((other) => other !== item);
const refuse = (problem) => ({ blueprint: null, problem });
const change = (blueprint, changes) => ({ blueprint: { ...blueprint, ...changes }, problem: null });

function turnPiece(blueprint, cell) {
  const piece = findPiece(blueprint, cell);
  if (!piece || piece.type === 'box') return refuse('nothingToTurn');
  const others = { ...blueprint, pieces: without(blueprint.pieces, piece) };
  // The corner stays in place, if there is room.
  const corner = toCell(piece.col, piece.row);
  const turned = findPlace(others, piece.type, corner, [1, 2, 3].map((step) => (piece.turn + step) % 4));
  if (!turned) return refuse('noRoom');
  return change(others, { pieces: [...others.pieces, turned] });
}

function erase(blueprint, cell) {
  // A diamond on a box goes before the box.
  if (blueprint.diamonds.includes(cell)) {
    return change(blueprint, { diamonds: without(blueprint.diamonds, cell) });
  }
  if (blueprint.route.includes(cell)) {
    return change(blueprint, { route: without(blueprint.route, cell) });
  }
  if (blueprint.walls.includes(cell)) {
    return change(blueprint, { walls: without(blueprint.walls, cell) });
  }
  const piece = findPiece(blueprint, cell);
  if (piece) return change(blueprint, { pieces: without(blueprint.pieces, piece) });
  return refuse(null);
}

export const isWallAt = ({ walls }, { col, row }) => walls.includes(toCell(col, row));

/**
 * Use one of TOOLS on a cell. Returns the new `blueprint`, or null if nothing
 * changed. Then `problem` tells why: the end of a `cannot-` key in src/i18n.js, or
 * null if there is nothing to tell.
 */
export function useTool(blueprint, tool, { col, row }) {
  if (!isInside(col, row)) return refuse(null);
  const cell = toCell(col, row);
  const { walls, pieces, diamonds, route } = blueprint;

  if (tool === 'erase') return erase(blueprint, cell);
  if (tool === 'turn') return turnPiece(blueprint, cell);
  if (DOOR_CELLS.includes(cell)) return refuse('door');

  if (tool === 'diamond') {
    if (diamonds.includes(cell)) return erase(blueprint, cell);
    // The player can climb on a box.
    const isOnBox = findPiece(blueprint, cell)?.type === 'box';
    if (isBuilt(blueprint, cell) && !isOnBox) return refuse('taken');
    if (diamonds.length >= MAX_DIAMONDS) return refuse('manyDiamonds');
    return change(blueprint, { diamonds: [...diamonds, cell] });
  }
  if (tool === 'route') {
    if (route.includes(cell)) return change(blueprint, { route: without(route, cell) });
    if (isBuilt(blueprint, cell)) return refuse('taken');
    if (route.length >= MAX_ROUTE) return refuse('manySteps');
    return change(blueprint, { route: [...route, cell] });
  }

  // The same furniture again: turn it.
  if (tool !== 'box' && findPiece(blueprint, cell)?.type === tool) return turnPiece(blueprint, cell);
  if (!isFree(blueprint, cell)) return refuse('taken');
  if (tool === 'wall') return change(blueprint, { walls: [...walls, cell] });
  const piece = findPlace(blueprint, tool, cell, getTurns(cell));
  return piece ? change(blueprint, { pieces: [...pieces, piece] }) : refuse('noRoom');
}

/** Lists of neighbours in one line: `cells` holds the places, from 0 to `length`. */
function findRuns(length, isWall) {
  const runs = [];
  for (let index = 0; index < length; index += 1) {
    if (!isWall(index)) continue;
    if (index > 0 && isWall(index - 1)) runs.at(-1)[1] = index;
    else runs.push([index, index]);
  }
  return runs;
}

/** The ends of a wall in metres. It joins an outer wall that it points at. */
function getEnds([first, last], count, centreOf) {
  const half = (first === last ? CELL : WALL_THICKNESS) / 2;
  const edge = (count * CELL) / 2;
  return [
    first === 0 ? -edge : centreOf(first) - half,
    last === count - 1 ? edge : centreOf(last) + half,
  ];
}

/**
 * The inner walls, as in src/levels.js. Thin walls run through the middle of the
 * cells and join their neighbours. They touch, but never overlap.
 */
export function getInnerWalls(blueprint) {
  const isWall = (col, row) => blueprint.walls.includes(toCell(col, row));
  const walls = [];
  // The cells that belong to a wall from left to right.
  const inRows = new Set();

  for (let row = 0; row < ROWS; row += 1) {
    for (const run of findRuns(COLUMNS, (col) => isWall(col, row))) {
      const [first, last] = run;
      if (first === last) {
        // A wall of one cell only goes this way if nothing calls for the other.
        const isSide = first === 0 || first === COLUMNS - 1;
        const isEnd = row === 0 || row === ROWS - 1;
        if (isWall(first, row - 1) || isWall(first, row + 1)) continue;
        if (isEnd && !isSide) continue;
      }
      for (let col = first; col <= last; col += 1) inRows.add(toCell(col, row));
      const [start, end] = getEnds(run, COLUMNS, xOf);
      walls.push({ x: (start + end) / 2, z: zOf(row), w: end - start, d: WALL_THICKNESS });
    }
  }

  for (let col = 0; col < COLUMNS; col += 1) {
    for (const run of findRuns(ROWS, (row) => isWall(col, row))) {
      const [first, last] = run;
      if (first === last && inRows.has(toCell(col, first))) continue;
      let [start, end] = getEnds(run, ROWS, zOf);
      const addPart = (from, to) => {
        if (to - from < 0.01) return;
        walls.push({ x: xOf(col), z: (from + to) / 2, w: WALL_THICKNESS, d: to - from });
      };
      // Make room for the walls that cross this one.
      for (let row = first; row <= last; row += 1) {
        if (!inRows.has(toCell(col, row))) continue;
        addPart(start, zOf(row) - WALL_THICKNESS / 2);
        start = zOf(row) + WALL_THICKNESS / 2;
      }
      addPart(start, end);
    }
  }
  return walls;
}

function getOuterWalls() {
  const x = (WIDTH + WALL_THICKNESS) / 2;
  const z = (DEPTH + WALL_THICKNESS) / 2;
  const w = WIDTH + 2 * WALL_THICKNESS;
  return [
    { x: 0, z: -z, w, d: WALL_THICKNESS },
    { x: 0, z, w, d: WALL_THICKNESS },
    { x: -x, z: 0, w: WALL_THICKNESS, d: DEPTH },
    { x, z: 0, w: WALL_THICKNESS, d: DEPTH },
  ];
}

/** Free floor beside a table for its juice or books, in front if possible. */
function findSpill(blueprint, piece) {
  const { x, z } = getPiecePlace(piece);
  const [columns, rows] = getSpan(piece);
  const sides = [0, 2, 1, 3].map((step) => {
    const [dirX, dirZ] = FRONTS[(piece.turn + step) % 4];
    const cells = getCells(piece)
      .map((cell) => [colOf(cell) + dirX, rowOf(cell) + dirZ])
      .filter(([col, row]) => !isInside(col, row) || findPiece(blueprint, toCell(col, row)) !== piece);
    const distance = ((dirX === 0 ? rows : columns) / 2 + 0.5) * CELL;
    return { cells, spill: { x: x + dirX * distance, z: z + dirZ * distance } };
  });
  const free = sides.find(({ cells }) =>
    cells.every(([col, row]) => isInside(col, row) && !isBuilt(blueprint, toCell(col, row))),
  );
  // Without any free side, src/house-check.js tells the player.
  return (free ?? sides[0]).spill;
}

/** The house as in src/levels.js, without what only the menu needs. */
export function createLayout(blueprint, index) {
  const { ground, wallColor, floor, clothes, hat } = STYLES[index % STYLES.length];
  const pick = (types) =>
    blueprint.pieces
      .filter(({ type }) => types.includes(type))
      .map((piece) => ({ type: piece.type, turn: piece.turn, ...getPiecePlace(piece) }));

  return {
    ground,
    wallColor,
    homeowner: { patrolSpeed: 1.6, clothes, hat },
    spawn: SPAWN,
    exit: DOOR,
    floors: [{ x: 0, z: 0, w: WIDTH, d: DEPTH, colors: floor, tileSize: CELL }],
    rugs: [],
    walls: [...getOuterWalls(), ...getInnerWalls(blueprint)],
    blocks: blueprint.pieces
      .filter(({ type }) => type === 'box')
      .map((piece) => ({
        ...getPiecePlace(piece),
        w: BOX_SIZE,
        h: BOX_HEIGHT,
        d: BOX_SIZE,
        color: BOX_COLORS[(piece.col + piece.row) % BOX_COLORS.length],
      })),
    furniture: pick(['table', ...MESSES]).map((table) => ({ ...table, type: 'table' })),
    hidingSpots: pick(HIDING_SPOTS),
    messes: blueprint.pieces
      .filter(({ type }) => MESSES.includes(type))
      .map((piece) => ({
        type: piece.type,
        ...getPiecePlace(piece),
        y: TABLE_HEIGHT,
        spill: findSpill(blueprint, piece),
      })),
    patrol: blueprint.route.map(placeOf),
    diamonds: blueprint.diamonds.map((cell) => ({
      ...placeOf(cell),
      y: findPiece(blueprint, cell) ? BOX_HEIGHT : 0,
    })),
  };
}

/** What has to be added before the house can be tried, as in src/house-check.js. */
export function findMissing({ diamonds, route }) {
  const problems = [];
  if (diamonds.length === 0) problems.push({ type: 'noDiamonds', spots: [] });
  if (route.length < MIN_ROUTE) problems.push({ type: 'noRoute', spots: [] });
  return problems;
}

const asList = (value) => (Array.isArray(value) ? value : []);

/**
 * Build a saved blueprint again, leaving out everything that breaks the rules.
 * Returns null if it is not a blueprint at all.
 */
export function restoreBlueprint(saved) {
  if (saved === null || typeof saved !== 'object' || !Array.isArray(saved.walls)) return null;
  let blueprint = EMPTY_BLUEPRINT;
  const addCells = (tool, list) => {
    for (const cell of new Set(asList(list))) {
      if (!Number.isInteger(cell)) continue;
      const place = { col: ((cell % COLUMNS) + COLUMNS) % COLUMNS, row: rowOf(cell) };
      blueprint = useTool(blueprint, tool, place).blueprint ?? blueprint;
    }
  };
  addCells('wall', saved.walls);
  for (const piece of asList(saved.pieces)) {
    const { type, col, row, turn } = piece ?? {};
    const isValid =
      Object.hasOwn(PIECES, type) && [col, row, turn].every(Number.isInteger) && turn >= 0 && turn < 4;
    if (!isValid || !fits(blueprint, { type, col, row, turn })) continue;
    blueprint = { ...blueprint, pieces: [...blueprint.pieces, { type, col, row, turn }] };
  }
  addCells('diamond', saved.diamonds);
  addCells('route', saved.route);
  return blueprint;
}
