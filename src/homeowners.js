// Everybody who lives in the house, one or two people. Shares out the messes and
// the noises, so that they do not all run to the same place.

import * as THREE from 'three';
import { createHomeowner } from './ai.js';
import { getStorey, isSameStorey } from './storeys.js';

// Two people closer together than this step aside, at this speed.
const PERSONAL_SPACE = 0.9;
const STEP_ASIDE_SPEED = 1.5;

const SILENCE = { reaches: () => false };

// About as long as the way by the stairs.
const OTHER_STOREY_DISTANCE = 15;

const distanceBetween = (a, b) =>
  Math.hypot(a.x - b.x, a.z - b.z) + (isSameStorey(a, b) ? 0 : OTHER_STOREY_DISTANCE);

/** `house` comes from src/house.js. */
export function createHomeowners(house) {
  const people = house.homeowners.map((person) => createHomeowner(house, person));
  const group = new THREE.Group();
  group.add(...people.map((person) => person.group));

  // The messes that somebody already takes care of.
  const taken = new Set();
  // Everybody who has just caught the player.
  let catchers = [];

  const findNearest = (candidates, place) =>
    candidates.reduce(
      (best, person) =>
        best && distanceBetween(best.position, place) <= distanceBetween(person.position, place)
          ? best
          : person,
      null,
    );

  /** Send the nearest free person to every new mess. */
  function shareMesses() {
    for (const mess of house.messes) {
      if (!mess.needsCleaning || taken.has(mess)) continue;
      const cleaner = findNearest(people.filter(({ isBusy }) => !isBusy), mess.spill);
      // Everybody is busy. The mess has to wait.
      if (!cleaner) return;
      taken.add(mess);
      cleaner.cleanUp(mess);
    }
  }

  /** The person who goes to look at a noise: the nearest one who hears it. */
  function findListener(noise) {
    const listeners = people.filter(({ isBusy, position }) => !isBusy && noise.reaches(position));
    return listeners.length > 0 ? findNearest(listeners, noise.position) : null;
  }

  /** Two people who meet walk past each other, both on their own right side. */
  function makeWay(delta) {
    people.forEach((a, index) => {
      for (const b of people.slice(index + 1)) {
        const distance = distanceBetween(a.position, b.position);
        if (distance === 0 || distance >= PERSONAL_SPACE) continue;
        const awayX = (a.position.x - b.position.x) / distance;
        const awayZ = (a.position.z - b.position.z) / distance;
        const step = Math.min(STEP_ASIDE_SPEED * delta, PERSONAL_SPACE - distance);
        const stepX = (awayX + awayZ) * Math.SQRT1_2 * step;
        const stepZ = (awayZ - awayX) * Math.SQRT1_2 * step;
        a.stepAside(stepX, stepZ);
        b.stepAside(-stepX, -stepZ);
      }
    });
  }

  return {
    group,
    positions: people.map(({ position }) => position),
    /** True once anybody has seen the player, even for a moment. */
    get hasNoticed() {
      return people.some(({ hasNoticed }) => hasNoticed);
    },

    /** Whether somebody is on the stairs. */
    get isOnStairs() {
      return people.some(({ isClimbing }) => isClimbing);
    },
    /** The storeys that somebody is about to come to by the stairs. */
    get arrivalStoreys() {
      return people.map(({ arrivalStorey }) => arrivalStorey).filter((storey) => storey !== null);
    },

    /**
     * What to tell about the people on the other storey, as { place, curious }, or
     * null if there are none. `place` is 'up', 'down' or 'stairs'.
     */
    getElsewhere(player) {
      const others = people.filter(
        ({ position, isClimbing }) => isClimbing || !isSameStorey(position, player.position),
      );
      if (others.length === 0) return null;
      const here = getStorey(player.position);
      const isComing = others.some(({ arrivalStorey }) => arrivalStorey === here);
      return {
        place: isComing ? 'stairs' : here === 0 ? 'up' : 'down',
        curious: others.some(({ isCurious }) => isCurious),
      };
    },

    /** How close the player is to being spotted, from 0 to 1, for the music. */
    getTension: (player) => Math.max(...people.map((person) => person.getTension(player))),

    /** Go back to the start of the round. `mode` is a key of MODES in src/ai.js. */
    reset(options) {
      taken.clear();
      catchers = [];
      people.forEach((person) => person.reset(options));
    },

    /**
     * Advance one frame. `noise` comes from src/noise.js. Returns true when the
     * player gets caught.
     */
    update(delta, player, noise) {
      shareMesses();
      const listener = findListener(noise);
      catchers = people.filter((person) =>
        person.update(delta, player, person === listener ? noise : SILENCE),
      );
      makeWay(delta);
      return catchers.length > 0;
    },

    /** The moment after a catch: point at the player. The others walk on. */
    pointAt(delta, target) {
      const nobody = { position: target, hidden: true, sneaking: false };
      people.forEach((person) => {
        if (catchers.includes(person)) person.pointAt(delta, target);
        else person.update(delta, nobody, SILENCE);
      });
    },
  };
}
