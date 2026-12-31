// On-screen controls for phones and tablets: a joystick, a sneak switch and a
// jump button. The round action button is in src/ui.js, like the prompt. Looking around and zooming are in src/camera.js.

// Ignore the small wobble of a resting thumb.
const DEAD_ZONE = 0.2;

/**
 * Tell `onChange` what the player uses: 'keyboard' (with a mouse), 'touch' or
 * 'gamepad'. Laptops with a touch screen can switch between them at any time.
 */
export function watchControls(gamepad, onChange) {
  let controls = window.matchMedia('(pointer: coarse)').matches ? 'touch' : 'keyboard';
  const set = (next) => {
    if (next === controls) return;
    controls = next;
    onChange(controls);
  };
  window.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'touch') set('touch');
    else if (controls === 'gamepad') set('keyboard');
  });
  window.addEventListener('keydown', () => set('keyboard'));
  gamepad.onUse(() => set('gamepad'));
  onChange(controls);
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

/**
 * Run `handler` when a finger or the mouse lets go of a drag that started on
 * `element`. Gets the pointer id, or null when no finger is left on the element.
 * No single event is trusted to report every release: one that is missed would
 * leave the player walking. The handler may run several times per release.
 */
export function onRelease(element, handler) {
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    window.addEventListener(type, (event) => handler(event.pointerId), true);
  }
  // Touch events list the fingers that are really on the screen. A touch keeps
  // the target it started on, wherever the finger moves.
  const checkFingers = (event) => {
    const held = [...event.touches].some((finger) => element.contains(finger.target));
    if (!held) handler(null);
  };
  for (const type of ['touchend', 'touchcancel']) {
    window.addEventListener(type, checkFingers, { capture: true, passive: true });
  }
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
    // The newest finger always takes over, so the stick can never get stuck.
    stickPointer = event.pointerId;
    followPointer(event);
    stick.setPointerCapture(event.pointerId);
  });
  stick.addEventListener('pointermove', (event) => {
    if (event.pointerId === stickPointer) followPointer(event);
  });
  onRelease(stick, (pointerId) => {
    if (pointerId === null || pointerId === stickPointer) releaseStick();
  });

  jumpButton.addEventListener('pointerdown', (event) => {
    // Set by src/ui.js. A button that is really disabled may not report releases.
    if (jumpButton.getAttribute('aria-disabled') === 'true') return;
    jumpPointer = event.pointerId;
    jumpButton.setPointerCapture(event.pointerId);
  });
  onRelease(jumpButton, (pointerId) => {
    if (pointerId === null || pointerId === jumpPointer) jumpPointer = null;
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
