import { SURFACE_GAP } from '../../core/geometry.js';
import { avenues, blockSize, roadHalfWidth } from './layout.js';

export const curb = 0.12;
const sidewalk = 0xd8d2bb;
const asphalt = 0x505f70;
const paint = 0xfff4d7;
const gold = 0xffc65d;
const pole = 0x30485b;
const greens = [0x468d5d, 0x64a44f, 0x368d6b, 0x8bb653];

export function addTree(city, x, z, size, variant) {
  const { part, collide } = city;
  const trunk = size * 0.15;
  const height = size * 0.66;
  part('plane', 0xa49b75, x, curb + 1.5 * SURFACE_GAP.detail, z, trunk * 2.1, trunk * 2.1, 1,
    { yaw: Math.PI / 4 });
  part('pole', 0x946047, x, curb + height / 2, z, trunk, height, trunk);
  part('crown', greens[variant % greens.length], x, curb + size * 0.82, z, size, size * 1.03, size, { yaw: variant });
  part('crown', greens[(variant + 1) % greens.length], x - size * 0.22, curb + size * 0.98, z + size * 0.08,
    size * 0.55, size * 0.65, size * 0.53, { yaw: variant });
  collide(x, z, trunk, trunk, curb + height);
}

function addLamp({ part, collide }, x, z, side) {
  part('pole', pole, x, 2.42, z, 0.19, 4.6, 0.19);
  part('box', pole, x, 0.27, z, 0.39, 0.3, 0.39);
  part('box', pole, x, 4.66, z + side * 0.51, 0.15, 0.13, 1.15);
  part('box', 0xffeba1, x, 4.56, z + side * 1.01, 0.45, 0.17, 0.67);
  part('box', pole, x, 4.69, z + side * 1.01, 0.55, 0.12, 0.75);
  collide(x, z, 0.38, 0.38, 4.72);
}

export function addStreets({ part }) {
  const marking = SURFACE_GAP.trim;
  const centers = avenues.slice(0, -1).map((start, index) => (start + avenues[index + 1]) / 2);
  const roadWidth = roadHalfWidth * 2;

  for (const line of avenues) {
    for (const cross of avenues) {
      part('plane', asphalt, line, 0, cross, roadWidth, roadWidth, 1);
    }
    for (const center of centers) {
      part('plane', asphalt, line, 0, center, roadWidth, blockSize, 1);
      part('plane', asphalt, center, 0, line, blockSize, roadWidth, 1);
      for (const offset of [-7, 0, 7]) {
        part('plane', gold, line, marking, center + offset, 0.16, 3.1, 1);
        part('plane', gold, center + offset, marking, line, 3.1, 0.16, 1);
      }
      for (const side of [-1, 1]) {
        const crossing = center + side * (blockSize / 2 - 1.7);
        for (let stripe = -5; stripe <= 5; stripe += 2) {
          part('plane', paint, line + stripe, marking, crossing, 0.62, 1.55, 1);
          part('plane', paint, crossing, marking, line + stripe, 1.55, 0.62, 1);
        }
      }
    }
  }
}

function addSignal({ part, collide }, x, z, side) {
  part('pole', pole, x, 1.83, z, 0.14, 3.42, 0.14);
  part('box', pole, x, 3.35, z, 0.42, 1.15, 0.43);
  const colors = [0xe56a51, 0x846638, 0x41745f];
  for (const [index, color] of colors.entries()) {
    part('round', color, x, 3.7 - 0.34 * index, z + side * 0.24, 0.23, 0.08, 0.23, { pitch: Math.PI / 2 });
  }
  collide(x, z, 0.21, 0.21, 3.92);
}

export function addBlockBase(city, x, z, row, column) {
  const { part, collide } = city;
  part('box', sidewalk, x, curb / 2, z, blockSize, curb, blockSize);
  collide(x, z, blockSize, blockSize, curb);
  part('plane', (row + column) % 2 ? 0x93ba70 : 0xa2c77b, x, curb + SURFACE_GAP.detail, z, 23, 23, 1);

  if (Math.abs(x) + Math.abs(z) <= 40) {
    for (const side of [-1, 1]) addSignal(city, x + side * 12.6, z + side * 12.8, side);
  }
  for (const side of [-1, 1]) {
    addLamp(city, x - side * 12.7, z + side * 12.6, side);
    addTree(city, x + side * 12.5, z + side * 7.8, 3.8, row * 3 + column + side + 1);
  }
}

export function addCityLimits(city, limit) {
  const { part, collide } = city;
  const fence = 0xe9dfb8;
  for (const side of [-1, 1]) {
    const edge = side * limit;
    for (const y of [0.52, 1.16, 1.79]) {
      part('box', fence, 0, y, edge, limit * 2 - 0.3, 0.16, 0.14);
      part('box', fence, edge, y, 0, 0.14, 0.16, limit * 2 - 0.3);
    }
    // Segment the broad-phase bounds at the fence posts so they stay local.
    for (let i = 0; i < 20; i++) {
      const step = limit / 10;
      const station = -limit + i * step;
      part('box', fence, station, 1.03, edge, 0.3, 2.06, 0.3);
      if (i > 0) part('box', fence, edge, 1.03, station, 0.3, 2.06, 0.3);
      collide(station + step / 2, edge, step, 0.3, 2.06);
      collide(edge, station + step / 2, 0.3, step, 2.06);
    }
    for (let i = 0; i < 10; i++) {
      const position = (i - 4.5) * 29;
      part('crown', greens[i % greens.length], position, 1, side * 133, 34, 18 + (i % 3) * 5, 26);
      part('crown', greens[(i + 2) % greens.length], side * 135, 1, position + 10, 25, 18 + (i % 4) * 4, 36);
    }
  }
}
