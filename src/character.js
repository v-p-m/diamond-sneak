// The blocky character model and its animation, shared by the player and the
// homeowner. Their faces and outfits are in src/faces.js and src/outfits.js.

import * as THREE from 'three';
import { addBlock, mergeBlocks } from './blocks.js';

const POSE_RATE = 12;

const LEG_LENGTH = 0.6;
const TORSO_HEIGHT = 0.6;
const ARM_LENGTH = 0.6;

const BREATH_SPEED = 2.6;
const BLINK_EVERY_SECONDS = 3.4;
const BLINK_SECONDS = 0.13;

/** An empty group at a joint, so that a limb swings from its top end. */
function addJoint(parent, x, y) {
  const joint = new THREE.Group();
  joint.position.set(x, y, 0);
  parent.add(joint);
  return joint;
}

function createModel(colors, face) {
  const root = new THREE.Group();

  const legs = [-0.16, 0.16].map((x) => {
    const leg = addJoint(root, x, LEG_LENGTH);
    addBlock(leg, colors.trousers, [0.29, 0.46, 0.3], [0, -0.23, 0]);
    addBlock(leg, colors.shoes, [0.3, 0.14, 0.38], [0, -0.53, 0.04]);
    return leg;
  });

  const upper = addJoint(root, 0, LEG_LENGTH);
  addBlock(upper, colors.shirt, [0.64, TORSO_HEIGHT, 0.34], [0, TORSO_HEIGHT / 2, 0]);
  addBlock(upper, colors.stripe, [0.65, 0.1, 0.35], [0, 0.2, 0]);
  addBlock(upper, colors.stripe, [0.65, 0.1, 0.35], [0, 0.42, 0]);

  const arms = [-0.43, 0.43].map((x) => {
    const arm = addJoint(upper, x, TORSO_HEIGHT - 0.04);
    addBlock(arm, colors.shirt, [0.2, 0.32, 0.26], [0, -0.14, 0]);
    addBlock(arm, colors.skin, [0.19, ARM_LENGTH - 0.3, 0.25], [0, -0.44, 0]);
    return arm;
  });

  const head = addJoint(upper, 0, TORSO_HEIGHT);
  addBlock(head, colors.skin, [0.46, 0.42, 0.42], [0, 0.23, 0]);
  const picture = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.42), face.material);
  picture.position.set(0, 0.23, 0.212);
  picture.receiveShadow = true;
  head.add(picture);

  return { root, legs, arms, upper, head };
}

/**
 * `face` comes from src/faces.js, and `dress` adds clothes to the joints of the
 * model. The model faces +z, with its feet at y = 0. Its legs swing fully at
 * `fullSpeed`, in metres per second. `onStep` is called when a foot lands.
 */
export function createCharacter({ colors, face, dress, fullSpeed, onStep }) {
  const model = createModel(colors, face);
  dress(model);
  [...model.legs, ...model.arms, model.head].forEach((joint) => mergeBlocks(joint));
  // The head and the arms are inside the upper body, and move on their own.
  mergeBlocks(model.upper, { deep: false });
  let crouch = 0;
  let stride = 0;
  let swing = 0;
  let time = 0;
  let expression = 'calm';

  // A foot lands when the legs are farthest apart, twice per full swing.
  const countSteps = () => Math.floor(stride / Math.PI + 0.5);

  function animate(delta, speed, { sneaking = false, grounded = true } = {}) {
    time += delta;
    const ease = 1 - Math.exp(-POSE_RATE * delta);
    crouch += (Number(sneaking) - crouch) * ease;
    swing += ((grounded ? Math.min(speed / fullSpeed, 1) : 0) - swing) * ease;
    const stepsBefore = countSteps();
    stride += speed * delta * 2.6;
    if (grounded && countSteps() !== stepsBefore) onStep();

    const angle = Math.sin(stride) * swing * 0.9;
    const legScale = 1 - crouch * 0.3;
    model.legs.forEach((leg, index) => {
      leg.rotation.x = index === 0 ? angle : -angle;
      leg.scale.y = legScale;
      leg.position.y = LEG_LENGTH * legScale;
    });
    // Breathe when standing still, and bounce with every step when walking.
    const breath = Math.sin(time * BREATH_SPEED);
    const idle = 1 - swing;
    const bounce = Math.abs(Math.cos(stride)) * swing * 0.06;
    model.upper.position.y = LEG_LENGTH * legScale + bounce + breath * idle * 0.014;
    model.upper.rotation.y = Math.sin(stride) * swing * 0.1;
    model.upper.rotation.z = Math.cos(stride) * swing * 0.03;
    model.upper.rotation.x = crouch * 0.45;
    model.head.rotation.x = -crouch * 0.4 + breath * idle * 0.025;
    model.head.rotation.z = Math.sin(time * 0.9) * idle * 0.05;
    model.arms.forEach((arm, index) => {
      const walking = index === 0 ? -angle : angle;
      // Arms go up in the air, and forward on tiptoe when sneaking.
      arm.rotation.x = grounded ? walking * (1 - crouch * 0.6) - crouch * 1.1 : -2.6;
      // Relaxed arms move a little away from the body with every breath.
      arm.rotation.z = (index === 0 ? -1 : 1) * (0.05 + breath * idle * 0.03);
    });

    const blinking = expression === 'calm' && time % BLINK_EVERY_SECONDS < BLINK_SECONDS;
    face.show(blinking ? 'blink' : expression);
  }

  return {
    ...model,
    animate,
    /** Pick one of the expressions of the face. */
    setExpression(next) {
      expression = next;
    },
    /** Stand still at once, without easing. */
    resetPose() {
      crouch = 0;
      swing = 0;
      animate(0, 0);
    },
  };
}
