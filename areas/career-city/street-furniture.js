import { parkingLots } from './layout.js';
import { addBench, addCart, addCrate, addPlanter } from './props.js';
import { addCafeTable } from './shop-displays.js';

const teal = 0x326b72;
const cream = 0xffedcb;
const navy = 0x2c414c;
const carColors = [0xd85450, 0x48a59d, 0xf2bc52, 0x607fcb, 0xd67c55, 0xebead7];

export function addStreetscape(city, localCity) {
  for (const [index, lot] of parkingLots.entries()) addParking(localCity(lot), lot, index);
  for (const [x, z, yaw] of [[-87, -10, Math.PI], [52.5, 5, -Math.PI / 2], [8, 18, 0]]) {
    addShelter(localCity({ x, z, yaw }));
  }
  addPlayCourt(city, -60, -56);
  addPocketPlaza(city, 32, -61);
  addCommunityGarden(city, -30, 70);
  addDistrictFurniture(city, localCity);
  for (const [x, z] of [[21.1, -28.9], [-17, 22.2], [51.9, 62.5]]) addHydrant(city, x, z);
  for (const [x, z] of [[15.1, 36.5], [-55.2, -28.9]]) addMailbox(city, x, z);
  for (const [x, z] of [[17.5, 17.2], [24.3, 18.6]]) addCafeTable(city, x, z, 0, 0xe9a35b);
  for (const [x, z, yaw, label] of [
    [2.6, 19.15, 0, 'CITY PARK'],
    [47.3, 20.1, Math.PI / 2, 'MARKET STREET'],
  ]) addBanner(localCity({ x, z, yaw }), label);
  addNewspaperStand(localCity({ x: -10.2, z: 38.65, yaw: Math.PI }));

  for (const [x, z, yaw] of [[-55.5, 8, Math.PI / 2], [-12, -2, Math.PI / 2], [57, 65, Math.PI / 2], [73, 23, Math.PI]]) {
    const furniture = localCity({ x, z, yaw });
    addBench(furniture, 0, 0);
    addBin(furniture, -1.85, 0.1);
  }
  for (const [x, z] of [[-55, 13], [-38, 11], [13.2, 10], [14, -4], [53, 57], [54, 65], [72, -7], [85, 21]]) {
    addPlanter(city, x, z);
  }

  addBikeRack(localCity({ x: -13, z: 11, yaw: Math.PI / 2 }));
  addBikeRack(localCity({ x: 69, z: 23, yaw: Math.PI }));
}

function addDistrictFurniture(city, localCity) {
  const schoolSeat = localCity({ x: -50.6, z: -56.4, yaw: Math.PI / 2 });
  addBench(schoolSeat, 0, 0);

  for (const [x, z] of [[26.7, -65], [38.7, -57], [75.2, 12.4], [75.2, 18.3]]) {
    addPlanter(city, x, z, { color: 0xb1a286 });
  }
  addBench(localCity({ x: 74.7, z: 15.4, yaw: Math.PI / 2 }), 0, 0);
  addCart(localCity({ x: -9.9, z: 43.7, yaw: Math.PI }), 0, 0, { parcels: true });

  const { part, collide } = city;
  const x = -1.9, z = 80.5;
  for (const y of [0.25, 0.98]) part('box', navy, x, y, z, 0.71, 0.11, 2.55);
  for (const side of [-1, 1]) part('box', navy, x, 0.59, z + side * 1.23, 0.79, 1.16, 0.12);
  for (const offset of [-0.71, 0, 0.71]) {
    part('tire', 0x343e46, x, 0.59, z + offset, 0.64, 0.64, 1.8, { yaw: Math.PI / 2 });
  }
  collide(x, z, 0.79, 2.58, 1.17);
  for (const offset of [-0.49, 0.49]) {
    addCrate(part, -2.75, 0.12, 79.1 + offset, 0.78, 0.9, 0xa36f4e);
  }
  collide(-2.75, 79.1, 0.78, 1.88, 0.47);
}

function addParking(city, { bays, depth, curbDistance, occupied }, lotIndex) {
  const { part, sign, collide } = city;
  const pitch = 3.02;
  const width = bays * pitch + 1.5;
  const asphalt = 0x566572;
  const marking = 0xece1ba;
  const slotZ = -depth / 2 + 3.35;
  const apronLength = curbDistance - depth / 2;

  part('plane', asphalt, 0, 0.075, 0, width, depth, 1);
  part('plane', asphalt, 0, 0.084, depth / 2 + apronLength / 2, 6.2, apronLength, 1);
  for (let edge = 0; edge <= bays; edge++) {
    const x = (edge - bays / 2) * pitch;
    part('plane', marking, x, 0.095, slotZ, 0.105, 5.65, 1);
  }
  part('plane', marking, 0, 0.102, slotZ - 2.83, bays * pitch, 0.11, 1);
  for (let slot = 0; slot < bays; slot++) {
    const x = (slot + 0.5 - bays / 2) * pitch;
    part('box', 0xd4b478, x, 0.14, slotZ - 2.47, 1.53, 0.13, 0.22);
    if (occupied.includes(slot)) addCar(city, x, slotZ, lotIndex * 4 + slot);
  }

  for (const side of [-1, 1]) {
    part('box', 0xcac2a9, side * (width / 2 + 0.19), 0.112, 0, 0.38, 0.22, depth);
  }
  part('box', 0xcac2a9, 0, 0.111, -depth / 2 - 0.2, width + 0.76, 0.22, 0.4);

  const signX = width / 2 - 0.5;
  const signZ = depth / 2 - 0.8;
  part('pole', navy, signX, 1.24, signZ, 0.13, 2.48, 0.13);
  part('box', 0x245c8c, signX, 2.43, signZ, 0.78, 0.78, 0.12);
  sign('P', 0x245c8c, signX, 2.43, signZ + 0.08, 0.69, 0.69, 128, 128);
  collide(signX, signZ, 0.13, 0.13, 2.82);
  addBin(city, -width / 2 + 0.6, depth / 2 - 0.85);
}

