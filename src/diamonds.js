// Spinning diamonds that the player picks up by touching them.

import * as THREE from 'three';
import { playSound } from './audio.js';

const FLOAT_HEIGHT = 0.6;
const PICKUP_DISTANCE = 0.6;
const PLAYER_HEIGHT = 1.75;
const SPIN_SPEED = 2;
const POP_SECONDS = 0.35;

function createGem() {
  const gem = new THREE.Group();
  const material = new THREE.MeshPhongMaterial({
    color: 0x35d6ff,
    emissive: 0x0b7fc0,
    specular: 0xffffff,
    shininess: 90,
    flatShading: true,
  });
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.28, 0.14, 8), material);
  crown.position.y = 0.07;
  const point = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.34, 8), material);
  point.rotation.x = Math.PI;
  point.position.y = -0.17;
  gem.add(crown, point);
  gem.children.forEach((mesh) => {
    mesh.castShadow = true;
  });
  return gem;
}

/** `y` in a spot is the height of the surface that the diamond floats above. */
export function createDiamonds(spots) {
  const group = new THREE.Group();
  const diamonds = spots.map(({ x, y = 0, z }) => {
    const gem = createGem();
    group.add(gem);
    return { gem, home: new THREE.Vector3(x, y + FLOAT_HEIGHT, z), found: false, pop: 0 };
  });
  let time = 0;

  function isTouching({ home }, player) {
    return (
      Math.hypot(home.x - player.x, home.z - player.z) < PICKUP_DISTANCE &&
      home.y > player.y &&
      home.y < player.y + PLAYER_HEIGHT
    );
  }

  return {
    group,
    total: diamonds.length,
    get found() {
      return diamonds.filter((diamond) => diamond.found).length;
    },
    get allFound() {
      return diamonds.every((diamond) => diamond.found);
    },

    reset() {
      diamonds.forEach((diamond) => {
        diamond.found = false;
        diamond.pop = 0;
        diamond.gem.visible = true;
        diamond.gem.scale.setScalar(1);
      });
    },

    collectNear(playerPosition) {
      diamonds.forEach((diamond) => {
        if (diamond.found || !isTouching(diamond, playerPosition)) return;
        diamond.found = true;
        playSound('diamond', { count: this.found });
        if (this.allFound) playSound('doorOpen', { delay: 0.4 });
      });
    },

    animate(delta) {
      time += delta;
      diamonds.forEach((diamond, index) => {
        const { gem, home, found } = diamond;
        // A found diamond jumps up, grows and shrinks away.
        if (found) diamond.pop = Math.min(diamond.pop + delta / POP_SECONDS, 1);
        const { pop } = diamond;
        gem.visible = pop < 1;
        gem.scale.setScalar(Math.max((1 + pop * 2) * (1 - pop), 0.001));
        gem.position.copy(home);
        gem.position.y += Math.sin(time * 2.5 + index) * 0.07 + pop * 1.2;
        gem.rotation.y = time * SPIN_SPEED + index + pop * 6;
      });
    },
  };
}
