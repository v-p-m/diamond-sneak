// Locks the mouse to the 3D picture, so that the camera turns without holding a
// button down. src/camera.js reads the movements. Fingers never lock anything.

/** Whether the mouse is locked to this canvas now. */
export const isLockedTo = (canvas) => document.pointerLockElement === canvas;

/**
 * Lock the mouse when the canvas in `container` is clicked and `canLock()` allows it.
 * `onChange` gets whether the mouse is locked. The browser can free it at any time,
 * such as with Escape.
 */
export function createMouseLock(container, { canLock, onChange }) {
  // Not every browser tells in the click event what was used.
  let pointerType = null;
  container.addEventListener('pointerdown', (event) => {
    pointerType = event.pointerType;
  });
  container.addEventListener('click', (event) => {
    const canvas = event.target;
    if (pointerType !== 'mouse' || !canvas.matches('canvas') || isLockedTo(canvas) || !canLock()) return;
    // Refused for a moment after Escape, and not found in every browser. Dragging
    // works then. Older browsers return no promise.
    canvas.requestPointerLock?.()?.catch(() => {});
  });
  document.addEventListener('pointerlockchange', () => onChange(document.pointerLockElement !== null));

  return {
    release() {
      if (document.pointerLockElement) document.exitPointerLock();
    },
  };
}
