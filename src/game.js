// The 3D game: owns the renderer, the scene and the frame loop.

import * as THREE from 'three';
import { playSound } from './audio.js';
import { disposeModels } from './blocks.js';
import { createCameraRig } from './camera.js';
import { createDiamonds } from './diamonds.js';
import { createHintBox } from './hints.js';
import { createHomeowners } from './homeowners.js';
import { buildHouse } from './house.js';
import { createInput } from './input.js';
import { createInteractions } from './interactions.js';
import { createKickOut, getLoot } from './kick-out.js';
import { LEVELS } from './levels.js';
import { createLighting } from './lighting.js';
import { setMusicTension, startMusic, stopMusic } from './music.js';
import { MY_HOUSE_FRONTS } from './my-houses.js';
import { createNoise } from './noise.js';
import { createPlayer } from './player.js';
import { createRobots } from './robots.js';
import { createSearchHelp } from './search-help.js';
import { createSqueakyTiles } from './squeaks.js';
import { getStorey } from './storeys.js';
import { createStreetGame } from './street-game.js';
import { createTouchControls } from './touch.js';
import { createTutorial } from './tutorial.js';

// After a pause, such as a hidden tab, continue with a normal-sized step.
const MAX_FRAME_SECONDS = 0.05;
// Time to see what happened before the player flies out of the door, and how much
// of it the picture takes to close.
const CAUGHT_SECONDS = 1.3;
const CURTAIN_SECONDS = 0.35;
// How long the touch controls of the camera are explained.
const CAMERA_HINT_SECONDS = 4;
const NO_CONTROLS = {
  right: 0,
  forward: 0,
  sneak: false,
  jump: false,
  interact: false,
  lookRight: 0,
  lookDown: 0,
  zoomIn: 0,
};

/**
 * Create the game inside `container`. Throws if the browser has no WebGL.
 * `gamepad` comes from src/gamepad.js. `onStatus` gets { diamondsFound,
 * diamondsTotal, hasKey, homeowner, prompt, hint, outdoors, cameraHint, seconds,
 * noticed, curtain } when any of them changes. `outdoors` is true until the player
 * walks in. `curtain` is true while the picture should be covered. `hint` is a text
 * key or null. `hasKey` is null in a house without a key. `homeowner` tells about the
 * other storey, see getElsewhere() in src/homeowners.js. `cameraHint` is false once
 * the camera needs no explaining. `onEscape` gets { seconds, noticed } when the player
 * walks out with all the diamonds. A caught player is thrown out into the yard, and
 * the next try starts there by itself. On the street, `onStatus` gets the status of
 * src/street-game.js instead, and `onVisit` where the player goes, see update() there.
 */
