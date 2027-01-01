// Playing on the street: walking, getting into the car, driving to a house and going
// in through its gate. A gate that has just opened is celebrated first, and arrows show
// the way to the next house. src/game.js draws it in place of a house.

import * as THREE from 'three';
import { playSound } from './audio.js';
import { createArrow } from './blocks.js';
import { createCar } from './car.js';
import { createConfetti } from './confetti.js';
import { createLighting } from './lighting.js';
import { buildStreet } from './street.js';
import { createFlag } from './street-signs.js';
import { getWayPoint, isAtLot, isInAreas, PLOT_WIDTH } from './town.js';
import { createTownspeople } from './townspeople.js';

// From the middle of the player. The nearest one counts.
const REACH = { car: 1.6, gate: 1.2, flag: 1.8 };
// The player can only get out of a car that has almost stopped.
const GET_OUT_SPEED = 2;
// Beside the car, on the side of the houses if there is room.
const GET_OUT_GAP = 0.5;
// Where the player starts, seen from the gate.
const START = { x: -3.2, z: 1.3 };
// The camera sees more of the street from the car, from farther back and higher up. On
// foot it is as in the houses, and looks at them.
const CAMERA = { walking: { yaw: 0, pitch: 0.65, distance: 7.5 }, driving: { pitch: 0.6, distance: 12 } };
// The camera swings back behind a car that is faster than this.
const FOLLOW_SPEED = 0.5;
// The area with shadows moves with the player in steps, so that they do not shimmer. The
// camera mostly looks towards -z, where the houses are.
const SHADOWS = { step: 8, side: 32, back: 28, front: 20, height: 7.6 };
const CAMERA_HINT_SECONDS = 4;
const ARROW_HEIGHT = { car: 2, gate: 1.4 };
// Stands out from the grass, the road and the car.
const ARROW_COLOR = 0xff8a1f;
// Floats over the car, and points along the street.
const GUIDE = { height: 2.7, scale: 2.2 };
// Behind the fence, on the way to the house.
const INSIDE = { near: -0.15, far: -3 };
// Moments of the celebration in seconds: the camera has reached the gate, the gate is
// open, the camera turns back, and the player can go.
const PARTY = { arrive: 0.9, open: 1.8, leave: 3.4, end: 4.2 };
// To a gate that is farther away than the next lot, the camera flies longer, and over the
// roofs. `speed` is in metres a second, and `height` the highest extra one.
const FLIGHT = { speed: 45, height: 9 };

const STAND_STILL = { right: 0, forward: 0, sneak: false, jump: false, interact: false };
const { smoothstep, clamp } = THREE.MathUtils;

/** An arrow that points towards +z. */
function createGuide(color) {
  const arrow = createArrow(color);
  arrow.rotation.x = -Math.PI / 2;
  arrow.scale.setScalar(GUIDE.scale);
  const guide = new THREE.Group();
  guide.add(arrow);
  return guide;
}

/**
 * `player` and `rig` are shared with the houses. `levels` are those of src/levels.js,
 * and `myLevels` the player's own houses, for buildStreet() in src/street.js.
 */
