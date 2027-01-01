// The friendly people of the town. Some stroll on the pavements and some sit at the café,
// and all of them wave at the player. They are never solid: they step aside for a player on
// foot, and hop onto a hedge or over a fence when the car comes. Nobody chases anybody.

import * as THREE from 'three';
import { CAR_SIZE, MAX_TURN_RATE, WHEELBASE } from './car.js';
import { createCharacter } from './character.js';
import { createNeighbourFace } from './faces.js';
import { dressNeighbour } from './outfits.js';
import { CAFE_LOT, createStrollPaths, LANE } from './stroll-paths.js';
import { PATIO_TABLES } from './town-places.js';

const WALK_SPEED = 1.15;
// Aside, and back to the lane. Quicker than the player on foot, for the short way.
const STEP_SPEED = 3.6;
const HOP_SPEED = 5.5;
const RETURN_SPEED = 2.4;
const TURN_RATE = 9;

// Between the middle of a stroller and the middle of the player.
const ROOM = 1.05;
// The player is this near along the pavement when a stroller steps aside.
const NOTICE = 2.4;
// A player who runs after a stroller pushes them along, at this distance.
const PUSH = 0.75;
// The range of places for a step aside, from the edge towards the road. A little of the
// road is used too, and more of it to get away from a player who comes after them.
const SIDE = { near: 0.6, far: 2.65, farthest: 4.5 };
// The hop starts here.
const HOP = { from: 0.6, height: 0.75 };
// After a hop, seconds before coming back.
const WAIT = 0.7;

// Around the car. More while the player is in it, who may also get out.
const CAR_ROOM = { parked: 0.65, driving: 1 };
// How far ahead the way of the car is followed, in seconds and steps.
const LOOK_AHEAD = { seconds: 0.75, steps: 5 };
// A parked car on the pavement is a reason to turn round, from this far.
const TURN_BACK = 1.8;

// The player is greeted from this near, on foot and in the car, and again after having
// been away.
const GREET = { walking: 6.5, driving: 10, away: 14, seconds: 2.4 };
const WAVE = { rate: 8, angle: 2.55, swing: 0.3, speed: 11 };

// Nobody is drawn farther away than this from what the camera looks at. They are tiny there.
const VISIBLE_DISTANCE = 48;

// How far from the player the nearest stroller is when the street starts.
const FIRST_MEETING = 8.5;

// Chairs of the patio of the café, as the number of the table and the side of it.
const SEATS = [{ table: 0, side: 1 }, { table: 1, side: -1 }, { table: 2, side: 1 }];
const SEAT = { x: 0.74, height: 0.05, legs: -0.85 };

// Different from the player and from everybody who looks for the player.
const STROLLERS = [
  { skin: 0x9a623c, eyes: '#5a3a22', hair: { style: 'bun', color: 0x2c1d18 }, extra: 'skirt', colors: { shirt: 0xff8a5c, stripe: 0xffe0a3, trousers: 0xff5da2, shoes: 0xffffff } },
  { skin: 0xffcfa6, eyes: '#2f78c4', hair: { style: 'short', color: 0xe2a03f }, extra: 'cap', size: 0.8, colors: { shirt: 0x35c05a, stripe: 0xffffff, trousers: 0x3b4f8f, shoes: 0xff5d5d } },
  { skin: 0xf2b88c, eyes: '#3f8f5b', hair: { style: 'long', color: 0xc4502d }, extra: 'bag', colors: { shirt: 0x63d2c6, stripe: 0x63d2c6, trousers: 0xfff3d6, shoes: 0xc7661b } },
  { skin: 0xffd9bd, eyes: '#5c6f9c', hair: { style: 'short', color: 0xe9edf5 }, extra: 'scarf', colors: { shirt: 0x5b7fd6, stripe: 0x5b7fd6, trousers: 0x6b5a4b, shoes: 0x3b2a20 } },
  { skin: 0x6f4429, eyes: '#4a2c18', hair: { style: 'curly', color: 0x1f1715 }, extra: 'bag', colors: { shirt: 0xffd43b, stripe: 0xff8a1f, trousers: 0x2f8f8a, shoes: 0xffffff } },
  { skin: 0xe8a878, eyes: '#6a4a2a', hair: { style: 'long', color: 0x2c1d18 }, extra: 'skirt', size: 0.8, colors: { shirt: 0xc79bff, stripe: 0xffffff, trousers: 0x8f5cff, shoes: 0xffd43b } },
  { skin: 0xffcfa6, eyes: '#3f8f5b', hair: { style: 'bun', color: 0xdfe4ee }, extra: 'scarf', colors: { shirt: 0xff9fc9, stripe: 0xff9fc9, trousers: 0x5c6f9c, shoes: 0x8a4b3a } },
  { skin: 0xb97a4e, eyes: '#4a2c18', hair: { style: 'short', color: 0x3b2a20 }, extra: 'cap', colors: { shirt: 0xffffff, stripe: 0x3f8cff, trousers: 0x3b4f8f, shoes: 0xff8a1f } },
];
const GUESTS = [
  { skin: 0xf2b88c, eyes: '#2f78c4', hair: { style: 'bun', color: 0x8a4b2a }, extra: 'scarf', colors: { shirt: 0xffffff, stripe: 0xff7a59, trousers: 0x3f8cff, shoes: 0xff7a59 } },
  { skin: 0x7d4e30, eyes: '#4a2c18', hair: { style: 'curly', color: 0x1f1715 }, extra: 'none', colors: { shirt: 0x8fd14f, stripe: 0x8fd14f, trousers: 0x5b4636, shoes: 0xffffff } },
  { skin: 0xffd9bd, eyes: '#3f8f5b', hair: { style: 'long', color: 0xf0c04a }, extra: 'skirt', colors: { shirt: 0x5cc8ff, stripe: 0xffffff, trousers: 0xff8a5c, shoes: 0xffffff } },
];

