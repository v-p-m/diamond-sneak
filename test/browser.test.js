import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { LEVELS } from '../src/levels.js';
import { hasChromium, openGame } from './helpers/browser.js';

const skip = hasChromium() ? false : 'Chromium is not installed. Set CHROMIUM to its path.';

// The tests follow each other, like one long visit.
describe('in the browser', { skip }, () => {
  let game;
  before(async () => {
    game = await openGame('?debug');
  });
  after(() => game?.close());

  const click = (selector) =>
    game.evaluate(`document.querySelector(${JSON.stringify(selector)}).click()`);
  const getText = (id) => game.evaluate(`document.getElementById('${id}').textContent`);
  const getIcon = (selector) =>
    game.evaluate(`document.querySelector('${selector} .icon').dataset.icon`);
  const countOpenHouses = () =>
    game.evaluate(`document.querySelectorAll('#house-list button:not(:disabled)').length`);
  const countSaves = () => game.evaluate('localStorage.length');

  test('the menu opens in both languages', async () => {
    const before = await getText('btn-play');
    await click('#screen-menu [data-action="toggle-language"]');
    assert.notEqual(await getText('btn-play'), before);
    assert.deepEqual(game.errors, []);
  });

  test('only big screens have the 3D picture behind the menu', async () => {
    const isShown = (selector) =>
      game.evaluate(`document.querySelector('${selector}')?.checkVisibility() ?? false`);
    // The test starts on a small screen, which never creates the picture.
    assert.equal(await game.evaluate(`document.querySelector('.menu-scene canvas')`), null);
    assert.equal(await isShown('.menu-sky'), true);
    // Counts the frames of the picture.
    await game.evaluate(`(() => {
      window.frames3d = 0;
      const { drawElements } = WebGL2RenderingContext.prototype;
      WebGL2RenderingContext.prototype.drawElements = function (...args) {
        frames3d += 1;
        return drawElements.apply(this, args);
      };
    })()`);
    await game.resize({ width: 768, height: 1024 });
    await game.waitFor(`!!document.querySelector('.menu-scene canvas') && frames3d > 0`);
    assert.equal(await isShown('.menu-scene canvas'), true);
    assert.equal(await isShown('.menu-sky'), false);

    await game.resize({ width: 844, height: 390 });
    await game.waitFor(`!document.querySelector('.menu-scene').checkVisibility()`);
    const waitABit = () =>
      game.send('Runtime.evaluate', {
        expression: 'new Promise((done) => setTimeout(done, 500))',
        awaitPromise: true,
      });
    await waitABit();
    const before = await game.evaluate('frames3d');
    await waitABit();
    assert.equal(await game.evaluate('frames3d'), before);
    await game.resize();
    assert.deepEqual(game.errors, []);
  });

  test('the menu fits on a phone on its side in both languages', async () => {
    await game.evaluate(`document.getElementById('consent-banner').style.display = 'none'`);
    const longestTwist = 'Sähkökatko! On pimeää, ja talon asukas näkee vain vähän matkaa.';
    for (const [width, height] of [[568, 320], [667, 325], [844, 340], [932, 430]]) {
      await game.resize({ width, height });
      for (const language of [1, 2]) {
        const problems = await game.evaluate(`(() => {
          const root = document.documentElement;
          const problems = [];
          // The longest twist, whatever the day is.
          document.getElementById('challenge-twist').textContent = ${JSON.stringify(longestTwist)};
          if (root.scrollHeight > innerHeight) problems.push('scrolls down ' + root.scrollHeight);
          if (root.scrollWidth > innerWidth) problems.push('scrolls sideways');
          const buttons = [...document.querySelectorAll('#screen-menu button, .game-title, .star-total, .house-heading h2')]
            .filter((element) => element.checkVisibility());
          const boxes = buttons.map((element) => element.getBoundingClientRect());
          const name = (index) => buttons[index].id || buttons[index].ariaLabel || buttons[index].textContent;
          boxes.forEach((a, i) => {
            if (a.left < 0 || a.top < 0 || a.right > innerWidth || a.bottom > innerHeight) {
              problems.push(name(i) + ' is outside');
            }
            if (buttons[i].scrollHeight > buttons[i].clientHeight + 1 && buttons[i].matches('button')) {
              problems.push(name(i) + ' is cut');
            }
            if (buttons[i].matches('.house') && buttons[i].scrollWidth > buttons[i].clientWidth) {
              problems.push(name(i) + ' is too narrow for its text');
            }
            boxes.slice(i + 1).forEach((b, j) => {
              if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) {
                problems.push(name(i) + ' covers ' + name(i + 1 + j));
              }
            });
          });
          return problems;
        })()`);
        assert.deepEqual(problems, [], `${width} x ${height}, language ${language}`);
        await click('#screen-menu [data-action="toggle-language"]');
      }
    }
    await game.evaluate(`document.getElementById('consent-banner').style.display = ''`);
    await game.resize();
    assert.deepEqual(game.errors, []);
  });

  test('the daily challenge gives a badge, but no stars and no next house', async () => {
    await click('#btn-challenge');
    await walkIn();
    await game.waitFor(`document.getElementById('hud-time').textContent.includes('0:01')`);
    assert.equal(await getIcon('#hud-house'), 'medal');
    assert.equal(await game.evaluate(`document.querySelectorAll('#controls-hint kbd').length`), 5);
    assert.doesNotMatch(await getText('controls-hint'), /[[\]]/);
    await click('#btn-debug-complete');
    await game.waitFor(`document.getElementById('dialog-complete').open`);
    assert.equal(await game.evaluate(`document.getElementById('btn-next').hidden`), true);
    await click('#btn-complete-menu');
    assert.equal(await getText('challenge-badges'), ' 1');
    assert.match(await game.evaluate(`document.querySelector('.star-total').textContent`), /^ 0\//);
    assert.equal(await countOpenHouses(), 1);
    assert.deepEqual(game.errors, []);
  });

  const press = (type, ...codes) =>
    game.evaluate(`for (const code of ${JSON.stringify(codes)}) {
      window.dispatchEvent(new KeyboardEvent('${type}', { code, bubbles: true, cancelable: true }));
    }`);
  const isInYard = `document.getElementById('hud-time').classList.contains('hud-time-waiting')`;
  const isDoorPrompt = `(() => {
    const { hidden, disabled } = document.getElementById('btn-prompt');
    return !hidden && !disabled;
  })()`;

  /** From the yard through the front door, with the keyboard. */
  async function walkIn() {
    await game.waitFor(isInYard);
    await press('keydown', 'KeyW');
    await game.waitFor(isDoorPrompt);
    assert.match(await getText('hud-time'), /0:00/);
    await press('keydown', 'KeyE');
    await press('keyup', 'KeyE');
    await game.waitFor(`!${isInYard}`);
    await press('keyup', 'KeyW');
  }

  /** Wait for a time in the game that slow frames do not change. */
  const waitInGame = (seconds) =>
    game.send('Runtime.evaluate', {
      expression: `new Promise((done) => {
        let [left, before] = [${seconds}, performance.now()];
        requestAnimationFrame(function wait(now) {
          // As long as the longest step of the game.
          left -= Math.min(Math.max(now - before, 0) / 1000, 0.05);
          before = now;
          if (left > 0) requestAnimationFrame(wait);
          else done();
        });
      })`,
      awaitPromise: true,
    });

  const isOnStreet = `document.querySelector('#hud-house .icon')?.dataset.icon === 'car'`;

  test('Play starts on the street, and finishing a house opens the next gate', async () => {
    await click('#btn-play');
    await game.waitFor(isOnStreet);
    // To the fence, along it, and in through the open gate without E.
    await press('keydown', 'KeyW', 'KeyD');
    await game.waitFor(`!(${isOnStreet})`);
    await press('keyup', 'KeyW', 'KeyD');
    await walkIn();
    assert.match(await getText('hud-house'), / 1$/);
    await click('#btn-debug-complete');
    await game.waitFor(`document.getElementById('dialog-complete').open`);
    await click('#btn-next');
    await game.waitFor(isOnStreet);
    assert.match(await getText('tutorial-hint'), /next house|Seuraavan talon/);
    // The celebration ends by itself, and then the car is the next thing.
    await game.waitFor(`/Walk to the car|Kävele autolle/.test(document.getElementById('tutorial-hint').textContent)`);
    await click('#btn-pause');
    await click('#btn-pause-menu');
    assert.equal(await countOpenHouses(), 2);
    assert.deepEqual(game.errors, []);
  });

  const isPrompt = (text) => `(() => {
    const { hidden, disabled, textContent } = document.getElementById('btn-prompt');
    return !hidden && !disabled && /${text}/.test(textContent);
  })()`;
  const tapE = async () => {
    await press('keydown', 'KeyE');
    await press('keyup', 'KeyE');
  };

  test('a cross street leads to the own houses, and from there to the home', async () => {
    // Enough stars for a second colour of the car. The street still starts at house 2.
    await click('#house-list [data-level="2"]');
    await walkIn();
    await click('#btn-debug-complete');
    await game.waitFor(`document.getElementById('dialog-complete').open`);
    await click('#btn-complete-menu');
    await click('#btn-play');
    await game.waitFor(isOnStreet);
    await press('keydown', 'KeyD');
    await game.waitFor(isPrompt('Get in|Nouse autoon'));
    await press('keyup', 'KeyD');
    await tapE();
    await game.waitFor(isPrompt('Get out|Nouse autosta'));
    const isDriving = `document.getElementById('btn-prompt').hidden`;
    // Back up to the end of the street, onto the last cross street.
    await press('keydown', 'KeyS');
    await game.waitFor(isDriving);
    await game.waitFor(isPrompt('Get out|Nouse autosta'));
    await press('keyup', 'KeyS');
    // Turn a little to the left. The edges lead up the cross street to its far end.
    await press('keydown', 'KeyW', 'KeyA');
    await waitInGame(0.5);
    await press('keyup', 'KeyA');
    await game.waitFor(isDriving);
    await game.waitFor(isPrompt('Get out|Nouse autosta'));
    await press('keyup', 'KeyW');
    // It may still bounce.
    await game.waitFor(isPrompt('Get out|Nouse autosta'));
    await tapE();
    await game.waitFor(isPrompt('Get in|Nouse autoon'));
    await press('keydown', 'KeyW', 'KeyD');
    await game.waitFor(`document.querySelector('#hud-house .icon').dataset.icon === 'hammer'`);
    await press('keyup', 'KeyW', 'KeyD');
    assert.match(await getText('hud-house'), / 1$/);
    await walkIn();
    await click('#btn-pause');
    await click('#btn-pause-menu');
    assert.equal(await game.evaluate(isOnStreet), true);

    // Along the street at the back, past the next cross street.
    await press('keydown', 'KeyD');
    await game.waitFor(isPrompt('Get in|Nouse autoon'));
    await press('keyup', 'KeyD');
    await tapE();
    await game.waitFor(isPrompt('Get out|Nouse autosta'));
    await press('keydown', 'KeyW');
    await waitInGame(4);
    await press('keyup', 'KeyW');
    await game.waitFor(isPrompt('Get out|Nouse autosta'));
    await tapE();
    // Along the hedge and in through the gap in it.
    await press('keydown', 'KeyW', 'KeyD');
    await game.waitFor(isPrompt('Paint the car|Maalaa auto'));
    await press('keyup', 'KeyW', 'KeyD');
    await tapE();
    await game.waitFor(`document.getElementById('dialog-outfits').open`);
    const isShown = (kind) => game.evaluate(`document.querySelector('[data-kind="${kind}"]').checkVisibility()`);
    assert.deepEqual([await isShown('car'), await isShown('hat'), await isShown('outfit')], [true, false, false]);
    assert.equal(await game.evaluate(`document.querySelectorAll('[data-kind="car"] .item').length`), 6);
    // Nothing pauses behind the dialog, and the game goes on after it.
    await press('keydown', 'KeyP');
    assert.equal(await game.evaluate(`document.getElementById('dialog-pause').open`), false);
    await click('[data-kind="car"] .item:nth-child(2)');
    assert.equal(await game.evaluate(`document.querySelector('[data-kind="car"] .item:nth-child(2)').ariaPressed`), 'true');
    await click('#btn-outfits-done');
    await press('keydown', 'KeyS');
    await game.waitFor(`!${isPrompt('Paint the car|Maalaa auto')}`);
    await press('keyup', 'KeyS');
    await click('#btn-pause');
    await click('#btn-pause-settings');
    await click('#btn-settings-done');
    await click('#btn-resume');
    await click('#btn-pause');
    await click('#btn-pause-menu');
    assert.equal(await game.evaluate(`document.getElementById('btn-play').checkVisibility()`), true);
    assert.deepEqual(game.errors, []);
  });

  LEVELS.forEach(({ diamonds, upstairs }, index) => {
    const total = diamonds.length + (upstairs?.diamonds.length ?? 0);
    test(`house ${index + 1} starts and runs`, async () => {
      if (index > 0) await click('#btn-complete-menu');
      await click(`#house-list [data-level="${index + 1}"]`);
      await walkIn();
      // The clock only moves when frames are drawn without errors.
      await game.waitFor(`document.getElementById('hud-time').textContent.includes('0:01')`);
      assert.match(await getText('hud-diamonds'), new RegExp(`0/${total}$`));
      assert.match(await getText('hud-house'), new RegExp(`${index + 1}$`));
      await click('#btn-debug-complete');
      await game.waitFor(`document.getElementById('dialog-complete').open`);
      assert.deepEqual(game.errors, []);
    });
  });

  /** Use a tool on the floor plan, through all the [col, row] cells in one drag. */
  async function build(tool, ...cells) {
    await click(`[data-tool="${tool}"]`);
    await game.evaluate(`document.getElementById('builder-plan').scrollIntoView({ block: 'center' })`);
    // The first drawing on the plan is the whole floor of 12 x 10 cells.
    const floor = await game.evaluate(`(() => {
      const { x, y, width, height } = document.querySelector('#builder-plan rect').getBoundingClientRect();
      return { x, y, width, height };
    })()`);
    await game.drag(cells.map(([col, row]) => [
      floor.x + ((col + 0.5) / 12) * floor.width,
      floor.y + ((row + 0.5) / 10) * floor.height,
    ]));
  }
  const countDiamonds = () =>
    game.evaluate(`document.querySelectorAll('#builder-plan [data-icon="diamond"]').length`);

  test('a house that cannot be finished does not start, and a repaired one does', async () => {
    await click('#btn-complete-menu');
    // The question about saving covers the floor plan on a very small screen.
    await game.resize({ width: 800, height: 900 });
    await click('#btn-builder');
    await click('#btn-builder-clear');
    await click('#btn-builder-play');
    assert.equal(await game.evaluate(`document.querySelectorAll('#builder-message p').length`), 2);

    await build('wall', [0, 5], [11, 5]);
    await build('route', [9, 1]);
    await build('route', [9, 3]);
    await build('diamond', [5, 2]);
    await click('#btn-builder-play');
    await game.waitFor(`document.querySelectorAll('.plan-problem').length === 1`);
    // A doorway in the wall.
    await build('wall', [6, 5]);
    await game.resize();
    await click('#btn-builder-play');
    await walkIn();
    await game.waitFor(`document.getElementById('hud-time').textContent.includes('0:01')`);
    assert.equal(await getIcon('#hud-house'), 'hammer');
    assert.match(await getText('hud-house'), / 1$/);

    await click('#btn-debug-complete');
    await game.waitFor(`document.getElementById('dialog-complete').open`);
    assert.equal(await game.evaluate(`document.getElementById('btn-next').hidden`), true);
    await click('#btn-complete-menu');
    assert.equal(await countDiamonds(), 1);
    assert.equal(await countSaves(), 0);
    assert.deepEqual(game.errors, []);
  });

  test('walking out with all the diamonds finishes the house', async () => {
    // One diamond, straight ahead of the front door.
    await game.resize({ width: 800, height: 900 });
    await build('diamond', [5, 2]);
    await build('diamond', [2, 7]);
    assert.equal(await countDiamonds(), 1);
    await game.resize();
    await click('#btn-builder-play');
    await walkIn();
    await press('keydown', 'KeyW');
    await game.waitFor(`document.getElementById('hud-diamonds').textContent.includes('1/1')`);
    await press('keyup', 'KeyW');
    assert.equal(await game.evaluate(`document.getElementById('dialog-complete').open`), false);
    await press('keydown', 'KeyS');
    await game.waitFor(`document.getElementById('dialog-complete').open`);
    await press('keyup', 'KeyS');
    await click('#btn-complete-menu');
    await click('#btn-builder-menu');
    assert.deepEqual(game.errors, []);
  });

  test('a caught player is thrown out, and walks straight in again', async () => {
    const isCaught = `(() => {
      const { hidden, textContent } = document.getElementById('tutorial-hint');
      return !hidden && /Caught!|Jäit kiinni!/.test(textContent);
    })()`;
    await click('#btn-builder');
    // The homeowner now also comes to the front room, to the wall on the right, where
    // the player ends up.
    await game.resize({ width: 800, height: 900 });
    await build('route', [11, 7]);
    await game.resize();
    await click('#btn-builder-play');
    await walkIn();
    await press('keydown', 'KeyW');
    await game.waitFor(`document.getElementById('hud-diamonds').textContent.includes('1/1')`);
    await press('keyup', 'KeyW');
    await press('keydown', 'KeyD');
    await game.waitFor(isCaught);
    await press('keyup', 'KeyD');
    await game.waitFor(isInYard);
    assert.match(await getText('hud-diamonds'), /0\/1$/);
    assert.equal(await game.evaluate(`document.querySelector('dialog[open]')`), null);
    // No E this time: the door is open.
    await press('keydown', 'KeyW');
    await game.waitFor(`!${isInYard} && !${isCaught}`);
    await press('keyup', 'KeyW');
    await click('#btn-pause');
    await click('#btn-pause-menu');
    await click('#btn-builder-menu');
    assert.deepEqual(game.errors, []);
  });

  test('the car takes the player to a house, and leaving it leads back to the street', async () => {
    const isShown = (id) => game.evaluate(`document.getElementById('${id}').checkVisibility()`);
    // The first visit is at the house before the last one, to see the last gate open.
    await click('#btn-play');
    await game.waitFor(isOnStreet);
    await click('#btn-pause');
    await click('#btn-pause-menu');
    // After that the street starts at the last house.
    await click('#btn-play');
    assert.equal(await getIcon('#hud-house'), 'car');
    assert.equal(await isShown('hud-diamonds'), false);
    assert.equal(await isShown('btn-debug-complete'), false);
    await press('keydown', 'KeyD');
    await game.waitFor(isPrompt('Get in|Nouse autoon'));
    await press('keyup', 'KeyD');
    await tapE();
    await game.waitFor(isPrompt('Get out|Nouse autosta'));
    assert.match(await getText('controls-hint'), /Horn|Töötti/);
    await press('keydown', 'Space');
    await press('keyup', 'Space');
    // Away from the parking place, and stop.
    await press('keydown', 'KeyS');
    await game.waitFor(`document.getElementById('btn-prompt').hidden`);
    await press('keyup', 'KeyS');
    await game.waitFor(isPrompt('Get out|Nouse autosta'));
    await tapE();
    await game.waitFor(isPrompt('Get in|Nouse autoon'));
    // To the fence, and along it to the gate.
    await press('keydown', 'KeyW', 'KeyD');
    await game.waitFor(isPrompt('Go to the (house|bakery)|Mene (talolle|leipomoon)'));
    await press('keyup', 'KeyW', 'KeyD');
    await tapE();
    await walkIn();
    assert.match(await getText('hud-house'), new RegExp(`${LEVELS.length}$`));
    assert.equal(await isShown('hud-diamonds'), true);

    await click('#btn-pause');
    await click('#btn-pause-menu');
    assert.equal(await getIcon('#hud-house'), 'car');
    assert.deepEqual(await game.evaluate(`['btn-start-over', 'pause-goals'].map((id) => document.getElementById(id).hidden)`), [true, true]);
    await click('#btn-pause');
    await click('#btn-pause-menu');
    assert.equal(await isShown('btn-play'), true);
    // A house from the menu leads back to the menu.
    await click('#house-list button');
    await click('#btn-pause');
    await click('#btn-pause-menu');
    assert.equal(await isShown('btn-play'), true);
    assert.deepEqual(game.errors, []);
  });

  test('a click locks the mouse to the picture, and every dialog frees it', async () => {
    const isLocked = `document.pointerLockElement?.matches('.game-view canvas') ?? false`;
    const mouse = (type, button) =>
      game.send('Input.dispatchMouseEvent', { type, x: 240, y: 100, button, clickCount: 1 });
    const clickPicture = async (button = 'left') => {
      await mouse('mousePressed', button);
      await mouse('mouseReleased', button);
    };
    const waitABit = () => new Promise((resolve) => setTimeout(resolve, 300));
    const hintHas = (text) => `/${text}/.test(document.getElementById('controls-hint').textContent)`;

    await click('#house-list button');
    await game.waitFor(hintHas('Lock Camera|Lukitse kamera'));
    await clickPicture('right');
    await waitABit();
    assert.equal(await game.evaluate(isLocked), false);
    await clickPicture();
    await game.waitFor(isLocked);
    await game.waitFor(hintHas('Free Cursor|Vapauta hiiri'));

    await press('keydown', 'KeyP');
    await game.waitFor(`document.getElementById('dialog-pause').open && !document.pointerLockElement`);
    await click('#btn-resume');
    await clickPicture();
    await game.waitFor(isLocked);
    await click('#btn-debug-complete');
    await game.waitFor(`document.getElementById('dialog-complete').open && !document.pointerLockElement`);
    await click('#btn-play-again');

    // Drag mode never locks.
    await click('#btn-pause');
    await click('#btn-pause-settings');
    await click('#btn-camera-mode');
    assert.match(await getText('btn-camera-mode'), /Drag|Raahaus/);
    await click('#btn-settings-done');
    await click('#btn-resume');
    await game.waitFor(hintHas('Look|Katso'));
    await clickPicture();
    await waitABit();
    assert.equal(await game.evaluate(isLocked), false);
    await click('#btn-pause');
    await click('#btn-pause-menu');

    // The dialog also fits on a low screen with this button in it.
    await game.resize({ width: 568, height: 320 });
    await click('#btn-settings');
    for (const language of [1, 2]) {
      const extra = await game.evaluate(`(() => {
        const dialog = document.getElementById('dialog-settings');
        return [dialog.scrollHeight - dialog.clientHeight, dialog.scrollWidth - dialog.clientWidth];
      })()`);
      assert.deepEqual(extra, [0, 0], `language ${language}`);
      await click('#screen-menu [data-action="toggle-language"]');
    }
    await click('#btn-settings-done');
    await game.resize();
    assert.deepEqual(game.errors, []);
  });

  test('the pause dialog needs no scrolling on phones', async () => {
    await click('#house-list button');
    await click('#btn-pause');
    for (const [width, height] of [[568, 320], [667, 375], [844, 390], [320, 568], [390, 844]]) {
      await game.resize({ width, height });
      for (let step = 0; step < 6; step += 1) {
        const extra = await game.evaluate(`(() => {
          const dialog = document.getElementById('dialog-pause');
          return [dialog.scrollHeight - dialog.clientHeight, dialog.scrollWidth - dialog.clientWidth];
        })()`);
        assert.deepEqual(extra, [0, 0], `${width} x ${height}, step ${step}`);
        await click('#dialog-pause [data-action="change-mode"]');
        if (step === 2) await click('#dialog-pause [data-action="toggle-language"]');
      }
      await click('#dialog-pause [data-action="toggle-language"]');
    }
    await game.resize();
    await click('#btn-pause-menu');
    assert.deepEqual(game.errors, []);
  });

  test('the results need no scrolling on phones', async () => {
    // The first house, so that there is a next one.
    await click('#house-list button');
    await click('#btn-debug-complete');
    await game.waitFor(`document.getElementById('dialog-complete').open`);
    // The language button of the pause dialog also works while that dialog is closed.
    for (const language of [1, 2]) {
      // As when two things open at once, whatever the player had before.
      await game.evaluate(`(() => {
        const items = document.getElementById('complete-items');
        items.hidden = false;
        items.textContent = 'Uutta asuissa: Velhonhattu, Avaruuspuku!';
      })()`);
      for (const [width, height] of [[568, 320], [667, 375], [812, 375], [844, 340], [320, 568], [375, 667], [390, 844]]) {
        await game.resize({ width, height });
        const extra = await game.evaluate(`(() => {
          const dialog = document.getElementById('dialog-complete');
          return [dialog.scrollHeight - dialog.clientHeight, dialog.scrollWidth - dialog.clientWidth];
        })()`);
        assert.deepEqual(extra, [0, 0], `${width} x ${height}, language ${language}`);
      }
      await click('#dialog-pause [data-action="toggle-language"]');
    }
    await game.resize();
    await click('#btn-complete-menu');
    assert.deepEqual(game.errors, []);
  });

  const getBox = (selector) =>
    game.evaluate(`(() => {
      const { x, y, width, height } = document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect();
      return { x, y, width, height, right: innerWidth - x - width, bottom: innerHeight - y - height };
    })()`);
  const getMiddle = async (selector) => {
    const { x, y, width, height } = await getBox(selector);
    return { x: x + width / 2, y: y + height / 2 };
  };
  const isHidden = (id) => game.evaluate(`document.getElementById('${id}').hidden`);

  test('all fingers work at the same time on a phone', async () => {
    await game.resize({ width: 844, height: 390 });
    await game.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
    const touch = (type, ...touchPoints) => game.send('Input.dispatchTouchEvent', { type, touchPoints });
    const tap = async (point) => {
      await touch('touchStart', point);
      await touch('touchEnd');
    };
    await click('#house-list button');
    // The first touch shows the controls.
    await tap({ x: 420, y: 200, id: 9 });
    await game.waitFor(`!document.getElementById('touch-controls').hidden`);
    assert.equal(await isHidden('touch-controls'), false);
    assert.equal(await isHidden('consent-banner'), true);

    const [stick, jump, sneak] = await Promise.all(['.stick', '.touch-jump', '.touch-sneak'].map(getBox));
    assert.equal(stick.x, jump.right);
    assert.equal(stick.bottom, jump.bottom);
    assert.ok(Math.abs(jump.width / sneak.width - 1.25) < 0.01);

    const getKnob = () => game.evaluate(`document.querySelector('.stick-knob').style.transform`);
    const isFaded = `document.getElementById('controls-hint').classList.contains('faded')`;
    const walking = { x: stick.x + stick.width / 2, y: stick.y + 10, id: 1 };
    // Beside the buttons at the top, which must not be in the way.
    const looking = { x: 600, y: 30, id: 2 };
    await touch('touchStart', walking);
    const knob = await getKnob();
    assert.notEqual(knob, 'translate(0%, 0%)');
    await touch('touchStart', walking, looking);
    for (const x of [620, 640, 660]) await touch('touchMove', walking, { ...looking, x });
    await game.waitFor(isFaded);
    const lookingNow = { ...looking, x: 660 };
    for (const selector of ['.touch-sneak', '.touch-jump', '.hud .btn-round']) {
      const tapping = { ...(await getMiddle(selector)), id: 3 };
      await touch('touchStart', walking, lookingNow, tapping);
      // This lists the fingers that are lifted.
      await touch('touchEnd', tapping);
    }
    assert.equal(await game.evaluate(`document.querySelector('.touch-sneak').getAttribute('aria-pressed')`), 'true');
    assert.equal(await getIcon('.hud .btn-round'), 'soundOff');
    assert.equal(await getKnob(), knob);
    await touch('touchEnd', lookingNow);
    assert.equal(await getKnob(), knob);
    await touch('touchEnd', walking);
    assert.equal(await getKnob(), 'translate(0%, 0%)');
    assert.equal(await game.evaluate('document.pointerLockElement'), null);
    await click('.hud .btn-round');
    assert.deepEqual(game.errors, []);
  });

  test('the action button is in the arc of the right thumb', async () => {
    const touch = (type, ...touchPoints) => game.send('Input.dispatchTouchEvent', { type, touchPoints });
    const isShown = (selector) => `document.querySelector('${selector}').checkVisibility()`;
    const isJumpOff = `document.querySelector('.touch-jump').getAttribute('aria-disabled') === 'true'`;
    const actionIcon = (name) => `document.querySelector('.touch-action .icon')?.dataset.icon === '${name}'`;
    await click('#btn-pause');
    await click('#btn-pause-menu');
    await click('#house-list button');
    await walkIn();
    // Back from the keyboard to the touch controls.
    await touch('touchStart', { x: 420, y: 150, id: 9 });
    await touch('touchEnd');
    await game.waitFor(`!document.getElementById('touch-controls').hidden`);
    assert.equal(await game.evaluate(isShown('.touch-action')), false);

    // The wardrobe is straight to the right of the front door.
    const stick = await getBox('.stick');
    const walking = { x: stick.x + stick.width - 5, y: stick.y + stick.height / 2, id: 1 };
    const looking = { x: 420, y: 150, id: 2 };
    await touch('touchStart', walking);
    await game.waitFor(isShown('.touch-action'));
    assert.equal(await game.evaluate(actionIcon('door')), true);
    assert.equal(await game.evaluate(isShown('#btn-prompt')), false);
    await touch('touchStart', walking, looking);
    const knob = await game.evaluate(`document.querySelector('.stick-knob').style.transform`);
    const hiding = { ...(await getMiddle('.touch-action')), id: 3 };
    await touch('touchStart', walking, looking, hiding);
    await touch('touchEnd', hiding);
    await game.waitFor(`${actionIcon('exit')} && ${isJumpOff}`);
    assert.equal(await game.evaluate(`document.querySelector('.stick-knob').style.transform`), knob);
    await touch('touchEnd', looking);
    await touch('touchEnd', walking);
    assert.equal(await game.evaluate(isShown('#btn-prompt')), false);

    await click('#btn-pause');
    for (const [width, height] of [[320, 568], [360, 640], [390, 844], [480, 800], [481, 800], [568, 320], [844, 390], [1024, 768]]) {
      await game.resize({ width, height });
      const size = `${width} x ${height}`;
      const parts = await Promise.all(['.stick', '.touch-action', '.touch-sneak', '.touch-jump'].map(getBox));
      const circles = parts.map((box) => ({ x: box.x + box.width / 2, y: box.y + box.height / 2, r: box.width / 2 }));
      circles.forEach((a, i) => circles.slice(i + 1).forEach((b, j) => {
        const gap = Math.hypot(a.x - b.x, a.y - b.y) - a.r - b.r;
        assert.ok(gap >= 12, `${size}: ${gap} px between ${i} and ${i + 1 + j}`);
      }));
      for (const box of parts) assert.ok(Math.min(box.x, box.y, box.right, box.bottom) >= 16, size);
      const [, action, sneak, jump] = circles;
      assert.ok(action.x < sneak.x && sneak.x < jump.x && sneak.y < jump.y, size);
    }
    await game.resize({ width: 844, height: 390 });
    await click('#btn-resume');
    const leaving = { ...(await getMiddle('.touch-action')), id: 4 };
    await touch('touchStart', leaving);
    await touch('touchEnd');
    await game.waitFor(`${actionIcon('door')} && !(${isJumpOff})`);
    assert.deepEqual(game.errors, []);
  });

  test('the picture fills a phone with a notch, and the buttons keep clear of it', async () => {
    const setSafeArea = (insets) => game.send('Emulation.setSafeAreaInsetsOverride', { insets });
    // An iPhone 13 mini on its side and upright.
    for (const [width, height, insets] of [
      [812, 375, { top: 0, left: 50, right: 50, bottom: 21 }],
      [375, 812, { top: 50, left: 0, right: 0, bottom: 34 }],
    ]) {
      const size = `${width} x ${height}`;
      await game.resize({ width, height });
      await setSafeArea(insets);
      // The canvas follows on the next frame.
      await game.waitFor(`(() => {
        const { x, y, width, height } = document.querySelector('.game-view canvas').getBoundingClientRect();
        return x === 0 && y === 0 && width === ${width} && height === ${height};
      })()`);
      for (const selector of ['#btn-pause', '.hud .btn-round', '.stick', '.touch-sneak', '.touch-jump', '.game-messages', '#btn-debug-complete']) {
        const box = await getBox(selector);
        assert.ok(box.x >= insets.left && box.right >= insets.right, `${size}: ${selector} is at the side`);
        assert.ok(box.y >= insets.top && box.bottom >= insets.bottom, `${size}: ${selector} is at the edge`);
      }
    }
    await setSafeArea({});
    await game.resize({ width: 844, height: 390 });
    assert.deepEqual(game.errors, []);
  });

  test('language and settings are in the pause dialog', async () => {
    assert.equal(await game.evaluate(`document.querySelector('.hud [data-action="toggle-language"]')`), null);
    await click('#btn-pause');
    const before = await getText('pause-title');
    await click('#btn-pause-settings');
    for (const language of [1, 2]) {
      assert.ok(await getText('settings-title'), `language ${language}`);
      await click('#dialog-pause [data-action="toggle-language"]');
    }
    assert.equal(await getText('pause-title'), before);
    await game.evaluate(`(() => {
      const slider = document.getElementById('setting-music');
      slider.value = 4;
      slider.dispatchEvent(new Event('input'));
    })()`);
    await click('#btn-settings-done');
    assert.equal(await game.evaluate(`document.getElementById('dialog-pause').open`), true);
    assert.equal(await countSaves(), 0);
    await click('#btn-pause-menu');
    await game.send('Emulation.setTouchEmulationEnabled', { enabled: false });
    await game.resize();
    assert.deepEqual(game.errors, []);
  });

  test('the settings can check for updates', async () => {
    const getStatus = () => game.evaluate(`document.getElementById('update-status').dataset.status`);
    // Answers in place of the server. The first one is the real answer.
    await game.evaluate(`(() => {
      window.realFetch = window.fetch;
      window.askedFor = [];
      window.answerWith = (answer) => {
        window.fetch = (address, options) => {
          askedFor.push(String(address));
          return answer ? answer() : realFetch(address, options);
        };
      };
      answerWith(null);
    })()`);
    // Before opening: a scrollbar of the smaller size would make itself needed.
    await game.resize({ width: 568, height: 320 });
    await click('#btn-settings');
    assert.equal(await getStatus(), '');
    assert.match(await getText('settings-version'), /^v\d+\.\d+\.\d+$/);

    const check = async (status) => {
      await click('#btn-check-update');
      await game.waitFor(`document.getElementById('update-status').dataset.status === '${status}'`);
    };
    await check('latest');
    assert.match(await game.evaluate('askedFor.at(-1)'), /^\.\/version\.json\?t=\d+$/);
    assert.equal(await isHidden('btn-settings-update'), true);

    await game.evaluate(`answerWith(() => Promise.reject(new TypeError('No network')))`);
    await check('offline');
    assert.equal(await isHidden('btn-settings-update'), true);

    await game.evaluate(`answerWith(() => Promise.resolve(new Response('{"version":"99.1.2"}')))`);
    await check('available');
    assert.match(await getText('update-status'), /\(v99\.1\.2\)/);
    assert.equal(await isHidden('btn-settings-update'), false);
    assert.equal(await isHidden('update-notice'), false);

    // Everything fits on a small phone on its side, also with the longest answer and
    // the button that only players with a mouse see.
    await press('keydown', 'ShiftLeft');
    await press('keyup', 'ShiftLeft');
    assert.equal(await isHidden('btn-camera-mode'), false);
    for (const language of [1, 2]) {
      await click('#screen-menu [data-action="toggle-language"]');
      const extra = await game.evaluate(`(() => {
        const dialog = document.getElementById('dialog-settings');
        return [dialog.scrollHeight - dialog.clientHeight, dialog.scrollWidth - dialog.clientWidth];
      })()`);
      assert.deepEqual(extra, [0, 0], `language ${language}`);
    }
    await game.resize();

    // Back on the same version, the menu does not ask to update either.
    await game.evaluate('answerWith(null)');
    await check('latest');
    assert.equal(await isHidden('update-notice'), true);
    await game.evaluate('window.fetch = realFetch');
    await click('#btn-settings-done');
    assert.deepEqual(game.errors, []);
  });

  test('a game controller works in the menu, the settings and a house', async () => {
    await game.evaluate(`(() => {
      window.pad = { id: 'Xbox', connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: [] };
      window.hold = (...indexes) => {
        pad.buttons = Array.from({ length: 17 }, (_, index) => ({ pressed: indexes.includes(index) }));
      };
      hold();
      navigator.getGamepads = () => [pad];
      dispatchEvent(new Event('gamepadconnected'));
    })()`);
    // Down for one frame only, however slow the frames are. A direction that is
    // held for longer repeats.
    const press = (index) =>
      game.send('Runtime.evaluate', {
        expression: `new Promise((done) => {
          hold(${index});
          requestAnimationFrame(() => {
            hold();
            requestAnimationFrame(done);
          });
        })`,
        awaitPromise: true,
      });
    const [A, B, START, LEFT] = [0, 1, 9, 14];
    const getFocus = () => game.evaluate('document.activeElement.id');

    await game.evaluate('document.activeElement.blur()');
    await press(LEFT);
    assert.equal(await getFocus(), 'btn-play');
    await press(A);
    await game.waitFor(isOnStreet);
    assert.equal(await isHidden('touch-controls'), true);
    await press(START);
    assert.equal(await game.evaluate(`document.getElementById('dialog-pause').open`), true);
    await click('#btn-pause-settings');
    assert.equal(await getFocus(), 'setting-music');
    await press(LEFT);
    assert.equal(await game.evaluate(`document.getElementById('setting-music').value`), '3');
    await press(B);
    assert.equal(await game.evaluate(`document.getElementById('dialog-pause').open`), true);
    await press(START);
    assert.equal(await game.evaluate(`document.getElementById('dialog-pause').open`), false);
    await press(START);
    await click('#btn-pause-menu');
    assert.deepEqual(game.errors, []);
  });

  test('progress is saved only after the player agrees', async () => {
    assert.equal(await countSaves(), 0);
    await click('#btn-consent-accept');
    assert.equal(await countSaves(), 1);
    await game.load();
    assert.equal(await countOpenHouses(), LEVELS.length);
    assert.equal(await getText('challenge-badges'), ' 1');
    assert.equal(await game.evaluate(`document.getElementById('setting-music').value`), '3');
    assert.equal(await game.evaluate(`document.getElementById('btn-camera-mode').dataset.mode`), 'drag');
    assert.equal(await game.evaluate(`document.querySelector('[data-kind="car"] .item:nth-child(2)').ariaPressed`), 'true');
    // The house that the player built.
    await click('#btn-builder');
    assert.equal(await countDiamonds(), 1);
    assert.deepEqual(game.errors, []);
  });

  test('a hint comes only once, also after a reload, until the hints are reset', async () => {
    const isHintShown = `document.getElementById('tutorial-hint').checkVisibility()`;
    const isCarHint = `${isHintShown} && /car|auto/.test(document.getElementById('tutorial-hint-text').textContent)`;
    const getSaved = () => game.evaluate(`JSON.parse(localStorage.getItem('diamond-sneak:save')).seenHints`);
    await game.load();
    await click('#btn-settings');
    const before = await getText('btn-reset-hints');
    await click('#btn-reset-hints');
    assert.notEqual(await getText('btn-reset-hints'), before);
    await click('#btn-settings-done');
    assert.deepEqual(await getSaved(), []);

    await click('#btn-play');
    await game.waitFor(isCarHint);
    // Saved already, while the hint is still there.
    assert.deepEqual(await getSaved(), ['hint-car']);
    await click('#btn-hint-close');
    await game.waitFor(`!(${isHintShown})`);

    await game.load();
    await click('#btn-play');
    await game.waitFor(`document.getElementById('controls-hint').checkVisibility()`);
    assert.equal(await game.evaluate(isHintShown), false);

    // In the middle of a game it works at once.
    await click('#btn-pause');
    await click('#btn-pause-settings');
    await click('#btn-reset-hints');
    await click('#btn-settings-done');
    await click('#btn-resume');
    await game.waitFor(isCarHint);
    // Nobody closes this one.
    await game.waitFor(`!(${isHintShown})`);
    await click('#btn-pause');
    await click('#btn-pause-menu');
    assert.deepEqual(game.errors, []);
  });
});
