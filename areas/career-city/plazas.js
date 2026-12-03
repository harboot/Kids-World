import { marketSquare, meadow } from './layout.js';
import { addBench, addCrate } from './props.js';
import { addTree } from './streets.js';

export function addPublicSpaces(city) {
  addMarketSquare(city, marketSquare.x, marketSquare.z);
  addMeadow(city, meadow.x, meadow.z);
}

function addMarketSquare({ part, sign, collide }, x, z) {
  part('round', 0xe4b392, x, 0.058, z, 28, 0.052, 17, { yaw: 0.12 });
  part('plane', 0xf0cfa1, x, 0.096, z, 20, 2.4, 1, { yaw: 0.12 });

  const stalls = [
    [-8, -3.5, 0.18, 0xd86463, 'FRUIT'],
    [-1.5, -4.1, -0.12, 0x43a293, 'FLOWERS'],
    [6.9, -3, -0.28, 0x7466b3, 'CRAFTS'],
    [-6.9, 4.2, Math.PI + 0.15, 0xf0a54c, 'JUICE'],
    [5, 4.1, Math.PI - 0.22, 0x588dc0, 'SNACKS'],
  ];
  const ivory = 0xffe7bd;
  for (const [index, [dx, dz, yaw, color, label]] of stalls.entries()) {
    const at = (localX, localZ) => [
      x + dx + localX * Math.cos(yaw) + localZ * Math.sin(yaw),
      z + dz - localX * Math.sin(yaw) + localZ * Math.cos(yaw),
    ];
    function piece(tint, localX, y, localZ, width, height, depth) {
      const [px, pz] = at(localX, localZ);
      part('box', tint, px, y, pz, width, height, depth, { yaw });
    }
    piece(color, 0, 0.55, 0, 3.85, 0.95, 1.85);
    piece(ivory, 0, 1.07, 0, 4.02, 0.14, 1.98);
    piece(0xa7664c, 0, 1.85, -0.83, 3.68, 1.52, 0.15);
    for (const side of [-1, 1]) {
      piece(0x81594d, side * 1.82, 1.93, 0.69, 0.11, 1.7, 0.12);
    }
    for (let strip = 0; strip < 7; strip++) {
      piece(strip % 2 ? ivory : color, (strip - 3) * 0.62, 2.83, 0.18, 0.62, 0.21, 2.62);
    }
    const [labelX, labelZ] = at(0, 1.53);
    sign(label, color, labelX, 2.84, labelZ, 2.56, 0.36, 384, 64, yaw);
    function displayPart(shape, tint, localX, y, localZ, width, height, depth, options) {
      const [px, pz] = at(localX, localZ);
      part(shape, tint, px, y, pz, width, height, depth, { ...options, yaw });
    }
    for (const offset of [-0.95, 0.95]) {
      addCrate(displayPart, offset, 1.14, 0.25, 1.37, 0.83);
      for (let item = 0; item < 3; item++) {
        const itemX = offset + (item - 1) * 0.32;
        if (label === 'FLOWERS') {
          displayPart('pole', 0x648f52, itemX, 1.5, 0.25, 0.043, 0.31, 0.043, { cutoff: 55 });
          displayPart('crown', item % 2 ? 0xeab057 : 0xeb82a5, itemX, 1.65, 0.25, 0.28, 0.22, 0.28, { cutoff: 55 });
        } else {
          const colors = label === 'FRUIT' ? [0xe65a47, 0xf4bf55, 0x8bae59] : [0xe5af6c, 0x62a49b, 0xbd82a8];
          displayPart(label === 'FRUIT' ? 'crown' : 'box', colors[(index + item) % 3], itemX,
            1.53, 0.25, 0.25, 0.24, 0.27, { cutoff: 55 });
        }
      }
    }
    const [priceX, priceZ] = at(1.31, 1);
    const priceLabel = ['FRUIT $2', 'STEMS $3', 'CRAFTS $4', 'JUICE $2', 'SNACKS $2'][index];
    piece(0x3f6764, 1.31, 1.29, 0.95, 0.86, 0.27, 0.09);
    sign(priceLabel, 0x3f6764, priceX, 1.29, priceZ, 0.78, 0.19, 256, 64, yaw);
    const cos = Math.abs(Math.cos(yaw));
    const sin = Math.abs(Math.sin(yaw));
    collide(x + dx, z + dz, 4.12 * cos + 2.05 * sin, 2.05 * cos + 4.12 * sin, 2.9);
  }

  const tableX = x - 10.8, tableZ = z - 1.0;
  part('box', 0xc49261, tableX, 0.89, tableZ, 1.13, 0.15, 3.3);
  for (const side of [-1, 1]) {
    part('box', 0x815d46, tableX + side * 0.88, 0.48, tableZ, 0.38, 0.14, 3.3);
    for (const end of [-1, 1]) {
      part('box', 0x496363, tableX + side * 0.38, 0.47, tableZ + end * 1.11, 0.14, 0.84, 0.18);
      part('box', 0x496363, tableX + side * 0.88, 0.24, tableZ + end * 1.11, 0.12, 0.45, 0.18);
    }
  }
  collide(tableX, tableZ, 2.14, 3.3, 0.97);
}

