// The car on the street. It goes where the player pushes, like the character on
// foot, so nobody has to learn how to steer. It bounces softly off the edges of the
// road, and nothing ever breaks.

import * as THREE from 'three';
import { playSound } from './audio.js';
import { addBlock, mergeBlocks } from './blocks.js';

export const CAR_SIZE = { length: 3.4, width: 1.9 };
export const MAX_SPEED = 11;
const ACCELERATION = 9;
const BRAKING = 15;
const TURN_RATE = 4;
// Turning needs some speed, but a parked car also gets going in any direction.
const FULL_TURN_SPEED = 3;
const SLOWEST_TURN = 0.4;
// How much of the speed is left on the way round a sharp bend.
const BEND_SPEED = 0.3;

// A slower touch is not a bounce.
const BOUNCE_SPEED = 1.5;
const BOUNCINESS = 0.5;
// Lost in a bounce straight against an edge. A slanting one takes less.
const BOUNCE_LOSS = 0.85;
const BOUNCE_FADE_RATE = 5;
// The car starts to turn along an edge from this far.
const EDGE_DISTANCE = 0.5;

const WHEEL_RADIUS = 0.38;
const MOST_STEERING = 0.5;
// The motor goes "putt" once for this many metres.
const PUTT_DISTANCE = 1.6;
const SEAT = { height: 0.42, back: 0.3 };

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
  addBlock(paint, WHITE, [width, 0.42, length], [0, 0.52, 0]);
  // The bonnet, the boot and the doors leave room for the player in the middle.
  addBlock(paint, WHITE, [width, 0.3, 1.1], [0, 0.86, length / 2 - 0.55]);
  addBlock(paint, WHITE, [width, 0.3, 0.7], [0, 0.86, -length / 2 + 0.35]);
  for (const side of [-1, 1]) {
    addBlock(paint, WHITE, [0.16, 0.3, 1.6], [side * (width / 2 - 0.08), 0.86, 0]);
    addBlock(body, WHITE, [0.04, 0.12, length - 0.3], [side * (width / 2 + 0.01), 0.62, 0]);
    addBlock(body, YELLOW, [0.36, 0.24, 0.08], [side * 0.62, 0.82, length / 2 + 0.02]);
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
    mount.position.set(side * (width / 2 - 0.08), WHEEL_RADIUS, end * 1.05);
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
 * `areas` are the parts of the roads where the car can be, as { minX, maxX, minZ, maxZ }.
 * Where two roads meet, they overlap by more than the length of the car.
 */
export function createCar(areas) {
  const { object, body, wheels, setColor } = createCarModel();
  const { position } = object;
  let heading = 0;
  let speed = 0;
  let steering = 0;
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

  /** Whether an edge is close in the direction of a push along one axis. */
  function isAtEdge(axis, push) {
    if (push === 0) return false;
    const ahead = { x: position.x, z: position.z };
    ahead[axis] += Math.sign(push) * EDGE_DISTANCE;
    const road = findRoad(ahead);
    return Math.hypot(road.x - ahead.x, road.z - ahead.z) > 1e-6;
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
    get speed() {
      return speed;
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
      bounce.x = 0;
      bounce.z = 0;
      hop = 0;
      body.position.y = 0;
      place();
    },

    honk() {
      hop = HOP.seconds;
      playSound('horn');
    },

    /** Drive for one frame. `push` is a direction of the world, at most 1 long. */
    update(delta, push) {
      // Along an edge the car turns with the road instead of pushing against it.
      const x = isAtEdge('x', push.x) ? 0 : push.x;
      const z = isAtEdge('z', push.z) ? 0 : push.z;
      const strength = Math.hypot(x, z);
      let goalSpeed = 0;
      let left = 0;
      if (strength > 0.05) {
        left = shortestTurn(Math.atan2(x, z) - heading);
        const rate = TURN_RATE * THREE.MathUtils.clamp(speed / FULL_TURN_SPEED, SLOWEST_TURN, 1);
        heading += THREE.MathUtils.clamp(left, -rate * delta, rate * delta);
        goalSpeed = MAX_SPEED * strength * Math.max(Math.cos(left), BEND_SPEED);
      }
      speed = approach(speed, goalSpeed, (goalSpeed > speed ? ACCELERATION : BRAKING) * delta);

      const velocity = {
        x: Math.sin(heading) * speed + bounce.x,
        z: Math.cos(heading) * speed + bounce.z,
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
      if (Math.floor(rolled / PUTT_DISTANCE) !== puttsBefore) playSound('putt', { speed: speed / MAX_SPEED });
      const goalSteering = THREE.MathUtils.clamp(left, -MOST_STEERING, MOST_STEERING);
      steering += (goalSteering - steering) * (1 - Math.exp(-10 * delta));
      wheels.forEach(({ mount, wheel, steers }) => {
        wheel.rotation.x = rolled / WHEEL_RADIUS;
        if (steers) mount.rotation.y = steering;
      });
    },
  };
}
