import { SURFACE_GAP } from '../../core/geometry.js';
import { addWindowBox } from './landscape-details.js';
import { addShopVent, addSolarPanels } from './roof-details.js';
import { addShopDisplay } from './shop-displays.js';
import { curb } from './streets.js';

const cream = 0xe7d4b2;
const stone = 0xc8b79b;
const dark = 0x46545b;
const windowShade = 0x3c565e;
const glass = 0x639aa5;
const reflection = 0x98bcc0;
const colors = [0xeeb385, 0xda9291, 0x96b3ca, 0xe7ca88, 0xaebf98, 0xb2a2c7, 0xd49c81];
const roofs = [0x96505d, 0x476c77, 0x78586c, 0x487372, 0xa67353];
const officeColors = [0x789aa8, 0x9fb2b9, 0xa8a8ba];

export function addInfill(city, { kind, width, depth, floors, label, display }, variant) {
  const { part } = city;
  const residential = kind === 'house' || kind === 'rowhouse';
  const body = kind === 'offices' ? officeColors[variant % officeColors.length] : colors[variant % colors.length];
  const trim = roofs[variant % roofs.length];
  const front = depth / 2;

  part('box', stone, 0, curb / 2, 0.4, width + 0.42, curb, depth + 1.2);
  part('plane', 0xe5d9bf, 0, curb + 2 * SURFACE_GAP.detail, front + 2.05, label ? width + 0.4 : 2.3, 4.1, 1);

  if (residential) {
    addHouse(city, width, depth, floors, body, trim, variant);
  } else if (label) {
    addStore(city, width, depth, body, trim, label, display);
  } else {
    addTower(city, width, depth, floors, body, trim, kind === 'apartments', variant);
  }
}

function addVolume({ part, collide }, width, depth, y, height, color, z = 0) {
  part('box', color, 0, y + height / 2, z, width, height, depth);
  collide(0, z, width, depth, y + height);
}

function face(part, x, z, yaw) {
  const cos = Math.cos(yaw), sin = Math.sin(yaw);
  return (shape, color, u, y, v, width, height, depth, options) =>
    part(shape, color, x + cos * u + sin * v, y, z - sin * u + cos * v,
      width, height, depth, { ...options, yaw: yaw + (options?.yaw ?? 0) });
}

function framedWindow(part, x, y, width, height, color = cream, crossbar = false) {
  part('box', windowShade, x, y, 0.035, width, height, 0.07);
  part('plane', glass, x, y, 0.086, width - 0.15, height - 0.16, 1, { pitch: 0 });
  const rim = 0.073;
  for (const side of [-1, 1]) {
    part('box', color, x + side * (width - rim) / 2, y, 0.094, rim, height, 0.06);
    part('box', color, x, y + side * (height - rim) / 2, 0.105, width - rim * 2, rim, 0.096);
  }
  if (crossbar) {
    part('box', color, x, y, 0.1, 0.057, height - 0.11, 0.055);
    part('box', color, x, y + height * 0.15, 0.112, width - 0.14, 0.052, 0.049);
  }
  part('box', stone, x, y - height / 2, 0.135, width + 0.16, 0.09, 0.18);
}

function addDoor(part, x, y, width, tint, glazed = false) {
  part('box', windowShade, x, y + 1.16, 0.044, width + 0.16, 2.32, 0.088);
  part('box', tint, x, y + 1.09, 0.077, width, 2.14, 0.071);
  if (glazed) {
    part('box', glass, x, y + 1.28, 0.122, width * 0.88, 1.52, 0.035);
    part('box', tint, x, y + 1.25, 0.156, 0.067, 1.81, 0.05);
  } else {
    part('box', cream, x, y + 1.61, 0.13, width * 0.61, 0.57, 0.047);
    part('box', glass, x, y + 1.61, 0.162, width * 0.52, 0.47, 0.031);
  }
  part('box', 0xe4bd74, x + width * 0.33, y + 1.02, 0.152, 0.075, 0.16, 0.084);
}

