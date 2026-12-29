// The homeowner: walks a round through the house, looks for the player, and
// goes to clean up when there is a mess.

import * as THREE from 'three';
import { playSound } from './audio.js';
import { addBlock } from './blocks.js';
import { createCharacter } from './character.js';
import { createPathFinder } from './floorplan.js';
import { createSigns } from './signs.js';
import { createVision } from './vision.js';

const HURRY_SPEED = 2.4;
const TURN_SPEED = 3.5;
const BODY_RADIUS = 0.4;
const SIGN_HEIGHT = 2.45;

const LOOK_SECONDS = 2;
const LOOK_ANGLE = 0.8;
const ALERT_SECONDS = 1;
const CLEAN_SECONDS = 9;
// Stand next to the mess, not in it.
const CLEAN_DISTANCE = 0.9;
const SCRUB_SPEED = 9;
// Steps and scrubbing get louder as the homeowner comes closer.
const HEARING_DISTANCE = 11;

// How long the player can stay in sight. Sneaking gives more time to get away.
const NOTICE_SECONDS = 0.45;
const NOTICE_SNEAKING_SECONDS = 1;
const FORGET_SECONDS = 1.2;
const TOUCH_DISTANCE = 0.7;
const PLAYER_JUMP_CLEARANCE = 1.7;

const COLORS = {
  skin: 0xffb98a,
  stripe: 0xffffff,
  shoes: 0xff9f1c,
  face: 0x23324d,
};

const headingTo = (from, to) => Math.atan2(to.x - from.x, to.z - from.z);
const flatDistance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

/** A sleepy person in striped pyjamas, with a big moustache. */
function createModel({ clothes, hat }, onStep) {
  const colors = { ...COLORS, shirt: clothes, trousers: clothes, hat };
  const model = createCharacter(colors, HURRY_SPEED, onStep);
  addBlock(model.head, 0x8a5a33, [0.3, 0.08, 0.06], [0, 0.18, 0.23]);
  return model;
}

