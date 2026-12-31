// The page where the player builds a house: the floor plan, the tools and the
// messages. The rules of building are in src/blueprint.js.

import {
  BOX_SIZE,
  CELL,
  COLUMNS,
  createLayout,
  DEPTH,
  DOOR,
  getPiecePlace,
  ROWS,
  SPAWN,
  TOOLS,
  WALL_THICKNESS,
  WIDTH,
} from './blueprint.js';
import { t } from './i18n.js';
import { ICONS, setContent } from './icons.js';
import { HOUSE_COUNT } from './my-houses.js';

const byId = (id) => document.getElementById(id);
const elements = {
  screen: byId('screen-builder'),
  tabs: byId('builder-tabs'),
  plan: byId('builder-plan'),
  message: byId('builder-message'),
  tools: byId('builder-tools'),
  undo: byId('btn-builder-undo'),
  play: byId('btn-builder-play'),
  saved: byId('builder-saved'),
  save: byId('btn-builder-save'),
};

const INK = '#23324d';
// The tools without a drawing of their own on the plan.
const TOOL_ICONS = { diamond: 'diamond', route: 'footsteps', turn: 'turn', erase: 'sponge' };
const MARGIN = WALL_THICKNESS + 0.1;
const MOVE_KEYS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

const cssColor = (color) => `#${color.toString(16).padStart(6, '0')}`;
const drawRect = (x, z, w, d, fill, more = '') =>
  `<rect x="${x - w / 2}" y="${z - d / 2}" width="${w}" height="${d}" fill="${fill}" ${more}/>`;
// Browsers may refuse to draw letters smaller than one pixel, so shrink big ones.
const drawText = (text, x, z, size, more = '') =>
  `<text transform="translate(${x} ${z}) scale(${size / 100})" font-size="100" text-anchor="middle"
    dominant-baseline="central" ${more}>${text}</text>`;
/** An icon with its middle at a point of the plan, sized in metres and not by the text. */
const drawIcon = (name, x, z, size) =>
  ICONS[name].replace(
    'class="icon"',
    `x="${x - size / 2}" y="${z - size / 2}" width="${size}" height="${size}"`,
  );

const OUTLINE = `stroke="${INK}" stroke-width="0.06" rx="0.08"`;
const drawTable = () => drawRect(0, 0, 1.8, 1.2, '#58c4f7', OUTLINE);
// Seen from above and as big as in src/furniture.js, with the front downwards.
const DRAWINGS = {
  wall: () => drawRect(0, 0, 1.2, 0.36, '#5b4257'),
  box: (color = '#ffd43b') =>
    drawRect(0, 0, BOX_SIZE, BOX_SIZE, color, OUTLINE) +
    drawRect(0, 0, BOX_SIZE - 0.4, BOX_SIZE - 0.4, 'none', OUTLINE),
  table: drawTable,
  juice: () => drawTable() + drawIcon('juice', 0, 0, 0.95),
  books: () => drawTable() + drawIcon('books', 0, 0, 0.95),
  sofa: () =>
    drawRect(0, 0, 2.4, 1, '#ff7a59', OUTLINE) +
    [-0.47, 0.47].map((x) => drawRect(x, 0.14, 0.88, 0.62, '#ffa38a', OUTLINE)).join(''),
  wardrobe: () =>
    drawRect(0, -0.03, 1.7, 0.84, '#c98a4b', OUTLINE) +
    [-0.38, 0.38].map((x) => drawRect(x, 0.36, 0.72, 0.16, '#63d2c6', OUTLINE)).join(''),
  bed: () =>
    drawRect(0, 0, 1.8, 2.44, '#ffffff', OUTLINE) +
    drawRect(0, 0.45, 1.8, 1.54, '#4dabf7', OUTLINE) +
    drawRect(0, -0.8, 1.1, 0.5, '#ffe066', OUTLINE),
};

/** A piece in its place. The plan is seen from above, with +z downwards. */
const drawPiece = (type, { x, z, turn = 0 }, ...options) =>
  `<g transform="translate(${x} ${z}) rotate(${-90 * turn})">${DRAWINGS[type](...options)}</g>`;

