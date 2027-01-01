// DOM rendering for the menu, HUD, dialogs and banners. Holds no game rules.

import { bindBuilder, renderBuilder } from './builder-ui.js';
import { applyTranslations, getLanguage, hasText, t } from './i18n.js';
import { createIcon, fillIcons, setContent, splitKeys } from './icons.js';
import { LEVELS } from './levels.js';
import { CAMERA_MODES, SETTINGS } from './settings.js';
import { onPress } from './touch.js';
import { WARDROBE } from './wardrobe.js';

const byId = (id) => document.getElementById(id);

fillIcons();

const elements = {
  menu: byId('screen-menu'),
  game: byId('screen-game'),
  houseList: byId('house-list'),
  hudHouse: byId('hud-house'),
  hudDiamonds: byId('hud-diamonds'),
  hudKey: byId('hud-key'),
  hudHomeowner: byId('hud-homeowner'),
  hudTime: byId('hud-time'),
  menuButton: byId('btn-menu'),
  leaveButtons: ['btn-pause-menu', 'btn-complete-menu'].map(byId),
  pauseButton: byId('btn-pause'),
  updateNotice: byId('update-notice'),
  updateButton: byId('btn-update'),
  gameView: byId('game-view'),
  noWebgl: byId('no-webgl'),
  controlsHint: byId('controls-hint'),
  tutorialHint: byId('tutorial-hint'),
  tutorialHintText: byId('tutorial-hint-text'),
  hintCloseButton: byId('btn-hint-close'),
  touchControls: byId('touch-controls'),
  sneakButton: document.querySelector('[data-touch="sneak"]'),
  jumpButton: document.querySelector('[data-touch="jump"]'),
  jumpText: document.querySelector('.touch-jump-text'),
  actionButton: document.querySelector('[data-touch="action"]'),
  actionIcon: document.querySelector('.touch-action-icon'),
  actionText: document.querySelector('.touch-action-text'),
  prompt: byId('btn-prompt'),
  debugComplete: byId('btn-debug-complete'),
  consent: byId('consent-banner'),
  complete: byId('dialog-complete'),
  completeMessage: byId('complete-message'),
  completeGoals: byId('complete-goals'),
  completeItems: byId('complete-items'),
  challengeIcon: byId('challenge-icon'),
  challengeHouse: byId('challenge-house'),
  challengeTwist: byId('challenge-twist'),
  challengeBadges: byId('challenge-badges'),
  outfits: byId('dialog-outfits'),
  outfitsTitle: byId('outfits-title'),
  outfitsHint: byId('outfits-hint'),
  settings: byId('dialog-settings'),
  cameraModeButton: byId('btn-camera-mode'),
  resetHintsButton: byId('btn-reset-hints'),
  settingsButton: byId('btn-settings'),
  settingsVersion: byId('settings-version'),
  checkUpdateButton: byId('btn-check-update'),
  updateStatus: byId('update-status'),
  settingsUpdateButton: byId('btn-settings-update'),
  pause: byId('dialog-pause'),
  pauseMessage: byId('pause-message'),
  pauseGoals: byId('pause-goals'),
  startOver: byId('btn-start-over'),
  next: byId('btn-next'),
  version: byId('version-label'),
};

/** The element that holds the 3D canvas. */
export const gameContainer = elements.gameView;
/** The element behind the menu that holds its 3D picture. */
export const menuSceneContainer = byId('menu-scene');
/** The element in the outfits dialog that holds the picture of the player. */
export const outfitsSceneContainer = byId('outfits-scene');

/**
 * The buttons of the outfits dialog. They stay in the page, so that the one that
 * was pressed keeps the keyboard focus.
 */
const itemButtons = Object.entries(WARDROBE).flatMap(([kind, items]) => {
  const list = document.querySelector(`.item-list[data-kind="${kind}"]`);
  return items.map((item) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'btn item';
    const name = createSpan('item-name');
    const price = createSpan('item-price');
    button.append(createSpan('item-icon', createIcon(item.icon)), name, price);
    list.append(button);
    return { kind, item, button, name, price };
  });
});

/** The sliders of the settings dialog, by the name of the setting. */
const settingRows = Object.entries(SETTINGS).map(([name, { min, max }]) => {
  const input = byId(`setting-${name}`);
  Object.assign(input, { min, max, step: 1 });
  return { name, min, max, input, output: document.querySelector(`output[for="setting-${name}"]`) };
});

