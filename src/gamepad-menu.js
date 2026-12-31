// Using the menus, the dialogs and the house builder with a game controller: the
// directions move the keyboard focus, and the buttons press what has it.

const FOCUSABLE = 'button, input, [tabindex="0"]';
// Something straight ahead is better than something nearer but off to the side.
const SIDE_WEIGHT = 3;

const ARROWS = {
  up: { key: 'ArrowUp', x: 0, y: -1 },
  down: { key: 'ArrowDown', x: 0, y: 1 },
  left: { key: 'ArrowLeft', x: -1, y: 0 },
  right: { key: 'ArrowRight', x: 1, y: 0 },
};

const getDialog = () => [...document.querySelectorAll('dialog[open]')].at(-1) ?? null;

const getChoices = () =>
  [...(getDialog() ?? document.body).querySelectorAll(FOCUSABLE)].filter(
    (element) => !element.disabled && element.getClientRects().length > 0,
  );

/** Empty space between two ranges, or 0 if they overlap. */
const getGap = (startA, endA, startB, endB) => Math.max(startB - endA, startA - endB, 0);

/**
 * Pick the nearest of `boxes` in a direction from the box `from`, or null. Boxes
 * are { left, right, top, bottom }. `x` and `y` are the direction: -1, 0 or 1.
 */
export function findNext(from, boxes, { x, y }) {
  const middle = (box) => ((box.left + box.right) * x + (box.top + box.bottom) * y) / 2;
  let best = null;
  let bestScore = Infinity;
  for (const box of boxes) {
    const ahead = middle(box) - middle(from);
    if (ahead <= 1) continue;
    const gapX = getGap(from.left, from.right, box.left, box.right);
    const gapY = getGap(from.top, from.bottom, box.top, box.bottom);
    // Something beside this one is not above or below it.
    if ((x === 0 ? gapY : gapX) === 0 && (x === 0 ? gapX : gapY) > 0) continue;
    const score = ahead + SIDE_WEIGHT * (x === 0 ? gapX : gapY);
    if (score < bestScore) [best, bestScore] = [box, score];
  }
  return best;
}

function focus(element) {
  element?.focus();
  element?.scrollIntoView({ block: 'nearest' });
}

// These only go to the element itself, so they do not count as using a keyboard.
const sendKey = (element, key) => element.dispatchEvent(new KeyboardEvent('keydown', { key, cancelable: true }));

function moveFocus(name) {
  const direction = ARROWS[name];
  const choices = getChoices();
  const current = document.activeElement;
  if (!choices.includes(current)) {
    focus(choices.find((element) => element.id === 'btn-play') ?? choices[0]);
    return;
  }
  if (current.id === 'builder-plan') {
    sendKey(current, direction.key);
    return;
  }
  if (current.type === 'range' && direction.x !== 0) {
    current[direction.x > 0 ? 'stepUp' : 'stepDown']();
    for (const type of ['input', 'change']) current.dispatchEvent(new Event(type, { bubbles: true }));
    return;
  }
  const boxes = new Map(choices.map((element) => [element.getBoundingClientRect(), element]));
  focus(boxes.get(findNext(current.getBoundingClientRect(), [...boxes.keys()], direction)));
}

function pressFocused() {
  const current = document.activeElement;
  if (!getChoices().includes(current)) moveFocus('down');
  else if (current.id === 'builder-plan') sendKey(current, 'Enter');
  else current.click();
}

function goBack() {
  const dialog = getDialog();
  if (dialog) {
    // The same as Escape.
    if (dialog.dispatchEvent(new Event('cancel', { cancelable: true }))) dialog.close();
  } else if (document.activeElement.id === 'builder-plan') {
    // The arrows draw on the plan, so this is the way out of it.
    focus(document.querySelector('.tool[aria-pressed="true"]'));
  } else {
    getChoices().find((element) => element.id === 'btn-builder-menu')?.click();
  }
}

/** `isPlaying` tells whether the buttons belong to the game now. */
export function bindGamepadMenu(gamepad, { isPlaying, pause }) {
  gamepad.onPress((name) => {
    if (isPlaying()) {
      if (name === 'start') pause();
    } else if (ARROWS[name]) moveFocus(name);
    else if (name === 'south') pressFocused();
    else if (name === 'east') goBack();
    else if (name === 'start' && getDialog()?.id === 'dialog-pause') goBack();
  });
}
