// Spinning diamonds that the player picks up by touching them.

import * as THREE from 'three';
import { playSound } from './audio.js';
import { getStorey } from './storeys.js';
import { createCanvasTexture, createGlowTexture } from './textures.js';

const FLOAT_HEIGHT = 0.6;
const PICKUP_DISTANCE = 0.6;
const PLAYER_HEIGHT = 1.75;
const SPIN_SPEED = 2;
const POP_SECONDS = 0.35;

const GLOW_COLOR = 0x00e5ff;
const RING_SIZE = 1.05;
// Above the rugs, and above the light that shows what the homeowner sees.
const RING_OFFSET = 0.06;
// The beam of light that shows where a diamond is, also from behind a wall.
const BEAM = { radius: 0.24, height: 6, opacity: 0.75, fadeRate: 3 };
const SPARKLES_EACH = 12;
const SPARKLE_COLORS = [0xffffff, 0x00d5ff, 0xfff27a].map((color) => new THREE.Color(color));

function createGem() {
  const gem = new THREE.Group();
  // The clear outside, with a bright core turning the other way inside it.
  const shell = new THREE.MeshPhongMaterial({
    color: 0x35d6ff,
    emissive: GLOW_COLOR,
    emissiveIntensity: 0.45,
    specular: 0xffffff,
    shininess: 90,
    flatShading: true,
    transparent: true,
    opacity: 0.72,
  });
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.28, 0.14, 8), shell);
  crown.position.y = 0.07;
  const point = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.34, 8), shell);
  point.rotation.x = Math.PI;
  point.position.y = -0.17;
  const core = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.13),
    new THREE.MeshPhongMaterial({
      color: 0xffffff,
      emissive: GLOW_COLOR,
      emissiveIntensity: 0.6,
      flatShading: true,
    }),
  );
  core.position.y = -0.03;
  gem.add(core, crown, point);
  crown.castShadow = true;
  point.castShadow = true;
  return { gem, core };
}

/** A soft ring of light on the surface below a diamond. */
function createRingTexture() {
  return createCanvasTexture(128, 128, (context) => {
    const gradient = context.createRadialGradient(64, 64, 0, 64, 64, 64);
    gradient.addColorStop(0, 'rgb(255 255 255 / 35%)');
    gradient.addColorStop(0.55, 'rgb(255 255 255 / 30%)');
    gradient.addColorStop(0.72, 'rgb(255 255 255 / 95%)');
    gradient.addColorStop(1, 'rgb(255 255 255 / 0%)');
    context.fillStyle = gradient;
    context.fillRect(0, 0, 128, 128);
  });
}

/** Light that is strong at the bottom and fades away upwards. */
function createBeamTexture() {
  return createCanvasTexture(4, 128, (context) => {
    const gradient = context.createLinearGradient(0, 128, 0, 0);
    gradient.addColorStop(0, 'rgb(255 255 255 / 100%)');
    gradient.addColorStop(1, 'rgb(255 255 255 / 0%)');
    context.fillStyle = gradient;
    context.fillRect(0, 0, 4, 128);
  });
}

/** Sparkles that rise around all the diamonds, drawn as one cloud of points. */
function createSparkles(count, texture) {
  const total = count * SPARKLES_EACH;
  const points = new THREE.BufferAttribute(new Float32Array(total * 3), 3);
  // The fourth number of a colour is its opacity.
  const colors = new THREE.BufferAttribute(new Float32Array(total * 4), 4);
  points.setUsage(THREE.DynamicDrawUsage);
  colors.setUsage(THREE.DynamicDrawUsage);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', points);
  geometry.setAttribute('color', colors);
  const cloud = new THREE.Points(
    geometry,
    new THREE.PointsMaterial({
      map: texture,
      size: 0.15,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
    }),
  );
  cloud.frustumCulled = false;
  cloud.renderOrder = 3;

  return {
    cloud,
    /** `pop` runs from 0 to 1 when the diamond is picked up. */
    draw(diamondIndex, home, time, pop) {
      for (let index = 0; index < SPARKLES_EACH; index += 1) {
        const target = diamondIndex * SPARKLES_EACH + index;
        // Every sparkle has its own place in the circle and its own timing.
        const rise = (time * 0.45 + index * 0.618 + diamondIndex * 0.29) % 1;
        const angle = index * 2.4 + time * 0.7;
        const radius = 0.24 + (index % 3) * 0.09 + pop * 0.7;
        points.setXYZ(
          target,
          home.x + Math.cos(angle) * radius,
          home.y - 0.45 + rise * 1.25 + pop * 0.5,
          home.z + Math.sin(angle) * radius,
        );
        const color = SPARKLE_COLORS[index % SPARKLE_COLORS.length];
        colors.setXYZW(target, color.r, color.g, color.b, Math.sin(rise * Math.PI) * (1 - pop));
      }
      points.needsUpdate = true;
      colors.needsUpdate = true;
    },
  };
}

