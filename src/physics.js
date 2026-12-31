// Collision between an upright box (the player) and solid boxes.

const GROUND_Y = 0;
// Touching is not overlapping. Rounding leaves the player a hair inside a box
// after being stopped by it, which must not count as a new collision.
const TOLERANCE = 1e-5;

/**
 * Where the controls push, as { x, z } in the world. It is at most 1 long, so that
 * diagonal movement is not faster than straight movement. A joystick that is only
 * pushed a little gives less. `cameraYaw` decides which way "forward" is.
 */
export function getPushDirection({ right, forward }, cameraYaw) {
  const length = Math.max(Math.hypot(right, forward), 1);
  const sin = Math.sin(cameraYaw);
  const cos = Math.cos(cameraYaw);
  return {
    x: (right * cos - forward * sin) / length,
    z: (-right * sin - forward * cos) / length,
  };
}

function overlaps(position, size, box) {
  const half = size.width / 2 - TOLERANCE;
  return (
    position.x + half > box.min.x &&
    position.x - half < box.max.x &&
    position.z + half > box.min.z &&
    position.z - half < box.max.z &&
    position.y + size.height - TOLERANCE > box.min.y &&
    position.y + TOLERANCE < box.max.y
  );
}

/** Move along one axis. Returns the solids that the player was outside before. */
function moveAlong(position, axis, distance, size, solids) {
  const outside = solids.filter(({ box }) => !overlaps(position, size, box));
  position[axis] += distance;
  return outside;
}

/**
 * Move `position` (the centre of the feet) by `delta`, stopping at solids.
 * Each axis moves on its own, which makes the player slide along walls. A solid
 * only stops a move that enters it. Pushing the player out of a solid they were
 * already in could throw them across the room, or on top of an endless wall.
 * Returns whether the move ended on something solid, or bumped into a ceiling.
 */
export function moveWithCollisions(position, delta, size, solids) {
  const half = size.width / 2;

  for (const axis of ['x', 'z']) {
    if (delta[axis] === 0) continue;
    const outside = moveAlong(position, axis, delta[axis], size, solids);
    for (const { box } of outside) {
      if (!overlaps(position, size, box)) continue;
      position[axis] = delta[axis] > 0 ? box.min[axis] - half : box.max[axis] + half;
    }
  }

  let grounded = false;
  let bumpedHead = false;
  const outside = moveAlong(position, 'y', delta.y, size, solids);
  for (const { box } of outside) {
    if (!overlaps(position, size, box)) continue;
    if (delta.y > 0) {
      position.y = box.min.y - size.height;
      bumpedHead = true;
    } else {
      position.y = box.max.y;
      grounded = true;
    }
  }
  if (position.y <= GROUND_Y) {
    position.y = GROUND_Y;
    grounded = true;
  }
  return { grounded, bumpedHead };
}
