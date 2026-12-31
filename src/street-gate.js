// The gate of a house on the street. It is shut and has a friendly sign while the
// house is locked, and swings open towards the house.

import * as THREE from 'three';
import { addBlock, mergeBlocks } from './blocks.js';
import { FENCE } from './yard.js';

export const GATE_WIDTH = 1.9;
const OPEN_ANGLE = 1.75;
// Between the gate and its posts.
const GAP = 0.12;

let signTexture = null;

/** A smiling padlock. A picture needs no translation. All the signs share it. */
function getSignTexture() {
  if (signTexture) return signTexture;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const context = canvas.getContext('2d');
  context.fillStyle = '#23324d';
  context.fillRect(0, 0, 128, 128);
  context.fillStyle = '#d9f3ff';
  context.fillRect(7, 7, 114, 114);
  context.lineCap = 'round';
  // The bow.
  for (const [color, width] of [['#23324d', 20], ['#aebbd0', 10]]) {
    context.strokeStyle = color;
    context.lineWidth = width;
    context.beginPath();
    context.moveTo(44, 62);
    context.lineTo(44, 44);
    context.arc(64, 44, 20, Math.PI, 0);
    context.lineTo(84, 62);
    context.stroke();
  }
  // The body with a face.
  context.fillStyle = '#23324d';
  context.fillRect(27, 53, 74, 60);
  context.fillStyle = '#ffd43b';
  context.fillRect(32, 58, 64, 50);
  context.fillStyle = '#23324d';
  for (const x of [51, 77]) {
    context.beginPath();
    context.arc(x, 74, 5, 0, Math.PI * 2);
    context.fill();
  }
  context.strokeStyle = '#23324d';
  context.lineWidth = 5;
  context.beginPath();
  context.arc(64, 82, 13, 0.15 * Math.PI, 0.85 * Math.PI);
  context.stroke();
  signTexture = new THREE.CanvasTexture(canvas);
  signTexture.colorSpace = THREE.SRGBColorSpace;
  return signTexture;
}

/** The middle of the gate is at x = 0, in the fence at z = 0. */
export function createStreetGate() {
  const width = GATE_WIDTH - GAP * 2;
  const wing = new THREE.Group();
  // It turns around its left end.
  wing.position.x = -width / 2;
  const count = Math.round(width / FENCE.spacing);
  for (let index = 0; index < count; index += 1) {
    const x = ((index + 0.5) / count) * width;
    addBlock(wing, FENCE.color, [FENCE.width, FENCE.height, 0.06], [x, FENCE.height / 2 + 0.04, 0]);
  }
  for (const y of [0.22, 0.52]) addBlock(wing, FENCE.railColor, [width, 0.08, 0.12], [width / 2, y, 0]);
  mergeBlocks(wing);

  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(0.85, 0.85),
    new THREE.MeshLambertMaterial({ map: getSignTexture(), side: THREE.DoubleSide }),
  );
  sign.position.set(width / 2, 0.62, 0.09);
  sign.castShadow = true;
  wing.add(sign);

  const object = new THREE.Group();
  object.add(wing);
  return {
    object,
    /** `share` runs from 0, shut, to 1, open. The sign is only on a shut gate. */
    setOpen(share) {
      wing.rotation.y = share * OPEN_ANGLE;
      sign.visible = share === 0;
    },
  };
}
