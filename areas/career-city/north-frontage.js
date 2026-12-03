import { infillLots, northFrontage, worldPoint } from './layout.js';
import { renderFlower, renderShrub, renderGrass } from '../../core/objects/vegetation.js';

const rail=0x50636a, post=0xe5d4b3, cap=0xa59b85, lawn=0x83ac69, path=0xdac9aa;
export function addNorthFrontage(city){
 const {part,collide}=city;
 const homes=infillLots.filter(l=>l.frontage==='north-home').sort((a,b)=>a.x-b.x);
 const towers=infillLots.filter(l=>l.frontage==='north-tower');
 const {sidewalkZ,fenceZ,houseFrontZ,rearFenceZ,plotWidth}=northFrontage;
 const half=plotWidth/2, fenceH=1.02;
 const left=homes[0].x-half,right=homes.at(-1).x+half;
 const ground=(t,x,z,w,d,y=.023)=>part('plane',t,x,y,z,w,d,1);
 const walk=(x,a,b,w)=>ground(path,x,(a+b)/2,w,b-a,.061);
 function fencePost(x,z){
   part('box',post,x,.52,z,.23,1.04,.23);
   part('box',cap,x,1.075,z,.29,.10,.29);
   collide(x,z,.23,.23,1.125);
 }
 function panel(x1,z1,x2,z2){
   const dx=x2-x1,dz=z2-z1,len=Math.hypot(dx,dz),yaw=Math.atan2(-dz,dx);
   if(len<.30)return;
   const x=(x1+x2)/2,z=(z1+z2)/2;
   // A masonry plinth and thin metal pickets. No duplicate rails at joins.
   part('box',post,x,.15,z,len,.30,.14,{yaw});
   for(const y of [.45,.90])part('box',rail,x,y,z,len,.065,.065,{yaw});
   const count=Math.max(1,Math.floor(len/.29));
   for(let i=0;i<count;i++){
     const t=(i+.5)/count;
     part('box',rail,x1+dx*t,.65,z1+dz*t,.045,.66,.045);
   }
   collide(x,z,Math.abs(dx)+.14,Math.abs(dz)+.14,fenceH);
 }
 // Single continuous lawn, separate door-aligned paths for each house.
 ground(lawn,(left+right)/2,(fenceZ+rearFenceZ)/2,right-left,rearFenceZ-fenceZ);
 // One fence at each boundary (four total, including the two outer sides).
 for(let i=0;i<=homes.length;i++){
   const x=left+i*plotWidth;
   panel(x,fenceZ,x,rearFenceZ);
   fencePost(x,fenceZ);fencePost(x,rearFenceZ);
   if(i<homes.length)panel(x+.13,rearFenceZ,x+plotWidth-.13,rearFenceZ);
 }
 for(const [i,lot] of homes.entries()){
   const [doorX]=worldPoint(lot,-lot.width*.24,lot.depth/2);
   const l=lot.x-half,r=lot.x+half,opening=1.65;
   const a=doorX-opening/2,b=doorX+opening/2;
   panel(l+.13,fenceZ,a-.12,fenceZ);
   panel(b+.12,fenceZ,r-.13,fenceZ);
   fencePost(a-.12,fenceZ);fencePost(b+.12,fenceZ);
   // Open entry aligns with the actual offset door, not the house centre.
   walk(doorX,sidewalkZ,houseFrontZ+.01,1.43);
   for(const side of [-1,1]){
     const x=lot.x+side*3.8;
     if(Math.abs(x-doorX)<1.2)continue;
     renderShrub({part},{x,z:fenceZ+1.02,size:.53,species:'flowering',variant:i+side+1});
     for(let j=0;j<3;j++)renderFlower({part},{x:x+.16*(j-1),z:fenceZ+1.70,size:.27,
       species:['daisy','tulip','lavender'][(i+j)%3],variant:i+j});
   }
   renderGrass({part},{x:lot.x-2.9,z:houseFrontZ-1.65,size:.23,species:'meadow',variant:i});
   // Small mailbox on the gate post without reducing the clear opening.
   part('box',rail,a-.38,.90,fenceZ+.22,.31,.24,.23);
   part('box',0xf5e7c9,a-.38,.94,fenceZ+.092,.20,.045,.015);
 }
 // Towers have an aligned landscape setback and a wide unobstructed path.
 for(const [i,lot] of towers.entries()){
   const front=lot.z-lot.depth/2, w=lot.width;
   ground(lawn,lot.x,(sidewalkZ+front)/2,w+.16,front-sidewalkZ);
   walk(lot.x,sidewalkZ,front+.01,2.9);
   for(const side of [-1,1]){
     const x=lot.x+side*(w/2-1.15),z=(sidewalkZ+front)/2;
     const bedW=1.38,bedD=2.45;
     part('box',0xb5a48b,x,.13,z,bedW,.26,bedD);
     part('box',0x806c51,x,.27,z,bedW-.16,.025,bedD-.16);
     collide(x,z,bedW,bedD,.27);
     for(let j=0;j<3;j++){
       renderShrub({part},{x,z:z+(j-1)*.67,base:.29,size:.48,species:j===1?'flowering':'round',variant:i+j});
       renderFlower({part},{x:x+.32,z:z+(j-1)*.67,base:.29,size:.32,species:'tulip',variant:i+j});
     }
   }
 }
}
