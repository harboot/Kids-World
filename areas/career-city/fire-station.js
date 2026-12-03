import { EYE_HEIGHT } from '../../core/player.js';
import { siteFootprint, sites, worldPoint } from './layout.js';
import { curb } from './streets.js';

const red = 0xc75643, warm = 0xf0c79c, plaster = 0xf1deba, dark = 0x42565d, glass = 0x779ca4;
const deck = 3.32;
const room = { left: 4.3, right: 11.5, front: 3.22, back: -11.3 };
const landing = -5.1;
const stair = { left: 9.22, right: 11.02, steps: 17, run: 0.34 };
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
  const roof = curb + site.height;
  for (const edge of [left + 0.21, garageRight - 0.21]) wall(red, edge, middle, 0.42, front - back, roof);
  wall(red, (left + garageRight) / 2, back + 0.2, garageRight - left - 0.8, 0.4, roof);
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
    sign('BAY 0' + (index + 1), 0x793d34, bay.x, 3.74, back + 0.46, 2.35, 0.37);
    cursor = end;
  }
  wall(red, (cursor + garageRight - 0.42) / 2, front - 0.22, garageRight - 0.42 - cursor, 0.44, roof);
  floor(0x753b33, left - 0.31, garageRight + 0.26, back - 0.32, front + 0.31, roof + 0.28, 0.29);
  floor(plaster, left - 0.22, garageRight + 0.17, back - 0.23, front + 0.25, roof + 0.38, 0.09);
  sign('FIRE STATION', 0xa34336, (left + garageRight) / 2, roof - 0.6, front + 0.055, 8.3, 0.72);
  for (const x of [-8.12, -2.4]) part('box', 0xffeac6, x, 4.86, -4.81, 2.45, 0.08, 0.34);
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

  const annexTop = 6.52;
  const centerX = (room.left + room.right) / 2;
  const annexWidth = room.right - room.left;
  for (const side of [room.left + 0.17, room.right - 0.17]) {
    // The raised side windows use opaque blue glass with bright trim.
    wall(warm, side, (room.front + room.back) / 2, 0.34, room.front - room.back, annexTop);
    for (const z of [-7.8, -2.95]) {
      const face = side < centerX ? -1 : 1;
      part('box', plaster, side + face * 0.177, 4.77, z, 0.12, 1.42, 2.05);
      part('box', glass, side + face * 0.258, 4.77, z, 0.06, 1.22, 1.84);
    }
  }
  wall(warm, centerX, room.back + 0.17, annexWidth - 0.68, 0.34, annexTop);
  const doorLeft = 6.37, doorRight = 8.83;
  wall(red, (room.left + 0.34 + doorLeft) / 2, room.front - 0.17, doorLeft - room.left - 0.34, 0.34, annexTop);
  wall(red, (room.right - 0.34 + doorRight) / 2, room.front - 0.17, room.right - 0.34 - doorRight, 0.34, annexTop);
  wall(red, (doorLeft + doorRight) / 2, room.front - 0.17, doorRight - doorLeft, 0.34, annexTop, 2.54, false);
  sign('CREW HOUSE', 0x7f4339, centerX, 3.02, room.front + 0.055, 4.28, 0.51);
  part('box', dark, centerX - 0.32, 2.63, room.front + 0.39, 3.23, 0.16, 0.88);
  part('box', plaster, centerX, 4.75, room.front + 0.033, 4.29, 1.54, 0.10);
  part('box', glass, centerX, 4.75, room.front + 0.102, 4.02, 1.29, 0.061);
  for (const x of [centerX - 0.66, centerX + 0.66]) part('box', plaster, x, 4.75, room.front + 0.14, 0.075, 1.37, 0.05);
  floor(red, room.left - 0.23, room.right + 0.23, room.back - 0.23, room.front + 0.21, annexTop + 0.19, 0.2);
  part('gable', 0x91493b, centerX, annexTop + 0.18, (room.front + room.back) / 2, annexWidth + 0.38, 1.52, room.front - room.back + 0.63);

  const l = room.left + 0.34, r = room.right - 0.34, b = room.back + 0.34;
  floor(plaster, l, r, b, opening.back, deck, 0.2);
  floor(plaster, l, opening.left, opening.back, opening.front, deck, 0.2);
  floor(plaster, opening.right, r, opening.back, opening.front, deck, 0.2);
  floor(plaster, l, r, opening.front, landing, deck, 0.2);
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
    { x: (l + stair.left) / 2, z: landing - 0.04, w: stair.left - l, d: 0.12 },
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
  sign('FIRE POLE', 0x864739, pole.x, deck + 1.69, opening.back - 0.17, 2.15, 0.34);
  // Dispatch counter downstairs and a small crew bench and noticeboard upstairs.
  wall(dark, 5.25, -3.12, 1.07, 1.65, 1.05);
  part('box', plaster, 5.26, 1.09, -3.14, 1.23, 0.12, 1.79);
  part('box', glass, 5.24, 1.38, -3.55, 0.72, 0.45, 0.135);
  sign('DISPATCH', 0x7f4339, 5.29, 2.05, -3.73, 1.36, 0.32);
  const bench = { x: 9.49, z: -10.33, w: 2.09, d: 0.72 };
  part('box', dark, bench.x, deck + 0.29, bench.z, bench.w, 0.58, bench.d);
  part('box', 0xcd7961, 9.49, deck + 0.61, -10.51, 2.09, 0.19, 0.44);
  sign('CREW BRIEFING', 0x864739, 9.47, deck + 1.55, b + 0.02, 2.28, 0.35);

  return { l, r, b, blockers: [...guards, bench] };
}

export function fireStationTraversal(context, lot, { l, r, b, blockers }) {
  const { camera, reducedMotion = () => false } = context;
  const local = (x, z) => [x - lot.x, z - lot.z];
  const underDeck = (u, v) => near(u, l, r) && near(v, b, landing) &&
    !(near(u, opening.left, opening.right) && near(v, opening.back, opening.front));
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