const { clamp, lerp, smoothstep } = THREE.MathUtils;
const approach = (value, goal, step) => value + clamp(goal - value, -step, step);
const shortestTurn = (turn) => Math.atan2(Math.sin(turn), Math.cos(turn));

/** A body that can wave. `phase` keeps everybody from blinking and breathing together. */
function createPerson({ skin, eyes, hair, extra, size = 1, colors }, phase) {
  const character = createCharacter({
    colors: { skin, ...colors },
    face: createNeighbourFace(skin, { iris: eyes, brows: `#${new THREE.Color(hair.color).getHexString()}` }),
    dress: (model) => dressNeighbour(model, { hair, extra, colors }),
    fullSpeed: WALK_SPEED * 1.6,
    onStep() {},
  });
  const { root, arms } = character;
  root.scale.setScalar(size);
  character.animate(phase, 0);
  // Every shadow is drawn on its own, and those of the arms are hardly missed.
  for (const arm of arms) arm.traverse((part) => { part.castShadow = false; });
  let time = phase;
  let raised = 0;
  // Seconds left of the wave. The next one only comes after the player has been away.
  let waving = 0;
  let hasGreeted = false;

  return {
    root,
    character,
    get waving() {
      return waving > 0;
    },
    /** Wave once when the player comes near. */
    greet(delta, distance, driving) {
      waving = Math.max(waving - delta, 0);
      if (distance > GREET.away) hasGreeted = false;
      if (hasGreeted || distance > (driving ? GREET.driving : GREET.walking)) return;
      hasGreeted = true;
      waving = GREET.seconds;
    },
    forget() {
      hasGreeted = false;
      waving = 0;
      raised = 0;
    },
    turnTo(turn, delta) {
      root.rotation.y += shortestTurn(turn - root.rotation.y) * (1 - Math.exp(-TURN_RATE * delta));
    },
    animate(delta, speed, options) {
      time += delta;
      character.animate(delta, speed, options);
      raised += (Number(waving > 0) - raised) * (1 - Math.exp(-WAVE.rate * delta));
      if (raised < 0.01) return;
      const arm = arms[1];
      arm.rotation.x = lerp(arm.rotation.x, 0, raised);
      arm.rotation.z = lerp(arm.rotation.z, WAVE.angle + Math.sin(time * WAVE.speed) * WAVE.swing, raised);
    },
  };
}

/**
 * Whether { x, z } is less than `room` from the car, now or in a moment if it goes on like
 * this. `car` is the one of src/car.js.
 */
function isInWayOfCar(car, { x, z }, room) {
  const { steps, seconds } = LOOK_AHEAD;
  const turnRate = clamp((Math.tan(car.steering) * car.speed) / WHEELBASE, -MAX_TURN_RATE, MAX_TURN_RATE);
  let { heading } = car;
  let [carX, carZ] = [car.position.x, car.position.z];
  const count = Math.abs(car.speed) > 0.1 ? steps : 0;
  for (let step = 0; step <= count; step += 1) {
    const [sin, cos] = [Math.sin(heading), Math.cos(heading)];
    const [dx, dz] = [x - carX, z - carZ];
    const ahead = Math.max(Math.abs(dx * sin + dz * cos) - CAR_SIZE.length / 2, 0);
    const beside = Math.max(Math.abs(dx * cos - dz * sin) - CAR_SIZE.width / 2, 0);
    if (Math.hypot(ahead, beside) < room) return true;
    heading += (turnRate * seconds) / steps;
    carX += (Math.sin(heading) * car.speed * seconds) / steps;
    carZ += (Math.cos(heading) * car.speed * seconds) / steps;
  }
  return false;
}

