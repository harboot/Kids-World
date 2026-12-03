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
  function cabinet(base,x,z,w,h,d,facing=1){
    solid(base,metal,x,z,w,h,d);
    for(const side of [-1,1]){
      box(base,blue,x+side*w/4,h/2,z+facing*(d/2+0.02),w/2-0.045,h-0.14,0.04);
      box(base,dark,x+side*0.08,h*0.55,z+facing*(d/2+0.06),0.045,0.17,0.045);
    }
    box(base,navy,x,h+0.035,z,w+0.04,0.07,d+0.04);
  }
  function desk(base,x,z,w=2.0,d=0.83){
    for(const side of [-1,1])box(base,metal,x+side*(w/2-0.12),0.43,z,0.15,0.86,d-0.06);
    box(base,wood,x,0.91,z,w,0.12,d);
    if(base===curb)collide(x,z,w,d,base+0.97);else blockers.push({x,z,w,d});
  }
  function chair(base,x,z,facing=1){
    solid(base,navy,x,z,0.50,0.44,0.50);
    box(base,blue,x,0.72,z+facing*0.21,0.49,0.49,0.12);
  }
  function workstation(base,x,z){
    desk(base,x,z,1.92,0.79);
    box(base,dark,x,1.24,z-0.19,0.73,0.45,0.12);
    box(base,0x79a5b1,x,1.24,z-0.115,0.64,0.36,0.025);
    box(base,metal,x,1.01,z-0.19,0.28,0.08,0.24);
    box(base,dark,x,1.00,z+0.15,0.53,0.045,0.21);
    box(base,white,x+0.67,1.00,z+0.08,0.27,0.045,0.31);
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
  // Upstairs rooms open onto a broad corridor reached from the stair landing.
  function split(l,r,z,door,width){
    for(const [a,b] of [[l,door-width/2],[door+width/2,r]])if(b>a)wall(deck,(a+b)/2,z,b-a,0.19);
    for(const side of [-1,1])box(deck,navy,door+side*width/2,1.19,z,0.09,2.38,0.23);
    box(deck,navy,door,2.43,z,width+0.1,0.10,0.23);
  }
  split(-11.10,-0.85,-5.55,-5.9,1.75);split(-0.85,8.95,-5.55,4.6,1.75);
  wall(deck,-0.85,(cb-5.55)/2,0.19,-5.55-cb);
  split(-11.10,-0.85,-1.70,-5.4,1.75);split(-0.85,8.95,-1.70,4.6,1.75);
  wall(deck,-0.85,0.52,0.19,4.44);
  plane(deck,0xaabfc9,-5.9,-8.03,6.9,3.55);
  desk(deck,-5.9,-8.10,4.05,1.35);
  for(const x of [-7.3,-5.9,-4.5]){chair(deck,x,-7.04,1);chair(deck,x,-9.16,-1);}
  chair(deck,-8.35,-8.10);chair(deck,-3.45,-8.10);
  for(const x of [-7.0,-5.8,-4.6])box(deck,white,x,1.00,-8.0,0.32,0.045,0.29);
  box(deck,navy,-5.9,1.91,back+0.45,3.65,1.50,0.10);
  box(deck,0x7898a6,-5.9,1.92,back+0.52,3.43,1.28,0.035);
  for(const x of [0.3,1.25,2.2,3.15,4.1,5.05,6.0])cabinet(deck,x,back+0.72,0.83,2.04,0.60);
  desk(deck,5.4,-8.10,2.2,0.88);box(deck,white,5.0,0.99,-8.15,0.65,0.04,0.38);chair(deck,5.4,-7.1);
  workstation(deck,-8.6,0.24);workstation(deck,-3.8,0.24);workstation(deck,1.1,0.24);workstation(deck,6.2,0.24);
  for(const x of [-9.9,-7.8,-5.7])cabinet(deck,x,front-0.73,0.90,1.57,0.56,-1);
  for(const x of [1.0,2.1,3.2])cabinet(deck,x,front-0.73,0.94,1.65,0.58,-1);
  for(const [x,z] of [[-5.9,-8.1],[4.2,-8.2],[-5.9,0.8],[4.2,0.8],[0,-3.6],[7.4,-3.6]])lamp(deck,x,z,3.25);
}
