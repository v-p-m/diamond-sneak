// The stairs between the two storeys. Climbing goes by itself: E sends the player
// to the other end, see src/player.js. The homeowner walks them during the round.

import * as THREE from 'three';
import { addBlock, mergeBlocks } from './blocks.js';
import { createHighlight, createIcon } from './highlight.js';
import { STOREY_HEIGHT } from './storeys.js';

/** The size of the stairs, and of the opening in the floor above them. */
export const STAIRS = { width: 1.4, length: 3.8 };
const STEPS = 10;
// Where the homeowner stands before and after climbing, from the end of the stairs.
const LANDING_DISTANCE = 0.6;
// Where the player starts to climb.
const ENTRY_DISTANCE = 0.3;
const RAILING_HEIGHT = 0.9;
const WARNING_HEIGHT = 2;

const WOOD = 0xc98a4b;
const CARPET = 0xff5d5d;
const WHITE = 0xffffff;

/** The lowest step is towards +z. */
function createSteps() {
  const model = new THREE.Group();
  const depth = STAIRS.length / STEPS;
  const rise = STOREY_HEIGHT / STEPS;
  for (let step = 0; step < STEPS; step += 1) {
    const top = (step + 1) * rise;
    const z = STAIRS.length / 2 - (step + 0.5) * depth;
    // The highest step stays just under the floor.
    addBlock(model, step % 2 === 0 ? WOOD : 0xd79a5c, [STAIRS.width, top - 0.03, depth], [0, (top - 0.03) / 2, z]);
    addBlock(model, CARPET, [STAIRS.width * 0.6, 0.02, depth], [0, top - 0.02, z]);
    addBlock(model, CARPET, [STAIRS.width * 0.6, rise, 0.02], [0, top - rise / 2 - 0.01, z + depth / 2 + 0.01]);
  }
  return model;
}

/** A fence around the opening, on all sides but the one where the stairs arrive. */
function createRailing() {
  const model = new THREE.Group();
  const [x, z] = [STAIRS.width / 2 - 0.05, STAIRS.length / 2 - 0.05];
  for (const side of [-x, x]) {
    addBlock(model, WOOD, [0.1, 0.1, STAIRS.length], [side, RAILING_HEIGHT - 0.05, 0]);
    for (let post = 0; post <= 6; post += 1) {
      addBlock(model, WHITE, [0.07, RAILING_HEIGHT - 0.1, 0.07], [side, (RAILING_HEIGHT - 0.1) / 2, z - (post * z) / 3]);
    }
  }
  addBlock(model, WOOD, [STAIRS.width, 0.1, 0.1], [0, RAILING_HEIGHT - 0.05, z]);
  addBlock(model, WHITE, [0.07, RAILING_HEIGHT - 0.1, 0.07], [0, (RAILING_HEIGHT - 0.1) / 2, z]);
  return model;
}

/** `x` and `z` are the middle. The lowest step faces the way that `turn` says. */
export function createStairs({ x, z, turn = 0 }) {
  const angle = (turn * Math.PI) / 2;
  const [frontX, frontZ] = [Math.round(Math.sin(angle)), Math.round(Math.cos(angle))];
  /** A place on the middle line, measured from the middle towards the lowest step. */
  const along = (distance, y) => ({ x: x + frontX * distance, y, z: z + frontZ * distance });

  /** The box around a part of the stairs, between two distances. */
  function createBox(from, to, bottom, top) {
    const [a, b] = [along(from, bottom), along(to, top)];
    const [sideX, sideZ] = [(Math.abs(frontZ) * STAIRS.width) / 2, (Math.abs(frontX) * STAIRS.width) / 2];
    return new THREE.Box3(
      new THREE.Vector3(Math.min(a.x, b.x) - sideX, bottom, Math.min(a.z, b.z) - sideZ),
      new THREE.Vector3(Math.max(a.x, b.x) + sideX, top, Math.max(a.z, b.z) + sideZ),
    );
  }

  function place(model, y) {
    mergeBlocks(model);
    model.position.set(x, y, z);
    model.rotation.y = angle;
    return model;
  }

  const half = STAIRS.length / 2;
  const steps = place(createSteps(), 0);
  const railing = place(createRailing(), STOREY_HEIGHT);

  function createEnd(storey, object) {
    const side = storey === 0 ? 1 : -1;
    const y = storey * STOREY_HEIGHT;
    const bounds = createBox(side * half, side * (half - 0.3), y, y + 1.2);
    const highlight = createHighlight(object, bounds, storey === 0 ? 'up' : 'down');
    // Somebody is on the way to this end.
    const warning = createIcon('footsteps');
    const { x: warningX, z: warningZ } = along(side * half, y);
    warning.position.set(warningX, y + WARNING_HEIGHT, warningZ);
    warning.visible = false;
    let time = 0;
    return {
      storey,
      bounds,
      parts: [highlight.icon, warning],
      landing: along(side * (half + LANDING_DISTANCE), y),
      entry: along(side * (half + ENTRY_DISTANCE), y),
      setHighlighted: highlight.setActive,
      setWarning(visible) {
        warning.visible = visible;
      },
      reset() {
        highlight.reset();
        warning.visible = false;
      },
      animate(delta) {
        time += delta;
        highlight.animate(delta);
        warning.scale.setScalar(0.85 + Math.sin(time * 9) * 0.1);
      },
    };
  }

  return {
    steps,
    railing,
    /** What stops the player downstairs, and the opening in the floor upstairs. */
    stepsBounds: createBox(-half, half, 0, STOREY_HEIGHT),
    openingBounds: createBox(-half, half, STOREY_HEIGHT, STOREY_HEIGHT + RAILING_HEIGHT),
    /** The lower and the upper end, in the order of the storeys. */
    ends: [createEnd(0, steps), createEnd(1, railing)],
    /** How high somebody on the stairs is. */
    getHeight(position) {
      const fromMiddle = (position.x - x) * frontX + (position.z - z) * frontZ;
      return THREE.MathUtils.clamp(0.5 - fromMiddle / STAIRS.length, 0, 1) * STOREY_HEIGHT;
    },
  };
}
