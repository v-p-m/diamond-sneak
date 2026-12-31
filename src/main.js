// Application entry point: owns the state and connects the modules.

import * as audio from './audio.js';
import * as challenge from './challenge.js';
import { createGame } from './game.js';
import * as i18n from './i18n.js';
import { LEVELS } from './levels.js';
import { createMenuScene } from './menu-scene.js';
import { startMusic, stopMusic } from './music.js';
import * as progress from './progress.js';
import * as storage from './storage.js';
import { watchTouchMode } from './touch.js';
import * as ui from './ui.js';
import { CURRENT_VERSION, isUpdateAvailable, reloadToUpdate } from './updater.js';
import * as wardrobe from './wardrobe.js';
import { createWardrobeScene } from './wardrobe-scene.js';

// How often an open menu looks for a new version.
const UPDATE_CHECK_MS = 60_000;

// In the order of the button that changes the mode.
const MODES = ['easy', 'normal', 'hard'];

const state = {
  screen: 'menu',
  level: 1,
  // The daily challenge on the menu, and the one being played, if any.
  today: challenge.getChallenge(new Date()),
  challenge: null,
  // Whether the last try gave a new badge.
  newBadge: false,
  levelComplete: false,
  caught: false,
  paused: false,
  // Chosen by the player. Used from the start of the next try.
  mode: 'normal',
  // The game reports these through onStatus.
  diamondsFound: 0,
  diamondsTotal: 0,
  // Null in a house without a key.
  hasKey: null,
  prompt: null,
  hint: null,
  seconds: 0,
  noticed: false,
  webglFailed: false,
  touch: false,
  // Open the game with ?debug in the address to get the debug button.
  debug: new URLSearchParams(window.location.search).has('debug'),
  outfitsOpen: false,
  // The hats and clothes that the last try opened.
  newItems: [],
  consentOpen: false,
  updateAvailable: false,
  updating: false,
};

// Created when the first level starts, so the menu also works without WebGL.
let game = null;
// Created after the menu has been drawn. Stays null without WebGL.
let menuScene = null;
// Created when the outfits are opened. Stays null without WebGL.
let wardrobeScene = null;

function render() {
  ui.render({
    ...state,
    version: CURRENT_VERSION,
    muted: audio.isMuted(),
    levelCount: progress.LEVEL_COUNT,
    unlockedLevel: progress.getUnlockedLevel(),
    hasNextLevel: !state.challenge && progress.hasNextLevel(state.level),
    badges: challenge.getBadges(),
    todayDone: challenge.hasBadge(state.today),
    bestStars: progress.getBestStars(),
    totalStars: progress.getTotalStars(),
    maxStars: progress.MAX_STARS,
    look: wardrobe.getLook(),
    goals: progress.rateRun(state.level, state),
  });
}

function save() {
  storage.writeSave({
    language: i18n.getLanguage(),
    unlockedLevel: progress.getUnlockedLevel(),
    stars: progress.getBestStars(),
    look: wardrobe.getLook(),
    mode: state.mode,
    challenge: challenge.getChallengeSave(),
  });
}

async function checkForUpdate() {
  // Once found, an update stays available, even if a later check has no network.
  if (state.updateAvailable || !(await isUpdateAvailable())) return;
  state.updateAvailable = true;
  render();
}

/** For a menu that is already open: opening it does the same. */
function refreshMenu() {
  if (state.screen !== 'menu' || document.hidden) return;
  checkForUpdate();
  // It may be past midnight by now.
  const today = challenge.getChallenge(new Date());
  if (today.day === state.today.day) return;
  state.today = today;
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
  game.start(LEVELS[state.level - 1], {
    mode: state.mode,
    look: wardrobe.getLook(),
    twist: state.challenge?.twist,
  });
}

function showMenuScene() {
  if (state.screen !== 'menu') return;
  try {
    menuScene ??= createMenuScene(ui.menuSceneContainer);
  } catch (error) {
    // The menu has a plain sky behind it, and works just as well.
    console.warn('Could not start the menu background:', error);
    return;
  }
  menuScene.setLook(wardrobe.getLook());
  menuScene.start();
}

