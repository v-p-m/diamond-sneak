// A burst of confetti for something to celebrate, such as a gate that opens.

import * as THREE from 'three';
import { createRandom } from './yard.js';

const COUNT = 70;
const SECONDS = 2.6;
const GRAVITY = 5;
const COLORS = [0xff5da2, 0xffd43b, 0x58d64a, 0x4cc3ff, 0xb38bff, 0xff7a59];

export function createConfetti() {
  const random = createRandom(99);
  const pieces = Array.from({ length: COUNT }, () => {
    const angle = random() * Math.PI * 2;
    const speed = 0.4 + random() * 1.7;
    return {
      x: Math.sin(angle) * speed,
      y: 3 + random() * 3,
      z: Math.cos(angle) * speed,
      spin: 4 + random() * 8,
    };
  });
  const object = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.13, 0.02, 0.09),
    new THREE.MeshLambertMaterial(),
    COUNT,
  );
  pieces.forEach((_, index) => object.setColorAt(index, new THREE.Color(COLORS[index % COLORS.length])));
  // The pieces fly far from where the mesh is.
  object.frustumCulled = false;
  object.visible = false;
  const piece = new THREE.Object3D();
  let time = 0;

  function place() {
    // Shrinks away at the end.
    const scale = Math.min((SECONDS - time) / 0.5, 1);
    pieces.forEach(({ x, y, z, spin }, index) => {
      piece.position.set(x * time, Math.max(y * time - (GRAVITY * time * time) / 2, 0.02 - object.position.y), z * time);
      piece.rotation.set(spin * time, spin * time * 0.7, 0);
      piece.scale.setScalar(scale);
      piece.updateMatrix();
      object.setMatrixAt(index, piece.matrix);
    });
    object.instanceMatrix.needsUpdate = true;
  }

  return {
    object,
    start({ x, y, z }) {
      object.position.set(x, y, z);
      object.visible = true;
      time = 0;
      place();
    },
    stop() {
      object.visible = false;
    },
    update(delta) {
      if (!object.visible) return;
      time += delta;
      if (time >= SECONDS) object.visible = false;
      else place();
    },
  };
}
