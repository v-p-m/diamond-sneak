// Shows which object the E key would use: the object pulses softly and a small
// icon floats above it.

import * as THREE from 'three';
import { createCanvasTexture } from './textures.js';

const PULSE_COLOR = new THREE.Color(0xffc53d);
const PULSE_SPEED = 5;
const FADE_RATE = 10;
const ICON_SIZE = 0.62;
const INK = '#23324d';

function drawStairs(context, direction) {
  context.strokeStyle = INK;
  context.lineWidth = 9;
  context.beginPath();
  context.moveTo(30, 94);
  for (const [x, y] of [[50, 94], [50, 78], [68, 78], [68, 62], [86, 62], [86, 46], [100, 46]]) {
    context.lineTo(x, y);
  }
  context.stroke();
  context.strokeStyle = '#2f9e44';
  context.beginPath();
  const tip = direction > 0 ? 26 : 60;
  context.moveTo(44, direction > 0 ? 60 : 26);
  context.lineTo(44, tip);
  context.moveTo(32, tip + direction * 12);
  context.lineTo(44, tip);
  context.lineTo(56, tip + direction * 12);
  context.stroke();
}

const DRAWINGS = {
  /** A closed eye: nobody can see you here. */
  hide(context) {
    context.strokeStyle = INK;
    context.lineWidth = 9;
    context.beginPath();
    context.arc(64, 44, 30, Math.PI * 0.12, Math.PI * 0.88);
    for (const angle of [0.24, 0.41, 0.59, 0.76]) {
      const x = Math.cos(angle * Math.PI);
      const y = Math.sin(angle * Math.PI);
      context.moveTo(64 + x * 30, 44 + y * 30);
      context.lineTo(64 + x * 45, 44 + y * 45);
    }
    context.stroke();
  },
  /** A keyhole. */
  unlock(context) {
    context.fillStyle = '#e09a00';
    context.beginPath();
    context.arc(64, 50, 17, 0, Math.PI * 2);
    context.fill();
    context.beginPath();
    context.moveTo(64, 48);
    context.lineTo(80, 94);
    context.lineTo(48, 94);
    context.closePath();
    context.fill();
  },
  /** An open door. */
  door(context) {
    context.fillStyle = INK;
    context.fillRect(42, 30, 44, 66);
    context.fillStyle = '#ff5d5d';
    context.beginPath();
    context.moveTo(42, 30);
    context.lineTo(70, 42);
    context.lineTo(70, 104);
    context.lineTo(42, 96);
    context.closePath();
    context.fill();
    context.fillStyle = '#ffd43b';
    context.beginPath();
    context.arc(62, 72, 4.5, 0, Math.PI * 2);
    context.fill();
  },
  /** A moon: make it dark. */
  light(context) {
    context.fillStyle = '#5b4bc4';
    context.beginPath();
    context.arc(64, 64, 34, Math.PI * 0.3, Math.PI * 1.7);
    context.arc(82, 64, 28, Math.PI * 1.55, Math.PI * 0.45, true);
    context.closePath();
    context.fill();
  },
  /** Steps with an arrow that goes up. */
  up: (context) => drawStairs(context, 1),
  /** Steps with an arrow that goes down. */
  down: (context) => drawStairs(context, -1),
  /** Two footprints: somebody is coming. */
  footsteps(context) {
    context.fillStyle = '#ff5d5d';
    for (const [x, y] of [[46, 72], [82, 50]]) {
      context.beginPath();
      context.ellipse(x, y - 8, 11, 16, 0, 0, Math.PI * 2);
      context.ellipse(x, y + 18, 8, 8, 0, 0, Math.PI * 2);
      context.fill();
    }
  },
  /** A splat with drops around it. */
  mess(context) {
    context.fillStyle = '#ff7a1a';
    context.beginPath();
    context.arc(64, 64, 19, 0, Math.PI * 2);
    context.fill();
    for (let index = 0; index < 7; index += 1) {
      const angle = (index / 7) * Math.PI * 2 + 0.3;
      const distance = index % 2 === 0 ? 33 : 26;
      context.beginPath();
      context.arc(64 + Math.cos(angle) * distance, 64 + Math.sin(angle) * distance, 8, 0, Math.PI * 2);
      context.fill();
    }
  },
};

/** A round sign with one of DRAWINGS, that shows through walls. */
export function createIcon(name) {
  const map = createCanvasTexture(128, 128, (context) => {
    context.lineCap = 'round';
    context.fillStyle = '#ffffff';
    context.strokeStyle = INK;
    context.lineWidth = 7;
    context.beginPath();
    context.arc(64, 64, 56, 0, Math.PI * 2);
    context.fill();
    context.stroke();
    DRAWINGS[name](context);
  });
  const icon = new THREE.Sprite(
    new THREE.SpriteMaterial({ map, depthTest: false, depthWrite: false, fog: false }),
  );
  icon.renderOrder = 9;
  return icon;
}

/** `icon` is a name from DRAWINGS. Add the returned `icon` sprite to the scene. */
export function createHighlight(object, bounds, iconName) {
  const materials = [];
  object.traverse(({ material }) => {
    if (material?.emissive) materials.push({ material, glow: material.emissive.clone() });
  });
  const icon = createIcon(iconName);
  bounds.getCenter(icon.position);
  let active = false;
  let strength = 0;
  let time = 0;

  function draw() {
    const pulse = strength * (0.2 + 0.12 * Math.sin(time * PULSE_SPEED));
    for (const { material, glow } of materials) {
      material.emissive.copy(glow).lerp(PULSE_COLOR, pulse);
    }
    icon.visible = strength > 0.02;
    icon.scale.setScalar(ICON_SIZE * strength);
    icon.position.y = bounds.max.y + 0.5 + Math.sin(time * 3) * 0.06;
  }

  return {
    icon,

    reset() {
      active = false;
      strength = 0;
      draw();
    },

    setActive(next) {
      active = next;
    },

    animate(delta) {
      if (!active && strength === 0) return;
      time += delta;
      strength += (Number(active) - strength) * (1 - Math.exp(-FADE_RATE * delta));
      if (!active && strength < 0.02) strength = 0;
      draw();
    },
  };
}
