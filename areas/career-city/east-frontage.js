import { infillLots, eastFrontage, worldPoint } from './layout.js';
import { renderFlower, renderShrub, renderGrass } from '../../core/objects/vegetation.js';

export function addEastFrontage(city){
 const {part,collide}=city;
 const {sidewalkX,fenceX,frontX,rearFenceX,plotWidth}=eastFrontage;
 const lots=infillLots.filter(l=>l.frontage==='east-home').sort((a,b)=>a.z-b.z);
 const first=lots[0].z-plotWidth/2,last=lots.at(-1).z+plotWidth/2;
 const stone=0xe2d2b4,metal=0x50636a;
 const plane=(c,x,z,w,d,y)=>part('plane',c,x,y,z,w,d,1);
 plane(0x83ac69,(rearFenceX+fenceX)/2,(first+last)/2,fenceX-rearFenceX,last-first,.023);
 function post(x,z){
   part('box',stone,x,.52,z,.23,1.04,.23);
   part('box',0xa59b85,x,1.075,z,.29,.10,.29);
   collide(x,z,.23,.23,1.125);
 }
 function panel(x1,z1,x2,z2){
   const dx=x2-x1,dz=z2-z1,len=Math.hypot(dx,dz);
   if(len<.3)return;
   const x=(x1+x2)/2,z=(z1+z2)/2,yaw=Math.atan2(-dz,dx);
   part('box',stone,x,.15,z,len,.30,.14,{yaw});
   for(const y of [.45,.90])part('box',metal,x,y,z,len,.065,.065,{yaw});
   const count=Math.max(1,Math.floor(len/.30));
   for(let i=0;i<count;i++){
     const t=(i+.5)/count;part('box',metal,x1+dx*t,.65,z1+dz*t,.045,.66,.045);
   }
   collide(x,z,Math.abs(dx)+.14,Math.abs(dz)+.14,1.02);
 }
 for(let i=0;i<=lots.length;i++){
   const z=first+i*plotWidth;
   panel(rearFenceX+.13,z,fenceX-.13,z);post(rearFenceX,z);post(fenceX,z);
   if(i<lots.length)panel(rearFenceX,z+.13,rearFenceX,z+plotWidth-.13);
 }
 for(const [i,lot] of lots.entries()){
   const [,doorZ]=worldPoint(lot,-lot.width*.24,lot.depth/2);
   const a=doorZ-.825,b=doorZ+.825;
   panel(fenceX,lot.z-plotWidth/2+.13,fenceX,a-.12);
   panel(fenceX,b+.12,fenceX,lot.z+plotWidth/2-.13);
   post(fenceX,a-.12);post(fenceX,b+.12);
   plane(0xdac9aa,(frontX+sidewalkX)/2,doorZ,sidewalkX-frontX,1.43,.061);
   for(const side of [-1,1]){
     const z=lot.z+side*3.65;
     if(Math.abs(z-doorZ)<1.4)continue;
     renderShrub({part},{x:fenceX-1.0,z,size:.55,species:'flowering',variant:i+side+1});
     for(let j=0;j<4;j++)renderFlower({part},{x:fenceX-1.7,z:z+(j-1.5)*.18,size:.26,
       species:['tulip','daisy','lavender','rose'][j],variant:i+j});
   }
   renderGrass({part},{x:frontX+1.3,z:lot.z-2.8,size:.26,species:'meadow',variant:i});
   part('box',metal,fenceX-.24,.90,a-.36,.23,.24,.31);
   part('box',0xf5e7c9,fenceX-.112,.94,a-.36,.015,.045,.20);
 }
}