/** Somebody who walks along a path of src/stroll-paths.js. */
function createStroller(look, path, index) {
  const person = createPerson(look, index * 1.7);
  const { root } = person;
  let distance = path.length * ((index * 0.37 + 0.2) % 1);
  let direction = index % 2 === 0 ? 1 : -1;
  // From the edge towards the road. Negative beyond the edge.
  let out = LANE;
  let wait = 0;
  let hopping = false;

  const getPlace = (at, side) => ({ x: at.edge.x + at.out.x * side, z: at.edge.z + at.out.z * side });

  function place(at) {
    const { x, z } = getPlace(at, out);
    const share = clamp((HOP.from - out) / (HOP.from - at.refuge.out), 0, 1);
    root.position.set(x, at.refuge.height * smoothstep(share, 0, 1) + Math.sin(share * Math.PI) * HOP.height, z);
    return share;
  }

  /** The place beside the player, on the side with more room, or null if there is none. */
  function getSideStep(at, playerOut, car) {
    if (Math.abs(playerOut - LANE) >= ROOM) return LANE;
    const side = playerOut - ROOM >= SIDE.near ? playerOut - ROOM : playerOut + ROOM;
    if (side > SIDE.far || isInWayOfCar(car, getPlace(at, side), CAR_ROOM.parked)) return null;
    return side;
  }

  /** Where the player is, seen from a place on the path. */
  function seePlayer({ edge, along, out: outwards }, player) {
    const [dx, dz] = [player.x - edge.x, player.z - edge.z];
    return { ahead: dx * along.x + dz * along.z, playerOut: dx * outwards.x + dz * outwards.z };
  }

  /** Get out of the way of a player who is too near, along the pavement if need be. */
  function keepAway({ ahead, playerOut }) {
    const beside = out - playerOut;
    const away = Math.hypot(ahead, beside);
    if (away >= PUSH || out < SIDE.near) return;
    const scale = PUSH / Math.max(away, 0.01);
    out = clamp(playerOut + beside * scale, SIDE.near, SIDE.farthest);
    const gap = Math.sqrt(Math.max(PUSH ** 2 - (out - playerOut) ** 2, 0));
    distance = path.wrap(distance + ahead + (ahead > 0 ? -gap : gap));
  }

  return {
    object: root,
    /** How far the path is from { x, z }, and where on it. */
    findNearest({ x, z }) {
      let best = { away: Infinity, distance: 0 };
      for (let step = 0; step < path.length; step += 1) {
        const spot = getPlace(path.at(step), LANE);
        const away = Math.hypot(spot.x - x, spot.z - z);
        if (away < best.away) best = { away, distance: step };
      }
      return best;
    },
    /** Come walking towards a place on the path. */
    meetAt(goal) {
      const hasRoom = path.closed || goal + FIRST_MEETING < path.length;
      const isForward = path.at(goal).along.x > 0;
      // From the right, where the car is not in front of them yet.
      let side = isForward ? 1 : -1;
      if (!path.closed && !hasRoom) side = -1;
      distance = path.wrap(goal + side * FIRST_MEETING);
      direction = -side;
      this.reset();
    },
    reset() {
      out = LANE;
      wait = 0;
      hopping = false;
      person.forget();
      const at = path.at(distance);
      place(at);
      root.rotation.y = Math.atan2(at.along.x * direction, at.along.z * direction);
      person.character.resetPose();
    },

    update(delta, { player, car, driving }) {
      const at = path.at(distance);
      const away = Math.hypot(player.x - root.position.x, player.z - root.position.z);
      person.greet(delta, away, driving);

      const { ahead, playerOut } = seePlayer(at, player);
      const isOnPavement = !driving && playerOut > 0 && playerOut < SIDE.farthest + ROOM;
      let goal = LANE;
      // The way back from a refuge goes through the lane, so it has to be free as well.
      const spots = [LANE, Math.max(out, SIDE.near)].map((side) => getPlace(at, side));
      const room = driving ? CAR_ROOM.driving : CAR_ROOM.parked;
      let mustHop = spots.some((spot) => isInWayOfCar(car, spot, room));
      if (!mustHop && isOnPavement && Math.abs(ahead) < NOTICE) {
        const side = getSideStep(at, playerOut, car);
        const isBetween = (to) => (out - playerOut) * (to - playerOut) < 0 && Math.abs(ahead) < ROOM;
        if (side !== null && !isBetween(side)) goal = side;
        else if (isBetween(at.refuge.out)) goal = Math.min(playerOut + ROOM, SIDE.farthest);
        else mustHop = true;
      }
      if (mustHop) {
        hopping = true;
        wait = WAIT;
      } else if (hopping) {
        wait -= delta;
        hopping = wait > 0;
      }
      if (hopping) goal = at.refuge.out;

      const before = out;
      let speed = STEP_SPEED;
      if (hopping) speed = HOP_SPEED;
      else if (out < SIDE.near) speed = RETURN_SPEED;
      out = approach(out, goal, speed * delta);
      const aside = delta > 0 ? Math.abs(out - before) / delta : 0;

      // Nobody walks on a hedge, and a wave takes a moment.
      const isWalking = !hopping && out >= SIDE.near && !person.waving;
      if (isWalking) {
        const next = distance + direction * WALK_SPEED * delta;
        const isEnd = !path.closed && (next <= 0 || next >= path.length);
        const spot = getPlace(path.at(path.wrap(distance + direction * TURN_BACK)), LANE);
        // No room to pass the player, for example between the fence and the car.
        const isShut = isOnPavement && ahead * direction > 0 && Math.abs(ahead) < NOTICE + 0.5
          && [0, ahead].some((way) => getSideStep(path.at(path.wrap(distance + way)), playerOut, car) === null);
        if (isEnd || isShut || isInWayOfCar(car, spot, CAR_ROOM.parked)) direction *= -1;
        else distance = path.wrap(next);
      }
      if (isOnPavement) keepAway(seePlayer(path.at(distance), player));
      const here = path.at(distance);
      const share = place(here);
      const looksAtPlayer = person.waving || hopping;
      person.turnTo(looksAtPlayer
        ? Math.atan2(player.x - root.position.x, player.z - root.position.z)
        : Math.atan2(here.along.x * direction, here.along.z * direction), delta);
      person.animate(delta, Math.max(isWalking ? WALK_SPEED : 0, share > 0 ? 0 : aside), {
        grounded: share === 0 || share === 1,
      });
    },
  };
}

