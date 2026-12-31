// The noise the player makes. The ring on the floor is exactly as big as the
// area where the homeowner hears it, so the player can trust the picture. Noise
// goes through walls, and through the floor to the other storey.

import * as THREE from 'three';
import { getFloorY } from './storeys.js';
import { createCanvasTexture } from './textures.js';

// How fast the ring grows and shrinks.
const RESIZE_RATE = 12;
// A smaller ring than this would only flicker around the feet.
const SMALLEST_RADIUS = 0.4;
// Above the light of the homeowner.
const FLOOR_OFFSET = 0.06;
const TEXTURE_SIZE = 256;

/** A faint disc with a brighter, soft edge. */
function createRingTexture() {
  return createCanvasTexture(TEXTURE_SIZE, TEXTURE_SIZE, (context, width, height) => {
    const middle = width / 2;
    const gradient = context.createRadialGradient(middle, middle, 0, middle, middle, middle);
    gradient.addColorStop(0, 'rgba(255, 255, 255, 0)');
    gradient.addColorStop(0.7, 'rgba(255, 255, 255, 0.12)');
    gradient.addColorStop(0.95, 'rgba(255, 255, 255, 0.85)');
    gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
    context.fillStyle = gradient;
    context.fillRect(0, 0, width, height);
  });
}

export function createNoise() {
  const ring = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.MeshBasicMaterial({
      map: createRingTexture(),
      transparent: true,
      opacity: 0.8,
      depthWrite: false,
    }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = FLOOR_OFFSET;
  ring.renderOrder = 2;
  ring.visible = false;

  let radius = 0;
  let wantedRadius = 0;
  let secondsLeft = 0;

  return {
    ring,
    /** The middle of the noise, on the floor of its storey. */
    position: ring.position,

    reset() {
      radius = 0;
      wantedRadius = 0;
      secondsLeft = 0;
      ring.visible = false;
    },

    /**
     * Make a noise that carries `wanted` metres. Without `seconds` it lasts one
     * frame, for noises that are repeated for as long as they go on. A quieter
     * noise does not cut off a louder one.
     */
    make(wanted, seconds = 0) {
      if (wanted < wantedRadius) return;
      wantedRadius = wanted;
      secondsLeft = seconds;
    },

    /** Advance one frame, with the noise around `source`. */
    update(delta, source) {
      ring.position.x = source.x;
      ring.position.z = source.z;
      ring.position.y = getFloorY(source) + FLOOR_OFFSET;
      radius += (wantedRadius - radius) * (1 - Math.exp(-RESIZE_RATE * delta));
      ring.visible = radius >= SMALLEST_RADIUS;
      ring.scale.setScalar(Math.max(radius, SMALLEST_RADIUS));
      secondsLeft -= delta;
      if (secondsLeft <= 0) wantedRadius = 0;
    },

    /** Whether somebody standing at `listener` hears the player now. */
    reaches({ x, z }) {
      return ring.visible && Math.hypot(x - ring.position.x, z - ring.position.z) <= radius;
    },
  };
}
