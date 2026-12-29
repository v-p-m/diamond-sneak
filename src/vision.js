// What the homeowner sees. The same shape is drawn on the floor and used for
// the check, so the player can trust the picture.

import * as THREE from 'three';
import { castRay, isLineClear, toRect } from './floorplan.js';

const RANGE = 4.5;
const HALF_ANGLE = THREE.MathUtils.degToRad(32);
const SEGMENTS = 48;
// Above the rugs and the spilled juice.
const FLOOR_OFFSET = 0.05;
// Lower furniture does not hide a standing player.
const BLOCKING_HEIGHT = 1.4;
const CALM = new THREE.Color(0xffe600);
const ALARMED = new THREE.Color(0xff3b30);

export function createVision(solids) {
  const blockers = solids
    .filter(({ bounds }) => bounds.max.y >= BLOCKING_HEIGHT)
    .map(({ bounds }) => toRect(bounds));

  // A fan: the eye first, then the points along the far edge.
  const points = new THREE.BufferAttribute(new Float32Array((SEGMENTS + 2) * 3), 3);
  points.setUsage(THREE.DynamicDrawUsage);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', points);
  geometry.setIndex(Array.from({ length: SEGMENTS }, (_, index) => [0, index + 1, index + 2]).flat());
  const material = new THREE.MeshBasicMaterial({
    color: CALM,
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const cone = new THREE.Mesh(geometry, material);
  // The points move every frame, so stored bounds would be out of date.
  cone.frustumCulled = false;

  return {
    cone,

    canSee(eye, heading, target) {
      const dx = target.x - eye.x;
      const dz = target.z - eye.z;
      const distance = Math.hypot(dx, dz);
      if (distance > RANGE) return false;
      // The cosine of the angle between the two directions, times distance.
      const ahead = dx * Math.sin(heading) + dz * Math.cos(heading);
      return ahead >= distance * Math.cos(HALF_ANGLE) && isLineClear(blockers, eye, target);
    },

    /** Redraw the cone. `alarm` from 0 to 1 turns it from yellow to red. */
    draw(eye, heading, alarm) {
      points.setXYZ(0, eye.x, FLOOR_OFFSET, eye.z);
      for (let index = 0; index <= SEGMENTS; index += 1) {
        const angle = heading + HALF_ANGLE * ((index / SEGMENTS) * 2 - 1);
        const dirX = Math.sin(angle);
        const dirZ = Math.cos(angle);
        const length = castRay(blockers, eye, dirX, dirZ, RANGE);
        points.setXYZ(index + 1, eye.x + dirX * length, FLOOR_OFFSET, eye.z + dirZ * length);
      }
      points.needsUpdate = true;
      material.color.lerpColors(CALM, ALARMED, alarm);
    },
  };
}
