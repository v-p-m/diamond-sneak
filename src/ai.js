// One homeowner: walks a round through the house, looks for the player, goes to
// clean up when there is a mess, and comes to look when there is a noise. Who
// takes care of what in a house with two of them is decided in src/homeowners.js.

import * as THREE from 'three';
import { playSound } from './audio.js';
import { createCharacter } from './character.js';
import { createHomeownerFace } from './faces.js';
import { createPathFinder } from './floorplan.js';
import { dressHomeowner } from './outfits.js';
import { createSigns } from './signs.js';
import { createVision } from './vision.js';

const HURRY_SPEED = 2.4;
const TURN_SPEED = 3.5;
export const BODY_RADIUS = 0.4;
// A little bigger than the player.
const SIZE = 1.08;
const SIGN_HEIGHT = 2.65;

const LOOK_SECONDS = 2;
const LOOK_ANGLE = 0.8;
const ALERT_SECONDS = 1;
// After a noise, a moment of wondering before turning round. This is the time to
// get away.
const WONDER_SECONDS = 0.7;
const SEARCH_SECONDS = 2.5;
// Follow the noise only when it has moved this far.
const NOISE_MOVED_DISTANCE = 0.7;
// Stand next to the mess, not in it.
export const CLEAN_DISTANCE = 0.9;
const SCRUB_SPEED = 9;
// Steps and scrubbing get louder as the homeowner comes closer.
const HEARING_DISTANCE = 11;
// The music gets tenser when the homeowner is this close, up to TENSE_NEAR.
const TENSE_DISTANCE = 5.5;
const TENSE_NEAR = 0.45;
const TENSE_SEARCHING = 0.5;
const TENSE_SEEN = 0.65;

// How long the player can stay in sight. Sneaking gives more time to get away.
const NOTICE_SECONDS = 0.45;
const NOTICE_SNEAKING_SECONDS = 1;
const FORGET_SECONDS = 1.2;
// How fast the light on the floor turns yellow and back.
const CURIOSITY_RATE = 6;
// How much of the light on the floor is left in a room without a lamp, and how
// fast it changes in the doorway.
const DARK_REACH = 0.5;
const DARK_RATE = 5;
// What the mode chosen by the player changes. `speed` and `notice` multiply the
// walking speed and the time before the player is caught, and `reach` the size of
// the light. With `followsGlimpses` the homeowner comes to look where the player
// was seen.
export const MODES = {
  easy: { speed: 0.7, notice: 2, reach: 1, cleanSeconds: 9, followsGlimpses: false },
  normal: { speed: 1, notice: 1, reach: 1, cleanSeconds: 9, followsGlimpses: false },
  hard: { speed: 1.3, notice: 0.75, reach: 1.28, cleanSeconds: 6, followsGlimpses: true },
};
const TOUCH_DISTANCE = 0.7;
const PLAYER_JUMP_CLEARANCE = 1.7;

const COLORS = {
  skin: 0xffb98a,
  stripe: 0xffffff,
  shoes: 0xff8fc7,
};

const headingTo = (from, to) => Math.atan2(to.x - from.x, to.z - from.z);
const flatDistance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

/** A sleepy person in striped pyjamas, dressed by src/outfits.js. */
export function createHomeownerModel({ clothes, hat }, onStep) {
  const colors = { ...COLORS, shirt: clothes, trousers: clothes };
  const face = createHomeownerFace(colors.skin);
  const dress = (model) => dressHomeowner(model, { hat });
  const model = createCharacter({ colors, face, dress, fullSpeed: HURRY_SPEED, onStep });
  model.root.scale.setScalar(SIZE);
  return model;
}