function drawRoute(patrol) {
  if (patrol.length === 0) return '';
  const points = patrol.map(({ x, z }) => `${x},${z}`).join(' ');
  const steps = patrol.map(
    ({ x, z }, index) =>
      `<circle cx="${x}" cy="${z}" r="0.4" fill="#fff" stroke="#d6457f" stroke-width="0.09" />` +
      drawText(index + 1, x, z, 0.55, `fill="${INK}" font-weight="700"`),
  );
  return `<polygon points="${points}" fill="none" stroke="#d6457f" stroke-width="0.1"
    stroke-dasharray="0.22 0.16" />${steps.join('')}`;
}

function drawFloor([{ colors }]) {
  const tiles = [];
  for (let row = 0; row < ROWS; row += 1) {
    for (let col = 0; col < COLUMNS; col += 1) {
      if ((row + col) % 2 === 0) continue;
      const x = (col + 0.5) * CELL - WIDTH / 2;
      tiles.push(drawRect(x, (row + 0.5) * CELL - DEPTH / 2, CELL, CELL, cssColor(colors[1])));
    }
  }
  return drawRect(0, 0, WIDTH, DEPTH, cssColor(colors[0])) + tiles.join('');
}

/** Draws the same layout that the game builds, so the plan shows what is there. */
function drawPlan({ index, blueprint, problems }) {
  const layout = createLayout(blueprint, index);
  // Only numbers and colours from src/blueprint.js end up in this markup.
  return [
    drawFloor(layout.floors),
    ...layout.walls.map(({ x, z, w, d }) => drawRect(x, z, w, d, '#5b4257')),
    drawRect(DOOR.x, DOOR.z, 1.4, WALL_THICKNESS + 0.1, '#ff5d5d', OUTLINE),
    drawRect(SPAWN.x, SPAWN.z + CELL / 2, CELL - 0.1, 2 * CELL - 0.1, '#58d64a', 'rx="0.2" opacity="0.6"'),
    drawIcon('home', SPAWN.x, SPAWN.z + CELL, 0.9),
    ...layout.blocks.map((block) => drawPiece('box', block, cssColor(block.color))),
    // The tables under the juice and the books are drawn with them.
    ...blueprint.pieces
      .filter(({ type }) => type !== 'box')
      .map((piece) => drawPiece(piece.type, { ...getPiecePlace(piece), turn: piece.turn })),
    drawRoute(layout.patrol),
    ...layout.diamonds.map(({ x, z }) => drawIcon('diamond', x, z, 0.9)),
    ...problems
      .flatMap(({ spots }) => spots)
      .map(({ x, z }) => `<circle class="plan-problem" cx="${x}" cy="${z}" r="0.85" />`),
  ].join('');
}

// The cell chosen with the arrow keys.
const cursor = { col: Math.floor(COLUMNS / 2), row: Math.floor(ROWS / 2) };
const drawCursor = () =>
  drawRect((cursor.col + 0.5) * CELL - WIDTH / 2, (cursor.row + 0.5) * CELL - DEPTH / 2, CELL, CELL, 'none',
    'class="plan-cursor"');

function createIcon(tool) {
  if (!DRAWINGS[tool]) return ICONS[TOOL_ICONS[tool]];
  // Half the size of the picture in metres. The bed and the sofa need more room.
  const half = ['bed', 'sofa'].includes(tool) ? 1.3 : 0.95;
  const viewBox = `${-half} ${-half} ${half * 2} ${half * 2}`;
  return `<svg viewBox="${viewBox}" aria-hidden="true">${DRAWINGS[tool]()}</svg>`;
}

function createButton(parent, className) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = `btn ${className}`;
  parent.append(button);
  return button;
}

// These stay in the page, so that the one that was pressed keeps the focus.
const toolButtons = TOOLS.map((tool) => {
  const button = createButton(elements.tools, 'tool');
  button.dataset.tool = tool;
  button.innerHTML = `<span class="tool-icon">${createIcon(tool)}</span><span class="tool-name"></span>`;
  return { tool, button, name: button.querySelector('.tool-name') };
});
const tabButtons = Array.from({ length: HOUSE_COUNT }, () => createButton(elements.tabs, 'btn-small'));

function getCell({ clientX, clientY }) {
  const { a, d, e, f } = elements.plan.getScreenCTM();
  const limit = (value, count) => Math.min(Math.max(Math.floor(value), 0), count - 1);
  return {
    col: limit(((clientX - e) / a + WIDTH / 2) / CELL, COLUMNS),
    row: limit(((clientY - f) / d + DEPTH / 2) / CELL, ROWS),
  };
}

