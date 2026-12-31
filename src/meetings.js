// What happens when two homeowners meet: one of them makes way for the other, and
// sometimes they stop for a chat. src/ai.js never lets them walk through each
// other, and this module keeps them from getting stuck because of that.
//
// Nothing here is random, so that a house is the same on every try and can be
// tested.

import { KEEP_DISTANCE } from './ai.js';
import { CHAT_SECONDS } from './chat.js';
import { distanceToLine } from './floorplan.js';
import { isSameStorey } from './storeys.js';

const CHAT_DISTANCE = 2.2;
// Keeps them moving, and makes a chat something special.
const CHAT_PAUSE_SECONDS = 25;

// Look for a collision this close, and this far ahead.
const MEETING_DISTANCE = 3.2;
const LOOK_AHEAD_SECONDS = 1.2;
const LOOK_AHEAD_STEP = 0.1;
const COLLISION_DISTANCE = KEEP_DISTANCE + 0.1;
// How far from the way of the other one to stand while they pass.
const ASIDE_DISTANCE = KEEP_DISTANCE + 0.2;
// Finding ways is slow, so do it only this often.
const CHECK_SECONDS = 0.15;
// After waiting this long, the other one has to make way.
const PATIENCE_SECONDS = 5;

const distanceBetween = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

const distanceToWay = (place, way) =>
  way.length === 1
    ? distanceBetween(place, way[0])
    : Math.min(...way.slice(1).map((point, index) => distanceToLine(place, way[index], point)));

/** The place after walking `length` metres along a way. */
function walkAlong(way, length) {
  let left = length;
  for (let index = 1; index < way.length; index += 1) {
    const [from, to] = [way[index - 1], way[index]];
    const distance = distanceBetween(from, to);
    if (left < distance) {
      const part = left / distance;
      return { x: from.x + (to.x - from.x) * part, z: from.z + (to.z - from.z) * part };
    }
    left -= distance;
  }
  return way.at(-1);
}

/** Whether two people bump into each other soon, if they walk along these ways. */
function willCollide(a, wayOfA, b, wayOfB) {
  let previous = distanceBetween(a.position, b.position);
  for (let time = LOOK_AHEAD_STEP; time <= LOOK_AHEAD_SECONDS; time += LOOK_AHEAD_STEP) {
    const distance = distanceBetween(
      walkAlong(wayOfA, a.speed * time),
      walkAlong(wayOfB, b.speed * time),
    );
    if (distance < COLLISION_DISTANCE && distance < previous - 1e-6) return true;
    previous = distance;
  }
  return false;
}

/** Somebody as an obstacle to walk around. The walker may be very close already. */
const around = (person, walker) => ({
  x: person.position.x,
  z: person.position.z,
  radius: Math.min(ASIDE_DISTANCE, distanceBetween(person.position, walker.position) - 1e-6),
});

