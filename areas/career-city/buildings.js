import { SURFACE_GAP } from '../../core/geometry.js';
import { curb } from './streets.js';

const wall = 0.45;
const doorWidth = 2.2;
const glass = 0x5696ad;
const cream = 0xffebca;
const paving = 0xaeb5b4;
const gardenBed = 0x668557;
const floorPaint = curb + 2 * SURFACE_GAP.detail;
const white = 0xfff2dc;

export function siteFootprint(site, x, z) {
  const front = z - 3.8 + site.depth / 2;
  const back = front - site.depth;
  const left = x - site.width / 2;
  const right = x + site.width / 2;
  const bayWidth = 5.1;
  const openings = Array.from({ length: site.bays }, (_, index) => ({
    x: left + 1 + bayWidth / 2 + index * (bayWidth + 0.85),
    width: bayWidth,
    height: 4.1,
  }));
  openings.push({ x: right - 2.25, width: doorWidth, height: 2.85 });
  return { left, right, front, back, openings };
}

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
      break;
    case 'sawtooth':
      for (const offset of [-6, 0, 6]) {
        part('gable', trim, x + offset, top - 0.06, z, 5.8, 2.1, 10, { yaw: Math.PI / 2 });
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
      for (const offset of [-5, 0, 5]) {
        part('round', trim, x + offset, top + 1.02, z, 3.2, 2.1, 3.2);
        part('round', cream, x + offset, top + 1.67, z, 3.28, 0.2, 3.28);
      }
      break;
    case 'portico':
      part('gable', trim, x, top - 0.08, front - 1.05, 13.3, 2.7, 2.3);
      part('box', cream, x, 4.92, fascia + 0.52, 8.5, 0.22, 1.58);
      for (const offset of [-3.3, -0.6, 2.1]) {
        part('round', cream, x + offset, curb + 2.4, fascia + 0.62, 0.68, 4.8, 0.68);
        city.collide(x + offset, fascia + 0.62, 0.66, 0.66, 4.8 + curb);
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

  part('plane', paving, x, floorPaint, (front + z + 14) / 2, width, z + 14 - front, 1);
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
    part('box', color, entry.x, curb + (height + entry.height) / 2, front - wall / 2,
      entry.width, height - entry.height, wall);
    part('box', trim, entry.x, curb + entry.height + 0.13, front + 0.08, entry.width + 0.09, 0.24, 0.2);
    spanStart = entry.x + entry.width / 2;
  }
  const endSpan = right - wall - spanStart;
  part('box', color, spanStart + endSpan / 2, wallMid, front - wall / 2, endSpan, height, wall);
  collide(spanStart + endSpan / 2, front - wall / 2, endSpan, wall, roof);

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
  landmark(city, site, x, middle, roof + 0.56, front);
}

export function addInfill(city, kind, x, z, variant) {
  const { part, collide } = city;
  const colors = [0xffbe86, 0xf38d8c, 0x9cb9dd, 0xf5d283, 0xb0c58b, 0xb9a9d6];
  const roofs = [0xa65362, 0x436e80, 0x7a596e, 0x427c7b];
  const offsets = kind === 'houses' ? [-6, 6] : [0];

  for (const [index, offset] of offsets.entries()) {
    const number = variant + index;
    const width = kind === 'houses' ? 9 : 22;
    const depth = kind === 'houses' ? 10.5 : 15;
    const floors = { houses: 1, shops: 1, apartments: 3, offices: 4 }[kind];
    const height = 3.4 * floors + (kind === 'shops' ? 1.5 : 0.25);
    const body = kind === 'offices' ? 0x769caf : colors[number % colors.length];
    const trim = roofs[number % roofs.length];
    const cx = x + offset;
    const cz = z - 2.4;
    const front = cz + depth / 2;
    const top = curb + height;

    part('plane', 0xe5d9bf, cx, floorPaint, (front + z + 11.5) / 2, kind === 'houses' ? 2.4 : width,
      z + 11.5 - front, 1);
    part('box', body, cx, curb + height / 2, cz, width, height, depth);
    collide(cx, cz, width, depth, top);
    if (kind === 'houses') part('gable', trim, cx, top - 0.05, cz, width + 0.65, 2.8, depth + 0.65);
    else part('box', trim, cx, top + 0.2, cz, width + 0.35, 0.4, depth + 0.35);

    const doorX = cx + (kind === 'houses' ? -1.8 : 0);
    part('box', trim, doorX, curb + 1.15, front + 0.08, 1.6, 2.3, 0.16);
    part('box', 0xffd28b, doorX + 0.48, curb + 1.04, front + 0.185, 0.1, 0.15, 0.08);
    for (let floor = 0; floor < floors; floor++) {
      for (const side of [-1, 1]) {
        if (kind === 'houses' && side < 0) continue;
        addWindow(part, cx + side * width * 0.235, curb + 1.8 + 3.4 * floor,
          front + 0.04, kind === 'houses' ? 2.1 : 5.5, floor === 0 && kind === 'shops' ? 2.35 : 1.52);
      }
      if (floor > 0) {
        for (const side of [-1, 1]) {
          part('box', glass, cx + side * (width / 2 + 0.055), curb + 1.8 + 3.4 * floor, cz,
            0.14, 1.5, depth * 0.72);
        }
      }
    }
    if (kind === 'shops') {
      city.sign(variant % 2 ? 'BOOKS  •  TOYS' : 'MARKET  •  BAKERY', trim, cx, top - 0.66, front + 0.21, width - 1, 1.16);
      for (let strip = 0; strip < 12; strip++) {
        part('box', strip % 2 ? cream : trim, cx + (strip - 5.5) * 1.73, 3.27, front + 0.58, 1.73, 0.2, 1.55);
      }
    }
    if (kind === 'houses') {
      part('box', trim, cx + 2.6, top + 1.07, cz - 2.8, 0.7, 1.92, 0.75);
      for (const side of [-1, 1]) {
        part('crown', gardenBed, cx + side * 3.2, curb + 0.42, z + 5.1, 1.6, 0.86, 0.96, { cutoff: 62 });
      }
    }
  }
}