export function createStreetGame({ player, rig, levels, myLevels }) {
  const scene = new THREE.Scene();
  const lighting = createLighting(scene);
  const street = buildStreet(levels, myLevels);
  const car = createCar(street.driveAreas);
  const arrow = createArrow(ARROW_COLOR);
  const guide = createGuide(ARROW_COLOR);
  const flag = createFlag();
  const confetti = createConfetti();
  const people = createTownspeople();
  arrow.name = 'arrow';
  guide.name = 'guide';
  flag.object.name = 'flag';
  scene.add(street.group, car.object, arrow, guide, flag.object, confetti.object, people.object);
  let walkSolids = [];

  let unlockedLevel = 1;
  // The house to finish next, or null when all are finished.
  let goal = null;
  // Whether its gate has opened on this visit.
  let isNewGoal = false;
  // Seconds since the start of the celebration, or null. Its moments are `party`.
  let partyTime = null;
  let party = PARTY;
  let flightHeight = 0;
  const focus = new THREE.Vector3();
  let driving = false;
  // The horn sounds once for each press.
  let hornHeld = false;
  let time = 0;
  let seconds = 0;
  let shadowPlace = '';
  // What the player has done since the page was opened, or the hints were reset.
  const done = { drive: false, park: false, visit: false };

  function getIn() {
    driving = true;
    done.drive = true;
    rig.glideTo(CAMERA.driving);
    playSound('carDoor');
  }

  /** Beside the car, but never on the other side of the fence. */
  function getOutPlace() {
    const { x } = car.position;
    const { min, max } = car.solid.box;
    const hasRoom = isInAreas(street.walkAreas, { x, z: min.z - GET_OUT_GAP * 2 });
    return { x, z: hasRoom ? min.z - GET_OUT_GAP : max.z + GET_OUT_GAP };
  }

  function getOut() {
    driving = false;
    done.park = true;
    car.park({ x: car.position.x, z: car.position.z, turn: car.heading });
    player.spawn(getOutPlace());
    rig.glideTo(CAMERA.walking);
    playSound('carDoor');
  }

  const isAtGoal = () => goal !== null && isAtLot(player.position, street.plots[goal - 1].lot);

  /**
   * What E does here, as in src/interactions.js: `run` something, or `visit` a house or
   * the wardrobe or the paint pots at home.
   * `plot` is the one of the gate.
   */
  function getAction() {
    if (partyTime !== null) return null;
    if (driving) return Math.abs(car.speed) < GET_OUT_SPEED ? { key: 'getOut', run: getOut } : null;
    const { position } = player;
    const carDistance = car.solid.box.distanceToPoint(position);
    let best = carDistance < REACH.car ? { key: 'getIn', run: getIn } : null;
    let bestDistance = best ? carDistance : Infinity;
    const consider = (distance, reach, action) => {
      if (distance >= Math.min(bestDistance, reach)) return;
      bestDistance = distance;
      best = action;
    };
    street.plots.forEach((plot, index) => {
      const level = index + 1;
      consider(plot.gate.distanceToPoint(position), REACH.gate, level <= unlockedLevel
        ? { key: levels[index].shop ? 'visitBakery' : 'visitHouse', plot, visit: { level } }
        : { key: 'visitLocked' });
    });
    street.myPlots.forEach((plot, index) => {
      consider(plot.gate.distanceToPoint(position), REACH.gate, { key: 'visitHouse', plot, visit: { myHouse: index } });
    });
    for (const { key, room, box, reach } of street.spots) {
      consider(box.distanceToPoint(position), reach, { key, visit: { room } });
    }
    if (flag.object.visible) {
      const { x, z } = flag.object.position;
      consider(Math.hypot(position.x - x, position.z - z), REACH.flag, { key: 'playChallenge', visit: { challenge: true } });
    }
    return best;
  }

  /** The house whose open gate the player has walked through, or null. */
  function getWalkedIn() {
    const isIn = ({ bay, gate }) => {
      const z = player.position.z - (gate.min.z + gate.max.z) / 2;
      return z < INSIDE.near && z > INSIDE.far && Math.abs(player.position.x - bay.x) < PLOT_WIDTH / 2;
    };
    const level = street.plots.findIndex(isIn) + 1;
    if (level > 0) return { level };
    const myHouse = street.myPlots.findIndex(isIn);
    return myHouse >= 0 ? { myHouse } : null;
  }

  /** Get ready to show how the gate of the next house opens. */
  function planParty() {
    const { lot } = street.plots[goal - 1];
    const distance = Math.hypot(lot.x - player.position.x, lot.z - player.position.z);
    const extra = Math.max(distance - PLOT_WIDTH * 1.5, 0) / FLIGHT.speed;
    party = {
      arrive: PARTY.arrive + extra,
      open: PARTY.open + extra,
      leave: PARTY.leave + extra,
      end: PARTY.end + extra * 2,
    };
    flightHeight = FLIGHT.height * clamp(extra * 2, 0, 1);
    partyTime = 0;
  }

  /** Show how the gate of the next house opens. `isEager` wants to go on. */
  function celebrate(delta, isEager) {
    const { lot, setOpen } = street.plots[goal - 1];
    const before = partyTime;
    partyTime += delta;
    if (isEager && partyTime > party.open) partyTime = Math.max(partyTime, party.leave);
    if (before < party.arrive && partyTime >= party.arrive) {
      playSound('gateOpen');
      confetti.start({ x: lot.x, y: 0.8, z: lot.z });
    }
    setOpen(smoothstep(partyTime, party.arrive, party.open));
    const share = smoothstep(partyTime, 0, party.arrive) - smoothstep(partyTime, party.leave, party.end);
    focus.set(lot.x, 0, lot.z).sub(player.position).multiplyScalar(share).add(player.position);
    focus.y += Math.sin(share * Math.PI) * flightHeight;
    if (partyTime >= party.end) partyTime = null;
  }

  /** The hint that is useful now, or null. The message at a locked gate is enough to read on its own. */
  function getHint(action) {
    if (partyTime !== null) return 'hint-next';
    if (action?.key === 'visitLocked') return null;
    if (!driving && isAtGoal()) return done.visit ? null : 'hint-visit';
    if (!done.drive) return 'hint-car';
    // Somebody who knows the car can find the way home.
    if (driving) return done.park ? 'hint-home' : 'hint-drive';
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
      const way = getWayPoint(car.position, street.plots[goal - 1].lot);
      guide.rotation.y = Math.atan2(way.x - x, way.z - z);
    }
    let plot = action?.plot ?? null;
    if (!plot && isNear) plot = street.plots[goal - 1];
    const gate = plot ? plot.gate : null;
    arrow.visible = gate !== null || (!driving && (goal !== null || !done.drive));
    // Not before the gate is open.
    if (partyTime !== null && partyTime < party.open) arrow.visible = false;
    if (!arrow.visible) return;
    const x = gate ? (gate.min.x + gate.max.x) / 2 : car.position.x;
    const y = gate ? ARROW_HEIGHT.gate : ARROW_HEIGHT.car;
    arrow.position.set(x, y + Math.abs(Math.sin(time * 4)) * 0.3, gate ? (gate.min.z + gate.max.z) / 2 : car.position.z);
    arrow.rotation.y = time * 2;
  }

  const getFocus = () => (partyTime !== null ? focus : player.position);
  const movePeople = (delta) => people.update(delta, { player: player.position, car, driving, focus: getFocus() });

  function placeShadows() {
    // The celebration may be on another street.
    const { x: atX, z: atZ } = getFocus();
    const x = Math.round(atX / SHADOWS.step) * SHADOWS.step;
    const z = Math.round(atZ / SHADOWS.step) * SHADOWS.step;
    const place = `${x} ${z}`;
    if (place === shadowPlace) return;
    shadowPlace = place;
    const { side, back, front, height } = SHADOWS;
    lighting.fitShadows({ minX: x - side, maxX: x + side, minZ: z - back, maxZ: z + front }, height);
  }

  return {
    scene,
    car,
    people,

    /**
     * Stand beside the car in front of the house `level`, or of the player's own house
     * `myHouse`, from 0. The arrows lead to the house `goal`, if any. With `celebrate`,
     * its gate opens first. `challengeLevel` is the house with the flag, or null.
     */
    start({
      level,
      myHouse = null,
      unlockedLevel: unlocked,
      goal: nextGoal = null,
      celebrate: hasParty = false,
      challengeLevel = null,
      carColor = 'red',
    }) {
      unlockedLevel = unlocked;
      goal = nextGoal;
      isNewGoal = hasParty && goal !== null;
      partyTime = null;
      confetti.stop();
      street.setUnlocked(unlocked);
      if (isNewGoal) street.plots[goal - 1].setOpen(0);
      const shutGates = street.plots.slice(unlocked).map(({ gateSolid }) => gateSolid);
      walkSolids = [...street.solids, ...shutGates, car.solid];
      const { bay, gate } = myHouse === null ? street.plots[level - 1] : street.myPlots[myHouse];
      flag.object.visible = challengeLevel !== null;
      if (challengeLevel !== null) {
        const { x, z } = street.plots[challengeLevel - 1].flag;
        flag.object.position.set(x, 0, z);
      }
      car.setColor(carColor);
      driving = false;
      seconds = 0;
      car.park(bay);
      scene.add(player.object);
      player.spawn({ x: bay.x + START.x, z: gate.max.z + START.z });
      people.reset(player.position);
      if (isNewGoal) planParty();
      rig.reset();
    },

    /**
     * Returns where the player goes, or null: { level } for a house, { myHouse } for one
     * of their own, from 0, { challenge: true }, or { room } to change something at home,
     * see WARDROBE_ROOMS in src/wardrobe.js.
     */
    update(delta, controls) {
      time += delta;
      seconds += delta;
      confetti.update(delta);
      flag.wave(time);
      street.animate(time);
      if (partyTime !== null) {
        celebrate(delta, controls.right !== 0 || controls.forward !== 0 || controls.jump || controls.interact);
        player.update(delta, STAND_STILL, rig.yaw, walkSolids);
        movePeople(delta);
        rig.update(delta, focus, street.fadeable);
        placeArrows(null);
        placeShadows();
        return null;
      }
      const action = controls.interact ? getAction() : null;
      action?.run?.();
      if (driving) {
        // The press that opens the door does not drive yet.
        if (controls.jump && !hornHeld) car.honk();
        car.update(delta, action ? STAND_STILL : controls);
        player.ride(delta, car.seat, car.heading);
        // Behind the rear bumper, also when the car backs up.
        rig.follow(delta, car.heading + Math.PI, Math.abs(car.speed) > FOLLOW_SPEED);
      } else {
        player.update(delta, controls, rig.yaw, walkSolids);
      }
      movePeople(delta);
      hornHeld = controls.jump;
      rig.update(delta, player.position, street.fadeable);
      placeArrows(getAction());
      placeShadows();
      const visit = action?.visit ?? (driving ? null : getWalkedIn());
      if (visit && !visit.room) done.visit = true;
      return visit;
    },

    setCarColor: car.setColor,

    /** Begin the hints again, for a new player. */
    resetHints() {
      Object.assign(done, { drive: false, park: false, visit: false });
    },

    getStatus() {
      const action = getAction();
      return {
        prompt: action && { key: action.key, enabled: action.key !== 'visitLocked' },
        hint: getHint(action),
        driving,
        cameraHint: !rig.used && seconds < CAMERA_HINT_SECONDS,
        curtain: false,
      };
    },
  };
}
