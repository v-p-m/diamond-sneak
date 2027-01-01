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
// The haze of src/lighting.js hides everything that is farther away.
const VIEW_DISTANCE = 105;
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
// follow() waits for this long after the player has looked around, and then starts gently.
const FOLLOW = { wait: 1.2, rate: 3, easeIn: 0.8 };

export function createCameraRig(canvas) {
  const camera = new THREE.PerspectiveCamera(FIELD_OF_VIEW, 1, 0.1, VIEW_DISTANCE);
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
  // What to move to, some of { yaw, pitch, distance }.
  let glide = {};
  // Seconds since the player turned the camera, or null if not since glideTo().
  let lookedAgo = null;
  // How hard follow() pulls, from 0 to 1.
  let pull = 0;

  const turn = (right, down) => {
    lookedAgo = 0;
    glide = { distance: glide.distance };
    yaw -= right;
    pitch = THREE.MathUtils.clamp(pitch + down, ...PITCH_RANGE);
  };
  const zoom = (factor) => {
    used = true;
    glide = { ...glide, distance: undefined };
    distance = THREE.MathUtils.clamp(distance * factor, ...DISTANCE_RANGE);
  };
  /** Turn by a movement in pixels. */
  const look = (x, y, pixelSpeed) => {
    dragged += Math.hypot(x, y);
    if (dragged > TAP_WOBBLE) used = true;
    const speed = pixelSpeed * getCameraSpeed();
    turn(x * speed, y * speed);
  };
  /** Turn a share of the shortest way to `goal`. */
  const turnTowards = (goal, share) => {
    yaw += Math.atan2(Math.sin(goal - yaw), Math.cos(goal - yaw)) * share;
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
      glide = {};
      lookedAgo = null;
      pull = 0;
    },

    /**
     * Move to some of { yaw, pitch, distance } little by little, unless the player turns
     * the camera or zooms.
     */
    glideTo(goal) {
      glide = goal;
      lookedAgo = null;
      pull = 0;
    },

    /**
     * Swing towards `goalYaw` for one frame, to stay behind a car. The player can look
     * around freely. After that the camera comes back, but only while `isMoving`.
     */
    follow(delta, goalYaw, isMoving) {
      // A finger that rests on the picture still holds the camera.
      if (lookedAgo !== null) lookedAgo = pointers.size > 0 ? 0 : lookedAgo + delta;
      const isFree = lookedAgo === null || (isMoving && lookedAgo >= FOLLOW.wait);
      pull = isFree ? Math.min(pull + delta / FOLLOW.easeIn, 1) : 0;
      turnTowards(goalYaw, 1 - Math.exp(-FOLLOW.rate * pull * delta));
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
      const share = 1 - Math.exp(-GLIDE_RATE * delta);
      if (glide.distance !== undefined) distance += (glide.distance - distance) * share;
      if (glide.pitch !== undefined) pitch += (glide.pitch - pitch) * share;
      if (glide.yaw !== undefined) turnTowards(glide.yaw, share);
      target.copy(playerPosition);
      target.y += TARGET_HEIGHT;
      direction.setFromSphericalCoords(1, Math.PI / 2 - pitch, yaw);
      camera.position.copy(target).addScaledVector(direction, distance);
      camera.lookAt(target);
      fader.update(delta, [playerPosition], fadeable);
    },
  };
}
