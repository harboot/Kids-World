const oak = 0x644434;
const timber = 0xa57045;
const brass = 0xdab16c;
const wicker = 0xb88752;
const fruitColors = [0xc9483b, 0xa8ba55, 0xec9739];

export function dressShopfront(kit, shop, kind, width, front, accent) {
  const { group, part, box, solid } = kit;
  const bakery = kind === 'bakery';
  for (const side of [-1, 1]) {
    lantern(kit, shop, side * 1.18, front);
    const x = side * width * 0.32;
    const z = front + 0.67;
    const name = bakery ? (side < 0 ? 'Pastry stand' : 'Bread display') : (side < 0 ? 'Fruit crate stand' : 'Fruit basket stand');
    const display = group(name, x, 0, z, 0, shop);
    for (const dx of [-0.62, 0.62]) {
      for (const dz of [-0.30, 0.30]) box(display, oak, dx, 0.39, dz, 0.13, 0.78, 0.13);
    }
    box(display, timber, 0, 0.79, 0, 1.57, 0.11, 0.83);
    box(display, accent, 0, 0.67, 0.35, 1.35, 0.11, 0.075);
    box(display, timber, 0, 0.33, 0, 1.26, 0.094, 0.50);
    solid(shop, 1.57, 0.83, bakery && side < 0 ? 1.52 : 1.24, x, z);
    if (bakery) {
      if (side < 0) pastryStand(kit, display);
      else breadStand(kit, display);
    } else {
      fruitStand(kit, display, side);
    }
  }

  const emblem = group(bakery ? 'Bakery loaf emblem' : 'Fruit Shop pear emblem', 0, 4.84, front + 0.14, 0, shop);
  part(emblem, 'drum', oak, 0, 0, 0, 0.49, 0.15, 0.49, { rotation: [Math.PI / 2, 0, 0] });
  part(emblem, 'drum', accent, 0, 0, 0.079, 0.425, 0.055, 0.425, { rotation: [Math.PI / 2, 0, 0] });
  if (bakery) {
    bread(kit, emblem, 0, 0, 0.155, 1, 0.27);
  } else {
    fruit(kit, emblem, 1, 0, -0.065, 0.18, 0.194);
  }
}

function lantern({ box, part }, shop, x, front) {
  const z = front + 0.27;
  box(shop, oak, x, 2.41, front + 0.14, 0.13, 0.08, 0.35);
  box(shop, oak, x, 2.37, z, 0.08, 0.11, 0.08);
  box(shop, 0xffc478, x, 2.20, z, 0.16, 0.25, 0.16);
  for (const y of [2.065, 2.338]) box(shop, oak, x, y, z, 0.21, 0.046, 0.21);
  for (const dx of [-0.085, 0.085]) {
    for (const dz of [-0.085, 0.085]) box(shop, oak, x + dx, 2.2, z + dz, 0.025, 0.25, 0.025);
  }
  part(shop, 'cone', brass, x, 2.39, z, 0.13, 0.12, 0.13);
}

export function bread({ part }, node, x, y, z, scale, roll = 0) {
  const rotation = [0, 0, roll];
  part(node, 'rock', 0xd5974b, x, y, z, 0.27 * scale, 0.125 * scale, 0.145 * scale, { rotation });
  for (const offset of [-0.12, 0, 0.12]) {
    part(node, 'rock', 0xf0c079, x + offset * scale, y + offset * Math.sin(roll) * scale,
      z + 0.117 * scale, 0.019 * scale, 0.062 * scale, 0.031 * scale,
      { rotation: [0, 0, roll + 0.34] });
  }
}

function breadStand(kit, display) {
  const { part } = kit;
  part(display, 'bowl', wicker, -0.29, 0.942, 0.02, 0.38, 0.197, 0.31);
  for (let i = 0; i < 5; i++) {
    const x = -0.53 + i * 0.118;
    bread(kit, display, x, 1.10 + (i % 2) * 0.05, 0.01, 0.86, 1.25 + i * 0.115);
  }
  part(display, 'drum', timber, 0.43, 0.870, 0.08, 0.26, 0.065, 0.25);
  bread(kit, display, 0.43, 1.012, 0.08, 0.90);
}

function pastryStand({ box, part }, display) {
  box(display, oak, 0, 0.88, -0.028, 1.37, 0.08, 0.62);
  box(display, timber, 0, 1.20, -0.13, 1.33, 0.08, 0.38);
  for (const x of [-0.65, 0.65]) box(display, oak, x, 1.03, -0.18, 0.084, 0.36, 0.32);
  for (const x of [-0.43, 0, 0.43]) {
    part(display, 'barrel', 0xd59b55, x, 0.97, 0.16, 0.135, 0.105, 0.13);
    part(display, 'drum', 0xb74343, x, 1.026, 0.16, 0.10, 0.041, 0.096);
    part(display, 'ring', 0xe7ae66, x, 1.289, -0.10, 0.12, 0.12, 0.31,
      { rotation: [Math.PI / 2, 0, 0] });
  }
}

export function fruit({ part, box }, node, index, x, y, z, scale) {
  const pear = index === 1;
  part(node, 'rock', fruitColors[index], x, y, z, scale, scale * (pear ? 1.06 : 0.96), scale);
  if (pear) part(node, 'rock', fruitColors[index], x, y + scale * 0.64, z, scale * 0.63, scale * 0.85, scale * 0.65);
  box(node, oak, x, y + scale * (pear ? 1.4 : 0.93), z, scale * 0.17, scale * 0.35, scale * 0.18);
  part(node, 'rock', 0x5e7740, x + scale * 0.40, y + scale * (pear ? 1.42 : 0.95), z,
    scale * 0.38, scale * 0.12, scale * 0.17, { rotation: [0, 0, 0.25] });
}

function fruitStand(kit, display, side) {
  const { box, part } = kit;
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 0.47;
    if (side < 0) {
      box(display, timber, x, 0.87, 0, 0.43, 0.061, 0.59);
      for (const z of [-0.28, 0.28]) {
        box(display, wicker, x, 0.963, z, 0.43, 0.13, 0.052);
        box(display, oak, x, 0.982, z * 1.093, 0.415, 0.022, 0.012);
      }
      for (const dx of [-0.19, 0.19]) box(display, timber, x + dx, 0.963, 0, 0.053, 0.13, 0.50);
    } else {
      part(display, 'bowl', wicker, x, 0.937, 0, 0.21, 0.18, 0.285);
      part(display, 'ring', oak, x, 1.027, 0, 0.205, 0.273, 0.20, { rotation: [Math.PI / 2, 0, 0] });
    }
    for (const [dx, dz] of [[-0.10, -0.135], [0.10, -0.06], [-0.08, 0.11], [0.09, 0.16]]) {
      fruit(kit, display, i, x + dx, 1.018 + Math.abs(dz) * 0.20, dz, 0.097);
    }
    if (side > 0) fruit(kit, display, i, x + 0.02, 1.13, 0.02, 0.097);
  }
}
