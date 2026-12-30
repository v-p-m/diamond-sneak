// Pictures that are drawn in code, so the game needs no image files.

import * as THREE from 'three';

/** `draw` gets a 2D context of the given size. */
export function createCanvasTexture(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'), width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  // Keeps pictures crisp when they are seen from the side.
  texture.anisotropy = 4;
  return texture;
}

/** Two-colour checkerboard for a floor, with square tiles of `tileSize` metres. */
export function createTileTexture(colors, width, depth, tileSize = 1) {
  const [a, b] = colors.map((color) => [
    (color >> 16) & 255,
    (color >> 8) & 255,
    color & 255,
    255,
  ]);
  const texture = new THREE.DataTexture(new Uint8Array([...a, ...b, ...b, ...a]), 2, 2);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(width / (2 * tileSize), depth / (2 * tileSize));
  texture.needsUpdate = true;
  return texture;
}

/** A white dot that fades out softly. Tint it with the material colour. */
export function createGlowTexture() {
  return createCanvasTexture(64, 64, (context) => {
    const gradient = context.createRadialGradient(32, 32, 0, 32, 32, 32);
    gradient.addColorStop(0, 'rgb(255 255 255 / 100%)');
    gradient.addColorStop(0.35, 'rgb(255 255 255 / 45%)');
    gradient.addColorStop(1, 'rgb(255 255 255 / 0%)');
    context.fillStyle = gradient;
    context.fillRect(0, 0, 64, 64);
  });
}
