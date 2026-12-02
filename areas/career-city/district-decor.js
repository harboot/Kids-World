import { SURFACE_GAP } from '../../core/geometry.js';
import { addHangingBasket } from './landscape-details.js';
import { marketSquare, meadow, park } from './layout.js';
import { curb } from './streets.js';

const teal = 0x32666b;
const mint = 0x76b5a0;
const cream = 0xffedcc;
const gold = 0xeab35d;
const coral = 0xdd866a;
const slate = 0x38556c;
const pennantColors = [coral, gold, mint, 0x7f94c2, 0xd38bb1];

export function addDistrictDecor(city, localCity) {
  addParkGateway(city, park.x, park.z + 14.1);
  for (const [x, z, yaw, name, color] of [
    [-52.2, -79, Math.PI, 'School Quarter', 0xac684d],
    [20.4, -25.35, 0, 'Civic Row', slate],
    [55.4, -10.65, Math.PI, 'East Shops', teal],
    [88.9, 61.4, Math.PI, 'Meadow', 0x648d59],
  ]) {
    addDistrictMarker(localCity({ x, z, yaw }), name, color);
  }
  addMarketBunting(city, marketSquare.x, marketSquare.z);
  city.board(82, 2.47, -1.526, 6.7, 2.44, 512, 192, paintBikeMural, Math.PI);
  city.board(-21.026, 2.47, 47, 6.75, 2.44, 512, 192, paintDonutMural, -Math.PI / 2);
  addGardenArt(city);
}

function addParkGateway({ part, collide, sign }, x, z) {
  const plaqueY = 4.39;
  for (const side of [-1, 1]) {
    const postX = x + side * 3.28;
    part('box', 0xaf9273, postX, 0.35, z, 0.77, 0.7, 0.73);
    part('box', teal, postX, 2.41, z, 0.41, 3.5, 0.42);
    part('box', gold, postX, 3.87, z, 0.51, 0.17, 0.52);
    part('box', teal, postX, 4.55, z, 0.52, 0.72, 0.53);
    part('roof', gold, postX, 4.98, z, 0.66, 0.25, 0.67);
    collide(postX, z, 0.77, 0.73, 4.82);
    addHangingBasket(part, postX, 3.98, z, -side);
  }
  part('box', teal, x, plaqueY, z, 6.67, 0.8, 0.46);
  part('box', cream, x, plaqueY + 0.45, z, 6.94, 0.12, 0.62);
  part('box', gold, x, plaqueY - 0.45, z, 6.94, 0.10, 0.6);
  for (const side of [-1, 1]) {
    const yaw = side > 0 ? 0 : Math.PI;
    sign('CAREER CITY', teal, x, plaqueY, z + side * (0.23 + SURFACE_GAP.trim), 5.21, 0.61, 512, 88, yaw);
    for (const offset of [-2.89, 2.89]) {
      part('round', gold, x + offset, plaqueY, z + side * 0.245, 0.34, 0.08, 0.34, { pitch: Math.PI / 2 });
    }
  }
}

function addDistrictMarker({ part, collide, sign }, name, color) {
  part('box', 0xd9caab, 0, 0.13, 0, 1.19, 0.26, 0.71);
  part('box', color, 0, 1.04, 0, 0.72, 1.91, 0.46);
  part('box', cream, 0, 2.07, 0, 0.89, 0.16, 0.59);
  part('box', color, 0, 2.46, 0, 1.89, 0.55, 0.34);
  sign(name, color, 0, 2.46, 0.19, 1.76, 0.43, 384, 96);
  sign(name, color, 0, 2.46, -0.19, 1.76, 0.43, 384, 96, Math.PI);
  for (const offset of [-0.15, 0, 0.15]) {
    part('box', gold, offset, 1.36, 0.244, 0.077, 0.5 - Math.abs(offset), 0.025);
  }
  collide(0, 0, 1.19, 0.71, 2.15);
}

function addMarketBunting({ part, collide }, x, z) {
  const strings = [
    [[-9.6, -6.45], [9.05, 2.9]],
    [[-6.1, 6.55], [8.45, -6.4]],
  ];
  for (const [index, [a, b]] of strings.entries()) {
    for (const [dx, dz] of [a, b]) {
      part('round', teal, x + dx, 0.16, z + dz, 0.43, 0.29, 0.43);
      part('pole', slate, x + dx, 2.21, z + dz, 0.124, 4.22, 0.124);
      part('round', gold, x + dx, 4.31, z + dz, 0.27, 0.16, 0.27);
      collide(x + dx, z + dz, 0.43, 0.43, 4.39);
    }
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    const horizontal = Math.hypot(dx, dz);
    const yaw = Math.atan2(-dz, dx);
    const height = t => 4.21 - 2.33 * t * (1 - t) + index * 0.12;
    const segments = 12;
    for (let i = 0; i < segments; i++) {
      const from = i / segments;
      const to = (i + 1) / segments;
      const middle = (from + to) / 2;
      const y0 = height(from);
      const y1 = height(to);
      const px = x + a[0] + dx * middle;
      const pz = z + a[1] + dz * middle;
      part('box', 0x526271, px, (y0 + y1) / 2, pz, Math.hypot(horizontal / segments, y1 - y0), 0.035, 0.035,
        { yaw, roll: Math.atan2(y1 - y0, horizontal / segments), cutoff: 71 });
      part('roof', pennantColors[(i + index * 2) % pennantColors.length], px, (y0 + y1) / 2 - 0.26, pz, 0.58, 0.48, 0.09,
        { yaw, pitch: Math.PI, cutoff: 71 });
    }
  }
}

