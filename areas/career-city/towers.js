import { SURFACE_GAP } from '../../core/geometry.js';
import { face } from './facade.js';
import { addSolarPanels } from './roof-details.js';
import { curb } from './streets.js';
import { addSlateLobby } from './office-lobby.js';
import { addSlateRoof } from './office-rooftop.js';
import { addNpidiaTower } from './npidia-tower.js';

const limestone = 0xd7c7aa;
const roofSurface = 0xb4b5a7;
const frame = 0x405661;
const warmGlass = 0x6a9299;
const closeDetail = { pitch: 0, cutoff: 64 };

// Each lot has its own proportions, façade rhythm, and crown.
const designs = {
  cedar: {
    body: 0xd49972, trim: 0xf1d4a2, glass: 0x649895, facade: 'paired', rise: 2.95, lobby: 3.45,
    balconies: 'center', crown: 'gable',
  },
  slate: {
    body: 0x8097ad, trim: 0xc1d5d3, glass: 0x3f718c, facade: 'vertical', rise: 3.38, lobby: 4.35,
    step: { floors: 2, width: 0.8, depth: 0.84, x: -0.058 }, crown: 'mast', solar: true,
  },
  terraces: {
    body: 0xd49b76, trim: 0xeedfc2, glass: 0x558f91, facade: 'bays', rise: 3.15, lobby: 3.55,
    step: { floors: 5, width: 0.73, depth: 0.69, x: -0.065, z: -0.095 },
    balconies: 'stacked', crown: 'garden', solar: true,
  },
  beacon: {
    body: 0x88aeb9, trim: 0xe0e8dd, glass: 0x43768e, facade: 'corner', rise: 3.52, lobby: 4.68,
    step: { floors: 3, width: 0.82, depth: 0.79, x: 0.04, z: -0.035 }, crown: 'lantern', solar: true,
  },
  arcade: {
    body: 0xbb816d, trim: 0xf0bd91, glass: 0x527f8c, facade: 'vertical', rise: 3.28, lobby: 4.22,
    crown: 'cornice',
  },
  parkview: {
    body: 0xe7c584, trim: 0x719891, glass: 0x588b94, facade: 'paired', rise: 3.02, lobby: 3.48,
    balconies: 'alternating', crown: 'garden',
  },
  exchange: {
    body: 0x919daf, trim: 0xdbe4df, glass: 0x4d829d, facade: 'ribbon', rise: 3.53, lobby: 4.52,
    step: { floors: 8, width: 0.75, depth: 0.76, x: 0.061, z: -0.08 }, crown: 'screen', solar: true,
  },
  brick: {
    body: 0xc28583, trim: 0xf3d6a8, glass: 0x507883, facade: 'bays', rise: 3.08, lobby: 3.62,
    balconies: 'center', crown: 'cornice',
  },
  court: {
    body: 0xb2ba9a, trim: 0xf3e0bc, glass: 0x608b8e, facade: 'bays', rise: 2.98, lobby: 3.35,
    crown: 'gable',
  },
  garden: {
    body: 0x9eaca0, trim: 0xe0caa4, glass: 0x507e89, facade: 'paired', rise: 3.12, lobby: 3.72,
    step: { floors: 3, width: 0.72, depth: 0.73, x: 0.078, z: -0.096 },
    balconies: 'stacked', crown: 'shed',
  },
  atlas: {
    body: 0x8fa9aa, trim: 0xd6bd90, glass: 0x43777e, facade: 'vertical', rise: 3.43, lobby: 4.32,
    step: { floors: 1, width: 0.76, depth: 0.79, x: -0.075, z: -0.05 }, crown: 'screen', solar: true,
  },
};

