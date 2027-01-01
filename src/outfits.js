// Clothes and accessories that tell the characters apart, also from behind
// and from far away. They attach to the joints of the model in src/character.js.

import * as THREE from 'three';
import { addBlock } from './blocks.js';

const WHITE = 0xffffff;

// The keys of HATS and OUTFITS are the ids in src/wardrobe.js. The top of the
// head is at y = 0.44, and the back of the upper body at z = -0.17.

const HATS = {
  beanie(head) {
    const wool = 0x43309c;
    const pink = 0xff5da2;
    addBlock(head, pink, [0.52, 0.12, 0.48], [0, 0.42, 0]);
    addBlock(head, wool, [0.48, 0.12, 0.44], [0, 0.53, 0]);
    addBlock(head, wool, [0.34, 0.08, 0.32], [0, 0.62, 0]);
    addBlock(head, pink, [0.14, 0.13, 0.14], [0, 0.71, 0]);
  },
  cap(head) {
    const red = 0xff4b4b;
    addBlock(head, red, [0.51, 0.16, 0.47], [0, 0.46, 0]);
    addBlock(head, red, [0.4, 0.08, 0.38], [0, 0.57, 0]);
    addBlock(head, WHITE, [0.08, 0.04, 0.08], [0, 0.62, 0]);
    addBlock(head, WHITE, [0.2, 0.1, 0.02], [0, 0.49, 0.24]);
    addBlock(head, 0x2f6fde, [0.42, 0.04, 0.24], [0, 0.4, 0.34]).rotation.x = 0.12;
  },
  bunny(head) {
    const fur = 0xfff4f8;
    addBlock(head, 0xff8fc7, [0.5, 0.06, 0.16], [0, 0.46, 0]);
    for (const x of [-0.12, 0.12]) {
      const tilt = -x * 1.2;
      addBlock(head, fur, [0.14, 0.42, 0.09], [x * 1.2, 0.68, 0]).rotation.z = tilt;
      addBlock(head, 0xff9fc9, [0.07, 0.3, 0.02], [x * 1.2, 0.67, 0.045]).rotation.z = tilt;
    }
  },
  chef(head) {
    addBlock(head, WHITE, [0.5, 0.18, 0.46], [0, 0.5, 0]);
    addBlock(head, 0x5cc8ff, [0.51, 0.05, 0.47], [0, 0.44, 0]);
    addBlock(head, WHITE, [0.64, 0.18, 0.6], [0, 0.67, 0]);
    addBlock(head, WHITE, [0.5, 0.1, 0.46], [0, 0.8, 0]);
  },
  wizard(head) {
    const cloth = 0x3b4fd8;
    const gold = 0xffd93b;
    addBlock(head, cloth, [0.8, 0.05, 0.76], [0, 0.45, 0]);
    addBlock(head, gold, [0.49, 0.08, 0.45], [0, 0.51, 0]);
    addBlock(head, cloth, [0.46, 0.14, 0.42], [0, 0.6, 0]);
    addBlock(head, cloth, [0.33, 0.15, 0.3], [0, 0.74, -0.02]);
    addBlock(head, cloth, [0.2, 0.15, 0.18], [0, 0.88, -0.05]);
    addBlock(head, gold, [0.1, 0.1, 0.1], [0, 0.99, -0.08]);
    // Stars that glitter on both sides.
    addBlock(head, gold, [0.09, 0.09, 0.44], [0.1, 0.62, 0]).rotation.z = Math.PI / 4;
    addBlock(head, gold, [0.07, 0.07, 0.32], [-0.06, 0.75, -0.02]).rotation.z = Math.PI / 4;
  },
  crown(head) {
    const gold = 0xffc81f;
    addBlock(head, gold, [0.52, 0.12, 0.48], [0, 0.47, 0]);
    for (const x of [-0.21, 0, 0.21]) {
      for (const z of [-0.19, 0.19]) addBlock(head, gold, [0.1, 0.15, 0.1], [x, 0.58, z]);
    }
    for (const x of [-0.21, 0.21]) addBlock(head, gold, [0.1, 0.15, 0.1], [x, 0.58, 0]);
    for (const [x, color] of [[-0.15, 0x33d6ff], [0, 0xff4f7b], [0.15, 0x33d6ff]]) {
      addBlock(head, color, [0.08, 0.08, 0.5], [x, 0.47, 0]);
    }
  },
};

