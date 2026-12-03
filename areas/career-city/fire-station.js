import { EYE_HEIGHT } from '../../core/player.js';
import { siteFootprint, sites, worldPoint } from './layout.js';
import { furnishFireStationUpper } from './fire-station-furnishings.js';
import { curb } from './streets.js';

const red = 0xc75643, warm = 0xf0c79c, plaster = 0xf1deba, dark = 0x42565d, glass = 0x779ca4;
export const fireStationDeck = 4.75;
const deck = fireStationDeck;
const room = { left: -11.5, right: 11.5, front: 3.7, back: -11.3 };
const landing = -5.1;
const stair = { left: 9.22, right: 11.02, steps: 25, run: 0.285 };
const pole = { x: 6.57, z: -8.14 };
const opening = { left: 5.77, right: 7.37, front: -7.32, back: -8.96 };
const near = (value, min, max) => value >= min && value <= max;

export function buildFireStation(city) {
  const { part, collide, sign } = city;
  const site = sites['fire-station'];
  const footprint = siteFootprint(site);
  const garageRight = 2.94;
  const floor = (tint, l, r, b, f, top, thick) => part('box', tint, (l + r) / 2, top - thick / 2,
    (b + f) / 2, r - l, thick, f - b);
  const wall = (tint, x, z, width, depth, top, base = curb, collision = true) => {
    part('box', tint, x, (base + top) / 2, z, width, top - base, depth);
    if (collision) collide(x, z, width, depth, top);
  };
  floor(0xb5aea1, footprint.left, footprint.right, room.back, 14, curb, curb);
  collide(0, (room.back + 14) / 2, site.width, 14 - room.back, curb);

  const left = footprint.left;
  const { front, back, openings } = footprint;
  const middle = (front + back) / 2;
  const roof = deck - 0.20;
  for (const edge of [left + 0.21, room.right - 0.21]) wall(red, edge, middle, 0.42, front - back, roof);
  wall(red, 0, back + 0.2, site.width - 0.84, 0.4, roof);
  wall(warm, garageRight, -8.78, 0.34, 4.65, roof);
  wall(warm, garageRight, 0.04, 0.34, 6.9, roof);
  let cursor = left + 0.42;
  for (const [index, bay] of openings.slice(0, -1).entries()) {
    const start = bay.x - bay.width / 2, end = bay.x + bay.width / 2;
    wall(red, (cursor + start) / 2, front - 0.22, start - cursor, 0.44, roof);
    wall(red, bay.x, front - 0.22, bay.width, 0.44, roof, 4.11, false);
    part('box', warm, bay.x, 4.13, front + 0.038, bay.width, 0.19, 0.17);
    for (const side of [-1, 1]) {
      part('box', warm, bay.x + side * (bay.width / 2 + 0.11), 2.05, front + 0.013, 0.17, 3.88, 0.14);
      part('plane', 0xe8c490, bay.x + side * 1.67, curb + 0.018, 1.0, 0.11, 6.7, 1);
    }
    cursor = end;
  }
  wall(red, (cursor + garageRight - 0.42) / 2, front - 0.22, garageRight - 0.42 - cursor, 0.44, roof);
  sign('FIRE STATION 01', 0xa34336, (left + garageRight) / 2, roof - 0.2, front + 0.075, 8.9, 0.40);
  for (const x of [-8.12, -2.4]) {
    part('box', dark, x, roof - 0.105, -4.81, 2.67, 0.12, 0.42);
    part('box', 0xffeac6, x, roof - 0.2, -4.81, 2.45, 0.08, 0.34);
  }
  for (const x of [-10.43, -9.53, -8.63, -7.73, -6.83, -5.93]) {
    wall(0xb76546, x, -10.3, 0.79, 0.59, 2.12);
    part('box', dark, x + 0.22, 1.05, -9.98, 0.07, 0.19, 0.05);
    part('box', plaster, x, 1.68, -9.979, 0.36, 0.037, 0.047);
  }
  wall(dark, -1.45, -9.9, 3.1, 0.91, 0.99);
  part('box', plaster, -1.45, 1.035, -9.9, 3.22, 0.11, 1.0);
  for (const x of [-2.41, -1.48, -0.55]) {
    part('round', 0xefb855, x, 1.19, -9.9, 0.42, 0.16, 0.41);
    part('tire', 0xdca54d, x, 1.74, -10.65, 0.61, 0.61, 0.61);
  }
  for (const z of [-7.04, -5.9]) {
    part('round', 0xc99355, left + 0.66, 0.92, z, 0.69, 0.25, 0.69);
    part('tire', 0x6c6460, left + 0.66, 1.12, z, 0.72, 0.70, 0.72, { pitch: Math.PI / 2 });
  }
  part('box', dark, -3.9, 2.39, back + 0.47, 2.33, 0.93, 0.11);
  for (const x of [-4.55, -4.12, -3.69, -3.26]) {
    part('box', warm, x, 2.39, back + 0.536, 0.058, 0.58, 0.034);
    part('box', 0xb56047, x, 2.10, back + 0.565, 0.12, 0.18, 0.080);
  }

  const upperRoof = deck + 3.22;
  const doorLeft = 6.37, doorRight = 8.83;
  wall(red, (garageRight - 0.42 + doorLeft) / 2, front - 0.22, doorLeft - garageRight + 0.42, 0.44, roof);
  wall(red, (room.right - 0.42 + doorRight) / 2, front - 0.22, room.right - 0.42 - doorRight, 0.44, roof);
  wall(red, (doorLeft + doorRight) / 2, front - 0.22, doorRight - doorLeft, 0.44, roof, 2.72, false);
  const entryX = (doorLeft + doorRight) / 2;
  sign('CREW ENTRY', 0x7f4339, entryX, 3.2, front + 0.06, 3.5, 0.39);
  part('box', dark, entryX, 2.88, front + 0.38, 3.27, 0.16, 0.89);
  for (const x of [doorLeft - 0.42, doorRight + 0.42]) {
    part('box', dark, x, 2.17, front + 0.06, 0.36, 0.28, 0.18);
    part('box', 0xffe0a7, x, 2.12, front + 0.162, 0.29, 0.13, 0.049);
  }

  for (const side of [room.left + 0.18, room.right - 0.18]) {
    wall(warm, side, middle, 0.36, front - back, upperRoof, roof, false);
  }
  wall(warm, 0, back + 0.20, site.width - 0.72, 0.40, upperRoof, roof, false);
  wall(red, 0, front - 0.20, site.width - 0.72, 0.4, upperRoof, roof, false);
  for (const x of [-8.35, -3.03, 2.29, 7.66]) {
    part('box', plaster, x, deck + 1.63, front + 0.037, 3.92, 1.72, 0.10);
    part('box', glass, x, deck + 1.64, front + 0.101, 3.72, 1.51, 0.061);
    part('box', 0xb6d4cf, x, deck + 2.1, front + 0.139, 3.61, 0.074, 0.032);
    for (const offset of [-0.61, 0.61]) part('box', plaster, x + offset, deck + 1.63, front + 0.156, 0.071, 1.65, 0.051);
    part('box', plaster, x, deck + 0.78, front + 0.118, 4.03, 0.13, 0.27);
    part('box', 0xd9d0b9, x, deck + 1.64, front - 0.423, 3.91, 1.56, 0.08);
    part('box', 0xa0bcb7, x, deck + 1.64, front - 0.478, 3.66, 1.37, 0.036);
    for (const offset of [-0.61, 0.61]) part('box', plaster, x + offset, deck + 1.64, front - 0.507, 0.064, 1.43, 0.045);
  }
  for (const side of [-1, 1]) {
    const x = side * room.right;
    for (const z of [-8.1, -3.92, 0.25]) {
      part('box', plaster, x + side * 0.03, deck + 1.75, z, 0.11, 1.42, 2.08);
      part('box', glass, x + side * 0.103, deck + 1.75, z, 0.061, 1.2, 1.86);
    }
  }
  for (const z of [back - 0.035, front + 0.035]) part('box', plaster, 0, deck + 0.11, z, site.width + 0.25, 0.33, 0.18);
  for (const x of [left - 0.036, room.right + 0.036]) part('box', plaster, x, deck + 0.11, middle, 0.18, 0.33, front - back - 0.11);
  floor(red, left - 0.25, room.right + 0.25, back - 0.22, front + 0.23, upperRoof + 0.26, 0.23);
  floor(0x887b6d, left - 0.17, room.right + 0.17, back - 0.14, front + 0.15, upperRoof + 0.36, 0.13);
  for (const [x, z] of [[-8.58, -6.73], [0.44, -6.92], [8.23, -7.36]]) {
    part('box', 0xb7b6aa, x, upperRoof + 0.65, z, 1.61, 0.58, 0.96);
    part('box', dark, x, upperRoof + 0.96, z, 1.21, 0.055, 0.73);
    for (const offset of [-0.26, 0, 0.26]) part('box', warm, x + offset, upperRoof + 0.99, z, 0.07, 0.04, 0.69);
  }

  const l = left + 0.36, r = room.right - 0.36, b = back + 0.38;
  const frontDeck = front - 0.39, stairwell = stair.left - 0.06;
  const slabs = [
    [l, r, b, opening.back], [l, opening.left, opening.back, opening.front],
    [opening.right, r, opening.back, opening.front], [l, r, opening.front, landing],
    [l, stairwell, landing, frontDeck],
  ];
  for (const bounds of slabs) floor(plaster, ...bounds, deck, 0.2);
  const rise = (deck - curb) / stair.steps;
  for (let i = 0; i < stair.steps; i++) {
    const z = landing + (stair.steps - i - 0.5) * stair.run;
    const top = curb + rise * (i + 1);
    wall(i % 2 ? 0xa88771 : 0xaa8c76, (stair.left + stair.right) / 2, z,
      stair.right - stair.left, stair.run, top);
    if (i % 4 === 0) part('box', dark, stair.left + 0.015, top + 0.44, z, 0.077, 0.88, 0.077);
  }
  const stairLength = stair.steps * stair.run;
  part('box', dark, stair.left + 0.015, (deck + curb) / 2 + 0.88, landing + stairLength / 2,
    0.096, 0.077, Math.hypot(stairLength, deck - curb), { pitch: Math.atan2(deck - curb, stairLength) });
  const guards = [
    { x: stairwell - 0.04, z: (frontDeck + landing) / 2, w: 0.12, d: frontDeck - landing },
    { x: opening.left - 0.065, z: pole.z, w: 0.12, d: opening.front - opening.back },
    { x: opening.right + 0.065, z: pole.z, w: 0.12, d: opening.front - opening.back },
    { x: pole.x, z: opening.back - 0.065, w: opening.right - opening.left, d: 0.12 },
    { x: pole.x, z: opening.front + 0.065, w: opening.right - opening.left, d: 0.12 },
  ];
  for (const { x, z, w, d } of guards) {
    for (const h of [0.48, 0.98]) part('box', dark, x, deck + h, z, w, 0.083, d);
    const count = Math.ceil(Math.max(w, d) / 0.82);
    for (let i = 0; i <= count; i++) {
      const along = i / count - 0.5;
      part('box', dark, x + (w > d ? w * along : 0), deck + 0.48, z + (d > w ? d * along : 0), 0.075, 0.95, 0.075);
    }
  }
  part('pole', 0xd0a451, pole.x, (deck + 1.8 + curb) / 2, pole.z, 0.15, deck + 1.8 - curb, 0.15);
  part('round', 0xd8a86b, pole.x, curb + 0.043, pole.z, 1.36, 0.083, 1.36);
  // Dispatch counter downstairs and a small crew bench and noticeboard upstairs.
  wall(dark, 5.25, -3.12, 1.07, 1.65, 1.05);
  part('box', plaster, 5.26, 1.09, -3.14, 1.23, 0.12, 1.79);
  part('box', glass, 5.24, 1.38, -3.55, 0.72, 0.45, 0.135);
  // Facade depth, roof parapet and a compact hose-drying tower.
  const trim = 0xe9d5b5, brick = 0xa94d40, metal = 0x53666a;
  for (const x of [-11.12, -5.69, -0.37, 4.975, 11.12]) {
    part('box', brick, x, deck + 1.64, front + 0.07, 0.34, 2.42, 0.23);
    part('box', trim, x, deck + 0.43, front + 0.14, 0.46, 0.16, 0.30);
    part('box', trim, x, deck + 2.99, front + 0.16, 0.54, 0.19, 0.35);
  }
  for (const y of [deck + 0.32, upperRoof - 0.12]) {
    part('box', trim, 0, y, front + 0.10, site.width + 0.18, 0.15, 0.23);
  }
  for (const side of [-1, 1]) {
    part('box', brick, side * (room.right - 0.08), upperRoof + 0.62, middle, 0.24, 0.58, front - back);
    part('box', trim, side * (room.right - 0.08), upperRoof + 0.94, middle, 0.35, 0.12, front - back + 0.16);
  }
  for (const z of [back + 0.06, front - 0.06]) {
    part('box', brick, 0, upperRoof + 0.62, z, site.width - 0.3, 0.58, 0.24);
    part('box', trim, 0, upperRoof + 0.94, z, site.width + 0.04, 0.12, 0.35);
  }
  const towerX = 7.6, towerZ = -7.4;
  part('box', brick, towerX, upperRoof + 1.93, towerZ, 3.05, 3.1, 3.04);
  part('box', trim, towerX, upperRoof + 3.54, towerZ, 3.26, 0.22, 3.25);
  part('roof', dark, towerX, upperRoof + 4.09, towerZ, 3.43, 0.92, 3.43);
  for (const x of [towerX - 0.74, towerX + 0.74]) {
    part('box', trim, x, upperRoof + 2.35, towerZ + 1.53, 0.91, 1.25, 0.10);
    part('box', dark, x, upperRoof + 2.35, towerZ + 1.59, 0.73, 1.05, 0.055);
    for (let i = 0; i < 5; i++) part('box', metal, x, upperRoof + 1.97 + i * 0.19, towerZ + 1.64, 0.74, 0.06, 0.055);
  }
  // Recessed bay door tracks and rolled-up shutters, clear of the truck.
  for (const bay of openings.slice(0, -1)) {
    for (const side of [-1, 1]) part('box', metal, bay.x + side * (bay.width / 2 - 0.055), 2.05,
      front - 0.34, 0.09, 3.91, 0.12);
    part('box', metal, bay.x, 4.25, front - 0.35, bay.width - 0.14, 0.22, 0.36);
    for (const y of [4.19, 4.29]) part('box', trim, bay.x, y, front - 0.15, bay.width - 0.19, 0.035, 0.04);
    for (const side of [-1, 1]) {
      part('box', dark, bay.x + side * (bay.width / 2 + 0.17), 3.12, front + 0.21, 0.22, 0.36, 0.17);
      part('box', 0xffbc64, bay.x + side * (bay.width / 2 + 0.17), 3.12, front + 0.31, 0.13, 0.25, 0.06);
    }
  }
  // Wall-mounted equipment and a dispatch map; no new floor blockers.
  for (const x of [-10.25, -8.65, -7.0]) {
    part('box', dark, x, 2.64, back + 0.45, 0.76, 0.62, 0.09);
    part('tire', 0xe6b05b, x, 2.64, back + 0.58, 0.62, 0.62, 0.62);
    part('box', metal, x + 0.23, 2.37, back + 0.65, 0.13, 0.24, 0.13);
  }
  part('box', dark, 6.25, 2.25, back + 0.46, 3.4, 1.51, 0.13);
  part('box', 0xb0c6ab, 6.25, 2.25, back + 0.54, 3.19, 1.31, 0.06);
  for (const x of [5.25, 6.25, 7.25]) part('box', trim, x, 2.25, back + 0.585, 0.075, 1.19, 0.035);
  for (const y of [1.92, 2.46]) part('box', trim, 6.25, y, back + 0.59, 3.02, 0.075, 0.035);
  for (const [x, y] of [[5.45, 2.46], [6.7, 2.1], [7.25, 2.46]]) part('round', red, x, y, back + 0.64, 0.13, 0.10, 0.09, { pitch: Math.PI / 2 });
  for (let i = 0; i < 5; i++) {
    part('box', 0xe1b65d, -8.0 + i * 0.43, curb + 0.009, front + 1.23, 0.24, 0.018, 0.77, { yaw: -0.45 });
    part('box', 0xe1b65d, -2.1 + i * 0.43, curb + 0.009, front + 1.23, 0.24, 0.018, 0.77, { yaw: -0.45 });
  }
  // Decorative masonry courses and a small emblem on the solid crew-side wall.
  for (const y of [0.48, 0.74]) {
    part('box', 0x91443a, 4.6, y, front + 0.035, 2.8, 0.17, 0.08);
    part('box', 0x91443a, 10.25, y, front + 0.035, 1.55, 0.17, 0.08);
  }
  part('box', trim, 4.64, 2.38, front + 0.055, 1.25, 1.38, 0.14);
  part('box', dark, 4.64, 2.38, front + 0.137, 1.08, 1.18, 0.06);
  part('box', 0xe8ae57, 4.64, 2.38, front + 0.184, 0.23, 0.8, 0.04);
  part('box', 0xe8ae57, 4.64, 2.38, front + 0.211, 0.8, 0.23, 0.035);
  part('round', 0xb34a39, 4.64, 2.38, front + 0.245, 0.38, 0.055, 0.38, { pitch: Math.PI / 2 });
  for (const x of [-8.35, -3.03, 2.29, 7.66]) {
    part('box', trim, x, deck + 2.61, front + 0.12, 4.13, 0.13, 0.25);
    part('box', 0xc3a789, x, deck + 2.70, front + 0.10, 3.97, 0.065, 0.18);
    for (const side of [-1, 1]) {
      part('box', trim, x + side * 1.94, deck + 1.64, front + 0.133, 0.105, 1.60, 0.115);
    }
  }
  // Wall-mounted downpipes, outside the windows and vehicle entrances.
  for (const x of [left + 0.15, room.right - 0.15]) {
    part('pole', metal, x, 2.6, front + 0.21, 0.12, 4.65, 0.12);
    for (const y of [1.1, 3.3]) part('box', dark, x, y, front + 0.18, 0.20, 0.10, 0.19);
  }
  // Apparatus equipment: breathing cylinders, rescue axes, extinguishers.
  for (const x of [-4.47, -3.86, -3.25]) {
    part('round', 0xc5c4aa, x, 1.49, back + 0.55, 0.25, 0.68, 0.25);
    part('round', dark, x, 1.87, back + 0.55, 0.16, 0.10, 0.16);
    for (const y of [1.34, 1.66]) part('box', dark, x, y, back + 0.69, 0.27, 0.07, 0.06);
  }
  for (const x of [-0.85, 0.12, 1.08]) {
    part('box', 0xb88a55, x, 2.17, back + 0.52, 0.075, 0.74, 0.075);
    part('box', 0xaeb7b7, x + 0.12, 2.50, back + 0.53, 0.32, 0.19, 0.10);
  }
  for (const x of [3.55, 10.65]) {
    part('round', 0xd54838, x, 0.69, back + 0.66, 0.30, 0.72, 0.30);
    part('box', dark, x, 1.10, back + 0.66, 0.18, 0.10, 0.13);
    part('box', 0xe9e1c7, x, 0.73, back + 0.82, 0.17, 0.17, 0.025);
  }
  part('box', dark, 5.29, 1.21, -2.59, 0.24, 0.13, 0.32);
  part('pole', dark, 5.34, 1.40, -2.65, 0.025, 0.30, 0.025);
  part('box', 0xeae1c9, 5.0, 1.17, -2.84, 0.30, 0.035, 0.40);
  // Ground-floor closed equipment storage and dispatch shelving, against
  // existing walls, clear of the stair, crew entrance and garage bays.
  // The wall helper expects width, depth, then top elevation, not height/depth.
  const storageDepth = 0.58, storageHeight = 1.86;
  const storageZ = back + 0.40 + storageDepth / 2 + 0.035;
  const storageFront = storageZ + storageDepth / 2;
  for (const x of [8.52, 9.57]) {
    wall(0x596f77, x, storageZ, 0.94, storageDepth, curb + storageHeight);
    for (const side of [-1, 1]) {
      part('box', 0x81959a, x + side * 0.23, curb + storageHeight / 2, storageFront + 0.019,
        0.43, storageHeight - 0.15, 0.038);
      part('box', dark, x + side * 0.075, curb + 1.0, storageFront + 0.060, 0.04, 0.19, 0.047);
    }
    part('box', 0x455b62, x, curb + storageHeight + 0.035, storageZ, 0.99, 0.07, 0.62);
  }
  for (const y of [1.46, 2.02, 2.58]) {
    part('box', dark, 4.02, y, back + 0.66, 0.90, 0.075, 0.45);
    for (const x of [3.72, 4.32]) part('box', metal, x, y - 0.12, back + 0.51, 0.07, 0.24, 0.18);
  }
  for (const [x,y,tint] of [[3.82,1.67,0xc99453],[4.21,1.64,0x829e9d],[3.80,2.20,0xa6a99a],[4.22,2.17,0xd6b36d]]) {
    part('box', tint, x, y, back + 0.67, 0.30, 0.24, 0.32);
    part('box', dark, x, y + 0.04, back + 0.84, 0.12, 0.045, 0.025);
  }
  const furnished = furnishFireStationUpper(city, deck);
  const perimeter = [
    { x: 0, z: b - 0.05, w: r - l, d: 0.19 }, { x: 0, z: frontDeck + 0.05, w: r - l, d: 0.19 },
    { x: l - 0.05, z: middle, w: 0.19, d: frontDeck - b }, { x: r + 0.05, z: middle, w: 0.19, d: frontDeck - b },
  ];
  return { slabs, blockers: [...guards, ...furnished, ...perimeter] };
}

