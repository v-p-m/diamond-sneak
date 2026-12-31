// A glowing outline around a piece of furniture. It shows through walls, so the
// player always finds it. Needs a renderer with a stencil buffer.

import * as THREE from 'three';

const COLOR = 0xffc53d;
// From the edge outwards, in metres: a crisp line, and a halo that fades away.
const LAYERS = [
  { margin: 0.05, opacity: 1 },
  { margin: 0.1, opacity: 0.4 },
  { margin: 0.16, opacity: 0.2 },
];
const RENDER_ORDER = 7;
const PULSE_SPEED = 4;
// mergeBlocks() stores every box as 12 separate triangles.
const BOX_VERTICES = 36;

/** A copy of merged boxes in which every box is `margin` bigger on all sides. */
export function inflateBoxes(geometry, margin) {
  const source = geometry.attributes.position;
  const position = source.clone();
  const box = new THREE.Box3();
  const center = new THREE.Vector3();
  const point = new THREE.Vector3();
  for (let start = 0; start < source.count; start += BOX_VERTICES) {
    box.makeEmpty();
    for (let index = start; index < start + BOX_VERTICES; index += 1) {
      box.expandByPoint(point.fromBufferAttribute(source, index));
    }
    box.getCenter(center);
    for (let index = start; index < start + BOX_VERTICES; index += 1) {
      point.fromBufferAttribute(source, index);
      position.setXYZ(
        index,
        point.x + Math.sign(point.x - center.x) * margin,
        point.y + Math.sign(point.y - center.y) * margin,
        point.z + Math.sign(point.z - center.z) * margin,
      );
    }
  }
  return new THREE.BufferGeometry().setAttribute('position', position);
}

/** `mesh` comes from mergeBlocks(). Add the returned `object` next to it. */
export function createOutline(mesh) {
  const object = new THREE.Group();
  object.visible = false;

  function addLayer(geometry, order, options) {
    const material = new THREE.MeshBasicMaterial({
      color: COLOR,
      fog: false,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      // Each layer only draws where the furniture and the layers before it are not.
      stencilWrite: true,
      stencilRef: 1,
      stencilZPass: THREE.ReplaceStencilOp,
      ...options,
    });
    const layer = new THREE.Mesh(geometry, material);
    layer.renderOrder = RENDER_ORDER + order * 0.1;
    object.add(layer);
    return material;
  }

  // Draws nothing, but marks the pixels of the furniture itself.
  addLayer(mesh.geometry, 0, { colorWrite: false });
  const materials = LAYERS.map(({ margin, opacity }, index) =>
    addLayer(inflateBoxes(mesh.geometry, margin), index + 1, {
      opacity,
      stencilFunc: THREE.NotEqualStencilFunc,
    }),
  );

  return {
    object,
    animate(time) {
      const pulse = 0.85 + Math.sin(time * PULSE_SPEED) * 0.15;
      materials.forEach((material, index) => {
        material.opacity = LAYERS[index].opacity * pulse;
      });
    },
  };
}
