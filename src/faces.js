// Cartoon faces, drawn on a canvas. Every face has several expressions side by
// side in one texture, and shows one of them at a time.

import * as THREE from 'three';
import { createCanvasTexture } from './textures.js';

// The size of one expression in pixels, in the proportions of a head.
const WIDTH = 256;
const HEIGHT = 234;
const EYES_X = [84, 172];
const EYES_Y = 108;
const INK = '#23324d';

function ellipse(context, color, x, y, radiusX, radiusY = radiusX) {
  context.fillStyle = color;
  context.beginPath();
  context.ellipse(x, y, radiusX, radiusY, 0, 0, Math.PI * 2);
  context.fill();
}

/** A curved line from one point to another, pulled towards the middle one. */
function curve(context, width, [startX, startY], [pullX, pullY], [endX, endY], color = INK) {
  context.strokeStyle = color;
  context.lineWidth = width;
  context.lineCap = 'round';
  context.beginPath();
  context.moveTo(startX, startY);
  context.quadraticCurveTo(pullX, pullY, endX, endY);
  context.stroke();
}

function openEyes(context, { radiusX, radiusY, iris, pupil }) {
  for (const x of EYES_X) {
    ellipse(context, '#ffffff', x, EYES_Y, radiusX, radiusY);
    ellipse(context, iris, x, EYES_Y + 3, pupil);
    ellipse(context, INK, x, EYES_Y + 3, pupil * 0.62);
    ellipse(context, '#ffffff', x + pupil * 0.35, EYES_Y - pupil * 0.35, pupil * 0.3);
  }
}

function closedEyes(context) {
  for (const x of EYES_X) {
    curve(context, 8, [x - 22, EYES_Y], [x, EYES_Y + 20], [x + 22, EYES_Y]);
  }
}

/** `inner` and `outer` are the heights of the two ends of each eyebrow. */
function eyebrows(context, color, width, left, right = left) {
  [left, right].forEach(({ inner, outer, arch }, index) => {
    const side = index === 0 ? -1 : 1;
    const x = EYES_X[index];
    curve(
      context,
      width,
      [x + side * 28, outer],
      [x, (inner + outer) / 2 - arch],
      [x - side * 26, inner],
      color,
    );
  });
}

function cheeks(context, color) {
  for (const x of [42, 214]) ellipse(context, color, x, 156, 20, 13);
}

function drawPlayer(context, blinking) {
  cheeks(context, '#ff9d5c');
  if (blinking) closedEyes(context);
  else openEyes(context, { radiusX: 27, radiusY: 33, iris: '#7a3cff', pupil: 20 });
  // Lower in the middle: determined, but not angry.
  eyebrows(context, '#7a4a1e', 11, { inner: 68, outer: 62, arch: 7 });
  // A small smile, a little higher on one side.
  curve(context, 9, [96, 172], [134, 204], [166, 164]);
  curve(context, 7, [160, 160], [168, 162], [172, 170]);
}

/** Everybody in the town: a wide, friendly smile. */
function drawNeighbour(context, { iris, brows }, blinking) {
  cheeks(context, '#ff9a86');
  if (blinking) closedEyes(context);
  else openEyes(context, { radiusX: 24, radiusY: 29, iris, pupil: 18 });
  eyebrows(context, brows, 9, { inner: 62, outer: 66, arch: 12 });
  curve(context, 9, [92, 168], [128, 210], [164, 168]);
}

const HOMEOWNER_BROWS = {
  calm: [{ inner: 58, outer: 64, arch: 14 }],
  // One eyebrow up: "What was that?"
  curious: [{ inner: 64, outer: 68, arch: 6 }, { inner: 42, outer: 50, arch: 20 }],
  alarmed: [{ inner: 72, outer: 46, arch: 2 }],
};

function drawHomeowner(context, mood, blinking) {
  cheeks(context, '#ff8f7a');
  if (blinking) closedEyes(context);
  else openEyes(context, { radiusX: 27, radiusY: 27, iris: '#3f8f5b', pupil: mood === 'calm' ? 16 : 13 });
  eyebrows(context, '#7a4a26', 15, ...HOMEOWNER_BROWS[mood]);
  // The moustache is a block model, see src/outfits.js. The mouth is under it.
  if (mood === 'calm') curve(context, 8, [106, 202], [128, 216], [150, 202]);
  else ellipse(context, '#8c2f39', 128, 207, 17, 15);
}

/** `expressions` maps names to drawing functions. The first one is shown first. */
function createFace(skin, expressions) {
  const names = Object.keys(expressions);
  const map = createCanvasTexture(WIDTH * names.length, HEIGHT, (context) => {
    // The same colour as the head, so the edges of the picture do not show.
    context.fillStyle = `#${new THREE.Color(skin).getHexString()}`;
    context.fillRect(0, 0, WIDTH * names.length, HEIGHT);
    names.forEach((name, index) => {
      context.save();
      context.translate(index * WIDTH, 0);
      expressions[name](context);
      context.restore();
    });
  });
  map.repeat.x = 1 / names.length;
  return {
    material: new THREE.MeshLambertMaterial({ map }),
    show(name) {
      map.offset.x = names.indexOf(name) / names.length;
    },
  };
}

// Every face needs 'calm' and 'blink', which src/character.js uses.

export function createPlayerFace(skin) {
  return createFace(skin, {
    calm: (context) => drawPlayer(context, false),
    blink: (context) => drawPlayer(context, true),
  });
}

/** `iris` and `brows` are colours. */
export function createNeighbourFace(skin, colors) {
  return createFace(skin, {
    calm: (context) => drawNeighbour(context, colors, false),
    blink: (context) => drawNeighbour(context, colors, true),
  });
}

export function createHomeownerFace(skin) {
  return createFace(skin, {
    calm: (context) => drawHomeowner(context, 'calm', false),
    blink: (context) => drawHomeowner(context, 'calm', true),
    curious: (context) => drawHomeowner(context, 'curious', false),
    alarmed: (context) => drawHomeowner(context, 'alarmed', false),
  });
}
