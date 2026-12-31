// The living picture behind the main menu: the first house and its yard. The
// homeowner walks round the house, and the player stays one corner ahead and
// peeks back. The camera circles with them, so both stay in the picture.

import * as THREE from 'three';
import { createHomeownerModel } from './ai.js';
import { createDiamonds } from './diamonds.js';
import { createFader } from './fading.js';
import { buildHouse } from './house.js';
import { LEVELS } from './levels.js';
import { createLighting } from './lighting.js';
import { createPlayerModel } from './player.js';

const MAX_FRAME_SECONDS = 0.05;
// A background does not need every pixel of a sharp screen.
const MAX_PIXEL_RATIO = 1.5;

const HOMEOWNER_SPEED = 0.95;
const PLAYER_SPEED = 2.7;
const TURN_RATE = 7;
// The player runs on when the homeowner is this close to the corner.
const RUN_DISTANCE = 8.5;
// How far from the wall the characters walk. There are bushes at the front.
const WALL_GAP = 0.7;
const FRONT_GAP = 2;
// Peeking out for a moment, and hiding again.
const PEEK_SECONDS = 3.6;

const CAMERA_DISTANCE = 19;
const CAMERA_HEIGHT = 9;
// Look at a place on the near side of the house, where the characters are.
const CAMERA_TARGET_DISTANCE = 3;
const CAMERA_FOLLOW_RATE = 0.4;
// Tall phone screens see less to the sides, so they get a wider lens.
const FOV = { wide: 48, tall: 62 };

const BIG_DIAMOND_SCALE = 3;

const flat = (x, z) => new THREE.Vector3(x, 0, z);
const headingOf = ({ x, z }) => Math.atan2(x, z);
const shortestTurn = (turn) => Math.atan2(Math.sin(turn), Math.cos(turn));

/**
 * The four sides of the house in walking order, starting with the front. Each
 * one has its walking direction `along`, the direction `out` of the wall, the
 * corner of the house at its end, and the point where a walker turns there.
 */
function planSides({ minX, maxX, minZ, maxZ }) {
  const sides = [
    { along: flat(1, 0), out: flat(0, 1), gap: FRONT_GAP, corner: flat(maxX, maxZ) },
    { along: flat(0, -1), out: flat(1, 0), gap: WALL_GAP, corner: flat(maxX, minZ) },
    { along: flat(-1, 0), out: flat(0, -1), gap: WALL_GAP, corner: flat(minX, minZ) },
    { along: flat(0, 1), out: flat(-1, 0), gap: WALL_GAP, corner: flat(minX, maxZ) },
  ];
  sides.forEach((side, index) => {
    const next = sides[(index + 1) % sides.length];
    side.turnPoint = side.corner
      .clone()
      .addScaledVector(side.out, side.gap)
      .addScaledVector(next.out, next.gap);
  });
  return sides;
}

/** Move towards a point. Returns true on arrival. */
function walkTowards(position, target, step) {
  const distance = position.distanceTo(target);
  position.lerp(target, distance > step ? step / distance : 1);
  return distance <= step;
}

function turnTowards(object, heading, delta) {
  object.rotation.y += shortestTurn(heading - object.rotation.y) * (1 - Math.exp(-TURN_RATE * delta));
}

function createWalkingHomeowner(sides) {
  const model = createHomeownerModel(LEVELS[0].homeowner, () => {});
  const { root, head } = model;
  let side = 0;
  let time = 0;
  root.position.copy(sides[0].turnPoint).addScaledVector(sides[0].along, -13.5);
  root.rotation.y = headingOf(sides[0].along);

  return {
    object: root,
    /** The side of the house where the homeowner is, and how much of it is left. */
    get side() {
      return side;
    },
    get distanceLeft() {
      return root.position.distanceTo(sides[side].turnPoint);
    },
    update(delta) {
      time += delta;
      if (walkTowards(root.position, sides[side].turnPoint, HOMEOWNER_SPEED * delta)) {
        side = (side + 1) % sides.length;
      }
      turnTowards(root, headingOf(sides[side].along), delta);
      model.animate(delta, HOMEOWNER_SPEED);
      // Looks around on the way, but never finds anybody.
      head.rotation.y = Math.sin(time * 0.8) * 0.55;
    },
  };
}

