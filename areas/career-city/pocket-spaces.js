import { addBench, addPlanter, addSignboard } from './props.js';
import { schoolCampus } from './layout.js';

const cream = 0xf2dfb4;
const slate = 0x455b63;
const teal = 0x3d7775;
const gold = 0xdfb069;
const greenery = [0x729853, 0x8ba95a, 0x629566];

export function addPocketSpaces(localCity) {
  addLearningGarden(localCity({ x: schoolCampus.gardenX, z: schoolCampus.gardenZ, yaw: 0 }));
  addParkingPlaza(localCity({ x: 82.8, z: -56.3, yaw: Math.PI / 2 }));
  addCycleStop(localCity({ x: 61.5, z: 4.8, yaw: Math.PI / 2 }));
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
  // The campus owns the approach; no paving protrudes past its boundary.
  part('plane', 0xf0d5a1, -1.4, 0.101, 0, 12.4, 1.7, 1);

  for (const [index, x] of [-5.45, -1.77, 1.91].entries()) {
    planterBed(city, x, -2.33, index);
    planterBed(city, x, 2.33, (index + 1) % 3);
  }
  addSignboard(city, 'SCHOOL GARDEN', -5.9, 3.61, { color: 0xa96b54, width: 2.4 });
  // Campus seating is positioned centrally by addSchoolOutdoorFurniture.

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

export function addParkingPlaza(city) {
  const { part, collide, sign } = city;
  const box=(c,x,y,z,w,h,d,opts)=>part('box',c,x,y,z,w,h,d,opts);
  // Arcade entrance is at local x=.7, z=-8.3. Keep the central
  // promenade completely clear from the facade to the public sidewalk.
  paving(part,0xd4c9b4,0,0,13.4,10.05);
  paving(part,0xded4bd,.7,-6.15,3.2,2.22);
  paving(part,0xddceb0,0,6.645,3.0,3.24);
  part('plane',0xe7ddc7,.45,.133,-.25,3.65,10.50,1);
  for(const x of [-1.43,2.33])part('plane',0x9bafad,x,.141,-.25,.095,10.40,1);
  // Raised-looking tiled seating courts, with joints rendered above
  // the base paving rather than coplanar faces.
  for(const side of [-1,1]){
    const x=side*4.32;
    part('plane',0xc4d0c9,x,.093,-.65,4.18,7.20,1);
    for(let i=0;i<6;i++)part('plane',0xa7b9b4,x,.101,-3.65+i*1.18,4.12,.028,1);
    for(let i=0;i<4;i++)part('plane',0xa7b9b4,x-1.56+i*1.04,.105,-.65,.028,7.14,1);
    // Benches flank the walkway, not the door. Slatted seat, back and arms.
    const z=-2.45;
    for(let n=0;n<4;n++)box(0xb88860,x,.56,z-.26+n*.17,2.48,.10,.15);
    for(let n=0;n<3;n++)box(0xb88860,x,.78+n*.15,z-.34,2.48,.12,.095);
    for(const e of [-1,1]){
      box(slate,x+e*1.05,.30,z,.14,.50,.57);
      box(slate,x+e*1.05,.76,z-.34,.12,.58,.11);
      box(slate,x+e*1.10,.77,z+.06,.12,.075,.55);
    }
    collide(x,z,2.52,.78,1.12);
    // Side tables and two compact stools per seating bay.
    part('round',slate,x,.31,.13,.20,.50,.20);
    part('round',woodColor,x,.60,.13,.91,.12,.91);
    collide(x,.13,.93,.93,.66);
    for(const dz of [-.94,.94]){
      part('round',slate,x,.25,.13+dz,.24,.40,.24);
      part('round',0xc29b75,x,.47,.13+dz,.52,.10,.52);
      collide(x,.13+dz,.54,.54,.53);
    }
    // Broad planters and greenery at the outer ends of the plaza.
    const px=side*5.38,pz=3.50;
    box(0x8a9b9a,px,.32,pz,1.85,.56,1.12);
    box(0x665e4c,px,.61,pz,1.67,.055,.95);
    for(let i=0;i<5;i++){
      const u=px+(i-2)*.32;
      part('crown',greenery[i%3],u,.85+.06*(i%2),pz,.48,.54,.72);
      part('crown',[0xe3a16b,0xe6b85d,0xe39ab2][i%3],u,.99,pz+.17,.18,.18,.19);
    }
    collide(px,pz,1.85,1.12,.65);
    // Sheltered seating wings with independent slim steel posts.
    for(const zz of [-3.65,1.82]){
      box(0xa6a49a,side*5.92,.16,zz,.42,.20,.42);
      box(slate,side*5.92,1.69,zz,.15,3.05,.15);
      collide(side*5.92,zz,.42,.42,3.25);
    }
    for(const zz of [-3.65,1.82]){
      box(slate,x,3.26,zz,3.88,.20,.17);
      const dx=-side*1.02,dy=.85;
      box(slate,side*5.92+dx/2,2.79,zz,Math.hypot(dx,dy),.12,.13,{roll:Math.atan2(dy,dx)});
    }
    box(slate,side*5.92,3.26,-.915,.17,.20,5.65);
    for(let i=0;i<9;i++)box(i%2?0x8ca8a8:0xa5bdba,x,3.40,-3.55+i*.66,3.87,.13,.58);
    for(const zz of [-2.65,.95])box(0xffe7b6,x,3.19,zz,1.1,.075,.16);
    // Litter bin and pedestrian lamp outside the main clear axis.
    part('pole',slate,side*6.05,.47,2.55,.48,.80,.48);
    part('pole',teal,side*6.05,.89,2.55,.54,.10,.54);
    collide(side*6.05,2.55,.54,.54,.95);
    part('pole',slate,side*3.15,1.62,4.30,.12,3.12,.12);
    box(slate,side*3.15,3.14,4.30,.48,.13,.48);
    box(0xffe7bb,side*3.15,3.04,4.30,.35,.11,.35);
    collide(side*3.15,4.30,.20,.20,3.21);
  }
}
const woodColor=0xb88860;

function addCycleStop(city) {
  const { part, collide } = city;
  paving(part, 0xd9c7a3, 0, 0, 6.45, 10.3);
  paving(part, 0xe4d2ae, 0, 7.2, 2, 4.0);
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