export function addTower(city, width, depth, floors, id) {
  const { part } = city;
  if(id==='npidia')return addNpidiaTower(city,width,depth,floors);
  const design = designs[id];
  const { lobby, rise, step } = design;
  const base = { x: 0, z: 0, width, depth };
  const podiumFloors = step?.floors ?? floors;
  const podiumTop = curb + lobby + (podiumFloors - 1) * rise;
  const shaft = step ? {
    x: step.x * width, z: (step.z ?? 0) * depth, width: step.width * width, depth: step.depth * depth,
  } : base;
  const top = podiumTop + (floors - podiumFloors) * rise;

  const walkable = id === 'slate';
  if(walkable){
    addSlateLobby(city,width,depth,design);
    // Upper floors remain scenic volumes. Do not register their full
    // footprints as ground blockers: that would seal the lobby again.
    if(podiumTop>curb+lobby)addBlock(city,base,curb+lobby,podiumTop,design.body,false);
  }else{
    addBlock(city, base, curb, podiumTop, design.body);
    part('box', limestone, 0, curb + 0.14, 0, width + 0.11, 0.31, depth + 0.11);
    addLobby(face(part, 0, depth / 2, 0), width, design);
    if(id==='cedar'){
      const street=face(part,0,depth/2,0);
      street('box',design.trim,0,3.02,.48,2.95,.17,.96);
      for(const x of [-1.22,1.22]){
        street('box',design.trim,x,1.48,.20,.18,2.76,.24);
        street('box',0xffe8b8,x,2.79,.42,.18,.19,.16);
      }
    }
  }
  addGroundWindows(face(part, 0, -depth / 2, Math.PI), width, design);
  for (const side of [-1, 1]) {
    addGroundWindows(face(part, side * width / 2, 0, side * Math.PI / 2), depth, design);
  }
  addUpperFloors(part, base, curb + lobby, podiumFloors - 1, design);
  if (step) {
    addRoofEdge(part, base, podiumTop, design.trim);
    const shaftFloors = floors - podiumFloors;
    if (walkable && shaftFloors > 1) {
      // The entire top floor is a solid dark crown. Windows and vertical
      // ribs terminate below it, leaving a clean continuous lettering band.
      const bandBase = top - rise;
      addBlock(city, shaft, podiumTop, bandBase, design.body, false);
      addBlock(city, shaft, bandBase, top, 0x263b4d, false);
      addUpperFloors(part, shaft, podiumTop, shaftFloors - 1, design);
    } else {
      addBlock(city, shaft, podiumTop, top, design.body, !walkable);
      addUpperFloors(part, shaft, podiumTop, shaftFloors, design);
    }
    // Leave the widest setback at the front and reserve it for a planted terrace.
    const gap = depth / 2 - (shaft.z + shaft.depth / 2);
    if (gap > 1.7 && podiumFloors >= 3) {
      addRoofPlanters(part, shaft.x, podiumTop + 0.04, depth / 2 - gap * 0.42, width * 0.29);
    }
  }
  if(walkable)return addSlateRoof(city,shaft,top,rise);
  addRoofEdge(part, shaft, top, design.trim);
  addCrown(part, shaft, top, design);
}

function addBlock({ part, collide }, { x, z, width, depth }, base, top, color, solid = true) {
  part('box', color, x, (base + top) / 2, z, width, top - base, depth);
  if(solid)collide(x, z, width, depth, top);
}

function addLobby(wall, width, { lobby, trim, glass, facade }) {
  const glazed = facade === 'ribbon' || facade === 'corner' || facade === 'vertical';
  const doorWidth = glazed ? 2.17 : 1.64;
  const doorHeight = glazed ? 2.53 : 2.22;
  const canopyWidth = glazed ? Math.min(width * 0.54, 6.4) : 2.89;
  const canopyDepth = glazed ? 1.08 : 0.73;

  wall('box', frame, 0, curb + doorHeight / 2, 0.049, doorWidth + 0.19, doorHeight, 0.1);
  for (const side of [-1, 1]) {
    wall('plane', glass, side * doorWidth / 4, curb + doorHeight / 2 + 0.03, 0.116,
      doorWidth / 2 - 0.1, doorHeight - 0.23, 1, { pitch: 0 });
    const pier = width * 0.43;
    wall('box', trim, side * pier, curb + (lobby - 0.24) / 2, 0.091, 0.32, lobby - 0.24, 0.24);
    const inner = canopyWidth / 2 + 0.16;
    const outer = pier - 0.29;
    if (outer - inner > 0.55) {
      addWindow(wall, side * (inner + outer) / 2, curb + lobby * 0.47, outer - inner, lobby * 0.55,
        glass, glazed);
    }
  }
  wall('box', trim, 0, curb + doorHeight + 0.14, canopyDepth * 0.46, canopyWidth, 0.19, canopyDepth);
  wall('box', frame, 0, curb + doorHeight + 0.045, canopyDepth * 0.88, canopyWidth - 0.19, 0.085, 0.083);
}

