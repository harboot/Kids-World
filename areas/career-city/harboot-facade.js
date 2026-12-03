import { face } from './facade.js';
import { curb } from './streets.js';

// A high-contrast sci-fi exoskeleton, not a conventional floor-by-floor
// curtain wall. The original lobby and usable roof envelope remain intact.
const graphite=0x152335, obsidian=0x23354a, titanium=0x829dad, armor=0x405b75,
  glass=0x204c69, ice=0x4985a0, accent=0x51bbd7, bright=0xb4faff, violet=0x9a83e8;
export function addHarbootFacade(city,base,shaft,lobbyTop,podiumTop,top,rise){
 const {part}=city;
 const box=(c,x,y,z,w,h,d)=>part('box',c,x,y,z,w,h,d);
 const bandBase=top-rise;
 box(graphite,shaft.x,(podiumTop+bandBase)/2,shaft.z,shaft.width,bandBase-podiumTop,shaft.depth);
 box(graphite,shaft.x,(bandBase+top)/2,shaft.z,shaft.width,rise,shaft.depth);
 const lo=podiumTop+.9,hi=bandBase-.85,H=hi-lo,mid=(lo+hi)/2;
 // Each segment is a substantial raised metal beam. Narrow high-contrast
 // strips sit in FRONT of it, with deliberate gaps at angled joints.
 function beam(wall,a,b,width,color,offset=.20,depth=.24){
   const dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy);
   if(length<=.08)return;
   wall('box',color,(a[0]+b[0])/2,(a[1]+b[1])/2,offset,length-.045,width,depth,{roll:Math.atan2(dy,dx)});
 }
 function rail(wall,points,width,light=bright){
   for(let i=1;i<points.length;i++){
     beam(wall,points[i-1],points[i],width,armor,.20,.30);
     beam(wall,points[i-1],points[i],width*.62,titanium,.377,.075);
     beam(wall,points[i-1],points[i],Math.max(.13,width*.19),light,.438,.045);
   }
   for(const [u,y] of points.slice(1,-1)){
     wall('box',obsidian,u,y,.393,width*.83,width*.83,.13,{roll:Math.PI/4});
     wall('box',light,u,y,.486,width*.30,width*.30,.035,{roll:Math.PI/4});
   }
 }
 for(const side of [-1,1]){
   const long=face(part,shaft.x+side*shaft.width/2,shaft.z,side*Math.PI/2),w=shaft.depth;
   const end=face(part,shaft.x,shaft.z+side*shaft.depth/2,side>0?0:Math.PI),e=shaft.width;
   // Tall glass blades across several floors, interrupted only by the
   // major architectural bands. No repetitive black window grid.
   for(const mirror of [-1,1]){
     for(const [j,u] of [.12,.24,.36].entries()){
       const offset=j===1?.70:0;
       long('box',j===1?ice:glass,mirror*w*u,mid+offset,.048,w*.105,H-.7-2*offset,.096);
     }
     long('box',obsidian,mirror*w*.446,mid,.095,w*.077,H+.65,.19);
     long('box',accent,mirror*w*.455,mid,.22,.20,H+.48,.045);
     // Large, unmistakable hourglass armor silhouette across the tower.
     rail(long,[[mirror*w*.39,lo+.40],[mirror*w*.39,lo+H*.20],[mirror*w*.18,mid],[mirror*w*.39,hi-H*.20],[mirror*w*.39,hi-.40]],1.10,mirror===side?bright:accent);
     // Purple short auxiliary blade, not just a wire.
     beam(long,[mirror*w*.31,lo+H*.27],[mirror*w*.12,lo+H*.43],.43,violet,.46,.08);
     beam(long,[mirror*w*.12,lo+H*.57],[mirror*w*.31,lo+H*.73],.43,violet,.46,.08);
   }
   // Central geometric reactor motif on the wide facade. It is decorative
   // cladding, not a light source or animated object.
   const r=w*.095,dy=H*.135;
   long('box',obsidian,0,mid,.19,r*1.47,dy*1.45,.25,{roll:Math.PI/4});
   const core=[[0,mid-dy],[r,mid],[0,mid+dy],[-r,mid],[0,mid-dy]];
   rail(long,core,.53,bright);
   long('box',0x346f94,0,mid,.39,.96,1.42,.13,{roll:Math.PI/4});
   long('box',bright,0,mid,.48,.44,.62,.055,{roll:Math.PI/4});
   // The narrow ends have vertical glazing and a bold double-chevron.
   end('box',glass,0,mid,.055,e*.84,H+.75,.11);
   for(const mirror of [-1,1]){
     end('box',ice,mirror*e*.19,mid,.12,e*.27,H-.32,.10);
     rail(end,[[mirror*e*.35,lo+.42],[mirror*e*.35,lo+H*.29],[mirror*e*.075,mid],[mirror*e*.35,hi-H*.29],[mirror*e*.35,hi-.42]],.69,mirror===side?bright:accent);
   }
   end('box',violet,0,mid,.43,.25,1.05,.08,{roll:Math.PI/4});
   // Crown stays clear of the original raised HARBOOT letters.
   for(const [wall,span] of [[long,w],[end,e]]){
     wall('box',titanium,0,top-.20,.13,span-.24,.24,.21);
     wall('box',bright,0,top-.20,.257,span-.38,.105,.045);
     wall('box',armor,0,bandBase+.17,.12,span-.24,.28,.19);
     wall('box',violet,0,bandBase+.17,.24,span-.38,.105,.045);
   }
 }
 // Heavy stepped podium cladding and a bright perimeter belt. All above
 // lobby ceiling; neither the ground entrance nor rooftop is obstructed.
 for(const side of [-1,1]){
   for(const [wall,span] of [[face(part,side*base.width/2,0,side*Math.PI/2),base.depth],[face(part,0,side*base.depth/2,side>0?0:Math.PI),base.width]]){
     const y=(lobbyTop+podiumTop)/2,h=podiumTop-lobbyTop;
     wall('box',obsidian,0,y,.055,span-.24,h-.12,.11);
     wall('box',glass,0,y,.14,span*.69,h*.73,.08);
     for(const mirror of [-1,1]){
       beam(wall,[mirror*span*.42,lobbyTop+.27],[mirror*span*.30,podiumTop-.28],.58,titanium,.23,.18);
       beam(wall,[mirror*span*.42,lobbyTop+.27],[mirror*span*.30,podiumTop-.28],.18,accent,.345,.04);
     }
   }
 }
 for(const [r,y] of [[base,podiumTop],[shaft,bandBase]]){
   box(obsidian,r.x,y,r.z,r.width+.28,.26,r.depth+.28);
   box(accent,r.x,y+.17,r.z,r.width+.32,.095,r.depth+.32);
 }
 // Side and back cladding stays thin where pedestrians pass the lobby.
 for(const side of [-1,1]){
   const wall=face(part,side*base.width/2,0,side*Math.PI/2),span=base.depth;
   for(const u of [-span*.31,0,span*.31])wall('box',glass,u,curb+2.28,.055,span*.245,3.05,.09);
 }
 face(part,0,-base.depth/2,Math.PI)('box',glass,0,curb+2.28,.055,base.width-.65,3.05,.09);
 // Wide beveled-looking entry portal. The sloping accent begins above
 // the door jamb; the existing canopy, glass and clear path remain.
 const entry=face(part,0,base.depth/2,0);
 for(const side of [-1,1]){
   box(armor,side*(base.width/2-.20),curb+2.10,base.depth/2+.12,.35,4.10,.18);
   box(bright,side*(base.width/2-.20),curb+2.10,base.depth/2+.24,.15,4.00,.045);
   beam(entry,[side*(base.width/2-.48),curb+3.00],[side*2.45,curb+3.58],.31,titanium,.22,.16);
   beam(entry,[side*(base.width/2-.48),curb+3.00],[side*2.45,curb+3.58],.13,accent,.33,.045);
 }
 box(graphite,0,curb+3.90,base.depth/2+.12,base.width-.65,.52,.19);
 city.sign('HARBOOT',graphite,0,curb+3.90,base.depth/2+.231,base.width-1.15,.37,512,64);
}