export function bindActions(actions) {
  bindBuilder(actions);
  const onClick = (id, handler) => byId(id).addEventListener('click', () => handler());

  onClick('btn-play', actions.play);
  onClick('btn-challenge', actions.playChallenge);
  onClick('btn-menu', actions.leaveHouse);
  // Works while another finger is on the joystick.
  onPress(elements.pauseButton, () => actions.pause());
  onClick('btn-resume', actions.resume);
  onClick('btn-start-over', actions.tryAgain);
  onClick('btn-pause-menu', actions.leaveHouse);
  onClick('btn-play-again', actions.tryAgain);
  onClick('btn-complete-menu', actions.leaveHouse);
  onClick('btn-next', actions.nextLevel);
  onClick('btn-debug-complete', actions.debugComplete);
  onPress(elements.prompt, () => actions.interact());
  onPress(elements.actionButton, () => actions.interact());
  onPress(elements.hintCloseButton, () => actions.dismissHint());
  onClick('btn-outfits-done', actions.closeWardrobe);
  itemButtons.forEach(({ kind, item, button }) => {
    button.addEventListener('click', () => actions.wear(kind, item.id));
  });
  // Escape closes the dialog without a click on the button.
  elements.outfits.addEventListener('close', () => actions.closeWardrobe());
  onClick('btn-settings', actions.openSettings);
  onClick('btn-pause-settings', actions.openSettings);
  onClick('btn-settings-done', actions.closeSettings);
  elements.settings.addEventListener('close', () => actions.closeSettings());
  settingRows.forEach(({ name, input }) => {
    input.addEventListener('input', () => actions.changeSetting(name, Number(input.value)));
    // Lets the player hear the new volume.
    if (name === 'effects') input.addEventListener('change', () => actions.clickSound());
  });
  elements.cameraModeButton.addEventListener('click', () => {
    const { mode } = elements.cameraModeButton.dataset;
    actions.changeSetting('cameraMode', CAMERA_MODES.find((other) => other !== mode));
  });
  onClick('btn-reset-hints', actions.resetHints);
  onClick('btn-update', actions.update);
  onClick('btn-settings-update', actions.update);
  onClick('btn-check-update', actions.checkForUpdate);
  onClick('btn-storage', actions.openConsent);
  onClick('btn-consent-accept', actions.acceptStorage);
  onClick('btn-consent-decline', actions.declineStorage);

  document.querySelectorAll('[data-action="toggle-language"]').forEach((button) => {
    button.addEventListener('click', () => actions.toggleLanguage());
  });
  document.querySelectorAll('[data-action="toggle-sound"]').forEach((button) => {
    // In a house it also works while another finger is on the joystick.
    if (button.closest('.hud')) onPress(button, () => actions.toggleSound());
    else button.addEventListener('click', () => actions.toggleSound());
  });
  document.querySelectorAll('[data-action="change-mode"]').forEach((button) => {
    button.addEventListener('click', () => actions.changeMode());
  });
  // The buttons inside the game have sounds of their own.
  document.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (button && !button.closest('.game-controls')) actions.clickSound();
  });
  elements.houseList.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-level]');
    if (button) actions.startLevel(Number(button.dataset.level));
  });
  // Escape closes a dialog by default, which would leave the player in a
  // finished level. Treat it as leaving the house.
  elements.complete.addEventListener('cancel', (event) => {
    event.preventDefault();
    actions.leaveHouse();
  });
  // Escape closes the pause dialog, and then the game goes on.
  elements.pause.addEventListener('close', () => {
    if (!elements.pause.open) actions.resume();
  });
  window.addEventListener('keydown', (event) => {
    if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
    // This Escape only frees the mouse. Most browsers do not even report it.
    if (event.code === 'Escape' && document.pointerLockElement) return;
    if (event.code === 'KeyP' && elements.pause.open && !elements.settings.open) {
      actions.resume();
    } else if ((event.code === 'KeyP' || event.code === 'Escape') && !document.querySelector('dialog[open]')) {
      // Otherwise the same key press would close the new dialog again.
      event.preventDefault();
      actions.pause();
    }
  });
}

/** Seconds as minutes and seconds, such as 1:05. */
function formatTime(seconds) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

const createStar = (earned) => createSpan('star', createIcon(earned ? 'starFilled' : 'starEmpty'));