export function createHomeowner({ solids, patrol, messes, homeowner }) {
  const group = new THREE.Group();
  const model = createModel(homeowner, () => playSound('homeownerStep', { volume: loudness }));
  const { position, rotation } = model.root;
  const vision = createVision(solids);
  const paths = createPathFinder(solids, BODY_RADIUS);
  const signs = createSigns();
  group.add(model.root, vision.cone, signs.group);

  // 'patrol', 'look', 'alert', 'hurry' or 'clean'.
  let state = 'patrol';
  let stateTime = 0;
  let patrolIndex = 0;
  let path = [];
  let lookHeading = 0;
  let mess = null;
  let notice = 0;
  let loudness = 0;

  function enter(next) {
    state = next;
    stateTime = 0;
  }

  function startPatrol() {
    path = paths.findPath(position, patrol[patrolIndex]);
    enter('patrol');
  }

  /** Turn towards a heading and return how much is left to turn. */
  function turnTo(heading, delta) {
    const turn = heading - rotation.y;
    // Take the short way round.
    const shortest = Math.atan2(Math.sin(turn), Math.cos(turn));
    const step = THREE.MathUtils.clamp(shortest, -TURN_SPEED * delta, TURN_SPEED * delta);
    rotation.y += step;
    return shortest - step;
  }

  /** Walk along the path. Returns the speed, which is 0 at the end. */
  function walk(speed, delta) {
    if (path.length === 0) return 0;
    const [next] = path;
    const distance = flatDistance(position, next);
    const remainingTurn = distance > 0 ? turnTo(headingTo(position, next), delta) : 0;
    // Slow down in turns, and turn on the spot when facing the other way.
    const pace = speed * Math.max(Math.cos(remainingTurn), 0) ** 3;
    const step = Math.min(pace * delta, distance);
    if (distance > 0) {
      position.x += ((next.x - position.x) / distance) * step;
      position.z += ((next.z - position.z) / distance) * step;
    }
    if (distance - step < 0.01) path.shift();
    return pace;
  }

  /** Do what the current state needs. Returns the walking speed. */
  function act(delta) {
    stateTime += delta;

    if (state === 'patrol' || state === 'look') {
      mess = messes.find(({ needsCleaning }) => needsCleaning) ?? null;
      if (mess) {
        enter('alert');
        playSound('alert');
      }
    }

    switch (state) {
      case 'patrol': {
        const speed = walk(homeowner.patrolSpeed, delta);
        if (path.length === 0) {
          lookHeading = rotation.y;
          enter('look');
        }
        return speed;
      }
      case 'look':
        turnTo(lookHeading + Math.sin((stateTime / LOOK_SECONDS) * Math.PI * 2) * LOOK_ANGLE, delta);
        if (stateTime >= LOOK_SECONDS) {
          patrolIndex = (patrolIndex + 1) % patrol.length;
          startPatrol();
        }
        return 0;
      case 'alert':
        turnTo(headingTo(position, mess.spill), delta);
        if (stateTime >= ALERT_SECONDS) {
          path = paths.findPath(position, mess.spill);
          enter('hurry');
        }
        return 0;
      case 'hurry': {
        const speed = walk(HURRY_SPEED, delta);
        // Only the last straight line can end next to the mess.
        const arrived = path.length === 1 && flatDistance(position, mess.spill) <= CLEAN_DISTANCE;
        if (arrived || path.length === 0) enter('clean');
        return speed;
      }
      case 'clean': {
        turnTo(headingTo(position, mess.spill), delta);
        const strokes = (time) => Math.floor((time * SCRUB_SPEED) / Math.PI);
        if (strokes(stateTime) !== strokes(stateTime - delta)) {
          playSound('scrub', { volume: loudness });
        }
        const progress = Math.min(stateTime / CLEAN_SECONDS, 1);
        mess.clean(progress);
        if (progress === 1) {
          mess = null;
          playSound('tidy', { volume: loudness });
          startPatrol();
        }
        return 0;
      }
    }
    return 0;
  }

  function poseCleaning() {
    model.upper.rotation.x = 0.7;
    model.arms.forEach((arm, index) => {
      arm.rotation.x = -1.2 + Math.sin(stateTime * SCRUB_SPEED + index * Math.PI) * 0.35;
    });
  }

  function updateNotice(delta, player) {
    // Eyes are on the mess while cleaning, so the player can slip past.
    const seen =
      !player.hidden && state !== 'clean' && vision.canSee(position, rotation.y, player.position);
    if (seen && notice === 0) playSound('noticed');
    const rate = seen
      ? 1 / (player.sneaking ? NOTICE_SNEAKING_SECONDS : NOTICE_SECONDS)
      : -1 / FORGET_SECONDS;
    notice = THREE.MathUtils.clamp(notice + rate * delta, 0, 1);
  }

  function isTouching(player) {
    return (
      !player.hidden &&
      player.position.y < PLAYER_JUMP_CLEARANCE &&
      flatDistance(position, player.position) < TOUCH_DISTANCE
    );
  }

  function draw(delta) {
    vision.cone.visible = state !== 'clean';
    vision.draw(position, rotation.y, notice);
    signs.group.position.set(position.x, SIGN_HEIGHT, position.z);
    signs.animate(delta);
  }

  return {
    group,

    reset() {
      position.set(patrol[0].x, 0, patrol[0].z);
      patrolIndex = 1 % patrol.length;
      rotation.y = headingTo(position, patrol[patrolIndex]);
      mess = null;
      notice = 0;
      startPatrol();
      model.resetPose();
      signs.setSymbol(null);
      signs.setTimer(null);
      draw(0);
    },

    /** Advance one frame. Returns true when the player gets caught. */
    update(delta, player) {
      loudness = Math.max(1 - flatDistance(position, player.position) / HEARING_DISTANCE, 0);
      const speed = act(delta);
      model.animate(delta, speed);
      if (state === 'clean') poseCleaning();
      updateNotice(delta, player);
      signs.setSymbol(state === 'alert' || state === 'hurry' ? '?' : null);
      signs.setTimer(state === 'clean' ? 1 - stateTime / CLEAN_SECONDS : null);
      draw(delta);
      return notice === 1 || isTouching(player);
    },

    /** The moment after a catch: stand still and point at the player. */
    pointAt(delta, target) {
      turnTo(headingTo(position, target), delta);
      model.animate(delta, 0);
      model.arms[1].rotation.x = -Math.PI / 2;
      notice = 1;
      signs.setSymbol('!');
      signs.setTimer(null);
      draw(delta);
    },
  };
}
