// One homeowner: walks a round through the house, looks for the player, goes to
// clean up when there is a mess, and comes to look when there is a noise. Who
// takes care of what in a house with two of them is decided in src/homeowners.js,
// who makes way and when they chat in src/meetings.js, and who may use the stairs
// in src/stairs-turns.js.

import * as THREE from 'three';
import { playSound } from './audio.js';
import { createSpeech } from './chat.js';
import { createCharacter } from './character.js';
import { createHomeownerFace } from './faces.js';
import { dressBaker, dressHomeowner } from './outfits.js';
import { createRouteFinder } from './routes.js';
import { createSigns } from './signs.js';
import { getFloorY, getStorey, isSameStorey } from './storeys.js';
import { createVision } from './vision.js';

const HURRY_SPEED = 2.4;
const TURN_SPEED = 3.5;
export const BODY_RADIUS = 0.4;
// Nobody takes a step that brings them closer than this to somebody else.
export const KEEP_DISTANCE = 0.85;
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
// How fast the hands move while talking.
const TALK_SPEED = 7;
// And while waving a caught player off.
const SHOO_SPEED = 13;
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
// How far from the stairs the sign on the other storey starts to warn.
const STAIRS_WARNING_DISTANCE = 3;
const TOUCH_DISTANCE = 0.7;
const PLAYER_JUMP_CLEARANCE = 1.7;

const COLORS = {
  skin: 0xffb98a,
  stripe: 0xffffff,
  shoes: 0xff8fc7,
};

const headingTo = (from, to) => Math.atan2(to.x - from.x, to.z - from.z);
const flatDistance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

/**
 * A sleepy person in striped pyjamas, or the clerk of a bakery when `isBaker`, dressed by
 * src/outfits.js.
 */
export function createHomeownerModel({ clothes, hat, isBaker = false }, onStep) {
  const colors = { ...COLORS, shirt: clothes, trousers: clothes };
  if (isBaker) Object.assign(colors, { stripe: clothes, trousers: 0x4b5b78, shoes: 0xffffff });
  const face = createHomeownerFace(colors.skin);
  const dress = (model) => (isBaker ? dressBaker : dressHomeowner)(model, { hat });
  const model = createCharacter({ colors, face, dress, fullSpeed: HURRY_SPEED, onStep });
  model.root.scale.setScalar(SIZE);
  return model;
}