/** List the three goals, each with a bright or an empty star. */
function renderGoals(list, goals) {
  const items = goals.map(({ goal, earned, targetSeconds }) => {
    const item = document.createElement('li');
    const star = createStar(earned);
    star.setAttribute('role', 'img');
    star.setAttribute('aria-label', t(earned ? 'starYes' : 'starNo'));
    const text = targetSeconds ? { time: formatTime(targetSeconds) } : {};
    item.append(star, t(`goal-${goal}`, text));
    return item;
  });
  list.replaceChildren(...items);
}

function setDialogOpen(dialog, open) {
  if (open && !dialog.open) dialog.showModal();
  if (!open && dialog.open) dialog.close();
}

/** Redraw all text and state-dependent parts from the given state. */
export function render(state) {
  applyTranslations();
  const touch = state.controls === 'touch';
  document.documentElement.dataset.controls = state.controls;
  document.documentElement.dataset.look = getMouseLook(state);

  document.querySelectorAll('[data-action="toggle-language"]').forEach((button) => {
    // The button names the language it switches to, in that language.
    const isEnglish = getLanguage() === 'en';
    button.textContent = isEnglish ? 'Suomeksi' : 'In English';
    button.lang = isEnglish ? 'fi' : 'en';
    // Shown by src/style.css in the menu when the card is narrow.
    button.dataset.short = isEnglish ? 'FI' : 'EN';
  });

  document.querySelectorAll('[data-action="toggle-sound"]').forEach((button) => {
    setContent(button, { icon: state.muted ? 'soundOff' : 'soundOn' });
    button.setAttribute('aria-label', t(state.muted ? 'soundOn' : 'soundOff'));
  });

  document.querySelectorAll('[data-action="change-mode"]').forEach((button) => {
    setContent(button, { icon: MODE_ICONS[state.mode] }, ` ${t(`mode-${state.mode}`)}`);
    button.classList.toggle('btn-on', state.mode !== 'normal');
  });

  elements.menu.hidden = state.screen !== 'menu';
  elements.game.hidden = state.screen !== 'game';
  elements.version.textContent = `v${state.version}`;
  renderHouses(state);
  renderChallenge(state);
  renderOutfits(state);
  renderSettings(state);
  renderBuilder(state);

  const twist = state.challenge && getTwistText(state.challenge);
  const isMyHouse = state.myHouse !== null;
  const { onStreet } = state;
  let house = [getHouseName(state.level)];
  if (isMyHouse) house = [{ icon: 'hammer' }, ` ${t('myHouse', { number: state.myHouse + 1 })}`];
  if (onStreet) house = [{ icon: 'car' }, ` ${t('street')}`];
  for (const button of [elements.menuButton, ...elements.leaveButtons]) {
    button.textContent = t(LEAVE_TEXTS[state.wayOut]);
  }
  setContent(elements.hudHouse, ...(twist ? [{ icon: 'medal' }, ' '] : []), ...house);
  setContent(
    elements.hudDiamonds,
    { icon: 'diamond' },
    ` ${t('diamonds', { found: state.diamondsFound, total: state.diamondsTotal })}`,
  );
  elements.hudDiamonds.hidden = onStreet;
  elements.hudTime.hidden = onStreet;
  elements.hudKey.hidden = onStreet || state.hasKey === null;
  elements.hudKey.classList.toggle('hud-key-missing', !state.hasKey);
  elements.hudKey.setAttribute('aria-label', t(state.hasKey ? 'keyFound' : 'keyMissing'));
  renderHomeowner(state);
  setContent(elements.hudTime, { icon: 'timer' }, ` ${formatTime(state.seconds)}`);
  elements.hudTime.classList.toggle('hud-time-waiting', state.outdoors);
  elements.pauseButton.setAttribute('aria-label', t('pause'));
  // Without a picture there is nothing to pause, only a way out.
  elements.pauseButton.hidden = state.webglFailed;
  elements.menuButton.hidden = !state.webglFailed;

  elements.noWebgl.hidden = !state.webglFailed;
  // One thing to read at a time: the tutorial explains the controls too.
  elements.controlsHint.hidden = state.webglFailed || state.hint !== null;
  renderTutorialHint(state);
  renderControlsHint(state);
  // Fades away to leave the middle of a small screen free.
  elements.controlsHint.classList.toggle('faded', touch && !state.cameraHint);
  elements.touchControls.hidden = !touch || state.webglFailed;
  // Without running, the player always sneaks.
  elements.sneakButton.hidden = state.challenge?.twist === 'running' || state.driving;
  // The same button is the horn of the car.
  elements.jumpButton.classList.toggle('touch-horn', state.driving);
  elements.jumpText.textContent = t(state.driving ? 'horn' : 'jump');
  elements.gameView.classList.toggle('touch', touch);
  elements.gameView.classList.toggle('curtain-closed', state.curtain);
  elements.debugComplete.hidden = !state.debug || onStreet;
  renderTouchAction(state, touch);
  // On touch screens the round button does the actions, and only messages are left.
  elements.prompt.hidden = !state.prompt || (touch && state.prompt.enabled);
  if (state.prompt) {
    const text = t(state.prompt.key);
    setContent(elements.prompt, ...splitKeys(text.replace('[E] ', getActionKey(state))));
    // Without an action the prompt is only a message.
    elements.prompt.disabled = !state.prompt.enabled;
  }

  elements.next.hidden = !state.hasNextLevel;
  setContent(elements.completeMessage, ...getCompleteMessage(state));
  elements.completeItems.hidden = state.newItems.length === 0;
  setContent(elements.completeItems, ...getNewItemsMessage(state.newItems));
  setDialogOpen(elements.complete, state.levelComplete);
  // A challenge gives a badge instead of stars, and the player's own house nothing.
  const hasStars = twist === null && !isMyHouse && !onStreet;
  elements.completeGoals.hidden = !hasStars;
  elements.pauseGoals.hidden = !hasStars;
  setContent(elements.pauseMessage, ...(twist ?? (hasStars ? [t('starsLeft')] : house)));
  elements.startOver.hidden = onStreet;
  if (state.levelComplete) renderGoals(elements.completeGoals, state.goals);
  if (state.paused) renderGoals(elements.pauseGoals, state.goals);
  setDialogOpen(elements.pause, state.paused);

  // Not in a house, where it would cover the touch controls.
  elements.consent.hidden = !state.consentOpen || state.screen === 'game';
  elements.updateNotice.hidden = state.newVersion === null;
  elements.updateButton.disabled = state.updating;
}

