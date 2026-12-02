import { SURFACE_GAP } from '../../core/geometry.js';
import { siteFootprint } from './layout.js';
import { addPlanter, addSignboard } from './props.js';
import { addSolarPanels } from './roof-details.js';
import { curb } from './streets.js';

const wall = 0.45;
const glass = 0x5696ad;
const cream = 0xffebca;
const paving = 0xaeb5b4;
const floorPaint = curb + 2 * SURFACE_GAP.detail;
const white = 0xfff2dc;
const slateMetal = 0x697d80;

function addWindow(part, x, y, z, width, height) {
  part('box', cream, x, y, z, width + 0.16, height + 0.16, 0.1);
  part('box', glass, x, y, z + 0.065, width, height, 0.07);
  part('box', 0xaed4d8, x, y + height * 0.27, z + 0.11, width * 0.87, 0.08, 0.015);
}

function landmark(city, site, x, z, roof, front) {
  const { part } = city;
  const { trim, color, feature } = site;
  const top = roof + SURFACE_GAP.roof;
  const fascia = front + 0.44;
  switch (feature) {
    case 'tower':
      part('box', color, x + 7.4, top + 2, z - 1, 4.4, 4.1, 4.4);
      part('roof', trim, x + 7.4, top + 4.9, z - 1, 5.2, 1.8, 5.2);
      addWindow(part, x + 7.4, top + 2.65, z + 1.24, 1.7, 1.5);
      break;
    case 'cross':
      part('box', trim, x - 3.9, top + 0.95, z - 1.2, 8.1, 1.96, 5.6);
      part('box', glass, x - 3.9, top + 1.08, z + 1.65, 7.55, 1.1, 0.18);
      part('box', cream, x - 3.9, top + 2.02, z - 1.2, 8.4, 0.2, 5.86);
      part('box', trim, x + 7.5, top + 1.55, z, 3.8, 3.18, 1.15);
      part('box', white, x + 7.5, top + 1.55, z + 0.61, 0.78, 2.45, 0.12);
      part('box', white, x + 7.5, top + 1.55, z + 0.61, 2.45, 0.78, 0.1);
      break;
    case 'shield':
      part('box', trim, x, top + 1.05, z, 11, 2.16, 4.2);
      city.sign('★', trim, x, top + 1.06, z + 2.13, 2, 1.6, 256, 192);
      for (const side of [-1, 1]) part('box', 0x439dff, x + side * 4.6, top + 2.35, z, 1.2, 0.36, 0.7);
      break;
    case 'crane':
      part('box', 0xb47144, x - 7.8, top + 4, z - 2.5, 0.65, 8.1, 0.65);
      part('box', 0xeaa74a, x - 3.6, top + 8.15, z - 2.5, 13.1, 0.5, 0.68);
      part('box', 0x755a4a, x + 2, top + 6.2, z - 2.5, 0.07, 3.8, 0.07);
      part('box', trim, x + 2, top + 4.2, z - 2.5, 0.53, 0.48, 0.38);
      for (const dx of [-1.1, 4.3, 9.7]) {
        for (const dz of [-4, 3.85]) {
          part('box', 0xb4a491, x + dx, top + 1.15, z + dz, 0.36, 2.38, 0.36);
          part('box', 0xa56d50, x + dx, top + 2.3, z + dz, 0.56, 0.17, 0.59);
        }
        part('box', 0x8d7563, x + dx, top + 2.43, z - 0.08, 0.28, 0.25, 8.27);
      }
      for (const dz of [-4, 3.85]) part('box', 0x8d7563, x + 4.3, top + 2.58, z + dz, 11.2, 0.25, 0.31);
      part('box', 0xc8b79d, x + 6.86, top + 2.77, z - 0.08, 5.8, 0.19, 8.24);
      break;
    case 'sawtooth':
      for (const offset of [-6.1, 0, 6.1]) {
        part('shed', trim, x + offset, top - 0.045, z, 5.68, 2.15, 10.85);
        part('box', 0x8ca8ac, x + offset + 2.859, top + 1.23, z, 0.055, 1.16, 8.93);
        for (const mullion of [-3.25, -1.09, 1.09, 3.25]) {
          part('box', cream, x + offset + 2.897, top + 1.23, z + mullion, 0.055, 1.12, 0.10);
        }
        part('box', 0xaeab95, x + offset + 2.825, top + 2.088, z, 0.195, 0.12, 11.04);
      }
      break;
    case 'awning':
      for (let i = 0; i < 9; i++) {
        part('box', i % 2 ? cream : trim, x - 4.8 + i * 1.2, 4.65, fascia + 0.7, 1.2, 0.26, 2.25);
      }
      break;
    case 'envelope':
      part('box', trim, x + 7, top + 1.26, z, 4.1, 2.58, 1.4);
      city.sign('✉', trim, x + 7, top + 1.32, z + 0.74, 3.7, 2.2, 256, 160);
      break;
    case 'clock':
      addSolarPanels(part, x - 6.2, roof, z + 1.5, 3);
      part('box', color, x, top + 1.42, z, 4.6, 2.9, 4.6);
      part('roof', trim, x, top + 3.55, z, 5.3, 1.55, 5.3);
      part('round', cream, x, top + 1.52, z + 2.36, 1.8, 0.2, 1.8, { pitch: Math.PI / 2 });
      part('box', trim, x, top + 1.72, z + 2.48, 0.1, 0.52, 0.055);
      part('box', trim, x + 0.17, top + 1.5, z + 2.5, 0.43, 0.1, 0.055);
      break;
    case 'paw': {
      part('box', trim, x + 6, top + 1.35, z, 4.8, 2.74, 1.2);
      part('crown', white, x + 6, top + 1.1, z + 0.67, 1.28, 0.8, 0.18);
      for (const offset of [-0.75, -0.27, 0.27, 0.75]) {
        part('crown', white, x + 6 + offset, top + 1.92 - Math.abs(offset) * 0.29, z + 0.67, 0.36, 0.47, 0.18);
      }
      break;
    }
    case 'tanks':
      addSolarPanels(part, x - 4.7, roof, z - 4.35, 3);
      for (const offset of [-5, 0, 5]) {
        part('round', trim, x + offset, top + 1.02, z, 3.2, 2.1, 3.2);
        for (const y of [0.39, 1.57]) part('round', 0xacb5aa, x + offset, top + y, z, 3.26, 0.088, 3.26);
        part('round', cream, x + offset, top + 2.09, z, 3.29, 0.16, 3.29);
        part('round', slateMetal, x + offset, top + 2.22, z, 0.65, 0.25, 0.65);
        part('box', slateMetal, x + offset, top + 0.59, z + 1.91, 0.18, 1.09, 0.18);
      }
      part('box', slateMetal, x, top + 0.95, z + 2.02, 10.43, 0.19, 0.19);
      break;
    case 'portico':
      part('box', cream, x + 6.15, 4.54, front + 1.18, 10.39, 0.32, 2.8);
      part('gable', trim, x + 6.15, 4.69, front + 1.12, 10.62, 1.37, 3.01);
      for (const offset of [1.52, 5.43, 10.86]) {
        const column = x + offset;
        part('box', 0xc2af90, column, curb + 0.17, front + 2.24, 0.73, 0.34, 0.73);
        part('round', cream, column, curb + 2.19, front + 2.24, 0.53, 4.05, 0.53);
        part('box', cream, column, 4.32, front + 2.24, 0.67, 0.23, 0.67);
        city.collide(column, front + 2.24, 0.73, 0.73, 4.44);
      }
      break;
  }
}

