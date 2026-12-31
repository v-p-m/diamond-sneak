// Keyboard, touch and game controller state for the game. Uses physical key codes, so WASD stays
// in the same place on every keyboard layout.

import { onPress } from './touch.js';

const BINDINGS = {
  KeyW: 'forward',
  ArrowUp: 'forward',
  KeyS: 'back',
  ArrowDown: 'back',
  KeyA: 'left',
  ArrowLeft: 'left',
  KeyD: 'right',
  ArrowRight: 'right',
  ShiftLeft: 'sneak',
  ShiftRight: 'sneak',
  Space: 'jump',
  KeyE: 'interact',
};

/**
 * `touch` comes from createTouchControls() in src/touch.js, and `gamepad` from
 * createGamepad() in src/gamepad.js.
 */
export function createInput(touch, gamepad) {
  const held = new Set();
  // Remember a tap that starts and ends between two frames.
  let jumpTapped = false;
  let interactTapped = false;
  let enabled = false;

  const isDown = (action) =>
    Object.keys(BINDINGS).some((code) => BINDINGS[code] === action && held.has(code));

  function onKeyDown(event) {
    // Leave browser shortcuts such as Ctrl+D alone.
    if (!enabled || event.ctrlKey || event.metaKey || event.altKey) return;
    const action = BINDINGS[event.code];
    if (!action) return;
    // Stops page scrolling, and Space from pressing a focused HUD button.
    event.preventDefault();
    // The touch controls disappear, so nothing there may stay switched on.
    touch.reset();
    held.add(event.code);
    if (action === 'jump' && !event.repeat) jumpTapped = true;
    if (action === 'interact' && !event.repeat) interactTapped = true;
  }

  function onKeyUp(event) {
    held.delete(event.code);
    // Some browsers click a focused button when Space is released.
    if (enabled && event.code === 'Space') event.preventDefault();
  }

  function reset() {
    held.clear();
    touch.reset();
    gamepad.release();
    jumpTapped = false;
    interactTapped = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  // Releases are not reported while the window is in the background. Tablets
  // may hide the page without a blur event.
  window.addEventListener('blur', reset);
  window.addEventListener('pagehide', reset);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) reset();
  });
  onPress(touch.jumpButton, () => {
    if (enabled) jumpTapped = true;
  });
  // The touch controls disappear here too.
  gamepad.onUse(() => touch.reset());
  gamepad.onPress((name) => {
    // The press that started the game is not held any more, see release().
    if (!enabled || !gamepad.isHeld(name)) return;
    if (name === 'south') jumpTapped = true;
    if (name === 'west' || name === 'north') interactTapped = true;
  });

  return {
    setEnabled(next) {
      enabled = next;
      reset();
    },
    /** Same as pressing E, for the on-screen button. */
    tapInteract() {
      if (enabled) interactTapped = true;
    },
    /** Read the controls for one frame. */
    read() {
      const pad = gamepad.read();
      const controls = {
        right: Number(isDown('right')) - Number(isDown('left')) + touch.right + pad.right,
        forward:
          Number(isDown('forward')) - Number(isDown('back')) + touch.forward + pad.forward,
        sneak: isDown('sneak') || touch.sneak || pad.sneak,
        jump: jumpTapped || isDown('jump') || touch.jump || pad.jump,
        // Once per key press, so holding E does not hide and leave in turns.
        interact: interactTapped,
        lookRight: pad.lookRight,
        lookDown: pad.lookDown,
        zoomIn: pad.zoomIn,
      };
      jumpTapped = false;
      interactTapped = false;
      return controls;
    },
  };
}
