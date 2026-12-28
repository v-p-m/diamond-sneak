// Small helpers for building models out of coloured blocks.

import * as THREE from 'three';

/** Add a box to `parent`. The position is the centre of the box. */
export function addBlock(parent, color, [w, h, d], [x, y, z]) {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshLambertMaterial({ color }),
  );
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

/** A bouncing arrow that points down at something important. */
export function createArrow(color) {
  const arrow = new THREE.Group();
  addBlock(arrow, color, [0.16, 0.3, 0.16], [0, 0.45, 0]);
  const tip = new THREE.Mesh(
    new THREE.ConeGeometry(0.26, 0.32, 4),
    new THREE.MeshLambertMaterial({ color }),
  );
  tip.rotation.x = Math.PI;
  tip.position.y = 0.16;
  arrow.add(tip);
  // Glow a little, so the arrow stands out in the shade.
  arrow.traverse((part) => part.material?.emissive.set(color).multiplyScalar(0.4));
  return arrow;
}
