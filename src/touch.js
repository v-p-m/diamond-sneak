// On-screen controls for phones and tablets: a joystick, a sneak switch and a
// jump button. Looking around and zooming are in src/camera.js.

// Ignore the small wobble of a resting thumb.
const DEAD_ZONE = 0.2;

/**
 * Tell `onChange` whether the player uses touch or a keyboard. Laptops with a
 * touch screen can switch between the two at any time.
 */
export function watchTouchMode(onChange) {
  let touch = window.matchMedia('(pointer: coarse)').matches;
  const set = (next) => {
    if (next === touch) return;
    touch = next;
    onChange(touch);
  };
  window.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'touch') set(true);
  });
  window.addEventListener('keydown', () => set(false));
  onChange(touch);
}

/**
 * Run `handler` as soon as a button is pressed. A click event is not enough:
 * browsers send none while another finger is on the joystick.
 */
export function onPress(button, handler) {
  button.addEventListener('pointerdown', (event) => {
    if (event.button === 0) handler(event);
  });
  // Keyboards and screen readers click without a pointer.
  button.addEventListener('click', (event) => {
    if (event.detail === 0) handler(event);
  });
}

/** `root` holds the elements marked with data-touch in index.html. */
export function createTouchControls(root) {
  const find = (name) => root.querySelector(`[data-touch="${name}"]`);
  const stick = find('stick');
  const knob = find('knob');
  const sneakButton = find('sneak');
  const jumpButton = find('jump');

  let stickPointer = null;
  let right = 0;
  let forward = 0;
  let sneak = false;
  let jumpPointer = null;

  function moveStick(x, y) {
    right = x;
    forward = -y;
    // Percentages of the knob, which is half as wide as the stick.
    knob.style.transform = `translate(${x * 60}%, ${y * 60}%)`;
  }

  function followPointer({ clientX, clientY }) {
    const { left, top, width, height } = stick.getBoundingClientRect();
    const x = ((clientX - left) / width) * 2 - 1;
    const y = ((clientY - top) / height) * 2 - 1;
    const length = Math.hypot(x, y);
    if (length < DEAD_ZONE) moveStick(0, 0);
    else moveStick(x / Math.max(length, 1), y / Math.max(length, 1));
  }

  function releaseStick() {
    stickPointer = null;
    moveStick(0, 0);
  }

  function setSneak(next) {
    sneak = next;
    sneakButton.setAttribute('aria-pressed', String(sneak));
  }

  stick.addEventListener('pointerdown', (event) => {
    if (stickPointer !== null) return;
    stickPointer = event.pointerId;
    stick.setPointerCapture(event.pointerId);
    followPointer(event);
  });
  stick.addEventListener('pointermove', (event) => {
    if (event.pointerId === stickPointer) followPointer(event);
  });
  // Fires after a release, a cancel, and when the stick is hidden mid-drag.
  stick.addEventListener('lostpointercapture', (event) => {
    if (event.pointerId === stickPointer) releaseStick();
  });

  jumpButton.addEventListener('pointerdown', (event) => {
    jumpPointer = event.pointerId;
    jumpButton.setPointerCapture(event.pointerId);
  });
  jumpButton.addEventListener('lostpointercapture', () => {
    jumpPointer = null;
  });

  // A switch, because holding it down would take a third finger.
  onPress(sneakButton, () => setSneak(!sneak));

  // A long press should not open a menu.
  root.addEventListener('contextmenu', (event) => event.preventDefault());

  return {
    jumpButton,
    get right() {
      return right;
    },
    get forward() {
      return forward;
    },
    get sneak() {
      return sneak;
    },
    get jump() {
      return jumpPointer !== null;
    },
    /** Let go of everything. */
    reset() {
      releaseStick();
      setSneak(false);
      jumpPointer = null;
    },
  };
}
