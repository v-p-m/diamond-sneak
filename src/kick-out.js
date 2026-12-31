// What happens to a caught player: a somersault out of the front door, a soft
// landing on the lawn with stars around the head, and up again. Silly, and never
// scary: nobody touches the player, and nothing hurts.

import * as THREE from 'three';
import { playSound } from './audio.js';

const FLY_SECONDS = 0.85;
const BOUNCE_SECONDS = 0.35;
const SIT_SECONDS = 0.9;
const STAND_SECONDS = 0.4;
// A player in a hurry can get up this soon after sitting down.
const SHORTEST_SIT_SECONDS = 0.5;

const FLY_HEIGHT = 1.5;
const BOUNCE_HEIGHT = 0.3;
const HOP_HEIGHT = 0.35;
// How much of the way is behind at the first landing.
const FIRST_LANDING = 0.85;

// The flight starts on the step, clear of the frame of the door.
const START_DISTANCE = 0.5;
// The homeowner stands in the doorway, then backs out of the way of the door.
const HOST = { doorway: 0.55, inside: 1.75, backSeconds: 0.45 };
const DOOR_SECONDS = FLY_SECONDS + HOST.backSeconds + 0.05;

const STARS = { count: 4, radius: 0.5, height: 1.65, speed: 4, color: 0xffd43b };

const { clamp, lerp, smoothstep } = THREE.MathUtils;
/** Up and down again while `share` goes from 0 to 1. */
const arc = (share) => 4 * share * (1 - share);

/**
 * What a caught player keeps, as { kept, hint } with the number of diamonds and a
 * text key. Only easy mode lets them keep any, and never all: something has to be
 * left to go back for.
 */
export function getLoot(mode, found, total) {
  const kept = mode === 'easy' ? Math.min(found, total - 1) : 0;
  if (kept === 0) return { kept, hint: 'hint-caught' };
  return { kept, hint: kept < found ? 'hint-caught-dropped' : 'hint-caught-kept' };
}

/**
 * The player at one moment. `way` runs from 0 at the door to 1 on the lawn, `y` is
 * the height, `pitch` the somersault, `turn` the heading, and `sit` runs from 0 to 1.
 */
export function getFall(time) {
  if (time < FLY_SECONDS) {
    const share = time / FLY_SECONDS;
    return {
      way: share * FIRST_LANDING,
      y: arc(share) * FLY_HEIGHT,
      pitch: share * Math.PI * 2,
      turn: 0,
      sit: smoothstep(share, 0.6, 1),
    };
  }
  const bounce = Math.min((time - FLY_SECONDS) / BOUNCE_SECONDS, 1);
  const stand = clamp((time - FLY_SECONDS - BOUNCE_SECONDS - SIT_SECONDS) / STAND_SECONDS, 0, 1);
  return {
    way: lerp(FIRST_LANDING, 1, bounce),
    y: arc(bounce) * BOUNCE_HEIGHT + arc(stand) * HOP_HEIGHT,
    pitch: 0,
    // Towards the house, ready to go in again.
    turn: stand * Math.PI,
    sit: 1 - smoothstep(stand, 0, 0.6),
  };
}

function createStars() {
  const shape = new THREE.Shape();
  for (let index = 0; index < 10; index += 1) {
    const angle = (index / 10) * Math.PI * 2;
    const radius = index % 2 === 0 ? 0.13 : 0.06;
    shape[index === 0 ? 'moveTo' : 'lineTo'](Math.sin(angle) * radius, Math.cos(angle) * radius);
  }
  shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: 0.05, bevelEnabled: false });
  const material = new THREE.MeshLambertMaterial({ color: STARS.color, emissive: STARS.color, emissiveIntensity: 0.4 });
  const group = new THREE.Group();
  for (let index = 0; index < STARS.count; index += 1) {
    const star = new THREE.Mesh(geometry, material);
    const angle = (index / STARS.count) * Math.PI * 2;
    star.position.set(Math.sin(angle) * STARS.radius, 0, Math.cos(angle) * STARS.radius);
    star.rotation.y = angle;
    group.add(star);
  }
  group.visible = false;
  return group;
}

/** Lives as long as the game. `player` comes from src/player.js. */
export function createKickOut(player) {
  const stars = createStars();
  let time = null;
  let house = null;
  let homeowners = null;

  const isAfter = (moment, before) => before < moment && time >= moment;

  return {
    /** The stars around the head. */
    object: stars,
    get active() {
      return time !== null;
    },

    /** Forget a flight that was going on, for a new house. */
    reset() {
      time = null;
      stars.visible = false;
    },

    /** Start in a tidy house. homeowners.sendHome() has been called. */
    start(where) {
      ({ house, homeowners } = where);
      time = 0;
      house.exit.open({ silent: true });
      playSound('kickOut');
      this.update(0, false);
    },

    /**
     * Advance one frame. `isEager` tells that the player wants to go on. Returns true
     * at the end, when the player stands in the yard and the door is open again.
     */
    update(delta, isEager) {
      const { exit, yardSpawn } = house;
      const before = time;
      time += delta;
      const sitting = time - FLY_SECONDS - BOUNCE_SECONDS;
      if (isEager && sitting >= SHORTEST_SIT_SECONDS) {
        time = Math.max(time, FLY_SECONDS + BOUNCE_SECONDS + SIT_SECONDS);
      }

      if (isAfter(FLY_SECONDS, before)) playSound('boing');
      if (isAfter(DOOR_SECONDS, before)) exit.close();

      const doorstep = exit.bounds.getCenter(new THREE.Vector3()).z;
      const fall = getFall(time);
      const position = {
        x: yardSpawn.x,
        y: fall.y,
        z: lerp(doorstep + START_DISTANCE, yardSpawn.z, fall.way),
      };
      const back = clamp((time - FLY_SECONDS) / HOST.backSeconds, 0, 1);
      homeowners.showOut(
        delta,
        { x: yardSpawn.x, z: doorstep - lerp(HOST.doorway, HOST.inside, back) },
        position,
      );

      if (sitting < SIT_SECONDS + STAND_SECONDS) {
        player.fall(delta, position, fall);
        stars.visible = time >= FLY_SECONDS && sitting < SIT_SECONDS;
        stars.position.set(position.x, position.y + STARS.height, position.z);
        stars.rotation.y += STARS.speed * delta;
        return false;
      }
      this.reset();
      player.spawn(yardSpawn);
      // Nobody locked it. The homeowner is back on the round behind it.
      exit.open();
      return true;
    },
  };
}