function addHouse(city, width, depth, floors, body, trim, variant) {
  const { part, collide } = city;
  const front = depth / 2;
  const floorHeight = 2.95;
  const height = floors * floorHeight + 0.23;
  const top = curb + height;
  const roofHeight = (variant % 3 === 0 ? 1.55 : 1.95) + (variant % 2) * 0.34;
  const wood = variant % 2 ? 0xc2ad8c : 0xe6ccaa;
  const street = face(part, 0, front, 0);

  addVolume(city, width, depth, curb, height, body);
  part('box', stone, 0, curb + 0.18, 0, width + 0.08, 0.36, depth + 0.09);
  part('box', cream, 0, top - 0.06, 0, width + 0.52, 0.22, depth + 0.48);
  if (floors === 2) {
    for (const side of [-1, 1]) {
      part('gable', trim, side * width / 4, top + 0.03, 0, width / 2, roofHeight, depth + 0.77);
    }
    part('box', 0xacaca0, 0, top + 0.66, 0, 0.19, 1.22, depth + 0.55);
  } else if (variant % 3 === 0) {
    part('roof', trim, 0, top + roofHeight / 2, 0, width + 0.83, roofHeight, depth + 0.78);
  } else {
    part('gable', trim, 0, top + 0.03, 0, width + 0.82, roofHeight, depth + 0.8);
    part('box', trim, 0, top + roofHeight + 0.04, 0, 0.15, 0.11, depth + 0.88);
  }
  const chimneyX = width * 0.29;
  const chimneyZ = -depth * 0.25;
  part('box', 0xab755e, chimneyX, top + roofHeight * 0.58, chimneyZ, 0.61, roofHeight * 1.48, 0.64);
  part('box', stone, chimneyX, top + roofHeight * 1.33, chimneyZ, 0.76, 0.15, 0.79);
  part('box', dark, chimneyX, top + roofHeight * 1.33 + 0.087, chimneyZ, 0.43, 0.043, 0.45);

  const doorX = -width * 0.24;
  addDoor(street, doorX, curb, Math.min(width * 0.19, 1.21), trim);
  framedWindow(street, width * 0.23, curb + 1.67, Math.min(width * 0.34, 2.56), 1.31, cream, true);
  street('box', stone, doorX, 0.08, 0.36, 1.69, 0.16, 0.69);
  collide(doorX, front + 0.36, 1.69, 0.69, 0.16);
  street('box', wood, doorX, 2.65, 0.37, 1.98, 0.17, 0.82, { pitch: 0.12 });
  for (const offset of [-0.77, 0.77]) {
    street('box', wood, doorX + offset, 2.48, 0.13, 0.1, 0.34, 0.22);
  }
  for (let floor = 0; floor < floors; floor++) {
    const y = curb + 1.66 + floor * floorHeight;
    if (floor > 0) {
      for (const offset of [-0.24, 0.23]) {
        framedWindow(street, width * offset, y, Math.min(width * 0.28, 2.11), 1.35, cream, true);
      }
      street('box', wood, 0, y - 1.45, 0.09, width - 0.18, 0.14, 0.19);
    }
    for (const side of [-1, 1]) {
      framedWindow(face(part, side * width / 2, 0, side * Math.PI / 2), depth * side * 0.14, y,
        Math.min(depth * 0.34, 2.44), 1.25, cream, true);
    }
    framedWindow(face(part, 0, -front, Math.PI), width * 0.2, y, Math.min(width * 0.29, 2.07), 1.22);
  }
  street('box', wood, width / 2 - 0.32, top / 2, 0.114, 0.075, top - 0.3, 0.075);
  if (variant % 3 !== 1) {
    addWindowBox(part, width * 0.23, curb + 0.741, front + 0.23, Math.min(2.12, width * 0.28), variant);
  } else {
    street('box', trim, width * 0.24, curb + 0.91, 0.19, Math.min(width * 0.31, 2.17), 0.21, 0.29);
  }
  for (const side of [-1, 1]) {
    part('crown', 0x668557, side * width * 0.39, curb + 0.42, front + 1.1,
      1.5, 0.78, 0.96, { cutoff: 62 });
  }
}

