import { parkingLots } from './layout.js';
import { addCar } from './street-furniture.js';

const stone=0xb4ad9d,cap=0xe4d8bf,deep=0x385960,teal=0x568e91,cream=0xf1dfb7;

export function addCedarFrontage(city,localCity){
 const {part,collide,sign}=city;
 const lot=parkingLots.find(l=>l.id==='cedar'), x=lot.x,z=lot.z;
 const box=(c,x,y,z,w,h,d,options)=>part('box',c,x,y,z,w,h,d,options);
 const plane=(c,x,z,w,d,y=.075)=>part('plane',c,x,y,z,w,d,1);
 const left=-4.72,right=7.45,north=-70.68,south=-62.85;
 const gateNorth=z-1.85,gateSouth=z+1.85;
 const exitNorth=-66.25,exitSouth=-64.45;
 plane(0x52636b,x,z,11.8,7.55);
 plane(0x52636b,-5.7,z,2.6,6.2,.083);
 // Two marked bays against the rear of the car court; one stays free.
 for(const v of [-3.02,0,3.02])plane(0xf2e4bd,4.2,z+v,5.45,.09,.096);
 plane(0xf2e4bd,6.91,z,.10,6.04,.102);
 for(const v of [-1.51,1.51])box(cap,6.62,.12,z+v,.20,.19,1.48);
 addCar(localCity(lot),1.51,-2.65,lot.carTypes[0]);
 function pier(px,pz){
   box(stone,px,.52,pz,.34,1.04,.34);
   box(cap,px,1.10,pz,.43,.13,.43);
   collide(px,pz,.34,.34,1.165);
 }
 function fence(ax,az,bx,bz){
   const len=Math.hypot(bx-ax,bz-az);if(len<.25)return;
   const px=(ax+bx)/2,pz=(az+bz)/2,yaw=Math.atan2(az-bz,bx-ax);
   box(stone,px,.42,pz,len,.84,.24,{yaw});
   box(cap,px,.88,pz,len,.12,.31,{yaw});
   // Recessed-looking mortar accents on top of the base face.
   const n=Math.max(1,Math.floor(len/.76));
   for(let i=1;i<n;i++){
     const f=i/n,xx=ax+(bx-ax)*f,zz=az+(bz-az)*f;
     box(0xa29a8b,xx,.40,zz,Math.abs(bx-ax)>0?.026:.248,.75,Math.abs(bx-ax)>0?.248:.026);
   }
   collide(px,pz,Math.abs(bx-ax)+.24,Math.abs(bz-az)+.24,.94);
 }
 // Stone perimeter; driveway, apartment entry and pedestrian link have open gaps.
 fence(left,north,right,north);
 fence(left,north,left,gateNorth);
 fence(left,gateSouth,left,south);
 fence(right,north,right,exitNorth);
 fence(right,exitSouth,right,south);
 fence(left,south,.0,south);
 fence(2.15,south,right,south);
 for(const [px,pz] of [[left,north],[right,north],[left,south],[right,south],
   [left,gateNorth],[left,gateSouth],[right,exitNorth],[right,exitSouth],[0,south],[2.15,south]])pier(px,pz);
 // Security cabin sits beside the gate rather than in the vehicle lane.
 const sx=-3.45,sz=-69.62;
 box(cap,sx,.075,sz,1.65,.15,1.45);
 box(cream,sx,1.09,sz,1.47,1.88,1.29);
 box(deep,sx,2.14,sz,1.88,.20,1.65);
 box(teal,sx,2.29,sz,1.72,.10,1.48);
 box(0x7ab8c0,sx,1.49,sz+.656,1.16,.68,.045);
 box(deep,sx,1.49,sz+.688,.055,.68,.035);
 box(0x7ab8c0,sx-.745,1.49,sz,.045,.68,.98);
 box(0x59757b,sx+.746,1.02,sz,.045,1.55,.64);
 box(0xe6ac54,sx+.78,1.03,sz+.21,.04,.10,.09);
 sign('SECURITY',deep,sx,1.99,sz+.67,1.30,.25,256,64);
 collide(sx,sz,1.65,1.45,2.39);
 // Portal rests raised to leave a permanently usable driveway.
 const px=-4.11,pz=gateNorth+.12,arm=3.22,a=1.28;
 box(0xe6a74a,px,.57,pz,.46,1.05,.38);
 box(deep,px,1.14,pz,.48,.16,.40);
 for(let i=0;i<8;i++){
   const t=(i+.5)*arm/8;
   box(i%2?0xf2ead9:0xd65146,px,1.16+Math.sin(a)*t,pz+Math.cos(a)*t,.12,.13,arm/8-.003,{pitch:-a});
 }
 collide(px,pz,.46,.38,1.22);
 // Small sign and pedestrian connection to the covered walkway.
 box(deep,6.85,1.05,gateSouth,.10,1.9,.10);
 box(0x2f6d8f,6.85,1.90,gateSouth,.12,.63,.80);
 sign('P',0x2f6d8f,6.78,1.90,gateSouth,.65,.49,128,128,-Math.PI/2);
 collide(6.85,gateSouth,.13,.13,2.22);
 plane(0xdac9aa,1.075,-62.15,1.82,1.5,.079);
 plane(0xdac9aa,7.1,-65.3,1.5,1.65,.082);
 
 // Covered pedestrian spine between Cedar and HARBOOT, toward the koi garden.
 const cz=-61.23,start=-4.35,end=21.65,half=.99;
 const segments=8,len=(end-start)/segments;
 const roofY=u=>3.22+.47*(1-(u/half)**2);
 for(let i=0;i<segments;i++){
   const cx=start+(i+.5)*len;
   for(let j=0;j<8;j++){
     const u=-half+2*half*j/8,v=-half+2*half*(j+1)/8;
     const y0=roofY(u),y1=roofY(v);
     box(j%2?0x9fcac4:0xb7dcd2,cx,(y0+y1)/2,cz+(u+v)/2,len-.018,.075,Math.hypot(v-u,y1-y0)+.012,
       {pitch:-Math.atan2(y1-y0,v-u)});
   }
 }
 for(let i=0;i<=segments;i++){
   const cx=start+i*len;
   for(const side of [-1,1]){
     const pz=cz+side*.90;
     box(cap,cx,.11,pz,.28,.22,.25);
     box(deep,cx,1.71,pz,.13,3.18,.13);
     box(cream,cx,3.12,pz,.23,.18,.21);
     collide(cx,pz,.28,.25,3.22);
   }
   for(let j=0;j<8;j++){
     const u=-half+2*half*j/8,v=-half+2*half*(j+1)/8;
     const y0=roofY(u),y1=roofY(v);
     box(deep,cx,(y0+y1)/2-.055,cz+(u+v)/2,.09,.10,Math.hypot(v-u,y1-y0)+.025,
       {pitch:-Math.atan2(y1-y0,v-u)});
   }
   if(i<segments){
     const mx=cx+len/2;
     box(deep,mx,3.13,cz,len*.48,.095,.20);
     box(0xffedba,mx,3.066,cz,len*.43,.043,.15);
   }
 }
 for(const side of [-1,1])box(teal,(start+end)/2,3.18,cz+side*.97,end-start,.12,.12);
 for(const [px,yaw] of [[start,-Math.PI/2],[end,Math.PI/2]]){
   box(deep,px,2.95,cz,.12,.36,1.48);
   sign('GARDEN WALK',deep,px+(yaw<0?-.075:.075),2.95,cz,1.34,.25,256,64,yaw);
 }
}
