// Third-person camera: drag to look around, scroll to zoom. Anything that
// blocks the view of the player turns see-through.

import * as THREE from 'three';

const START = { yaw: 0, pitch: 0.65, distance: 7.5 };
const PITCH_RANGE = [0.15, 1.35];
const DISTANCE_RANGE = [3.5, 12];
const DRAG_SPEED = 0.006;
const ZOOM_SPEED = 0.0012;
const TARGET_HEIGHT = 1.2;
// The player's head and feet must both be visible.
const VISIBLE_HEIGHTS = [0.1, 1.6];
const FADED_OPACITY = 0.18;
const FADE_RATE = 10;

export function createCameraRig(canvas) {
  const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 150);
  const target = new THREE.Vector3();
  const direction = new THREE.Vector3();
  const sightLines = VISIBLE_HEIGHTS.map(() => new THREE.Ray());
  const hit = new THREE.Vector3();
  let { yaw, pitch, distance } = START;
  let dragPointer = null;
  let lastX = 0;
  let lastY = 0;

  canvas.addEventListener('pointerdown', (event) => {
    if (dragPointer !== null) return;
    dragPointer = event.pointerId;
    lastX = event.clientX;
    lastY = event.clientY;
    // Keeps the drag going when the pointer leaves the canvas.
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', (event) => {
    if (event.pointerId !== dragPointer) return;
    yaw -= (event.clientX - lastX) * DRAG_SPEED;
    pitch = THREE.MathUtils.clamp(pitch + (event.clientY - lastY) * DRAG_SPEED, ...PITCH_RANGE);
    lastX = event.clientX;
    lastY = event.clientY;
  });
  // Fires after a release, a cancel, and when the canvas is hidden mid-drag.
  canvas.addEventListener('lostpointercapture', (event) => {
    if (event.pointerId === dragPointer) dragPointer = null;
  });
  // Dragging with the right button should not open a menu.
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  canvas.addEventListener(
    'wheel',
    (event) => {
      event.preventDefault();
      // Firefox may report lines instead of pixels.
      const pixels = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? event.deltaY * 33 : event.deltaY;
      distance = THREE.MathUtils.clamp(distance * Math.exp(pixels * ZOOM_SPEED), ...DISTANCE_RANGE);
    },
    { passive: false },
  );

  function blocksView(bounds) {
    return sightLines.some(
      (ray) =>
        ray.intersectBox(bounds, hit) !== null &&
        hit.distanceTo(ray.origin) < camera.position.distanceTo(ray.origin),
    );
  }

  function fade({ materials, bounds }, delta) {
    if (materials.length === 0) return;
    const goal = blocksView(bounds) ? FADED_OPACITY : 1;
    materials.forEach((material) => fadeMaterial(material, goal, delta));
  }

  function fadeMaterial(material, goal, delta) {
    material.opacity += (goal - material.opacity) * (1 - Math.exp(-FADE_RATE * delta));
    if (Math.abs(goal - material.opacity) < 0.01) material.opacity = goal;
    const transparent = material.opacity < 1;
    if (material.transparent !== transparent) {
      material.transparent = transparent;
      material.depthWrite = !transparent;
      material.needsUpdate = true;
    }
  }

  return {
    camera,
    get yaw() {
      return yaw;
    },

    reset() {
      ({ yaw, pitch, distance } = START);
    },

    resize(width, height) {
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    },

    update(delta, playerPosition, solids) {
      target.copy(playerPosition);
      target.y += TARGET_HEIGHT;
      direction.setFromSphericalCoords(1, Math.PI / 2 - pitch, yaw);
      camera.position.copy(target).addScaledVector(direction, distance);
      camera.lookAt(target);
      sightLines.forEach((ray, index) => {
        ray.origin.copy(playerPosition);
        ray.origin.y += VISIBLE_HEIGHTS[index];
        ray.lookAt(camera.position);
      });
      solids.forEach((solid) => fade(solid, delta));
    },
  };
}