// From a house of their own, players go back to building it.
const LEAVE_TEXTS = { builder: 'keepBuilding', street: 'toStreet', menu: 'menu' };

const ACTION_ICONS = { hide: 'door', leaveHiding: 'exit', messUp: 'juice', openDoor: 'exit', unlock: 'key', lightOff: 'bulb', goUp: 'arrowUp', goDown: 'arrowDown', getIn: 'car', getOut: 'exit', visitHouse: 'home', visitBakery: 'home', playChallenge: 'medal', changeClothes: 'shirt', paintCar: 'car' };

/** The round button next to the sneak and jump buttons. */
function renderTouchAction({ prompt }, touch) {
  const action = touch && prompt?.enabled ? prompt.key : null;
  const isHiding = action === 'leaveHiding';
  elements.actionButton.hidden = action === null;
  elements.actionButton.classList.toggle('touch-action-glow', isHiding);
  // Nobody can jump in a wardrobe. src/touch.js ignores the button then.
  elements.jumpButton.setAttribute('aria-disabled', String(isHiding));
  if (action === null) return;
  setContent(elements.actionIcon, { icon: ACTION_ICONS[action] });
  setContent(elements.actionText, t(action).replace('[E] ', ''));
}

const CONTROLS_HINTS = { keyboard: 'controls', touch: 'controlsTouch', gamepad: 'controlsGamepad' };

/** How the mouse turns the camera now: 'drag', 'lock' (after a click) or 'locked'. */
function getMouseLook({ settings, mouseLocked }) {
  if (mouseLocked) return 'locked';
  return settings.cameraMode;
}

/** The keys and what they do, each pair in an element that stays on one line. */
function renderControlsHint(state) {
  const { controls, padLabels, driving } = state;
  const key = CONTROLS_HINTS[controls];
  const pairs = t(driving ? `${key}Car` : key, { ...padLabels, look: t(`look-${getMouseLook(state)}`) }).split(' · ');
  while (elements.controlsHint.children.length > pairs.length) elements.controlsHint.lastChild.remove();
  while (elements.controlsHint.children.length < pairs.length) elements.controlsHint.append(createSpan('control'));
  pairs.forEach((pair, index) => setContent(elements.controlsHint.children[index], ...splitKeys(pair)));
}

/** What to press for the action in a prompt. There is no E key on a phone. */
function getActionKey({ controls, padLabels }) {
  if (controls === 'touch') return '';
  return controls === 'gamepad' ? `[${padLabels.action}] ` : '[E] ';
}

const UPDATE_ICONS = { checking: 'search', available: 'gift', latest: 'check', offline: 'offline' };