export function createGame(container, gamepad, { onStatus, onEscape, onVisit }) {
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    // For src/outline.js.
    stencil: true,
  });
  renderer.shadowMap.enabled = true;
  // Soft edges. This is the former PCFSoftShadowMap, which three.js has removed.
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const canvas = renderer.domElement;
  container.prepend(canvas);

  const scene = new THREE.Scene();
  const lighting = createLighting(scene);

  const noise = createNoise();
  const player = createPlayer(noise);
  const kickOut = createKickOut(player);
  scene.add(player.object, noise.ring, kickOut.object);

  // These belong to the current level. loadLevel() replaces them.
  let currentLayout = null;
  let levelGroup = null;
  let house = null;
  let diamonds = null;
  let homeowners = null;
  let squeakyTiles = null;
  let robots = null;
  let interactions = null;

  const input = createInput(createTouchControls(container.querySelector('.touch-controls')), gamepad);
  const rig = createCameraRig(canvas);
  const tutorial = createTutorial();
  const hintBox = createHintBox();
  const searchHelp = createSearchHelp();
  // Created when the player goes to the street for the first time.
  let street = null;
  let onStreet = false;
  let lastTime = null;
  let lastStatus = '';
  let caughtTime = null;
  // What a caught player keeps, from getLoot(), until they walk in again.
  let loot = null;
  let mode = 'normal';
  // What the twist of a daily challenge takes away, or null.
  let without = null;
  // True until the player has walked in. Nothing happens in the house before that.
  let outdoors = true;
  // Seconds in the house on this try, without pauses.
  let elapsed = 0;
  // Seconds since the start of the house, in the yard too and over all the tries.
  let playedSeconds = 0;
  // Somebody saw the player before a catch that let them keep diamonds.
  let wasNoticed = false;

  const runResult = () => ({
    seconds: Math.floor(elapsed),
    noticed: wasNoticed || homeowners.hasNoticed,
  });

  /** Only one house is in memory at a time, and none on the street. */
  function unloadLevel() {
    if (levelGroup) {
      scene.remove(levelGroup);
      disposeModels(levelGroup);
    }
    levelGroup = null;
    currentLayout = null;
    homeowners = null;
  }

  function loadLevel(layout) {
    unloadLevel();
    currentLayout = layout;
    house = buildHouse(layout);
    diamonds = createDiamonds(house.diamondSpots);
    homeowners = createHomeowners(house);
    squeakyTiles = createSqueakyTiles(house.squeakySpots, noise);
    robots = createRobots(house.robots, noise);
    interactions = createInteractions({
      house,
      player,
      diamonds,
      isStairsBusy: () => homeowners.isOnStairs,
    });
    levelGroup = new THREE.Group();
    levelGroup.add(house.group, diamonds.group, homeowners.group, squeakyTiles.group, robots.group);
    scene.add(levelGroup);
    lighting.fitShadows(house.yardArea, house.height);
  }

  const draw = () => renderer.render(onStreet ? street.scene : scene, rig.camera);

  function resize() {
    const { clientWidth, clientHeight } = container;
    // The container has no size while the menu is showing.
    if (clientWidth === 0 || clientHeight === 0) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(clientWidth, clientHeight);
    rig.resize(clientWidth, clientHeight);
    // Resizing clears the canvas, also while the game is paused.
    draw();
  }
  new ResizeObserver(resize).observe(container);

  /** The tutorial teaches things that a challenge may take away. */
  const isTutorial = () => currentLayout.tutorial && !without;

  /** The hints that are useful now, the most important one first. src/hints.js shows them. */
  function getHints() {
    if (loot) return [loot.hint];
    if (diamonds.allFound) return ['hint-escape'];
    const hints = [];
    const searchHint = searchHelp.getHint(diamonds.missing, player.position);
    if (searchHint) hints.push(searchHint);
    if (without) hints.push(`twist-${without}`);
    if (isTutorial()) hints.push(...tutorial.getHints(outdoors));
    // A hint about light switches is no use when the power is out.
    const isUseless = without === 'lights' && currentLayout.night;
    if (currentLayout.intro && !isUseless) hints.push(`hint-${currentLayout.intro}`);
    if (outdoors) hints.push('hint-enter');
    return hints;
  }

  function readControls() {
    const controls = input.read();
    return without === 'running' ? { ...controls, sneak: true } : controls;
  }

  /** Draw what is on the storey of the player, and warn about the stairs. */
  function showStoreys() {
    diamonds.showUpstairs(house.showStoreys(player));
    const here = getStorey(player.position);
    diamonds.showBeams(searchHelp.active ? here : null);
    const isComing = homeowners.arrivalStoreys.includes(here);
    house.stairs?.ends.forEach((end) => end.setWarning(isComing && end.storey === here));
  }

  /** Let the player in and out through the front door. Returns whether they are out. */
  function useFrontDoor() {
    const { exit } = house;
    if (outdoors && exit.isOpen && exit.isInside(player.position)) {
      outdoors = false;
      loot = null;
      exit.close();
    }
    if (outdoors) {
      exit.setArrow(exit.isOpen || kickOut.active ? null : 'outside');
      return false;
    }
    if (diamonds.allFound && !exit.isOpen) exit.open();
    exit.setArrow(diamonds.allFound ? 'inside' : null);
    return diamonds.allFound && exit.isOutside(player.position);
  }

  /** Tidy up and wait in the yard. The clock goes on if the player keeps diamonds. */
  function prepareTry(kept = 0) {
    wasNoticed = kept > 0;
    if (kept === 0) elapsed = 0;
    house.reset({ power: without !== 'lights' });
    diamonds.reset(kept);
    interactions.reset(without);
    squeakyTiles.reset();
    robots.reset();
    noise.reset();
    rig.reset();
    tutorial.restart();
    searchHelp.reset();
    caughtTime = null;
    outdoors = true;
  }

  function throwOut() {
    prepareTry(loot.kept);
    homeowners.sendHome({ mode });
    kickOut.start({ house, homeowners });
  }

  /** Tell about the status when it has changed. */
  function report(status) {
    const serialized = JSON.stringify(status);
    if (serialized === lastStatus) return;
    lastStatus = serialized;
    onStatus(status);
  }

  function reportStatus(delta = 0) {
    hintBox.update(delta, getHints());
    const action = caughtTime === null && !kickOut.active ? interactions.current({ outdoors }) : null;
    house.highlight(action?.target ?? null);
    report({
      diamondsFound: diamonds.found,
      diamondsTotal: diamonds.total,
      hasKey: house.lock?.hasKey ?? null,
      homeowner: homeowners.getElsewhere(player),
      prompt: action && { key: action.key, enabled: action.run !== null },
      hint: hintBox.hint,
      outdoors,
      cameraHint: !rig.used && playedSeconds < CAMERA_HINT_SECONDS,
      curtain: caughtTime !== null && caughtTime > CAUGHT_SECONDS - CURTAIN_SECONDS,
      ...runResult(),
    });
  }

  function reportStreet(delta = 0) {
    const status = street.getStatus();
    hintBox.update(delta, status.hint === null ? [] : [status.hint]);
    report({ ...status, hint: hintBox.hint });
  }

  /** One frame on the street. */
  function frameOnStreet(delta) {
    const controls = input.read();
    rig.steer(delta, controls);
    const visit = street.update(delta, controls);
    draw();
    reportStreet(delta);
    // This may start the house at once.
    if (visit) onVisit(visit);
  }

  function frame(time) {
    const delta = lastTime === null ? 0 : Math.min((time - lastTime) / 1000, MAX_FRAME_SECONDS);
    lastTime = time;
    if (onStreet) {
      frameOnStreet(delta);
      return;
    }
    const wasCaught = caughtTime !== null;
    const controls = wasCaught ? NO_CONTROLS : readControls();
    rig.steer(delta, controls);
    if (kickOut.active) {
      const isEager = controls.right !== 0 || controls.forward !== 0 || controls.jump || controls.interact;
      if (kickOut.update(delta, isEager)) {
        homeowners.reset({ mode });
        startMusic();
      }
    } else {
      play(delta, controls, wasCaught);
    }
    const isOut = useFrontDoor();
    showStoreys();
    house.animate(delta);
    diamonds.animate(delta);
    squeakyTiles.animate(delta);
    robots.animate(delta);
    rig.update(delta, player.position, house.fadeable);
    draw();
    reportStatus(delta);
    if (caughtTime >= CAUGHT_SECONDS) throwOut();
    else if (isOut && caughtTime === null) onEscape(runResult());
  }

  /** Move the player and everybody else for one frame. */
  function play(delta, controls, wasCaught) {
    if (controls.interact) interactions.current({ outdoors })?.run?.();
    if (!player.hidden) {
      player.update(delta, controls, rig.yaw, outdoors ? house.outdoorSolids : house.solids);
      if (!outdoors) squeakyTiles.step(player.position);
      if (!wasCaught && !outdoors) {
        diamonds.collectNear(player.position);
        house.lock?.collectNear(player.position);
      }
    }
    if (!wasCaught && !outdoors) robots.update(delta, player, homeowners.positions);
    noise.update(delta, player.position);
    if (wasCaught) {
      caughtTime += delta;
      homeowners.pointAt(delta, player.position);
    } else {
      playedSeconds += delta;
      if (!outdoors) elapsed += delta;
      if (!outdoors) searchHelp.update(delta, { missing: diamonds.missing, hidden: player.hidden });
      if (isTutorial() && !loot) {
        tutorial.update({
          player,
          yaw: rig.yaw,
          diamondsFound: diamonds.found,
          messesMade: house.messes.filter(({ used }) => used).length,
        });
      }
      if (outdoors) {
        setMusicTension(0);
      } else if (homeowners.update(delta, player, noise)) {
        caughtTime = 0;
        loot = getLoot(mode, diamonds.found, diamonds.total);
        // Do not wait for the hint that is there now.
        hintBox.clear();
        // Makes room for the trombone.
        stopMusic();
        playSound('caught');
      } else {
        setMusicTension(homeowners.getTension(player));
      }
    }
  }

  function run() {
    input.setEnabled(true);
    // Time that passed while the game stood still does not count.
    lastTime = null;
    renderer.setAnimationLoop(frame);
  }

  return {
    /**
     * Start a house from src/levels.js from the beginning. `look` comes from
     * src/wardrobe.js, and `twist` from src/challenge.js, or null for a normal try.
     */
    start(layout, { mode: nextMode, look, twist = null }) {
      // Trying the same house again only needs the reset below.
      if (layout !== currentLayout) loadLevel(layout);
      onStreet = false;
      // The street may have told something else since the last try in this house.
      lastStatus = '';
      scene.add(player.object);
      mode = nextMode;
      without = twist;
      loot = null;
      playedSeconds = 0;
      hintBox.clear();
      kickOut.reset();
      prepareTry();
      lighting.setNight(house.isNight);
      homeowners.reset({ mode });
      player.setLook(look);
      player.spawn(house.yardSpawn);
      reportStatus();
      run();
    },
    /** Go to the street. `place` is for start() in src/street-game.js. */
    startStreet({ look, ...place }) {
      street ??= createStreetGame({ player, rig, levels: LEVELS, myLevels: MY_HOUSE_FRONTS });
      unloadLevel();
      onStreet = true;
      lastStatus = '';
      player.setLook(look);
      street.start({ ...place, carColor: look.car });
      setMusicTension(0);
      hintBox.clear();
      reportStreet();
      run();
    },
    /** Change the clothes and the colour of the car on the street, also while it is stopped. */
    setLook(look) {
      player.setLook(look);
      street?.setCarColor(look.car);
      draw();
    },
    /** Change the mode, also in the middle of a try. */
    setMode(nextMode) {
      mode = nextMode;
      homeowners?.setMode(mode);
    },
    /** Close the hint that is shown now. */
    dismissHint: hintBox.dismiss,
    /** Begin the hints again, after resetSeenHints() in src/hints.js. */
    resetHints() {
      hintBox.clear();
      tutorial.reset();
      street?.resetHints();
    },
    /** Continue after stop(), exactly where the game was. */
    resume: run,
    /** Do what the current prompt says, like pressing E. */
    interact: input.tapInteract,
    /** Freeze the game. The last picture stays on screen. */
    stop() {
      input.setEnabled(false);
      renderer.setAnimationLoop(null);
    },
  };
}
