import { SURFACE_GAP } from '../../core/geometry.js';
import { bread, fruit } from './shop-displays.js';

const oak = 0x624333;
const timber = 0xb18253;
const linen = 0xd9bb86;
const iron = 0x51433a;
const copper = 0xc17d4b;

export function decorateShopInteriors(kit, { bakery, fruit: market }) {
  decorateBakery(kit, bakery);
  decorateMarket(kit, market);
}

function decorateBakery(kit, shop) {
  const { box, part, group, beam, solid, sign } = kit;
  const hearth = group('Bakery brick hearth surround', 0, 0, -4.96, 0, shop);
  box(hearth, 0x987153, 0, 1.32, -0.045, 3.67, 2.62, 0.23);
  for (let row = 0; row < 9; row++) {
    const stagger = row % 2;
    for (let i = -4 - stagger; i <= 4; i++) {
      const x = (i + stagger * 0.5) * 0.39;
      const left = Math.max(-1.78, x - 0.185);
      const right = Math.min(1.78, x + 0.185);
      box(hearth, [0xb58259, 0xa87351, 0xbf8c62][(i + 5 + row * 2) % 3], (left + right) / 2,
        0.22 + row * 0.275, 0.088, right - left, 0.251, 0.11);
    }
  }
  box(hearth, oak, 0, 2.66, 0.135, 3.83, 0.16, 0.38);
  for (const [x, y, size] of [[-1.32, 1.93, 0.31], [-0.89, 2.30, 0.23], [1.36, 2.20, 0.28]]) {
    const rotation = [Math.PI / 2, 0, 0];
    box(hearth, iron, x, y + size + 0.10, 0.218, 0.072, 0.31, 0.059);
    part(hearth, 'drum', copper, x, y, 0.246, size, 0.12, size, { rotation });
    part(hearth, 'drum', 0x9a5d40, x, y, 0.317, size * 0.81, 0.042, size * 0.81, { rotation });
  }

  const rack = group('Bakery cooling rack', 2.43, 0, -0.98, -Math.PI / 2, shop);
  shelving(kit, rack);
  solid(shop, 0.71, 2.38, 2.39, 2.43, -0.98);
  for (const y of [0.38, 0.95, 1.53]) {
    box(rack, 0x8e6747, 0, y + 0.085, 0.03, 1.84, 0.056, 0.49);
    for (const x of [-0.60, 0, 0.60]) bread(kit, rack, x, y + 0.212, 0.05, 0.86);
  }
  for (const x of [-0.73, -0.33, 0.10, 0.55]) {
    part(rack, 'bowl', copper, x, 2.22, -0.01, 0.155, 0.22, 0.14);
    part(rack, 'drum', linen, x, 2.339, -0.01, 0.156, 0.043, 0.145);
  }

  const supplies = group('Bakery flour sacks and firewood', 0, 0, 0, 0, shop);
  for (const [x, z, size] of [[-2.38, -4.27, 0.32], [-1.82, -4.55, 0.28], [-2.41, -3.80, 0.24]]) {
    part(supplies, 'rock', linen, x, size * 0.85, z, size, size * 1.34, size * 0.86,
      { rotation: [0.12, x, 0.19] });
    part(supplies, 'barrel', 0xb39060, x, size * 1.93, z, size * 0.27, size * 0.29, size * 0.25);
  }
  solid(shop, 1.14, 1.27, 0.75, -2.20, -4.17);
  for (const [i, x] of [1.76, 2.02, 2.28, 2.54, 1.91, 2.17, 2.43].entries()) {
    const y = i < 4 ? 0.14 : 0.36;
    part(supplies, 'barrel', oak, x, y, -4.52, 0.133, 0.70, 0.133, { rotation: [Math.PI / 2, 0, 0] });
    part(supplies, 'drum', timber, x, y, -4.165, 0.112, 0.028, 0.112, { rotation: [Math.PI / 2, 0, 0] });
  }
  solid(shop, 1.12, 0.74, 0.49, 2.15, -4.52);

  sign(shop, 'Flour • Honey • Seeds', -2.56, 2.18, 1.35, 1.63, 0.28, { yaw: Math.PI / 2, background: '#793d34' });
  for (const [z, angle] of [[0.54, 0.15], [1.18, -0.12], [1.73, 0.22]]) {
    const utensil = group('Hanging baking paddle', -2.63, 1.59, z, Math.PI / 2, shop);
    beam(utensil, oak, [0, 0.34, 0], [angle, -0.10, 0], 0.084);
    part(utensil, 'rock', timber, angle, -0.20, 0.013, 0.129, 0.23, 0.043,
      { rotation: [0, 0, angle] });
  }
  ceilingLantern(kit, shop, 0, -1.9);
}

