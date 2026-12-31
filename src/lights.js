// Room lights for a house at night. The player can switch off the light of a
// room, and then the homeowner sees only a little while standing in that room.

import * as THREE from 'three';
import { playSound } from './audio.js';
import { addBlock, mergeBlocks } from './blocks.js';
import { createHighlight } from './highlight.js';
import { createGlowTexture } from './textures.js';

const LAMP_COLOR = 0xffd77a;
const LAMP_OFF_COLOR = 0x6f7690;
// How brightly the floor of a lit room shines.
const FLOOR_GLOW = 0.62;
const FADE_RATE = 9;

/** A wall lamp with a big switch under it. The wall is behind it, at -z. */
export function createSwitchModel({ x, z, turn = 0 }) {
  const object = new THREE.Group();
  const plate = new THREE.Group();
  addBlock(plate, 0xffffff, [0.34, 0.46, 0.05], [0, 1.15, 0.025]);
  addBlock(plate, 0xffc53d, [0.4, 0.52, 0.03], [0, 1.15, 0.015]);
  addBlock(plate, 0xc98a4b, [0.12, 0.2, 0.14], [0, 1.78, 0.07]);
  object.add(mergeBlocks(plate));
  const lever = addBlock(object, 0xff5d5d, [0.12, 0.2, 0.1], [0, 1.15, 0.07]);
  const shade = addBlock(object, LAMP_COLOR, [0.36, 0.3, 0.26], [0, 2, 0.15]);
  object.position.set(x, 0, z);
  object.rotation.y = (turn * Math.PI) / 2;
  return { object, lever, shade };
}

/**
 * `room` is the area { x, z, w, d } that the light shines on, `surfaces` are the
 * floor and the rugs in it, and `model` comes from createSwitchModel().
 */
export function createRoomLight({ room, surfaces, model }) {
  const { object, lever, shade } = model;
  const bounds = new THREE.Box3().setFromObject(object);
  const highlight = createHighlight(object, bounds, 'light');
  const glow = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: createGlowTexture(), color: LAMP_COLOR, depthWrite: false }),
  );
  shade.getWorldPosition(glow.position);
  glow.scale.setScalar(1.9);

  const colorOn = new THREE.Color(LAMP_COLOR);
  const colorOff = new THREE.Color(LAMP_OFF_COLOR);
  // A floor shines in its own colours.
  const floors = surfaces.map(({ material }) => {
    material.emissiveMap = material.map;
    return { material, color: material.map ? new THREE.Color(0xfff0cf) : material.color.clone() };
  });
  let isOn = true;
  let strength = 1;

  function draw() {
    floors.forEach(({ material, color }) => {
      material.emissive.copy(color).multiplyScalar(FLOOR_GLOW * strength);
    });
    shade.material.color.lerpColors(colorOff, colorOn, strength);
    shade.material.emissive.copy(colorOn).multiplyScalar(0.8 * strength);
    glow.material.opacity = 0.75 * strength;
    lever.rotation.x = isOn ? -0.35 : 0.35;
    lever.position.y = isOn ? 1.2 : 1.1;
  }

  return {
    object,
    bounds,
    parts: [glow, highlight.icon],
    setHighlighted: highlight.setActive,
    get isOn() {
      return isOn;
    },
    contains({ x, z }) {
      return Math.abs(x - room.x) <= room.w / 2 && Math.abs(z - room.z) <= room.d / 2;
    },

    /** `on` is false when the power is out. */
    reset(on) {
      isOn = on;
      strength = Number(on);
      highlight.reset();
      draw();
    },

    switchOff() {
      isOn = false;
      playSound('lightSwitch');
    },

    animate(delta) {
      highlight.animate(delta);
      strength += (Number(isOn) - strength) * (1 - Math.exp(-FADE_RATE * delta));
      draw();
    },
  };
}
