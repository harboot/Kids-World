import { SURFACE_GAP } from '../../core/geometry.js';
import { infillLots, marketSquare, meadow, park, parkingLots, roadRoutes, sites, walkingRoutes, workplaceLots } from './layout.js';
import { addTree, curb } from './streets.js';

const parkGreen = 0x2c6770;
const cream = 0xffebca;
const path = 0xeed5a4;

export function addPark(city, x, z) {
  const { part, collide, sign, board } = city;
  const floor = curb + 2 * SURFACE_GAP.detail;
  part('round', 0xa7c87c, x, curb / 2, z, 28, curb, 28);
  collide(x, z, 28, 28, curb, (px, pz, radius) => Math.hypot(px - x, pz - z) < 13.6 + radius);
  part('plane', path, x, floor, z, 6.4, 27, 1);
  for (const side of [-1, 1]) {
    part('plane', path, x + side * 8.35, floor, z, 10.3, 5, 1);
    for (const corner of [-1, 1]) {
      addTree(city, x + side * 8.8, z + corner * 8.4, 4.8, side + corner + 2, curb,'park',corner===side?'cherry':'oak');
      part('box', 0x8f664b, x + side * 6.3, 0.54, z + corner * 3.8, 2.3, 0.15, 0.77);
      part('box', 0x966c50, x + side * 6.3, 0.88, z + corner * 4.13, 2.3, 0.53, 0.15);
      for (const end of [-1, 1]) {
        part('box', parkGreen, x + side * 6.3 + end * 0.84, 0.32, z + corner * 3.8, 0.15, 0.42, 0.61);
      }
      collide(x + side * 6.3, z + corner * 3.8, 2.3, 0.77, 1.15);

      for (let i = 0; i < 5; i++) {
        const bloomX = x + side * (3.9 + i * 0.56);
        const bloomZ = z + corner * (10.4 + (i % 2) * 0.6);
        part('pole', 0x43874d, bloomX, curb + 0.19, bloomZ, 0.1, 0.38, 0.1, { cutoff: 55 });
        part('crown', i % 2 ? 0xf2bb53 : 0xee7392, bloomX, curb + 0.38, bloomZ,
          0.34, 0.32, 0.34, { cutoff: 55 });
      }
    }
  }

  part('round', 0xc38e63, x, curb + 0.31, z, 5.2, 0.62, 5.2);
  part('round', cream, x, curb + 0.65, z, 5.34, 0.15, 5.34);
  part('round', 0x63cbd6, x, curb + 0.731, z, 4.73, 0.03, 4.73);
  part('round', parkGreen, x, curb + 1, z, 0.95, 1.75, 0.95);
  part('round', cream, x, curb + 1.81, z, 1.9, 0.27, 1.9);
  part('crown', 0x77d5e1, x, curb + 2.42, z, 0.51, 1.09, 0.51);
  collide(x, z, 5.28, 5.28, curb + 0.73,
    (px, pz, radius) => Math.hypot(px - x, pz - z) < 2.64 + radius);
  collide(x, z, 0.95, 0.95, curb + 2.1);

  const directoryX = x + 4.7;
  const directoryZ = z + 5;
  for (const side of [-1, 1]) {
    part('box', parkGreen, directoryX + side * 1.67, 1.3, directoryZ, 0.19, 2.35, 0.22);
  }
  part('box', parkGreen, directoryX, 1.95, directoryZ, 3.8, 2.15, 0.22);
  collide(directoryX, directoryZ, 3.8, 0.22, 3.03);
  board(directoryX, 1.95, directoryZ + 0.14, 3.72, 2.08, 1152, 644, paintDirectory);

  const guideX = x + 4.6, guideZ = z - 5.35;
  for (const offset of [-1.54, 1.54]) {
    part('box', parkGreen, guideX + offset, 1.3, guideZ, 0.16, 2.35, 0.19);
  }
  part('box', parkGreen, guideX, 2.04, guideZ, 3.57, 0.87, 0.2);
  sign('← MARKET     BIKE SHOP →', parkGreen, guideX, 2.23, guideZ + 0.12, 3.4, 0.33, 704, 76);
  sign('↓ DONUT SHOP', parkGreen, guideX, 1.87, guideZ + 0.12, 3.4, 0.31, 512, 76);
  collide(guideX, guideZ, 3.57, 0.2, 2.48);

  part('box', parkGreen, x - 6.35, 1.6, z + 5.1, 3.18, 0.82, 0.24);
  for (const dx of [-7.75, -4.95]) part('box', parkGreen, x + dx, 0.85, z + 5.1, 0.17, 1.5, 0.24);
  sign('CITY PARK', parkGreen, x - 6.35, 1.6, z + 5.26, 3.05, 0.75);
  collide(x - 6.35, z + 5.1, 3.18, 0.24, 2.01);
}