export function fireStationTraversal(context, lot, { slabs, blockers }) {
  const { camera, reducedMotion = () => false } = context;
  const local = (x, z) => [x - lot.x, z - lot.z];
  const underDeck = (u, v) => slabs.some(([left, right, back, front]) => near(u, left, right) && near(v, back, front));
  const upper = (x, z, feet) => feet >= deck - 0.22 && underDeck(...local(x, z));
  const [x, z] = worldPoint(lot, pole.x, opening.front + 0.27);
  const [poleX, poleZ] = worldPoint(lot, pole.x, pole.z + 0.14);
  const exit = { x: poleX, z: poleZ + 0.61, elevation: curb, yaw: Math.PI, pitch: 0 };
  let sliding;
  return {
    interaction: { label: 'Slide down the fire pole', x, z, anchorY: deck + 1.22, radius: 1.35,
      reachable: p => Math.abs(p.y - deck - EYE_HEIGHT) < 0.46,
      act({ guideCamera, relocate }) {
        if (!camera || sliding) return;
        if (reducedMotion()) { relocate(exit); return; }
        const release = guideCamera(() => {});
        if (!release) return;
        sliding = { release, time: 0, start: camera.position.clone() };
      },
    },
    getGroundHeight(x, z, feet) { return upper(x, z, feet) ? deck : 0; },
    getCeilingHeight(x, z, feet) {
      if (feet < deck - 0.22 && underDeck(...local(x, z))) return deck - 0.20;
      return Infinity;
    },
    canDropFrom(x, z, feet) { return upper(x, z, feet); },
    blocksGround(x, z, radius, feet) {
      const [u, v] = local(x, z);
      const run = stair.steps * stair.run;
      if (near(v, landing, landing + run) && Math.abs(u - stair.left) < radius) {
        const level = deck - (v - landing) / run * (deck - curb);
        if (feet > level - 0.25 && feet < level + 0.94) return true;
      }
      if (feet < deck - 0.33 || feet > deck + EYE_HEIGHT) return false;
      return blockers.some(g => Math.hypot(Math.max(0, Math.abs(u - g.x) - g.w / 2),
        Math.max(0, Math.abs(v - g.z) - g.d / 2)) < radius);
    },
    update(dt) {
      if (!sliding) return;
      sliding.time += dt;
      const t = Math.min(1, sliding.time / 0.95);
      const lead = Math.min(1, t * 4);
      camera.position.set(sliding.start.x + (poleX - sliding.start.x) * lead,
        curb + EYE_HEIGHT + (deck - curb) * (1 - t * t), sliding.start.z + (poleZ - sliding.start.z) * lead);
      camera.lookAt(poleX, camera.position.y - 0.72, poleZ - 0.8);
      if (t === 1) {
        const { release } = sliding;
        sliding = undefined;
        release(exit);
      }
    },
    reset() { sliding = undefined; },
  };
}
