// Drives the car of src/car.js like a player who looks where the road goes.

/** The controls that turn the car towards { x, z } in the world, and drive there. */
export function steerTowards(car, { x, z }) {
  const turn = Math.atan2(x, z) - car.heading;
  const left = Math.atan2(Math.sin(turn), Math.cos(turn));
  return { right: Math.max(-1, Math.min(1, -left * 3)), forward: 1 };
}
