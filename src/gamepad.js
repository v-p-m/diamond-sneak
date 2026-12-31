// Game controllers. Browsers send no events for their buttons, so this looks at
// them on every frame, but only while a controller is connected.

// The places of the buttons in the standard layout of the Gamepad API.
const BUTTONS = [
  'south', 'east', 'west', 'north', 'l1', 'r1', 'l2', 'r2',
  'select', 'start', 'l3', 'r3', 'up', 'down', 'left', 'right',
];
// Other layouts agree only on these, and may have a trigger where the right
// stick should be. That would spin the camera.
const SAFE_BUTTONS = 4;
const DIRECTIONS = ['up', 'down', 'left', 'right'];

// Worn sticks do not rest exactly in the middle.
const DEAD_ZONE = 0.2;
// How far a stick is pushed to count as a direction in the menus.
const DIRECTION_PUSH = 0.6;
// A direction that is held down repeats in the menus.
const REPEAT_DELAY_MS = 400;
const REPEAT_MS = 130;

// What is written on the buttons.
const XBOX = { jump: 'A', action: 'X', sneak: 'RT', zoomOut: 'LB', zoomIn: 'RB', pause: 'Menu' };
const PLAYSTATION = { jump: '✕', action: '□', sneak: 'R2', zoomOut: 'L1', zoomIn: 'R1', pause: 'Options' };
const NINTENDO = { jump: 'B', action: 'Y', sneak: 'ZR', zoomOut: 'L', zoomIn: 'R', pause: '+' };

function getLabels(id) {
  if (/054c|playstation|dualshock|dualsense/i.test(id)) return PLAYSTATION;
  if (/057e|nintendo|joy-con/i.test(id)) return NINTENDO;
  return XBOX;
}

/** Take away the dead zone, and still start slowly right outside it. */
function readStick(x = 0, y = 0) {
  const length = Math.hypot(x, y);
  if (length <= DEAD_ZONE) return { x: 0, y: 0 };
  const scale = Math.min((length - DEAD_ZONE) / (1 - DEAD_ZONE), 1) / length;
  return { x: x * scale, y: y * scale };
}

/** The direction in which a stick is pushed, or null. */
function getDirection({ x, y }) {
  if (Math.max(Math.abs(x), Math.abs(y)) < DIRECTION_PUSH) return null;
  if (Math.abs(x) > Math.abs(y)) return x > 0 ? 'right' : 'left';
  return y > 0 ? 'down' : 'up';
}

export function createGamepad() {
  const pressHandlers = new Set();
  const useHandlers = new Set();
  // Buttons that are down now. The left stick also counts as a direction.
  let held = new Set();
  // Buttons that do nothing until they are let go.
  const ignored = new Set();
  // When each held direction repeats next.
  const repeats = new Map();
  let move = { x: 0, y: 0 };
  let look = { x: 0, y: 0 };
  let labels = XBOX;
  let polling = false;

  const isHeld = (name) => held.has(name) && !ignored.has(name);
  const press = (name) => pressHandlers.forEach((handler) => handler(name));

  function poll(time) {
    const pads = [...navigator.getGamepads()].filter((pad) => pad?.connected);
    const now = new Set();
    move = { x: 0, y: 0 };
    look = { x: 0, y: 0 };
    for (const pad of pads) {
      const isStandard = pad.mapping === 'standard';
      const names = isStandard ? BUTTONS : BUTTONS.slice(0, SAFE_BUTTONS);
      const pressed = names.filter((name, index) => pad.buttons[index]?.pressed);
      const left = readStick(pad.axes[0], pad.axes[1]);
      const right = isStandard ? readStick(pad.axes[2], pad.axes[3]) : { x: 0, y: 0 };
      if (pressed.length === 0 && !left.x && !left.y && !right.x && !right.y) continue;
      labels = getLabels(pad.id);
      pressed.forEach((name) => now.add(name));
      const direction = getDirection(left);
      if (direction) now.add(direction);
      // The cross moves the player too.
      const cross = (name) => Number(pressed.includes(name));
      move.x += left.x + cross('right') - cross('left');
      move.y += left.y + cross('down') - cross('up');
      look.x += right.x;
      look.y += right.y;
    }

    const before = held;
    held = now;
    for (const name of ignored) if (!now.has(name)) ignored.delete(name);
    if (now.size > 0 || move.x || move.y || look.x || look.y) {
      useHandlers.forEach((handler) => handler());
    }
    for (const name of now) {
      if (!before.has(name)) {
        repeats.set(name, time + REPEAT_DELAY_MS);
        press(name);
      } else if (DIRECTIONS.includes(name) && time >= repeats.get(name)) {
        repeats.set(name, time + REPEAT_MS);
        press(name);
      }
    }

    polling = pads.length > 0;
    if (polling) requestAnimationFrame(poll);
  }

  window.addEventListener('gamepadconnected', () => {
    if (polling) return;
    polling = true;
    requestAnimationFrame(poll);
  });

  return {
    isHeld,
    /** The names of the buttons on the controller that was used last. */
    get labels() {
      return labels;
    },
    /** `handler` gets the name of a button when it goes down. */
    onPress: (handler) => pressHandlers.add(handler),
    /** `handler` runs on every frame in which the controller is used. */
    onUse: (handler) => useHandlers.add(handler),
    /**
     * Forget the buttons that are down, until they are pressed again. The press
     * that starts a house is then not a jump too.
     */
    release: () => held.forEach((name) => ignored.add(name)),
    /** The controls of the player for one frame. */
    read: () => ({
      right: move.x,
      forward: -move.y,
      sneak: isHeld('east') || isHeld('l2') || isHeld('r2'),
      jump: isHeld('south'),
      lookRight: look.x,
      lookDown: look.y,
      zoomIn: Number(isHeld('r1')) - Number(isHeld('l1')),
    }),
  };
}
