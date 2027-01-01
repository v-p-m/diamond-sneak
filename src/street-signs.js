// What stands beside the street: the flag at the house of the daily challenge, the sign
// to the player's own houses and traffic signs. Pictures need no translation.

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { addBlock, mergeBlocks } from './blocks.js';
import { FENCE } from './yard.js';

const INK = '#23324d';
const WHITE = 0xffffff;
const GOLD = 0xffd43b;
const POLE = { height: 4.2, width: 0.12 };
const FLAG = { width: 1.7, height: 1.1, waves: 8 };

/** A picture that is drawn once by `draw`, on a canvas of the given size. */
export function createPicture(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'));
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshLambertMaterial({ map, side: THREE.DoubleSide });
}

export function fillShape(context, color, points) {
  context.fillStyle = color;
  context.beginPath();
  points.forEach(([x, y]) => context.lineTo(x, y));
  context.closePath();
  context.fill();
}

/** The medal that also marks the challenge in the menu. */
function drawMedal(context) {
  context.fillStyle = '#7a3cff';
  context.fillRect(0, 0, 192, 128);
  fillShape(context, '#ff5d5d', [[66, 8], [92, 8], [104, 54], [78, 62]]);
  fillShape(context, '#ff5d5d', [[126, 8], [100, 8], [88, 54], [114, 62]]);
  for (const [color, radius] of [[INK, 40], ['#ffd43b', 35]]) {
    context.fillStyle = color;
    context.beginPath();
    context.arc(96, 80, radius, 0, Math.PI * 2);
    context.fill();
  }
  const star = Array.from({ length: 10 }, (_, index) => {
    const radius = index % 2 === 0 ? 25 : 11;
    const angle = (index / 10) * Math.PI * 2;
    return [96 + Math.sin(angle) * radius, 81 - Math.cos(angle) * radius];
  });
  fillShape(context, '#ffffff', star);
}

/** A flag that waves in the wind. Its pole stands at x = 0. */
export function createFlag() {
  const object = new THREE.Group();
  addBlock(object, WHITE, [POLE.width, POLE.height, POLE.width], [0, POLE.height / 2, 0]);
  addBlock(object, GOLD, [0.24, 0.24, 0.24], [0, POLE.height + 0.1, 0]);
  mergeBlocks(object);
  const geometry = new THREE.PlaneGeometry(FLAG.width, FLAG.height, FLAG.waves, 1);
  geometry.translate(FLAG.width / 2 + POLE.width / 2, 0, 0);
  const cloth = new THREE.Mesh(geometry, createPicture(192, 128, drawMedal));
  cloth.position.y = POLE.height - FLAG.height / 2 - 0.1;
  cloth.castShadow = true;
  object.add(cloth);
  const { position } = geometry.attributes;
  return {
    object,
    /** `time` in seconds. */
    wave(time) {
      for (let index = 0; index < position.count; index += 1) {
        const x = position.getX(index);
        // The edge at the pole stays still.
        position.setZ(index, Math.sin(x * 3.2 - time * 4) * 0.1 * x);
      }
      position.needsUpdate = true;
    },
  };
}

/** A house with a heart, and an arrow that points straight ahead. */
function drawWayHome(context) {
  context.fillStyle = INK;
  context.fillRect(0, 0, 192, 192);
  context.fillStyle = '#d9f3ff';
  context.fillRect(9, 9, 174, 174);
  fillShape(context, INK, [[72, 26], [138, 92], [122, 92], [122, 168], [22, 168], [22, 92], [6, 92]]);
  fillShape(context, '#ff7a1a', [[72, 40], [116, 84], [28, 84]]);
  context.fillStyle = '#fff3d6';
  context.fillRect(31, 90, 82, 69);
  fillShape(context, '#ff5d5d', [[72, 146], [46, 119], [48, 106], [60, 102], [72, 112], [84, 102], [96, 106], [98, 119]]);
  fillShape(context, INK, [[153, 58], [181, 94], [164, 94], [164, 168], [142, 168], [142, 94], [125, 94]]);
  fillShape(context, '#2b9a3e', [[153, 70], [169, 88], [158, 88], [158, 162], [148, 162], [148, 88], [137, 88]]);
}

/** Somebody walks over a zebra crossing. */
function drawZebra(context) {
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, 192, 192);
  context.fillStyle = '#2f6bff';
  context.fillRect(9, 9, 174, 174);
  fillShape(context, '#ffffff', [[96, 22], [170, 150], [22, 150]]);
  for (const x of [34, 66, 98, 130]) fillShape(context, '#ffffff', [[x, 158], [x + 20, 158], [x + 24, 174], [x - 2, 174]]);
  context.fillStyle = INK;
  context.beginPath();
  context.arc(98, 62, 11, 0, Math.PI * 2);
  context.fill();
  context.strokeStyle = INK;
  context.lineCap = 'round';
  context.lineWidth = 13;
  for (const line of [[[97, 82], [94, 110]], [[94, 110], [76, 140]], [[94, 110], [114, 140]], [[97, 84], [74, 100]], [[97, 84], [118, 100]]]) {
    context.beginPath();
    line.forEach(([x, y]) => context.lineTo(x, y));
    context.stroke();
  }
}

/** Give way: a yellow triangle with a red edge, on its tip. The corners are see-through. */
function drawGiveWay(context) {
  fillShape(context, '#ff4d4d', [[6, 16], [186, 16], [96, 178]]);
  fillShape(context, '#ffd43b', [[42, 38], [150, 38], [96, 134]]);
}

// The height is that of the middle of the board.
const SIGNS = {
  home: { size: 1.6, height: 2.1, posts: [-0.55, 0.55], draw: drawWayHome },
  zebra: { size: 0.95, height: 2, posts: [0], draw: drawZebra },
  giveWay: { size: 1.1, height: 1.95, posts: [0], draw: drawGiveWay },
};

/**
 * `places` are { kind, x, z, turn }, where `kind` is one of SIGNS. A sign faces +z when
 * `turn` is 0. All the signs of a kind are one mesh, and so are all the posts.
 */
export function createTownSigns(places) {
  const object = new THREE.Group();
  const posts = new THREE.Group();
  const boards = {};
  for (const { kind, x, z, turn } of places) {
    const { size, height, posts: postPlaces } = SIGNS[kind];
    const sign = new THREE.Group();
    sign.position.set(x, 0, z);
    sign.rotation.y = turn;
    for (const postX of postPlaces) addBlock(sign, FENCE.railColor, [0.12, height, 0.12], [postX, height / 2, 0]);
    posts.add(sign);
    const board = new THREE.PlaneGeometry(size, size).translate(0, height, 0.08).rotateY(turn).translate(x, 0, z);
    (boards[kind] ??= []).push(board);
  }
  object.add(mergeBlocks(posts));
  for (const [kind, geometries] of Object.entries(boards)) {
    const material = createPicture(192, 192, SIGNS[kind].draw);
    // For the corners round a triangle.
    material.alphaTest = 0.5;
    const mesh = new THREE.Mesh(mergeGeometries(geometries), material);
    mesh.castShadow = true;
    object.add(mesh);
  }
  return object;
}
