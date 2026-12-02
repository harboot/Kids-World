import { addBench, addPlanter, addSignboard } from './props.js';

const cream = 0xf2dfb4;
const slate = 0x455b63;
const teal = 0x3d7775;
const gold = 0xdfb069;
const greenery = [0x729853, 0x8ba95a, 0x629566];

export function addPocketSpaces(localCity) {
  addLearningGarden(localCity({ x: -33.5, z: -56.9, yaw: 0 }));
  addParkingPlaza(localCity({ x: 82.8, z: -56.3, yaw: Math.PI / 2 }));
  addCycleStop(localCity({ x: 62.7, z: 6.25, yaw: Math.PI / 2 }));
  addRecyclingPoint(localCity({ x: 4.1, z: 74.2, yaw: 0 }));
}

function paving(part, color, x, z, width, depth) {
  part('plane', color, x, 0.078, z, width, depth, 1);
}

function planterBed({ part, collide }, x, z, variant) {
  part('box', 0xb57550, x, 0.27, z, 3.16, 0.42, 1.37);
  part('box', 0x7d5e4b, x, 0.48, z, 2.87, 0.06, 1.13);
  for (let i = 0; i < 5; i++) {
    const plantX = x + (i - 2) * 0.53;
    part('crown', greenery[(variant + i) % greenery.length], plantX, 0.69, z,
      0.47, 0.38 + ((variant + i) % 2) * 0.18, 0.59, { yaw: i * 0.63 });
    if (variant !== 1) {
      part('crown', variant ? 0xe7ad64 : 0xe688a3, plantX + 0.08, 0.91, z - 0.074,
        0.23, 0.2, 0.23, { cutoff: 55 });
    }
  }
  collide(x, z, 3.16, 1.37, 0.51);
}

function addLearningGarden(city) {
  const { part, collide, sign } = city;
  paving(part, 0xdfc599, 0, 0, 15.6, 8.55);
  paving(part, 0xe6cfa2, -11.25, 0, 6.9, 1.95);
  part('plane', 0xf0d5a1, -1.4, 0.101, 0, 12.4, 1.7, 1);

  for (const [index, x] of [-5.45, -1.77, 1.91].entries()) {
    planterBed(city, x, -2.33, index);
    planterBed(city, x, 2.33, (index + 1) % 3);
  }
  addSignboard(city, 'SCHOOL GARDEN', -5.9, 3.61, { color: 0xa96b54, width: 2.4 });
  addBench(city, 3.26, 3.18);

  const mastX = 5.66;
  part('box', cream, mastX, 0.16, -1.91, 1.17, 0.2, 1.28);
  part('pole', slate, mastX, 1.39, -1.91, 0.155, 2.73, 0.155);
  part('box', cream, mastX, 1.59, -1.91, 0.68, 0.68, 0.72);
  part('roof', teal, mastX, 2.03, -1.91, 0.86, 0.24, 0.89);
  for (const y of [1.4, 1.55, 1.7]) part('box', slate, mastX, y, -1.536, 0.54, 0.05, 0.036);
  part('box', teal, mastX, 2.76, -1.91, 0.91, 0.083, 0.089);
  for (const dx of [-0.42, 0.42]) {
    part('round', slate, mastX + dx, 2.82, -1.91, 0.26, 0.13, 0.26);
  }
  addSignboard(city, 'WEATHER STATION', mastX, 3.55, { color: teal, width: 2.03 });
  sign('WEATHER', teal, mastX, 1.81, -1.526, 0.56, 0.12, 192, 56);
  collide(mastX, -1.91, 1.17, 1.28, 2.9);
}

function addParkingPlaza(city) {
  const { part, collide } = city;
  paving(part, 0xd7c8aa, 0, 0, 13.4, 10.05);
  paving(part, 0xddceb0, 0, 6.645, 3.0, 3.24);
  for (const x of [-3.4, 3.4]) {
    for (const z of [-3.42, 1.44]) {
      part('box', 0xa58e74, x, 0.18, z, 0.51, 0.25, 0.51);
      part('box', teal, x, 1.57, z, 0.19, 2.62, 0.19);
      collide(x, z, 0.51, 0.51, 2.91);
    }
  }
  for (const z of [-3.48, 1.52]) part('box', teal, 0, 2.97, z, 7.39, 0.23, 0.2);
  for (let i = -3; i <= 3; i++) {
    part('box', i % 2 ? 0xb18060 : 0xd1a77d, i * 1.02, 3.11, -0.99, 0.75, 0.18, 5.65);
  }
  addBench(city, 0, -3.15);
  addPlanter(city, -5.18, 2.85, { color: 0xb69c7d });
  addPlanter(city, 5.19, -2.35, { color: 0xb69c7d });
  addSignboard(city, 'PARKING PLAZA', 4.65, 3.66, { color: teal, width: 2.31 });
  for (const x of [-4.72, 4.72]) {
    part('plane', cream, x, 0.103, 0, 0.11, 6.35, 1);
  }
}

