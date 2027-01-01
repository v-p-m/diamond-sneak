// What makes the front door of a shop look like one from the yard: an awning and a sign
// with a picture, the same as on its front in the town.

import * as THREE from 'three';
import { addBlock, mergeBlocks } from './blocks.js';
import { createPicture } from './street-signs.js';
import { drawPretzel } from './town-buildings.js';
import { WALL_HEIGHT } from './walls.js';

const AWNING = { color: 0xff7a59, stripes: 7, width: 3.2, depth: 0.9, height: 2.58, tilt: 0.3 };
const WALL_HALF = 0.15;
const SIGN = { size: 1.25, post: 0.1 };

/** `exit` is the front door from src/levels.js. The camera fades the `materials`. */
export function createShopSign(exit) {
  const object = new THREE.Group();
  object.position.set(exit.x, 0, exit.z + WALL_HALF);
  const cloth = new THREE.Group();
  cloth.position.y = AWNING.height;
  cloth.rotation.x = AWNING.tilt;
  const stripe = AWNING.width / AWNING.stripes;
  for (let index = 0; index < AWNING.stripes; index += 1) {
    const x = (index + 0.5) * stripe - AWNING.width / 2;
    const color = index % 2 === 0 ? AWNING.color : 0xffffff;
    addBlock(cloth, color, [stripe, 0.07, AWNING.depth], [x, 0, AWNING.depth / 2]);
    addBlock(cloth, color, [stripe, 0.2, 0.06], [x, -0.09, AWNING.depth]);
  }
  object.add(cloth);
  const signY = WALL_HEIGHT + 0.15 + SIGN.size / 2;
  addBlock(object, 0x7a4322, [SIGN.size + 0.12, SIGN.size + 0.12, SIGN.post], [0, signY, -0.1]);
  mergeBlocks(object);
  const picture = new THREE.Mesh(new THREE.PlaneGeometry(SIGN.size, SIGN.size), createPicture(192, 192, drawPretzel));
  picture.position.set(0, signY, -0.03);
  object.add(picture);

  const materials = [];
  object.traverse(({ material }) => material && materials.push(material));
  return { object, materials };
}
