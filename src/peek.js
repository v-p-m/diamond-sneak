// The eyes of the player, peeking out of a hiding spot.

import * as THREE from 'three';
import { createCanvasTexture } from './textures.js';

const FRAME = { width: 160, height: 176 };
// The width in metres.
const SIZE = 0.68;
const OPEN_SECONDS = 0.35;
// Over the outline of the hiding spot.
const RENDER_ORDER = 10;

// The pictures in the texture, from left to right: where the eyes look, from -1 to
// 1, and how far the lids are open.
const PICTURES = [
  { look: 0, open: 1 },
  { look: -1, open: 1 },
  { look: 1, open: 1 },
  { look: 0, open: 0.45 },
  { look: 0, open: 0 },
];
const [AHEAD, LEFT, RIGHT, HALF, CLOSED] = PICTURES.keys();
const BLINK = [[HALF, 0.06], [CLOSED, 0.1], [HALF, 0.06]];
// Pictures and their seconds, over and over.
const SHOW = [
  [AHEAD, 1.1], ...BLINK, [LEFT, 0.9], [AHEAD, 0.25], [RIGHT, 0.9], ...BLINK, [AHEAD, 0.4], ...BLINK,
];
const SHOW_SECONDS = SHOW.reduce((sum, [, seconds]) => sum + seconds, 0);

/** The picture to show at a time in seconds. */
export function getPicture(time) {
  let left = time % SHOW_SECONDS;
  for (const [picture, seconds] of SHOW) {
    if (left < seconds) return picture;
    left -= seconds;
  }
  return AHEAD;
}

function drawEye(context, x, y, { look, open }) {
  const [width, height] = [24, 30];
  context.lineWidth = 6;
  context.strokeStyle = '#1e1b4b';
  if (open === 0) {
    // A happy closed eye.
    context.beginPath();
    context.arc(x, y + 12, 20, Math.PI * 1.15, Math.PI * 1.85);
    context.stroke();
    return;
  }
  context.save();
  context.beginPath();
  context.ellipse(x, y, width, height * open, 0, 0, Math.PI * 2);
  context.fillStyle = '#ffffff';
  context.fill();
  context.stroke();
  context.clip();
  context.beginPath();
  context.ellipse(x + look * 9, y + 2, 13, 17, 0, 0, Math.PI * 2);
  context.fillStyle = '#1e1b4b';
  context.fill();
  context.beginPath();
  context.arc(x + look * 9 + 5, y - 6, 5.5, 0, Math.PI * 2);
  context.fillStyle = '#ffffff';
  context.fill();
  context.restore();
}

/** A gap that is pointed at both ends, as if two doors were pushed apart. */
function traceGap(context, inset) {
  const { width, height } = FRAME;
  const middle = width / 2;
  const [top, bottom] = [4 + inset * 1.6, height - 4 - inset * 1.6];
  const bulge = middle * 1.27 - inset * 1.3;
  context.beginPath();
  context.moveTo(middle, top);
  context.bezierCurveTo(middle + bulge, top + 38, middle + bulge, bottom - 38, middle, bottom);
  context.bezierCurveTo(middle - bulge, bottom - 38, middle - bulge, top + 38, middle, top);
  context.closePath();
}

/** The yellow face of the player in a dark gap. */
function drawPicture(context, picture) {
  const { width, height } = FRAME;
  traceGap(context, 0);
  context.fillStyle = '#1e1b4b';
  context.fill();
  context.save();
  traceGap(context, 7);
  context.clip();
  context.fillStyle = '#ffd23f';
  context.fillRect(0, height / 2 - 46, width, 92);
  context.restore();
  for (const side of [-1, 1]) drawEye(context, width / 2 + side * 27, height / 2, picture);
}

/** `position` is the middle of the eyes. Add the returned `sprite` to the furniture. */
export function createPeek([x, y, z]) {
  const map = createCanvasTexture(FRAME.width * PICTURES.length, FRAME.height, (context) => {
    PICTURES.forEach((picture, index) => {
      context.save();
      context.translate(index * FRAME.width, 0);
      drawPicture(context, picture);
      context.restore();
    });
  });
  map.repeat.x = 1 / PICTURES.length;
  // Seen from every side, because the camera may be behind the furniture.
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map, depthTest: false, depthWrite: false, fog: false }),
  );
  sprite.renderOrder = RENDER_ORDER;
  sprite.visible = false;

  return {
    sprite,
    /** `time` is in seconds since the player climbed in. */
    animate(time) {
      map.offset.x = getPicture(time) / PICTURES.length;
      // The gap opens from the middle.
      const opened = THREE.MathUtils.smoothstep(time, 0, OPEN_SECONDS);
      sprite.scale.set(SIZE * opened, (SIZE * FRAME.height) / FRAME.width, 1);
      sprite.position.set(x + Math.sin(time * 1.6) * 0.03, y + Math.sin(time * 2.4) * 0.03, z);
    },
  };
}
