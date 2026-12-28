// The 3D game: owns the renderer, the scene and the frame loop.

import * as THREE from 'three';
import { createCameraRig } from './camera.js';
import { TEST_HOUSE, buildHouse } from './house.js';
import { createInput } from './input.js';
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

/** Create the game inside `container`. Throws if the browser has no WebGL. */
export function createGame(container) {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.shadowMap.enabled = true;
  const canvas = renderer.domElement;
  container.prepend(canvas);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(SKY);
  addLights(scene);

  const house = buildHouse(TEST_HOUSE);
  const player = createPlayer();
  scene.add(house.group, player.object);

  const input = createInput();
  const rig = createCameraRig(canvas);
  let lastTime = null;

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

  function frame(time) {
    const delta = lastTime === null ? 0 : Math.min((time - lastTime) / 1000, MAX_FRAME_SECONDS);
    lastTime = time;
    player.update(delta, input.read(), rig.yaw, house.solids);
    rig.update(delta, player.position, house.solids);
    renderer.render(scene, rig.camera);
  }

  return {
    /** Start the level from the beginning. */
    start() {
      player.spawn(house.spawn);
      rig.reset();
      input.setEnabled(true);
      lastTime = null;
      renderer.setAnimationLoop(frame);
    },
    /** Freeze the game. The last picture stays on screen. */
    stop() {
      input.setEnabled(false);
      renderer.setAnimationLoop(null);
    },
  };
}
