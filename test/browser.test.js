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
  const countOpenHouses = () =>
    game.evaluate(`document.querySelectorAll('#house-list button:not(:disabled)').length`);
  const countSaves = () => game.evaluate('localStorage.length');

  test('the menu opens in both languages', async () => {
    const before = await getText('btn-play');
    await click('#screen-menu [data-action="toggle-language"]');
    assert.notEqual(await getText('btn-play'), before);
    assert.deepEqual(game.errors, []);
  });

  test('the daily challenge gives a badge, but no stars and no next house', async () => {
    await click('#btn-challenge');
    await game.waitFor(`document.getElementById('hud-time').textContent.includes('0:01')`);
    assert.match(await getText('hud-house'), /^🏅/u);
    await click('#btn-debug-complete');
    await game.waitFor(`document.getElementById('dialog-complete').open`);
    assert.equal(await game.evaluate(`document.getElementById('btn-next').hidden`), true);
    await click('#btn-complete-menu');
    assert.equal(await getText('challenge-badges'), '🏅 1');
    assert.match(await game.evaluate(`document.querySelector('.star-total').textContent`), /^⭐ 0\//u);
    assert.equal(await countOpenHouses(), 1);
    assert.deepEqual(game.errors, []);
  });

  LEVELS.forEach(({ diamonds }, index) => {
    test(`house ${index + 1} starts and runs`, async () => {
      await click(index === 0 ? '#btn-play' : '#btn-next');
      // The clock only moves when frames are drawn without errors.
      await game.waitFor(`document.getElementById('hud-time').textContent.includes('0:01')`);
      assert.match(await getText('hud-diamonds'), new RegExp(`0/${diamonds.length}$`));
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
  const countDiamonds = async () =>
    (await game.evaluate(`document.getElementById('builder-plan').textContent`)).split('💎').length - 1;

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
    await game.waitFor(`document.getElementById('hud-time').textContent.includes('0:01')`);
    assert.match(await getText('hud-house'), /^🔨.* 1$/u);

    await click('#btn-debug-complete');
    await game.waitFor(`document.getElementById('dialog-complete').open`);
    assert.equal(await game.evaluate(`document.getElementById('btn-next').hidden`), true);
    await click('#btn-complete-menu');
    assert.equal(await countDiamonds(), 1);
    assert.equal(await countSaves(), 0);
    await click('#btn-builder-menu');
    assert.deepEqual(game.errors, []);
  });

  test('progress is saved only after the player agrees', async () => {
    assert.equal(await countSaves(), 0);
    await click('#btn-consent-accept');
    assert.equal(await countSaves(), 1);
    await game.load();
    assert.equal(await countOpenHouses(), LEVELS.length);
    assert.equal(await getText('challenge-badges'), '🏅 1');
    // The house that the player built.
    await click('#btn-builder');
    assert.equal(await countDiamonds(), 1);
    assert.deepEqual(game.errors, []);
  });
});