function addCycleStop(city) {
  const { part, collide } = city;
  paving(part, 0xd9c7a3, 0, 0, 6.45, 10.3);
  paving(part, 0xe4d2ae, 1.25, 7.375, 2, 4.45);
  part('plane', 0x65998c, -0.71, 0.101, -0.28, 3.98, 8.0, 1);
  for (const z of [-2.89, -1.45, 0, 1.45, 2.89]) {
    part('plane', cream, -0.69, 0.121, z, 3.66, 0.085, 1);
    part('box', teal, -1.46, 0.56, z + 0.43, 0.093, 0.97, 0.093);
    part('box', teal, -0.37, 0.56, z + 0.43, 0.093, 0.97, 0.093);
    part('box', teal, -0.91, 1.06, z + 0.43, 1.18, 0.093, 0.093);
    collide(-0.91, z + 0.43, 1.18, 0.13, 1.11);
  }
  addSignboard(city, 'CYCLE STOP', 2.57, 3.47, { color: teal, width: 1.74 });
  const x = 2.17, z = -2.75;
  part('box', slate, x, 0.15, z, 0.56, 0.14, 0.42);
  part('pole', slate, x, 0.76, z, 0.12, 1.23, 0.12);
  part('box', gold, x, 1.39, z, 0.53, 0.1, 0.11);
  part('box', slate, x + 0.155, 0.56, z + 0.1, 0.051, 0.88, 0.05, { roll: -0.23 });
  part('box', slate, x + 0.043, 0.98, z + 0.1, 0.25, 0.049, 0.05, { roll: -0.24 });
  collide(x, z, 0.56, 0.42, 1.44);
}

function addRecyclingPoint(city) {
  const { part, collide, sign } = city;
  paving(part, 0xbcbcab, 0, 0, 7.6, 13);
  paving(part, 0xcac7ad, 0, 9.16, 2.48, 5.32);
  part('plane', 0x9baaa0, 0, 0.104, -2.25, 6.65, 6.4, 1);
  for (const side of [-1, 1]) {
    for (const z of [-4.39, 0.82]) {
      part('box', teal, side * 2.98, 1.48, z, 0.15, 2.86, 0.15);
      collide(side * 2.98, z, 0.15, 0.15, 2.91);
    }
  }
  part('box', teal, 0, 2.96, -1.79, 6.49, 0.2, 5.71);
  part('box', 0x8fa99b, 0, 3.09, -1.79, 6.19, 0.09, 5.42);
  part('box', slate, 0, 2.51, 1.045, 4.39, 0.58, 0.12);
  sign('RECYCLE HERE', slate, 0, 2.51, 1.123, 4.16, 0.42, 512, 96);

  for (const [i, [label, color]] of [['PAPER', 0x597da8], ['GLASS', 0x579465], ['CANS', 0xcc9a58]].entries()) {
    const x = (i - 1) * 1.62;
    part('box', color, x, 0.76, -2.39, 1.27, 1.38, 1.34);
    part('box', color, x, 1.46, -2.39, 1.35, 0.14, 1.48);
    part('box', slate, x, 1.09, -1.707, 0.72, 0.135, 0.032);
    sign(label, color, x, 0.78, -1.693, 0.81, 0.17, 256, 80);
    for (const side of [-1, 1]) part('pole', slate, x + side * 0.44, 0.14, -2.82, 0.27, 0.11, 0.27, { pitch: Math.PI / 2 });
    collide(x, -2.39, 1.35, 1.48, 1.53);
  }
  for (const [x, z] of [[-2.56, 4.12], [2.58, 4.12]]) {
    part('pole', gold, x, 0.49, z, 0.16, 0.85, 0.16);
    part('pole', cream, x, 0.78, z, 0.17, 0.11, 0.17);
    collide(x, z, 0.17, 0.17, 0.92);
  }
}
