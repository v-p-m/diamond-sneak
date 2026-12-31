// Signs that float above a character: "?", "!", a timer bar and a speech bubble with
// a picture from src/speech-pictures.js. They always face the camera and show
// through walls.

import * as THREE from 'three';
import { createSpeechTexture } from './speech-pictures.js';

const BUBBLE_SIZE = 1.25;
const BAR = { width: 1.3, height: 0.2, border: 0.06 };

function createSprite(options, renderOrder) {
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ ...options, depthTest: false, depthWrite: false }),
  );
  sprite.renderOrder = renderOrder;
  return sprite;
}

function createSymbol(text, color) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const context = canvas.getContext('2d');
  context.font = '900 104px "Trebuchet MS", Verdana, sans-serif';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.lineJoin = 'round';
  context.lineWidth = 20;
  context.strokeStyle = '#23324d';
  context.strokeText(text, 64, 68);
  context.fillStyle = color;
  context.fillText(text, 64, 68);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return createSprite({ map }, 12);
}

export function createSigns() {
  const group = new THREE.Group();
  const symbols = { '?': createSymbol('?', '#ffd43b'), '!': createSymbol('!', '#ff5d5d') };
  const frame = createSprite({ color: 0x23324d }, 10);
  frame.scale.set(BAR.width + BAR.border * 2, BAR.height + BAR.border * 2, 1);
  const fill = createSprite({ color: 0x58d64a }, 11);
  group.add(...Object.values(symbols), frame, fill);
  // Drawn when they are needed for the first time. Many people never talk.
  const bubbles = new Map();
  let time = 0;

  return {
    group,

    /** Show '?', '!' or, with null, neither. */
    setSymbol(symbol) {
      for (const [name, sprite] of Object.entries(symbols)) sprite.visible = name === symbol;
    },

    /** Show a speech bubble with one of SPEECH_PICTURES, or none with null. */
    setSpeech(picture) {
      if (picture && !bubbles.has(picture)) {
        const bubble = createSprite({ map: createSpeechTexture(picture) }, 12);
        // The tip of the bubble points at the head.
        bubble.center.set(0.5, 0.15);
        bubbles.set(picture, bubble);
        group.add(bubble);
      }
      for (const [name, bubble] of bubbles) bubble.visible = name === picture;
    },

    /** Show the timer bar with `left` (1 to 0) remaining, or hide it with null. */
    setTimer(left) {
      frame.visible = left !== null;
      fill.visible = left !== null && left > 0;
      if (!fill.visible) return;
      fill.scale.set(BAR.width * left, BAR.height, 1);
      // Keeps the left end in place while the bar gets shorter.
      fill.center.x = 0.5 / left;
    },

    animate(delta) {
      time += delta;
      const size = 0.9 + Math.sin(time * 8) * 0.08;
      Object.values(symbols).forEach((sprite) => sprite.scale.setScalar(size));
      bubbles.forEach((bubble) => bubble.scale.setScalar(size * BUBBLE_SIZE));
    },
  };
}
