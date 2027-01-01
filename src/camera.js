// Third-person camera: drag to look around, with a finger or any mouse button, or
// just move a mouse that is locked, see src/mouse-lock.js. Scroll or pinch to zoom.
// A game controller turns it through steer().
// Anything that blocks the view of the player turns see-through.

import * as THREE from 'three';
import { createFader } from './fading.js';
import { isLockedTo } from './mouse-lock.js';
import { getCameraSpeed } from './settings.js';
import { onRelease } from './touch.js';

const FIELD_OF_VIEW = 55;
const START = { yaw: 0, pitch: 0.65, distance: 7.5 };
const PITCH_RANGE = [0.15, 1.35];
const DISTANCE_RANGE = [3.5, 12];
const DRAG_SPEED = 0.006;
// Slower, because a locked mouse turns the camera all the time.
const LOCKED_SPEED = 0.003;
const ZOOM_SPEED = 0.0012;
// For a stick that is pushed all the way, per second.
const STICK_YAW_SPEED = 2.6;
const STICK_PITCH_SPEED = 1.5;
const BUTTON_ZOOM_SPEED = 1.2;
// A finger that only taps the picture also moves this many pixels.
const TAP_WOBBLE = 8;
const TARGET_HEIGHT = 1.2;
// How quickly glideTo() gets there.
const GLIDE_RATE = 3;

export function createCameraRig(canvas) {
  const camera = new THREE.PerspectiveCamera(FIELD_OF_VIEW, 1, 0.1, 150);
  const target = new THREE.Vector3();
  const direction = new THREE.Vector3();
  const fader = createFader(camera);
  let { yaw, pitch, distance } = START;
  // The last place of the mouse or of each finger on the canvas, by pointer id.
  const pointers = new Map();
  // How far the picture has been dragged, in pixels, and whether the player has
  // found out how to move the camera.
  let dragged = 0;
  let used = false;
  // The distance to move to, or null.
  let glideGoal = null;

  const turn = (right, down) => {
    yaw -= right;
    pitch = THREE.MathUtils.clamp(pitch + down, ...PITCH_RANGE);
  };
  const zoom = (factor) => {
    used = true;
    glideGoal = null;
    distance = THREE.MathUtils.clamp(distance * factor, ...DISTANCE_RANGE);
  };
  /** Turn by a movement in pixels. */
  const look = (x, y, pixelSpeed) => {
    dragged += Math.hypot(x, y);
    if (dragged > TAP_WOBBLE) used = true;
    const speed = pixelSpeed * getCameraSpeed();
    turn(x * speed, y * speed);
  };
  const isLockedMouse = (event) => event.pointerType === 'mouse' && isLockedTo(canvas);
  const fingerGap = () => {
    const [a, b] = pointers.values();
    return Math.max(Math.hypot(a.x - b.x, a.y - b.y), 1);
  };

  canvas.addEventListener('pointerdown', (event) => {
    if (pointers.size === 2 || isLockedMouse(event)) return;
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    // Keeps the drag going when the pointer leaves the canvas.
    // Browsers refuse it while the mouse is locked.
    if (!isLockedTo(canvas)) canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', (event) => {
    if (isLockedMouse(event)) {
      // The place of a locked mouse stays the same. An older drag is over.
      pointers.delete(event.pointerId);
      look(event.movementX, event.movementY, LOCKED_SPEED);
      return;
    }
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
    look(next.x - last.x, next.y - last.y, DRAG_SPEED);
  });
  onRelease(canvas, (pointerId) => {
    if (pointerId === null) pointers.clear();
    else pointers.delete(pointerId);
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

  return {
    camera,
    get yaw() {
      return yaw;
    },
    /** Whether the player has ever turned the camera or zoomed. */
    get used() {
      return used;
    },

    /** Turn and zoom with a game controller for one frame. */
    steer(delta, { lookRight, lookDown, zoomIn }) {
      if (lookRight !== 0 || lookDown !== 0) {
        used = true;
        const speed = getCameraSpeed() * delta;
        turn(lookRight * STICK_YAW_SPEED * speed, lookDown * STICK_PITCH_SPEED * speed);
      }
      if (zoomIn !== 0) zoom(Math.exp(-zoomIn * BUTTON_ZOOM_SPEED * delta));
    },

    reset() {
      ({ yaw, pitch, distance } = START);
      glideGoal = null;
    },

    /** Move closer or farther little by little, unless the player zooms. */
    glideTo(goal) {
      glideGoal = goal;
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
      if (glideGoal !== null) distance += (glideGoal - distance) * (1 - Math.exp(-GLIDE_RATE * delta));
      target.copy(playerPosition);
      target.y += TARGET_HEIGHT;
      direction.setFromSphericalCoords(1, Math.PI / 2 - pitch, yaw);
      camera.position.copy(target).addScaledVector(direction, distance);
      camera.lookAt(target);
      fader.update(delta, [playerPosition], fadeable);
    },
  };
}
