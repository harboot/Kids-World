import { face } from './facade.js';
import { curb } from './streets.js';

const graphite=0x243846,metal=0x869fac,blue=0x3c7289,ice=0x6a9fb3,accent=0x51bbd7;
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
       wall('box',accent,s*(span/2-.16),(lo+hi)/2,.211,.065,hi-lo-.10,.038);
     }
   }
 }
 curtain(base,lobbyTop,podiumTop,Math.round((podiumTop-lobbyTop)/rise));
 curtain(shaft,podiumTop,bandBase,Math.round((bandBase-podiumTop)/rise));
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
 box(graphite,0,curb+3.90,base.depth/2+.12,base.width-.65,.52,.19);
 city.sign('HARBOOT',graphite,0,curb+3.90,base.depth/2+.231,base.width-1.15,.37,512,64);
}
