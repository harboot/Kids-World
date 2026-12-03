import { parkingLots, roadEdges, roadHalfWidth, schoolCampus } from './layout.js';
import { renderCivilianCar } from '../../core/objects/civilian-cars.js';
import { renderMotorcycle } from '../../core/objects/motorcycles.js';
import { addBench, addCart, addCrate, addPlanter } from './props.js';
import { addCafeTable } from './shop-displays.js';

const teal = 0x326b72;
const cream = 0xffedcb;
const navy = 0x2c414c;

// AABB clearance from all straight road segments, including intersections.
export function furnitureClearOfRoad(x,z,w,d,margin=.05){
  return roadEdges.every(([[ax,az],[bx,bz]])=>{
    const horizontal=az===bz;
    const left=Math.min(ax,bx)-(horizontal?0:roadHalfWidth);
    const right=Math.max(ax,bx)+(horizontal?0:roadHalfWidth);
    const back=Math.min(az,bz)-(horizontal?roadHalfWidth:0);
    const front=Math.max(az,bz)+(horizontal?roadHalfWidth:0);
    return x+w/2+margin<=left||x-w/2-margin>=right||z+d/2+margin<=back||z-d/2-margin>=front;
  });
}

export function addStreetscape(city, localCity) {
  for (const [index, lot] of parkingLots.entries()) if(lot.id!=='cedar'){
    const parking=localCity(lot);addParking(parking,lot,index);
    if(lot.x===77&&lot.z===-76)addMotorcycleParking(parking);
  }
  for (const [x, z, yaw] of [[-87, -10, Math.PI], [52.5, 5, -Math.PI / 2], [8, 18, 0]]) {
    addShelter(localCity({ x, z, yaw }));
  }
  addPlayCourt(city, schoolCampus.courtX, schoolCampus.courtZ);
  addCommunityGarden(city, -30, 70);
  addDistrictFurniture(city, localCity);
  for (const [x, z] of [[21.1, -28.9], [-17, 20.55], [51.9, 62.5]]) addHydrant(city, x, z);
  for (const [x, z] of [[15.1, 36.5], [-55.2, -28.9]]) addMailbox(city, x, z);
  for (const [x, z] of [[17.5, 17.2], [24.3, 18.6]]) addCafeTable(city, x, z, 0, 0xe9a35b);
  for (const [x, z, yaw, label] of [
    [2.6, 19.15, 0, 'CITY PARK'],
    [51.15, 17.1, Math.PI / 2, 'MARKET STREET'],
  ]) addBanner(localCity({ x, z, yaw }), label);
  addNewspaperStand(localCity({ x: -10.2, z: 38.65, yaw: Math.PI }));

  for (const [x, z, yaw] of [[-55.5, 8, Math.PI / 2], [-12, -2, Math.PI / 2], [57, 65, Math.PI / 2], [73, 20.25, Math.PI]]) {
    const furniture = localCity({ x, z, yaw });
    addBench(furniture, 0, 0);
    addBin(furniture, -1.85, 0.1);
  }
  for (const [x, z] of [[-55, 13], [-38, 11], [13.2, 10], [14, -4], [53, 57], [54, 65], [52.25, -5.5], [85, 21]]) {
    addPlanter(city, x, z);
  }

  addBikeRack(localCity({ x: -13, z: 11, yaw: Math.PI / 2 }));
  addBikeRack(localCity({ x: 69, z: 20.25, yaw: Math.PI }));
}

function addDistrictFurniture(city, localCity) {
  const schoolSeat = localCity({ x: -27.0, z: -56.4, yaw: Math.PI / 2 });
  addBench(schoolSeat, 0, 0);

  for (const [x, z] of [[53.8, 9.4], [66.6, 9.4]]) {
    addPlanter(city, x, z, { color: 0xb1a286 });
  }
  addBench(localCity({ x: 57.5, z: 9.4, yaw: 0 }), 0, 0);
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

function addParking(city, { bays, depth, curbDistance, occupied, carTypes }, lotIndex) {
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
    if (occupied.includes(slot)) addCar(city, x, slotZ, carTypes[occupied.indexOf(slot)]);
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

// The existing north lot has its car row at local z=-5.65; use the
// other half at local z=3.21 (world z=-79.21), leaving a 5m centre aisle.
export const motorcycleParking=Object.freeze([-8,-6.55,-5.10,-3.65,3.65,5.10,6.55,8].map((x,i)=>({
 x,z:3.21,type:['scooter','sport','commuter','delivery'][i%4],
 color:[0x549eaa,0xc9554d,0x536e84,0xe8b85f,0xe5e4d8,0x4a78aa,0x77a66a,0xb97f54][i],
 yaw:Math.PI
})));
export function addMotorcycleParking(city){
 const {part,sign,collide}=city;
 for(const side of [-1,1]){
   const x=side*5.825;
   part('plane',0x637680,x,.113,3.21,5.85,2.88,1);
   for(let n=0;n<=4;n++)part('plane',0xf0e4c6,side*(2.925+n*1.45),.124,3.21,.065,2.80,1);
   part('plane',0xf0e4c6,x,.125,4.61,5.80,.07,1);
   // End of row wheel stops stay outside the central driving aisle.
   for(let n=0;n<4;n++)part('box',0xc4a96e,side*(3.65+n*1.45),.139,4.40,.64,.12,.16);
 }
 for(const p of motorcycleParking)renderMotorcycle(city,{...p,base:.115});
 const x=-9.65,z=5.15;
 part('pole',navy,x,1.17,z,.11,2.22,.11);
 part('box',0x245c8c,x,2.19,z,1.35,.55,.10);
 sign('MOTORCYCLE',0x245c8c,x,2.19,z+.065,1.22,.34,384,96);
 collide(x,z,.16,.16,2.47);
}
export function addCar(city,x,z,type){
  renderCivilianCar(city,{type,x,z,base:.075});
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

function addPlayCourt({ part, collide }, x, z) {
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
  // Compact basketball goals face the court. Bases remain outside the lines.
  for(const side of [-1,1]){
    const px=x+side*8.20;
    part('box',navy,px,.18,z,.48,.27,.72);
    part('pole',navy,px,1.49,z,.13,2.78,.13);
    part('box',navy,px-side*.43,2.82,z,.87,.12,.12);
    part('box',cream,px-side*.80,2.85,z,.12,.78,1.15);
    part('box',0x6e9b99,px-side*.87,2.86,z,.035,.32,.46);
    part('tire',0xc65b47,px-side*1.11,2.46,z,.51,.51,.51,{pitch:Math.PI/2});
    collide(px,z,.48,.72,2.9);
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
