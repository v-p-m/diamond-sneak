// The small turning picture of the player, or of the car, in the dialog of the wardrobe and the paint pots.

import * as THREE from 'three';
import { CAR_SIZE, createCarModel } from './car.js';
import { createPlayerModel } from './player.js';

const MAX_FRAME_SECONDS = 0.05;
const TURN_SPEED = 0.9;
// Turned a little to the side, so that both the face and the clothes show.
const START_ANGLE = 0.5;
const CAMERA_POSITION = [0, 1.5, 5.2];
// The middle of the player, with room for a tall hat.
const CAMERA_TARGET = [0, 1.08, 0];
const FIELD_OF_VIEW = 30;
// How much of the width of the picture the turning car takes, and its largest scale.
const CAR_SHARE = 0.86;
const MAX_CAR_SCALE = 0.7;
// Shows more of the car from above.
const CAR_TILT = 0.3;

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
  const camera = new THREE.PerspectiveCamera(FIELD_OF_VIEW, 1, 0.5, 20);
  camera.position.set(...CAMERA_POSITION);
  camera.lookAt(...CAMERA_TARGET);
  const model = createPlayerModel(() => {});
  const car = createCarModel();
  // The tilt stays the same while the car turns.
  const stand = new THREE.Group();
  stand.rotation.x = CAR_TILT;
  stand.position.y = 0.85;
  stand.visible = false;
  stand.add(car.object);
  scene.add(model.root, stand);

  const stillPicture = window.matchMedia('(prefers-reduced-motion: reduce)');
  let lastTime = null;
  let running = false;

  function draw(delta) {
    model.root.rotation.y += TURN_SPEED * delta;
    car.object.rotation.y = model.root.rotation.y;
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
    const distance = CAMERA_POSITION[2];
    const seen = 2 * distance * Math.tan(THREE.MathUtils.degToRad(FIELD_OF_VIEW / 2)) * camera.aspect;
    const size = Math.hypot(CAR_SIZE.length, CAR_SIZE.width);
    stand.scale.setScalar(Math.min((seen * CAR_SHARE) / size, MAX_CAR_SCALE));
    draw(0);
  }).observe(container);
  stillPicture.addEventListener('change', applyMotion);

  return {
    /** Shows the car when `kind`, from src/wardrobe.js, is 'car'. */
    setLook(look, kind) {
      model.setLook(look);
      car.setColor(look.car);
      stand.visible = kind === 'car';
      model.root.visible = !stand.visible;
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