function addGroundWindows(wall, span, { lobby, facade, glass }) {
  const commercial = facade === 'vertical' || facade === 'corner' || facade === 'ribbon';
  const bays = Math.max(2, Math.round(span / (commercial ? 3.1 : 3.9)));
  const spacing = (span - 0.94) / bays;
  for (let bay = 0; bay < bays; bay++) {
    const x = (bay - (bays - 1) / 2) * spacing;
    addWindow(wall, x, curb + lobby * 0.54, spacing * (commercial ? 0.79 : 0.62),
      lobby * (commercial ? 0.59 : 0.4), glass, facade === 'paired');
  }
}

function addUpperFloors(part, { x, z, width, depth }, base, floors, design) {
  if (!floors) return;
  const { facade, rise, glass, trim, balconies } = design;
  const modern = facade === 'vertical' || facade === 'ribbon' || facade === 'corner';
  for (const side of [-1, 1]) {
    const front = face(part, x, z + side * depth / 2, side > 0 ? 0 : Math.PI);
    const flank = face(part, x + side * width / 2, z, side * Math.PI / 2);
    for (const [wall, span, street] of [[front, width, side > 0], [flank, depth, false]]) {
      const bays = Math.max(2, Math.round(span / (facade === 'paired' ? 3.6 : 2.95)));
      const margin = facade === 'corner' ? 0.25 : 0.46;
      const pitch = (span - margin * 2) / bays;
      const aperture = pitch * (facade === 'bays' ? 0.61 : facade === 'vertical' ? 0.77 : 0.88);
      const windowHeight = rise * (modern ? 0.69 : 0.51);
      const sill = rise * (modern ? 0.48 : 0.59) - windowHeight / 2;
      if (facade === 'vertical' || facade === 'corner') {
        for (let bay = 0; bay <= bays; bay++) {
          const u = (bay - bays / 2) * pitch;
          wall('box', trim, u, base + rise * floors / 2, 0.105, facade === 'corner' ? 0.12 : 0.23,
            rise * floors - 0.14, 0.24);
        }
      }
      for (let floor = 0; floor < floors; floor++) {
        const floorY = base + floor * rise;
        const center = floorY + sill + windowHeight / 2;
        if (facade === 'ribbon') {
          addWindow(wall, 0, center, span - 0.82, windowHeight, glass, false);
          for (let bay = 1; bay < bays; bay++) {
            wall('plane', trim, (bay - bays / 2) * pitch, center, 0.075, 0.071, windowHeight, 1, closeDetail);
          }
        } else {
          for (let bay = 0; bay < bays; bay++) {
            const u = (bay - (bays - 1) / 2) * pitch;
            const color = (floor * 3 + bay * 5 + side + (street ? 1 : 0)) % 7 === 0 ? warmGlass : glass;
            addWindow(wall, u, center, aperture, windowHeight, color, facade === 'paired');
          }
        }
        if (facade === 'ribbon' || facade === 'corner') {
          wall('box', trim, 0, floorY + rise - 0.05, 0.075, span - 0.12, 0.18, 0.18);
        }
        if (street && balconies) {
          const offset = balconies === 'stacked' ? (bays - 1) * pitch / 2 :
            balconies === 'alternating' ? (floor % 2 ? 1 : -1) * pitch * (bays - 1) / 2 : 0;
          addBalcony(wall, offset, floorY + sill - 0.05,
            balconies === 'center' ? Math.min(span * 0.48, pitch * 1.55) : pitch * 1.04, trim);
        }
      }
    }
  }
}

function addWindow(wall, x, y, width, height, glass, divided) {
  wall('plane', frame, x, y, 2 * SURFACE_GAP.detail, width, height, 1, { pitch: 0 });
  wall('plane', glass, x, y, 4 * SURFACE_GAP.detail, width - 0.12, height - 0.15, 1, { pitch: 0 });
  if (divided) {
    wall('plane', frame, x, y, 6 * SURFACE_GAP.detail, 0.075, height - 0.12, 1, closeDetail);
  }
}