/** The version and the answer of the update check, in the settings dialog. */
function renderUpdateCheck({ version, newVersion, updateCheck, updating }) {
  elements.settingsVersion.textContent = `v${version}`;
  // Not disabled, because that would take the focus away from the button.
  elements.checkUpdateButton.setAttribute('aria-disabled', String(updateCheck === 'checking'));
  elements.updateStatus.dataset.status = updateCheck ?? '';
  const answer = updateCheck && [
    { icon: UPDATE_ICONS[updateCheck] },
    ` ${t(`update-${updateCheck}`, { version: newVersion })}`,
  ];
  setContent(elements.updateStatus, ...(answer ?? []));
  elements.settingsUpdateButton.hidden = updateCheck !== 'available';
  elements.settingsUpdateButton.disabled = updating;
}

function renderSettings(state) {
  const { settings, settingsOpen } = state;
  renderUpdateCheck(state);
  elements.settingsButton.setAttribute('aria-label', t('settings'));
  settingRows.forEach(({ name, min, max, input, output }) => {
    input.value = settings[name];
    // How much of the track is coloured, for src/style.css.
    input.style.setProperty('--filled', (settings[name] - min) / (max - min));
    output.textContent = settings[name];
  });
  // Fingers always drag.
  elements.cameraModeButton.hidden = state.controls === 'touch';
  elements.cameraModeButton.dataset.mode = settings.cameraMode;
  elements.cameraModeButton.textContent = t(`cameraMode-${settings.cameraMode}`);
  setContent(
    elements.resetHintsButton,
    { icon: state.hintsReset ? 'check' : 'bulb' },
    ` ${t(state.hintsReset ? 'hintsReset' : 'resetHints')}`,
  );
  setDialogOpen(elements.settings, settingsOpen);
}

const TWIST_ICONS = { running: 'footsteps', lights: 'flashlight', hiding: 'door', messes: 'juice' };

/** Parts for setContent(), like the other messages with an icon. */
const getTwistText = ({ twist }) => [{ icon: TWIST_ICONS[twist] }, ` ${t(`twist-${twist}`)}`];

function renderChallenge({ today, todayDone, badges }) {
  setContent(elements.challengeIcon, { icon: todayDone ? 'check' : TWIST_ICONS[today.twist] });
  elements.challengeHouse.textContent = getHouseName(today.level);
  elements.challengeTwist.textContent = t(todayDone ? 'challengeDone' : `twist-${today.twist}`);
  setContent(elements.challengeBadges, { icon: 'medal' }, ` ${badges}`);
  elements.challengeBadges.setAttribute('aria-label', t('badges', { count: badges }));
}

function getCompleteMessage({ myHouse, challenge, newBadge, badges, hasNextLevel, level }) {
  if (myHouse !== null) return [{ icon: 'hammer' }, ` ${t('myHouseDone')}`];
  if (challenge) {
    return [{ icon: 'medal' }, ` ${t(newBadge ? 'badgeWon' : 'badgeAgain', { count: badges })}`];
  }
  return [hasNextLevel ? t('houseUnlocked', { house: getHouseName(level + 1) }) : t('allComplete')];
}

function getNewItemsMessage(newItems) {
  // The icons go in the middle of the sentence, where the list of items is.
  const [before, after] = t('newItems', { items: '\n' }).split('\n');
  const items = newItems.flatMap(({ icon, kind, id }, index) => [
    index === 0 ? '' : ', ',
    { icon },
    ` ${t(`${kind}-${id}`)}`,
  ]);
  return [{ icon: 'gift' }, ` ${before}`, ...items, after];
}

const ROOM_ICONS = { clothes: 'shirt', car: 'car' };

/** The dialog of the wardrobe and the paint pots, and the stars that open things there. */
function renderOutfits({ look, totalStars, maxStars, room }) {
  document.querySelectorAll('.star-total').forEach((element) => {
    setContent(element, { icon: 'starFilled' }, ` ${totalStars}/${maxStars}`);
    element.setAttribute('aria-label', t('starTotal', { stars: totalStars, total: maxStars }));
  });
  itemButtons.forEach(({ kind, item, button, name, price }) => {
    const text = t(`${kind}-${item.id}`);
    const locked = item.stars > totalStars;
    name.textContent = text;
    setContent(price, ...(locked ? [{ icon: 'lock' }, ' ', { icon: 'starFilled' }, ` ${item.stars}`] : []));
    button.disabled = locked;
    button.setAttribute('aria-pressed', String(look[kind] === item.id));
    button.setAttribute('aria-label', locked ? t('itemLocked', { name: text, stars: item.stars }) : text);
  });
  const allOpen = itemButtons.every(({ item }) => item.stars <= totalStars);
  elements.outfitsHint.textContent = t(allOpen ? 'outfitsAllOpen' : 'outfitsHint');
  if (room) {
    setContent(elements.outfitsTitle, { icon: ROOM_ICONS[room] }, ` ${t(`room-${room}`)}`);
    document.querySelectorAll('.outfits [data-room]').forEach((part) => {
      part.hidden = part.dataset.room !== room;
    });
  }
  setDialogOpen(elements.outfits, room !== null);
}

