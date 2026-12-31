// The player: a blocky character with walking, sneaking and jumping.

import * as THREE from 'three';
import { playSound } from './audio.js';
import { disposeModels } from './blocks.js';
import { createCharacter } from './character.js';
import { createPlayerFace } from './faces.js';
import { dressPlayer, getOutfitColors } from './outfits.js';
import { getPushDirection, moveWithCollisions } from './physics.js';
import { getLook } from './wardrobe.js';

export const SIZE = { width: 0.7, height: 1.75 };
export const WALK_SPEED = 4.5;
export const SNEAK_SPEED = 2;
export const JUMP_SPEED = 7;
export const GRAVITY = 20;
const TURN_RATE = 14;
const SNEAK_STEP_VOLUME = 0.25;
// How far the player is heard, in metres. Sneaking is silent.
const RUN_NOISE_RADIUS = 3;
const LAND_NOISE_RADIUS = 4.5;
const LAND_NOISE_SECONDS = 0.3;

// After the stairs, a moment to see who is there.
const SAFE_SECONDS = 1;

// For src/kick-out.js: somersaults turn around the middle of the body.
const MIDDLE_HEIGHT = 0.9;
// How far the body sinks to sit on the ground.
const SIT_DEPTH = 0.45;

const SKIN = 0xffd23f;

/**
 * The sneaky character. `onStep` is called when a foot lands. The clothes can be
 * changed at any time: `root` stays, and the character inside it is replaced.
 */
export function createPlayerModel(onStep) {
  const root = new THREE.Group();
  let character = null;
  let worn = null;

  function setLook({ hat, outfit }) {
    if (worn?.hat === hat && worn.outfit === outfit) return;
    if (character) {
      root.remove(character.root);
      disposeModels(character.root);
    }
    worn = { hat, outfit };
    character = createCharacter({
      colors: { skin: SKIN, ...getOutfitColors(outfit) },
      face: createPlayerFace(SKIN),
      dress: (model) => dressPlayer(model, worn),
      fullSpeed: WALK_SPEED,
      onStep,
    });
    character.resetPose();
    root.add(character.root);
  }
  setLook(getLook());

  let fallTime = 0;
  /** Tumble through the air, or sit on the ground. `sit` runs from 0 to 1. */
  function poseFall(delta, { pitch, sit }) {
    fallTime += delta;
    character.animate(delta, 0, { grounded: false });
    const { root: body, legs, arms, head } = character;
    body.rotation.x = pitch;
    body.position.y = MIDDLE_HEIGHT * (1 - Math.cos(pitch)) - SIT_DEPTH * sit;
    body.position.z = -MIDDLE_HEIGHT * Math.sin(pitch);
    const lerp = THREE.MathUtils.lerp;
    legs.forEach((leg, index) => {
      const kick = Math.sin(fallTime * 18 + index * Math.PI) * 0.6;
      leg.rotation.x = lerp(kick, -Math.PI / 2, sit);
    });
    arms.forEach((arm) => {
      arm.rotation.x = lerp(arm.rotation.x, 0.45, sit);
    });
    // Dizzy.
    head.rotation.z = Math.sin(fallTime * 7) * 0.2 * sit;
  }

  /** Sit in the car, with the hands on the steering wheel. */
  function poseSit(delta) {
    character.animate(delta, 0);
    character.root.position.y = -SIT_DEPTH;
    for (const leg of character.legs) leg.rotation.x = -Math.PI / 2;
    for (const arm of character.arms) arm.rotation.x = -1.2;
  }

  return {
    root,
    setLook,
    poseSit,
    animate: (...options) => character.animate(...options),
    poseFall,
    resetPose() {
      character.root.position.set(0, 0, 0);
      character.root.rotation.x = 0;
      character.resetPose();
    },
  };
}