function addStore(city, width, depth, body, trim, label, display) {
  const { part, sign } = city;
  const front = depth / 2;
  const height = 4.8;
  const roof = curb + height + 0.44;
  const street = face(part, 0, front, 0);
  addVolume(city, width, depth, curb, height, body);
  part('box', trim, 0, roof - 0.19, 0, width + 0.43, 0.38, depth + 0.44);
  part('box', 0xbab3a0, 0, roof + 0.009, -0.16, width - 0.4, 0.038, depth - 0.74);
  for (const side of [-1, 1]) {
    part('box', trim, side * (width / 2 - 0.1), roof - 0.012, 0, 0.22, 0.25, depth);
    street('box', stone, side * (width / 2 - 0.25), 1.83, 0.086, 0.35, 3.43, 0.2);
    const x = width * side * 0.267;
    framedWindow(street, x, 1.87, width * 0.335, 2.11, cream, true);
    street('box', stone, x, 0.47, 0.105, width * 0.343, 0.55, 0.22);
  }
  const fasciaY = roof - 1;
  street('box', trim, 0, fasciaY, 0.084, width - 0.4, 1.12, 0.2);
  sign(label, trim, 0, fasciaY + 0.015, front + 0.2, width - 0.78, 0.8);
  street('box', cream, 0, 3.48, 0.095, width - 0.39, 0.13, 0.21);
  const panelWidth = (width - 0.42) / 8;
  for (let panel = 0; panel < 8; panel++) {
    street('box', panel % 2 ? cream : trim, (panel - 3.5) * panelWidth, 3.2, 0.61, panelWidth, 0.145, 1.35,
      { pitch: 0.19 });
  }
  street('box', trim, 0, 2.99, 1.28, width - 0.42, 0.19, 0.083);
  addDoor(street, 0, curb, Math.min(1.49, width * 0.19), trim, true);
  part('box', 0x889293, -width * 0.24, roof + 0.24, -depth * 0.23, 1.08, 0.43, 0.69);
  part('box', dark, -width * 0.24, roof + 0.465, -depth * 0.23, 0.88, 0.058, 0.55);
  addShopVent(part, width * 0.24, 2.34, -front - 0.085);
  if (!display) addWindowBox(part, -width * 0.268, 0.67, front + 0.27, Math.min(2.49, width * 0.24), label.length);
  if (display) addShopDisplay(city, display, roof, front, width);
}

function addTower(city, width, depth, floors, body, trim, apartments, variant) {
  const { part } = city;
  const floorHeight = apartments ? 3.09 : 3.35;
  const setbackFloors = floors >= 9 ? 2 : floors >= 6 && variant % 2 ? 1 : 0;
  const baseFloors = floors - setbackFloors;
  const baseHeight = baseFloors * floorHeight + 0.25;
  const pedestal = curb + 0.05;
  const terrace = pedestal + baseHeight;
  const upperWidth = width * (apartments ? 0.8 : 0.73);
  const upperDepth = depth * (apartments ? 0.83 : 0.79);
  const upperZ = -depth * 0.05;
  const roof = terrace + setbackFloors * floorHeight;

  part('box', stone, 0, pedestal - 0.035, 0, width + 0.15, 0.14, depth + 0.14);
  addVolume(city, width, depth, pedestal, baseHeight, body);
  addTowerFaces(part, width, depth, 0, pedestal, baseFloors, floorHeight, trim, apartments);
  addTerrace(part, width, depth, 0, terrace, trim);
  if (setbackFloors) {
    addVolume(city, upperWidth, upperDepth, terrace, setbackFloors * floorHeight, body, upperZ);
    addTowerFaces(part, upperWidth, upperDepth, upperZ, terrace, setbackFloors, floorHeight, trim, apartments, true);
    addTerrace(part, upperWidth, upperDepth, upperZ, roof, trim);
  }

  const front = depth / 2;
  const street = face(part, 0, front, 0);
  for (const side of [-1, 1]) {
    street('box', stone, side * width * 0.42, pedestal + 1.53, 0.088, 0.53, 3.12, 0.19);
  }
  street('box', trim, 0, pedestal + 2.82, 0.42, Math.min(width * 0.49, 6.11), 0.23, 0.89);
  addDoor(street, 0, pedestal, Math.min(2.09, width * 0.31), dark, true);

  const roofWidth = setbackFloors ? upperWidth : width;
  const roofDepth = setbackFloors ? upperDepth : depth;
  const centerZ = setbackFloors ? upperZ : 0;
  part('box', stone, -roofWidth * 0.15, roof + 0.74, centerZ - roofDepth * 0.12,
    roofWidth * 0.36, 1.32, roofDepth * 0.39);
  part('box', trim, -roofWidth * 0.15, roof + 1.43, centerZ - roofDepth * 0.12,
    roofWidth * 0.4, 0.15, roofDepth * 0.43);
  part('box', 0x8f9999, roofWidth * 0.23, roof + 0.33, centerZ, 1.59, 0.56, 1.05);
  for (const x of [-0.37, 0.37]) {
    part('round', dark, roofWidth * 0.23 + x, roof + 0.642, centerZ, 0.58, 0.068, 0.58);
  }
  if (floors >= 9) {
    addSolarPanels(part, -roofWidth * 0.13, roof + 0.14, centerZ + roofDepth * 0.26);
    part('pole', dark, -roofWidth * 0.15, roof + 2.32, centerZ - roofDepth * 0.12, 0.08, 1.69, 0.08);
    part('pole', 0xa77559, -roofWidth * 0.15, roof + 3.18, centerZ - roofDepth * 0.12, 0.11, 0.18, 0.11);
  }
}

