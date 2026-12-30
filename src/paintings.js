// The pictures on the walls.

import * as THREE from 'three';
import { addBlock } from './blocks.js';
import { createCanvasTexture } from './textures.js';

export const PAINTING_WIDTH = 1.1;
const PAINTING_HEIGHT = 0.8;
const BORDER = 0.08;
const FRAME_COLORS = [0xffc53d, 0xff7a59, 0x7a5cff, 0x2fb5a5];

function dot(context, color, x, y, radius) {
  context.fillStyle = color;
  context.beginPath();
  context.arc(x, y, radius, 0, Math.PI * 2);
  context.fill();
}

function polygon(context, color, points) {
  context.fillStyle = color;
  context.beginPath();
  points.forEach(([x, y]) => context.lineTo(x, y));
  context.fill();
}

function background(context, color) {
  context.fillStyle = color;
  context.fillRect(0, 0, 176, 128);
}

// Every picture is 176 x 128 pixels.
const PICTURES = [
  function sunnyHills(context) {
    background(context, '#8fdcff');
    dot(context, '#ffd43b', 132, 36, 20);
    dot(context, '#8ce06a', 40, 150, 70);
    dot(context, '#4fc45a', 130, 165, 80);
    polygon(context, '#ff5d5d', [[34, 72], [50, 56], [66, 72]]);
    context.fillStyle = '#ffffff';
    context.fillRect(38, 72, 24, 18);
  },
  function cat(context) {
    background(context, '#ffd1e3');
    polygon(context, '#ff9f1c', [[52, 58], [56, 18], [84, 42]]);
    polygon(context, '#ff9f1c', [[124, 58], [120, 18], [92, 42]]);
    dot(context, '#ff9f1c', 88, 74, 40);
    dot(context, '#23324d', 73, 68, 6);
    dot(context, '#23324d', 103, 68, 6);
    polygon(context, '#ff5da2', [[81, 80], [95, 80], [88, 88]]);
    context.strokeStyle = '#23324d';
    context.lineWidth = 3;
    context.beginPath();
    for (const side of [-1, 1]) {
      for (const y of [80, 88]) {
        context.moveTo(88 + side * 20, y);
        context.lineTo(88 + side * 54, y - 5 + (y - 80));
      }
    }
    context.stroke();
  },
  function rocket(context) {
    background(context, '#4a3fb5');
    [[22, 24], [50, 92], [146, 30], [156, 98], [30, 60], [126, 74]].forEach(([x, y], index) =>
      dot(context, '#fff3b0', x, y, 2 + (index % 3)),
    );
    polygon(context, '#ffd43b', [[78, 98], [88, 122], [98, 98]]);
    polygon(context, '#ff5d5d', [[60, 98], [74, 66], [102, 66], [116, 98]]);
    context.fillStyle = '#ffffff';
    context.fillRect(72, 40, 32, 58);
    polygon(context, '#ff5d5d', [[72, 40], [88, 10], [104, 40]]);
    dot(context, '#4dabf7', 88, 60, 9);
  },
  function flower(context) {
    background(context, '#fff3b0');
    context.fillStyle = '#58b84a';
    context.fillRect(84, 66, 8, 62);
    polygon(context, '#58b84a', [[88, 112], [120, 88], [124, 104]]);
    for (let index = 0; index < 6; index += 1) {
      const angle = (index / 6) * Math.PI * 2;
      dot(context, '#ff5da2', 88 + Math.cos(angle) * 24, 52 + Math.sin(angle) * 24, 15);
    }
    dot(context, '#ff9f1c', 88, 52, 15);
  },
  function fish(context) {
    background(context, '#3fb8e0');
    polygon(context, '#ffd43b', [[118, 64], [152, 38], [152, 90]]);
    context.fillStyle = '#ffd43b';
    context.beginPath();
    context.ellipse(82, 64, 46, 30, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#ff7a59';
    context.fillRect(78, 37, 12, 54);
    dot(context, '#ffffff', 56, 56, 8);
    dot(context, '#23324d', 54, 56, 4);
    [[24, 40, 5], [18, 24, 7], [30, 12, 4]].forEach((bubble) => dot(context, '#d6f5ff', ...bubble));
  },
  function shapes(context) {
    background(context, '#ffffff');
    [['#ff5d5d', 0, 0, 70, 56], ['#ffd43b', 78, 0, 98, 30], ['#4dabf7', 78, 38, 44, 90], ['#58d64a', 0, 64, 70, 64], ['#9b7bff', 130, 38, 46, 90]].forEach(
      ([color, ...box]) => {
        context.fillStyle = color;
        context.fillRect(...box);
      },
    );
  },
];

/** A framed picture. Its back is at z = 0 and it faces +z. */
export function createPainting(index) {
  const painting = new THREE.Group();
  const frameColor = FRAME_COLORS[index % FRAME_COLORS.length];
  addBlock(painting, frameColor, [PAINTING_WIDTH, PAINTING_HEIGHT, 0.06], [0, 0, 0.03]);
  const map = createCanvasTexture(176, 128, PICTURES[index % PICTURES.length]);
  const picture = new THREE.Mesh(
    new THREE.PlaneGeometry(PAINTING_WIDTH - BORDER * 2, PAINTING_HEIGHT - BORDER * 2),
    new THREE.MeshLambertMaterial({ map }),
  );
  picture.position.z = 0.065;
  picture.receiveShadow = true;
  painting.add(picture);
  return painting;
}
