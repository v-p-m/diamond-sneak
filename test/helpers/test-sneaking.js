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
