// The car on the street. It drives along its own heading and is steered like a real one,
// wherever the camera looks: the front wheels turn first, and the car follows them in a
// curve. It bounces softly off the edges of the street, and nothing ever breaks.

import * as THREE from 'three';
import { playSound } from './audio.js';
import { addBlock, mergeBlocks } from './blocks.js';

export const CAR_SIZE = { length: 3.4, width: 1.9 };
export const MAX_SPEED = 11;
const MAX_REVERSE_SPEED = 4.5;
const ACCELERATION = 9;
const BRAKING = 15;
// Rolling on when nobody pushes the pedals.
const COASTING = 7;
// The fastest turn in radians a second. A fast car turns its wheels less for it.
export const MAX_TURN_RATE = 2.2;
// How much of the speed is left with the wheels turned all the way.
const BEND_SPEED = 0.8;
// A thumb that steers on a joystick also moves it a little up or down.
const PEDAL_DEAD_ZONE = 0.2;
// With turned wheels the car creeps at least this fast, so that it can always turn away
// from an edge. Slower than a bounce.
const CREEP_SPEED = 1.4;

// A slower touch is not a bounce.
const BOUNCE_SPEED = 1.5;
const BOUNCINESS = 0.5;
// Lost in a bounce straight against an edge. A slanting one takes less.
const BOUNCE_LOSS = 0.85;
const BOUNCE_FADE_RATE = 5;
// From this far, an edge slows down a car that drives against it, and turns its nose
// along the edge.
const EDGE_DISTANCE = 1.2;
const EDGE_TURN_EAGERNESS = 4;
const FASTEST_EDGE_TURN = 1.6;

const WHEEL_RADIUS = 0.38;
// Between the front and the back wheels.
export const WHEELBASE = 2.1;
// How far the front wheels turn, and how fast, in radians.
const MOST_STEERING = 0.75;
const STEERING_RATE = 3.5;
// The room for a turned wheel in the sides of the car, along its length.
const WHEEL_ARCH = 0.9;
// The body leans outwards in a bend, by this much in the fastest one.
const MOST_LEAN = 0.06;
const LEAN_RATE = 8;
// The motor goes "putt" once for this many metres.
const PUTT_DISTANCE = 1.6;
const SEAT = { height: 0.42, back: 0.3 };

/**
 * How far the pedals are down. A joystick only reaches the edge of a circle, so a thumb
 * that steers would also let go of the gas. Pushed diagonally all the way it gives full
 * gas, like two keys.
 */
function readPedal(right, forward) {
  if (Math.abs(forward) < PEDAL_DEAD_ZONE) return 0;
  const pushed = Math.min(Math.hypot(right, forward), 1);
  return (forward / Math.max(Math.abs(right), Math.abs(forward))) * pushed;
}

/** The colours by the ids in src/wardrobe.js. */
export const CAR_COLORS = {
  red: 0xff5d5d,
  blue: 0x3f8cff,
  green: 0x35c05a,
  pink: 0xff7ac0,
  purple: 0x8f5cff,
  gold: 0xffc21f,
};
// The hop of the body when the horn sounds.
const HOP = { seconds: 0.3, height: 0.1 };

const WHITE = 0xffffff;
const DARK = 0x3a3f55;
const YELLOW = 0xffe27a;

