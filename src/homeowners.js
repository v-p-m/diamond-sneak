// Everybody who lives in the house, one or two people. Shares out the messes and
// the noises, so that they do not all run to the same place. What happens when they
// meet is in src/meetings.js, and who may use the stairs in src/stairs-turns.js.

import * as THREE from 'three';
import { createHomeowner } from './ai.js';
import { createMeetings } from './meetings.js';
import { createStairsTurns } from './stairs-turns.js';
import { getStorey, isSameStorey } from './storeys.js';

// For the chats. High and low, so that it is easy to hear who is talking.
const VOICES = [{ pitch: 190 }, { pitch: 330 }];

const SILENCE = { reaches: () => false };

// About as long as the way by the stairs.
const OTHER_STOREY_DISTANCE = 15;

const distanceBetween = (a, b) =>
  Math.hypot(a.x - b.x, a.z - b.z) + (isSameStorey(a, b) ? 0 : OTHER_STOREY_DISTANCE);

/** `house` comes from src/house.js. */
export function createHomeowners(house) {
  const people = house.homeowners.map((person, index) =>
    createHomeowner(house, { ...person, voice: VOICES[index % VOICES.length] }),
  );
  const meetings = createMeetings(people);
  // One person never has to wait for a turn.
  const turns = house.stairs && people.length > 1 ? createStairsTurns(people, house.stairs) : null;
  const group = new THREE.Group();
  group.add(...people.map((person) => person.group));

  // The messes that somebody already takes care of.
  const taken = new Set();
  // Everybody who has just caught the player.
  let catchers = [];
  // The one who shows the caught player out.
  let host = null;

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

  /** Advance one person, who keeps away from the others. */
  const updatePerson = (person, delta, player, noise) =>
    person.update(
      delta,
      player,
      noise,
      people.filter((other) => other !== person).map(({ position }) => position),
    );

  return {
    group,
    positions: people.map(({ position }) => position),
    /** True once anybody has seen the player, even for a moment. */
    get hasNoticed() {
      return people.some(({ hasNoticed }) => hasNoticed);
    },

    /** Whether two people are chatting. */
    get isChatting() {
      return people.some(({ isChatting }) => isChatting);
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
     * What to tell about the people on the other storey, as { place, count, curious },
     * or null if there are none. `place` is 'up', 'down' or 'stairs', and `count`
     * how many are there. Somebody who is coming goes before somebody who is not.
     */
    getElsewhere(player) {
      const others = people.filter(
        ({ position, isClimbing }) => isClimbing || !isSameStorey(position, player.position),
      );
      if (others.length === 0) return null;
      const here = getStorey(player.position);
      const coming = others.filter(({ arrivalStorey }) => arrivalStorey === here);
      const isComing = coming.length > 0;
      return {
        place: isComing ? 'stairs' : here === 0 ? 'up' : 'down',
        count: isComing ? coming.length : others.length,
        curious: others.some(({ isCurious }) => isCurious),
      };
    },

    /** How close the player is to being spotted, from 0 to 1, for the music. */
    getTension: (player) => Math.max(...people.map((person) => person.getTension(player))),

    /** Go back to the start of the round. `mode` is a key of MODES in src/ai.js. */
    reset(options) {
      host = null;
      taken.clear();
      catchers = [];
      people.forEach((person) => person.reset(options));
      meetings.reset();
      turns?.reset();
    },

    /**
     * Advance one frame. `noise` comes from src/noise.js. Returns true when the
     * player gets caught.
     */
    update(delta, player, noise) {
      shareMesses();
      const listener = findListener(noise);
      meetings.update(delta);
      turns?.update();
      catchers = people.filter((person) =>
        updatePerson(person, delta, player, person === listener ? noise : SILENCE),
      );
      if (catchers.length > 0) meetings.stopChats();
      return catchers.length > 0;
    },

    /** Change the mode in the middle of a try. */
    setMode(mode) {
      people.forEach((person) => person.setMode(mode));
    },

    /** Like reset(), but whoever caught the player is then moved by showOut(). */
    sendHome(options) {
      const [catcher] = catchers;
      this.reset(options);
      host = catcher ?? people[0];
    },

    /** Stand at `place` and wave off the player at `target`. */
    showOut(delta, place, target) {
      host.showOut(delta, place, target);
    },

    /** The moment after a catch: point at the player. The others walk on. */
    pointAt(delta, target) {
      const nobody = { position: target, hidden: true, sneaking: false };
      people.forEach((person) => {
        if (catchers.includes(person)) person.pointAt(delta, target);
        else updatePerson(person, delta, nobody, SILENCE);
      });
    },
  };
}
