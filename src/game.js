// The 3D game: owns the renderer, the scene and the frame loop.

import * as THREE from 'three';
import { createCameraRig } from './camera.js';
import { createDiamonds } from './diamonds.js';
import { TEST_HOUSE, buildHouse } from './house.js';
import { createInput } from './input.js';
import { createInteractions } from './interactions.js';
import { createPlayer } from './player.js';

const SKY = 0x8fdcff;
// After a pause, such as a hidden tab, continue with a normal-sized step.
const MAX_FRAME_SECONDS = 0.05;

function addLights(scene) {
  scene.add(new THREE.HemisphereLight(0xffffff, 0xffe2b8, 2));

  const sun = new THREE.DirectionalLight(0xfff4d6, 2);
  sun.position.set(7, 16, 9);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 45 });
  scene.add(sun);
}

/**
 * Create the game inside `container`. Throws if the browser has no WebGL.
 * `onStatus` gets { diamondsFound, diamondsTotal, prompt } when any of them
 * changes. `onEscape` is called when the player leaves with all the diamonds.
 */
export function createGame(container, { onStatus, onEscape }) {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.shadowMap.enabled = true;
  const canvas = renderer.domElement;
  container.prepend(canvas);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(SKY);
  addLights(scene);

  const house = buildHouse(TEST_HOUSE);
  const player = createPlayer();
  const diamonds = createDiamonds(house.diamondSpots);
  scene.add(house.group, player.object, diamonds.group);
  const interactions = createInteractions({ house, player, diamonds, onEscape });

  const input = createInput();
  const rig = createCameraRig(canvas);
  let lastTime = null;
  let lastStatus = '';

  function resize() {
    const { clientWidth, clientHeight } = container;
    // The container has no size while the menu is showing.
    if (clientWidth === 0 || clientHeight === 0) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(clientWidth, clientHeight);
    rig.resize(clientWidth, clientHeight);
    // Resizing clears the canvas, also while the game is paused.
    renderer.render(scene, rig.camera);
  }
  new ResizeObserver(resize).observe(container);

  function reportStatus() {
    const action = interactions.current();
    const status = {
      diamondsFound: diamonds.found,
      diamondsTotal: diamonds.total,
      prompt: action && { key: action.key, enabled: action.run !== null },
    };
    const serialized = JSON.stringify(status);
    if (serialized === lastStatus) return;
    lastStatus = serialized;
    onStatus(status);
  }

  function frame(time) {
    const delta = lastTime === null ? 0 : Math.min((time - lastTime) / 1000, MAX_FRAME_SECONDS);
    lastTime = time;
    const controls = input.read();
    if (controls.interact) interactions.current()?.run?.();
    if (!player.hidden) {
      player.update(delta, controls, rig.yaw, house.solids);
      diamonds.collectNear(player.position);
    }
    house.exit.setOpen(diamonds.allFound);
    house.animate(delta);
    diamonds.animate(delta);
    rig.update(delta, player.position, house.solids);
    renderer.render(scene, rig.camera);
    reportStatus();
  }

  return {
    /** Start the level from the beginning. */
    start() {
      house.reset();
      diamonds.reset();
      interactions.reset();
      player.spawn(house.spawn);
      rig.reset();
      input.setEnabled(true);
      lastTime = null;
      reportStatus();
      renderer.setAnimationLoop(frame);
    },
    /** Do what the current prompt says, like pressing E. */
    interact: input.tapInteract,
    /** Freeze the game. The last picture stays on screen. */
    stop() {
      input.setEnabled(false);
      renderer.setAnimationLoop(null);
    },
  };
}