/** An open car, so that the player can be seen. It faces +z. */
export function createCarModel() {
  const { length, width } = CAR_SIZE;
  const body = new THREE.Group();
  // White here, and coloured by its material.
  const paint = new THREE.Group();
  // The lower part is narrow at the wheels, so that they are seen to turn.
  addBlock(paint, WHITE, [0.96, 0.42, length], [0, 0.52, 0]);
  addBlock(paint, WHITE, [width, 0.42, WHEELBASE - WHEEL_ARCH], [0, 0.52, 0]);
  const bumper = (length - WHEELBASE - WHEEL_ARCH) / 2;
  for (const end of [-1, 1]) addBlock(paint, WHITE, [width, 0.42, bumper], [0, 0.52, (end * (length - bumper)) / 2]);
  // The bonnet, the boot and the doors leave room for the player in the middle.
  // From above, the front wheels are seen beside the narrow bonnet.
  addBlock(paint, WHITE, [1.2, 0.22, 1.1], [0, 0.9, length / 2 - 0.55]);
  addBlock(paint, WHITE, [width, 0.22, 0.9], [0, 0.9, -length / 2 + 0.45]);
  for (const side of [-1, 1]) {
    addBlock(paint, WHITE, [0.16, 0.3, 1.6], [side * (width / 2 - 0.08), 0.86, 0]);
    addBlock(body, WHITE, [0.04, 0.12, WHEELBASE - WHEEL_ARCH], [side * (width / 2 + 0.01), 0.62, 0]);
    addBlock(body, YELLOW, [0.3, 0.24, 0.08], [side * 0.43, 0.82, length / 2 + 0.02]);
    addBlock(body, 0xd63a4a, [0.36, 0.2, 0.08], [side * 0.62, 0.82, -length / 2 - 0.02]);
    // The frame of the windscreen.
    addBlock(body, WHITE, [0.08, 0.5, 0.08], [side * 0.82, 1.24, 0.66]);
  }
  addBlock(body, WHITE, [1.72, 0.08, 0.08], [0, 1.5, 0.66]);
  addBlock(body, WHITE, [width + 0.06, 0.16, 0.16], [0, 0.42, length / 2 + 0.02]);
  addBlock(body, WHITE, [width + 0.06, 0.16, 0.16], [0, 0.42, -length / 2 - 0.02]);
  addBlock(body, WHITE, [0.5, 0.04, 1.1], [0, 1.02, length / 2 - 0.55]);
  // The seat and the steering wheel.
  addBlock(body, 0xfff3d6, [1.2, 0.6, 0.18], [0, 1.02, -0.78]);
  addBlock(body, DARK, [0.5, 0.36, 0.06], [0, 1.08, 0.42]);

  const object = new THREE.Group();
  mergeBlocks(paint);
  mergeBlocks(body, { deep: false });
  body.add(paint);
  object.add(body);
  const wheels = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([side, end]) => {
    // The outer group steers, and the inner one rolls.
    const mount = new THREE.Group();
    mount.position.set(side * (width / 2 - 0.08), WHEEL_RADIUS, (end * WHEELBASE) / 2);
    const wheel = new THREE.Group();
    const tyre = new THREE.Mesh(
      new THREE.CylinderGeometry(WHEEL_RADIUS, WHEEL_RADIUS, 0.3, 14).rotateZ(Math.PI / 2),
      new THREE.MeshLambertMaterial({ color: DARK }),
    );
    tyre.castShadow = true;
    wheel.add(tyre);
    addBlock(wheel, WHITE, [0.34, 0.3, 0.3], [0, 0, 0]);
    mount.add(mergeBlocks(wheel));
    object.add(mount);
    return { mount, wheel, steers: end === 1 };
  });
  return {
    object,
    body,
    wheels,
    /** `id` is one of CAR_COLORS. */
    setColor(id) {
      paint.children[0].material.color.set(CAR_COLORS[id]);
    },
  };
}

const shortestTurn = (turn) => Math.atan2(Math.sin(turn), Math.cos(turn));

/** Move `value` towards `goal` by at most `step`. */
const approach = (value, goal, step) => value + THREE.MathUtils.clamp(goal - value, -step, step);

/**
 * `areas` are the parts of the streets where the car can be, as { minX, maxX, minZ, maxZ }.
 * Where two streets meet, they overlap by more than the length of the car.
 */
