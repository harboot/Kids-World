import { park, meadow } from './layout.js';

const greens = [0x6e9851, 0x81a657, 0x6a944b, 0x8bad5f];
const petals = [0xe88da9, 0xf2bd58, 0xf3e0a5, 0xa786c0];
const trim = 0x987457;
const clay = 0xbe805a;
const soil = 0x876747;

export function addLandscapeDetails(city) {
  const parkDrifts = [
    [-6.5, -8.16], [6.6, -8.33], [-9.36, 5.74], [9.61, 5.94], [-5.52, 9.11], [5.78, 9.09],
  ];
  const meadowDrifts = [
    [-12.4, -4.28], [-10.9, 6.03], [-5.1, 8.9], [4.39, -8.24], [6.2, 7.3], [11.27, -4.98],
  ];
  for (const [index, [dx, dz]] of parkDrifts.entries()) {
    addPlantDrift(city.part, park.x + dx, park.z + dz, 0.12, index);
  }
  for (const [index, [dx, dz]] of meadowDrifts.entries()) {
    addPlantDrift(city.part, meadow.x + dx, meadow.z + dz, 0.033, 6 + index);
  }
  for (const [index, [x, z]] of [[-82, -105], [-56, -105.5], [57.5, -104.9], [-108.6, 28], [108.5, -16],
    [106.9, 71.4], [-62, 105.8], [25.6, 105.5]].entries()) {
    addPlantDrift(city.part, x, z, -0.025, 12 + index, 1.35);
  }

  for (const [index, [x, z]] of [[-7.8, 16.11], [-25.58, 18.64], [88.9, -6.2], [88.2, -49.75]].entries()) {
    addFlowerPot(city, x, z, index);
  }
}

function addPlantDrift(part, x, z, base, variant, spread = 1) {
  for (let i = 0; i < 8; i++) {
    const angle = i * 2.4 + variant * 0.64;
    const radius = 0.25 + (i % 4) * 0.27;
    const px = x + Math.cos(angle) * radius * spread * 1.45;
    const pz = z + Math.sin(angle) * radius * spread;
    const height = 0.21 + 0.037 * (i % 5);
    part('tuft', greens[(i + variant) % greens.length], px, base, pz, 0.37, height, 0.37,
      { yaw: angle, cutoff: 55 });
    if (i % 3 !== 0) {
      const y = height + 0.035;
      part('pole', 0x699557, px, base + y / 2, pz, 0.026, y, 0.026, { cutoff: 55 });
      part('crown', petals[(variant + Math.floor(i / 3)) % petals.length], px, base + y, pz,
        0.19 + 0.028 * (i % 2), 0.12, 0.19, { yaw: angle, cutoff: 55 });
    }
  }
}

function addFlowerPot({ part, collide }, x, z, variant) {
  part('pole', trim, x, 0.27, z, 0.95, 0.54, 0.95);
  part('pole', clay, x, 0.53, z, 1.09, 0.18, 1.09);
  part('pole', soil, x, 0.614, z, 0.89, 0.023, 0.89);
  for (let i = 0; i < 5; i++) {
    const angle = i * 2.4;
    const radius = i === 0 ? 0 : 0.28;
    const px = x + Math.cos(angle) * radius;
    const pz = z + Math.sin(angle) * radius;
    const y = 0.86 + 0.07 * (i % 3);
    part('crown', greens[i % greens.length], px, 0.735, pz, 0.32, 0.31, 0.36);
    part('crown', petals[(i + variant) % petals.length], px, y, pz,
      0.23, 0.22, 0.24, { yaw: angle, cutoff: 55 });
  }
  collide(x, z, 1.09, 1.09, 0.63);
}

export function addWindowBox(part, x, y, z, width, variant) {
  const height = 0.28;
  part('box', clay, x, y + height / 2, z, width, height, 0.39);
  part('box', soil, x, y + height, z, width - 0.17, 0.032, 0.26);
  for (let i = 0; i < 5; i++) {
    const px = x + (i - 2) * (width - 0.24) / 5;
    const stem = y + height + 0.13;
    part('tuft', greens[(variant + i) % greens.length], px, y + height, z, 0.25, 0.26, 0.25,
      { yaw: i * 0.94, cutoff: 55 });
    part('crown', petals[(variant + i % 2) % petals.length], px, stem + (i % 2) * 0.095, z,
      0.185, 0.155, 0.19, { cutoff: 55 });
  }
  for (const side of [-1, 1]) {
    part('box', trim, x + side * width * 0.29, y - 0.075, z - 0.071, 0.105, 0.155, 0.19);
  }
}

export function addHangingBasket(part, x, y, z, side) {
  const basketX = x + side * 0.57;
  part('box', trim, x + side * 0.31, y, z, 0.67, 0.071, 0.084);
  part('pole', trim, basketX, y - 0.25, z, 0.04, 0.51, 0.04);
  part('pole', clay, basketX, y - 0.62, z, 0.54, 0.24, 0.54);
  part('crown', greens[side > 0 ? 1 : 0], basketX, y - 0.445, z, 0.62, 0.27, 0.6);
  for (let i = 0; i < 4; i++) {
    const angle = i * Math.PI / 2;
    part('crown', petals[(i + (side > 0 ? 1 : 0)) % petals.length],
      basketX + Math.cos(angle) * 0.18, y - 0.309, z + Math.sin(angle) * 0.18,
      0.16, 0.14, 0.15, { cutoff: 55 });
  }
}