// The player is mostly seen from behind, so every outfit has something there.
const OUTFITS = {
  /** A small backpack. */
  classic: {
    colors: { shirt: 0x7a3cff, stripe: WHITE, trousers: 0x2f6fde, shoes: 0xff5d5d },
    dress(upper) {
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
    },
  },
  /** A football shirt with the number 7 on both sides. */
  sport: {
    colors: { shirt: 0x19b8a6, stripe: 0x19b8a6, trousers: WHITE, shoes: 0xff8a1f },
    dress(upper) {
      addBlock(upper, WHITE, [0.66, 0.06, 0.36], [0, 0.03, 0]);
      for (const side of [-1, 1]) {
        const z = side * 0.18;
        addBlock(upper, WHITE, [0.24, 0.07, 0.02], [0, 0.46, z]);
        // Slanted the right way round, seen from its own side.
        addBlock(upper, WHITE, [0.07, 0.3, 0.02], [side * 0.05, 0.3, z]).rotation.z = side * -0.3;
      }
    },
  },
  /** Wings and a round, soft stinger. */
  bee: {
    colors: { shirt: 0xffc81f, stripe: 0x3b2a20, trousers: 0x3b2a20, shoes: 0xffc81f },
    dress(upper) {
      for (const side of [-1, 1]) {
        addBlock(upper, 0xdff6ff, [0.42, 0.26, 0.04], [side * 0.27, 0.46, -0.23]).rotation.z = side * 0.45;
        addBlock(upper, 0xc4ecff, [0.3, 0.18, 0.04], [side * 0.21, 0.23, -0.22]).rotation.z = side * -0.3;
      }
      addBlock(upper, 0x3b2a20, [0.14, 0.14, 0.12], [0, 0.06, -0.22]);
    },
  },
  /** Spikes down the back, and a tail. */
  dino: {
    colors: { shirt: 0x4cc24a, stripe: 0x4cc24a, trousers: 0x3aa23f, shoes: 0xffd93b },
    dress(upper) {
      addBlock(upper, 0xd6f58a, [0.4, 0.5, 0.03], [0, 0.28, 0.17]);
      for (const y of [0.5, 0.32, 0.14]) {
        addBlock(upper, 0xff8a1f, [0.08, 0.14, 0.14], [0, y, -0.18]).rotation.x = Math.PI / 4;
      }
      addBlock(upper, 0x4cc24a, [0.3, 0.2, 0.24], [0, 0.03, -0.26]);
      addBlock(upper, 0x4cc24a, [0.2, 0.15, 0.24], [0, 0, -0.46]);
      addBlock(upper, 0x4cc24a, [0.12, 0.1, 0.2], [0, 0.02, -0.64]);
      addBlock(upper, 0xff8a1f, [0.06, 0.1, 0.1], [0, 0.1, -0.44]).rotation.x = Math.PI / 4;
    },
  },
  /** A white suit with buttons and a jet pack. */
  space: {
    colors: { shirt: 0xf4f7ff, stripe: 0xf4f7ff, trousers: 0xf4f7ff, shoes: 0x5c6f9c },
    dress(upper) {
      addBlock(upper, 0xff7a2f, [0.66, 0.07, 0.36], [0, 0.04, 0]);
      addBlock(upper, 0xa9b8d8, [0.52, 0.08, 0.44], [0, 0.59, 0]);
      addBlock(upper, 0x5c6f9c, [0.34, 0.2, 0.05], [0, 0.34, 0.18]);
      [0xff5d5d, 0xffd93b, 0x58d64a].forEach((color, index) =>
        addBlock(upper, color, [0.06, 0.06, 0.03], [(index - 1) * 0.1, 0.35, 0.21]),
      );
      addBlock(upper, 0xa9b8d8, [0.2, 0.36, 0.12], [0, 0.34, -0.22]);
      for (const x of [-0.16, 0.16]) {
        addBlock(upper, 0xff7a2f, [0.18, 0.4, 0.18], [x, 0.34, -0.28]);
        addBlock(upper, WHITE, [0.12, 0.08, 0.12], [x, 0.58, -0.28]);
        addBlock(upper, 0x5c6f9c, [0.13, 0.08, 0.13], [x, 0.1, -0.28]);
      }
    },
  },
  /** A cape and a diamond on the chest. */
  hero: {
    colors: { shirt: 0x2459e0, stripe: 0x2459e0, trousers: 0x2459e0, shoes: 0xe8344e },
    dress(upper) {
      const red = 0xe8344e;
      const gold = 0xffd93b;
      addBlock(upper, gold, [0.66, 0.08, 0.36], [0, 0.04, 0]);
      addBlock(upper, gold, [0.25, 0.25, 0.02], [0, 0.36, 0.175]).rotation.z = Math.PI / 4;
      addBlock(upper, 0x33d6ff, [0.15, 0.15, 0.03], [0, 0.36, 0.18]).rotation.z = Math.PI / 4;
      addBlock(upper, red, [0.6, 0.07, 0.42], [0, 0.6, -0.01]);
      // The cape hangs a little away from the legs.
      addBlock(upper, red, [0.62, 0.9, 0.05], [0, 0.18, -0.29]).rotation.x = 0.16;
      addBlock(upper, gold, [0.62, 0.06, 0.06], [0, -0.24, -0.357]).rotation.x = 0.16;
    },
  },
};

