import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { LEVELS } from '../../src/levels.js';
import { sneakThrough } from './sneak-through.js';

/** Every mode has a test file of its own, because files run at the same time. */
export function testSneaking(mode) {
  describe(`every house can be finished without being seen in ${mode} mode`, () => {
    LEVELS.forEach((layout, index) => {
      test(`house ${index + 1}`, () => assert.equal(sneakThrough(layout, mode).problem, undefined));
    });
  });
}

/** For the daily challenge. The tests above cover its other twists. */
export function testSneakingWithoutHiding(mode) {
  describe(`a house can be finished without hiding or being seen in ${mode} mode`, () => {
    LEVELS.forEach((layout, index) => {
      const skip = layout.needsHiding && 'needs its hiding spots';
      test(`house ${index + 1}`, { skip }, () =>
        assert.equal(sneakThrough(layout, mode, 'hiding').problem, undefined));
    });
  });
}
