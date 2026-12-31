// Who may use the stairs in a house with two homeowners. The stairs are too narrow
// to pass on, so one person at a time has the turn, from just before the stairs
// until they have left the other end. Anybody else waits a little way off, where
// the one who comes can get past. The rest of the meeting is in src/meetings.js.

import { KEEP_DISTANCE } from './ai.js';
import { isSameStorey } from './storeys.js';

// Take the turn this close to the stairs.
const CLAIM_DISTANCE = 2.6;
// Nobody else comes this close to the end where somebody arrives.
const ARRIVAL_DISTANCE = KEEP_DISTANCE + 0.15;
// How far from the stairs to wait for a turn.
const QUEUE_DISTANCE = 1.8;

const distanceBetween = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

/** `people` come from createHomeowner() in src/ai.js, and `stairs` from src/stairs.js. */
export function createStairsTurns(people, stairs) {
  // Who has the turn, or null.
  let holder = null;
  // Those who made room at the stairs, and wait for their turn.
  const queue = new Set();

  const landingOf = (storey) => stairs.ends[storey].landing;
  const isWithin = (person, place, distance) =>
    isSameStorey(person.position, place) && distanceBetween(person.position, place) < distance;
  const isAtStairs = (person) =>
    stairs.ends.some(({ landing }) => isWithin(person, landing, ARRIVAL_DISTANCE));
  const wantsTurn = ({ climbAhead }) => climbAhead !== null && climbAhead.distance < CLAIM_DISTANCE;

  function chooseHolder() {
    if (holder && (holder.isClimbing || wantsTurn(holder) || isAtStairs(holder))) return;
    [holder = null] = people
      .filter(wantsTurn)
      .sort((a, b) => a.climbAhead.distance - b.climbAhead.distance);
  }

  /** Walk away from the end of the stairs where somebody else needs the room. */
  function makeRoom(person, landing) {
    if (person.isAside || !person.canStepAside) return;
    const way = person.findWayAside((place) => distanceBetween(place, landing) > QUEUE_DISTANCE);
    if (!way) return;
    person.stepAside(way);
    queue.add(person);
  }

  /** Go on with what they did before making room. */
  function leaveQueue(person) {
    const way = person.isAside ? person.findWayOn() : null;
    if (person.isAside && !way) return;
    if (way) person.goOn(way);
    queue.delete(person);
  }

  function updateOther(person) {
    const keepOff = [];
    const arrival = holder?.arrivalStorey ?? null;
    if (arrival !== null) keepOff.push({ ...landingOf(arrival), distance: ARRIVAL_DISTANCE });
    if (holder && person.climbAhead) {
      const landing = landingOf(person.climbAhead.from);
      keepOff.push({ ...landing, distance: QUEUE_DISTANCE });
      const isInTheWay =
        arrival === person.climbAhead.from || isWithin(holder, landing, ARRIVAL_DISTANCE);
      if (isInTheWay && isWithin(person, landing, QUEUE_DISTANCE - 0.1)) makeRoom(person, landing);
    }
    person.setStairsRules({ mayClimb: false, keepOff });
  }

  /** Whether nobody stands where the stairs lead to. */
  const isArrivalFree = ({ climbAhead }) =>
    climbAhead !== null &&
    !people.some((other) => isWithin(other, landingOf(climbAhead.to), ARRIVAL_DISTANCE - 0.05));

  return {
    reset() {
      holder = null;
      queue.clear();
      people.forEach((person) => person.setStairsRules({ mayClimb: false, keepOff: [] }));
    },

    /** Decide who goes next. Call before the people move. */
    update() {
      chooseHolder();
      for (const person of queue) {
        // Something else came up, or the stairs are free.
        if (!person.isAside || !holder || holder === person) leaveQueue(person);
      }
      for (const person of people) {
        if (person === holder) person.setStairsRules({ mayClimb: isArrivalFree(person), keepOff: [] });
        else updateOther(person);
      }
    },
  };
}
