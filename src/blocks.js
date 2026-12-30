// Small helpers for building models out of coloured blocks.

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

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

const isPlainBlock = ({ isMesh, isInstancedMesh, material }) =>
  isMesh &&
  !isInstancedMesh &&
  material.isMeshLambertMaterial &&
  !material.map &&
  !material.transparent;

/** The shape of a block, placed and coloured as it is seen from `parent`. */
function bakeBlock(mesh, toParent) {
  // Shapes can only be merged when they all store their triangles the same way.
  const geometry = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
  geometry.deleteAttribute('uv');
  geometry.applyMatrix4(toParent.clone().multiply(mesh.matrixWorld));
  const { r, g, b } = mesh.material.color;
  const { count } = geometry.attributes.position;
  const colors = Float32Array.from({ length: count * 3 }, (_, index) => [r, g, b][index % 3]);
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geometry;
}

/**
 * Turn all the plain blocks inside `parent` into one mesh, which is much faster
 * to draw. They can no longer move on their own. Blocks inside groups are left
 * alone when `deep` is false. Returns `parent`.
 */
export function mergeBlocks(parent, { deep = true } = {}) {
  parent.updateWorldMatrix(true, true);
  const blocks = [];
  if (deep) parent.traverse((part) => isPlainBlock(part) && blocks.push(part));
  else blocks.push(...parent.children.filter(isPlainBlock));
  if (blocks.length < 2) return parent;

  const toParent = parent.matrixWorld.clone().invert();
  const parts = blocks.map((block) => bakeBlock(block, toParent));
  const merged = new THREE.Mesh(
    mergeGeometries(parts),
    new THREE.MeshLambertMaterial({ vertexColors: true }),
  );
  merged.castShadow = true;
  merged.receiveShadow = true;
  blocks.forEach((block) => block.removeFromParent());
  return parent.add(merged);
}

/** Free the graphics memory of everything inside `object`. */
export function disposeModels(object) {
  object.traverse((part) => {
    if (part.isInstancedMesh) part.dispose();
    part.geometry?.dispose();
    part.material?.map?.dispose();
    part.material?.dispose();
  });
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
