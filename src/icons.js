// Every picture of the menus and the HUD, drawn as inline SVG so that they look
// the same on all devices. Emojis would look different on each of them.

const INK = '#1e293b';
const OUTLINE = `stroke="${INK}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"`;

/** A shape with the outline that all icons share. */
const shape = (d, fill) => `<path d="${d}" fill="${fill}"/>`;
/** A detail inside a shape, without an outline. */
const detail = (d, fill) => `<path d="${d}" fill="${fill}" stroke="none"/>`;
const line = (d, color = INK, width = 2.2) =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}"/>`;
/** A coloured line with an outline. */
const pipe = (d, color, width = 2.4) => line(d, INK, width + 3.4) + line(d, color, width);
const circle = (x, y, r, fill, more = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${more}/>`;
const dot = (x, y, r, fill) => circle(x, y, r, fill, 'stroke="none"');
const rect = (x, y, w, h, r, fill, more = '') =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${more}/>`;
const turned = (degrees, content) => `<g transform="rotate(${degrees} 12 12)">${content}</g>`;

const drawCar = (color) =>
  shape('M6.2 11.5 8.6 6h6.8l2.4 5.5z', '#a5f3fc') +
  shape('M2 11.3h20v6.2H2z', color) +
  circle(6.8, 17.8, 2.7, '#475569') +
  circle(17.2, 17.8, 2.7, '#475569');

const STAR =
  'M12 3.1l2.9 5.8 6.4 1-4.6 4.5 1.1 6.4-5.8-3-5.8 3 1.1-6.4-4.6-4.5 6.4-1z';

/** Eight teeth round a wheel. */
const GEAR = `M${Array.from({ length: 32 }, (_, index) => {
  const radius = index % 4 < 2 ? 10.3 : 7.4;
  const angle = ((index - 0.5) / 32) * Math.PI * 2;
  return `${(12 + Math.cos(angle) * radius).toFixed(1)} ${(12 + Math.sin(angle) * radius).toFixed(1)}`;
}).join('L')}z`;

const speaker = (fill) => shape('M2.5 9h4L12 4.5v15L6.5 15h-4z', fill);

// The houses take the colours of a level from --wall and --roof.
const WALL = 'var(--wall, #fde68a)';
const ROOF = 'var(--roof, #ef4444)';
const houseWindow = (x, y) => rect(x, y, 6, 6, 1, '#a5f3fc', 'stroke-width="1.8"');
const houseDoor = shape('M27.5 45V35.5a4.5 4.5 0 0 1 9 0V45z', '#4ade80');

// Icons are 24 x 24, apart from the wider houses of the house list.
const WIDE = {
  /** A cosy cottage. */
  houseEasy:
    rect(41, 11, 6, 12, 1, '#c98a4b') +
    rect(16, 25, 32, 20, 1, WALL) +
    shape('M10.5 27 32 9.5 53.5 27z', ROOF) +
    houseDoor +
    houseWindow(19.3, 31.5) +
    houseWindow(38.7, 31.5) +
    shape('M4 45a5 5 0 0 1 10 0z', '#4ade80'),
  /** Two storeys. */
  houseMedium:
    rect(42, 4, 6, 13, 1, '#c98a4b') +
    rect(15, 17, 34, 28, 1, WALL) +
    shape('M9.5 18.5 32 3.5 54.5 18.5z', ROOF) +
    houseDoor +
    [18.5, 29, 39.5].map((x) => houseWindow(x, 22)).join('') +
    houseWindow(18.5, 33.5) +
    houseWindow(39.5, 33.5),
  /** A grand villa with a tower on both sides. */
  houseHard:
    rect(16, 22, 32, 23, 1, WALL) +
    shape('M13.5 23.5 32 9.5 50.5 23.5z', ROOF) +
    line('M32 9V2.5') +
    shape('M32 2.5l7 2.2-7 2.3z', '#fbbf24') +
    rect(4, 18, 13, 27, 1, WALL) +
    rect(47, 18, 13, 27, 1, WALL) +
    shape('M2 19.5 10.5 6 19 19.5z', ROOF) +
    shape('M45 19.5 53.5 6 62 19.5z', ROOF) +
    houseDoor +
    houseWindow(29, 24) +
    [7.5, 50.5].map((x) => houseWindow(x, 23) + houseWindow(x, 34)).join(''),
  /** A shop with a striped awning and a round loaf on the sign. */
  houseBakery:
    rect(12, 12, 40, 33, 1, WALL) +
    rect(9, 8, 46, 6, 1, ROOF) +
    houseDoor +
    houseWindow(18.5, 33.5) +
    houseWindow(39.5, 33.5) +
    shape('M10 24h44v5H10z', '#ffffff') +
    [10, 22.6, 35.2, 47.8].map((x) => rect(x, 24, 6.3, 5, 0, ROOF)).join('') +
    shape('M25 21.5a7 5.5 0 0 1 14 0z', '#e0913a'),
};

const SQUARE = {
  diamond:
    detail('M7 3.5h10l5 6.3L12 21.5 2 9.8z', '#22d3ee') +
    detail('M7 3.5h5L8.2 9.8H2zM8.2 9.8h7.6L12 21.5z', '#67e8f9') +
    detail('M12 3.5 8.2 9.8h7.6z', '#cffafe') +
    detail('M6.9 4.9l.8 1.7 1.7.8-1.7.8-.8 1.7-.8-1.7-1.7-.8 1.7-.8z', '#fff') +
    shape('M7 3.5h10l5 6.3L12 21.5 2 9.8z', 'none'),
  starFilled: shape(STAR, '#fbbf24') + detail('M11.4 6.6 9.7 10l-3.5.6 3.9 1.1z', '#fef3c7'),
  starEmpty: shape(STAR, '#cbd5e1'),
  lock:
    pipe('M7.8 11V7.8a4.2 4.2 0 0 1 8.4 0V11', '#64748b') +
    rect(3.8, 10.5, 16.4, 11, 3, '#f59e0b') +
    detail('M6 13.2q0-1.2 1.2-1.2h9.6q1.2 0 1.2 1.2z', '#fcd34d') +
    dot(12, 15.6, 1.7, INK) +
    line('M12 16v2', INK, 1.8),
  home:
    shape('M4.5 10.5h15v10.5h-15z', '#fde68a') +
    shape('M1.8 12 12 2.8 22.2 12z', '#ef4444') +
    detail('M9.7 20v-4.2a2.3 2.3 0 0 1 4.6 0V20z', '#15803d'),

  // The menu
  playTriangle: shape('M6.5 3.8 20.5 12 6.5 20.2z', '#fff'),
  shirt:
    shape('M8.3 3.2c1 2.4 6.4 2.4 7.4 0L22 6.8l-2 5-2.5-1v10h-11v-10l-2.5 1-2-5z', '#fb7185') +
    detail('M7.6 13h8.8v2.8H7.6z', '#fff'),
  modeEasy:
    rect(5, 15, 4, 5, 1.6, '#86efac') +
    rect(12.5, 15, 4, 5, 1.6, '#86efac') +
    circle(19, 11.5, 3.3, '#86efac') +
    shape('M2.2 16.5a8 9.5 0 0 1 16 0z', '#22c55e') +
    detail('M8 9.8h4.4l1.3 2.8-1.3 2.4H8l-1.3-2.4z', '#bbf7d0') +
    dot(20, 11, 0.9, INK),
  modeNormal:
    shape('M1.8 8.2c3-2.2 7-1.7 10.2.3 3.2-2 7.2-2.5 10.2-.3 0 6-2 9.3-5.6 9.3-2.5 0-3.2-2.2-4.6-2.2S9.9 17.5 7.4 17.5C3.8 17.5 1.8 14.2 1.8 8.2z', '#8b5cf6') +
    '<ellipse cx="7.3" cy="11.8" rx="2.7" ry="2.1" fill="#fff" stroke="none"/>' +
    '<ellipse cx="16.7" cy="11.8" rx="2.7" ry="2.1" fill="#fff" stroke="none"/>' +
    dot(8, 11.8, 1.2, INK) +
    dot(17.4, 11.8, 1.2, INK),
  modeHard:
    shape('M12.5 1.8c.6 4.2 7.2 6.6 7.2 13a7.7 7.2 0 0 1-15.4 0c0-3.2 2-5 3-7.1.8 1.1 1.3 2 2.2 2.4 1.6-2.2 2.5-5 3-8.3z', '#f97316') +
    detail('M12.2 11.8c.5 2.2 3.2 2.9 3.2 5.5a3.3 3.3 0 0 1-6.6 0c0-2.3 2.5-3.2 3.4-5.5z', '#fde047'),
  hammer: turned(
    45,
    rect(9.9, 8, 4.2, 14.3, 1.6, '#f59e0b') + shape('M5 3.2h11l3.5 3.2-3.5 3.2H5z', '#cbd5e1'),
  ),
  gear: shape(GEAR, '#94a3b8') + circle(12, 12, 3, '#fff'),
  medal:
    shape('M6 2.2h5l2 7-4 2zM18 2.2h-5l-2 7 4 2z', '#ef4444') +
    circle(12, 15, 6.7, '#fbbf24') +
    detail('M12 10.9l1.3 2.6 2.9.4-2.1 2 .5 2.9-2.6-1.4-2.6 1.4.5-2.9-2.1-2 2.9-.4z', '#fff7d6'),
  check: circle(12, 12, 9.7, '#22c55e') + line('M7.3 12.4l3.2 3.2 6.2-6.7', '#fff', 3),
  gift:
    line('M12 7C9 1 4.5 3.5 6.5 7M12 7c3-6 7.5-3.5 5.5 0', '#fbbf24', 2.6) +
    rect(4, 11, 16, 10.5, 1.5, '#f472b6') +
    rect(2.5, 7, 19, 4.8, 1.5, '#f9a8d4') +
    detail('M10.4 8h3.2v12.4h-3.2z', '#fbbf24'),

  // The daily challenge, one for each twist. Footsteps are also a tool.
  footsteps:
    '<ellipse cx="7" cy="12.3" rx="3.6" ry="5" fill="#fb7185"/>' +
    '<ellipse cx="17" cy="6.8" rx="3.6" ry="5" fill="#fb7185"/>' +
    circle(7, 20.3, 2.2, '#fb7185') +
    circle(17, 14.8, 2.2, '#fb7185'),
  flashlight: turned(
    -30,
    shape('M15 8 21.5 5v14L15 16z', '#fde047') +
      rect(1.8, 9, 10, 6, 1.8, '#ef4444') +
      shape('M10.5 9 15.5 6.2v11.6L10.5 15z', '#94a3b8') +
      line('M5 12h2.5', '#fff', 2),
  ),
  door:
    shape('M4.8 21.5V8.7a7.2 6.7 0 0 1 14.4 0v12.8z', '#d97706') +
    detail('M7.6 12V8.9a4.4 3.9 0 0 1 8.8 0V12zM7.6 14h5.2v5H7.6z', '#fbbf24') +
    dot(15.8, 15.5, 1.3, INK),
  car: drawCar('#ff5d5d'),
  carBlue: drawCar('#3f8cff'),
  carGreen: drawCar('#35c05a'),
  carPink: drawCar('#ff7ac0'),
  carPurple: drawCar('#8f5cff'),
  carGold: drawCar('#ffc21f'),
  /** Out through an open door. */
  exit:
    shape('M2.5 2.5h12v19h-12z', '#d97706') +
    detail('M5 5h7v14H5z', '#7c2d12') +
    pipe('M9 12h7', '#4ade80', 3) +
    shape('M15.5 6.8 22.5 12l-7 5.2z', '#4ade80'),
  juice:
    line('M13 8l1.5-5.5H19', INK, 2.4) +
    shape('M4.8 7.5h14.4L17.5 21.5h-11z', '#e0f2fe') +
    detail('M6.4 11h11.2l-1.1 9.3h-9z', '#fb923c'),

  // The HUD, the hints and the settings
  pause: rect(5, 3.5, 5, 17, 1.5, '#38bdf8') + rect(14, 3.5, 5, 17, 1.5, '#38bdf8'),
  soundOn: speaker('#fbbf24') + line('M15.7 9a4.2 4.2 0 0 1 0 6M18.5 5.8a8.7 8.7 0 0 1 0 12.4'),
  soundOff: speaker('#cbd5e1') + line('M16 9.2l5.6 5.6M21.6 9.2 16 14.8', '#dc2626', 2.8),
  key:
    shape('M10.5 10h11.3v4h-1.8v3h-3.5v-3h-6z', '#fbbf24') +
    circle(7, 12, 5, '#fbbf24') +
    circle(7, 12, 1.5, '#fff'),
  timer:
    rect(9.7, 1.5, 4.6, 4, 1, '#ef4444') +
    circle(12, 13.5, 8.3, '#fff') +
    line('M12 8.8v4.7l3 2'),
  person: shape('M3 21.5c0-10.5 18-10.5 18 0z', '#60a5fa') + circle(12, 7.5, 5, '#fcd9b6'),
  arrowUp: shape('M12 2.5l9 9h-5v9.5H8v-9.5H3z', '#4ade80'),
  arrowDown: shape('M12 21.5l-9-9h5V3h8v9.5h5z', '#4ade80'),
  question: pipe('M7.8 8.3a4.2 4.2 0 1 1 6.2 3.7c-1.5.8-2 1.5-2 2.9M12 19.7v.1', '#fde047', 3),
  bulb:
    rect(8.7, 16, 6.6, 5.7, 1.8, '#94a3b8') +
    shape('M8.5 17c0-2.5-3.5-3.7-3.5-8a7 7 0 0 1 14 0c0 4.3-3.5 5.5-3.5 8z', '#fde047') +
    line('M8.3 8.8a3.7 3.7 0 0 1 2.7-3.3', '#fff', 1.8),
  music:
    line('M9 17.5V5l11-2.5V15') +
    shape('M9 5l11-2.5v4L9 9z', '#a78bfa') +
    circle(6, 17.8, 3.2, '#a78bfa') +
    circle(17, 15.5, 3.2, '#a78bfa'),
  bell:
    circle(12, 19.3, 2.5, '#f59e0b') +
    shape('M3.5 18.2c2.3-2 2-4.5 2.3-8.2a6.2 6.5 0 0 1 12.4 0c.3 3.7 0 6.2 2.3 8.2z', '#fbbf24'),
  /** A cloud with a cross. */
  offline:
    shape('M6.5 19a5 5 0 0 1-.6-9.9 6.5 6.5 0 0 1 12.4 1A4.5 4.5 0 0 1 17.8 19z', '#cbd5e1') +
    line('M9.5 11.5l5 5M14.5 11.5l-5 5', '#dc2626', 2.4),
  camera:
    shape('M15 11l7-4v11l-7-4z', '#94a3b8') +
    rect(2, 6, 14, 13, 2.5, '#38bdf8') +
    circle(9, 12.5, 2.8, '#fff'),

  // The house builder
  undo: pipe('M8 9h7a4.7 4.7 0 0 1 0 9.5H8.5', '#38bdf8') + shape('M9.5 3.5v11L2.2 9z', '#38bdf8'),
  turn: pipe('M18.5 13.5a6.7 6.7 0 1 1-3-7', '#4ade80') + shape('M13.5 1.8l8 4.7-7.5 5z', '#4ade80'),
  trash:
    line('M9 5V2.5h6V5') +
    shape('M5 7h14l-1.3 14.5H6.3z', '#94a3b8') +
    rect(3, 4.5, 18, 3.7, 1.2, '#cbd5e1') +
    line('M10 12v5.5M14 12v5.5', INK, 1.8),
  save:
    shape('M3 4.5Q3 3 4.5 3H17l4 4v12.5q0 1.5-1.5 1.5h-15Q3 21 3 19.5z', '#60a5fa') +
    detail('M7.5 4.1h8v4.4h-8z', '#e2e8f0') +
    detail('M6.5 12.5h11v7.4h-11z', '#fff'),
  sponge:
    rect(2, 6, 20, 13, 3.5, '#fde047') +
    dot(7, 10.5, 1.5, '#eab308') +
    dot(13, 13.5, 1.8, '#eab308') +
    dot(17.5, 9.7, 1.2, '#eab308') +
    dot(7.7, 15.3, 1.1, '#eab308'),
  books:
    rect(3, 15.5, 18, 5.5, 1.2, '#ef4444') +
    rect(5, 10, 15, 5.5, 1.2, '#4ade80') +
    rect(3.5, 4.5, 15, 5.5, 1.2, '#60a5fa') +
    line('M7.3 5.8v2.8M8.8 11.3v2.8M6.8 16.8v2.8', '#fff', 1.6),
  search: pipe('M15.5 15.5l4.7 4.7', '#f59e0b') + circle(10, 10, 7.2, '#cffafe'),
  stop: shape('M8 2.5h8l5.5 5.5v8L16 21.5H8L2.5 16V8z', '#ef4444') + line('M7.5 12h9', '#fff', 3.4),
  wrench: shape('M21 7.5a6 6 0 0 1-7.9 6.6l-5.7 5.7a2.6 2.6 0 0 1-3.7-3.7l5.7-5.7A6 6 0 0 1 16 2.5l-3 3.6.8 3.1 3.1.8z', '#94a3b8'),

  // Hats
  beanie:
    circle(12, 4.5, 2.7, '#fff') +
    shape('M4 17c0-14 16-14 16 0z', '#f472b6') +
    rect(2.5, 15.5, 19, 5.5, 2.2, '#fbcfe8'),
  cap:
    shape('M12 14.5h8.5q2 0 2 2.7H12z', '#1d4ed8') +
    shape('M2.5 17.2c0-14.5 15.5-14.5 15.5 0z', '#3b82f6') +
    dot(10.2, 6.7, 1.4, '#fff'),
  bunny:
    '<ellipse cx="8" cy="7" rx="2.7" ry="5.3" fill="#fff"/>' +
    '<ellipse cx="16" cy="7" rx="2.7" ry="5.3" fill="#fff"/>' +
    detail('M7.2 5h1.6v6H7.2zM15.2 5h1.6v6h-1.6z', '#f9a8d4') +
    circle(12, 15.5, 6.3, '#fff') +
    dot(9.5, 14.5, 1.1, INK) +
    dot(14.5, 14.5, 1.1, INK) +
    dot(12, 17.5, 1.3, '#f472b6'),
  chef:
    shape('M6.5 14C1 13 2 5.5 7.5 6.5 9 1.5 15 1.5 16.5 6.5 22 5.5 23 13 17.5 14v7h-11z', '#fff') +
    line('M6.5 17.3h11', '#94a3b8', 1.8),
  wizard:
    shape('M13.5 2 18 18.5H6z', '#8b5cf6') +
    '<ellipse cx="12" cy="18.7" rx="10" ry="2.8" fill="#7c3aed"/>' +
    detail('M12.5 8.5l.9 1.9 1.9.9-1.9.9-.9 1.9-.9-1.9-1.9-.9 1.9-.9z', '#fde047'),
  crown:
    shape('M3 20.5 2 7.5l5.5 4L12 3.5l4.5 8 5.5-4-1 13z', '#fbbf24') +
    dot(12, 15.8, 1.8, '#ef4444') +
    dot(7, 16.3, 1.3, '#38bdf8') +
    dot(17, 16.3, 1.3, '#38bdf8'),

  // Outfits
  backpack:
    line('M9 5V2.5h6V5') +
    shape('M4.5 21.5V11a7.5 7 0 0 1 15 0v10.5z', '#ef4444') +
    rect(7.5, 13.5, 9, 5.5, 1.2, '#fbbf24', 'stroke-width="1.8"') +
    line('M9.5 9h5', '#fff', 1.8),
  ball:
    circle(12, 12, 9.7, '#fff') +
    detail('M12 7.8l4 2.9-1.5 4.7h-5L8 10.7z', INK) +
    line('M12 7.8V3M16 10.7l4.5-1.5M14.5 15.4l2.7 3.9M9.5 15.4l-2.7 3.9M8 10.7 3.5 9.2', INK, 1.5),
  bee:
    '<ellipse cx="9" cy="6.5" rx="3.2" ry="4.3" fill="#e0f2fe"/>' +
    '<ellipse cx="15" cy="6.5" rx="3.2" ry="4.3" fill="#e0f2fe"/>' +
    '<ellipse cx="12" cy="14.5" rx="9.5" ry="6.3" fill="#fde047"/>' +
    line('M8.5 10v9M13 9.5v10', INK, 2.6) +
    dot(17.5, 13.5, 1.2, INK),
  dino:
    shape('M4 21.5V13L1.8 9.5 5.5 9 6 5l4 1.2 2-3.7h5.5a4.5 4.5 0 0 1 4.5 4.5v4.5h-7.5v2h3v3h-3v5z', '#4ade80') +
    dot(16.5, 6.7, 1.2, INK),
  rocket: turned(
    40,
    shape('M9 18.5h6L12 23z', '#fbbf24') +
      shape('M8 12l-4 4v4l4.5-2zM16 12l4 4v4l-4.5-2z', '#ef4444') +
      shape('M12 1.2c5 4 5.5 11 3.5 17.3h-7C6.5 12.2 7 5.2 12 1.2z', '#f1f5f9') +
      circle(12, 9.7, 2.1, '#38bdf8', 'stroke-width="1.8"'),
  ),
  bolt: shape('M14.5 1.8 4 13.5h6.5L8.5 22.2 20 9.8h-6.5z', '#fde047'),
};

/** The drawings by name, each a complete <svg> as text. */
export const ICONS = Object.fromEntries(
  [[SQUARE, '0 0 24 24'], [WIDE, '0 0 64 48']].flatMap(([drawings, viewBox]) =>
    Object.entries(drawings).map(([name, drawing]) => [
      name,
      `<svg class="icon" data-icon="${name}" viewBox="${viewBox}" aria-hidden="true" ${OUTLINE}>${drawing}</svg>`,
    ]),
  ),
);

/** A new element with the icon. Screen readers skip it. */
export function createIcon(name) {
  if (!Object.hasOwn(ICONS, name)) throw new Error(`There is no icon ${name}`);
  const template = document.createElement('template');
  template.innerHTML = ICONS[name];
  return template.content.firstChild;
}

/** Replace the elements of the page that only name an icon, as in data-icon="gear". */
export function fillIcons() {
  document.querySelectorAll('span[data-icon]').forEach((element) => {
    element.replaceWith(createIcon(element.dataset.icon));
  });
}

function createKey(label) {
  const key = document.createElement('kbd');
  key.textContent = label;
  return key;
}

/** Parts for setContent(), with a key for everything in [brackets]. */
export const splitKeys = (text) =>
  text
    .split(/\[([^\]]+)\]/)
    .map((part, index) => (index % 2 === 1 ? { key: part } : part))
    .filter((part) => part !== '');

const written = new WeakMap();

/**
 * Write text and icons into an element. Each part is a text, { icon: name }, or
 * { key: label } for a key of the keyboard.
 * Does nothing when they are there already, because screen readers may repeat
 * what is written.
 */
export function setContent(element, ...parts) {
  const key = JSON.stringify(parts);
  if (written.get(element) === key) return;
  written.set(element, key);
  element.replaceChildren(
    ...parts.map((part) => {
      if (typeof part === 'string') return part;
      return part.key ? createKey(part.key) : createIcon(part.icon);
    }),
  );
}
