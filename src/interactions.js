// Decides what the E key does right now: hide, leave, mess up,
// open a lock, switch off a light or escape.

import * as THREE from 'three';
import { playSound } from './audio.js';

// Measured from the middle of the player to the nearest side of the object.
const REACH = 1.1;
const CHEST_HEIGHT = 1;

export function createInteractions({ house, player, diamonds, onEscape }) {
  const ray = new THREE.Ray();
  const nearest = new THREE.Vector3();
  const hit = new THREE.Vector3();
  let hidingSpot = null;
  // What the twist of a daily challenge takes away.
  let without = null;

  /** Distance to the object along the floor, or Infinity if a wall is between. */
  function distanceTo(bounds) {
    ray.origin.copy(player.position);
    ray.origin.y += CHEST_HEIGHT;
    bounds.clampPoint(ray.origin, nearest);
    nearest.y = ray.origin.y;
    const distance = nearest.distanceTo(ray.origin);
    if (distance === 0) return 0;
    ray.lookAt(nearest);
    const blocked = house.walls.some(
      ({ box }) => ray.intersectBox(box, hit) && hit.distanceTo(ray.origin) < distance,
    );
    return blocked ? Infinity : distance;
  }

  function hide(spot) {
    hidingSpot = spot;
    spot.setOccupied(true);
    player.setHidden(true);
    playSound('hide');
  }

  function leave() {
    hidingSpot.setOccupied(false);
    hidingSpot = null;
    player.setHidden(false);
    playSound('leaveHiding');
  }

  function* options() {
    for (const spot of without === 'hiding' ? [] : house.hidingSpots) {
      yield { key: 'hide', bounds: spot.bounds, run: () => hide(spot), target: spot };
    }
    for (const mess of without === 'messes' ? [] : house.messes) {
      if (mess.used) continue;
      yield { key: 'messUp', bounds: mess.bounds, run: () => mess.makeMess(), target: mess };
    }
    if (house.lock && !house.lock.isOpen) {
      const { lock } = house;
      yield lock.hasKey
        ? { key: 'unlock', bounds: lock.bounds, run: () => lock.unlock(), target: lock }
        : { key: 'needKey', bounds: lock.bounds, run: null };
    }
    for (const light of house.lights) {
      if (!light.isOn) continue;
      yield { key: 'lightOff', bounds: light.bounds, run: () => light.switchOff(), target: light };
    }
    yield diamonds.allFound
      ? { key: 'escape', bounds: house.exit.bounds, run: onEscape }
      : { key: 'needDiamonds', bounds: house.exit.bounds, run: null };
  }

  return {
    /** `without` is a twist from src/challenge.js, or null. */
    reset(twist = null) {
      hidingSpot = null;
      without = twist;
    },

    /**
     * What the player can do here: a text key, and `run` to do it. `run` is
     * null when there is only something to tell. `target` is the object
     * that would be used, if any. Returns null if nothing is near.
     */
    current() {
      if (hidingSpot) return { key: 'leaveHiding', run: leave };
      let best = null;
      let bestDistance = REACH;
      for (const option of options()) {
        const distance = distanceTo(option.bounds);
        if (distance < bestDistance) {
          best = option;
          bestDistance = distance;
        }
      }
      return best ?? (diamonds.allFound ? { key: 'goToDoor', run: null } : null);
    },
  };
}
