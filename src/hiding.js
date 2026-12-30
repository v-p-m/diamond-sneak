// Hiding spots: furniture that the player can climb into.

import { createArrow } from './blocks.js';
import { createHighlight } from './highlight.js';

const WOBBLE_SECONDS = 0.5;

export function createHidingSpot({ object, bounds }) {
  // Shows where the player is while the character is out of sight.
  const arrow = createArrow(0xff5da2);
  arrow.visible = false;
  bounds.getCenter(arrow.position);
  const highlight = createHighlight(object, bounds, 'hide');
  let wobble = 0;
  let time = 0;

  return {
    bounds,
    arrow,
    icon: highlight.icon,
    setHighlighted: highlight.setActive,

    reset() {
      arrow.visible = false;
      wobble = 0;
      object.scale.setScalar(1);
      highlight.reset();
    },

    setOccupied(occupied) {
      arrow.visible = occupied;
      wobble = 1;
    },

    animate(delta) {
      time += delta;
      highlight.animate(delta);
      arrow.position.y = bounds.max.y + 0.25 + Math.abs(Math.sin(time * 4)) * 0.2;
      arrow.rotation.y = time * 2;
      wobble = Math.max(wobble - delta / WOBBLE_SECONDS, 0);
      const squash = Math.sin(wobble * Math.PI * 4) * wobble * 0.06;
      object.scale.set(1 + squash, 1 - squash, 1 + squash);
    },
  };
}
