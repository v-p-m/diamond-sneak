// Sun, sky light and haze.

import * as THREE from 'three';

const SKY_BLUE = 0x87ceeb;
// Clear inside the house, while the far end of the meadow melts into the sky.
const HAZE_DENSITY = 0.022;
// Three.js uses physical light units, where a white surface needs an intensity
// of PI to look white. The numbers below are easier to read without it.
const FULL = Math.PI;
const SKY_INTENSITY = 0.68;
// Without a little warm fill, the cool bounce turns the cream walls grey.
const FILL_INTENSITY = 0.17;
const SUN_INTENSITY = 0.72;
const SUN_POSITION = [9, 13.5, 11];
// Tall enough for the trees in the yard.
const SCENERY_HEIGHT = 5;

export function createLighting(scene) {
  scene.background = new THREE.Color(SKY_BLUE);
  scene.fog = new THREE.FogExp2(SKY_BLUE, HAZE_DENSITY);

  // Warm light from above, and a cool bounce from below.
  scene.add(new THREE.HemisphereLight(0xfff6e5, 0x7ec8e3, SKY_INTENSITY * FULL));
  scene.add(new THREE.AmbientLight(0xffc896, FILL_INTENSITY * FULL));

  const sun = new THREE.DirectionalLight(0xffe9c4, SUN_INTENSITY * FULL);
  sun.position.set(...SUN_POSITION);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.normalBias = 0.02;
  sun.shadow.radius = 1.5;
  scene.add(sun);

  const toSun = new THREE.Matrix4()
    .lookAt(sun.position, new THREE.Vector3(), THREE.Object3D.DEFAULT_UP)
    .setPosition(sun.position)
    .invert();

  return {
    /** Aim the shadows at one area, which keeps them as sharp as possible. */
    fitShadows({ minX, maxX, minZ, maxZ }) {
      const seen = new THREE.Box3(
        new THREE.Vector3(minX, 0, minZ),
        new THREE.Vector3(maxX, SCENERY_HEIGHT, maxZ),
      ).applyMatrix4(toSun);
      const { camera } = sun.shadow;
      camera.left = seen.min.x;
      camera.right = seen.max.x;
      camera.bottom = seen.min.y;
      camera.top = seen.max.y;
      // The camera looks along -z. A negative `near` is fine without perspective.
      camera.near = -seen.max.z;
      camera.far = -seen.min.z;
      camera.updateProjectionMatrix();
    },
  };
}
