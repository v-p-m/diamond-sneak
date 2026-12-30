// Squeaky floor tiles. Stepping on one makes a noise, also when sneaking, so the
// player has to walk around them or jump over them. The homeowner lives here and
// knows where to put their feet, so only the player makes them squeak.

import * as THREE from 'three';
import { playSound } from './audio.js';
import { createCanvasTexture } from './textures.js';

const TILE_SIZE = 1;
// A narrow gap shows the floor between two tiles.
const MODEL_SIZE = 0.94;
const THICKNESS = 0.035;
// Above the rugs, and below the light that shows what the homeowner sees.
const PRESSED_DEPTH = 0.017;
const PRESS_RATE = 18;
const GLOW_RATE = 4;
const GLOW_COLOR = 0xff9f1c;

// Farther than a landing, and long enough for the ring to grow to full size.
const NOISE_RADIUS = 5;
const NOISE_SECONDS = 0.4;

/** An orange board with a music note, to show that it makes a sound. */
function createBoardTexture() {
  return createCanvasTexture(128, 128, (context, width, height) => {
    context.fillStyle = '#d9730d';
    context.fillRect(0, 0, width, height);
    context.fillStyle = '#ffb347';
    context.fillRect(8, 8, width - 16, height - 16);

    context.fillStyle = '#7a3d0a';
    context.strokeStyle = '#7a3d0a';
    context.lineWidth = 8;
    // Two note heads, their stems and the beam between them.
    for (const [x, y] of [[44, 88], [82, 80]]) {
      context.beginPath();
      context.ellipse(x, y, 13, 10, -0.35, 0, Math.PI * 2);
      context.fill();
      context.beginPath();
      context.moveTo(x + 9, y);
      context.lineTo(x + 9, y - 46);
      context.stroke();
    }
    context.lineWidth = 13;
    context.beginPath();
    context.moveTo(49, 45);
    context.lineTo(95, 36);
    context.stroke();
  });
}

/** `spots` lists the middle of every tile, and `noise` comes from src/noise.js. */
export function createSqueakyTiles(spots, noise) {
  const group = new THREE.Group();
  const geometry = new THREE.BoxGeometry(MODEL_SIZE, THICKNESS, MODEL_SIZE);
  const map = spots.length > 0 ? createBoardTexture() : null;
  const tiles = spots.map(({ x, z }) => {
    // Every tile glows on its own.
    const material = new THREE.MeshLambertMaterial({ map, emissive: GLOW_COLOR, emissiveIntensity: 0 });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, THICKNESS / 2, z);
    mesh.receiveShadow = true;
    group.add(mesh);
    return { x, z, mesh, press: 0, glow: 0 };
  });
  // The tile under the player's feet, if any.
  let current = null;

  function draw({ mesh, press, glow }) {
    mesh.position.y = THICKNESS / 2 - press * PRESSED_DEPTH;
    mesh.material.emissiveIntensity = glow * 0.6;
  }

  return {
    group,

    reset() {
      current = null;
      tiles.forEach((tile) => {
        tile.press = 0;
        tile.glow = 0;
        draw(tile);
      });
    },

    /** Squeak when the player has just stepped or landed on a tile. */
    step({ x, y, z }) {
      const half = TILE_SIZE / 2;
      // Edges count too, so that there is no silent line between two tiles.
      const next =
        y > 0
          ? null
          : (tiles.find((tile) => Math.abs(tile.x - x) <= half && Math.abs(tile.z - z) <= half) ?? null);
      if (next && next !== current) {
        next.glow = 1;
        playSound('squeak');
        noise.make(NOISE_RADIUS, NOISE_SECONDS);
      }
      current = next;
    },

    animate(delta) {
      tiles.forEach((tile) => {
        tile.press += (Number(tile === current) - tile.press) * (1 - Math.exp(-PRESS_RATE * delta));
        tile.glow *= Math.exp(-GLOW_RATE * delta);
        draw(tile);
      });
    },
  };
}
