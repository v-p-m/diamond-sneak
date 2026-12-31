import './helpers/canvas-stub.js';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three';
import { createFurniture } from '../src/furniture.js';
import { createHidingSpot } from '../src/hiding.js';
import { inflateBoxes } from '../src/outline.js';

for (const type of ['wardrobe', 'bed', 'sofa']) {
  test(`a ${type} glows and has eyes only while the player is inside`, () => {
    const object = createFurniture({ type, x: 3, z: -2, turn: 1 });
    const bounds = new THREE.Box3().setFromObject(object);
    const model = object.children[0];
    const spot = createHidingSpot({ object, bounds });
    const extras = object.children.filter((part) => part !== model);
    const areShown = () => extras.map(({ visible }) => visible);
    assert.deepEqual(areShown(), [false, false]);

    spot.setOccupied(true);
    // Through all the pictures of the eyes.
    for (let frame = 0; frame < 200; frame += 1) spot.animate(0.05);
    assert.deepEqual(areShown(), [true, true]);
    spot.setOccupied(false);
    assert.deepEqual(areShown(), [false, false]);

    // Starting over while the player is inside.
    spot.setOccupied(true);
    spot.reset();
    assert.deepEqual(areShown(), [false, false]);
  });

  test(`the outline of a ${type} is equally wide on all sides`, () => {
    const { geometry } = createFurniture({ type, x: 0, z: 0 }).children[0];
    const larger = inflateBoxes(geometry, 0.1);
    geometry.computeBoundingBox();
    larger.computeBoundingBox();
    const expected = geometry.boundingBox.clone().expandByScalar(0.1);
    assert.ok(larger.boundingBox.min.distanceTo(expected.min) < 1e-5);
    assert.ok(larger.boundingBox.max.distanceTo(expected.max) < 1e-5);
  });
}