function addCar({ part, collide }, x, z, variant) {
  const van = variant % 4 === 2;
  const color = carColors[variant % carColors.length];
  const length = van ? 4.43 : 3.82;
  const cabinHeight = van ? 0.84 : 0.59;
  const cabinZ = z - (van ? 0.36 : 0.24);
  const width = van ? 1.92 : 1.78;

  part('box', color, x, 0.61, z, width, 0.62, length);
  part('box', color, x, 0.85, z + length * 0.34, width * 0.94, 0.2, length * 0.28);
  part('cabin', 0x4c778c, x, 0.91 + cabinHeight / 2, cabinZ, width * 0.91, cabinHeight, van ? 3.05 : 2.25);
  part('box', color, x, 0.93 + cabinHeight, cabinZ, width * 0.68, 0.1, van ? 2.23 : 1.65);
  for (const side of [-1, 1]) {
    for (const axle of [-1, 1]) {
      const wheelZ = z + axle * length * 0.29;
      part('pole', 0x30383f, x + side * width / 2, 0.35, wheelZ, 0.54, 0.25, 0.54,
        { yaw: Math.PI / 2, pitch: Math.PI / 2 });
      part('pole', 0xbbc5c3, x + side * (width / 2 + 0.13), 0.35, wheelZ, 0.28, 0.035, 0.28,
        { yaw: Math.PI / 2, pitch: Math.PI / 2 });
    }
    part('box', cream, x + side * width * 0.34, 0.73, z + length / 2 + 0.015, 0.31, 0.18, 0.09);
    part('box', 0xa94240, x + side * width * 0.34, 0.73, z - length / 2 - 0.015, 0.28, 0.16, 0.09);
  }
  part('box', navy, x, 0.47, z + length / 2 + 0.02, width * 0.94, 0.12, 0.13);
  part('box', navy, x, 0.47, z - length / 2 - 0.02, width * 0.94, 0.12, 0.13);
  collide(x, z, width + 0.25, length + 0.17, 0.98 + cabinHeight);
}

function addBin({ part, collide }, x, z) {
  part('round', teal, x, 0.46, z, 0.56, 0.87, 0.56);
  part('round', navy, x, 0.9, z, 0.64, 0.12, 0.64);
  part('box', navy, x, 0.75, z + 0.287, 0.24, 0.14, 0.07);
  collide(x, z, 0.54, 0.54, 0.96);
}

function addShelter(city) {
  const { part, sign, collide } = city;
  part('plane', 0xdcd0b2, 0, 0.075, 0.9, 6.1, 3.5, 1);
  part('box', teal, 0, 2.83, 0, 5.4, 0.28, 2.2);
  part('box', cream, 0, 2.99, -0.1, 5.11, 0.13, 1.86);
  part('box', 0x79a3a9, 0, 1.68, -0.9, 4.98, 2.1, 0.12);
  collide(0, -0.9, 4.98, 0.14, 2.73);
  for (const x of [-2.48, 2.48]) {
    for (const z of [-0.9, 0.87]) {
      part('box', navy, x, 1.35, z, 0.15, 2.7, 0.15);
      collide(x, z, 0.16, 0.16, 2.7);
    }
  }
  sign('BUS STOP', teal, 0, 2.83, 1.12, 2.75, 0.24, 448, 50);
  addBench(city, 0, -0.36);
  addBin(city, -3.0, 0.52);
}

function addBikeRack({ part, collide }) {
  for (const x of [-1.3, -0.43, 0.43, 1.3]) {
    for (const z of [-0.42, 0.42]) {
      part('pole', teal, x, 0.43, z, 0.11, 0.86, 0.11);
    }
    part('box', teal, x, 0.84, 0, 0.11, 0.11, 0.92);
  }
  collide(0, 0, 2.71, 0.95, 0.89);
}

function addPlayCourt({ part }, x, z) {
  part('plane', 0xc28d6d, x, 0.08, z, 17.5, 9.5, 1);
  part('plane', 0x669d92, x, 0.095, z, 16.3, 8.3, 1);
  for (const side of [-1, 1]) {
    part('plane', cream, x, 0.115, z + side * 3.8, 15.7, 0.105, 1);
    part('plane', cream, x + side * 7.8, 0.115, z, 0.105, 7.7, 1);
    part('plane', 0x579186, x + side * 6.55, 0.11, z, 2.35, 3.4, 1);
  }
  part('round', cream, x, 0.106, z, 2.5, 0.02, 2.5);
  part('round', 0x669d92, x, 0.128, z, 2.28, 0.02, 2.28);
  part('plane', cream, x, 0.15, z, 0.105, 7.7, 1);
}