/** `y` in a spot is the height of the surface that the diamond floats above. */
export function createDiamonds(spots) {
  const group = new THREE.Group();
  const glowTexture = createGlowTexture();
  const haloMaterial = new THREE.SpriteMaterial({
    map: glowTexture,
    color: GLOW_COLOR,
    opacity: 0.55,
    depthWrite: false,
  });
  const ringTexture = createRingTexture();
  const beamGeometry = new THREE.CylinderGeometry(BEAM.radius, BEAM.radius, BEAM.height, 16, 1, true);
  const beamMaterial = new THREE.MeshBasicMaterial({
    map: createBeamTexture(),
    color: GLOW_COLOR,
    transparent: true,
    opacity: 0,
    // Shines through the walls.
    depthTest: false,
    depthWrite: false,
  });
  const sparkles = createSparkles(spots.length, glowTexture);
  group.add(sparkles.cloud);

  const diamonds = spots.map(({ x, y = 0, z }) => {
    const { gem, core } = createGem();
    // Behind the gem, but in front of the floor.
    const halo = new THREE.Sprite(haloMaterial);
    halo.scale.setScalar(1.15);
    halo.renderOrder = -1;
    gem.add(halo);
    const ring = new THREE.Mesh(
      new THREE.PlaneGeometry(RING_SIZE, RING_SIZE),
      new THREE.MeshBasicMaterial({
        map: ringTexture,
        color: GLOW_COLOR,
        transparent: true,
        depthWrite: false,
      }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(x, y + RING_OFFSET, z);
    ring.renderOrder = 2;
    const beam = new THREE.Mesh(beamGeometry, beamMaterial);
    beam.position.set(x, y + BEAM.height / 2, z);
    beam.renderOrder = 4;
    beam.visible = false;
    group.add(gem, ring, beam);
    return { gem, core, ring, beam, home: new THREE.Vector3(x, y + FLOAT_HEIGHT, z), found: false, pop: 0 };
  });
  // The diamonds that have been found, in that order.
  let collected = [];
  let time = 0;
  let upstairsVisible = true;
  // The storey where beams show the diamonds, or null.
  let beamStorey = null;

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
    /** The places of the diamonds that have not been found. */
    get missing() {
      return diamonds.filter((diamond) => !diamond.found).map(({ home }) => home);
    },
    get allFound() {
      return diamonds.every((diamond) => diamond.found);
    },

    /** Put the diamonds back, except for the first `kept` that were found. */
    reset(kept = 0) {
      collected = collected.slice(0, kept);
      diamonds.forEach((diamond) => {
        diamond.found = collected.includes(diamond);
        diamond.pop = Number(diamond.found);
        diamond.gem.visible = !diamond.found;
        diamond.gem.scale.setScalar(1);
      });
    },

    collectNear(playerPosition) {
      diamonds.forEach((diamond) => {
        if (diamond.found || !isTouching(diamond, playerPosition)) return;
        diamond.found = true;
        collected.push(diamond);
        playSound('diamond', { count: this.found });
        if (this.allFound) playSound('doorOpen', { delay: 0.4 });
      });
    },

    /** Whether to draw the diamonds upstairs. The number to find stays the same. */
    showUpstairs(visible) {
      upstairsVisible = visible;
    },

    /** Show the missing diamonds of one storey with beams of light, or none for null. */
    showBeams(storey) {
      // The light comes softly.
      if (storey === null) beamMaterial.opacity = 0;
      beamStorey = storey;
    },

    animate(delta) {
      time += delta;
      if (beamStorey !== null) {
        beamMaterial.opacity += (BEAM.opacity - beamMaterial.opacity) * (1 - Math.exp(-BEAM.fadeRate * delta));
      }
      diamonds.forEach((diamond, index) => {
        const { gem, core, ring, beam, home, found } = diamond;
        // A found diamond jumps up, grows and shrinks away.
        if (found) diamond.pop = Math.min(diamond.pop + delta / POP_SECONDS, 1);
        const { pop } = diamond;
        const shown = pop < 1 && (upstairsVisible || getStorey(home) === 0);
        gem.visible = shown;
        gem.scale.setScalar(Math.max((1 + pop * 2) * (1 - pop), 0.001));
        gem.position.copy(home);
        gem.position.y += Math.sin(time * 2.5 + index) * 0.07 + pop * 1.2;
        gem.rotation.y = time * SPIN_SPEED + index + pop * 6;
        core.rotation.y = -time * SPIN_SPEED * 2.5;
        ring.visible = shown;
        beam.visible = !found && getStorey(home) === beamStorey;
        ring.scale.setScalar(1 + Math.sin(time * 2.5 + index) * 0.08 + pop);
        ring.material.opacity = (0.75 + Math.sin(time * 2.5 + index) * 0.15) * (1 - pop);
        sparkles.draw(index, home, time, shown ? pop : 1);
      });
    },
  };
}