function openMenu() {
  game?.stop();
  state.screen = 'menu';
  state.challenge = null;
  state.today = challenge.getChallenge(new Date());
  state.levelComplete = false;
  state.caught = false;
  state.paused = false;
  startMusic();
  render();
  // Building the picture takes a moment, so let the menu appear first.
  requestAnimationFrame(() => setTimeout(showMenuScene));
  checkForUpdate();
}

function startLevel(level) {
  if (level <= progress.getUnlockedLevel()) openHouse(level, null);
}

/** The house of a challenge may still be locked. Playing it here opens nothing. */
function startChallenge(today) {
  openHouse(today.level, today);
}

function openHouse(level, dailyChallenge) {
  menuScene?.stop();
  state.screen = 'game';
  state.level = level;
  state.challenge = dailyChallenge;
  state.levelComplete = false;
  state.caught = false;
  state.paused = false;
  state.newItems = [];
  startMusic();
  render();
  startGame();
}

function pause() {
  const playing = state.screen === 'game' && !state.levelComplete && !state.caught;
  if (!playing || state.paused || state.webglFailed) return;
  game.stop();
  stopMusic();
  state.paused = true;
  render();
}

function resume() {
  if (!state.paused) return;
  state.paused = false;
  startMusic();
  render();
  game.resume();
}

/** `result` is { seconds, noticed }. */
function completeLevel(result) {
  game?.stop();
  stopMusic();
  Object.assign(state, result);
  if (state.challenge) {
    state.newBadge = challenge.completeChallenge(state.challenge);
  } else {
    const starsBefore = progress.getTotalStars();
    progress.completeLevel(state.level, result);
    state.newItems = wardrobe.getNewItems(starsBefore, progress.getTotalStars());
  }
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

function openOutfits() {
  state.outfitsOpen = true;
  render();
  try {
    wardrobeScene ??= createWardrobeScene(ui.outfitsSceneContainer);
  } catch (error) {
    // The buttons work without the picture.
    console.warn('Could not start the picture of the player:', error);
    return;
  }
  wardrobeScene.setLook(wardrobe.getLook());
  wardrobeScene.start();
}

function closeOutfits() {
  // Closing the dialog calls this again.
  if (!state.outfitsOpen) return;
  state.outfitsOpen = false;
  wardrobeScene?.stop();
  render();
}

function wear(kind, id) {
  wardrobe.wear(kind, id, progress.getTotalStars());
  wardrobeScene?.setLook(wardrobe.getLook());
  menuScene?.setLook(wardrobe.getLook());
  save();
  render();
}

function setConsentOpen(open) {
  state.consentOpen = open;
  render();
}

ui.bindActions({
  openOutfits,
  closeOutfits,
  wear,
  openMenu,
  startLevel,
  pause,
  resume,
  debugComplete: () => completeLevel({ seconds: 0, noticed: false }),
  interact: () => game?.interact(),
  play: () => startLevel(progress.getUnlockedLevel()),
  playChallenge: () => startChallenge(state.today),
  tryAgain: () => (state.challenge ? startChallenge(state.challenge) : startLevel(state.level)),
  nextLevel: () => startLevel(state.level + 1),
  toggleLanguage: i18n.toggleLanguage,
  changeMode: () => {
    state.mode = MODES[(MODES.indexOf(state.mode) + 1) % MODES.length];
    save();
    render();
  },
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

// Tablets keep the page alive in the background for days, and bring it back
// without loading it again.
document.addEventListener('visibilitychange', refreshMenu);
window.addEventListener('pageshow', (event) => {
  if (event.persisted) refreshMenu();
});
setInterval(refreshMenu, UPDATE_CHECK_MS);

const saved = storage.loadSave();
progress.restoreUnlockedLevel(saved?.unlockedLevel);
progress.restoreBestStars(saved?.stars);
challenge.restoreChallenge(saved?.challenge);
wardrobe.restoreLook(saved?.look, progress.getTotalStars());
if (MODES.includes(saved?.mode)) state.mode = saved.mode;
// Saves from before hard mode only knew easy mode.
else if (saved?.easyMode === true) state.mode = 'easy';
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