/** Somebody on a chair of the café, who turns the head and waves. */
function createGuest(look, { table, side }, index) {
  const person = createPerson(look, index * 2.3 + 0.9);
  const { root, character } = person;
  const [x, z] = PATIO_TABLES[table];
  root.position.set(CAFE_LOT.x + x + side * SEAT.x, SEAT.height, CAFE_LOT.z + z);
  // They are in the shadow of the table.
  for (const leg of character.legs) leg.traverse((part) => { part.castShadow = false; });
  const turn = (-side * Math.PI) / 2;
  root.rotation.y = turn;
  let looking = 0;
  return {
    object: root,
    reset: () => person.forget(),
    update(delta, { player, driving }) {
      const [dx, dz] = [player.x - root.position.x, player.z - root.position.z];
      person.greet(delta, Math.hypot(dx, dz), driving);
      person.animate(delta, 0);
      // Knees under the table.
      for (const leg of character.legs) leg.rotation.x = SEAT.legs;
      const goal = person.waving ? clamp(shortestTurn(Math.atan2(dx, dz) - turn), -1.1, 1.1) : 0;
      looking += (goal - looking) * (1 - Math.exp(-TURN_RATE * delta));
      character.head.rotation.y = looking;
    },
  };
}

/** Everybody in the town. Add `object` to the scene, and call reset() and update(). */
export function createTownspeople() {
  const object = new THREE.Group();
  object.name = 'townspeople';
  const strollers = createStrollPaths().map((path, index) => createStroller(STROLLERS[index], path, index));
  const guests = SEATS.map((seat, index) => createGuest(GUESTS[index], seat, index));
  const everybody = [...strollers, ...guests];
  object.add(...everybody.map((person) => person.object));

  return {
    object,
    strollers: strollers.map((stroller) => stroller.object),
    guests: guests.map((guest) => guest.object),
    /** The nearest stroller comes to meet the player, who stands at { x, z }. */
    reset(player) {
      everybody.forEach((person) => person.reset());
      const places = strollers.map((stroller) => stroller.findNearest(player));
      const nearest = places.reduce((best, { away }, index) => (away < places[best].away ? index : best), 0);
      strollers[nearest].meetAt(places[nearest].distance);
    },
    /**
     * `player` is the place of the player, also in the `car` when `driving`, and `focus`
     * the place that the camera looks at.
     */
    update(delta, { focus, ...around }) {
      for (const person of everybody) {
        person.update(delta, around);
        const { x, z } = person.object.position;
        person.object.visible = Math.hypot(x - focus.x, z - focus.z) < VISIBLE_DISTANCE;
      }
    },
  };
}
