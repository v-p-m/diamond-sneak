// Hiding spots: furniture that the player can climb into.

import { createArrow } from './blocks.js';
import { createHighlight } from './highlight.js';
import { createOutline } from './outline.js';
import { createPeek } from './peek.js';

const WOBBLE_SECONDS = 0.5;

export function createHidingSpot({ object, bounds }) {
  // Shows where the player is while the character is out of sight.
  const arrow = createArrow(0xff5da2);
  arrow.visible = false;
  bounds.getCenter(arrow.position);
  const highlight = createHighlight(object, bounds, 'hide');
  const outline = createOutline(object.children[0]);
  const peek = createPeek(object.userData.peek);
  // On the furniture itself, so that they wobble with it.
  object.add(outline.object, peek.sprite);
  let wobble = 0;
  let time = 0;
  let hiddenSeconds = 0;

  function showPlayer(shown) {
    for (const part of [arrow, outline.object, peek.sprite]) part.visible = shown;
    hiddenSeconds = 0;
  }

  return {
    bounds,
    arrow,
    icon: highlight.icon,
    setHighlighted: highlight.setActive,

    reset() {
      showPlayer(false);
      wobble = 0;
      object.scale.setScalar(1);
      highlight.reset();
    },

    setOccupied(occupied) {
      showPlayer(occupied);
      wobble = 1;
    },

    animate(delta) {
      time += delta;
      highlight.animate(delta);
      if (arrow.visible) {
        hiddenSeconds += delta;
        outline.animate(hiddenSeconds);
        peek.animate(hiddenSeconds);
      }
      arrow.position.y = bounds.max.y + 0.25 + Math.abs(Math.sin(time * 4)) * 0.2;
      arrow.rotation.y = time * 2;
      wobble = Math.max(wobble - delta / WOBBLE_SECONDS, 0);
      const squash = Math.sin(wobble * Math.PI * 4) * wobble * 0.06;
      object.scale.set(1 + squash, 1 - squash, 1 + squash);
    },
  };
}
