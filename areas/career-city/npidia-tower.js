import { curb } from './streets.js';
import { addSolarPanels } from './roof-details.js';

export function addNpidiaTower(city,width,depth,floors){
 const {part,sign,collide}=city;
 const dark=0x24343e,metal=0x526671,glass=[0x447786,0x386472,0x548797],lime=0x9bd64d,green=0x5b9d52;
 const box=(c,x,y,z,w,h,d,o)=>part('box',c,x,y,z,w,h,d,o);
 const lobby=5.0,rise=3.25,top=curb+lobby+(floors-1)*rise,shaftW=width-.8,shaftD=depth-.8;
 // Tall stepped glass tower on a grounded podium, with a clear structural silhouette.
 box(dark,0,curb+lobby/2,0,width,lobby,depth);
 box(0x314a55,0,(curb+lobby+top)/2,0,shaftW,top-curb-lobby,shaftD);
 collide(0,0,width,depth,top+1.1);
 box(metal,0,curb/2,0,width+.18,curb,depth+.18);
 box(metal,0,curb+lobby,0,width+.16,.30,depth+.16);
 const sides=[[0,depth/2,0,width],[0,-depth/2,Math.PI,width],[width/2,0,Math.PI/2,depth],[-width/2,0,-Math.PI/2,depth]];
 for(const [x,z,yaw,span] of sides){
   const c=Math.cos(yaw),s=Math.sin(yaw);
   const face=(col,u,y,v,w,h,d,o={})=>box(col,x+c*u+s*v,y,z-s*u+c*v,w,h,d,{yaw,...o});
   // Lobby curtain wall and black steel entrance portal.
   face(metal,0,curb+2.38,.04,span-.42,4.45,.12);
   const bays=Math.max(3,Math.round((span-.7)/2.2)),pitch=(span-.7)/bays;
   for(let n=0;n<bays;n++)face(glass[n%3],(n-(bays-1)/2)*pitch,curb+2.35,.12,pitch-.14,4.20,.075);
   face(dark,0,curb+1.48,.18,2.65,2.86,.13);
   for(const side of [-1,1])face(0x65929c,side*.61,curb+1.48,.27,1.12,2.65,.055);
   face(lime,0,curb+3.02,.30,2.74,.09,.11);
   // Each floor has its own ribbon glazing, with contrasting corner piers.
   for(let floor=0;floor<floors-1;floor++){
     const y=curb+lobby+rise*(floor+.5);
     face(metal,0,y,-.34,span-.94,2.57,.16);
     for(let j=0;j<bays;j++){
       const u=(j-(bays-1)/2)*pitch;
       face(glass[(floor+j)%3],u,y,-.245,pitch-.18,2.40,.055);
     }
     face(dark,0,y-rise/2+.16,-.23,span-.85,.19,.20);
     if(floor%3===0)face(green,0,y-rise/2+.16,-.108,span-.86,.065,.025);
   }
   for(const side of [-1,1]){
     const u=side*(span/2-.61);
     face(metal,u,(curb+lobby+top)/2,-.17,.34,top-curb-lobby,.36);
     face(lime,u,(curb+lobby+top)/2,.035,.09,top-curb-lobby-.15,.055);
   }
   // Name is visible on all four faces; use a solid band above the windows.
   face(dark,0,top+.88,-.17,span-.45,1.64,.38);
   sign('NPIDIA',dark,x+s*.04,top+.89,z+c*.04,Math.min(span-.95,10.1),1.18,768,128,yaw);
 }
 box(dark,0,top+1.66,0,shaftW+.38,.26,shaftD+.38);
 box(lime,0,top+1.82,0,shaftW+.4,.065,shaftD+.4);
 // Rooftop technology equipment and communications mast.
 for(const z of [-2.3,2.3])addSolarPanels(part,0,top+1.89,z,5);
 box(metal,-width*.29,top+2.29,0,2.0,.90,2.1);
 for(let j=0;j<5;j++)box(dark,-width*.29,top+2.79,-.76+j*.38,1.78,.08,.12);
 part('pole',metal,width*.28,top+3.12,0,.18,2.50,.18);
 part('pole',lime,width*.28,top+4.36,0,.28,.20,.28);
 // Compact front canopy and entry apron, bounded by the block's sidewalk.
 box(dark,0,curb+3.46,depth/2+.53,5.3,.19,1.13);
 box(lime,0,curb+3.48,depth/2+1.11,5.3,.085,.055);
 sign('NPIDIA',dark,0,curb+3.92,depth/2+.145,4.5,.56,512,80);
 part('plane',0xb4c7c3,0,curb+.021,depth/2+.72,5.45,1.44,1);
}
