// The small turning picture of the player in the outfits dialog.

import * as THREE from 'three';
import { createPlayerModel } from './player.js';

const MAX_FRAME_SECONDS = 0.05;
const TURN_SPEED = 0.9;
// Turned a little to the side, so that both the face and the clothes show.
const START_ANGLE = 0.5;
const CAMERA_POSITION = [0, 1.5, 5.2];
// The middle of the player, with room for a tall hat.
const CAMERA_TARGET = [0, 1.08, 0];

/**
 * Create the picture inside `container`. Throws if the browser has no WebGL.
 * Players who have asked for less motion get a still picture.
 */
export function createWardrobeScene(container) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  container.append(renderer.domElement);

  const scene = new THREE.Scene();
  const sun = new THREE.DirectionalLight(0xffffff, 2.2);
  sun.position.set(2, 4, 5);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xb9c8ff, 2), sun);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.5, 20);
  camera.position.set(...CAMERA_POSITION);
  camera.lookAt(...CAMERA_TARGET);
  const model = createPlayerModel(() => {});
  scene.add(model.root);

  const stillPicture = window.matchMedia('(prefers-reduced-motion: reduce)');
  let lastTime = null;
  let running = false;

  function draw(delta) {
    model.root.rotation.y += TURN_SPEED * delta;
    model.animate(delta, 0);
    renderer.render(scene, camera);
  }

  function frame(time) {
    const delta = lastTime === null ? 0 : Math.min((time - lastTime) / 1000, MAX_FRAME_SECONDS);
    lastTime = time;
    draw(delta);
  }

  function applyMotion() {
    lastTime = null;
    renderer.setAnimationLoop(running && !stillPicture.matches ? frame : null);
  }

  new ResizeObserver(() => {
    const { clientWidth, clientHeight } = container;
    // The container has no size while the dialog is closed.
    if (clientWidth === 0 || clientHeight === 0) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(clientWidth, clientHeight);
    camera.aspect = clientWidth / clientHeight;
    camera.updateProjectionMatrix();
    draw(0);
  }).observe(container);
  stillPicture.addEventListener('change', applyMotion);

  return {
    setLook(look) {
      model.setLook(look);
      draw(0);
    },
    start() {
      running = true;
      model.root.rotation.y = START_ANGLE;
      applyMotion();
    },
    stop() {
      running = false;
      applyMotion();
    },
  };
}
