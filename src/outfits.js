// Clothes and accessories that tell the two characters apart, also from behind
// and from far away. They attach to the joints of the model in src/character.js.

import * as THREE from 'three';
import { addBlock } from './blocks.js';

const WHITE = 0xffffff;

/** A sneaky beanie and a small backpack. */
export function dressPlayer({ head, upper }) {
  const beanie = 0x43309c;
  const pink = 0xff5da2;
  addBlock(head, pink, [0.52, 0.12, 0.48], [0, 0.42, 0]);
  addBlock(head, beanie, [0.48, 0.12, 0.44], [0, 0.53, 0]);
  addBlock(head, beanie, [0.34, 0.08, 0.32], [0, 0.62, 0]);
  addBlock(head, pink, [0.14, 0.13, 0.14], [0, 0.71, 0]);

  const bag = 0xffa62b;
  const leather = 0xc7661b;
  addBlock(upper, bag, [0.44, 0.42, 0.18], [0, 0.31, -0.27]);
  addBlock(upper, leather, [0.46, 0.14, 0.2], [0, 0.48, -0.275]);
  addBlock(upper, 0xffc978, [0.3, 0.17, 0.06], [0, 0.2, -0.38]);
  addBlock(upper, WHITE, [0.08, 0.08, 0.03], [0, 0.4, -0.38]);
  // The straps come over the shoulders and down the chest.
  for (const x of [-0.2, 0.2]) {
    addBlock(upper, leather, [0.08, 0.04, 0.42], [x, 0.61, -0.01]);
    addBlock(upper, leather, [0.08, 0.44, 0.03], [x, 0.4, 0.185]);
  }
}

function addGlasses(head) {
  const frame = new THREE.MeshLambertMaterial({ color: 0x23324d });
  for (const x of [-0.079, 0.079]) {
    const lens = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.011, 6, 20), frame);
    lens.position.set(x, 0.246, 0.235);
    lens.castShadow = true;
    head.add(lens);
  }
  addBlock(head, 0x23324d, [0.03, 0.02, 0.02], [0, 0.255, 0.235]);
  for (const x of [-0.236, 0.236]) addBlock(head, 0x23324d, [0.012, 0.02, 0.26], [x, 0.255, 0.11]);
}

/** Pyjamas with an apron, fluffy slippers, a nightcap, glasses and a moustache. */
export function dressHomeowner({ head, upper, legs }, { hat }) {
  // The nightcap hangs down on one side.
  addBlock(head, WHITE, [0.54, 0.12, 0.5], [0, 0.43, 0]);
  addBlock(head, hat, [0.46, 0.16, 0.42], [0, 0.56, 0]);
  addBlock(head, hat, [0.34, 0.14, 0.3], [0.1, 0.69, 0]);
  addBlock(head, hat, [0.24, 0.13, 0.2], [0.27, 0.7, 0]).rotation.z = -0.5;
  addBlock(head, hat, [0.15, 0.22, 0.15], [0.38, 0.55, 0]);
  addBlock(head, WHITE, [0.17, 0.17, 0.17], [0.39, 0.39, 0]);

  addGlasses(head);
  const hair = 0x8a5a33;
  for (const side of [-1, 1]) {
    addBlock(head, hair, [0.18, 0.08, 0.07], [side * 0.08, 0.125, 0.24]).rotation.z = side * -0.25;
    addBlock(head, hair, [0.06, 0.09, 0.06], [side * 0.18, 0.13, 0.24]);
  }
  addBlock(head, 0xff9d7a, [0.08, 0.08, 0.08], [0, 0.19, 0.24]);

  const apron = 0xfffaf0;
  const trim = 0xff5d5d;
  // A round tummy under the apron.
  addBlock(upper, apron, [0.5, 0.36, 0.12], [0, 0.2, 0.2]);
  addBlock(upper, apron, [0.36, 0.2, 0.05], [0, 0.46, 0.19]);
  addBlock(upper, trim, [0.68, 0.06, 0.38], [0, 0.3, 0]);
  addBlock(upper, trim, [0.24, 0.12, 0.03], [0, 0.18, 0.27]);
  addBlock(upper, apron, [0.56, 0.24, 0.04], [0, -0.07, 0.22]);
  addBlock(upper, trim, [0.56, 0.04, 0.045], [0, -0.18, 0.22]);
  for (const side of [-1, 1]) {
    addBlock(upper, trim, [0.05, 0.12, 0.36], [side * 0.15, 0.57, 0.01]);
    // The bow at the back.
    addBlock(upper, trim, [0.16, 0.11, 0.05], [side * 0.1, 0.32, -0.2]).rotation.z = side * 0.4;
    addBlock(upper, trim, [0.05, 0.2, 0.03], [side * 0.05, 0.2, -0.19]).rotation.z = side * 0.2;
  }

  for (const leg of legs) {
    addBlock(leg, 0xff8fc7, [0.32, 0.13, 0.46], [0, -0.535, 0.08]);
    addBlock(leg, WHITE, [0.33, 0.07, 0.24], [0, -0.45, -0.02]);
    addBlock(leg, WHITE, [0.13, 0.11, 0.12], [0, -0.44, 0.23]);
  }
}