/** `house` comes from src/house.js, and `person` is one of its `homeowners`. */
export function createHomeowner({ solids, isDarkAt }, person) {
  const { patrol, patrolSpeed } = person;
  const group = new THREE.Group();
  const model = createHomeownerModel(person, () => playSound('homeownerStep', { volume: loudness }));
  const { position, rotation } = model.root;
  const vision = createVision(solids);
  // The homeowner has a key to every door.
  const paths = createPathFinder(solids.filter(({ isDoor }) => !isDoor), BODY_RADIUS);
  const signs = createSigns();
  group.add(model.root, vision.cone, signs.group);

  // 'patrol' and 'look' are the normal round. A mess leads to 'alert', 'hurry'
  // and 'clean', and a noise or a glimpse to 'wonder', 'alert', 'approach' and 'search'.
  let state = 'patrol';
  let stateTime = 0;
  let patrolIndex = 0;
  let path = [];
  let lookHeading = 0;
  // The mess to clean, if any. It matters more than any noise.
  let mess = null;
  // The place of the mess, the noise or the glimpse.
  let target = null;
  let notice = 0;
  let hasNoticed = false;
  let curiosity = 0;
  let eyesight = 1;
  let loudness = 0;
  let rules = MODES.normal;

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
  function walk(normalSpeed, delta) {
    if (path.length === 0) return 0;
    const speed = normalSpeed * rules.speed;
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

  /** Go and look at a place, or change direction when already on the way. */
  function investigate({ x, z }) {
    if (state === 'patrol' || state === 'look' || state === 'search') {
      target = { x, z };
      enter('wonder');
    } else if (flatDistance(target, { x, z }) > NOISE_MOVED_DISTANCE) {
      target = { x, z };
      if (state === 'approach') path = paths.findPath(position, target);
    }
  }

  /** Listen for something that needs attention. */
  function listen(noise) {
    if (mess || !noise.reaches(position)) return;
    const before = state;
    investigate(noise.position);
    if (state === 'wonder' && before !== 'wonder') playSound('alert');
  }

  /** Look left and right around the heading from before. */
  function lookAround(seconds, delta) {
    turnTo(lookHeading + Math.sin((stateTime / seconds) * Math.PI * 2) * LOOK_ANGLE, delta);
  }

  /** Do what the current state needs. Returns the walking speed. */
  function act(delta, noise) {
    stateTime += delta;
    listen(noise);

    switch (state) {
      case 'patrol': {
        const speed = walk(patrolSpeed, delta);
        if (path.length === 0) {
          lookHeading = rotation.y;
          enter('look');
        }
        return speed;
      }
      case 'look':
        lookAround(LOOK_SECONDS, delta);
        if (stateTime >= LOOK_SECONDS) {
          patrolIndex = (patrolIndex + 1) % patrol.length;
          startPatrol();
        }
        return 0;
      case 'wonder':
        if (stateTime >= WONDER_SECONDS) enter('alert');
        return 0;
      case 'alert':
        turnTo(headingTo(position, target), delta);
        if (stateTime >= ALERT_SECONDS) {
          path = paths.findPath(position, target);
          enter(mess ? 'hurry' : 'approach');
        }
        return 0;
      case 'approach': {
        const speed = walk(patrolSpeed, delta);
        if (path.length === 0) {
          lookHeading = rotation.y;
          enter('search');
        }
        return speed;
      }
      case 'search':
        lookAround(SEARCH_SECONDS, delta);
        if (stateTime >= SEARCH_SECONDS) startPatrol();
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
        const progress = Math.min(stateTime / rules.cleanSeconds, 1);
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

  /** See less in a dark room. */
  function updateEyesight(delta) {
    const goal = isDarkAt(position) ? DARK_REACH : 1;
    eyesight += (goal - eyesight) * (1 - Math.exp(-DARK_RATE * delta));
    vision.setReach(rules.reach * eyesight);
  }

  function updateNotice(delta, player) {
    // Eyes are on the mess while cleaning, so the player can slip past.
    const seen =
      !player.hidden && state !== 'clean' && vision.canSee(position, rotation.y, player.position);
    if (seen && notice === 0) playSound('noticed');
    if (seen) hasNoticed = true;
    if (seen && rules.followsGlimpses && !mess) investigate(player.position);
    const noticeSeconds =
      (player.sneaking ? NOTICE_SNEAKING_SECONDS : NOTICE_SECONDS) * rules.notice;
    const rate = seen ? 1 / noticeSeconds : -1 / FORGET_SECONDS;
    notice = THREE.MathUtils.clamp(notice + rate * delta, 0, 1);
  }

  function isTouching(player) {
    return (
      !player.hidden &&
      player.position.y < PLAYER_JUMP_CLEARANCE &&
      flatDistance(position, player.position) < TOUCH_DISTANCE
    );
  }

  const isCurious = () => ['wonder', 'alert', 'hurry', 'approach', 'search'].includes(state);

  function draw(delta) {
    curiosity += (Number(isCurious()) - curiosity) * (1 - Math.exp(-CURIOSITY_RATE * delta));
    vision.cone.visible = state !== 'clean';
    vision.draw(position, rotation.y, curiosity, notice);
    signs.group.position.set(position.x, SIGN_HEIGHT, position.z);
    signs.animate(delta);
  }

  return {
    group,
    position,
    /** True once the player has been seen, even for a moment. */
    get hasNoticed() {
      return hasNoticed;
    },

    /** Whether there is a mess to clean. */
    get isBusy() {
      return mess !== null;
    },

    /** Leave everything else and clean up a mess from src/messes.js. */
    cleanUp(next) {
      mess = next;
      target = mess.spill;
      enter('alert');
      playSound('alert');
    },

    /** Take a small step to the side, unless something is in the way. */
    stepAside(dx, dz) {
      const place = { x: position.x + dx, z: position.z + dz };
      if (!paths.isFree(place)) return;
      position.x = place.x;
      position.z = place.z;
    },

    /** How close the player is to being spotted, from 0 to 1, for the music. */
    getTension(player) {
      if (notice > 0) return THREE.MathUtils.lerp(TENSE_SEEN, 1, notice);
      // Busy with a mess.
      if (mess) return 0;
      const closeness = Math.max(1 - flatDistance(position, player.position) / TENSE_DISTANCE, 0);
      // A hiding spot is safe.
      if (player.hidden) return closeness * TENSE_NEAR * 0.5;
      return Math.max(closeness * TENSE_NEAR, isCurious() ? TENSE_SEARCHING : 0);
    },

    /** Go back to the start of the round. `mode` is a key of MODES. */
    reset({ mode }) {
      rules = MODES[mode];
      eyesight = 1;
      vision.setReach(rules.reach);
      position.set(patrol[0].x, 0, patrol[0].z);
      patrolIndex = 1 % patrol.length;
      rotation.y = headingTo(position, patrol[patrolIndex]);
      mess = null;
      target = null;
      notice = 0;
      hasNoticed = false;
      curiosity = 0;
      startPatrol();
      model.setExpression('calm');
      model.resetPose();
      signs.setSymbol(null);
      signs.setTimer(null);
      draw(0);
    },

    /**
     * Advance one frame. `noise` comes from src/noise.js. Returns true when the
     * player gets caught.
     */
    update(delta, player, noise) {
      loudness = Math.max(1 - flatDistance(position, player.position) / HEARING_DISTANCE, 0);
      const speed = act(delta, noise);
      model.setExpression(notice > 0.2 ? 'alarmed' : isCurious() ? 'curious' : 'calm');
      model.animate(delta, speed);
      if (state === 'clean') poseCleaning();
      updateEyesight(delta);
      updateNotice(delta, player);
      signs.setSymbol(isCurious() ? '?' : null);
      signs.setTimer(state === 'clean' ? 1 - stateTime / rules.cleanSeconds : null);
      draw(delta);
      return notice === 1 || isTouching(player);
    },

    /** The moment after a catch: stand still and point at the player. */
    pointAt(delta, target) {
      turnTo(headingTo(position, target), delta);
      model.setExpression('alarmed');
      model.animate(delta, 0);
      model.arms[1].rotation.x = -Math.PI / 2;
      notice = 1;
      signs.setSymbol('!');
      signs.setTimer(null);
      draw(delta);
    },
  };
}
