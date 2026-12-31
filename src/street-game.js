// Playing on the street: walking, getting into the car, driving to a house and going
// in through its gate. src/game.js draws it in place of a house.

import * as THREE from 'three';
import { playSound } from './audio.js';
import { createArrow } from './blocks.js';
import { createCar } from './car.js';
import { createLighting } from './lighting.js';
import { getPushDirection } from './physics.js';
import { buildStreet } from './street.js';

// From the middle of the player. The nearest one counts.
const REACH = { car: 1.6, gate: 1.2 };
// The player can only get out of a car that has almost stopped.
const GET_OUT_SPEED = 2;
// Beside the car, on the side of the houses.
const GET_OUT_GAP = 0.5;
// Where the player starts, seen from the gate.
const START = { x: -3.2, z: 1.4 };
// The camera sees more of the street from the car.
const CAMERA_DISTANCE = { walking: 7.5, driving: 12 };
// The area with shadows moves with the player in steps, so that they do not shimmer.
const SHADOWS = { step: 8, reach: 32, minZ: -10, maxZ: 16, height: 7.6 };
const CAMERA_HINT_SECONDS = 4;
const ARROW_HEIGHT = { car: 2, gate: 1.4 };

const NOWHERE = { x: 0, z: 0 };

/** `player` and `rig` are shared with the houses. `levels` are those of src/levels.js. */
export function createStreetGame({ player, rig, levels }) {
  const scene = new THREE.Scene();
  const lighting = createLighting(scene);
  const street = buildStreet(levels);
  const car = createCar(street.driveArea);
  const arrow = createArrow(0x58d64a);
  scene.add(street.group, car.object, arrow);
  const walkSolids = [...street.solids, car.solid];

  let unlockedLevel = 1;
  let driving = false;
  let time = 0;
  let seconds = 0;
  let shadowPlace = null;
  // What the player has done since the page was opened, for the hints.
  const done = { drive: false, park: false, visit: false };

  function getIn() {
    driving = true;
    done.drive = true;
    rig.glideTo(CAMERA_DISTANCE.driving);
    playSound('carDoor');
  }

  function getOut() {
    driving = false;
    done.park = true;
    car.park({ x: car.position.x, z: car.position.z, turn: car.heading });
    player.spawn({ x: car.position.x, z: car.solid.box.min.z - GET_OUT_GAP });
    rig.glideTo(CAMERA_DISTANCE.walking);
    playSound('carDoor');
  }

  /** What E does here, as in src/interactions.js. `level` is the house at a gate. */
  function getAction() {
    if (driving) return car.speed < GET_OUT_SPEED ? { key: 'getOut', run: getOut } : null;
    const { position } = player;
    const carDistance = car.solid.box.distanceToPoint(position);
    let best = carDistance < REACH.car ? { key: 'getIn', run: getIn } : null;
    let bestDistance = best ? carDistance : Infinity;
    street.plots.forEach(({ gate }, index) => {
      const distance = gate.distanceToPoint(position);
      if (distance >= Math.min(bestDistance, REACH.gate)) return;
      bestDistance = distance;
      const level = index + 1;
      best = level <= unlockedLevel
        ? { key: 'visitHouse', level, run: () => { done.visit = true; } }
        : { key: 'visitLocked', level, run: null };
    });
    return best;
  }

  /** The message at a locked gate is enough to read on its own. */
  function getHint(action) {
    if (action?.key === 'visitLocked') return null;
    if (!done.drive) return 'hint-car';
    if (driving) return done.park ? null : 'hint-drive';
    return done.visit ? null : 'hint-visit';
  }

  /** Point at the car first, and then at the gate that the player can use. */
  function placeArrow(action) {
    const gate = action?.key === 'visitHouse' ? street.plots[action.level - 1].gate : null;
    arrow.visible = !driving && (gate !== null || !done.drive);
    if (!arrow.visible) return;
    const x = gate ? (gate.min.x + gate.max.x) / 2 : car.position.x;
    const y = gate ? ARROW_HEIGHT.gate : ARROW_HEIGHT.car;
    arrow.position.set(x, y + Math.abs(Math.sin(time * 4)) * 0.3, gate ? 0 : car.position.z);
    arrow.rotation.y = time * 2;
  }

  function placeShadows() {
    const place = Math.round((driving ? car : player).position.x / SHADOWS.step) * SHADOWS.step;
    if (place === shadowPlace) return;
    shadowPlace = place;
    const { reach, minZ, maxZ, height } = SHADOWS;
    lighting.fitShadows({ minX: place - reach, maxX: place + reach, minZ, maxZ }, height);
  }

  return {
    scene,

    /** Stand beside the car in front of the house `level`. */
    start({ level, unlockedLevel: unlocked }) {
      unlockedLevel = unlocked;
      street.setUnlocked(unlocked);
      const { bay } = street.plots[level - 1];
      driving = false;
      seconds = 0;
      car.park(bay);
      scene.add(player.object);
      player.spawn({ x: bay.x + START.x, z: START.z });
      rig.reset();
    },

    /** Returns the number of the house that the player goes to, or null. */
    update(delta, controls) {
      time += delta;
      seconds += delta;
      const action = controls.interact ? getAction() : null;
      action?.run?.();
      if (driving) {
        // The press that opens the door does not drive yet.
        car.update(delta, action ? NOWHERE : getPushDirection(controls, rig.yaw));
        player.ride(delta, car.seat, car.heading);
      } else {
        player.update(delta, controls, rig.yaw, walkSolids);
      }
      rig.update(delta, player.position, street.fadeable);
      placeArrow(getAction());
      placeShadows();
      return action?.key === 'visitHouse' ? action.level : null;
    },

    getStatus() {
      const action = getAction();
      return {
        prompt: action && { key: action.key, enabled: action.run !== null },
        hint: getHint(action),
        driving,
        cameraHint: !rig.used && seconds < CAMERA_HINT_SECONDS,
        curtain: false,
      };
    },
  };
}