export function addSite(city, site, x, z) {
  const { part, collide, sign } = city;
  const { left, right, front, back, openings } = siteFootprint(site, x, z);
  const { width, depth, height, color, trim } = site;
  const middle = (front + back) / 2;
  const roof = curb + height;
  const wallMid = curb + height / 2;

  const driveEnd = z + 14;
  part('box', paving, x, curb / 2, (back + driveEnd) / 2, width, curb, driveEnd - back);
  collide(x, (back + driveEnd) / 2, width, driveEnd - back, curb);
  part('plane', paving, x, floorPaint, (front + driveEnd) / 2, width, driveEnd - front, 1);
  part('plane', 0x99a29f, x, floorPaint, middle, width, depth, 1);
  for (const bay of openings.slice(0, -1)) {
    for (const edge of [-1, 1]) {
      part('plane', 0xfff2d3, bay.x + edge * (bay.width / 2 - 0.18), floorPaint + SURFACE_GAP.detail,
        front + 2.6, 0.12, 4.3, 1);
    }
  }

  for (const side of [-1, 1]) {
    const edge = x + side * (width - wall) / 2;
    part('box', color, edge, wallMid, middle, wall, height, depth);
    collide(edge, middle, wall, depth, roof);
  }
  part('box', color, x, wallMid, back + wall / 2, width - 2 * wall, height, wall);
  collide(x, back + wall / 2, width - 2 * wall, wall, roof);

  // Piers collide at ground level. Lintels are above the player's full jump height.
  let spanStart = left + wall;
  for (const entry of openings) {
    const edge = entry.x - entry.width / 2;
    const span = edge - spanStart;
    part('box', color, spanStart + span / 2, wallMid, front - wall / 2, span, height, wall);
    collide(spanStart + span / 2, front - wall / 2, span, wall, roof);
    part('box', 0xb8ad98, spanStart + span / 2, curb + 0.21, front + 0.035, span, 0.42, 0.075);
    for (const side of [-1, 1]) {
      part('box', trim, entry.x + side * (entry.width / 2 + 0.063), curb + entry.height / 2, front + 0.071,
        0.126, entry.height, 0.15);
    }
    part('box', color, entry.x, curb + (height + entry.height) / 2, front - wall / 2,
      entry.width, height - entry.height, wall);
    part('box', trim, entry.x, curb + entry.height + 0.13, front + 0.08, entry.width + 0.09, 0.24, 0.2);
    spanStart = entry.x + entry.width / 2;
  }
  const endSpan = right - wall - spanStart;
  part('box', color, spanStart + endSpan / 2, wallMid, front - wall / 2, endSpan, height, wall);
  collide(spanStart + endSpan / 2, front - wall / 2, endSpan, wall, roof);
  part('box', 0xb8ad98, spanStart + endSpan / 2, curb + 0.21, front + 0.035, endSpan, 0.42, 0.075);

  part('box', trim, x, roof + 0.24, middle, width + 0.7, 0.48, depth + 0.62);
  part('box', cream, x, roof + 0.5, middle, width - 0.9, 0.12, depth - 0.9);
  part('box', trim, x, roof - 1.08, front + 0.15, width, 1.75, 0.3);
  sign(site.name, trim, x, roof - 1.03, front + 0.32, 10.4, 1.65);

  for (const side of [-1, 1]) {
    addWindow(part, x + side * (width / 2 - 2.3), roof - 1.1, front + 0.32, 2.15, 0.96);
    for (const offset of [-depth * 0.26, depth * 0.26]) {
      part('box', trim, x + side * (width / 2 + 0.035), roof - 1.6, middle + offset, 0.09, 1.24, depth * 0.33);
      part('box', glass, x + side * (width / 2 + 0.091), roof - 1.6, middle + offset, 0.04, 1.01, depth * 0.3);
    }
  }
  if (site.feature === 'crane') {
    // Staged building materials sit between the loading bays and the pedestrian path.
    for (let layer = 0; layer < 3; layer++) {
      const y = curb + 0.16 + layer * 0.27;
      for (const side of [-1, 1]) {
        part('box', layer % 2 ? 0xa36443 : 0xc58b59, x + 3.5 + side * 0.52, y, front + 5.5, 0.92, 0.22, 2.7);
      }
    }
    collide(x + 3.5, front + 5.5, 1.96, 2.7, curb + 0.81);
  }
  const top = site.upperStory ? addUpperStory(city, site, x, middle, roof + 0.56) : roof + 0.56;
  landmark(city, site, x, middle, top, front);
  if (site.feature === 'shield') {
    for (const offset of [-3.7, 0.4, 4.5]) {
      addWindow(part, x + offset, 2.75, front + 0.045, 2.75, 2.1);
      part('box', trim, x + offset, 1.61, front + 0.13, 3.06, 0.13, 0.3);
    }
    const doorX = openings.at(-1).x;
    addEntryCanopy(part, doorX, front, trim);
    sign('34  •  LOBBY', trim, doorX, 3.49, front + 1.67, 2.15, 0.24, 384, 62);
  }
  if (site.feature === 'cross') {
    const doorX = openings.at(-1).x;
    addEntryCanopy(part, doorX, front, trim);
    sign('PATIENT ENTRANCE', trim, doorX, 3.47, front + 1.67, 2.11, 0.22, 384, 62);
    for (const offset of [2.65, 5.98]) {
      addWindow(part, x + offset, curb + 1.9, front + 0.034, 2.64, 1.9);
      part('box', trim, x + offset, curb + 2.87, front + 0.11, 2.84, 0.13, 0.24);
    }
  }
  if (site.feature === 'portico') {
    for (const offset of [0.1, 4.8]) addWindow(part, x + offset, curb + 2.08, front + 0.039, 2.58, 2.55);
  }
  if (site.feature === 'portico') addPlanter(city, right + 0.43, front + 1.9, { color: 0xb2a58d });
  if (site.feature === 'clock') {
    addSignboard(city, 'SCHOOL NOTICE', x + 4.85, front + 6.3,
      { base: curb, width: 2.1, color: 0x995b52 });
    for (const offset of [-4.25, 0, 4.25]) {
      addWindow(part, x + offset, 2.87, front + 0.05, 2.92, 1.88);
      part('box', trim, x + offset, 1.82, front + 0.113, 3.13, 0.13, 0.26);
    }
    const fenceX = left - 0.9;
    const center = front + 2.15;
    for (const y of [0.32, 0.68]) part('box', 0xe8c5a2, fenceX, y, center, 0.11, 0.1, 9.1);
    for (let i = -4; i <= 4; i++) part('box', cream, fenceX, 0.47, center + i * 1.02, 0.18, 0.94, 0.16);
    collide(fenceX, center, 0.18, 9.1, 0.94);
  }
  if (site.feature === 'tower') {
    const rackX = right + 0.58;
    part('box', 0x893e37, rackX, 0.79, front + 1.26, 0.3, 1.55, 1.38);
    for (const offset of [-0.33, 0.33]) {
      part('tire', 0xe5b255, rackX + 0.19, 0.87, front + 1.26 + offset, 0.59, 0.59, 0.53,
        { yaw: Math.PI / 2 });
      part('box', cream, rackX + 0.21, 0.86, front + 1.26 + offset, 0.11, 0.09, 0.46);
    }
    collide(rackX + 0.08, front + 1.26, 0.46, 1.38, 1.57);
  }
}