export function createCar(areas) {
  const { object, body, wheels, setColor } = createCarModel();
  const { position } = object;
  let heading = 0;
  let speed = 0;
  // The angle of the front wheels, to the left when positive.
  let steering = 0;
  let lean = 0;
  let rolled = 0;
  // Seconds left of the hop.
  let hop = 0;
  // Pushes the car back from an edge, and fades away.
  const bounce = { x: 0, z: 0 };
  const solid = { box: new THREE.Box3() };

  /** How far the car reaches from its middle along an axis. */
  function getReach(axis) {
    const along = Math.abs(axis === 'x' ? Math.sin(heading) : Math.cos(heading));
    const across = Math.abs(axis === 'x' ? Math.cos(heading) : Math.sin(heading));
    return (along * CAR_SIZE.length + across * CAR_SIZE.width) / 2;
  }

  /** The nearest place to { x, z } where the whole car is on one of the roads. */
  function findRoad({ x, z }) {
    const [reachX, reachZ] = [getReach('x'), getReach('z')];
    let best = null;
    let bestDistance = Infinity;
    for (const { minX, maxX, minZ, maxZ } of areas) {
      const place = {
        x: THREE.MathUtils.clamp(x, minX + reachX, maxX - reachX),
        z: THREE.MathUtils.clamp(z, minZ + reachZ, maxZ - reachZ),
      };
      const distance = Math.hypot(place.x - x, place.z - z);
      if (distance >= bestDistance) continue;
      best = place;
      bestDistance = distance;
    }
    return best;
  }

  /** How much of a push along one axis is left near an edge: 1 is all, and 0 none. */
  function getFreeShare(axis, push) {
    if (push === 0) return 0;
    const ahead = { x: position.x, z: position.z };
    ahead[axis] += Math.sign(push) * EDGE_DISTANCE;
    const road = findRoad(ahead);
    const missing = Math.hypot(road.x - ahead.x, road.z - ahead.z);
    return 1 - Math.min(missing / EDGE_DISTANCE, 1);
  }

  function placeWheels() {
    wheels.forEach(({ mount, wheel, steers }) => {
      wheel.rotation.x = rolled / WHEEL_RADIUS;
      if (steers) mount.rotation.y = steering;
    });
  }

  function place() {
    object.rotation.y = heading;
    const [x, z] = [getReach('x'), getReach('z')];
    solid.box.min.set(position.x - x, 0, position.z - z);
    // Nobody can climb on the car.
    solid.box.max.set(position.x + x, Infinity, position.z + z);
  }

  /** Stop at the edges. A fast car bounces back a little. */
  function stayOnRoad(velocity) {
    let hit = 0;
    const road = findRoad(position);
    for (const axis of ['x', 'z']) {
      const side = Math.sign(position[axis] - road[axis]);
      position[axis] = road[axis];
      const impact = velocity[axis] * side;
      if (side === 0 || impact <= 0) continue;
      bounce[axis] = impact > BOUNCE_SPEED ? -side * impact * BOUNCINESS : 0;
      hit = Math.max(hit, impact);
    }
    if (hit <= BOUNCE_SPEED) return;
    speed *= 1 - BOUNCE_LOSS * Math.min(hit / MAX_SPEED, 1);
    playSound('bump', { volume: Math.min(hit / MAX_SPEED, 1) });
  }

  return {
    object,
    position,
    /** Stops the player on foot. */
    solid,
    setColor,
    get heading() {
      return heading;
    },
    /** Negative when the car backs up. */
    get speed() {
      return speed;
    },
    /** The angle of the front wheels in radians, to the left when positive. */
    get steering() {
      return steering;
    },
    /** Where the player sits. */
    get seat() {
      return {
        x: position.x - Math.sin(heading) * SEAT.back,
        y: SEAT.height,
        z: position.z - Math.cos(heading) * SEAT.back,
      };
    },

    /** Stand still at a place, facing `turn` in radians. */
    park({ x, z, turn }) {
      position.set(x, 0, z);
      heading = turn;
      speed = 0;
      steering = 0;
      lean = 0;
      body.rotation.z = 0;
      bounce.x = 0;
      bounce.z = 0;
      hop = 0;
      body.position.y = 0;
      place();
      placeWheels();
    },

    honk() {
      hop = HOP.seconds;
      playSound('horn');
    },

    /**
     * Drive for one frame. `forward` is the pedals, from 1 for full speed to -1 for
     * braking and backing up, and `right` the steering wheel, from -1 to 1.
     */
    update(delta, { right, forward }) {
      const pedal = readPedal(right, forward);
      // A joystick steers gently near its middle.
      const wheel = THREE.MathUtils.clamp(right * Math.abs(right), -1, 1);
      // What the edges leave of the way ahead, or of the way back.
      const way = { x: Math.sin(heading) * Math.sign(pedal), z: Math.cos(heading) * Math.sign(pedal) };
      const free = { x: way.x * getFreeShare('x', way.x), z: way.z * getFreeShare('z', way.z) };
      let goalSpeed = pedal * (pedal > 0 ? MAX_SPEED : MAX_REVERSE_SPEED);
      goalSpeed *= (1 - (1 - BEND_SPEED) * Math.abs(wheel)) * Math.hypot(free.x, free.z);
      if (pedal !== 0 && wheel !== 0) goalSpeed = Math.sign(pedal) * Math.max(Math.abs(goalSpeed), CREEP_SPEED);
      let rate = COASTING;
      if (goalSpeed * speed < 0 || (pedal !== 0 && Math.abs(goalSpeed) < Math.abs(speed))) rate = BRAKING;
      else if (Math.abs(goalSpeed) > Math.abs(speed)) rate = ACCELERATION;
      speed = approach(speed, goalSpeed, rate * delta);

      const mostSteering = Math.min(MOST_STEERING, Math.atan((MAX_TURN_RATE * WHEELBASE) / Math.max(Math.abs(speed), 0.1)));
      steering = approach(steering, -wheel * mostSteering, STEERING_RATE * delta);
      // The car follows its front wheels. It does not turn when it stands still.
      let turnRate = THREE.MathUtils.clamp((Math.tan(steering) * speed) / WHEELBASE, -MAX_TURN_RATE, MAX_TURN_RATE);
      // Like a guard rail. Not straight against an edge, where no side is better.
      if (speed * pedal > 0 && Math.hypot(free.x, free.z) > 0.05) {
        const left = shortestTurn(Math.atan2(free.x, free.z) - Math.atan2(way.x, way.z));
        turnRate += THREE.MathUtils.clamp(left * EDGE_TURN_EAGERNESS, -FASTEST_EDGE_TURN, FASTEST_EDGE_TURN)
          * Math.min(Math.abs(speed) / CREEP_SPEED, 1);
      }
      heading = shortestTurn(heading + turnRate * delta);
      // The back wheels only roll forwards, so the middle of the car also moves sideways.
      const sideways = (turnRate * WHEELBASE) / 2;
      const velocity = {
        x: Math.sin(heading) * speed + Math.cos(heading) * sideways + bounce.x,
        z: Math.cos(heading) * speed - Math.sin(heading) * sideways + bounce.z,
      };
      position.x += velocity.x * delta;
      position.z += velocity.z * delta;
      const fade = Math.exp(-BOUNCE_FADE_RATE * delta);
      bounce.x *= fade;
      bounce.z *= fade;
      stayOnRoad(velocity);
      place();

      hop = Math.max(hop - delta, 0);
      body.position.y = Math.sin((hop / HOP.seconds) * Math.PI) * HOP.height;
      const puttsBefore = Math.floor(rolled / PUTT_DISTANCE);
      rolled += speed * delta;
      if (Math.floor(rolled / PUTT_DISTANCE) !== puttsBefore) playSound('putt', { speed: Math.abs(speed) / MAX_SPEED });
      const goalLean = MOST_LEAN * (turnRate / MAX_TURN_RATE) * Math.min(speed / (MAX_SPEED * BEND_SPEED), 1);
      lean += (goalLean - lean) * (1 - Math.exp(-LEAN_RATE * delta));
      body.rotation.z = -lean;
      placeWheels();
    },
  };
}