function paintBikeMural(ink, width, height) {
  paintMuralBackdrop(ink, width, height, '#2c5d65', '#438c87', '#f5cb77');
  ink.strokeStyle = '#fff0cb';
  ink.lineWidth = 7;
  for (const x of [173, 337]) {
    ink.beginPath();
    ink.arc(x, 124, 39, 0, Math.PI * 2);
    ink.stroke();
  }
  ink.lineJoin = 'round';
  ink.lineCap = 'round';
  ink.strokeStyle = '#f8c970';
  ink.beginPath();
  ink.moveTo(173, 124);
  ink.lineTo(224, 65);
  ink.lineTo(241, 124);
  ink.lineTo(307, 67);
  ink.lineTo(224, 65);
  ink.moveTo(173, 124);
  ink.lineTo(241, 124);
  ink.moveTo(337, 124);
  ink.lineTo(305, 55);
  ink.lineTo(325, 47);
  ink.moveTo(215, 57);
  ink.lineTo(237, 57);
  ink.stroke();
}

function paintDonutMural(ink, width, height) {
  paintMuralBackdrop(ink, width, height, '#a84b69', '#d97792', '#f6c16e');
  ink.lineWidth = 31;
  ink.strokeStyle = '#f4bf75';
  ink.beginPath();
  ink.arc(256, 99, 48, 0, Math.PI * 2);
  ink.stroke();
  ink.lineWidth = 21;
  ink.strokeStyle = '#f29cb8';
  ink.beginPath();
  ink.arc(256, 95, 46, 0, Math.PI * 2);
  ink.stroke();
  const sprinkles = ['#fff0c8', '#72c7aa', '#914e8d'];
  for (let i = 0; i < 15; i++) {
    const angle = i * Math.PI * 2 / 15;
    ink.save();
    ink.translate(256 + Math.cos(angle) * 46, 95 + Math.sin(angle) * 46);
    ink.rotate(angle * 1.5);
    ink.fillStyle = sprinkles[i % sprinkles.length];
    ink.fillRect(-5, -2, 10, 4);
    ink.restore();
  }
}

function paintMuralBackdrop(ink, width, height, border, field, accent) {
  ink.fillStyle = border;
  ink.fillRect(0, 0, width, height);
  ink.fillStyle = field;
  ink.fillRect(8, 8, width - 16, height - 16);
  ink.fillStyle = accent;
  for (const [x, offset] of [[25, 0], [width - 103, 14]]) {
    for (let row = 0; row < 4; row++) {
      ink.beginPath();
      ink.moveTo(x, 32 + offset + row * 32);
      ink.lineTo(x + 77, 57 + offset + row * 32);
      ink.lineTo(x + 74, 65 + offset + row * 32);
      ink.lineTo(x, 40 + offset + row * 32);
      ink.fill();
    }
  }
}

function addGardenArt({ part, collide }) {
  const x = meadow.x + 10.4;
  const z = meadow.z - 5.6;
  part('round', 0xe1c59a, x, 0.14, z, 2.25, 0.28, 2.25);
  part('round', slate, x, 0.42, z, 1.19, 0.37, 1.19);
  part('pole', teal, x, 1.57, z, 0.22, 2.09, 0.22);
  const y = 2.9;
  for (let i = 0; i < 8; i++) {
    const angle = i * Math.PI / 4;
    part('crown', pennantColors[i % pennantColors.length], x + Math.cos(angle) * 0.68,
      y + Math.sin(angle) * 0.68, z, 1.08, 0.55, 0.39, { roll: angle });
  }
  part('round', gold, x, y, z, 0.81, 0.4, 0.81, { pitch: Math.PI / 2 });
  collide(x, z, 2.21, 2.21, 3.88, (px, pz, radius) => Math.hypot(px - x, pz - z) < 1.105 + radius);

  const tileY = curb + SURFACE_GAP.trim + 2 * SURFACE_GAP.detail;
  for (let i = 0; i < 8; i++) {
    const angle = i * Math.PI / 4;
    part('plane', pennantColors[i % pennantColors.length], park.x + 0.77 * Math.cos(angle), tileY,
      park.z + 9.95 + 0.77 * Math.sin(angle), 0.68, 0.31, 1, { yaw: -angle });
  }
  part('plane', gold, park.x, tileY + SURFACE_GAP.detail, park.z + 9.95, 0.56, 0.56, 1, { yaw: Math.PI / 4 });
}
