// The small pictures in the speech bubbles of the homeowners, drawn in code.

import { createCanvasTexture } from './textures.js';

const SIZE = 128;
const INK = '#23324d';

/** Fill a shape made of circles, each as [x, y, radius]. */
function dots(context, color, circles) {
  context.fillStyle = color;
  for (const [x, y, radius] of circles) {
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.fill();
  }
}

function box(context, color, x, y, width, height) {
  context.fillStyle = color;
  context.fillRect(x, y, width, height);
}

function shape(context, color, points) {
  context.fillStyle = color;
  context.beginPath();
  points.forEach(([x, y]) => context.lineTo(x, y));
  context.closePath();
  context.fill();
}

// Each one fits in a circle around (64, 52), about 60 wide.
const PICTURES = {
  sun(context) {
    for (let ray = 0; ray < 8; ray += 1) {
      const angle = (ray / 8) * Math.PI * 2;
      dots(context, '#ff9f1c', [[64 + Math.cos(angle) * 25, 52 + Math.sin(angle) * 25, 5]]);
    }
    dots(context, '#ffc921', [[64, 52, 17]]);
  },
  heart(context) {
    dots(context, '#ff4f79', [[52, 43, 14], [76, 43, 14]]);
    shape(context, '#ff4f79', [[41, 51], [64, 78], [87, 51], [64, 40]]);
  },
  cake(context) {
    box(context, '#ffb35c', 38, 54, 52, 22);
    box(context, '#ff7eb6', 38, 46, 52, 13);
    box(context, '#4dabf7', 61, 30, 6, 16);
    dots(context, '#ffc921', [[64, 26, 5]]);
  },
  flower(context) {
    box(context, '#3fae55', 61, 54, 6, 27);
    for (let petal = 0; petal < 5; petal += 1) {
      const angle = (petal / 5) * Math.PI * 2 - Math.PI / 2;
      dots(context, '#9b7bff', [[64 + Math.cos(angle) * 13, 44 + Math.sin(angle) * 13, 9]]);
    }
    dots(context, '#ffc921', [[64, 44, 8]]);
  },
  music(context) {
    dots(context, INK, [[49, 70, 9], [77, 64, 9]]);
    box(context, INK, 52, 34, 6, 36);
    box(context, INK, 80, 28, 6, 36);
    shape(context, INK, [[52, 34], [86, 27], [86, 38], [52, 45]]);
  },
  cat(context) {
    shape(context, '#ff9f45', [[41, 26], [61, 38], [43, 54]]);
    shape(context, '#ff9f45', [[87, 26], [67, 38], [85, 54]]);
    dots(context, '#ff9f45', [[64, 55, 23]]);
    dots(context, INK, [[55, 51, 3.5], [73, 51, 3.5]]);
    dots(context, '#ff4f79', [[64, 61, 3.5]]);
  },
};

export const SPEECH_PICTURES = Object.keys(PICTURES);

function drawBubble(context, color, grow) {
  context.fillStyle = color;
  context.beginPath();
  context.ellipse(64, 52, 50 + grow, 42 + grow, 0, 0, Math.PI * 2);
  context.fill();
  shape(context, color, [[48 - grow, 86], [80 + grow, 86], [64, 107 + grow * 1.5]]);
}

/** A white speech bubble with one of SPEECH_PICTURES in it. */
export function createSpeechTexture(name) {
  return createCanvasTexture(SIZE, SIZE, (context) => {
    drawBubble(context, INK, 6);
    drawBubble(context, '#ffffff', 0);
    PICTURES[name](context);
  });
}
