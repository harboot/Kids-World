import { sites, siteFootprint, worldPoint } from './layout.js';
import { treatmentBed } from './emergency-layout.js';
import { curb } from './streets.js';
import { createElevatorTransition } from './elevator-transition.js';

export const hospitalDeck=4.56;
export const hospitalLift=Object.freeze({x:0,z:-9.10,width:3.0,depth:3.0,entranceZ:-7.60,arrivalZ:-6.25});
const site=sites.hospital,{left,right,back,front,openings}=siteFootprint(site);
export const hospitalEntry=Object.freeze({x:0,z:front,width:openings.at(-1).width,height:2.85});
const L=left+.28,R=right-.28,B=back+.28,F=front-.28;
const deck=hospitalDeck,th=.24,roof=8.55;
const ivory=0xf1f2eb,white=0xfff7e9,teal=0x308e91,navy=0x304d5e,steel=0xa5b9bd,glass=0x6798ae,
  mint=0x9bc9ba,blue=0x739db1,red=0xd54e52,wood=0xd7bd96,grey=0xcbd7d8,dark=0x415761;
const inside=(x,z,l=L,r=R,b=B,f=F)=>x>=l&&x<=r&&z>=b&&z<=f;
const hit=(x,z,g,r)=>Math.hypot(Math.max(0,Math.abs(x-g.x)-g.w/2),Math.max(0,Math.abs(z-g.z)-g.d/2))<r;
export function buildHospital(city){
 const {part,collide,sign,glaze}=city,upper=[];
 const box=(c,x,y,z,w,h,d,opts)=>part('box',c,x,y,z,w,h,d,opts);
 const plane=(c,x,z,w,d,y)=>part('plane',c,x,y,z,w,d,1);
 function block(x,z,w,d,y,h){
   if(y>=deck-.05)upper.push({x,z,w,d});
   else collide(x,z,w,d,y+h);
 }
 function solid(c,x,z,w,h,d,y=curb){box(c,x,y+h/2,z,w,h,d);block(x,z,w,d,y,h);}
 function wall(x,z,w,d,y=curb,end=y===curb?deck-th:roof,c=ivory,collision=true){
   if(w<=0||d<=0||end<=y)return;
   box(c,x,(y+end)/2,z,w,end-y,d);
   if(collision)block(x,z,w,d,y,end-y);
 }
 function hwall(a,b,z,gaps,y=curb){
   const top=y===curb?deck-th:roof;let p=a;
   for(const [l,r] of gaps){
     wall((p+l)/2,z,l-p,.20,y,top);
     wall((l+r)/2,z,r-l,.20,y+2.65,top,ivory,false);
     for(const x of [l+.025,r-.025])box(teal,x,y+1.325,z,.05,2.65,.24);
     p=r;
   }
   wall((p+b)/2,z,b-p,.20,y,top);
 }
 function vwall(x,a,b,gaps,y=curb){
   const top=y===curb?deck-th:roof;let p=a;
   for(const [l,r] of gaps){
     wall(x,(p+l)/2,.20,l-p,y,top);
     wall(x,(l+r)/2,.20,r-l,y+2.65,top,ivory,false);
     for(const z of [l+.025,r-.025])box(teal,x,y+1.325,z,.24,2.65,.05);
     p=r;
   }
   wall(x,(p+b)/2,.20,b-p,y,top);
 }
 function slab(c,y,h,l=left,r=right,b=back,f=front){box(c,(l+r)/2,y-h/2,(b+f)/2,r-l,h,f-b);}
 slab(grey,curb,curb,left,right,back,14);
 collide(0,(back+14)/2,site.width,14-back,curb);
 slab(ivory,deck,th);slab(ivory,roof+.22,.22,left-.20,right+.20,back-.20,front+.20);
 // Interior floors have separate finishes, subtly raised from the structural slab.
 for(const y of [curb,deck]){
   plane(0xe1e5df,0,(B+F)/2,R-L,F-B,y+.012);
   plane(0xbacfd3,0,(B+F)/2,y===deck?6.70:3.35,F-B,y+.024);
   for(const x of (y===deck?[-3.38,3.38]:[-1.75,1.75]))plane(teal,x,(B+F)/2,.055,F-B,y+.029);
   for(const z of [-9,-6,-3,0,3])for(const x of [-8,-4,4,8])box(0xfff3d4,x,(y===curb?deck-th:roof)-.115,z,2.05,.07,.44);
 }
 // Ground side/back walls, upper window band with solid collision per storey.
 for(const x of [left+.14,right-.14])wall(x,(back+front)/2,.28,site.depth);
 wall(0,back+.14,site.width-.56,.28);
 const bay=openings[0],entry=openings.at(-1);
 const glassPanel=(x,y,z,w,h)=>{if(glaze)glaze(x,y,z,w,h,.055);else box(glass,x,y,z,w,h,.055);};
 // Street frontage: compact ambulance opening, central public sliding doors,
 // large waiting-room windows. Never place collision across an open doorway.
 const cuts=[bay,entry].sort((a,b)=>a.x-b.x);
 // Ground glazing is laid out in room-sized bays. At the garage/lobby
 // partition (-6.45) reserve a solid pier rather than running glass through it.
 function frontage(a,b){
   if(b-a<=.001)return;
   const pier=-6.45,clearance=.30;
   const ranges=[];
   if(a<pier-clearance&&b>pier+clearance){
     ranges.push([a,pier-clearance],[pier+clearance,b]);
   }else if(a<pier+clearance&&b>pier-clearance){
     if(a<pier-clearance)ranges.push([a,pier-clearance]);
     if(b>pier+clearance)ranges.push([pier+clearance,b]);
   }else ranges.push([a,b]);
   const low=curb+.65,high=3.0;
   wall((a+b)/2,front-.14,b-a,.28,curb,low,ivory,false);
   wall((a+b)/2,front-.14,b-a,.28,high,deck-th,ivory,false);
   let cursor=a;
   for(const [l,r] of ranges){
     const width=r-l-.32;
     if(width<1.2)continue; // short wall segment remains opaque
     const x=(l+r)/2,lo=x-width/2,hi=x+width/2;
     wall((cursor+lo)/2,front-.14,lo-cursor,.28,low,high,ivory,false);
     glassPanel(x,(low+high)/2,front-.13,width-.04,high-low-.04);
     for(const side of [-1,1])box(navy,x+side*(width/2-.035),(low+high)/2,front+.035,.07,high-low,.10);
     for(let n=1,count=Math.ceil(width/1.65);n<count;n++)box(navy,lo+n*width/count,(low+high)/2,front+.035,.065,high-low,.095);
     for(const y of [low+.035,high-.035])box(navy,x,y,front+.035,width-.14,.07,.095);
     cursor=hi;
   }
   wall((cursor+b)/2,front-.14,b-cursor,.28,low,high,ivory,false);
   collide((a+b)/2,front-.14,b-a,.28,deck-th);
 }
 let cursor=L;
 for(const e of cuts){
   const a=e.x-e.width/2,b=e.x+e.width/2;
   frontage(cursor,a);
   wall(e.x,front-.14,e.width,.28,curb+e.height,deck-th,ivory,false);
   for(const s of [-1,1])box(navy,e.x+s*(e.width/2+.045),curb+e.height/2,front+.05,.09,e.height,.22);
   box(navy,e.x,curb+e.height+.06,front+.07,e.width+.18,.12,.22);
   cursor=b;
 }
 frontage(cursor,R);
 // Raised front fascia: the opaque sign surface sits in FRONT of the
 // roof cap, with clear margins above and below the text from street level.
 for(const [x,w,h,c,label] of [[0,6.3,3.23,teal,'MAIN ENTRANCE'],[bay.x,4.7,3.72,red,'AMBULANCE / ER']]){
   box(c,x,h,front+.9,w,.20,2.02);
   box(steel,x,h+.14,front+.9,w+.12,.08,2.12);
   for(const u of [-w*.33,w*.33])box(white,x+u,h-.125,front+.8,.27,.05,.5);
   box(c,x,h+.22,front+2.035,w-.06,.52,.14);
   // Small lower/upper trim behind the lettering plane, not across it.
   for(const y of [h-.015,h+.455])box(navy,x,y,front+2.05,w-.02,.045,.16);
   sign(label,c,x,h+.22,front+2.119,w-.36,.36,768,80);
 }
 // Separate pedestrian entrance apron and narrower one-vehicle drive.
 plane(0x96b7be,0,8.05,3.8,8.65,curb+.022);
 plane(0xb6c3c5,bay.x,8.2,4.3,11.5,curb+.019);
 for(const s of [-1,1])plane(white,bay.x+s*1.75,.10,.07,6.2,curb+.035);
 // Each facade opening is aligned to a single room. Solid masonry piers
 // cover the corridor partitions, the ward/office division and the lift shaft.
 function upperFacade(x,z,length,yaw,windows){
   const c=Math.cos(yaw),s=Math.sin(yaw),p=(t,u,y,v,w,h,d)=>box(t,x+c*u+s*v,y,z-s*u+c*v,w,h,d,{yaw});
   p(ivory,0,deck+.45,0,length,.90,.28);
   p(ivory,0,roof-.40,0,length,.80,.28);
   const low=deck+.90,high=roof-.80;let a=-length/2;
   for(const [u,w] of [...windows].sort((a,b)=>a[0]-b[0])){
     const l=u-w/2,r=u+w/2;
     p(ivory,(a+l)/2,(low+high)/2,0,l-a,high-low,.28);
     p(glass,u,(low+high)/2,0,w-.05,high-low-.04,.15);
     // Trim both faces so the windows look complete from inside as well.
     for(const face of [-1,1]){
       const d=face*.163;
       p(navy,u,(low+high)/2,d,.065,high-low-.12,.055);
       for(const side of [-1,1])p(steel,u+side*(w/2-.055),(low+high)/2,d,.11,high-low,.10);
       for(const y of [low+.055,high-.055])p(steel,u,y,d,w-.22,.11,.10);
       p(steel,u,low-.055,face*.19,w+.12,.10,.22);
     }
     a=r;
   }
   p(ivory,(a+length/2)/2,(low+high)/2,0,length/2-a,high-low,.28);
 }
 // Front: two windows for each office plus a central corridor window.
 const frontWindows=[[-8,2],[-5.2,2],[0,2.8],[5.2,2],[8,2]];
 // Rear: wards only, no glass behind the lift or wall-aligned cabinets.
 const rearWindows=[[-10,1.9],[-4.95,1.8],[4.95,1.8],[10,1.9]];
 // Sides: world-local z values, leave the entire z=-4 partition on a pier.
 // The ward artwork near z=-7.15 stays between the openings.
 const mid=(back+front)/2,sideWindows=[[-9.35,2.25],[-1.75,2.05],[1.15,1.95]];
 upperFacade(0,front-.14,site.width-.56,0,frontWindows);
 upperFacade(0,back+.14,site.width-.56,Math.PI,rearWindows);
 upperFacade(left+.14,mid,site.depth,-Math.PI/2,sideWindows.map(([z,w])=>[z-mid,w]));
 upperFacade(right-.14,mid,site.depth,Math.PI/2,sideWindows.map(([z,w])=>[mid-z,w]));
 for(const g of [{x:0,z:front-.14,w:site.width,d:.28},{x:0,z:back+.14,w:site.width,d:.28},{x:left+.14,z:(back+front)/2,w:.28,d:site.depth},{x:right-.14,z:(back+front)/2,w:.28,d:site.depth}])upper.push(g);
 for(const z of [front+.045,back-.045]){
   box(teal,0,deck-.035,z,site.width+.16,.30,.20);
   box(navy,0,roof+.31,z,site.width+.40,.28,.18);
 }
 for(const x of [left-.055,right+.055]){
   box(teal,x,deck-.035,(back+front)/2,.20,.30,site.depth);
   box(navy,x,roof+.31,(back+front)/2,.18,.28,site.depth+.2);
 }
 // Raised hospital wordmark and medical cross, with a giant sculptural syringe.
 box(navy,0,roof+1.02,front-.12,15.9,1.78,.52);
 sign('HOSPITAL',navy,1.12,roof+1.02,front+.16,12.8,1.38,1024,144);
 box(red,-6.76,roof+1.02,front+.17,1.46,1.46,.12);
 box(white,-6.76,roof+1.02,front+.25,.39,1.12,.06);
 for(const s of [-1,1])box(white,-6.76+s*.365,roof+1.02,front+.25,.34,.39,.06);
 // Full-width horizontal syringe landmark on two bolted steel trestles.
 // Its axis runs along the 24m facade, well above the hospital wordmark.
 const sz=front-2.85,sy=roof+4.65,radius=1.46,baseY=roof+.22;
 const axial=(c,a,b,d)=>part('pole',c,(a+b)/2,sy,sz,d,b-a,d,{roll:-Math.PI/2});
 // Plunger grip, rod and finger flange.
 axial(navy,-11.6,-11.20,3.40);
 axial(steel,-11.20,-10.98,2.95);
 axial(white,-10.98,-6.10,.87);
 axial(steel,-6.10,-5.72,3.62);
 // Teal liquid and frosted barrel, with a continuous graduation strip.
 axial(0x59b1b3,-5.72,-1.20,2*radius);
 axial(0xd4eae7,-1.20,6.10,2*radius);
 axial(steel,6.10,6.40,2.94);
 axial(white,6.40,7.28,1.65);
 axial(teal,7.28,7.85,.74);
 axial(steel,7.85,11.50,.30);
 part('round',steel,11.50,sy,sz,.30,.30,.30);
 // Tick marks on a contrasting longitudinal strip, separated from the
 // cylinder surface by the strip thickness, not coplanar with it.
 box(0x9bc7c9,.15,sy,sz+radius-.05,10.95,.92,.15);
 for(let n=0;n<20;n++){
   const x=-5.03+n*.54,major=n%5===0,len=major?.72:.36;
   box(navy,x,sy+.36-len/2,sz+radius+.037,.075,len,.024);
 }
 // Steel mounting feet, upright posts, diagonal bracing and barrel cradles.
 const frame=0x465c67,saddle=0x72868d,beamY=sy-radius-.16,span=2.4;
 for(const x of [-4.15,4.35]){
   for(const side of [-1,1]){
     const z=sz+side*span/2;
     box(steel,x,baseY+.085,z,.74,.17,.74);
     for(const dx of [-.23,.23])for(const dz of [-.23,.23])box(navy,x+dx,baseY+.19,z+dz,.09,.06,.09);
     box(frame,x,(baseY+.17+beamY)/2,z,.24,beamY-baseY-.17,.24);
     // YZ diagonals make each trestle a visible braced steel frame.
     const bottom=baseY+.35,top=beamY-.20,dz=-side*span;
     box(frame,x,(bottom+top)/2,sz,.15,Math.hypot(top-bottom,dz),.15,{pitch:Math.atan2(dz,top-bottom)});
   }
   box(frame,x,beamY,sz,.48,.26,span+.48);
   box(saddle,x,beamY+.19,sz,.63,.12,1.85);
   // Paired saddle cheeks visibly cradle the round barrel.
   for(const side of [-1,1]){
     box(saddle,x,sy-radius+.21,sz+side*.72,.56,.22,1.03,{pitch:side*.48});
   }
 }
 for(const side of [-1,1])box(frame,.10,baseY+.63,sz+side*span/2,8.50,.18,.18);
 for(const x of [-9,9]){
   box(steel,x,roof+.52,back+2.0,1.7,.58,1.10);
   for(let i=0;i<5;i++)box(navy,x-.48+i*.24,roof+.84,back+2,.08,.04,.86);
 }
 // Ground zoning: garage -> ER at rear-left, lobby -> lift straight ahead,
 // outpatient pharmacy/consultation on the right. Wide permanent openings.
 vwall(-6.45,-4.30,F,[[-3.70,-1.95]]);
 hwall(L,-6.45,-4.30,[]);
 vwall(-3.55,B,-4.30,[[-6.70,-4.95]]);
 hwall(-6.45,-3.55,-4.30,[]);
 hwall(4.75,R,-3.35,[]);
 vwall(4.75,B,-3.35,[[-6.85,-5.05]]);
 // Furniture uses its own storey collision and explicit clearances.
 // Storage backs align with perimeter/partition walls; the contrasting
 // slate case, oak doors and recessed dark plinth remain readable against ivory.
 function cabinet(x,z,w,y=curb,facing=1){
   solid(0x587b86,x,z,w,1.78,.50,y);
   box(navy,x,y+.065,z,w-.08,.13,.46);
   box(steel,x,y+1.81,z,w+.035,.06,.53);
   for(let i=0;i<3;i++){
     box(0xb68d62,x,y+.36+i*.52,z+facing*.269,w-.10,.44,.036);
     box(navy,x+.14,y+.36+i*.52,z+facing*.302,.12,.04,.035);
   }
 }
 function desk(x,z,w,y=curb){
   solid(teal,x,z,w,.90,.86,y);
   box(white,x,y+.94,z,w+.12,.08,.96);
   box(wood,x,y+.45,z+.446,w-.15,.64,.055);
   box(navy,x-.33,y+1.24,z-.10,.53,.42,.10);
   box(glass,x-.33,y+1.24,z-.165,.44,.33,.023);
   box(steel,x-.33,y+1.006,z-.10,.25,.055,.19);
   box(dark,x-.33,y+1.012,z-.32,.42,.035,.15);
   box(white,x+.53,y+1.013,z+.05,.28,.028,.35);
 }
 function chair(x,z,y=curb){
   for(const s of [-1,1])box(steel,x+s*.22,y+.20,z,.07,.40,.43);
   box(blue,x,y+.45,z,.53,.10,.50);
   box(blue,x,y+.77,z-.22,.53,.54,.09);
   block(x,z,.55,.54,y,1.04);
 }
 function bench(x,z,y=curb){
   box(steel,x,y+.23,z,2.15,.46,.10);
   for(let i=0;i<3;i++){
     const u=x+(i-1)*.71;
     box(blue,u,y+.46,z,.66,.12,.52);
     box(blue,u,y+.77,z-.24,.65,.53,.11);
     for(const s of [-1,1])box(steel,u+s*.33,y+.65,z,.045,.08,.42);
   }
   block(x,z,2.15,.61,y,1.03);
 }
 function bed(x,z,y=curb,tint=mint,monitor=true){
   // Hospital bed: base frame, mattress, headboard, railings and wheels.
   for(const s of [-1,1]){
     box(steel,x,y+.27,z+s*.75,.84,.39,.13);
     for(const d of [-1,1])part('round',dark,x+d*.38,y+.14,z+s*.75,.16,.18,.16);
   }
   box(dark,x,y+.50,z,1.03,.13,2.10);
   box(white,x,y+.67,z,.96,.20,2.04);
   box(tint,x,y+.80,z+.32,.92,.065,1.15);
   box(white,x,y+.83,z-.72,.72,.14,.37);
   box(steel,x,y+.91,z-1.06,1.02,.48,.10);
   for(const s of [-1,1]){
     box(steel,x+s*.53,y+.93,z+.27,.05,.07,1.10);
     for(const dz of [-.20,.75])box(steel,x+s*.53,y+.83,z+dz,.055,.24,.055);
   }
   block(x,z,1.12,2.14,y,1.08);
   if(monitor){
     box(steel,x+.83,y+.67,z-.70,.09,1.34,.09);
     box(navy,x+.83,y+1.35,z-.70,.46,.33,.16);
     box(0x7db9a7,x+.83,y+1.35,z-.602,.37,.24,.025);
     for(let i=0;i<5;i++)box(0xc9e8ab,x+.68+i*.075,y+1.34+(i%2)*.055,z-.584,.045,.022,.008);
     block(x+.83,z-.70,.46,.30,y,1.52);
   }
 }
 function iv(x,z,y=curb){
   part('pole',steel,x,y+.85,z,.065,1.70,.065);
   for(const s of [-1,1])box(steel,x+s*.13,y+.07,z,.30,.08,.08);
   box(steel,x,y+1.71,z,.40,.055,.06);
   box(0xd4e8e3,x+.14,y+1.49,z,.16,.31,.09);
   box(blue,x+.14,y+1.38,z+.055,.125,.08,.018);
   block(x,z,.29,.28,y,1.74);
 }
 function plant(x,z,y=curb){
   solid(white,x,z,.55,.47,.55,y);
   for(let i=0;i<5;i++)part('crown',i%2?0x78a780:0x50885f,x+Math.cos(i*2.4)*.15,y+.65+i*.045,z+Math.sin(i*2.4)*.15,.38,.43,.38);
 }
 function sink(x,z,y=curb){
   solid(white,x,z,.85,.87,.57,y);box(steel,x,y+.90,z,.65,.055,.43);
   box(dark,x,y+.937,z,.40,.025,.28);box(steel,x,y+1.08,z-.16,.06,.31,.07);box(steel,x,y+1.20,z-.08,.06,.06,.20);
 }
 function wheelchair(x,z,y=curb){
   box(steel,x,y+.40,z,.44,.20,.53);box(blue,x,y+.53,z,.48,.09,.47);
   box(blue,x,y+.82,z-.24,.48,.52,.10);
   for(const s of [-1,1]){
     part('tire',dark,x+s*.30,y+.33,z,.62,.62,.62,{yaw:Math.PI/2});
     box(steel,x+s*.30,y+.34,z,.055,.40,.055);
     box(dark,x+s*.22,y+.70,z,.065,.075,.46);
   }
   block(x,z,.73,.77,y,1.10);
 }
 // Garage equipment stays outside the ambulance's driving envelope.
 cabinet(-10.85,-3.94,1.25);
 // Two ER beds, IV stand, monitor, cabinets, washing station and privacy screen.
 bed(treatmentBed.x,treatmentBed.z);
 bed(-5.30,-8.75,curb,blue);
 iv(-10.75,-9.45);iv(-4.20,-9.45);
 cabinet(-7.60,B+.27,1.40);sink(-4.25,B+.31);
 solid(steel,-7.45,-6.75,.08,1.82,1.48);
 box(mint,-7.45,curb+1.06,-6.75,.055,1.55,1.34);
 // Lobby reception, waiting seats, water dispenser and wheelchair.
 desk(3.65,.45,2.9);chair(3.65,-.55);chair(4.65,-.55);
 box(navy,4.65,curb+1.24,.35,.48,.38,.10);
 box(glass,4.65,curb+1.24,.285,.39,.29,.025);
 box(steel,4.65,curb+1.006,.35,.22,.055,.18);
 box(dark,4.65,curb+1.012,.15,.36,.035,.14);
 bench(7.20,-2.73);bench(10.05,-2.73);
 plant(11.05,2.65);plant(-4.50,2.55);wheelchair(-5.75,.70);
 solid(0x668791,5.90,2.90,.48,.90,.47);
 box(glass,5.90,1.23,2.90,.38,.40,.38);
 // Ground outpatient pharmacy and consultation corner.
 desk(9.05,-6.85,2.6);chair(9.05,-7.85);
 cabinet(7.1,B+.27,2.2);cabinet(10.0,B+.27,2.1);
 // Small medicine packages rest on the cabinet tops, not floating in the doors.
 for(const [i,x] of [6.35,7.0,7.65,9.25,9.95,10.65].entries())box(i%2?mint:blue,x,curb+1.95,B+.27,.25,.22,.15);
 sink(10.95,-4.02);chair(9.05,-5.55);
 // Lift shaft in rear centre on BOTH levels; closed doors like HARBOOT.
 function lift(y){
   const e=hospitalLift,top=y===curb?deck-th:roof;
   solid(ivory,e.x,e.z,e.width,top-y,e.depth,y);
   const z=e.entranceZ+.035;
   box(navy,0,y+1.37,z,2.74,2.74,.12);
   for(const s of [-1,1]){
     box(steel,s*.60,y+1.25,z+.083,1.17,2.42,.055);
     box(ivory,s*1.29,y+1.37,z+.108,.13,2.74,.085);
     box(0x82979b,s*.57,y+1.25,z+.119,.025,2.34,.018);
   }
   box(white,0,y+2.72,z+.11,2.72,.12,.09);
   box(navy,0,y+2.96,z+.10,.82,.27,.10);
   for(let i=0;i<(y===curb?1:2);i++)box(mint,(i-(y===curb?0:.5))*.18,y+2.96,z+.166,.11,.10,.025);
   box(steel,1.57,y+1.24,z+.07,.23,.47,.12);
   box(mint,1.57,y+1.31,z+.145,.10,.10,.025);
 }
 lift(curb);lift(deck);
 // Inpatient floor: rear west/east wards, front nurse and consultation rooms.
 // Four independent rooms open ONLY onto the 7 m central corridor.
 // Transverse partitions are solid; ward visitors do not cross staff rooms.
 for(const x of [-3.5,3.5])vwall(x,B,F,[[-6.65,-4.85],[-2.4,-.60]],deck);
 hwall(L,-3.5,-4.0,[],deck);
 hwall(3.5,R,-4.0,[],deck);
 for(const [x,z,tint] of [[-9.20,-8.85,mint],[-5.75,-8.85,blue],[5.25,-8.85,blue],[8.60,-8.85,mint]]){
   bed(x,z,deck,tint);
 }
 cabinet(-7.48,B+.27,1.55,deck);cabinet(6.92,B+.27,1.55,deck);
 iv(-10.50,-9.65,deck);iv(10.55,-9.65,deck);
 for(const x of [-7.48,6.92]){
   box(steel,x,deck+2.03,-8.75,.07,.055,3.30);
   solid(mint,x,-8.75,.055,1.68,2.35,deck);
 }
 chair(-10.75,-4.95,deck);chair(10.75,-4.95,deck);
 desk(-6.4,.30,3.3,deck);chair(-6.4,-.70,deck);
 cabinet(-10.55,F-.27,1.55,deck,-1);bench(-9.55,-3.48,deck);
 sink(-10.75,.50,deck);
 desk(7.6,.30,2.7,deck);chair(7.6,-.70,deck);
 chair(7.60,1.50,deck);bed(10.35,-1.55,deck,blue,false);
 cabinet(9.9,F-.27,1.6,deck,-1);sink(5.0,-3.58,deck);
 plant(-2.75,2.5,deck);plant(2.75,2.5,deck);
 return {upper};
}

