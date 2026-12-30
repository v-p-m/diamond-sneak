// Third-person camera: drag to look around, scroll or pinch to zoom.
// Anything that blocks the view of the player turns see-through.

import * as THREE from 'three';

const FIELD_OF_VIEW = 55;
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
  const camera = new THREE.PerspectiveCamera(FIELD_OF_VIEW, 1, 0.1, 150);
  const target = new THREE.Vector3();
  const direction = new THREE.Vector3();
  const sightLines = VISIBLE_HEIGHTS.map(() => new THREE.Ray());
  const hit = new THREE.Vector3();
  let { yaw, pitch, distance } = START;
  // The last place of the mouse or of each finger on the canvas, by pointer id.
  const pointers = new Map();

  const zoom = (factor) => {
    distance = THREE.MathUtils.clamp(distance * factor, ...DISTANCE_RANGE);
  };
  const fingerGap = () => {
    const [a, b] = pointers.values();
    return Math.max(Math.hypot(a.x - b.x, a.y - b.y), 1);
  };

  canvas.addEventListener('pointerdown', (event) => {
    if (pointers.size === 2) return;
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    // Keeps the drag going when the pointer leaves the canvas.
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', (event) => {
    const last = pointers.get(event.pointerId);
    if (!last) return;
    const next = { x: event.clientX, y: event.clientY };
    if (pointers.size === 2) {
      const gapBefore = fingerGap();
      pointers.set(event.pointerId, next);
      zoom(gapBefore / fingerGap());
      return;
    }
    pointers.set(event.pointerId, next);
    yaw -= (next.x - last.x) * DRAG_SPEED;
    pitch = THREE.MathUtils.clamp(pitch + (next.y - last.y) * DRAG_SPEED, ...PITCH_RANGE);
  });
  // Fires after a release, a cancel, and when the canvas is hidden mid-drag.
  canvas.addEventListener('lostpointercapture', (event) => {
    pointers.delete(event.pointerId);
  });
  // Dragging with the right button should not open a menu.
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  canvas.addEventListener(
    'wheel',
    (event) => {
      event.preventDefault();
      // Firefox may report lines instead of pixels.
      const pixels = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? event.deltaY * 33 : event.deltaY;
      zoom(Math.exp(pixels * ZOOM_SPEED));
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
    const share = blocksView(bounds) ? FADED_OPACITY : 1;
    for (const material of materials) {
      // Glass is see-through to begin with.
      fadeMaterial(material, share * (material.userData.opacity ?? 1), delta);
    }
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
      // See more on an upright phone, where the picture is narrow.
      const widen = Math.sqrt(Math.min(camera.aspect, 1));
      const halfAngle = Math.atan(Math.tan(THREE.MathUtils.degToRad(FIELD_OF_VIEW / 2)) / widen);
      camera.fov = THREE.MathUtils.radToDeg(halfAngle * 2);
      camera.updateProjectionMatrix();
    },

    /** `fadeable` lists objects with `materials` and `bounds`. */
    update(delta, playerPosition, fadeable) {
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
      fadeable.forEach((object) => fade(object, delta));
    },
  };
}
