// Application entry point: owns the state and connects the modules.

import * as audio from './audio.js';
import { createGame } from './game.js';
import * as i18n from './i18n.js';
import { LEVELS } from './levels.js';
import * as progress from './progress.js';
import * as storage from './storage.js';
import { watchTouchMode } from './touch.js';
import * as ui from './ui.js';
import { CURRENT_VERSION, isUpdateAvailable, reloadToUpdate } from './updater.js';

const state = {
  screen: 'menu',
  level: 1,
  levelComplete: false,
  caught: false,
  // The game reports these three through onStatus.
  diamondsFound: 0,
  diamondsTotal: 0,
  prompt: null,
  webglFailed: false,
  touch: false,
  // Open the game with ?debug in the address to get the debug button.
  debug: new URLSearchParams(window.location.search).has('debug'),
  consentOpen: false,
  updateAvailable: false,
  updating: false,
};

// Created when the first level starts, so the menu also works without WebGL.
let game = null;

function render() {
  ui.render({
    ...state,
    version: CURRENT_VERSION,
    muted: audio.isMuted(),
    levelCount: progress.LEVEL_COUNT,
    unlockedLevel: progress.getUnlockedLevel(),
    hasNextLevel: progress.hasNextLevel(state.level),
  });
}

function save() {
  storage.writeSave({
    language: i18n.getLanguage(),
    unlockedLevel: progress.getUnlockedLevel(),
  });
}

async function checkForUpdate() {
  state.updateAvailable = await isUpdateAvailable();
  render();
}

function startGame() {
  try {
    game ??= createGame(ui.gameContainer, {
      onStatus: (status) => {
        Object.assign(state, status);
        render();
      },
      onEscape: completeLevel,
      onCaught: showCaught,
    });
  } catch (error) {
    console.error('Could not start the 3D view:', error);
    state.webglFailed = true;
    render();
    return;
  }
  game.start(LEVELS[state.level - 1]);
}

function openMenu() {
  game?.stop();
  state.screen = 'menu';
  state.levelComplete = false;
  state.caught = false;
  render();
  checkForUpdate();
}

function startLevel(level) {
  if (level > progress.getUnlockedLevel()) return;
  state.screen = 'game';
  state.level = level;
  state.levelComplete = false;
  state.caught = false;
  render();
  startGame();
}

function completeLevel() {
  game?.stop();
  progress.completeLevel(state.level);
  state.levelComplete = true;
  audio.playSound('levelComplete');
  save();
  render();
}

function showCaught() {
  game.stop();
  state.caught = true;
  render();
}

function setConsentOpen(open) {
  state.consentOpen = open;
  render();
}

ui.bindActions({
  openMenu,
  startLevel,
  completeLevel,
  interact: () => game?.interact(),
  play: () => startLevel(progress.getUnlockedLevel()),
  tryAgain: () => startLevel(state.level),
  nextLevel: () => startLevel(state.level + 1),
  toggleLanguage: i18n.toggleLanguage,
  toggleSound: () => {
    audio.toggleMuted();
    render();
  },
  clickSound: async () => {
    await audio.unlockAudio();
    audio.playSound('click');
  },
  openConsent: () => setConsentOpen(true),
  acceptStorage: () => {
    storage.acceptStorage();
    save();
    setConsentOpen(false);
  },
  declineStorage: () => {
    storage.declineStorage();
    setConsentOpen(false);
  },
  update: () => {
    state.updating = true;
    render();
    reloadToUpdate();
  },
});

// Any of these may be the first thing the player does, or wake up the sound
// after the phone has paused it.
for (const type of ['pointerup', 'keydown']) {
  window.addEventListener(type, () => audio.unlockAudio());
}

const saved = storage.loadSave();
progress.restoreUnlockedLevel(saved?.unlockedLevel);
i18n.setLanguage(i18n.isLanguage(saved?.language) ? saved.language : i18n.detectLanguage());
i18n.onLanguageChange(() => {
  save();
  render();
});
state.consentOpen = !storage.hasConsent();
watchTouchMode((touch) => {
  state.touch = touch;
  render();
});
openMenu();