/** `actions` also has startBuilding(cell) and continueBuilding(cell). */
export function bindBuilder(actions) {
  const { plan } = elements;
  plan.setAttribute(
    'viewBox',
    `${-WIDTH / 2 - MARGIN} ${-DEPTH / 2 - MARGIN} ${WIDTH + 2 * MARGIN} ${DEPTH + 2 * MARGIN}`,
  );
  let pointer = null;
  let last = null;

  plan.addEventListener('pointerdown', (event) => {
    // One finger builds. A second one changes nothing.
    if (pointer !== null || event.button !== 0) return;
    pointer = event.pointerId;
    plan.setPointerCapture(pointer);
    last = getCell(event);
    Object.assign(cursor, last);
    actions.startBuilding({ ...last });
  });
  plan.addEventListener('pointermove', (event) => {
    if (event.pointerId !== pointer) return;
    const next = getCell(event);
    // Visit every cell on the way, side by side, so that walls have no holes.
    while (last.col !== next.col || last.row !== next.row) {
      if (last.col !== next.col) last.col += Math.sign(next.col - last.col);
      else last.row += Math.sign(next.row - last.row);
      actions.continueBuilding({ ...last });
    }
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    plan.addEventListener(type, (event) => {
      if (event.pointerId === pointer) pointer = null;
    });
  }

  plan.addEventListener('keydown', (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const move = MOVE_KEYS[event.key];
    if (move) {
      cursor.col = Math.min(Math.max(cursor.col + move[0], 0), COLUMNS - 1);
      cursor.row = Math.min(Math.max(cursor.row + move[1], 0), ROWS - 1);
      actions.redraw();
    } else if (event.key === 'Enter' || event.key === ' ') {
      if (!event.repeat) actions.startBuilding({ ...cursor });
    } else return;
    event.preventDefault();
  });

  toolButtons.forEach(({ tool, button }) => {
    button.addEventListener('click', () => actions.chooseTool(tool));
  });
  tabButtons.forEach((button, index) => {
    button.addEventListener('click', () => actions.openBuilder(index));
  });
  const onClick = (id, handler) => byId(id).addEventListener('click', () => handler());
  onClick('btn-builder', () => actions.openBuilder());
  onClick('btn-builder-menu', actions.openMenu);
  onClick('btn-builder-undo', actions.undoBuilding);
  onClick('btn-builder-clear', actions.clearBuilding);
  onClick('btn-builder-play', actions.playMyHouse);
  onClick('btn-builder-save', actions.openConsent);
}

/** What to tell the player, most important first, as [icon, text]. */
function getMessages({ tool, problem, problems, checking }) {
  if (checking) return [['search', t('checkingHouse')]];
  if (problem) return [['stop', t(`cannot-${problem}`)]];
  if (problems.length > 0) {
    return [...new Set(problems.map(({ type }) => type))].map((type) => ['wrench', t(`problem-${type}`)]);
  }
  return [['bulb', t(`tip-${tool}`)]];
}

let shownMessages = '';

/** `builder` is { index, blueprint, tool, problem, problems, checking, canUndo }. */
export function renderBuilder({ screen, builder, canSave }) {
  elements.screen.hidden = screen !== 'builder';
  if (screen !== 'builder') return;

  tabButtons.forEach((button, index) => {
    setContent(button, { icon: 'home' }, ` ${index + 1}`);
    button.setAttribute('aria-label', t('myHouse', { number: index + 1 }));
    button.setAttribute('aria-pressed', String(index === builder.index));
  });
  toolButtons.forEach(({ tool, button, name }) => {
    name.textContent = t(`tool-${tool}`);
    button.setAttribute('aria-pressed', String(tool === builder.tool));
  });
  elements.plan.innerHTML = drawPlan(builder) + drawCursor();
  elements.plan.setAttribute('aria-label', t('floorPlan'));

  const messages = getMessages(builder);
  // Screen readers repeat the messages whenever they are written.
  if (shownMessages !== messages.join()) {
    shownMessages = messages.join();
    elements.message.replaceChildren(
      ...messages.map(([icon, text]) => {
        const line = document.createElement('p');
        setContent(line, { icon }, ` ${text}`);
        return line;
      }),
    );
  }
  elements.message.classList.toggle('builder-problem', builder.problems.length > 0);
  elements.undo.disabled = !builder.canUndo;
  elements.play.disabled = builder.checking;
  elements.saved.hidden = !canSave;
  elements.save.hidden = canSave;
}
