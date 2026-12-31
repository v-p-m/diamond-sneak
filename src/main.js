// Application entry point: owns the state and connects the modules.

import * as audio from './audio.js';
import { createLayout, findMissing } from './blueprint.js';
import * as challenge from './challenge.js';
import { createGame } from './game.js';
import { checkHouse } from './house-check.js';
import { createGamepad } from './gamepad.js';
import { bindGamepadMenu } from './gamepad-menu.js';
import * as i18n from './i18n.js';
import { LEVELS } from './levels.js';
import { createMenuScene } from './menu-scene.js';
import { startMusic, stopMusic } from './music.js';
import * as myHouses from './my-houses.js';
import * as progress from './progress.js';
import * as settings from './settings.js';
import * as storage from './storage.js';
import { watchControls } from './touch.js';
import * as ui from './ui.js';
import { CURRENT_VERSION, fetchServerVersion, reloadToUpdate } from './updater.js';
import { phoneScreen } from './viewport.js';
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
  // The number of the player's own house being played, from 0, or null.
  myHouse: null,
  // The page for building houses, see src/builder-ui.js.
  builder: {
    index: 0,
    tool: 'wall',
    // Why the last tap built nothing, or null.
    problem: null,
    // What the house checks found.
    problems: [],
    checking: false,
  },
  // Whether the last try gave a new badge.
  newBadge: false,
  levelComplete: false,
  paused: false,
  // On the street now, and whether leaving a house leads back there.
  onStreet: false,
  viaStreet: false,
  // The house that the last try opened, until its gate opens on the street, or null.
  openedHouse: null,
  // In the car.
  driving: false,
  // Chosen by the player.
  mode: 'normal',
  // The game reports these through onStatus.
  diamondsFound: 0,
  diamondsTotal: 0,
  // Null in a house without a key.
  hasKey: null,
  // Where the homeowner is when that is on the other storey, or null.
  homeowner: null,
  prompt: null,
  hint: null,
  // In the yard, where the clock stands still.
  outdoors: true,
  cameraHint: true,
  // Whether the picture of the game is covered for a moment.
  curtain: false,
  seconds: 0,
  noticed: false,
  webglFailed: false,
  // What the player uses: 'keyboard', 'touch' or 'gamepad'.
  controls: 'keyboard',
  // Open the game with ?debug in the address to get the debug button.
  debug: new URLSearchParams(window.location.search).has('debug'),
  outfitsOpen: false,
  settingsOpen: false,
  // The hats and clothes that the last try opened.
  newItems: [],
  consentOpen: false,
  // The version on the server when it differs from this one, or null.
  newVersion: null,
  // The check in the settings: 'checking', 'available', 'latest', 'offline' or null.
  updateCheck: null,
  updating: false,
};

const gamepad = createGamepad();
// The house being played, as in src/levels.js.
let layout = null;
// Created when the first level starts, so the menu also works without WebGL.
let game = null;
// Created after the menu has been drawn. Stays null on phones and without WebGL.
let menuScene = null;
// Created when the outfits are opened. Stays null without WebGL.
let wardrobeScene = null;

/** Whether the results have a button to the next house. */
const hasNextLevel = () => !state.challenge && state.myHouse === null && progress.hasNextLevel(state.level);

/** Where the player goes from here: 'builder', 'street' or 'menu'. */
function getWayOut() {
  if (state.myHouse !== null) return 'builder';
  if (!state.viaStreet || state.onStreet) return 'menu';
  // The button to the next house leads to the street already.
  return state.levelComplete && hasNextLevel() ? 'menu' : 'street';
}

function render() {
  ui.render({
    ...state,
    version: CURRENT_VERSION,
    muted: audio.isMuted(),
    settings: settings.getSettings(),
    padLabels: gamepad.labels,
    levelCount: progress.LEVEL_COUNT,
    unlockedLevel: progress.getUnlockedLevel(),
    builder: {
      ...state.builder,
      blueprint: myHouses.getBlueprint(state.builder.index),
      canUndo: myHouses.canUndo(state.builder.index),
    },
    canSave: storage.hasConsent(),
    hasNextLevel: hasNextLevel(),
    wayOut: getWayOut(),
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
    settings: settings.getSettings(),
    challenge: challenge.getChallengeSave(),
    myHouses: myHouses.getMyHousesSave(),
  });
}

async function checkForUpdate() {
  // Once found, an update stays available, even if a later check has no network.
  if (state.newVersion !== null) return;
  const version = await fetchServerVersion();
  if (version === null || version === CURRENT_VERSION) return;
  state.newVersion = version;
  // The settings may be open with an older answer.
  if (state.updateCheck !== 'checking') state.updateCheck = 'available';
  render();
}

