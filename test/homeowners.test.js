import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import './helpers/canvas-stub.js';
import { KEEP_DISTANCE } from '../src/ai.js';
import { CHAT_SECONDS } from '../src/chat.js';
import { createHomeowners } from '../src/homeowners.js';
import { buildHouse } from '../src/house.js';
import { LEVELS } from '../src/levels.js';
import { isSameStorey } from '../src/storeys.js';

const FRAME = 1 / 60;
const FAR_AWAY = { position: { x: 100, y: 0, z: 100 }, hidden: false, sneaking: false };
const SILENCE = { reaches: () => false };
const TWO_PEOPLE = LEVELS.find(({ secondHomeowner }) => secondHomeowner);

const distanceBetween = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

describe('two homeowners', () => {
  function createScene(change = () => {}) {
    const layout = structuredClone(TWO_PEOPLE);
    change(layout);
    const house = buildHouse(layout);
    house.reset();
    const homeowners = createHomeowners(house);
    homeowners.reset({ mode: 'normal' });
    /** Let time pass, and call `check` after every frame. */
    function run(seconds, { noise = SILENCE, player = FAR_AWAY, check = () => {} } = {}) {
      for (let time = 0; time < seconds; time += FRAME) {
        house.messes.forEach((mess) => mess.animate(FRAME));
        homeowners.update(FRAME, player, noise);
        check();
      }
    }
    return { house, homeowners, run };
  }

  /** How close each of them gets to a place in some seconds. */
  function measureNearest({ homeowners, run }, place, seconds) {
    const nearest = homeowners.positions.map(() => Infinity);
    run(seconds, {
      check() {
        homeowners.positions.forEach((position, index) => {
          nearest[index] = Math.min(nearest[index], distanceBetween(position, place));
        });
      },
    });
    return nearest;
  }

  test('only the nearest one cleans up a mess', () => {
    const scene = createScene();
    const mess = scene.house.messes[1];
    mess.makeMess();
    const nearest = measureNearest(scene, mess.spill, 25);
    assert.equal(mess.needsCleaning, false);
    assert.equal(nearest.filter((distance) => distance < 1).length, 1);
  });

  test('two messes are cleaned up at the same time, and a third one has to wait', () => {
    const { house, run } = createScene();
    house.messes.forEach((mess) => mess.makeMess());
    let mostLeftAtOnce = 0;
    let previous = 3;
    run(60, {
      check() {
        const left = house.messes.filter(({ needsCleaning }) => needsCleaning).length;
        if (left !== previous) mostLeftAtOnce = Math.max(mostLeftAtOnce, left);
        previous = left;
      },
    });
    assert.equal(previous, 0);
    assert.equal(mostLeftAtOnce, 2);
  });

  test('a new try forgets the messes of the last one', () => {
    const { house, homeowners, run } = createScene();
    const mess = house.messes[1];
    for (let round = 0; round < 2; round += 1) {
      house.reset();
      homeowners.reset({ mode: 'normal' });
      mess.makeMess();
      run(25);
      assert.equal(mess.needsCleaning, false, `Not cleaned in try ${round + 1}`);
    }
  });

  test('only the nearest one goes to look at a noise', () => {
    const scene = createScene();
    // Close to the second one, who starts in the back left room.
    const place = { x: -6, z: -3.5 };
    scene.homeowners.update(FRAME, FAR_AWAY, { reaches: () => true, position: place });
    const [first, second] = measureNearest(scene, place, 5);
    assert.ok(second < 0.1, `The nearest one only got within ${second} metres`);
    assert.ok(first > 5, `The other one came too, to ${first} metres`);
  });

  /** Let them walk between the given places, the second one in the opposite order. */
  function createOpposites(ends) {
    return createScene((layout) => {
      layout.patrol = ends;
      layout.secondHomeowner.patrol = [...ends].reverse();
    });
  }

  /** Run, and return how close they got and how many times they changed ends. */
  function measurePassing({ homeowners, run }, ends, seconds) {
    let closest = Infinity;
    const arrivals = [0, 0];
    const last = [0, 1];
    run(seconds, {
      check() {
        closest = Math.min(closest, distanceBetween(...homeowners.positions));
        homeowners.positions.forEach((position, index) => {
          const other = 1 - last[index];
          if (distanceBetween(position, ends[other]) > 0.4) return;
          last[index] = other;
          arrivals[index] += 1;
        });
      },
    });
    return { closest, arrivals };
  }

  for (const [name, ends] of [
    ['in a room', [{ x: 0, z: 4.4 }, { x: 7, z: 4.4 }]],
    ['in a doorway', [{ x: 0, z: 4.2 }, { x: 0, z: -2.6 }]],
    ['in a doorway between small rooms', [{ x: 7.4, z: -0.2 }, { x: 7.4, z: -4.9 }]],
  ]) {
    test(`they get past each other ${name}, and never too close`, () => {
      const { closest, arrivals } = measurePassing(createOpposites(ends), ends, 60);
      assert.ok(closest > KEEP_DISTANCE - 0.01, `They were only ${closest} metres apart`);
      assert.ok(Math.min(...arrivals) >= 4, `They changed ends only ${arrivals} times`);
    });
  }

  test('they do not stop each other when their ways cross very closely', () => {
    // Found by trying random rounds. They stood face to face for ever. Rounded
    // numbers change the timing, and then they do not meet like this.
    const layout = structuredClone(LEVELS[4]);
    layout.patrol = [
      { x: -3.3233261902816595, z: 3.2149211775977165 },
      { x: -4.62832158934325, z: -3.777928128698841 },
      { x: 1.7328973487950865, z: 1.8586674450431016 },
    ];
    layout.secondHomeowner = {
      ...TWO_PEOPLE.secondHomeowner,
      patrolSpeed: 1.8166360918432476,
      patrol: [
        { x: -0.8048919859342281, z: 2.998041302198544 },
        { x: -7.97878292016685, z: 2.142379558784887 },
        { x: -3.1299600240774454, z: -5.419064472196624 },
      ],
    };
    const homeowners = createHomeowners(buildHouse(layout));
    homeowners.reset({ mode: 'hard' });
    const before = homeowners.positions.map((position) => position.clone());
    const standing = [0, 0];
    for (let time = 0; time < 120; time += 1 / 30) {
      homeowners.update(1 / 30, FAR_AWAY, SILENCE);
      homeowners.positions.forEach((position, index) => {
        standing[index] = distanceBetween(position, before[index]) > 1e-4 ? 0 : standing[index] + 1 / 30;
        before[index].copy(position);
        assert.ok(standing[index] < 15, `Number ${index + 1} is stuck after ${Math.round(time)} seconds`);
      });
    }
  });

  test('they keep their distance on the rounds of every house, also in a hurry', () => {
    for (const layout of LEVELS.filter(({ secondHomeowner }) => secondHomeowner)) {
      const house = buildHouse(layout);
      for (const mode of ['easy', 'normal', 'hard']) {
        house.reset();
        const homeowners = createHomeowners(house);
        homeowners.reset({ mode });
        let closest = Infinity;
        for (let time = 0; time < 100; time += FRAME) {
          // A mess every now and then.
          const mess = house.messes[Math.floor(time / 12)];
          if (mess && !mess.used) mess.makeMess();
          homeowners.update(FRAME, FAR_AWAY, SILENCE);
          if (isSameStorey(...homeowners.positions)) {
            closest = Math.min(closest, distanceBetween(...homeowners.positions));
          }
        }
        assert.ok(closest > KEEP_DISTANCE - 0.01, `${closest} metres in ${mode} mode`);
        assert.ok(house.messes.every(({ needsCleaning }) => !needsCleaning), 'A mess was left');
      }
    }
  });

  /** Walk the rounds of a house without a player, and call `check` every frame. */
  function watchRounds(intro, mode, seconds, check) {
    const homeowners = createHomeowners(buildHouse(LEVELS.find((layout) => layout.intro === intro)));
    homeowners.reset({ mode });
    for (let time = 0; time < seconds; time += FRAME) {
      homeowners.update(FRAME, FAR_AWAY, SILENCE);
      check(homeowners);
    }
  }

  for (const mode of ['easy', 'normal', 'hard']) {
    test(`the neighbours keep chatting at the doorway at the back in ${mode} mode`, () => {
      let chats = 0;
      let wasChatting = false;
      watchRounds('neighbours', mode, 120, ({ isChatting, positions: [left, right] }) => {
        if (isChatting && !wasChatting) {
          chats += 1;
          assert.ok(left.x < 0 && right.x > 0, 'They are not on their own sides');
          for (const { z } of [left, right]) assert.ok(Math.abs(z + 3.4) < 0.5, `They chat at z = ${z}`);
        }
        wasChatting = isChatting;
      });
      assert.ok(chats >= 3, `They chatted only ${chats} times`);
    });

    test(`the two on the ring stay on opposite sides in ${mode} mode`, () => {
      let closest = Infinity;
      watchRounds('ring', mode, 120, ({ positions }) => {
        closest = Math.min(closest, distanceBetween(...positions));
      });
      assert.ok(closest > 6, `They were only ${closest} metres apart`);
    });
  }

  for (const mode of ['easy', 'normal', 'hard']) {
    /** Start the first chat of the night house, and let `player` in when they face each other. */
    function isSeenDuringChat(player, { dark }) {
      const house = buildHouse(LEVELS.find((layout) => layout.intro === 'night-two'));
      house.reset();
      const homeowners = createHomeowners(house);
      homeowners.reset({ mode });
      // The biggest room is the one where they meet.
      const light = house.lights.find((item) => item.contains({ x: 0, z: 2 }));
      if (dark) light.switchOff();
      for (let time = 0; !homeowners.isChatting; time += FRAME) {
        assert.ok(time < 60, 'They never started to chat');
        homeowners.update(FRAME, FAR_AWAY, SILENCE);
      }
      homeowners.positions.forEach((position) =>
        assert.ok(light.contains(position), 'They do not chat in the big room'));
      for (let time = 0; time < 1.5; time += FRAME) homeowners.update(FRAME, FAR_AWAY, SILENCE);
      homeowners.update(FRAME, player, SILENCE);
      return homeowners.hasNoticed;
    }

    test(`the dark hides the player from both people in the night house in ${mode} mode`, () => {
      // On the way to the doorway of the front right room.
      const player = { position: { x: 3, y: 0, z: 1.6 }, hidden: false, sneaking: true };
      assert.equal(isSeenDuringChat(player, { dark: false }), true);
      assert.equal(isSeenDuringChat(player, { dark: true }), false);
    });
  }

  describe('a chat', () => {
    /** A scene where the chat has just begun. */
    function startChat() {
      const scene = createScene();
      for (let time = 0; !scene.homeowners.isChatting; time += FRAME) {
        assert.ok(time < 60, 'They never started to chat');
        scene.run(FRAME);
      }
      return scene;
    }

    test('stops them for a few seconds, and then they walk on', () => {
      const { homeowners, run } = startChat();
      const before = homeowners.positions.map((position) => position.clone());
      run(CHAT_SECONDS - 0.5, { check: () => assert.equal(homeowners.isChatting, true) });
      homeowners.positions.forEach((position, index) =>
        assert.ok(distanceBetween(position, before[index]) < 0.01));
      run(1);
      assert.equal(homeowners.isChatting, false);
      // The next one comes later.
      run(20, { check: () => assert.equal(homeowners.isChatting, false) });
      homeowners.positions.forEach((position, index) =>
        assert.ok(distanceBetween(position, before[index]) > 1));
    });

    test('ends for a mess', () => {
      const { house, homeowners, run } = startChat();
      house.messes[1].makeMess();
      run(FRAME * 2);
      assert.equal(homeowners.isChatting, false);
      run(25);
      assert.equal(house.messes[1].needsCleaning, false);
    });

    test('ends for a noise', () => {
      const { homeowners, run } = startChat();
      const place = { x: 7, y: 0, z: 4 };
      run(FRAME, { noise: { reaches: () => true, position: place } });
      run(FRAME);
      assert.equal(homeowners.isChatting, false);
    });

    test('ends when one of them sees the player, who is still seen in their light', () => {
      const { homeowners, run } = startChat();
      // Long enough to turn to each other.
      run(1.5);
      assert.equal(homeowners.hasNoticed, false);
      const [a, b] = homeowners.positions;
      // Between the two, but out of reach of their hands.
      const player = {
        position: { x: (a.x + b.x) / 2, y: 0, z: (a.z + b.z) / 2 },
        hidden: false,
        sneaking: true,
      };
      run(FRAME * 2, { player });
      assert.equal(homeowners.hasNoticed, true);
      assert.equal(homeowners.isChatting, false);
    });

    test('is forgotten in a new try', () => {
      const { homeowners } = startChat();
      homeowners.reset({ mode: 'normal' });
      assert.equal(homeowners.isChatting, false);
    });
  });

  test('both of them can catch the player', () => {
    for (const index of [0, 1]) {
      const { homeowners } = createScene();
      const { x, z } = homeowners.positions[index];
      const player = { position: { x: x + 0.3, y: 0, z }, hidden: false, sneaking: false };
      assert.equal(homeowners.update(FRAME, player, SILENCE), true);
      assert.equal(homeowners.hasNoticed || homeowners.getTension(player) > 0, true);
    }
  });
});