function addBalcony(wall, x, y, width, trim) {
  wall('box', limestone, x, y, 0.47, width, 0.17, 0.98);
  wall('box', trim, x, y + 0.15, 0.903, width - 0.1, 0.21, 0.085);
  wall('box', frame, x, y + 0.92, 0.915, width - 0.12, 0.083, 0.083);
  for (const side of [-1, 1]) {
    wall('box', frame, x + side * (width / 2 - 0.093), y + 0.51, 0.915, 0.086, 0.81, 0.087);
    wall('box', frame, x + side * (width / 2 - 0.093), y + 0.92, 0.44, 0.082, 0.082, 0.9);
  }
  for (const offset of [-0.24, 0, 0.24]) {
    wall('box', frame, x + offset * width, y + 0.53, 0.914, 0.045, 0.73, 0.047, { cutoff: 64 });
  }
}

function addRoofEdge(part, { x, z, width, depth }, top, trim) {
  part('box', roofSurface, x, top + 0.007, z, width - 0.13, 0.045, depth - 0.13);
  for (const side of [-1, 1]) {
    part('box', trim, x, top + 0.23, z + side * (depth / 2 - 0.045), width + 0.13, 0.46, 0.23);
    part('box', trim, x + side * (width / 2 - 0.045), top + 0.23, z, 0.23, 0.46, depth - 0.32);
  }
}

function addCrown(part, { x, z, width, depth }, top, { body, trim, glass, crown, solar }) {
  const coreX = x - width * 0.12;
  const coreZ = z - depth * 0.16;
  const coreWidth = width * (crown === 'gable' ? 0.69 : 0.37);
  const coreDepth = depth * (crown === 'gable' ? 0.66 : 0.39);
  const height = crown === 'lantern' ? 2.43 : crown === 'screen' ? 1.8 : 1.2;
  const cap = top + height;
  part('box', body, coreX, top + height / 2, coreZ, coreWidth, height, coreDepth);

  if (crown === 'gable' || crown === 'shed') {
    part(crown, crown === 'gable' ? frame : trim, coreX, cap, coreZ,
      coreWidth + 0.38, crown === 'gable' ? 1.24 : 0.68, coreDepth + 0.32);
  } else {
    part('box', trim, coreX, cap + 0.08, coreZ, coreWidth + 0.38, 0.2, coreDepth + 0.33);
  }
  if (crown === 'cornice') {
    part('box', trim, x, top - 0.1, z, width + 0.35, 0.19, depth + 0.35);
  }
  if (crown === 'screen' || crown === 'lantern') {
    const front = face(part, coreX, coreZ + coreDepth / 2, 0);
    addWindow(front, 0, top + height / 2 + 0.11, coreWidth - 0.36, height * 0.57,
      crown === 'lantern' ? glass : frame, crown === 'lantern');
    if (crown === 'screen') {
      for (const fraction of [0.35, 0.44, 0.53, 0.62]) {
        front('plane', trim, 0, top + height * fraction, 0.085, coreWidth - 0.42, 0.045, 1, closeDetail);
      }
    }
  }
  if (crown === 'mast' || crown === 'lantern') {
    const mast = crown === 'mast' ? 2.55 : 1.38;
    part('pole', frame, coreX, cap + mast / 2 + 0.12, coreZ, 0.15, mast, 0.15);
    part('box', trim, coreX, cap + mast + 0.12, coreZ, 0.19, 0.16, 0.19);
  }
  if (crown === 'garden') {
    addRoofPlanters(part, x, top + 0.03, z + depth * 0.3, width * 0.29);
  }
  if (solar) {
    addSolarPanels(part, x, top + 0.03, z + depth * 0.26);
  }
}

function addRoofPlanters(part, x, y, z, spacing) {
  for (const side of [-1, 1]) {
    const px = x + side * spacing;
    part('box', limestone, px, y + 0.17, z, 1.55, 0.34, 0.66);
    for (const offset of [-0.45, 0, 0.45]) {
      part('crown', 0x7e9c64, px + offset, y + 0.43, z, 0.49, 0.44, 0.54, { cutoff: 64 });
    }
  }
}
