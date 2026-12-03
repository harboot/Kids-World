import { face } from './facade.js';
import { curb } from './streets.js';

const graphite=0x1e2c40,metal=0x607d91,blue=0x254b68,ice=0x35647e,accent=0x51bbd7;
const violet=0x8876d0,bright=0x9de9ee,backing=0x293e55;
// Keep the original structural envelope and roof deck. Only the exterior
// above the existing walkable lobby changes; no new floor blockers.
export function addHarbootFacade(city,base,shaft,lobbyTop,podiumTop,top,rise){
 const {part}=city;
 const box=(c,x,y,z,w,h,d)=>part('box',c,x,y,z,w,h,d);
 const bandBase=top-rise;
 box(0x314a5a,shaft.x,(podiumTop+bandBase)/2,shaft.z,shaft.width,bandBase-podiumTop,shaft.depth);
 // Solid crown preserves the existing extruded HARBOOT lettering mount.
 box(graphite,shaft.x,(bandBase+top)/2,shaft.z,shaft.width,rise,shaft.depth);
 function curtain(rect,lo,hi,rows){
   for(const side of [-1,1])for(const [wall,span] of [
     [face(part,rect.x,rect.z+side*rect.depth/2,side>0?0:Math.PI),rect.width],
     [face(part,rect.x+side*rect.width/2,rect.z,side*Math.PI/2),rect.depth]
   ]){
     // Large, clean glass ribbons on graphite; the same long vertical
     // mullions span several storeys instead of repeating individual frames.
     const clear=span-.58,columns=Math.max(2,Math.round(clear/3.7)),pitch=clear/columns;
     for(let floor=0;floor<rows;floor++){
       const y=lo+rise*(floor+.5);
       wall('box',floor%3===1?ice:blue,0,y,.045,clear,rise-.31,.09);
       wall('box',graphite,0,lo+floor*rise+.13,.105,clear,.18,.10);
     }
     for(let n=1;n<columns;n++)
       wall('box',metal,-clear/2+n*pitch,(lo+hi)/2,.115,.065,hi-lo-.12,.065);
     for(const s of [-1,1]){
       wall('box',metal,s*(span/2-.16),(lo+hi)/2,.10,.19,hi-lo,.19);
       wall('box',accent,s*(span/2-.16),(lo+hi)/2,.211,.075,hi-lo-.10,.038);
     }
   }
 }
 curtain(base,lobbyTop,podiumTop,Math.round((podiumTop-lobbyTop)/rise));
 curtain(shaft,podiumTop,bandBase,Math.round((bandBase-podiumTop)/rise));
 // Futuristic circuit traces in front of the glass, integrated into the
 // cladding as static colored strips. No emissive lights, shaders or updates.
 function trace(wall,points,color,width=.13,offset=.28){
   for(let i=1;i<points.length;i++){
     const [a,y]=points[i-1],[b,h]=points[i],dx=b-a,dy=h-y;
     wall('box',color,(a+b)/2,(y+h)/2,offset,Math.hypot(dx,dy)+width*.46,width,.055,{roll:Math.atan2(dy,dx)});
   }
 }
 function terminal(wall,u,y,color){
   wall('box',backing,u,y,.26,.45,.45,.11,{roll:Math.PI/4});
   wall('box',color,u,y,.345,.25,.25,.045,{roll:Math.PI/4});
 }
 const lo=podiumTop+.55,hi=bandBase-.52,mid=(lo+hi)/2;
 for(const side of [-1,1]){
   const long=face(part,shaft.x+side*shaft.width/2,shaft.z,side*Math.PI/2),span=shaft.depth;
   // Mirrored angular circuits frame the middle glass, with diagonal
   // changes of direction and small diamond-shaped endpoints.
   for(const mirror of [-1,1]){
     const u=mirror*span*.38,v=mirror*span*.23,q=mirror*span*.10;
     const route=[[u,lo],[u,lo+(hi-lo)*.31],[v,lo+(hi-lo)*.45],[v,hi-(hi-lo)*.20],[q,hi]];
     trace(long,route,backing,.32,.23);
     trace(long,route,mirror===side?bright:accent,.115,.325);
     terminal(long,q,hi,bright);
     const secondary=[[mirror*span*.45,mid-.95],[mirror*span*.31,mid+1.4],[mirror*span*.31,hi-1.05]];
     trace(long,secondary,violet,.09,.285);
   }
   // Short end faces get a restrained chevron instead of dense detail.
   const end=face(part,shaft.x,shaft.z+side*shaft.depth/2,side>0?0:Math.PI),w=shaft.width;
   for(const mirror of [-1,1]){
     trace(end,[[mirror*w*.33,lo],[mirror*w*.33,mid-1.25],[mirror*w*.10,mid+1.4],[mirror*w*.10,hi]],accent,.115,.275);
   }
   terminal(end,-w*.10,hi,violet);terminal(end,w*.10,hi,violet);
   // The crown's name remains unobstructed: accent only the top and
   // lower edges, never across the raised HARBOOT letters.
   for(const [wall,span] of [[long,shaft.depth],[end,shaft.width]]){
     wall('box',bright,0,top-.16,.075,span-.46,.085,.055);
     wall('box',violet,0,bandBase+.18,.075,span-.46,.065,.055);
   }
 }
 // Layered podium cornice and a clean blue line under the name band.
 for(const [r,y] of [[base,podiumTop],[shaft,bandBase]]){
   box(graphite,r.x,y,r.z,r.width+.22,.23,r.depth+.22);
   box(accent,r.x,y+.14,r.z,r.width+.24,.055,r.depth+.24);
 }
 // Lobby wall cladding remains decorative. Front opening is untouched.
 for(const side of [-1,1]){
   const wall=face(part,side*base.width/2,0,side*Math.PI/2);
   const span=base.depth;
   for(const u of [-span*.31,0,span*.31])
     wall('box',blue,u,curb+2.28,.055,span*.245,3.05,.09);
 }
 const back=face(part,0,-base.depth/2,Math.PI);
 back('box',blue,0,curb+2.28,.055,base.width-.65,3.05,.09);
 for(const side of [-1,1]){
   // Slim metal entrance framing, outside the existing clear opening.
   box(metal,side*(base.width/2-.16),curb+2.10,base.depth/2+.12,.24,4.10,.18);
   box(accent,side*(base.width/2-.16),curb+2.10,base.depth/2+.24,.085,4.00,.045);
 }
 // Angular entry accents sit above the existing doorway and canopy.
 const entry=face(part,0,base.depth/2,0);
 for(const side of [-1,1]){
   trace(entry,[[side*(base.width/2-.42),curb+3.02],[side*2.45,curb+3.58]],bright,.09,.30);
 }
 box(graphite,0,curb+3.90,base.depth/2+.12,base.width-.65,.52,.19);
 city.sign('HARBOOT',graphite,0,curb+3.90,base.depth/2+.231,base.width-1.15,.37,512,64);
}