/** `house` comes from src/house.js, and `person` is one of its `homeowners`. */
export function createHomeowner({ storeys, stairs, isDarkAt }, person) {
  const { patrol, patrolSpeed } = person;
  const group = new THREE.Group();
  const model = createHomeownerModel(person, () => playSound('homeownerStep', { volume: loudness }));
  const { position, rotation } = model.root;
  // One for each storey.
  const visions = storeys.map(({ solids }) => createVision(solids));
  const getVision = () => visions[getStorey(position)];
  const routes = createRouteFinder({ storeys, stairs }, BODY_RADIUS);
  const signs = createSigns();
  group.add(model.root, ...visions.map(({ cone }) => cone), signs.group);

  const speech = createSpeech(person.voice);

  // 'patrol' and 'look' are the normal round, and 'chat' is a break from it. A mess leads to 'alert', 'hurry'
  // and 'clean', and a noise or a glimpse to 'wonder', 'alert', 'approach' and 'search'.
  let state = 'patrol';
  let stateTime = 0;
  let patrolIndex = 0;
  let path = [];
  // The way to a place where somebody else can pass, or null. Everything else
  // waits until goOn() is called.
  let aside = null;
  // Where the other people of the house are.
  let others = [];
  // Whether one of them stopped the last step.
  let blocked = false;
  // Whom they chat with, as { position, speaksFirst }.
  let partner = null;
  let wasLooking = false;
  // The other end of the stairs while walking on them, or null.
  let climb = null;
  // From src/stairs-turns.js, in a house with two people.
  let stairsRules = { mayClimb: true, keepOff: [] };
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
    aside = null;
  }

  /** Find a way from here. On the stairs it starts with the rest of them. */
  function findWay(to) {
    return climb ? [climb, ...routes.findRoute(climb, to)] : routes.findRoute(position, to);
  }

  function startPatrol() {
    path = findWay(patrol[patrolIndex]);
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

  const flatStep = (x, z) => ({ x: position.x + x, y: position.y, z: position.z + z });

  /** Whether a step would bump into somebody. A step away from them is fine. */
  const isBlocked = (place) =>
    others.some((other) => {
      const distance = flatDistance(place, other);
      return (
        isSameStorey(position, other) &&
        distance < KEEP_DISTANCE &&
        distance < flatDistance(position, other)
      );
    });

  /** Whether a step would get in the way of somebody else at the stairs. */
  const isKeptOff = (place) =>
    stairsRules.keepOff.some((spot) => {
      const distance = flatDistance(place, spot);
      return (
        isSameStorey(position, spot) &&
        distance < spot.distance &&
        distance < flatDistance(position, spot)
      );
    });

  /** Walk along `way`. Returns the speed, which is 0 at the end. */
  function walk(way, normalSpeed, delta, player) {
    if (way.length === 0) return 0;
    const speed = normalSpeed * rules.speed;
    const [next] = way;
    if (next.climb && !climb) {
      // Let the player come out first.
      if (player.climbing || !stairsRules.mayClimb) return 0;
      climb = next;
    }
    const distance = flatDistance(position, next);
    const remainingTurn = distance > 0 ? turnTo(headingTo(position, next), delta) : 0;
    // Slow down in turns, and turn on the spot when facing the other way.
    const pace = speed * Math.max(Math.cos(remainingTurn), 0) ** 3;
    const step = Math.min(pace * delta, distance);
    if (distance > 0) {
      const place = flatStep(
        ((next.x - position.x) / distance) * step,
        ((next.z - position.z) / distance) * step,
      );
      // Nobody stops on the stairs.
      blocked = !climb && isBlocked(place);
      if (blocked || (!climb && isKeptOff(place))) return 0;
      position.x = place.x;
      position.z = place.z;
    }
    if (climb) position.y = stairs.getHeight(position);
    if (distance - step < 0.01) {
      if (climb) position.y = climb.y;
      climb = null;
      way.shift();
    }
    return pace;
  }

  /** Go and look at a place, or change direction when already on the way. */
  function investigate(place) {
    const next = { x: place.x, y: getFloorY(place), z: place.z };
    if (state === 'patrol' || state === 'look' || state === 'chat' || state === 'search') {
      target = next;
      enter('wonder');
    } else if (!isSameStorey(target, next) || flatDistance(target, next) > NOISE_MOVED_DISTANCE) {
      target = next;
      if (state === 'approach') path = findWay(target);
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

  /** The normal walking speed of the current state. */
  const getSpeed = () => (mess ? HURRY_SPEED : patrolSpeed);

  /** Where the current walk leads to, or null when there is none. */
  function getGoal() {
    if (state === 'patrol') return patrol[patrolIndex];
    return state === 'approach' || state === 'hurry' ? target : null;
  }

  /** Whether somebody stands on the place to look at, so that this is near enough. */
  const isGoalTaken = () =>
    path.length === 1 &&
    flatDistance(position, path[0]) < KEEP_DISTANCE * 2 &&
    others.some((other) => isSameStorey(position, other) && flatDistance(other, path[0]) < KEEP_DISTANCE);

  /** Do what the current state needs. Returns the walking speed. */
  function act(delta, player, noise) {
    listen(noise);
    if (aside) return walk(aside, getSpeed(), delta, player);
    stateTime += delta;

    switch (state) {
      case 'patrol': {
        const speed = walk(path, getSpeed(), delta, player);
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
      case 'chat':
        turnTo(headingTo(position, partner.position), delta);
        return 0;
      case 'wonder':
        if (stateTime >= WONDER_SECONDS) enter('alert');
        return 0;
      case 'alert':
        turnTo(headingTo(position, target), delta);
        if (stateTime >= ALERT_SECONDS) {
          path = findWay(target);
          enter(mess ? 'hurry' : 'approach');
        }
        return 0;
      case 'approach': {
        const speed = walk(path, getSpeed(), delta, player);
        if (path.length === 0 || isGoalTaken()) {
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
        const speed = walk(path, getSpeed(), delta, player);
        // Only the last straight line can end next to the mess.
        const arrived =
          path.length === 1 && !climb && flatDistance(position, mess.spill) <= CLEAN_DISTANCE;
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

  /** Wave the hands while talking. */
  function poseTalking() {
    model.arms.forEach((arm, index) => {
      arm.rotation.x = -0.75 + Math.sin(stateTime * TALK_SPEED + index * 2) * 0.35;
    });
  }

  /** Go on with the round after a chat. */
  function stopChatting() {
    if (state !== 'chat') return;
    if (wasLooking) patrolIndex = (patrolIndex + 1) % patrol.length;
    startPatrol();
  }

  /** See less in a dark room. */
  function updateEyesight(delta) {
    const goal = isDarkAt(position) ? DARK_REACH : 1;
    eyesight += (goal - eyesight) * (1 - Math.exp(-DARK_RATE * delta));
    visions.forEach((vision) => vision.setReach(rules.reach * eyesight));
  }

  function updateNotice(delta, player) {
    // Eyes are on the mess while cleaning, so the player can slip past.
    const seen =
      !player.hidden &&
      !player.safe &&
      !climb &&
      state !== 'clean' &&
      isSameStorey(position, player.position) &&
      getVision().canSee(position, rotation.y, player.position);
    if (seen && notice === 0) playSound('noticed');
    if (seen) hasNoticed = true;
    if (seen) stopChatting();
    if (seen && rules.followsGlimpses && !mess) investigate(player.position);
    const noticeSeconds =
      (player.sneaking ? NOTICE_SNEAKING_SECONDS : NOTICE_SECONDS) * rules.notice;
    const rate = seen ? 1 / noticeSeconds : -1 / FORGET_SECONDS;
    notice = THREE.MathUtils.clamp(notice + rate * delta, 0, 1);
  }

  function isTouching(player) {
    return (
      !player.hidden &&
      !player.safe &&
      !climb &&
      isSameStorey(position, player.position) &&
      player.position.y - position.y < PLAYER_JUMP_CLEARANCE &&
      flatDistance(position, player.position) < TOUCH_DISTANCE
    );
  }

  const isCurious = () => ['wonder', 'alert', 'hurry', 'approach', 'search'].includes(state);

  /**
   * The next climb on the way, as { distance, from, to } with the distance to the
   * stairs and the two storeys, or null.
   */
  function getClimbAhead() {
    const index = path.findIndex((point) => point.climb);
    if (climb || aside || index === -1 || getGoal() === null) return null;
    let distance = 0;
    let from = position;
    for (const point of path.slice(0, index)) {
      distance += flatDistance(from, point);
      from = point;
    }
    return { distance, from: getStorey(position), to: getStorey(path[index]) };
  }

  /** The storey that the homeowner is about to come to by the stairs, or null. */
  function getArrivalStorey() {
    if (climb) return getStorey(climb);
    const ahead = getClimbAhead();
    return ahead && ahead.distance < STAIRS_WARNING_DISTANCE ? ahead.to : null;
  }

  /** Nobody is drawn on a storey that the player does not see. */
  function updateVisibility(player) {
    group.visible = climb !== null || isSameStorey(position, player.position);
  }

  function draw(delta) {
    curiosity += (Number(isCurious()) - curiosity) * (1 - Math.exp(-CURIOSITY_RATE * delta));
    // The light needs a flat floor.
    visions.forEach(({ cone }, storey) => {
      cone.visible = storey === getStorey(position) && !climb && state !== 'clean';
    });
    getVision().draw(position, rotation.y, curiosity, notice);
    signs.group.position.set(position.x, position.y + SIGN_HEIGHT, position.z);
    signs.animate(delta);
  }

  return {
    group,
    position,
    /** True once the player has been seen, even for a moment. */
    get hasNoticed() {
      return hasNoticed;
    },

    /** Whether they are on the stairs. */
    get isClimbing() {
      return climb !== null;
    },
    get arrivalStorey() {
      return getArrivalStorey();
    },
    /** Whether something has caught their attention. */
    get isCurious() {
      return isCurious();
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

    // The rest is for src/meetings.js and src/stairs-turns.js.

    get climbAhead() {
      return getClimbAhead();
    },
    /**
     * `mayClimb` tells whether the stairs are free, and `keepOff` has the places
     * to stay away from, as { x, y, z, distance }.
     */
    setStairsRules(next) {
      stairsRules = next;
    },

    /** Who goes first when two people meet: a mess before a noise before a round. */
    get urgency() {
      if (mess) return 2;
      return isCurious() ? 1 : 0;
    },
    /** In metres per second. */
    get speed() {
      return getSpeed() * rules.speed;
    },
    /** Whether they are on their way somewhere, also when somebody blocks it. */
    get isWalking() {
      return aside ? aside.length > 0 : getGoal() !== null && path.length > 0;
    },
    /** The straight lines ahead on this storey, starting from where they are. */
    get way() {
      let ahead = aside ?? (getGoal() ? path : []);
      if (climb) {
        // On the way down they are seen as downstairs, and will come out there.
        if (!isSameStorey(position, climb)) return [position];
        ahead = [{ x: climb.x, z: climb.z }, ...ahead.slice(1)];
      }
      const next = ahead.findIndex((point) => point.climb);
      return [position, ...(next === -1 ? ahead : ahead.slice(0, next))];
    },
    /** Whether somebody was in the way of their last step. */
    get isBlocked() {
      return blocked;
    },
    get isAside() {
      return aside !== null;
    },
    /** Whether they can leave what they are doing to make way. */
    get canStepAside() {
      return !climb && ['patrol', 'look', 'approach', 'search', 'hurry'].includes(state);
    },

    /** The way to the nearest place where `isGood` is true, or null. */
    findWayAside(isGood, avoid) {
      const place = routes.findPlace(position, isGood, avoid);
      // The place is on the same storey, also upstairs.
      const way = place && routes.findRoute(position, { ...place, y: getFloorY(position) }, avoid);
      return way?.length > 0 ? way : null;
    },
    stepAside(way) {
      aside = way;
    },
    /** The way to go on with, or null if there is none. */
    findWayOn(avoid) {
      const goal = getGoal();
      if (!goal) return [];
      const way = routes.findRoute(position, goal, avoid);
      return way.length > 0 ? way : null;
    },
    /** Go on along a way from findWayOn(). */
    goOn(way) {
      aside = null;
      path = way;
    },

    get canChat() {
      return !climb && !aside && notice === 0 && (state === 'patrol' || state === 'look');
    },
    get isChatting() {
      return state === 'chat';
    },
    /** Whether nothing is in the way to a place on the same storey. */
    isNextTo: (place) => isSameStorey(position, place) && routes.isClear(position, place),
    /** Stop to talk. The one who `speaksFirst` starts, and then they take turns. */
    chat(next) {
      partner = next;
      wasLooking = state === 'look';
      speech.start(next.speaksFirst);
      enter('chat');
    },
    stopChatting,

    /** How close the player is to being spotted, from 0 to 1, for the music. */
    getTension(player) {
      if (notice > 0) return THREE.MathUtils.lerp(TENSE_SEEN, 1, notice);
      // Busy with a mess.
      if (mess) return 0;
      if (!climb && !isSameStorey(position, player.position)) return 0;
      const closeness = Math.max(1 - flatDistance(position, player.position) / TENSE_DISTANCE, 0);
      // A hiding spot is safe.
      if (player.hidden) return closeness * TENSE_NEAR * 0.5;
      return Math.max(closeness * TENSE_NEAR, isCurious() ? TENSE_SEARCHING : 0);
    },

    /** `mode` is a key of MODES. It can also change during a try. */
    setMode(mode) {
      rules = MODES[mode];
    },

    /** Stand at the front door, and wave off the player at `target`. */
    showOut(delta, { x, z }, target) {
      const speed = delta > 0 ? Math.hypot(x - position.x, z - position.z) / delta : 0;
      position.set(x, 0, z);
      rotation.y = headingTo(position, target);
      group.visible = true;
      stateTime += delta;
      model.animate(delta, Math.min(speed, HURRY_SPEED));
      model.arms.forEach((arm, index) => {
        arm.rotation.x = -1.35 + Math.sin(stateTime * SHOO_SPEED + index * Math.PI) * 0.4;
      });
      visions.forEach(({ cone }) => {
        cone.visible = false;
      });
    },

    /** Go back to the start of the round. `mode` is a key of MODES. */
    reset({ mode }) {
      rules = MODES[mode];
      eyesight = 1;
      visions.forEach((vision) => vision.setReach(rules.reach));
      position.set(patrol[0].x, getFloorY(patrol[0]), patrol[0].z);
      climb = null;
      // The player starts downstairs.
      group.visible = getStorey(position) === 0;
      patrolIndex = 1 % patrol.length;
      rotation.y = headingTo(position, patrol[patrolIndex]);
      mess = null;
      target = null;
      notice = 0;
      hasNoticed = false;
      curiosity = 0;
      startPatrol();
      partner = null;
      blocked = false;
      signs.setSpeech(null);
      model.setExpression('calm');
      model.resetPose();
      signs.setSymbol(null);
      signs.setTimer(null);
      draw(0);
    },

    /**
     * Advance one frame. `noise` comes from src/noise.js, and `crowd` has the
     * positions of the other homeowners. Returns true when the player gets caught.
     */
    update(delta, player, noise, crowd = []) {
      others = crowd;
      blocked = false;
      const above = position.y - player.position.y;
      const distance = Math.hypot(flatDistance(position, player.position), above);
      loudness = Math.max(1 - distance / HEARING_DISTANCE, 0);
      const speed = act(delta, player, noise);
      model.setExpression(notice > 0.2 ? 'alarmed' : isCurious() ? 'curious' : 'calm');
      model.animate(delta, speed);
      if (state === 'clean') poseCleaning();
      const picture = state === 'chat' ? speech.update(stateTime, loudness) : null;
      if (picture) poseTalking();
      signs.setSpeech(picture);
      updateEyesight(delta);
      updateNotice(delta, player);
      updateVisibility(player);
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
      signs.setSpeech(null);
      signs.setSymbol('!');
      signs.setTimer(null);
      draw(delta);
    },
  };
}