function paintDirectory(ink, width, height) {
  ink.fillStyle = '#214652';
  ink.fillRect(0, 0, width, height);
  ink.fillStyle = '#fff3d3';
  ink.font = 'bold 59px sans-serif';
  ink.fillText('Career City', 43, 72);
  ink.font = 'bold 26px sans-serif';
  ink.textAlign = 'right';
  ink.fillText('↑ NORTH', width - 44, 69);
  ink.fillStyle = '#b1cb8f';
  ink.fillRect(43, 99, 530, 514);

  const screen = (x, z) => [308 + x * 2.26, 355 + z * 2.26];
  ink.lineCap = 'round';
  ink.lineJoin = 'round';
  ink.lineWidth = 20;
  ink.strokeStyle = '#596977';
  for (const route of roadRoutes) {
    ink.beginPath();
    route.forEach(([x, z], index) => index === 0 ? ink.moveTo(...screen(x, z)) : ink.lineTo(...screen(x, z)));
    ink.stroke();
  }
  ink.fillStyle = '#748e69';
  for (const { x, z, yaw, width: w, depth } of infillLots) {
    ink.save();
    ink.translate(...screen(x, z));
    ink.rotate(-yaw);
    ink.fillRect(-w, -depth, w * 2, depth * 2);
    ink.restore();
  }
  ink.strokeStyle = '#fff0b8';
  ink.lineWidth = 3;
  ink.setLineDash([5, 5]);
  for (const { points } of walkingRoutes) {
    ink.beginPath();
    points.forEach(([x, z], index) => index === 0 ? ink.moveTo(...screen(x, z)) : ink.lineTo(...screen(x, z)));
    ink.stroke();
  }
  ink.setLineDash([]);
  ink.textAlign = 'center';
  ink.font = 'bold 19px sans-serif';
  for (const [place, label, color] of [[marketSquare, 'MARKET', '#f4cf9c'], [meadow, 'MEADOW', '#c8e4a1']]) {
    const [px, pz] = screen(place.x, place.z);
    ink.fillStyle = color;
    ink.fillRect(px - 42, pz - 13, 84, 26);
    ink.fillStyle = '#153847';
    ink.fillText(label, px, pz + 7);
  }
  for (const { label, points } of walkingRoutes.slice(1)) {
    const [px, pz] = screen(...points.at(-1));
    ink.fillStyle = '#f4cf9c';
    ink.fillRect(px - 53, pz - 12, 106, 24);
    ink.fillStyle = '#153847';
    ink.font = 'bold 15px sans-serif';
    ink.fillText(label.toUpperCase(), px, pz + 5);
  }
  for (const { x, z } of parkingLots) {
    const [px, pz] = screen(x, z);
    ink.fillStyle = '#245c8c';
    ink.fillRect(px - 11, pz - 11, 22, 22);
    ink.fillStyle = '#fff3d3';
    ink.fillText('P', px, pz + 7);
  }
  ink.fillStyle = '#367664';
  ink.beginPath();
  ink.arc(...screen(park.x, park.z), 30, 0, 2 * Math.PI);
  ink.fill();
  ink.fillStyle = '#fff3d3';
  ink.textAlign = 'center';
  ink.font = 'bold 18px sans-serif';
  const [parkX, parkZ] = screen(park.x, park.z);
  ink.fillText('HERE', parkX, parkZ + 6);

  for (const [index, { id, x, z }] of workplaceLots.entries()) {
    const [cx, cz] = screen(x, z);
    const labelY = 120 + index * 44;
    ink.fillStyle = '#' + sites[id].color.toString(16).padStart(6, '0');
    for (const [badgeX, badgeZ] of [[cx, cz], [627, labelY]]) {
      ink.beginPath();
      ink.arc(badgeX, badgeZ, 16, 0, 2 * Math.PI);
      ink.fill();
      ink.fillStyle = '#153847';
      ink.font = 'bold 19px sans-serif';
      ink.textAlign = 'center';
      ink.fillText(String(index + 1), badgeX, badgeZ + 7);
      ink.fillStyle = '#' + sites[id].color.toString(16).padStart(6, '0');
    }
    ink.fillStyle = '#fff3d3';
    ink.font = 'bold 27px sans-serif';
    ink.textAlign = 'left';
    ink.fillText(sites[id].name, 653, labelY + 9);
  }
}