function decorateMarket(kit, shop) {
  const { box, part, group, solid, sign } = kit;
  for (const side of [-1, 1]) {
    const x = side * 2.29;
    const rack = group(side === -1 ? 'Fruit Shop produce rack' : 'Fruit Shop pantry rack', x, 0,
      0.05, -side * Math.PI / 2, shop);
    shelving(kit, rack);
    solid(shop, 0.71, 2.38, 2.39, x, 0.05);
    for (const [row, y] of [0.38, 0.95, 1.53].entries()) {
      for (const [column, cx] of [-0.64, 0, 0.64].entries()) {
        if (side === 1 && row === 2) {
          const glaze = [0xc28351, 0x799173, 0xada05d][column];
          for (const dx of [-0.13, 0.13]) {
            part(rack, 'barrel', glaze, cx + dx, y + 0.235, 0.02, 0.107, 0.33, 0.108);
            part(rack, 'drum', linen, cx + dx, y + 0.409, 0.02, 0.113, 0.039, 0.111);
          }
        } else {
          produceCrate(kit, rack, cx, y, (row + column) % 3);
        }
      }
    }
    for (const cx of [-0.58, 0, 0.58]) {
      part(rack, 'bowl', 0xba8b54, cx, 2.22, -0.035, 0.208, 0.221, 0.193);
      part(rack, 'ring', oak, cx, 2.341, -0.035, 0.198, 0.187, 0.19, { rotation: [Math.PI / 2, 0, 0] });
    }
  }

  sign(shop, 'Orchard Harvest', 0, 2.49, -4.54, 2.19, 0.37, { background: '#385943' });
  for (const [i, x] of [-1.34, 0, 1.34].entries()) {
    part(shop, 'drum', 0x8f663f, x, 1.87, -4.53, 0.28, 0.13, 0.28, { rotation: [Math.PI / 2, 0, 0] });
    fruit(kit, shop, i, x, 1.82, -4.39, 0.17);
  }
  marketBunting(kit, shop);
  ceilingLantern(kit, shop, 0, 1.64);

  const runner = group('Fruit Shop woven runner', 0, 0, 0.22, 0, shop);
  box(runner, 0xa46948, 0, 0.036, 0, 1.18, 0.025, 4.68);
  for (const side of [-1, 1]) {
    box(runner, 0xd6a569, side * 0.495, 0.054, 0, 0.083, 0.025, 4.51);
    for (const z of [-2.05, -1.82, 1.82, 2.05]) {
      box(runner, 0xc18f58, side * 0.21, 0.054, z, 0.415, 0.025, 0.081);
    }
  }
  for (const z of [-1.25, -0.63, 0, 0.63, 1.25]) {
    part(runner, 'gem', 0xd0a56d, 0, 0.063, z, 0.205, 0.023, 0.18);
  }
}

function shelving({ box }, rack) {
  for (const x of [-1.10, 1.10]) {
    for (const z of [-0.25, 0.25]) box(rack, oak, x, 1.155, z, 0.106, 2.31, 0.099);
  }
  for (const y of [0.38, 0.95, 1.53, 2.05]) {
    box(rack, timber, 0, y, 0, 2.28, 0.084, 0.608);
    box(rack, oak, 0, y - 0.071, 0.262, 2.09, 0.10, 0.074);
  }
  box(rack, oak, 0, 1.18, -0.30, 2.09, 2.18, 0.067);
}

function produceCrate(kit, rack, x, y, index) {
  const { box } = kit;
  box(rack, oak, x, y + 0.075, 0, 0.56, 0.069, 0.50);
  for (const side of [-1, 1]) {
    box(rack, timber, x, y + 0.146, side * 0.23, 0.56, 0.121, 0.057);
    box(rack, 0xa36f45, x + side * 0.255, y + 0.153, 0, 0.061, 0.132, 0.403);
  }
  for (const [dx, dz] of [[-0.14, -0.10], [0.12, -0.11], [-0.13, 0.09], [0.12, 0.11], [0, 0]]) {
    fruit(kit, rack, index, x + dx, y + 0.184 + (dx === 0 ? 0.042 : 0), dz, 0.09);
  }
}

function marketBunting({ group, beam, box, part }, shop) {
  const flags = group('Fruit Shop harvest pennants', 0, 0, -2.43, 0, shop);
  const colors = [0xc45e49, 0xf0b860, 0x78975c, 0xed9a51];
  const height = x => 3.25 + 0.21 * (x / 2.69) ** 2;
  for (const side of [-1, 1]) {
    box(flags, oak, side * 2.655, height(2.69), 0, 0.14, 0.14, 0.13);
  }
  for (let i = 0; i < 8; i++) {
    const left = (i - 4) * 0.6725;
    const right = left + 0.6725;
    const x = (left + right) / 2;
    beam(flags, oak, [left, height(left), 0], [right, height(right), 0], 0.036);
    part(flags, 'gable', colors[i % 4], x, height(x) - 0.014, 0, 0.37, 0.34, 0.045,
      { rotation: [0, 0, Math.PI] });
  }
}

function ceilingLantern({ group, box, part }, shop, x, z) {
  const lamp = group('Shop interior lantern', x, 0, z, 0, shop);
  box(lamp, iron, 0, 3.68, 0, 0.064, 0.68, 0.064);
  part(lamp, 'cone', copper, 0, 3.35, 0, 0.205, 0.20, 0.205);
  box(lamp, 0xffca78, 0, 3.10, 0, 0.215, 0.28, 0.215);
  for (const y of [2.93, 3.256]) box(lamp, iron, 0, y, 0, 0.28, 0.044, 0.28);
  const corner = 0.1075 + SURFACE_GAP.detail;
  for (const dx of [-corner, corner]) {
    for (const dz of [-corner, corner]) box(lamp, iron, dx, 3.095, dz, 0.033, 0.32, 0.033);
  }
}