function addMeadow(city, x, z) {
  const { part, collide } = city;
  part('round', 0x9cc46b, x, 0.012, z, 32, 0.038, 23, { yaw: 0.1 });
  part('round', 0xa7ce76, x - 4.8, 0.032, z - 1.5, 19, 0.028, 16, { yaw: -0.2 });

  // Keep the middle of the lawn open. Water, benches and flower beds sit at its edge.
  const pondX = x + 8.5;
  part('round', 0xc8bf9a, pondX, 0.082, z + 1.2, 10.6, 0.15, 6.8, { yaw: 0.42 });
  part('round', 0x66c2cf, pondX, 0.159, z + 1.2, 9.75, 0.055, 5.99, { yaw: 0.42 });
  const groves = [[-12.1, -7.7, 4.7], [-4.2, -9.3, 5], [5.2, -9, 4.6], [13.3, -5.7, 4.2],
    [12.8, 6.4, 4.5], [4.2, 9.2, 4.6], [-5.7, 8.4, 4.6], [-11.8, 5.5, 5.2]];
  for (const [index, [dx, dz, size]] of groves.entries()) addTree(city, x + dx, z + dz, size, index, 0.04,'meadow',['pine','maple','cherry','oak'][index%4]);
  for (const [dx, dz] of [[-8, -6.4], [1, 7.6], [5.8, -4.2]]) {
    part('box', 0x8f664b, x + dx, 0.55, z + dz, 2.5, 0.17, 0.74);
    part('box', 0x9e6f50, x + dx, 0.85, z + dz + 0.29, 2.5, 0.52, 0.12);
    for (const end of [-1, 1]) {
      part('box', 0x375a50, x + dx + end * 0.94, 0.28, z + dz, 0.16, 0.49, 0.65);
    }
    collide(x + dx, z + dz, 2.5, 0.74, 1.11);
  }
  addBench(city, x + 5.9, z + 7.6);
  addBench(city, x - 9, z + 2.6);
  for (const [dx, dz] of [[-11, -4.7], [2.5, -6.7], [4.2, 5.7], [7.3, -7.4], [-7.8, 7.6]]) {
    part('round', 0x72865c, x + dx, 0.077, z + dz, 4.3, 0.1, 1.7, { yaw: dx * 0.1 });
    for (let i = 0; i < 8; i++) {
      part('crown', [0xf5c45d, 0xed8aae, 0x9f91ca][i % 3], x + dx + (i - 3.5) * 0.43,
        0.31, z + dz + 0.25 * Math.sin(i * 2.3), 0.34, 0.38, 0.34, { cutoff: 56 });
    }
  }
}
