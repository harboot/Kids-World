import { treatmentBed } from './emergency-layout.js';
import { curb } from './streets.js';

const bone = 0xf2e6cf;
const slate = 0x45616b;
const steel = 0xa4b3ac;
const teal = 0x6cb9aa;

export function furnishEmergencyStation(city, service) {
  const { part, collide, sign } = city;
  const { id, color, front, bayX } = service;
  const box = (tint, x, y, z, w, h, d) => part('box', tint, x, curb + y, z, w, h, d);
  const solid = (tint, x, z, w, h, d) => {
    box(tint, x, h / 2, z, w, h, d);
    collide(x, z, w, d, curb + h);
  };
  const table = (x, z, w, d) => {
    for (const side of [-1, 1]) box(slate, x + side * (w / 2 - 0.14), 0.47, z, 0.16, 0.94, d * 0.84);
    box(bone, x, 0.96, z, w, 0.12, d);
    collide(x, z, w, d, curb + 1.02);
  };
  function cabinets(x, z, count, tint) {
    for (let i = 0; i < count; i++) {
      const px = x + i * 0.83;
      solid(tint, px, z, 0.77, 1.96, 0.54);
      box(slate, px + 0.23, 1.15, z + 0.291, 0.08, 0.17, 0.055);
      for (const y of [1.63, 1.74]) box(steel, px, y, z + 0.282, 0.42, 0.038, 0.034);
    }
  }
  for (const x of [bayX, 4.1]) {
    for (const z of [-9.5, -1.6]) {
      box(slate, x, 4.08, z, 2.8, 0.14, 0.48);
      box(0xfff6cf, x, 3.987, z, 2.56, 0.09, 0.34);
    }
  }
  for (const side of [-1, 1]) {
    part('plane', color, bayX + side * 1.74, curb + 0.043, front - 3.6, 0.11, 6.85, 1);
  }
  const basis = id === 'police' ? 0xb9c8d4 : id === 'firefighter' ? 0xeaa181 : 0x94bdb2;
  const roomWidth = id === 'paramedic' ? 24 : 23;
  const roomDepth = id === 'police' ? 14 : 15;
  const back = front - roomDepth;
  box(basis, 0, 0.56, back + 0.468, roomWidth - 1.03, 1.12, 0.058);
  for (const side of [-1, 1]) {
    box(basis, side * (roomWidth / 2 - 0.478), 0.56, (back + front) / 2, 0.056, 1.12, roomDepth - 0.91);
  }

  if (id === 'firefighter') {
    sign('GEAR AND DISPATCH', 0x98483d, 6.35, 2.8, back + 0.51, 4.75, 0.48);
    cabinets(4.7, back + 0.88, 6, 0xd86848);
    table(6.5, -5.4, 3.48, 1.04);
    for (const x of [5.56, 6.47, 7.39]) {
      part('disc', 0xffc750, x, curb + 1.12, -5.44, 0.47, 0.20, 0.46);
      box(0xe5883d, x, 1.031, -5.44, 0.52, 0.034, 0.54);
    }
    for (const z of [-10.5, -9.45, -8.4]) {
      box(steel, 10.46, 0.46, z, 0.81, 0.11, 0.82);
      part('tire', 0xd8aa58, 10.48, curb + 0.92, z, 0.64, 0.64, 0.64, { yaw: Math.PI / 2 });
      collide(10.48, z, 0.86, 0.83, curb + 1.35);
    }
    box(0xf0d69e, -1.2, 1.45, back + 0.75, 4.02, 0.12, 0.63);
    for (const x of [-2.48, -1.55, -0.62, 0.31]) {
      part('disc', 0xc64c42, x, curb + 1.78, back + 0.77, 0.32, 0.54, 0.32);
    }
    sign('BAY 01', slate, bayX, 3.19, back + 0.49, 2.1, 0.48);
  } else if (id === 'paramedic') {
    sign('TREATMENT', 0x377e77, 6.4, 2.73, back + 0.51, 4.3, 0.48);
    cabinets(8.1, back + 0.81, 4, teal);
    for (const [x, z] of [[treatmentBed.x, treatmentBed.z], [9.25, -7.3], [6.8, -4.25]]) {
      box(slate, x, 0.28, z, 0.77, 0.56, 0.46);
      box(steel, x, 0.61, z, 0.96, 0.15, 2.14);
      box(bone, x, 0.75, z, 0.91, 0.16, 2.06);
      box(teal, x, 0.85, z + 0.32, 0.87, 0.09, 1.18);
      box(0xfff4dc, x, 0.87, z - 0.67, 0.67, 0.11, 0.4);
      collide(x, z, 1, 2.15, curb + 0.84);
      box(slate, x + 0.88, 0.63, z - 0.76, 0.08, 1.24, 0.08);
      box(slate, x + 0.88, 1.24, z - 0.76, 0.43, 0.35, 0.18);
      box(0xa7d49e, x + 0.88, 1.25, z - 0.651, 0.32, 0.22, 0.05);
      collide(x + 0.88, z - 0.76, 0.42, 0.31, curb + 1.43);
    }
    for (const z of [-9.55, -4.2]) {
      box(teal, 3.45, 1.68, z, 0.095, 1.25, 1.35);
      for (const offset of [-0.65, 0.65]) box(steel, 3.45, 1.24, z + offset, 0.08, 2.49, 0.09);
      collide(3.45, z, 0.17, 1.4, curb + 2.49);
    }
    table(8.1, -0.8, 3.2, 0.85);
    box(teal, 8.1, 0.6, -0.37, 3.2, 0.8, 0.1);
    const guide = [[bayX, 2.56], [bayX, -4.75], [-5.8, -6.72], [4.43, -6.72], [4.43, -8.42]];
    for (let i = 1; i < guide.length; i++) {
      const [x, z] = guide[i - 1], [nextX, nextZ] = guide[i];
      const length = Math.hypot(nextX - x, nextZ - z);
      part('plane', 0x44877e, (x + nextX) / 2, curb + 0.051, (z + nextZ) / 2, 0.11, length - 0.15, 1,
        { yaw: Math.atan2(nextX - x, nextZ - z) });
    }
    sign('RECEPTION', 0x377e77, 8.09, 1.43, -0.295, 2.1, 0.33, 384, 72);
  } else {
    sign('DISPATCH AND RECORDS', 0x334c79, 4.4, 2.73, back + 0.51, 5.2, 0.48);
    cabinets(3.3, back + 0.9, 7, 0x6586a3);
    for (const [x, z] of [[1.7, -7.3], [7.8, -7.6], [4.9, -1.6]]) {
      table(x, z, x === 4.9 ? 4.1 : 2.45, 0.95);
      box(slate, x, 1.29, z - 0.22, 0.66, 0.46, 0.12);
      box(0x8cb1b7, x, 1.3, z - 0.146, 0.55, 0.35, 0.039);
      box(steel, x, 1.04, z + 0.15, 0.52, 0.044, 0.23);
      solid(0x395579, x, z + 0.9, 0.53, 0.54, 0.53);
      box(0x395579, x, 0.81, z + 1.14, 0.53, 0.54, 0.12);
    }
    box(0x567899, 10.57, 1.75, -3.95, 0.12, 1.34, 2.26);
    for (const z of [-4.55, -3.95, -3.35]) box(bone, 10.49, 1.72, z, 0.04, 0.71, 0.44);
    sign('CITY PATROL MAP', 0x334c79, -2.9, 2.85, back + 0.47, 3.55, 0.37);
    box(0xa7bba1, -2.9, 1.88, back + 0.46, 3.55, 1.36, 0.063);
    for (const [x, y, w, h] of [[-3.85, 1.91, 0.07, 1.18], [-2.9, 2.27, 2.95, 0.07],
      [-2.9, 1.65, 2.95, 0.07], [-1.94, 1.91, 0.07, 1.18]]) {
      box(slate, x, y, back + 0.501, w, h, 0.029);
    }
  }
}