function addEntryCanopy(part, x, z, color) {
  part('box', color, x, 3.47, z + 0.82, 3.16, 0.23, 1.66);
  part('box', cream, x, 3.61, z + 0.78, 2.99, 0.08, 1.47);
  for (const offset of [-1.25, 1.25]) {
    part('box', color, x + offset, 3.27, z + 0.27, 0.15, 0.35, 0.52);
  }
}

function addUpperStory({ part }, site, x, z, base) {
  const width = site.width - 2.4;
  const depth = site.depth - 1.9;
  const height = 3.55;
  const face = z + depth / 2;
  const top = base + height;
  const color = site.feature === 'tower' ? 0xf1aa81 : 0xb3c8e0;

  part('box', color, x, base + height / 2, z, width, height, depth);
  part('box', site.trim, x, base + 0.25, face + 0.07, width + 0.25, 0.28, 0.17);
  if (site.feature === 'tower') {
    for (const column of [-8.95, -5.38, -1.8, 1.8, 5.38, 8.95]) {
      part('box', 0xcf785b, x + column, base + 1.9, face + 0.034, 0.77, 2.81, 0.1);
      for (let row = 0; row < 6; row++) {
        part('box', row % 2 ? 0xe1916a : 0xe3a07b, x + column, base + 0.76 + row * 0.46,
          face + 0.093, 0.74, 0.12, 0.028, { cutoff: 62 });
      }
    }
  }
  for (const offset of [-7.1, -3.6, 0, 3.6, 7.1]) {
    addWindow(part, x + offset, base + 1.93, face + 0.04, 2.4, 1.62);
    part('box', site.trim, x + offset, base + 1.08, face + 0.13, 2.72, 0.14, 0.29);
  }
  for (const side of [-1, 1]) {
    for (const offset of [-3.2, 3.2]) {
      part('box', cream, x + side * (width / 2 + 0.033), base + 1.93, z + offset, 0.09, 1.71, 2.65);
      part('box', glass, x + side * (width / 2 + 0.091), base + 1.93, z + offset, 0.043, 1.48, 2.39);
    }
  }
  part('box', site.trim, x, top + 0.13, z, width + 0.55, 0.29, depth + 0.6);
  part('box', cream, x, top + 0.29, z, width - 0.43, 0.14, depth - 0.43);
  return top + 0.36;
}