/** The colours of the body itself, without the skin. */
export function getOutfitColors(outfit) {
  return OUTFITS[outfit].colors;
}

/** Put on a hat and an outfit, given as ids from src/wardrobe.js. */
export function dressPlayer({ head, upper }, { hat, outfit }) {
  HATS[hat](head);
  OUTFITS[outfit].dress(upper);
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

/** Glasses, a moustache and an apron, which everybody who looks for the player has. */
function addFaceAndApron({ head, upper }) {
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

  addFaceAndApron({ head, upper });

  for (const leg of legs) {
    addBlock(leg, 0xff8fc7, [0.32, 0.13, 0.46], [0, -0.535, 0.08]);
    addBlock(leg, WHITE, [0.33, 0.07, 0.24], [0, -0.45, -0.02]);
    addBlock(leg, WHITE, [0.13, 0.11, 0.12], [0, -0.44, 0.23]);
  }
}

/** The clerk of a bakery: a chef hat in place of the nightcap, and no slippers. */
export function dressBaker({ head, upper }, { hat }) {
  HATS.chef(head);
  addBlock(head, hat, [0.52, 0.07, 0.48], [0, 0.44, 0]);
  addFaceAndApron({ head, upper });
  // A scarf round the neck.
  addBlock(upper, hat, [0.44, 0.08, 0.4], [0, 0.6, 0]);
  addBlock(upper, hat, [0.14, 0.12, 0.04], [0, 0.53, 0.22]);
}

// For the people of the town. The face is at z = 0.21, and the eyes at y = 0.24.
const HAIR = {
  short(head, color) {
    addBlock(head, color, [0.5, 0.12, 0.46], [0, 0.45, -0.01]);
    addBlock(head, color, [0.5, 0.26, 0.1], [0, 0.3, -0.2]);
    for (const x of [-0.24, 0.24]) addBlock(head, color, [0.04, 0.14, 0.2], [x, 0.34, -0.08]);
  },
  long(head, color) {
    HAIR.short(head, color);
    addBlock(head, color, [0.5, 0.56, 0.12], [0, 0.16, -0.22]);
    for (const x of [-0.25, 0.25]) addBlock(head, color, [0.06, 0.44, 0.24], [x, 0.22, -0.08]);
  },
  bun(head, color) {
    HAIR.short(head, color);
    addBlock(head, color, [0.24, 0.22, 0.24], [0, 0.6, -0.08]);
  },
  curly(head, color) {
    addBlock(head, color, [0.6, 0.24, 0.5], [0, 0.5, -0.05]);
    addBlock(head, color, [0.44, 0.1, 0.38], [0, 0.66, -0.05]);
    addBlock(head, color, [0.58, 0.34, 0.16], [0, 0.28, -0.22]);
    for (const x of [-0.27, 0.27]) addBlock(head, color, [0.08, 0.26, 0.24], [x, 0.32, -0.06]);
  },
};

const NEIGHBOUR_EXTRAS = {
  none() {},
  cap(head) {
    HATS.cap(head);
  },
  scarf(head, upper) {
    addBlock(upper, 0xffd43b, [0.46, 0.1, 0.42], [0, 0.59, 0]);
    addBlock(upper, 0xffd43b, [0.13, 0.28, 0.04], [0.12, 0.44, 0.2]);
  },
  /** In the colour of the trousers, which are then tights. */
  skirt(head, upper, { trousers }) {
    addBlock(upper, trousers, [0.68, 0.1, 0.4], [0, 0.02, 0]);
    addBlock(upper, trousers, [0.76, 0.14, 0.5], [0, -0.08, 0]);
  },
  /** On the left side, out of the way of the arm that waves. */
  bag(head, upper) {
    addBlock(upper, 0xc98a4b, [0.12, 0.28, 0.34], [-0.6, -0.06, 0]);
    addBlock(upper, 0xffe0a3, [0.13, 0.08, 0.35], [-0.6, 0.06, 0]);
  },
};

/**
 * Somebody who lives in the town. `hair` has a `style` of HAIR and a `color`, and `extra`
 * is one of NEIGHBOUR_EXTRAS. Without an apron or a moustache, so that nobody is
 * taken for a homeowner.
 */
export function dressNeighbour({ head, upper }, { hair, extra, colors }) {
  HAIR[hair.style](head, hair.color);
  NEIGHBOUR_EXTRAS[extra](head, upper, colors);
}