function addTerrace(part, width, depth, z, y, trim) {
  part('box', trim, 0, y, z, width + 0.48, 0.24, depth + 0.48);
  for (const side of [-1, 1]) {
    part('box', stone, side * (width / 2 - 0.09), y + 0.25, z, 0.17, 0.27, depth - 0.33);
    part('box', stone, 0, y + 0.25, z + side * (depth / 2 - 0.09), width - 0.19, 0.27, 0.17);
  }
}

function addTowerFaces(part, width, depth, z, base, floors, rise, trim, apartments, upper = false) {
  for (const side of [-1, 1]) {
    const facade = face(part, 0, z + side * depth / 2, side > 0 ? 0 : Math.PI);
    const flank = face(part, side * width / 2, z, side * Math.PI / 2);
    for (let floor = 0; floor < floors; floor++) {
      const lobby = !upper && !floor;
      const y = base + floor * rise + (lobby ? 1.54 : 1.77);
      const height = lobby ? 2.19 : apartments ? 1.59 : 1.78;
      const color = floor % 2 ? glass : 0x538691;
      for (const [wall, span] of [[facade, width], [flank, depth]]) {
        wall('plane', windowShade, 0, y, 0.083, span * 0.8, height + 0.1, 1, { pitch: 0 });
        wall('plane', color, 0, y, 0.101, span * 0.774, height, 1, { pitch: 0 });
        wall('plane', reflection, 0, y + height * 0.19, 0.117, span * 0.746, 0.045, 1, { pitch: 0, cutoff: 60 });
      }
      if (apartments && !lobby && side > 0) {
        addBalcony(facade, width * (floor % 2 ? 0.215 : -0.215), y - 0.79, width * 0.423, trim);
      }
    }
    for (const [wall, span] of [[facade, width], [flank, depth]]) {
      const height = floors * rise - 0.55;
      const middle = base + height / 2 + 0.27;
      for (const fraction of [-0.27, 0, 0.27]) {
        wall('box', trim, span * fraction, middle, 0.124, fraction ? 0.096 : apartments ? 0.15 : 0.24, height, 0.089);
      }
    }
  }
}

function addBalcony(part, x, y, width, color) {
  part('box', cream, x, y - 0.025, 0.56, width, 0.17, 1.16);
  part('box', color, x, y + 0.61, 1.088, width - 0.11, 0.085, 0.085);
  for (const side of [-1, 1]) {
    part('box', color, x + side * (width / 2 - 0.072), y + 0.61, 0.6, 0.075, 0.079, 1.02);
  }
  for (const offset of [-0.46, -0.23, 0, 0.23, 0.46]) {
    part('box', color, x + offset * width, y + 0.31, 1.09, 0.063, 0.65, 0.062, { cutoff: 60 });
  }
}
