// The player: a blocky character with walking, sneaking and jumping.

import * as THREE from 'three';
import { playSound } from './audio.js';
import { disposeModels } from './blocks.js';
import { createCharacter } from './character.js';
import { createPlayerFace } from './faces.js';
import { dressPlayer, getOutfitColors } from './outfits.js';
import { moveWithCollisions } from './physics.js';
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

  return {
    root,
    setLook,
    animate: (...options) => character.animate(...options),
    resetPose: () => character.resetPose(),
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

  return {
    object: model.root,
    setLook: model.setLook,
    position,
    get sneaking() {
      return sneaking;
    },
    /** True while the player is inside a hiding spot. */
    get hidden() {
      return !model.root.visible;
    },

    /** A hidden player keeps the position from which they climbed in. */
    setHidden(hidden) {
      model.root.visible = !hidden;
    },

    spawn({ x, z }) {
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
      sneaking = controls.sneak;

      const { right, forward } = controls;
      // Diagonal movement must not be faster than straight movement. A joystick
      // that is only pushed a little gives a slower walk.
      const length = Math.max(Math.hypot(right, forward), 1);
      const sin = Math.sin(cameraYaw);
      const cos = Math.cos(cameraYaw);
      const directionX = (right * cos - forward * sin) / length;
      const directionZ = (-right * sin - forward * cos) / length;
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
        const turn = Math.atan2(directionX, directionZ) - model.root.rotation.y;
        // Take the short way round.
        const shortest = Math.atan2(Math.sin(turn), Math.cos(turn));
        model.root.rotation.y += shortest * (1 - Math.exp(-TURN_RATE * delta));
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