/** The button in the settings, which always asks the server and shows the answer. */
async function checkForUpdateNow() {
  if (state.updateCheck === 'checking') return;
  state.updateCheck = 'checking';
  render();
  const version = await fetchServerVersion();
  if (version === null) {
    state.updateCheck = 'offline';
  } else {
    state.newVersion = version === CURRENT_VERSION ? null : version;
    state.updateCheck = state.newVersion === null ? 'latest' : 'available';
  }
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

/** Create the 3D view if there is none yet. Returns false without WebGL. */
function prepareGame() {
  try {
    game ??= createGame(ui.gameContainer, gamepad, {
      onStatus: (status) => {
        Object.assign(state, status);
        render();
      },
      onEscape: completeLevel,
      onVisit: startLevel,
    });
  } catch (error) {
    console.error('Could not start the 3D view:', error);
    state.webglFailed = true;
    render();
    return false;
  }
  return true;
}

function startGame() {
  if (!prepareGame()) return;
  game.start(layout, {
    mode: state.mode,
    look: wardrobe.getLook(),
    twist: state.challenge?.twist,
  });
}

function showMenuScene() {
  // Phones have a CSS background instead, which saves the battery.
  if (state.screen !== 'menu' || phoneScreen.matches) return;
  try {
    menuScene ??= createMenuScene(ui.menuSceneContainer);
  } catch (error) {
    // The menu has a plain sky behind it, and works just as well.
    console.warn('Could not start the menu background:', error);
    return;
  }
  menuScene.start();
  menuScene.setLook(wardrobe.getLook());
}

function openMenu() {
  game?.stop();
  state.screen = 'menu';
  state.challenge = null;
  state.myHouse = null;
  state.today = challenge.getChallenge(new Date());
  state.levelComplete = false;
  state.paused = false;
  state.onStreet = false;
  state.viaStreet = false;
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
  state.level = level;
  state.challenge = dailyChallenge;
  state.myHouse = null;
  layout = LEVELS[level - 1];
  enterHouse();
}

/** Start the current layout from the beginning. */
function enterHouse() {
  menuScene?.stop();
  state.screen = 'game';
  state.onStreet = false;
  state.driving = false;
  state.levelComplete = false;
  state.paused = false;
  state.newItems = [];
  startMusic();
  render();
  startGame();
}

/**
 * Go to the street, and stand in front of a house. If a new house has opened, stand at the
 * one before it instead, and see the gate open.
 */
function openStreet(level) {
  menuScene?.stop();
  Object.assign(state, {
    screen: 'game',
    onStreet: true,
    viaStreet: true,
    driving: false,
    levelComplete: false,
    paused: false,
  });
  startMusic();
  render();
  if (!prepareGame()) return;
  const { openedHouse } = state;
  state.openedHouse = null;
  game.startStreet({
    level: openedHouse === null ? level : openedHouse - 1,
    unlockedLevel: progress.getUnlockedLevel(),
    goal: progress.getNextGoal(),
    celebrate: openedHouse !== null,
    look: wardrobe.getLook(),
  });
}

/** Open the page for building, with the house that was there last by default. */
function openBuilder(index = state.builder.index) {
  game?.stop();
  menuScene?.stop();
  state.screen = 'builder';
  state.challenge = null;
  state.myHouse = null;
  state.levelComplete = false;
  state.paused = false;
  Object.assign(state.builder, { index, problem: null, problems: [], checking: false });
  startMusic();
  render();
}

/** Back to where the house was chosen. */
function leaveHouse() {
  const wayOut = getWayOut();
  if (wayOut === 'builder') openBuilder();
  else if (wayOut === 'street') openStreet(state.level);
  else openMenu();
}

/** Save and show the house on the plan. `problem` is why nothing was built, or null. */
function showMyHouse(problem = null) {
  Object.assign(state.builder, { problem, problems: [], checking: false });
  save();
  render();
}

/** Check the house that is being built, and play it if it can be finished. */
function playMyHouse() {
  const { builder } = state;
  if (builder.checking) return;
  const blueprint = myHouses.getBlueprint(builder.index);
  Object.assign(builder, { problem: null, problems: findMissing(blueprint) });
  builder.checking = builder.problems.length === 0;
  render();
  if (!builder.checking) return;
  // The check takes a moment, so let the message about it appear first.
  requestAnimationFrame(() => setTimeout(() => {
    // The player may have left the page or opened another house.
    if (state.screen !== 'builder' || !builder.checking) return;
    const checked = createLayout(blueprint, builder.index);
    builder.problems = checkHouse(checked, state.mode);
    builder.checking = false;
    if (builder.problems.length > 0) {
      render();
      return;
    }
    state.myHouse = builder.index;
    layout = checked;
    enterHouse();
  }));
}

function pause() {
  const playing = state.screen === 'game' && !state.levelComplete;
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
  // A house of the player gives nothing: it could be a very easy one.
  if (state.myHouse !== null) {
    state.newItems = [];
  } else if (state.challenge) {
    state.newBadge = challenge.completeChallenge(state.challenge);
  } else {
    const starsBefore = progress.getTotalStars();
    const unlockedBefore = progress.getUnlockedLevel();
    progress.completeLevel(state.level, result);
    if (progress.getUnlockedLevel() > unlockedBefore) state.openedHouse = progress.getUnlockedLevel();
    state.newItems = wardrobe.getNewItems(starsBefore, progress.getTotalStars());
  }
  state.levelComplete = true;
  audio.playSound('levelComplete');
  save();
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

function openSettings() {
  state.settingsOpen = true;
  // Forget an old answer, but not an update that is known already.
  if (state.updateCheck !== 'checking') state.updateCheck = state.newVersion === null ? null : 'available';
  // The pause is silent, but the volume needs something to listen to.
  startMusic();
  render();
}

function closeSettings() {
  // Closing the dialog calls this again.
  if (!state.settingsOpen) return;
  state.settingsOpen = false;
  if (state.paused) stopMusic();
  render();
}

function applyVolumes() {
  for (const name of ['music', 'effects']) audio.setVolume(name, settings.getVolume(name));
}

function setConsentOpen(open) {
  state.consentOpen = open;
  render();
}

ui.bindActions({
  openOutfits,
  closeOutfits,
  wear,
  openSettings,
  closeSettings,
  changeSetting: (name, value) => {
    settings.setSetting(name, value);
    applyVolumes();
    save();
    render();
  },
  openMenu,
  leaveHouse,
  openBuilder,
  playMyHouse,
  chooseTool: (tool) => {
    Object.assign(state.builder, { tool, problem: null, problems: [] });
    render();
  },
  startBuilding: (cell) => {
    showMyHouse(myHouses.startBuilding(state.builder.index, state.builder.tool, cell));
  },
  continueBuilding: (cell) => {
    if (myHouses.continueBuilding(state.builder.index, cell)) showMyHouse();
  },
  undoBuilding: () => {
    myHouses.undo(state.builder.index);
    showMyHouse();
  },
  clearBuilding: () => {
    myHouses.clear(state.builder.index);
    showMyHouse();
  },
  redraw: render,
  startLevel,
  pause,
  resume,
  debugComplete: () => completeLevel({ seconds: 0, noticed: false }),
  interact: () => game?.interact(),
  // To the newest house first.
  play: () => openStreet(progress.getUnlockedLevel()),
  playChallenge: () => startChallenge(state.today),
  tryAgain: () => enterHouse(),
  nextLevel: () => openStreet(state.level + 1),
  toggleLanguage: i18n.toggleLanguage,
  changeMode: () => {
    state.mode = MODES[(MODES.indexOf(state.mode) + 1) % MODES.length];
    game?.setMode(state.mode);
    // What the checks found may be fine in another mode.
    state.builder.problems = [];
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
  checkForUpdate: checkForUpdateNow,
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

gamepad.onPress(() => audio.unlockAudio());
bindGamepadMenu(gamepad, {
  isPlaying: () =>
    state.screen === 'game' && !state.paused && !state.levelComplete && !state.webglFailed,
  pause,
});

// Tablets keep the page alive in the background for days, and bring it back
// without loading it again.
document.addEventListener('visibilitychange', refreshMenu);
window.addEventListener('pageshow', (event) => {
  if (event.persisted) refreshMenu();
});
setInterval(refreshMenu, UPDATE_CHECK_MS);

// A tablet can be turned, and a window can change its size.
phoneScreen.addEventListener('change', () => {
  if (phoneScreen.matches) menuScene?.stop();
  else showMenuScene();
});

const saved = storage.loadSave();
progress.restoreUnlockedLevel(saved?.unlockedLevel);
progress.restoreBestStars(saved?.stars);
challenge.restoreChallenge(saved?.challenge);
myHouses.restoreMyHouses(saved?.myHouses);
wardrobe.restoreLook(saved?.look, progress.getTotalStars());
settings.restoreSettings(saved?.settings);
applyVolumes();
if (MODES.includes(saved?.mode)) state.mode = saved.mode;
// Saves from before hard mode only knew easy mode.
else if (saved?.easyMode === true) state.mode = 'easy';
i18n.setLanguage(i18n.isLanguage(saved?.language) ? saved.language : i18n.detectLanguage());
i18n.onLanguageChange(() => {
  save();
  render();
});
state.consentOpen = !storage.hasConsent();
watchControls(gamepad, (controls) => {
  state.controls = controls;
  render();
});
openMenu();