const PLACE_ICONS = { up: 'arrowUp', down: 'arrowDown', stairs: 'footsteps' };

/** Who is on the other storey, in a house with two. One icon for each person. */
function renderHomeowner({ homeowner, onStreet }) {
  const shown = homeowner !== null && !onStreet;
  elements.hudHomeowner.hidden = !shown;
  if (!shown) return;
  const { place, count, curious } = homeowner;
  setContent(
    elements.hudHomeowner,
    ...Array.from({ length: count }, () => ({ icon: 'person' })),
    { icon: PLACE_ICONS[place] },
    ...(curious ? [{ icon: 'question' }] : []),
  );
  elements.hudHomeowner.classList.toggle('hud-homeowner-coming', place === 'stairs');
  elements.hudHomeowner.setAttribute('aria-label', t(`homeowner-${place}${count > 1 ? '-both' : ''}`));
}

function renderTutorialHint(state) {
  const { hint, controls, padLabels, webglFailed } = state;
  const shown = hint !== null && !webglFailed;
  elements.tutorialHint.hidden = !shown;
  if (!shown) return;
  // Such as hint-move-touch or hint-look-locked. The plain text is for the keyboard
  // and a mouse that drags.
  const ownKey = `${hint}-${controls === 'keyboard' ? getMouseLook(state) : controls}`;
  const text = t(hasText(ownKey) ? ownKey : hint, padLabels);
  elements.hintCloseButton.setAttribute('aria-label', t('closeHint'));
  setContent(elements.tutorialHintText, { icon: 'bulb' }, ` ${text}`);
}

const MODE_ICONS = { easy: 'modeEasy', normal: 'modeNormal', hard: 'modeHard' };

const cssColor = (color) => `#${color.toString(16).padStart(6, '0')}`;

const HOUSE_ICONS = { 1: 'houseEasy', 2: 'houseMedium', 3: 'houseHard', bakery: 'houseBakery' };

/** Such as "House 3" or "Bakery 16". */
function getHouseName(number) {
  return t(LEVELS[number - 1].shop ?? 'house', { number });
}

/** A house in the colours of the level. The harder the level, the grander it is. */
function createHouseIcon({ shop, difficulty, wallColor, homeowner }) {
  const icon = createSpan('house-icon', createIcon(HOUSE_ICONS[shop ?? difficulty]));
  icon.style.setProperty('--wall', cssColor(wallColor));
  icon.style.setProperty('--roof', cssColor(homeowner.hat));
  return icon;
}

function createSpan(className, ...content) {
  const span = document.createElement('span');
  span.className = className;
  span.append(...content);
  return span;
}

function renderHouses({ unlockedLevel, bestStars }) {
  const buttons = LEVELS.map((level, index) => {
    const number = index + 1;
    const locked = number > unlockedLevel;
    const stars = bestStars[index];
    const difficulty = t(`difficulty-${level.difficulty}`);
    const rooms = level.floors.length + (level.upstairs?.floors.length ?? 0);

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'btn house';
    button.dataset.level = number;
    button.disabled = locked;
    button.setAttribute(
      'aria-label',
      t(locked ? 'houseLocked' : 'houseStars', { house: getHouseName(number), difficulty, rooms, stars }),
    );

    const badge = locked
      ? createSpan('house-lock', createIcon('lock'))
      : createSpan('house-stars', ...[1, 2, 3].map((place) => createStar(place <= stars)));
    button.append(
      createHouseIcon(level),
      createSpan('house-name', getHouseName(number)),
      createSpan(`house-difficulty difficulty-${level.difficulty}`, difficulty),
      createSpan('house-rooms', t('rooms', { rooms })),
      badge,
    );
    return button;
  });
  elements.houseList.replaceChildren(...buttons);
}
