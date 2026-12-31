// Sun, sky light and haze, by day and by night.

import * as THREE from 'three';

// Clear inside the house, while the far end of the meadow melts into the sky.
const HAZE_DENSITY = 0.022;
// Three.js uses physical light units, where a white surface needs an intensity
// of PI to look white. The numbers below are easier to read without it.
const FULL = Math.PI;
const DAY = {
  sky: 0x87ceeb,
  // Warm light from above, and a cool bounce from below.
  above: { color: 0xfff6e5, intensity: 0.68 },
  below: 0x7ec8e3,
  // Without a little warm fill, the cool bounce turns the cream walls grey.
  fill: { color: 0xffc896, intensity: 0.17 },
  sun: { color: 0xffe9c4, intensity: 0.72 },
};
// A friendly blue night with a bright moon. Everything must stay easy to see.
const NIGHT = {
  sky: 0x27346e,
  above: { color: 0x9fb2ff, intensity: 0.36 },
  below: 0x5a6fc4,
  fill: { color: 0xa796ff, intensity: 0.12 },
  sun: { color: 0xbfd0ff, intensity: 0.26 },
};
const SUN_POSITION = [9, 13.5, 11];
// Tall enough for the trees in the yard, and for a house with one storey.
const SCENERY_HEIGHT = 5;

export function createLighting(scene) {
  scene.background = new THREE.Color();
  scene.fog = new THREE.FogExp2(0xffffff, HAZE_DENSITY);
  const sky = new THREE.HemisphereLight();
  const fill = new THREE.AmbientLight();
  scene.add(sky, fill);

  const sun = new THREE.DirectionalLight();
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

  function setNight(night) {
    const look = night ? NIGHT : DAY;
    scene.background.set(look.sky);
    scene.fog.color.set(look.sky);
    sky.color.set(look.above.color);
    sky.groundColor.set(look.below);
    sky.intensity = look.above.intensity * FULL;
    fill.color.set(look.fill.color);
    fill.intensity = look.fill.intensity * FULL;
    sun.color.set(look.sun.color);
    sun.intensity = look.sun.intensity * FULL;
  }
  setNight(false);

  return {
    setNight,

    /**
     * Aim the shadows at one area, which keeps them as sharp as possible. `height`
     * is that of the house.
     */
    fitShadows({ minX, maxX, minZ, maxZ }, height = 0) {
      const seen = new THREE.Box3(
        new THREE.Vector3(minX, 0, minZ),
        new THREE.Vector3(maxX, Math.max(SCENERY_HEIGHT, height + 0.3), maxZ),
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