function createMeeting(a, b) {
  let chatTime = null;
  let chatPause = 0;
  let checkTime = 0;
  // Who waits at the side, and for how long already.
  let waiter = null;
  let waitTime = 0;

  function stopChat() {
    if (chatTime === null) return;
    chatTime = null;
    chatPause = CHAT_PAUSE_SECONDS;
    a.stopChatting();
    b.stopChatting();
  }

  function startChat() {
    chatTime = 0;
    waiter = null;
    a.chat({ position: b.position, speaksFirst: true });
    b.chat({ position: a.position, speaksFirst: false });
  }

  const canChat = () =>
    chatPause <= 0 &&
    a.canChat &&
    b.canChat &&
    distanceBetween(a.position, b.position) < CHAT_DISTANCE &&
    a.isNextTo(b.position);

  /** The way for `person` to a place where `walker` can pass, or null. */
  function findWayAside(person, walker) {
    if (!person.canStepAside) return null;
    const { way } = walker;
    return person.findWayAside(
      (place) => distanceToWay(place, way) >= ASIDE_DISTANCE,
      around(walker, person),
    );
  }

  function makeWay(person, way) {
    person.stepAside(way);
    waiter = person;
    waitTime = 0;
  }

  /** Somebody has to make way. The less urgent one does, or the one who is quicker. */
  function decideWhoWaits() {
    const options = [
      [a, b],
      [b, a],
    ]
      .map(([person, walker]) => ({ person, walker, way: findWayAside(person, walker) }))
      .filter(({ way, walker }) => way && walker.isWalking)
      .map((option) => ({
        ...option,
        length: distanceBetween(option.person.position, option.way.at(-1)),
      }))
      .sort((one, two) => one.person.urgency - two.person.urgency || one.length - two.length);
    if (options.length > 0) makeWay(options[0].person, options[0].way);
  }

  /** Walk around somebody who stands still. Returns whether that is possible. */
  function goAround(walker, person) {
    if (!walker.isWalking || walker.isAside || person.isWalking || !walker.canStepAside) return false;
    const way = walker.findWayOn(around(person, walker));
    if (!way) return false;
    walker.goOn(way);
    return true;
  }

  /** Go on when the way is free, or find a better place to wait. */
  function checkWaiter() {
    const walker = waiter === a ? b : a;
    const ways = [waiter.findWayOn()];
    if (!walker.isWalking) ways.push(waiter.findWayOn(around(walker, waiter)));
    const free = ways.find(
      (way) => way && !willCollide(waiter, [waiter.position, ...way], walker, walker.way),
    );
    if (free && !walker.isBlocked) {
      waiter.goOn(free);
      waiter = null;
      return;
    }
    if (!walker.isWalking) return;
    const [wayOn] = ways;
    if (waitTime > PATIENCE_SECONDS && wayOn) {
      waitTime = 0;
      const way = findWayAside(walker, {
        position: waiter.position,
        way: [waiter.position, ...wayOn],
      });
      if (way) {
        waiter.goOn(wayOn);
        makeWay(walker, way);
        return;
      }
    }
    // The other one has changed plans, or was in the way.
    const place = waiter.way.at(-1);
    if (distanceToWay(place, walker.way) >= COLLISION_DISTANCE && !waiter.isWalking) return;
    const way = findWayAside(waiter, walker);
    if (way) waiter.stepAside(way);
  }

  return {
    stopChat,

    reset() {
      chatTime = null;
      chatPause = 0;
      checkTime = 0;
      waiter = null;
    },

    update(delta) {
      chatPause -= delta;
      if (chatTime !== null) {
        chatTime += delta;
        // A mess, a noise or the player has ended it for one of them.
        if (!a.isChatting || !b.isChatting || chatTime >= CHAT_SECONDS) stopChat();
        return;
      }
      if (canChat()) {
        startChat();
        return;
      }

      // Something else came up.
      if (waiter && !waiter.isAside) waiter = null;
      waitTime += delta;
      checkTime -= delta;
      if (checkTime > 0) return;
      checkTime = CHECK_SECONDS;
      if (waiter) {
        checkWaiter();
      } else if (
        isSameStorey(a.position, b.position) &&
        distanceBetween(a.position, b.position) < MEETING_DISTANCE &&
        // Two who pass very close can stop each other without a collision ahead.
        (a.isBlocked || b.isBlocked || willCollide(a, a.way, b, b.way)) &&
        !goAround(a, b) &&
        !goAround(b, a)
      ) {
        decideWhoWaits();
      }
    },
  };
}

/** `people` come from createHomeowner() in src/ai.js. */
export function createMeetings(people) {
  const meetings = people.flatMap((a, index) =>
    people.slice(index + 1).map((b) => createMeeting(a, b)),
  );

  return {
    reset: () => meetings.forEach((meeting) => meeting.reset()),
    /** Decide what to do next. Call before the people move. */
    update: (delta) => meetings.forEach((meeting) => meeting.update(delta)),
    stopChats: () => meetings.forEach((meeting) => meeting.stopChat()),
  };
}
