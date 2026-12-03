import { addCart, addCrate, addSignboard } from './props.js';

const dark = 0x344559;
const teal = 0x39a99f;
const cream = 0xffe7bc;
const pink = 0xe878a2;

export function addShopDisplay(city, display, roof, front, width) {
  if (display === 'garden') {
    addGardenDisplay(city, front);
    return;
  }
  if (display === 'bicycle') {
    addBicycle(city.part, 0, roof + 0.23, front - 2.5, 1.36, teal);
    for (const x of [-2.64, 2.64]) {
      city.part('box', dark, x, roof + 0.1, front - 2.5, 0.95, 0.2, 1.05);
    }
    for (const [index, x] of [-width / 2 + 1.6, width / 2 - 1.6].entries()) {
      addBicycle(city.part, x, 0.147, front + 2.45, 0.52, index ? 0xee8b57 : teal);
      city.collide(x, front + 2.45, 3.28, 0.55, 1.48);
    }
    const { part, collide } = city;
    for (const side of [-1, 1]) {
      part('plane', 0xceaf85, side * (width / 2 - 1.6), 0.169, front + 2.45, 3.48, 1.15, 1);
    }
    part('pole', dark, 5.16, 0.77, front + 1.03, 0.12, 1.23, 0.12);
    part('box', teal, 5.16, 1.39, front + 1.03, 0.49, 0.09, 0.11);
    part('box', dark, 5.16, 0.2, front + 1.03, 0.58, 0.1, 0.31);
    collide(5.16, front + 1.03, 0.57, 0.31, 1.43);
    part('box', teal, -2.75, 1.34, front + 0.28, 2.1, 0.17, 0.46);
    for (const [i, shade] of [0xe7bb52, 0xda684c, 0x90c486].entries()) {
      part('crown', shade, -3.43 + i * 0.64, 1.63, front + 0.29, 0.46, 0.49, 0.38);
    }
    return;
  }

  const { part } = city;
  const z = front - 2.15;
  const center = roof + 2.42;
  part('box', 0x8c5473, 0, roof + 0.16, z, 3.72, 0.34, 1.78);
  part('donut', 0xe1a758, 0, center, z, 2.42, 2.42, 1.83);
  part('donut', pink, 0, center, z + 0.29, 2.36, 2.36, 1.27);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 15; i++) {
      const angle = (i + 0.18 * (i % 3)) * 2 * Math.PI / 15;
      const radius = 1.62 + (i % 2) * 0.21;
      const color = [cream, 0xaae3bc, 0xe8ec85, 0xae7bd0][i % 4];
      part('box', color, Math.cos(angle) * radius, center + Math.sin(angle) * radius,
        z + side * (side > 0 ? 0.675 : 0.552), 0.29, 0.1, 0.11, { roll: angle + 0.53 * (i % 4) });
    }
  }
  for (const x of [-3.42, 3.42]) addCafeTable(city, x, front + 3.05, 0.146, pink);
  addSignboard(city, 'DONUT MENU', 4.45, front + 1.35, { base: 0.146, width: 1.36, color: 0xa65381 });
  part('box', cream, -2.55, 1.38, front + 0.28, 2.45, 0.17, 0.46);
  for (let i = 0; i < 5; i++) {
    part('donut', i % 2 ? pink : 0xe5b45d, -3.44 + i * 0.43, 1.53, front + 0.31, 0.14, 0.14, 0.15,
      { pitch: Math.PI / 2, cutoff: 55 });
  }
}

function addGardenDisplay(city, front) {
  const { part, collide } = city;
  for (const side of [-1, 1]) {
    const x = side * 3.8;
    part('box', 0x9b714e, x, 0.59, front + 0.82, 2.28, 0.11, 0.82);
    part('box', 0x9b714e, x, 1.06, front + 0.82, 2.28, 0.11, 0.82);
    for (const offset of [-1.05, 1.05]) {
      part('box', 0x805940, x + offset, 0.65, front + 0.82, 0.1, 1.23, 0.76);
    }
    addCrate(part, x, 0.65, front + 0.82, 1.75, 0.65);
    for (const offset of [-0.63, 0, 0.63]) {
      part('pole', 0xc47a54, x + offset, 1.22, front + 0.82, 0.34, 0.23, 0.34);
      part('crown', offset ? 0x81aa5c : 0xa5bf59, x + offset, 1.49, front + 0.82, 0.37, 0.47, 0.37);
    }
    collide(x, front + 0.82, 2.28, 0.82, 1.29);
  }
  addCart(city, 5.48, front + 2.3);
}

export function addBicycle(part, x, base, z, scale, color) {
  const beam = ([x1, y1], [x2, y2], shade, thickness, dz = 0) => {
    part('box', shade, x + (x1 + x2) * scale / 2, base + (y1 + y2) * scale / 2, z + dz * scale,
      Math.hypot(x2 - x1, y2 - y1) * scale, thickness * scale, thickness * scale,
      { roll: Math.atan2(y2 - y1, x2 - x1) });
  };
  for (const wheel of [-1.94, 1.94]) {
    part('tire', dark, x + wheel * scale, base + 1.08 * scale, z, 2.16 * scale, 2.16 * scale, 1.48 * scale);
    part('tire', cream, x + wheel * scale, base + 1.08 * scale, z + 0.057 * scale,
      1.84 * scale, 1.84 * scale, 0.72 * scale);
    for (const [dx, dy] of [[0.9, 0], [0.45, 0.78], [-0.45, 0.78]]) {
      beam([wheel - dx, 1.08 - dy], [wheel + dx, 1.08 + dy], 0xb7c6c8, 0.065);
    }
  }
  const rear = [-1.94, 1.08], crank = [-0.17, 1.04], seat = [-0.91, 2.37], head = [1.17, 2.47], front = [1.94, 1.08];
  for (const [a, b] of [[rear, seat], [rear, crank], [seat, crank], [seat, head], [head, crank], [head, front]]) {
    beam(a, b, color, 0.18, 0.08);
  }
  beam(seat, [-1.08, 2.72], dark, 0.12);
  beam([-1.47, 2.72], [-0.68, 2.72], dark, 0.17);
  beam(head, [0.96, 2.97], dark, 0.12);
  beam([0.95, 2.97], [1.57, 2.97], dark, 0.14);
  part('round', dark, x - 0.17 * scale, base + 1.04 * scale, z + 0.14 * scale,
    0.43 * scale, 0.15 * scale, 0.43 * scale, { pitch: Math.PI / 2 });
}

export function addCafeTable({ part, collide }, x, z, base, color) {
  part('pole', dark, x, base + 1.02, z, 0.105, 2.04, 0.105);
  part('round', cream, x, base + 0.72, z, 1.45, 0.11, 1.45);
  part('roof', color, x, base + 2.15, z, 2.2, 0.54, 2.2, { yaw: Math.PI / 4 });
  for (const side of [-1, 1]) {
    part('round', dark, x + side * 0.99, base + 0.24, z, 0.17, 0.44, 0.17);
    part('round', color, x + side * 0.99, base + 0.48, z, 0.49, 0.1, 0.49);
    collide(x + side * 0.99, z, 0.47, 0.47, base + 0.53);
  }
  collide(x, z, 1.37, 1.37, base + 0.78,
    (px, pz, radius) => Math.hypot(px - x, pz - z) < 0.685 + radius);
}