function addPocketPlaza(city, x, z) {
  const { part, collide } = city;
  part('plane', 0xe5c89b, x, 0.076, z, 17.5, 10.3, 1);
  part('plane', 0xe5c89b, x, 0.071, z + 7.05, 2.7, 3.8, 1);
  part('round', cream, x, 0.34, z, 4.15, 0.53, 4.15);
  part('round', 0x6bbac5, x, 0.61, z, 3.71, 0.04, 3.71);
  part('round', teal, x, 0.7, z, 0.86, 0.54, 0.86);
  part('crown', 0x85d0d6, x, 1.11, z, 0.29, 0.46, 0.29);
  collide(x, z, 4.04, 4.04, 0.62, (px, pz, radius) => Math.hypot(px - x, pz - z) < 2.02 + radius);
  for (const side of [-1, 1]) {
    addBench(city, x + side * 5.4, z - 2.5);
    addPlanter(city, x + side * 7.1, z + 3.3);
  }
}

function addCommunityGarden({ part, collide }, x, z) {
  part('plane', 0xdfc699, x, 0.078, z, 7.7, 12.2, 1);
  part('plane', 0xdfc699, x, 0.072, z - 9, 2.1, 5.8, 1);
  const colors = [0x77a75c, 0xa3b75e, 0x568d65];
  for (const side of [-1, 1]) {
    const bedX = x + side * 2.34;
    for (const offset of [-3.65, 0, 3.65]) {
      const bedZ = z + offset;
      part('box', 0xb57650, bedX, 0.26, bedZ, 1.9, 0.53, 2.85);
      part('box', 0x7c5946, bedX, 0.53, bedZ, 1.7, 0.09, 2.65);
      for (let i = 0; i < colors.length; i++) {
        part('crown', colors[i], bedX, 0.7 + (i % 2) * 0.06, bedZ + (i - 1) * 0.65,
          0.79, 0.48, 0.73, { yaw: i, cutoff: 55 });
      }
      collide(bedX, bedZ, 1.9, 2.85, 0.58);
    }
  }
}

function addHydrant({ part, collide }, x, z) {
  const red = 0xd65347;
  part('round', red, x, 0.46, z, 0.49, 0.84, 0.49);
  part('round', 0xf3a76d, x, 0.91, z, 0.56, 0.16, 0.56);
  part('box', red, x, 0.52, z, 0.87, 0.23, 0.23);
  for (const side of [-1, 1]) {
    part('pole', cream, x + side * 0.43, 0.52, z, 0.23, 0.13, 0.23,
      { yaw: Math.PI / 2, pitch: Math.PI / 2 });
  }
  collide(x, z, 0.98, 0.5, 0.99);
}

function addMailbox({ part, collide }, x, z) {
  const blue = 0x456cb9;
  part('box', blue, x, 0.77, z, 0.82, 1.13, 0.7);
  part('roof', blue, x, 1.38, z, 0.84, 0.24, 0.73);
  part('box', cream, x, 1.06, z + 0.37, 0.62, 0.22, 0.08);
  part('box', navy, x, 1.06, z + 0.418, 0.43, 0.065, 0.03);
  for (const side of [-1, 1]) {
    part('box', navy, x + side * 0.27, 0.12, z, 0.14, 0.24, 0.61);
  }
  collide(x, z, 0.82, 0.7, 1.5);
}

function addBanner({ part, collide, sign }, label) {
  part('pole', navy, 0, 1.89, 0, 0.15, 3.78, 0.15);
  part('box', teal, 0.83, 3.1, 0, 1.68, 0.64, 0.13);
  part('box', cream, 0.83, 2.73, 0, 1.57, 0.13, 0.12);
  sign(label, teal, 0.83, 3.1, 0.081, 1.56, 0.54, 384, 128);
  collide(0, 0, 0.15, 0.15, 3.78);
}

function addNewspaperStand({ part, collide, sign }) {
  part('box', 0xb86c4d, 0, 0.62, 0, 2.49, 1.22, 1.1);
  part('box', cream, 0, 1.25, 0, 2.65, 0.14, 1.29);
  part('box', 0x9a6251, 0, 1.83, -0.43, 2.44, 1.15, 0.13);
  part('box', teal, 0, 2.45, 0, 2.66, 0.23, 1.45);
  sign('NEWS', teal, 0, 2.45, 0.75, 1.46, 0.2, 320, 64);
  for (const x of [-0.73, 0, 0.73]) {
    part('box', cream, x, 1.36, 0.25, 0.48, 0.09, 0.48);
    part('box', 0xd89a62, x, 1.413, 0.15, 0.35, 0.018, 0.16, { cutoff: 55 });
  }
  collide(0, 0, 2.49, 1.1, 2.57);
}
