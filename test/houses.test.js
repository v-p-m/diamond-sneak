import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { LEVELS } from '../src/levels.js';
import { checkHouse } from './helpers/check-house.js';

describe('every house can be finished', () => {
  LEVELS.forEach((layout, index) => {
    test(`house ${index + 1}`, () => assert.deepEqual(checkHouse(layout), []));
  });
});
