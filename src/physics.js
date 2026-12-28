// Collision between an upright box (the player) and solid boxes.

const GROUND_Y = 0;

function overlaps(position, size, box) {
  const half = size.width / 2;
  return (
    position.x + half > box.min.x &&
    position.x - half < box.max.x &&
    position.z + half > box.min.z &&
    position.z - half < box.max.z &&
    position.y + size.height > box.min.y &&
    position.y < box.max.y
  );
}

/**
 * Move `position` (the centre of the feet) by `delta`, stopping at solids.
 * Each axis moves on its own, which makes the player slide along walls.
 * Returns whether the move ended on something solid, or bumped into a ceiling.
 */
export function moveWithCollisions(position, delta, size, solids) {
  const half = size.width / 2;

  for (const axis of ['x', 'z']) {
    if (delta[axis] === 0) continue;
    position[axis] += delta[axis];
    for (const { box } of solids) {
      if (!overlaps(position, size, box)) continue;
      position[axis] = delta[axis] > 0 ? box.min[axis] - half : box.max[axis] + half;
    }
  }

  let grounded = false;
  let bumpedHead = false;
  position.y += delta.y;
  for (const { box } of solids) {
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
