import { curb } from './streets.js';
const navy=0x354c6d,metal=0x697e88,white=0xe8e4d5,wood=0xb28c67,blue=0x6a91b5,dark=0x303f49,pale=0xb6c7d1;
export function furnishPoliceStation(city,{deck,back,front,blockers}){
  const {part,collide}=city;
  const box=(base,t,x,y,z,w,h,d)=>part('box',t,x,base+y,z,w,h,d);
  const solid=(base,t,x,z,w,h,d)=>{
    box(base,t,x,h/2,z,w,h,d);
    if(base===curb)collide(x,z,w,d,base+h);else blockers.push({x,z,w,d});
  };
  const wall=(base,x,z,w,d)=>solid(base,pale,x,z,w,base===curb?3.86:3.40,d);
  const plane=(base,t,x,z,w,d)=>part('plane',t,x,base+0.012,z,w,d,1);
  // Small props share the static city batches. All floor furniture registers
  // a collision footprint; wall and desktop details stay within that footprint.
  function mug(base,x,y,z,t=white){
    part('round',t,x,base+y+0.072,z,0.13,0.144,0.13);
    part('round',0x5b4033,x,base+y+0.146,z,0.096,0.012,0.096);
    part('tire',t,x+0.085,base+y+0.075,z,0.085,0.085,0.085,{yaw:Math.PI/2});
  }
  function folders(base,x,y,z,count=4){
    for(let i=0;i<count;i++){
      const t=[0x8aafbb,0xc5a16d,0x8d9a82,0x697d9e][i%4];
      box(base,t,x+i*0.105,y+0.145,z,0.085,0.29,0.30);
      box(base,white,x+i*0.105,y+0.18,z+0.157,0.052,0.10,0.014);
    }
  }
  function paper(base,x,y,z){
    box(base,0xd0b388,x,y+0.022,z,0.30,0.044,0.39);
    box(base,white,x,y+0.049,z,0.26,0.010,0.34);
    for(let i=0;i<3;i++)box(base,0x9daeb4,x,y+0.057,z-0.075+i*0.050,0.17,0.006,0.012);
  }
  function plant(base,x,z){
    solid(base,0x857c6c,x,z,0.39,0.42,0.39);
    part('round',0x5d5748,x,base+0.43,z,0.34,0.03,0.34);
    part('pole',0x637550,x,base+0.77,z,0.06,0.67,0.06);
    for(let i=0;i<6;i++){
      const a=i*2.39996;
      part('crown',i%2?0x739755:0x527d52,x+Math.cos(a)*0.16,base+0.64+i*0.08,z+Math.sin(a)*0.16,0.30,0.31,0.30);
    }
  }
  function board(base,x,y,z,w,h){
    box(base,navy,x,y,z,w,h,0.10);
    box(base,0xd2c4a4,x,y,z+0.063,w-0.12,h-0.12,0.028);
    for(let i=0;i<4;i++){
      const u=x+(i-1.5)*w/5,v=y+(i%2?0.13:-0.10);
      box(base,i%2?0xe8d8a4:0xf1eee2,u,v,z+0.085,w/6,h*0.44,0.014);
      box(base,0x9a6752,u,v+h*0.17,z+0.096,0.04,0.04,0.013);
    }
  }
  function cabinet(base,x,z,w,h,d,facing=1){
    solid(base,metal,x,z,w,h,d);
    for(const side of [-1,1]){
      box(base,blue,x+side*w/4,h/2,z+facing*(d/2+0.02),w/2-0.045,h-0.14,0.04);
      box(base,dark,x+side*0.08,h*0.55,z+facing*(d/2+0.06),0.045,0.17,0.045);
    }
    box(base,navy,x,h+0.035,z,w+0.04,0.07,d+0.04);
    box(base,dark,x,0.065,z+facing*(d/2+0.024),w-0.09,0.13,0.034);
    for(const side of [-1,1])for(let i=0;i<3;i++)box(base,navy,x+side*w/4,h-0.24-i*0.048,z+facing*(d/2+0.044),w*0.26,0.018,0.012);
  }
  function desk(base,x,z,w=2.0,d=0.83){
    for(const side of [-1,1])box(base,metal,x+side*(w/2-0.12),0.43,z,0.15,0.86,d-0.06);
    box(base,wood,x,0.91,z,w,0.12,d);
    if(base===curb)collide(x,z,w,d,base+0.97);else blockers.push({x,z,w,d});
  }
  function chair(base,x,z,facing=1){
    // Open chair frame rather than a solid cube.
    for(const u of [-0.19,0.19])for(const v of [-0.19,0.19])box(base,metal,x+u,0.20,z+v,0.052,0.40,0.052);
    box(base,navy,x,0.43,z,0.50,0.10,0.50);
    box(base,metal,x,0.65,z+facing*0.21,0.06,0.39,0.06);
    box(base,blue,x,0.78,z+facing*0.21,0.49,0.38,0.12);
    if(base===curb)collide(x,z,0.50,0.50,base+0.97);else blockers.push({x,z,w:0.50,d:0.50});
  }
  function workstation(base,x,z){
    desk(base,x,z,1.92,0.79);
    box(base,dark,x,1.24,z-0.19,0.73,0.45,0.12);
    box(base,0x79a5b1,x,1.24,z-0.115,0.64,0.36,0.025);
    box(base,metal,x,1.01,z-0.19,0.28,0.08,0.24);
    box(base,dark,x,1.00,z+0.15,0.53,0.045,0.21);
    box(base,white,x+0.67,1.00,z+0.08,0.27,0.045,0.31);
    box(base,dark,x-0.66,0.47,z-0.08,0.24,0.56,0.44);
    box(base,0x8da7b2,x-0.66,0.57,z+0.15,0.13,0.028,0.025);
    box(base,metal,x+0.48,1.005,z+0.19,0.11,0.055,0.16);
    mug(base,x-0.66,0.97,z-0.18,0x8eacbd);
    chair(base,x,z+0.88);
  }
  function lamp(base,x,z,h){
    box(base,navy,x,h,z,2.0,0.10,0.34);box(base,0xffefca,x,h-0.075,z,1.78,0.055,0.25);
  }
  // Garage storage stays at the rear; the central patrol-car lane is clear.
  for(const z of [-8.8,-1.0])lamp(curb,-8.55,z,3.71);
  for(const x of [-10.15,-9.25,-8.35])cabinet(curb,x,back+0.72,0.78,1.87,0.57);
  desk(curb,-6.0,back+0.87,1.65,0.81);
  box(curb,dark,-6.2,1.05,back+0.88,0.43,0.17,0.31);
  for(const x of [-10.25,-6.7])for(const z of [-2.6,0.2])plane(curb,0xe2bd6b,x,z,0.10,2.35);
  for(const z of [-5.5,-4.75]){
    part('round',0x414d57,-10.78,curb+0.055,z,0.46,0.11,0.46);
    part('roof',0xe69141,-10.78,curb+0.30,z,0.32,0.46,0.32);
  }
  // Garage details mounted on the back wall and existing workbench.
  board(curb,-6.0,2.27,back+0.49,1.55,1.02);
  for(const x of [-6.60,-6.27,-5.94,-5.61]){
    box(curb,metal,x,1.53,back+0.53,0.07,0.34,0.07);
    box(curb,dark,x,1.72,back+0.56,0.17,0.10,0.08);
  }
  box(curb,0x9b4f3f,-5.60,1.12,back+0.91,0.40,0.27,0.35);
  box(curb,dark,-5.60,1.27,back+0.91,0.18,0.06,0.08);
  for(const y of [2.20,2.65])box(curb,metal,-9.25,y,back+0.67,2.50,0.07,0.39);
  for(const x of [-10.1,-9.48,-8.85]){
    box(curb,0x9ba8a5,x,2.37,back+0.68,0.43,0.27,0.31);
    box(curb,dark,x,2.39,back+0.845,0.17,0.045,0.025);
  }
  // Two holding cells, set back from the front office and behind a clear corridor.
  const cf=-6.8,cb=back+0.4,cl=-3.0,cm=0.8,cr=4.7;
  for(const x of [cl,cm,cr])wall(curb,x,(cb+cf)/2,0.19,cf-cb);
  for(const [l,r] of [[cl,cm],[cm,cr]]){
    const x=(l+r)/2,w=r-l;
    for(const y of [0.10,1.32,2.52])box(curb,navy,x,y,cf,w,0.10,0.13);
    const n=Math.ceil(w/0.24);
    for(let i=0;i<=n;i++)box(curb,metal,l+i*w/n,1.33,cf,0.075,2.55,0.075);
    collide(x,cf,w,0.17,curb+2.60);
    for(const side of [-1,1])box(curb,navy,x+side*0.58,1.34,cf+0.025,0.09,2.48,0.13);
    box(curb,navy,x,1.16,cf+0.11,0.19,0.14,0.11);
    solid(curb,metal,l+0.72,cb+1.25,0.88,0.40,1.96);
    box(curb,pale,l+0.72,0.47,cb+1.25,0.83,0.13,1.90);
    box(curb,white,l+0.72,0.56,cb+0.51,0.67,0.09,0.36);
    solid(curb,white,r-0.54,cb+0.56,0.48,0.64,0.53);
    part('round',white,r-0.54,curb+0.36,cb+0.97,0.56,0.25,0.68);
    part('round',metal,r-0.54,curb+0.49,cb+1.00,0.32,0.025,0.36);
    // Cell details: folded blanket, toilet tank, flush button and compact basin.
    box(curb,0x8195a4,l+0.72,0.59,cb+1.68,0.82,0.10,0.76);
    box(curb,white,r-0.54,0.69,cb+0.56,0.48,0.14,0.52);
    box(curb,metal,r-0.54,0.78,cb+0.59,0.12,0.025,0.10);
    box(curb,metal,r-0.64,1.08,cb+0.20,0.64,0.17,0.37);
    box(curb,white,r-0.64,1.18,cb+0.23,0.49,0.04,0.28);
    box(curb,metal,r-0.64,1.31,cb+0.13,0.055,0.25,0.055);
    box(curb,metal,r-0.64,1.42,cb+0.22,0.055,0.055,0.20);
    for(let i=0;i<5;i++)box(curb,metal,x,2.72+i*0.072,cb+0.08,0.63,0.035,0.04);
    lamp(curb,x,cb+1.75,3.68);
  }
  plane(curb,0xb3c4ca,2.2,0.9,10.7,3.4);
  desk(curb,3.9,0.15,3.6,0.92);
  box(curb,navy,3.9,0.50,0.65,3.60,0.91,0.09);
  box(curb,white,3.9,1.00,0.47,3.65,0.075,0.30);
  box(curb,dark,3.25,1.28,0.04,0.72,0.45,0.13);
  box(curb,0x7fa6b4,3.25,1.28,0.123,0.61,0.34,0.025);
  box(curb,white,4.70,1.08,0.36,0.38,0.05,0.29);
  for(const x of [-2.8,-1.7,-0.6])chair(curb,x,1.98);
  workstation(curb,-1.9,-3.52);workstation(curb,2.20,-3.52);
  for(const x of [5.85,6.77,7.69])cabinet(curb,x,back+0.72,0.80,1.93,0.56);
  for(const [x,z] of [[-2.1,0.3],[4.3,-3.9],[7.5,-7.3]])lamp(curb,x,z,3.71);
  // Reception and office accessories, along existing furniture or wall edges.
  mug(curb,3.95,0.97,0.06,0xd1e1e4);
  paper(curb,4.47,1.04,0.34);
  box(curb,dark,5.30,1.08,0.10,0.34,0.15,0.24);
  box(curb,metal,5.30,1.19,0.10,0.26,0.07,0.09);
  for(const x of [-2.8,-1.7,-0.6])box(curb,0x9bb1bf,x,0.49,1.98,0.43,0.055,0.43);
  plant(curb,7.05,2.48);
  solid(curb,metal,-3.82,1.72,0.38,0.53,0.38);
  box(curb,dark,-3.82,0.55,1.72,0.40,0.05,0.40);
  for(const x of [6.20,7.15])folders(curb,x,2.04,back+0.72,4);
  board(curb,6.7,2.62,back+0.48,2.75,0.92);
  // Upstairs: an L-shaped public corridor wraps around the smaller records room.
  // The stair landing is outside the room and connects directly to the hallway.
  function split(l,r,z,door,width){
    for(const [a,b] of [[l,door-width/2],[door+width/2,r]])if(b>a)wall(deck,(a+b)/2,z,b-a,0.19);
    for(const side of [-1,1])box(deck,navy,door+side*width/2,1.19,z,0.09,2.38,0.23);
    box(deck,navy,door,2.43,z,width+0.1,0.10,0.23);
  }
  const recordsRight=7.10;
  split(-11.10,-0.85,-5.55,-5.9,1.75);split(-0.85,recordsRight,-5.55,4.6,1.75);
  wall(deck,-0.85,(cb-5.55)/2,0.19,-5.55-cb);
  wall(deck,recordsRight,(cb-5.55)/2,0.19,-5.55-cb);
  plane(deck,0xb4c2c8,0,-3.61,17.5,2.75);
  plane(deck,0xb4c2c8,9.10,-6.50,3.55,2.70);
  // The landing and turn are intentionally free of furniture.
  split(-11.10,-0.85,-1.70,-5.4,1.75);split(-0.85,8.95,-1.70,4.6,1.75);
  wall(deck,-0.85,0.52,0.19,4.44);
  plane(deck,0xaabfc9,-5.9,-8.03,6.9,3.55);
  desk(deck,-5.9,-8.10,4.05,1.35);
  for(const x of [-7.3,-5.9,-4.5]){chair(deck,x,-7.04,1);chair(deck,x,-9.16,-1);}
  chair(deck,-8.35,-8.10);chair(deck,-3.45,-8.10);
  for(const x of [-7.0,-5.8,-4.6]){
    paper(deck,x,0.97,-8.0);
    mug(deck,x+0.31,0.97,-8.38);
  }
  box(deck,dark,-5.9,1.03,-8.38,0.32,0.09,0.16);
  box(deck,metal,-5.9,1.087,-8.38,0.20,0.025,0.07);
  cabinet(deck,-9.90,back+0.72,1.26,1.08,0.60);
  folders(deck,-10.15,1.15,back+0.72,5);
  plant(deck,-10.63,-6.08);
  box(deck,navy,-5.9,1.91,back+0.45,3.65,1.50,0.10);
  box(deck,0x7898a6,-5.9,1.92,back+0.52,3.43,1.28,0.035);
  for(const x of [0.3,1.25,2.2,3.15,4.1,5.05,6.0]){
    cabinet(deck,x,back+0.72,0.83,2.04,0.60);
    if(x<5.1)folders(deck,x-0.24,2.11,back+0.72,4);
  }
  // Low evidence sorting shelf against the west partition, away from the door.
  solid(deck,metal,-0.18,-7.66,0.57,0.98,1.42);
  box(deck,wood,-0.18,1.02,-7.66,0.61,0.08,1.47);
  for(const z of [-7.99,-7.35]){
    box(deck,0xc0a078,-0.18,1.26,z,0.42,0.38,0.52);
    box(deck,white,0.039,1.28,z,0.018,0.13,0.25);
  }
  desk(deck,5.4,-8.10,2.2,0.88);box(deck,white,5.0,0.99,-8.15,0.65,0.04,0.38);chair(deck,5.4,-7.1);
  workstation(deck,-8.6,0.24);workstation(deck,-3.8,0.24);workstation(deck,1.1,0.24);workstation(deck,6.2,0.24);
  for(const x of [-9.9,-7.8,-5.7])cabinet(deck,x,front-0.73,0.90,1.57,0.56,-1);
  for(const x of [1.0,2.1,3.2])cabinet(deck,x,front-0.73,0.94,1.65,0.58,-1);
  // Both upper offices get desktop accessories, storage and noticeboards.
  for(const x of [-8.6,-3.8,1.1,6.2])paper(deck,x+0.56,0.97,0.38);
  for(const x of [-9.9,-7.8,-5.7])folders(deck,x-0.24,1.64,front-0.73,4);
  for(const x of [1.0,2.1,3.2])folders(deck,x-0.24,1.72,front-0.73,4);
  board(deck,-8.7,1.92,-1.57,2.1,1.03);
  board(deck,1.8,1.92,-1.57,2.1,1.03);
  plant(deck,-10.65,-0.95);
  plant(deck,7.65,2.36);
  // Wall-mounted corridor notices on the room side, never in the stair path.
  board(deck,-2.8,1.81,-5.42,1.55,0.87);
  board(deck,1.9,1.81,-5.42,1.55,0.87);
  for(const [x,z] of [[-5.9,-8.1],[4.2,-8.2],[-5.9,0.8],[4.2,0.8],[0,-3.6],[7.4,-3.6],[9.0,-6.6]])lamp(deck,x,z,3.25);
}
