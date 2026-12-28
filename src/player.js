// The player: a blocky character with walking, sneaking and jumping.

import * as THREE from 'three';
import { addBlock } from './blocks.js';
import { moveWithCollisions } from './physics.js';

const SIZE = { width: 0.7, height: 1.75 };
const WALK_SPEED = 4.5;
const SNEAK_SPEED = 2;
const JUMP_SPEED = 7;
const GRAVITY = 20;
const TURN_RATE = 14;
const POSE_RATE = 12;

const LEG_LENGTH = 0.6;
const TORSO_HEIGHT = 0.6;
const ARM_LENGTH = 0.6;

const COLORS = {
  skin: 0xffd23f,
  shirt: 0x7a3cff,
  stripe: 0xffffff,
  trousers: 0x2f6fde,
  shoes: 0xff5d5d,
  hat: 0xff5da2,
  face: 0x23324d,
};

/** An empty group at a joint, so that a limb swings from its top end. */
function addJoint(parent, x, y) {
  const joint = new THREE.Group();
  joint.position.set(x, y, 0);
  parent.add(joint);
  return joint;
}

/** The model faces +z, with its feet at y = 0. */
function createModel() {
  const root = new THREE.Group();

  const legs = [-0.16, 0.16].map((x) => {
    const leg = addJoint(root, x, LEG_LENGTH);
    addBlock(leg, COLORS.trousers, [0.29, 0.46, 0.3], [0, -0.23, 0]);
    addBlock(leg, COLORS.shoes, [0.3, 0.14, 0.38], [0, -0.53, 0.04]);
    return leg;
  });

  const upper = addJoint(root, 0, LEG_LENGTH);
  addBlock(upper, COLORS.shirt, [0.64, TORSO_HEIGHT, 0.34], [0, TORSO_HEIGHT / 2, 0]);
  addBlock(upper, COLORS.stripe, [0.65, 0.1, 0.35], [0, 0.2, 0]);
  addBlock(upper, COLORS.stripe, [0.65, 0.1, 0.35], [0, 0.42, 0]);

  const arms = [-0.43, 0.43].map((x) => {
    const arm = addJoint(upper, x, TORSO_HEIGHT - 0.04);
    addBlock(arm, COLORS.shirt, [0.2, 0.32, 0.26], [0, -0.14, 0]);
    addBlock(arm, COLORS.skin, [0.19, ARM_LENGTH - 0.3, 0.25], [0, -0.44, 0]);
    return arm;
  });

  const head = addJoint(upper, 0, TORSO_HEIGHT);
  addBlock(head, COLORS.skin, [0.46, 0.42, 0.42], [0, 0.23, 0]);
  addBlock(head, COLORS.face, [0.07, 0.1, 0.02], [-0.1, 0.27, 0.215]);
  addBlock(head, COLORS.face, [0.07, 0.1, 0.02], [0.1, 0.27, 0.215]);
  // A smile: a flat middle with raised corners.
  addBlock(head, COLORS.face, [0.18, 0.035, 0.02], [0, 0.12, 0.215]);
  addBlock(head, COLORS.face, [0.035, 0.05, 0.02], [-0.1, 0.145, 0.215]);
  addBlock(head, COLORS.face, [0.035, 0.05, 0.02], [0.1, 0.145, 0.215]);
  addBlock(head, COLORS.hat, [0.5, 0.14, 0.46], [0, 0.45, 0]);
  addBlock(head, COLORS.stripe, [0.14, 0.12, 0.14], [0, 0.57, 0]);

  return { root, legs, arms, upper, head };
}

export function createPlayer() {
  const model = createModel();
  const position = model.root.position;
  let verticalSpeed = 0;
  let grounded = true;
  let sneaking = false;
  let crouch = 0;
  let stride = 0;
  let swing = 0;

  function animate(delta, speed) {
    const ease = 1 - Math.exp(-POSE_RATE * delta);
    crouch += (Number(sneaking) - crouch) * ease;
    swing += ((grounded ? Math.min(speed / WALK_SPEED, 1) : 0) - swing) * ease;
    stride += speed * delta * 2.6;

    const angle = Math.sin(stride) * swing * 0.9;
    const legScale = 1 - crouch * 0.3;
    model.legs.forEach((leg, index) => {
      leg.rotation.x = index === 0 ? angle : -angle;
      leg.scale.y = legScale;
      leg.position.y = LEG_LENGTH * legScale;
    });
    model.upper.position.y = LEG_LENGTH * legScale;
    model.upper.rotation.x = crouch * 0.45;
    model.head.rotation.x = -crouch * 0.4;
    model.arms.forEach((arm, index) => {
      const walking = index === 0 ? -angle : angle;
      // Arms go up in the air, and forward on tiptoe when sneaking.
      arm.rotation.x = grounded ? walking * (1 - crouch * 0.6) - crouch * 1.1 : -2.6;
    });
  }

  return {
    object: model.root,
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
      crouch = 0;
      swing = 0;
      animate(0, 0);
    },

    /** Advance one frame. `cameraYaw` decides which way "forward" is. */
    update(delta, controls, cameraYaw, solids) {
      sneaking = controls.sneak;

      const { right, forward } = controls;
      // Diagonal movement must not be faster than straight movement.
      const length = Math.hypot(right, forward) || 1;
      const sin = Math.sin(cameraYaw);
      const cos = Math.cos(cameraYaw);
      const directionX = (right * cos - forward * sin) / length;
      const directionZ = (-right * sin - forward * cos) / length;
      const speed = sneaking ? SNEAK_SPEED : WALK_SPEED;

      if (controls.jump && grounded) verticalSpeed = JUMP_SPEED;
      verticalSpeed -= GRAVITY * delta;

      const { x: startX, z: startZ } = position;
      const result = moveWithCollisions(
        position,
        { x: directionX * speed * delta, y: verticalSpeed * delta, z: directionZ * speed * delta },
        SIZE,
        solids,
      );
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
      animate(delta, delta > 0 ? covered / delta : 0);
    },
  };
}