/** `noise` comes from src/noise.js. */
export function createPlayer(noise) {
  const model = createPlayerModel(() =>
    playSound('step', { volume: sneaking ? SNEAK_STEP_VOLUME : 1 }),
  );
  const position = model.root.position;
  let verticalSpeed = 0;
  let grounded = true;
  let sneaking = false;
  // The points that are left on the stairs.
  let climb = [];
  let safeSeconds = 0;

  /** Turn towards a direction, the short way round. */
  function turnTo(directionX, directionZ, delta) {
    const turn = Math.atan2(directionX, directionZ) - model.root.rotation.y;
    const shortest = Math.atan2(Math.sin(turn), Math.cos(turn));
    model.root.rotation.y += shortest * (1 - Math.exp(-TURN_RATE * delta));
  }

  /** Walk the stairs, without stopping at anything. */
  function climbOn(delta) {
    const [{ point, getHeight }] = climb;
    const [dx, dz] = [point.x - position.x, point.z - position.z];
    const distance = Math.hypot(dx, dz);
    const step = Math.min(WALK_SPEED * delta, distance);
    if (distance > 0) {
      turnTo(dx, dz, delta);
      position.x += (dx / distance) * step;
      position.z += (dz / distance) * step;
    }
    position.y = getHeight(position);
    if (distance - step < 1e-6) {
      position.set(point.x, point.y, point.z);
      climb.shift();
      if (climb.length === 0) safeSeconds = SAFE_SECONDS;
    }
    model.animate(delta, delta > 0 ? step / delta : 0);
  }

  return {
    object: model.root,
    setLook: model.setLook,
    position,
    get sneaking() {
      return sneaking;
    },
    /** True on the way up or down the stairs. */
    get climbing() {
      return climb.length > 0;
    },
    /** Nobody notices the player on the stairs, or for a moment after them. */
    get safe() {
      return climb.length > 0 || safeSeconds > 0;
    },
    /** True while the player is inside a hiding spot. */
    get hidden() {
      return !model.root.visible;
    },

    /** A hidden player keeps the position from which they climbed in. */
    setHidden(hidden) {
      model.root.visible = !hidden;
    },

    /** Take the stairs from src/stairs.js, starting from one of their `ends`. */
    climb({ ends, getHeight }, from) {
      const to = ends[1 - from.storey];
      climb = [
        { point: from.entry, getHeight: () => from.entry.y },
        { point: to.landing, getHeight },
      ];
      verticalSpeed = 0;
      grounded = true;
      sneaking = false;
    },

    /** Be thrown out. src/kick-out.js decides the place and the pose. */
    fall(delta, { x, y, z }, pose) {
      position.set(x, y, z);
      model.root.rotation.y = pose.turn;
      model.root.visible = true;
      sneaking = false;
      model.poseFall(delta, pose);
    },

    /** Sit in the car of src/car.js. spawn() ends it. */
    ride(delta, { x, y, z }, turn) {
      position.set(x, y, z);
      model.root.rotation.y = turn;
      sneaking = false;
      model.poseSit(delta);
    },

    spawn({ x, z }) {
      climb = [];
      safeSeconds = 0;
      position.set(x, 0, z);
      model.root.rotation.y = Math.PI;
      model.root.visible = true;
      verticalSpeed = 0;
      grounded = true;
      sneaking = false;
      model.resetPose();
    },

    /** Advance one frame. `cameraYaw` decides which way "forward" is. */
    update(delta, controls, cameraYaw, solids) {
      if (climb.length > 0) {
        climbOn(delta);
        return;
      }
      safeSeconds = Math.max(safeSeconds - delta, 0);
      sneaking = controls.sneak;

      const { right, forward } = controls;
      const { x: directionX, z: directionZ } = getPushDirection(controls, cameraYaw);
      const speed = sneaking ? SNEAK_SPEED : WALK_SPEED;

      if (controls.jump && grounded) {
        verticalSpeed = JUMP_SPEED;
        playSound('jump');
      }
      verticalSpeed -= GRAVITY * delta;

      const { x: startX, z: startZ } = position;
      const result = moveWithCollisions(
        position,
        { x: directionX * speed * delta, y: verticalSpeed * delta, z: directionZ * speed * delta },
        SIZE,
        solids,
      );
      if (result.grounded && !grounded) {
        playSound('land', { volume: sneaking ? SNEAK_STEP_VOLUME : 1 });
        if (!sneaking) noise.make(LAND_NOISE_RADIUS, LAND_NOISE_SECONDS);
      }
      grounded = result.grounded;
      if (grounded || result.bumpedHead) verticalSpeed = 0;

      if (right !== 0 || forward !== 0) {
        turnTo(directionX, directionZ, delta);
      }

      // Use the distance really covered, so legs stop when a wall is in the way.
      const covered = Math.hypot(position.x - startX, position.z - startZ);
      const coveredSpeed = delta > 0 ? covered / delta : 0;
      model.animate(delta, coveredSpeed, { sneaking, grounded });
      // A joystick that is only pushed a little is as quiet as sneaking.
      const effort = (coveredSpeed - SNEAK_SPEED) / (WALK_SPEED - SNEAK_SPEED);
      if (grounded && !sneaking && effort > 0) noise.make(RUN_NOISE_RADIUS * Math.min(effort, 1));
    },
  };
}