export function hospitalTraversal({THREE,scene,hud,reducedMotion},lot,{upper}){
 const local=(x,z)=>[x-lot.x,z-lot.z];
 const [x,z]=worldPoint(lot,hospitalLift.x,hospitalLift.arrivalZ);
 const elevator=createElevatorTransition({x,z,yaw:lot.yaw+Math.PI,lower:curb,upper:deck,
   upLabel:'Hospital lift to floor 2',downLabel:'Hospital lift to floor 1',hud,reducedMotion});
 // Two framed glass leaves slide into the adjacent facade pockets.
 const root=new THREE.Group();root.name='Hospital automatic glass entrance';root.position.set(lot.x,0,lot.z+front+.07);scene.add(root);
 const geom=new THREE.BoxGeometry(),glassMat=new THREE.MeshLambertMaterial({color:0x8bc1d0,transparent:true,opacity:.35,depthWrite:false});
 const frameMat=new THREE.MeshLambertMaterial({color:navy});
 const half=hospitalEntry.width/2,leafW=half-.025,leafH=hospitalEntry.height-.08;
 function mesh(p,material,x,y,z,w,h,d){const m=new THREE.Mesh(geom,material);m.position.set(x,y,z);m.scale.set(w,h,d);p.add(m);}
 const leaves=[-1,1].map(side=>{
   const g=new THREE.Group();g.name=side<0?'Hospital sliding glass left':'Hospital sliding glass right';root.add(g);
   mesh(g,glassMat,0,curb+leafH/2,0,leafW-.10,leafH-.10,.052);
   for(const s of [-1,1]){
     mesh(g,frameMat,s*(leafW/2-.035),curb+leafH/2,0,.07,leafH,.085);
     mesh(g,frameMat,0,curb+leafH/2+s*(leafH/2-.035),0,leafW-.14,.07,.085);
   }
   mesh(g,frameMat,-side*(leafW/2-.15),curb+1.19,.07,.075,.42,.08);
   return {g,side};
 });
 let openness=0;
 function pose(){for(const {g,side} of leaves)g.position.x=side*(half/2+openness*(half+.03));}
 function reset(){elevator.reset();openness=0;pose();}
 pose();
 return {
   interactions:elevator.interactions,
   update(dt,p){
     elevator.update(dt);
     if(!p)return;
     const [u,v]=local(p.x,p.z),near=Math.abs(u)<2.6&&Math.abs(v-front)<3.1&&(p.y??1.68)<deck;
     const target=near?1:0;
     openness=reducedMotion?.()?target:Math.max(0,Math.min(1,openness+Math.sign(target-openness)*Math.min(Math.abs(target-openness),Math.max(0,dt)*2.7)));
     pose();
   },reset,
   getGroundHeight(x,z,feet=0){return feet>=deck-.25&&inside(...local(x,z))?deck:0;},
   getCeilingHeight(x,z,feet=0){return inside(...local(x,z))?(feet<deck-.25?deck-th:roof):Infinity;},
   canDropFrom(){return false;},
   blocksGround(x,z,radius,feet=0,from){
     const [u,v]=local(x,z);
     if(feet>=deck-.25){
       if(from&&inside(...local(from.x,from.z))&&!inside(u,v,L+radius,R-radius,B+radius,F-radius))return true;
       return inside(u,v)&&upper.some(g=>hit(u,v,g,radius));
     }
     if(feet<2.9&&Math.abs(v-front-.07)<radius+.07&&Math.abs(u)<half+radius){
       return leaves.some(({g})=>Math.abs(u-g.position.x)<leafW/2+radius);
     }
     return false;
   }
 };
}
