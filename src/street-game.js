// Playing on the street: walking, getting into the car, driving to a house and going
// in through its gate. A gate that has just opened is celebrated first, and arrows show
// the way to the next house. src/game.js draws it in place of a house.

import * as THREE from 'three';
import { playSound } from './audio.js';
import { createArrow } from './blocks.js';
import { createCar } from './car.js';
import { createConfetti } from './confetti.js';
import { createLighting } from './lighting.js';
import { getPushDirection } from './physics.js';
import { buildStreet, PLOT_WIDTH } from './street.js';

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
// Stands out from the grass, the road and the car.
const ARROW_COLOR = 0xff8a1f;
// Floats over the car, and points along the street.
const GUIDE = { height: 2.7, scale: 2.2 };
// Behind the fence, on the way to the house.
const INSIDE_Z = -0.15;
// Moments of the celebration in seconds: the camera has reached the gate, the gate is
// open, the camera turns back, and the player can go.
const PARTY = { arrive: 0.9, open: 1.8, leave: 3.4, end: 4.2 };

const NOWHERE = { x: 0, z: 0 };
const STAND_STILL = { right: 0, forward: 0, sneak: false, jump: false, interact: false };
const { smoothstep } = THREE.MathUtils;

/** An arrow that points towards +z. */
function createGuide(color) {
  const arrow = createArrow(color);
  arrow.rotation.x = -Math.PI / 2;
  arrow.scale.setScalar(GUIDE.scale);
  const guide = new THREE.Group();
  guide.add(arrow);
  return guide;
}

/** `player` and `rig` are shared with the houses. `levels` are those of src/levels.js. */
export function createStreetGame({ player, rig, levels }) {
  const scene = new THREE.Scene();
  const lighting = createLighting(scene);
  const street = buildStreet(levels);
  const car = createCar(street.driveArea);
  const arrow = createArrow(ARROW_COLOR);
  const guide = createGuide(ARROW_COLOR);
  const confetti = createConfetti();
  arrow.name = 'arrow';
  guide.name = 'guide';
  scene.add(street.group, car.object, arrow, guide, confetti.object);
  let walkSolids = [];

  let unlockedLevel = 1;
  // The house to finish next, or null when all are finished.
  let goal = null;
  // Whether its gate has opened on this visit.
  let isNewGoal = false;
  // Seconds since the start of the celebration, or null.
  let partyTime = null;
  const focus = new THREE.Vector3();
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

  const getGateX = (level) => street.plots[level - 1].bay.x;
  const isAtGoal = () => goal !== null && Math.abs(player.position.x - getGateX(goal)) < PLOT_WIDTH / 2;

  /** What E does here, as in src/interactions.js. `level` is the house at a gate. */
  function getAction() {
    if (partyTime !== null) return null;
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

  /** Show how the gate of the next house opens. `isEager` wants to go on. */
  function celebrate(delta, isEager) {
    const plot = street.plots[goal - 1];
    const before = partyTime;
    partyTime += delta;
    if (isEager && partyTime > PARTY.open) partyTime = Math.max(partyTime, PARTY.leave);
    if (before < PARTY.arrive && partyTime >= PARTY.arrive) {
      playSound('gateOpen');
      confetti.start({ x: plot.bay.x, y: 0.8, z: 0 });
    }
    plot.setOpen(smoothstep(partyTime, PARTY.arrive, PARTY.open));
    const share = smoothstep(partyTime, 0, PARTY.arrive) - smoothstep(partyTime, PARTY.leave, PARTY.end);
    focus.set(plot.bay.x, 0, 0).sub(player.position).multiplyScalar(share).add(player.position);
    if (partyTime >= PARTY.end) partyTime = null;
  }

  /** The message at a locked gate is enough to read on its own. */
  function getHint(action) {
    if (partyTime !== null) return 'hint-next';
    if (action?.key === 'visitLocked') return null;
    if (!driving && isAtGoal()) return done.visit ? null : 'hint-visit';
    if (!done.drive) return 'hint-car';
    if (driving) return done.park ? null : 'hint-drive';
    if (isNewGoal) return 'hint-next';
    return done.visit ? null : 'hint-visit';
  }

  /** Point at the car first, along the street in the car, and then at the gate. */
  function placeArrows(action) {
    const isNear = partyTime !== null || isAtGoal();
    guide.visible = driving && goal !== null && !isNear;
    if (guide.visible) {
      const { x, z } = car.position;
      guide.position.set(x, GUIDE.height + Math.sin(time * 4) * 0.12, z);
      guide.rotation.y = Math.atan2(getGateX(goal) - x, -z);
    }
    let level = action?.key === 'visitHouse' ? action.level : null;
    if (level === null && isNear) level = goal;
    const gate = level && street.plots[level - 1].gate;
    arrow.visible = gate !== null || (!driving && (goal !== null || !done.drive));
    // Not before the gate is open.
    if (partyTime !== null && partyTime < PARTY.open) arrow.visible = false;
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

    /**
     * Stand beside the car in front of the house `level`. The arrows lead to the house
     * `goal`, if any. With `celebrate`, its gate opens first.
     */
    start({ level, unlockedLevel: unlocked, goal: nextGoal = null, celebrate: hasParty = false }) {
      unlockedLevel = unlocked;
      goal = nextGoal;
      isNewGoal = hasParty && goal !== null;
      partyTime = isNewGoal ? 0 : null;
      confetti.stop();
      street.setUnlocked(unlocked);
      if (isNewGoal) street.plots[goal - 1].setOpen(0);
      const shutGates = street.plots.slice(unlocked).map(({ gateSolid }) => gateSolid);
      walkSolids = [...street.solids, ...shutGates, car.solid];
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
      confetti.update(delta);
      if (partyTime !== null) {
        celebrate(delta, controls.right !== 0 || controls.forward !== 0 || controls.jump || controls.interact);
        player.update(delta, STAND_STILL, rig.yaw, walkSolids);
        rig.update(delta, focus, street.fadeable);
        placeArrows(null);
        placeShadows();
        return null;
      }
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
      placeArrows(getAction());
      placeShadows();
      if (action?.key === 'visitHouse') return action.level;
      if (driving || player.position.z > INSIDE_Z) return null;
      // Walked in through an open gate, without E.
      done.visit = true;
      return Math.round(player.position.x / PLOT_WIDTH) + 1;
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
