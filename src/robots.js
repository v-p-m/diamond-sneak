// Robot vacuums. They drive round the house and do not see anything, but they
// beep loudly when they bump into the player. The player can jump over them.

import * as THREE from 'three';
import { playSound } from './audio.js';
import { addBlock, mergeBlocks } from './blocks.js';

const RADIUS = 0.36;
const HEIGHT = 0.2;
const PLAYER_RADIUS = 0.3;
const TURN_SPEED = 2.6;
// Let a homeowner walk past.
const WAIT_DISTANCE = 1;

// As loud as a squeaky floor tile, and long enough for the ring to grow.
const NOISE_RADIUS = 5;
const NOISE_SECONDS = 0.4;
const BEEP_SECONDS = 1.1;
const CALM = 0x3ddc84;
const ALARMED = 0xff7a1a;

function addDisc(parent, color, radius, height, y) {
  const disc = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, height, 20),
    new THREE.MeshLambertMaterial({ color }),
  );
  disc.position.y = y;
  disc.castShadow = true;
  disc.receiveShadow = true;
  parent.add(disc);
}

/** Drives towards +z, with two round eyes in front. */
function createModel() {
  const body = new THREE.Group();
  addDisc(body, 0x3b4a6b, RADIUS, 0.08, 0.07);
  addDisc(body, 0xf4f7ff, RADIUS - 0.02, 0.1, 0.15);
  for (const side of [-1, 1]) {
    addBlock(body, 0xffffff, [0.14, 0.13, 0.06], [side * 0.11, 0.24, 0.24]);
    addBlock(body, 0x23324d, [0.06, 0.08, 0.02], [side * 0.11, 0.24, 0.28]);
  }
  mergeBlocks(body);
  const lamp = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.13, 0.06, 14),
    new THREE.MeshLambertMaterial({ color: CALM, emissive: CALM }),
  );
  lamp.position.set(0, HEIGHT + 0.02, -0.06);
  body.add(lamp);
  return { body, lamp };
}

const shortestTurn = (turn) => Math.atan2(Math.sin(turn), Math.cos(turn));

function createRobot({ speed, route }, noise) {
  const { body, lamp } = createModel();
  const { position, rotation } = body;
  let nextIndex = 1;
  // 1 follows the route, and -1 goes the other way.
  let direction = 1;
  let beepTime = 0;
  let touching = false;
  let time = 0;

  const headingToNext = () =>
    Math.atan2(route[nextIndex].x - position.x, route[nextIndex].z - position.z);
  const advance = () => {
    nextIndex = (nextIndex + direction + route.length) % route.length;
  };

  function drive(delta) {
    const turn = shortestTurn(headingToNext() - rotation.y);
    if (Math.abs(turn) > 0.01) {
      // Turn on the spot, like a real one.
      rotation.y += THREE.MathUtils.clamp(turn, -TURN_SPEED * delta, TURN_SPEED * delta);
      return;
    }
    const { x, z } = route[nextIndex];
    const distance = Math.hypot(x - position.x, z - position.z);
    const step = Math.min(speed * delta, distance);
    if (distance > 0) {
      position.x += ((x - position.x) / distance) * step;
      position.z += ((z - position.z) / distance) * step;
    }
    if (distance - step < 0.01) advance();
  }

  function bump() {
    beepTime = BEEP_SECONDS;
    // Then go back to where it came from, instead of pushing the player.
    direction = -direction;
    advance();
    playSound('robotBeep');
    noise.make(NOISE_RADIUS, NOISE_SECONDS);
  }

  return {
    body,

    reset() {
      nextIndex = 1;
      direction = 1;
      beepTime = 0;
      touching = false;
      position.set(route[0].x, 0, route[0].z);
      rotation.y = headingToNext();
    },

    update(delta, player, homeownerPositions) {
      const wasTouching = touching;
      touching =
        !player.hidden &&
        player.position.y < HEIGHT &&
        Math.hypot(player.position.x - position.x, player.position.z - position.z) <
          RADIUS + PLAYER_RADIUS;
      if (touching && !wasTouching && beepTime === 0) bump();

      if (beepTime > 0) {
        beepTime = Math.max(beepTime - delta, 0);
        return;
      }
      const isInTheWay = homeownerPositions.some(
        ({ x, z }) => Math.hypot(x - position.x, z - position.z) < WAIT_DISTANCE,
      );
      if (!isInTheWay) drive(delta);
    },

    animate(delta) {
      time += delta;
      const beeping = beepTime > 0;
      lamp.material.color.set(beeping ? ALARMED : CALM);
      lamp.material.emissive.copy(lamp.material.color).multiplyScalar(0.6 + Math.sin(time * 5) * 0.2);
      // Shake while beeping.
      body.position.y = beeping ? Math.abs(Math.sin(beepTime * 22)) * 0.06 : 0;
    },
  };
}

/** `robots` comes from src/levels.js, and `noise` from src/noise.js. */
export function createRobots(robots, noise) {
  const group = new THREE.Group();
  const models = robots.map((robot) => createRobot(robot, noise));
  models.forEach(({ body }) => group.add(body));

  return {
    group,
    reset() {
      models.forEach((robot) => robot.reset());
    },
    update(delta, player, homeownerPositions) {
      models.forEach((robot) => robot.update(delta, player, homeownerPositions));
    },
    animate(delta) {
      models.forEach((robot) => robot.animate(delta));
    },
  };
}
