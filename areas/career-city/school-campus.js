import { schoolCampus as c, infillLots, siteFootprint, worldPoint } from './layout.js';
import { curb } from './streets.js';
import { face } from './facade.js';
import { addBench, addPlanter } from './props.js';

const ivory=0xf5ead7,brick=0xc98561,teal=0x417b7d,navy=0x3f5663,glass=0x73a6af,
      cap=0xb7aea0,path=0xd8ccb0,lawn=0x8eb36f;
// Public ground-floor shell. The upper storey is a scenic shell reserved
// for a later classroom and traversal implementation.
export function buildSchool(city,site){
 const {part,collide,sign,glaze}=city,{left,right,front,back}=siteFootprint(site);
 const box=(color,x,y,z,w,h,d,opts)=>part('box',color,x,y,z,w,h,d,opts);
 const w=site.width,d=site.depth,m=(front+back)/2,deck=4.22,top=curb+site.height;
 box(cap,0,curb/2,m,w,curb,d);collide(0,m,w,d,curb);
 part('plane',0xe3dfd0,0,curb+.02,m,w-.55,d-.55,1);
 box(ivory,0,(deck+top)/2,m,w,top-deck,d);
 box(ivory,0,deck-.11,m,w,.22,d);
 box(teal,0,top+.12,m,w+.32,.24,d+.32);
 box(brick,0,deck,m,w+.12,.27,d+.12);
 const door=4.0,low=curb+.76,high=3.40;
 function facade(x,z,yaw,span,frontage){
   const wall=face(part,x,z,yaw),cuts=frontage?[[-span/2,-door/2],[door/2,span/2]]:[[-span/2,span/2]];
   const px=(u)=>x+Math.cos(yaw)*u,pz=(u)=>z-Math.sin(yaw)*u;
   for(const [a,b] of cuts){
     const width=b-a,u=(a+b)/2,n=Math.max(1,Math.floor(width/3.0)),pitch=width/n;
     wall('box',brick,u,(curb+low)/2,0,width,low-curb,.24);
     wall('box',ivory,u,(high+deck)/2,0,width,deck-high,.24);
     for(let j=0;j<n;j++){
       const center=a+(j+.5)*pitch;
       wall('box',ivory,center-pitch/2+.14,(low+high)/2,0,.28,high-low,.24);
       const gw=pitch-.36;
       // Opaque side/back glazing is still framed, front panes are genuinely transparent.
       if(frontage&&glaze)glaze(px(center+.14),(low+high)/2,pz(center+.14),gw,high-low-.12,.07);
       else wall('box',glass,center+.14,(low+high)/2,.02,gw,high-low-.12,.14);
       wall('box',teal,center+.14,(low+high)/2,.15,.07,high-low-.16,.09);
       wall('box',cap,center+.14,low+.03,.13,gw,.09,.19);
     }
     wall('box',ivory,b-.05,(low+high)/2,0,.10,high-low,.24);
     collide(px(u),pz(u),Math.abs(Math.cos(yaw))*width+Math.abs(Math.sin(yaw))*.24,
       Math.abs(Math.sin(yaw))*width+Math.abs(Math.cos(yaw))*.24,deck);
   }
   if(frontage)wall('box',ivory,0,(3.24+deck)/2,0,door,deck-3.24,.24);
   const n=Math.max(2,Math.floor(span/3.2));
   for(let j=0;j<n;j++){
     const u=(j-(n-1)/2)*(span-.9)/n,ww=(span-.9)/n-.46;
     wall('box',teal,u,deck+2.05,.155,ww+.18,2.05,.12);
     wall('box',glass,u,deck+2.05,.235,ww,1.84,.055);
     wall('box',ivory,u,deck+2.05,.278,.07,1.78,.04);
     wall('box',cap,u,deck+1.02,.22,ww+.20,.10,.21);
   }
 }
 facade(0,front-.12,0,w-.48,true);
 facade(0,back+.12,Math.PI,w-.48,false);
 facade(left+.12,m,-Math.PI/2,d,false);
 facade(right-.12,m,Math.PI/2,d,false);
 // School entrance and distinctive clock above the porch.
 box(teal,0,3.32,front+.60,6.4,.22,1.72);
 box(cap,0,3.45,front+.60,6.6,.07,1.82);
 for(const x of [-2.75,2.75]){
   box(navy,x,1.62,front+1.16,.19,3.05,.19);
   collide(x,front+1.16,.22,.22,3.21);
 }
 box(navy,0,top+.72,front-.38,9.0,1.26,.52);
 sign('SCHOOL',navy,0,top+.72,front-.09,7.8,.84,768,112);
 box(brick,0,top+.70,m,3.9,1.4,3.5);
 box(teal,0,top+1.49,m,4.15,.18,3.72);
 part('round',ivory,0,top+.82,m+1.79,1.09,.09,1.09,{pitch:Math.PI/2});
 box(navy,0,top+.95,m+1.86,.065,.28,.045);
 box(navy,.14,top+.82,m+1.86,.28,.065,.045);
 for(const x of [-10,-5,0,5,10])for(const z of [m-5,m,m+5]){
   box(cap,x,deck-.27,z,1.6,.12,.32);
   box(0xffefca,x,deck-.35,z,1.48,.045,.27);
 }
}
// Static masonry perimeter with two permanently open pedestrian gates.
export function addSchoolCampus(city){
 const {part,collide,sign}=city;
 const box=(color,x,y,z,w,h,d)=>part('box',color,x,y,z,w,h,d);
 const ground=(color,x,z,w,d,y=.024)=>part('plane',color,x,y,z,w,d,1);
 const H=1.86,t=.28,mid=(c.north+c.south)/2;
 ground(lawn,(c.left+c.right)/2,mid,c.right-c.left-.16,c.south-c.north-.16);
 function wall(x,z,w,d){
   box(0xd9cbb3,x,H/2,z,w,H,d);
   box(brick,x,.18,z,w+.015,.36,d+.015);
   box(cap,x,H+.075,z,w+.10,.15,d+.10);
   collide(x,z,w+.10,d+.10,H+.15);
 }
 for(const x of [c.left,c.right])wall(x,mid,t,c.south-c.north+t);
 for(const [z,x,width] of [[c.south,c.gateX,c.gateWidth],[c.north,c.northGateX,c.northGateWidth]]){
   const a=x-width/2,b=x+width/2,L=c.left+t/2,R=c.right-t/2;
   wall((L+a)/2,z,a-L,t);wall((b+R)/2,z,R-b,t);
   for(const side of [-1,1]){
     const px=x+side*(width/2+.27);
     box(brick,px,1.32,z,.54,2.64,.54);
     box(cap,px,2.72,z,.65,.16,.65);
     collide(px,z,.65,.65,2.8);
   }
   box(teal,x,2.84,z,width+1.12,.52,.26);
   const south=z===c.south;
   sign(south?'SCHOOL':'SCHOOL CAMPUS',teal,x,2.84,z+(south?.15:-.15),width+.50,.38,512,80,south?0:Math.PI);
 }
 // South gate -> assembly courtyard -> school's central door.
 ground(path,c.gateX,-57.15,3.1,8.1,.081);
 ground(path,-43.625,-61.15,12.35,2.25,.085);
 ground(path,-39,-62.87,4.5,3.46,.09);
 ground(path,-65,-82.35,3.1,5.35,.083);
 // Secondary walkway links sport and garden along their eastern edge.
 ground(path,-55.05,-69.0,1.65,21.1,.079);
 ground(path,-56.25,-58.1,4.0,1.8,.084);
 // Assembly court and flag, leaving the entry axis unobstructed.
 ground(0xc2c9bc,-34.5,-58.65,14.0,8.35,.062);
 const fx=-30.3,fz=-56.7;
 box(cap,fx,.16,fz,.78,.32,.78);
 part('pole',navy,fx,2.65,fz,.12,4.9,.12);
 box(0xd35e54,fx+.55,4.83,fz,1.1,.34,.045);
 box(ivory,fx+.55,4.48,fz,1.1,.34,.045);
 collide(fx,fz,.78,.78,5.12);
 for(const [x,z] of [[-29.0,-62.4],[-25.2,-62.4],[-52.0,-54.6]]){
   addPlanter(city,x,z,{color:cap});
 }
 addBench(city,-35.2,-54.6);
}
// Four matching west-facing homes; a simple frontage keeps the fire
// response lane and target wall accessible (no fence across the flame).
export function addWestHomes(city){
 const {part}=city;
 for(const lot of infillLots.filter(l=>l.frontage==='west-home')){
   const [x,z]=worldPoint(lot,-lot.width*.24,lot.depth/2);
   part('plane',lawn,lot.x, .027,lot.z,12.2,10.35,1);
   part('plane',path,(x-90)/2,.069,z,x+90,1.65,1);
   // Paired small shrubs are decorative only and sit clear of the doorway.
   for(const dz of [-3.25,3.25]){
     part('crown',0x71965a,-88.15,.31,lot.z+dz,.72,.60,.78,{cutoff:60});
   }
 }
}
