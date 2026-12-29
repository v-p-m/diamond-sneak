// DOM rendering for the menu, HUD, dialogs and banners. Holds no game rules.

import { applyTranslations, getLanguage, t } from './i18n.js';
import { onPress } from './touch.js';

const byId = (id) => document.getElementById(id);

const elements = {
  menu: byId('screen-menu'),
  game: byId('screen-game'),
  houseList: byId('house-list'),
  hudHouse: byId('hud-house'),
  hudDiamonds: byId('hud-diamonds'),
  updateNotice: byId('update-notice'),
  updateButton: byId('btn-update'),
  gameView: byId('game-view'),
  noWebgl: byId('no-webgl'),
  controlsHint: byId('controls-hint'),
  touchControls: byId('touch-controls'),
  prompt: byId('btn-prompt'),
  debugComplete: byId('btn-debug-complete'),
  consent: byId('consent-banner'),
  complete: byId('dialog-complete'),
  completeMessage: byId('complete-message'),
  caught: byId('dialog-caught'),
  next: byId('btn-next'),
  version: byId('version-label'),
};

/** The element that holds the 3D canvas. */
export const gameContainer = elements.gameView;

export function bindActions(actions) {
  const onClick = (id, handler) => byId(id).addEventListener('click', () => handler());

  onClick('btn-play', actions.play);
  onClick('btn-menu', actions.openMenu);
  onClick('btn-complete-menu', actions.openMenu);
  onClick('btn-try-again', actions.tryAgain);
  onClick('btn-caught-menu', actions.openMenu);
  onClick('btn-next', actions.nextLevel);
  onClick('btn-debug-complete', actions.completeLevel);
  onPress(elements.prompt, () => actions.interact());
  onClick('btn-update', actions.update);
  onClick('btn-storage', actions.openConsent);
  onClick('btn-consent-accept', actions.acceptStorage);
  onClick('btn-consent-decline', actions.declineStorage);

  document.querySelectorAll('[data-action="toggle-language"]').forEach((button) => {
    button.addEventListener('click', () => actions.toggleLanguage());
  });
  document.querySelectorAll('[data-action="toggle-sound"]').forEach((button) => {
    button.addEventListener('click', () => actions.toggleSound());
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
  // finished level. Treat it as going back to the menu.
  for (const dialog of [elements.complete, elements.caught]) {
    dialog.addEventListener('cancel', (event) => {
      event.preventDefault();
      actions.openMenu();
    });
  }
}

function setDialogOpen(dialog, open) {
  if (open && !dialog.open) dialog.showModal();
  if (!open && dialog.open) dialog.close();
}

/** Redraw all text and state-dependent parts from the given state. */
export function render(state) {
  applyTranslations();

  document.querySelectorAll('[data-action="toggle-language"]').forEach((button) => {
    // The button names the language it switches to, in that language.
    const isEnglish = getLanguage() === 'en';
    button.textContent = isEnglish ? 'Suomeksi' : 'In English';
    button.lang = isEnglish ? 'fi' : 'en';
  });

  document.querySelectorAll('[data-action="toggle-sound"]').forEach((button) => {
    button.textContent = state.muted ? '🔇' : '🔊';
    button.setAttribute('aria-label', t(state.muted ? 'soundOn' : 'soundOff'));
  });

  elements.menu.hidden = state.screen !== 'menu';
  elements.game.hidden = state.screen !== 'game';
  elements.version.textContent = `v${state.version}`;
  renderHouses(state);

  elements.hudHouse.textContent = t('house', { number: state.level });
  elements.hudDiamonds.textContent = t('diamonds', {
    found: state.diamondsFound,
    total: state.diamondsTotal,
  });

  elements.noWebgl.hidden = !state.webglFailed;
  elements.controlsHint.hidden = state.webglFailed;
  elements.controlsHint.textContent = t(state.touch ? 'controlsTouch' : 'controls');
  elements.touchControls.hidden = !state.touch || state.webglFailed;
  elements.gameView.classList.toggle('touch', state.touch);
  elements.debugComplete.hidden = !state.debug;
  elements.prompt.hidden = !state.prompt;
  if (state.prompt) {
    const text = t(state.prompt.key);
    // There is no E key on a phone.
    elements.prompt.textContent = state.touch ? text.replace('[E] ', '') : text;
    // Without an action the prompt is only a message.
    elements.prompt.disabled = !state.prompt.enabled;
  }

  elements.next.hidden = !state.hasNextLevel;
  elements.completeMessage.textContent = state.hasNextLevel
    ? t('houseUnlocked', { number: state.level + 1 })
    : t('allComplete');
  setDialogOpen(elements.complete, state.levelComplete);
  setDialogOpen(elements.caught, state.caught);

  elements.consent.hidden = !state.consentOpen;
  elements.updateNotice.hidden = !state.updateAvailable;
  elements.updateButton.disabled = state.updating;
}

function renderHouses({ levelCount, unlockedLevel }) {
  const buttons = Array.from({ length: levelCount }, (_, index) => {
    const number = index + 1;
    const locked = number > unlockedLevel;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'btn house';
    button.dataset.level = number;
    button.disabled = locked;
    button.textContent = `${locked ? '🔒' : '🏠'} ${number}`;
    button.setAttribute('aria-label', t(locked ? 'houseLocked' : 'house', { number }));
    return button;
  });
  elements.houseList.replaceChildren(...buttons);
}