function createPeekingPlayer(sides) {
  const model = createPlayerModel(() => {});
  const { root } = model;
  // The player hides behind the corner at the end of this side.
  let side = 0;
  let route = [];
  let peekTime = 0;

  /** The place behind the corner. `peek` goes from 0, hidden, to 1, in sight. */
  function placeAtCorner(peek) {
    const next = sides[(side + 1) % sides.length];
    return sides[side].corner
      .clone()
      .addScaledVector(next.out, 0.5)
      .addScaledVector(next.along, 0.6 - peek * 0.85);
  }

  function runToNextCorner() {
    side = (side + 1) % sides.length;
    const { along, out, gap, corner, turnPoint } = sides[side];
    const previous = sides[(side + sides.length - 1) % sides.length];
    // Step away from the wall, along it, and round the next corner.
    const start = previous.corner.clone().addScaledVector(out, gap).addScaledVector(along, 1.4);
    route = [start, corner.clone().addScaledVector(out, gap), turnPoint, placeAtCorner(0)];
    peekTime = 0;
  }

  root.position.copy(placeAtCorner(1));
  root.rotation.y = headingOf(sides[0].along) + Math.PI;
  // Start in the middle of a peek.
  peekTime = PEEK_SECONDS / 2;

  return {
    object: root,
    setLook: model.setLook,
    update(delta, homeowner) {
      if (route.length === 0 && homeowner.side === side && homeowner.distanceLeft < RUN_DISTANCE) {
        runToNextCorner();
      }
      let speed = 0;
      if (route.length > 0) {
        const heading = headingOf(route[0].clone().sub(root.position));
        if (walkTowards(root.position, route[0], PLAYER_SPEED * delta)) route.shift();
        else turnTowards(root, heading, delta);
        speed = PLAYER_SPEED;
      } else {
        peekTime += delta;
        // Slowly out, a good look, and quickly back.
        const wave = 0.5 - Math.cos((peekTime / PEEK_SECONDS) * Math.PI * 2) / 2;
        const peek = THREE.MathUtils.smoothstep(wave, 0.05, 0.6);
        root.position.copy(placeAtCorner(peek));
        const next = sides[(side + 1) % sides.length];
        // Look back along the wall, towards the homeowner.
        const gaze = next.along.clone().multiplyScalar(-1).addScaledVector(sides[side].along, -peek);
        turnTowards(root, headingOf(gaze.addScaledVector(next.out, 0.3)), delta);
      }
      model.animate(delta, speed, { sneaking: true });
    },
  };
}

/** Big diamonds in two opposite corners of the yard, so one is always in view. */
function createBigDiamonds({ minX, maxX, minZ, maxZ }) {
  const spots = [
    { x: maxX - 2.4, z: maxZ - 1.5 },
    { x: minX + 1.6, z: minZ + 1.6 },
  ];
  const diamonds = createDiamonds(
    spots.map(({ x, z }) => ({ x: x / BIG_DIAMOND_SCALE, z: z / BIG_DIAMOND_SCALE })),
  );
  diamonds.group.scale.setScalar(BIG_DIAMOND_SCALE);
  return diamonds;
}

/**
 * Create the picture inside `container`. Throws if the browser has no WebGL.
 * Players who have asked for less motion get a still picture.
 */
export function createMenuScene(container) {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  container.append(renderer.domElement);

  const scene = new THREE.Scene();
  const lighting = createLighting(scene);
  const camera = new THREE.PerspectiveCamera(FOV.wide, 1, 0.5, 200);
  const layout = LEVELS[0];
  const house = buildHouse(layout);
  house.reset();
  lighting.fitShadows(house.yardArea);
  const diamonds = createDiamonds(house.diamondSpots);
  const bigDiamonds = createBigDiamonds(house.yardArea);

  const sides = planSides(house.area);
  const homeowner = createWalkingHomeowner(sides);
  const player = createPeekingPlayer(sides);
  scene.add(house.group, diamonds.group, bigDiamonds.group, homeowner.object, player.object);

  const stillPicture = window.matchMedia('(prefers-reduced-motion: reduce)');
  const fader = createFader(camera, 2);
  const characters = [homeowner.object.position, player.object.position];
  const middle = new THREE.Vector3();
  // One character on each side of the menu.
  const cameraGoal = () => headingOf(middle.addVectors(...characters));
  let cameraAngle = cameraGoal();
  let lastTime = null;
  let running = false;

  function update(delta) {
    homeowner.update(delta);
    player.update(delta, homeowner);
    diamonds.animate(delta);
    bigDiamonds.animate(delta);
    cameraAngle +=
      shortestTurn(cameraGoal() - cameraAngle) * (1 - Math.exp(-CAMERA_FOLLOW_RATE * delta));
    camera.position.set(
      Math.sin(cameraAngle) * CAMERA_DISTANCE,
      CAMERA_HEIGHT,
      Math.cos(cameraAngle) * CAMERA_DISTANCE,
    );
    camera.lookAt(
      Math.sin(cameraAngle) * CAMERA_TARGET_DISTANCE,
      0,
      Math.cos(cameraAngle) * CAMERA_TARGET_DISTANCE,
    );
    fader.update(delta, characters, house.trees);
  }

  function frame(time) {
    const delta = lastTime === null ? 0 : Math.min((time - lastTime) / 1000, MAX_FRAME_SECONDS);
    lastTime = time;
    update(delta);
    renderer.render(scene, camera);
  }

  function resize() {
    const { clientWidth, clientHeight } = container;
    // The container has no size while a house is being played.
    if (clientWidth === 0 || clientHeight === 0) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO));
    renderer.setSize(clientWidth, clientHeight);
    camera.aspect = clientWidth / clientHeight;
    camera.fov = camera.aspect < 1 ? FOV.tall : FOV.wide;
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  }

  function applyMotion() {
    lastTime = null;
    renderer.setAnimationLoop(running && !stillPicture.matches ? frame : null);
  }

  update(0);
  new ResizeObserver(resize).observe(container);
  stillPicture.addEventListener('change', applyMotion);

  return {
    setLook(look) {
      player.setLook(look);
      // Nobody sees a stopped picture. It gets the look again when it starts.
      if (running) renderer.render(scene, camera);
    },
    start() {
      running = true;
      applyMotion();
    },
    stop() {
      running = false;
      applyMotion();
    },
  };
}
