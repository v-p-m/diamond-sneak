// What the homeowner sees. The same shape is drawn on the floor and used for
// the check, so the player can trust the picture.

import * as THREE from 'three';
import { castRay, isLineClear, toRect } from './floorplan.js';
import { createCanvasTexture } from './textures.js';

// How far the light reaches, unless setReach() makes it bigger or smaller.
const RANGE = 4.5;
const HALF_ANGLE = THREE.MathUtils.degToRad(32);
const SEGMENTS = 48;
// Above the rugs and the spilled juice.
const FLOOR_OFFSET = 0.05;
// Lower furniture does not hide a standing player.
const BLOCKING_HEIGHT = 1.4;
const CALM = new THREE.Color(0x2f9bff);
const CURIOUS = new THREE.Color(0xffc400);
const ALARMED = new THREE.Color(0xff2d20);

// The light texture covers the floor from the eye to RANGE ahead, and HALF_WIDTH
// to both sides, which is slightly wider than the cone.
const TEXTURE_SIZE = 256;
const HALF_WIDTH = RANGE * Math.sin(HALF_ANGLE) * 1.05;

/**
 * White light that is strongest near the eye and fades towards the edges. It
 * stays visible right up to the edge, so nobody is seen outside the light.
 */
function createLightTexture() {
  return createCanvasTexture(TEXTURE_SIZE, TEXTURE_SIZE, (context, width, height) => {
    const image = context.createImageData(width, height);
    const { smoothstep, lerp } = THREE.MathUtils;
    for (let row = 0; row < height; row += 1) {
      for (let column = 0; column < width; column += 1) {
        const side = ((column + 0.5) / width) * 2 - 1;
        const lateral = side * HALF_WIDTH;
        // The first row of the picture is the far end.
        const ahead = (1 - (row + 0.5) / height) * RANGE;
        const distance = Math.hypot(lateral, ahead) / RANGE;
        const angle = Math.abs(Math.atan2(lateral, ahead)) / HALF_ANGLE;
        const beam = lerp(1, 0.5, distance);
        const softEdge = lerp(0.45, 1, 1 - smoothstep(Math.max(angle, distance), 0.7, 0.97));
        const cut = 1 - smoothstep(Math.max(angle, distance), 0.97, 1.01);
        const offset = (row * width + column) * 4;
        image.data.fill(255, offset, offset + 3);
        image.data[offset + 3] = Math.round(255 * beam * softEdge * cut);
      }
    }
    context.putImageData(image, 0, 0);
  });
}

/** `solids` are those of one storey. Nobody sees through the floor. */
export function createVision(solids) {
  const tallSolids = solids
    .filter(({ bounds }) => bounds.max.y >= BLOCKING_HEIGHT)
    .map((solid) => ({ solid, rect: toRect(solid.bounds) }));
  // An open door no longer blocks the view.
  const getBlockers = () => tallSolids.filter(({ solid }) => !solid.isOpen).map(({ rect }) => rect);

  // A fan: the eye first, then the points along the far edge.
  const points = new THREE.BufferAttribute(new Float32Array((SEGMENTS + 2) * 3), 3);
  points.setUsage(THREE.DynamicDrawUsage);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', points);
  const textureSpots = new THREE.BufferAttribute(new Float32Array((SEGMENTS + 2) * 2), 2);
  textureSpots.setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('uv', textureSpots);
  geometry.setIndex(Array.from({ length: SEGMENTS }, (_, index) => [0, index + 1, index + 2]).flat());
  const material = new THREE.MeshBasicMaterial({
    color: CALM,
    map: createLightTexture(),
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const cone = new THREE.Mesh(geometry, material);
  // The points move every frame, so stored bounds would be out of date.
  cone.frustumCulled = false;
  cone.renderOrder = 1;

  // The light keeps its shape: twice as long is also twice as wide.
  let range = RANGE;

  function setPoint(index, eye, heading, angle, length) {
    points.setXYZ(
      index,
      eye.x + Math.sin(heading + angle) * length,
      (eye.y ?? 0) + FLOOR_OFFSET,
      eye.z + Math.cos(heading + angle) * length,
    );
    textureSpots.setXY(
      index,
      0.5 + ((Math.sin(angle) * length) / (HALF_WIDTH * 2)) * (RANGE / range),
      (Math.cos(angle) * length) / range,
    );
  }

  return {
    cone,

    /** Make the light `factor` times its normal size. */
    setReach(factor) {
      range = RANGE * factor;
    },

    canSee(eye, heading, target) {
      const dx = target.x - eye.x;
      const dz = target.z - eye.z;
      const distance = Math.hypot(dx, dz);
      if (distance > range) return false;
      // The cosine of the angle between the two directions, times distance.
      const ahead = dx * Math.sin(heading) + dz * Math.cos(heading);
      return ahead >= distance * Math.cos(HALF_ANGLE) && isLineClear(getBlockers(), eye, target);
    },

    /**
     * Redraw the cone. `curiosity` from 0 to 1 turns it from blue to yellow, and
     * `alarm` from 0 to 1 through yellow to red.
     */
    draw(eye, heading, curiosity, alarm) {
      const blockers = getBlockers();
      setPoint(0, eye, heading, 0, 0);
      for (let index = 0; index <= SEGMENTS; index += 1) {
        const angle = HALF_ANGLE * ((index / SEGMENTS) * 2 - 1);
        const dirX = Math.sin(heading + angle);
        const dirZ = Math.cos(heading + angle);
        setPoint(index + 1, eye, heading, angle, castRay(blockers, eye, dirX, dirZ, range));
      }
      points.needsUpdate = true;
      textureSpots.needsUpdate = true;
      const yellow = Math.max(curiosity, Math.min(alarm * 3, 1));
      material.color.lerpColors(CALM, CURIOUS, yellow);
      material.color.lerp(ALARMED, THREE.MathUtils.smoothstep(alarm, 0.25, 0.9));
    },
  };
}
