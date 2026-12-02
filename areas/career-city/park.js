import { SURFACE_GAP } from '../../core/geometry.js';
import { blocks, sites } from './layout.js';
import { addTree, curb } from './streets.js';

const parkGreen = 0x2c6770;
const cream = 0xffebca;
const path = 0xeed5a4;

export function addPark(city, x, z) {
  const { part, collide, sign, board } = city;
  const floor = curb + 2 * SURFACE_GAP.detail;
  part('plane', path, x, floor, z, 6.4, 27, 1);
  for (const side of [-1, 1]) {
    part('plane', path, x + side * 8.35, floor, z, 10.3, 5, 1);
    for (const corner of [-1, 1]) {
      addTree(city, x + side * 8.8, z + corner * 8.4, 4.8, side + corner + 2);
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

  part('box', parkGreen, x - 5.3, 1.6, z + 5.1, 3.18, 0.82, 0.24);
  for (const dx of [-6.7, -3.9]) part('box', parkGreen, x + dx, 0.85, z + 5.1, 0.17, 1.5, 0.24);
  sign('CITY PARK', parkGreen, x - 5.3, 1.6, z + 5.26, 3.05, 0.75);
  collide(x - 5.3, z + 5.1, 3.18, 0.24, 2.01);
}

function paintDirectory(ink, width, height) {
  ink.fillStyle = '#214652';
  ink.fillRect(0, 0, width, height);
  ink.fillStyle = '#fff3d3';
  ink.font = 'bold 63px sans-serif';
  ink.fillText('Career City', 43, 79);
  ink.font = 'bold 29px sans-serif';
  ink.textAlign = 'right';
  ink.fillText('↑ NORTH', width - 46, 73);
  const labels = { park: 'CITY PARK • YOU ARE HERE', offices: 'Offices', apartments: 'Apartments', shops: 'Shops', houses: 'Homes' };
  ink.textAlign = 'center';
  for (const [row, line] of blocks.entries()) {
    for (const [column, id] of line.entries()) {
      const x = 44 + column * 214;
      const y = 108 + row * 94;
      const site = sites[id];
      ink.fillStyle = site ? '#' + site.color.toString(16).padStart(6, '0') : id === 'park' ? '#bce18d' : '#c8d8cf';
      ink.fillRect(x, y, 203, 82);
      ink.fillStyle = '#183342';
      ink.font = id === 'park' ? 'bold 18px sans-serif' : 'bold 23px sans-serif';
      ink.fillText(site?.name ?? labels[id], x + 101.5, y + 49, 192);
    }
  }
}
