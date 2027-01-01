// Turns things see-through while they block the view of a character.

import * as THREE from 'three';

// The head and the feet of a character must both be visible.
const VISIBLE_HEIGHTS = [0.1, 1.6];
const FADED_OPACITY = 0.18;
const FADE_RATE = 10;

function fadeMaterial(material, goal, delta) {
  material.opacity += (goal - material.opacity) * (1 - Math.exp(-FADE_RATE * delta));
  if (Math.abs(goal - material.opacity) < 0.01) material.opacity = goal;
  // Drawing nothing would still take time.
  material.visible = material.opacity > 0;
  const transparent = material.opacity < 1;
  if (material.transparent !== transparent) {
    material.transparent = transparent;
    material.depthWrite = !transparent;
    material.needsUpdate = true;
  }
}

/** Keeps `count` characters in sight of the camera. */
export function createFader(camera, count = 1) {
  const sightLines = Array.from({ length: count * VISIBLE_HEIGHTS.length }, () => new THREE.Ray());
  const hit = new THREE.Vector3();

  function blocksView(bounds) {
    return sightLines.some(
      (ray) =>
        ray.intersectBox(bounds, hit) !== null &&
        hit.distanceTo(ray.origin) < camera.position.distanceTo(ray.origin),
    );
  }

  function fade({ materials, bounds, faded = FADED_OPACITY }, delta) {
    if (materials.length === 0) return;
    const share = blocksView(bounds) ? faded : 1;
    for (const material of materials) {
      // Glass is see-through to begin with.
      fadeMaterial(material, share * (material.userData.opacity ?? 1), delta);
    }
  }

  return {
    /**
     * Call this after moving the camera. `positions` are the feet of the
     * characters, and `fadeable` lists objects with `materials` and `bounds`,
     * and maybe the opacity when `faded`.
     */
    update(delta, positions, fadeable) {
      sightLines.forEach((ray, index) => {
        ray.origin.copy(positions[Math.floor(index / VISIBLE_HEIGHTS.length)]);
        ray.origin.y += VISIBLE_HEIGHTS[index % VISIBLE_HEIGHTS.length];
        ray.lookAt(camera.position);
      });
      fadeable.forEach((object) => fade(object, delta));
    },
  };
}
