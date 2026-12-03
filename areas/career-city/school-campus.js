import { schoolCampus as c, infillLots, siteFootprint, worldPoint } from './layout.js';
import { curb } from './streets.js';
import { face } from './facade.js';
import { addBench, addPlanter } from './props.js';
import { furnishSchool } from './school-furnishings.js';

const ivory=0xf5ead7,brick=0xc98561,teal=0x417b7d,navy=0x3f5663,glass=0x73a6af,
 cap=0xb7aea0,path=0xd8ccb0,lawn=0x8eb36f;
export const schoolDeck=4.22;
const deck=schoolDeck,th=.22;
export const schoolStair=Object.freeze({start:4.15,bottom:4.75,top:12.67,z:-8.7,half:1.12});
const S=schoolStair,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const contains=(x,z,a)=>x>=a[0]&&x<=a[1]&&z>=a[2]&&z<=a[3];
const ramp=x=>curb+(deck-curb)*clamp((x-S.bottom)/(S.top-S.bottom),0,1);
// Two walkable floors with open stairs, service rooms and furnished classrooms.
export function buildSchool(city,site){
 const {part,collide,sign}=city,{left,right,front,back}=siteFootprint(site);
 const L=left+.24,R=right-.24,B=back+.24,F=front-.24,m=(front+back)/2,roof=curb+site.height;
 const blockers=[];
 const box=(c,x,y,z,w,h,d,opts)=>part('box',c,x,y,z,w,h,d,opts);
 const slab=(c,a,y,h)=>box(c,(a[0]+a[1])/2,y-h/2,(a[2]+a[3])/2,a[1]-a[0],h,a[3]-a[2]);
 function wall(x,z,w,d,y,end,c=ivory,solid=true){
   if(w<=0||d<=0||end<=y)return;
   box(c,x,(y+end)/2,z,w,end-y,d);
   if(solid){if(y>=deck-.05)blockers.push({x,z,w,d});else collide(x,z,w,d,end);}
 }
 const bounds=[L,R,B,F];
 slab(cap,[left,right,back,front],curb,curb);collide(0,m,site.width,site.depth,curb);
 // Outer walls are opaque; surface-mounted tinted panels are decorative
 // windows, framed on BOTH faces. No transparent materials or glass meshes.
 for(const y of [curb,deck]){
   const top=y===curb?deck-th:roof;
   for(const x of [left+.12,right-.12])wall(x,m,.24,site.depth,y,top);
   wall(0,back+.12,site.width-.48,.24,y,top);
   if(y===curb){
     for(const [a,b] of [[L,-2],[2,R]])wall((a+b)/2,front-.12,b-a,.24,y,top);
     wall(0,front-.12,4,.24,y+3.05,top,ivory,false);
   }else wall(0,front-.12,site.width-.48,.24,y,top);
   function window(x,z,yaw,u,w,outerOnly=false){
     const draw=face(part,x,z,yaw);
     for(const side of outerOnly?[1]:[-1,1]){
       draw('box',navy,u,y+2.05,side*.143,w+.15,1.80,.055);
       draw('box',glass,u,y+2.05,side*.185,w,1.60,.028);
       draw('box',ivory,u,y+2.05,side*.211,.065,1.60,.025);
       draw('box',cap,u,y+1.12,side*.18,w+.23,.10,.19);
     }
   }
   for(const [x,w] of [[-12,2.3],[-8.2,2.3],[-4.5,2.0],[4.8,2.3]])window(0,front-.12,0,x,w);
   // Solid toilet walls with high-mounted ventilation on both faces.
   for(const x of [9.65,13.1]){
     box(0x637c82,x,y+2.95,front-.264,.83,.83,.09);
     box(0x273e48,x,y+2.95,front-.321,.68,.68,.035);
     for(let n=0;n<4;n++)box(0x91a9ac,x,y+2.95,front-.349,.51,.085,.026,{roll:n*Math.PI/4});
     part('pole',0x607980,x,y+2.95,front-.378,.17,.05,.17,{pitch:Math.PI/2});
     for(let n=0;n<5;n++)box(0xb6c6c4,x,y+2.70+n*.125,front-.408,.68,.035,.035);
     box(0x657c81,x,y+2.95,front+.045,.83,.83,.09);
     for(let n=0;n<6;n++)box(0x344e59,x,y+2.67+n*.112,front+.105,.69,.048,.035);
   }
   const rearDividers=y===curb?[-5.5,3.3]:[3.3];
   for(const [x,w] of [[-12,2.2],[-8.2,2.2],[-3.7,2.1],[.9,2.2],[7.0,2.0],[11,2.2]])
     if(rearDividers.every(d=>Math.abs(x-d)>w/2+.23))window(0,back+.12,0,x,w);
   for(const side of [-1,1])for(const z of [-10.2,-4.2,1.2]){
     if(side===1&&z===1.2)continue;
     window(side*(right-.12),m,side*Math.PI/2,(m-z)*side,2.1,y===deck&&side===-1);
   }
 }
 // Horizontal corridor runs across the whole building, with independent
 // room openings, no doors between rooms. Front central entrance/lobby
 // connects directly to this corridor.
 function partition(y,x,z,w,d,gapCenters=[]){
   const top=y===curb?deck-th:roof,alongX=w>d,len=alongX?w:d;
   let cursor=-len/2;
   for(const [center,dw] of gapCenters){
     const a=center-dw/2,b=center+dw/2;
     const segment=(l,r)=>wall(x+(alongX?(l+r)/2:0),z+(alongX?0:(l+r)/2),alongX?r-l:w,alongX?d:r-l,y,top);
     segment(cursor,a);
     wall(x+(alongX?center:0),z+(alongX?0:center),alongX?dw:w,alongX?d:dw,y+2.65,top,ivory,false);
     for(const side of [-1,1]){
       const v=center+side*(dw/2-.035);
       box(teal,x+(alongX?v:0),y+1.325,z+(alongX?0:v),alongX?.07:w+.035,2.65,alongX?d+.035:.07);
     }
     cursor=b;
   }
   wall(x+(alongX?(cursor+len/2)/2:0),z+(alongX?0:(cursor+len/2)/2),alongX?len/2-cursor:w,alongX?d:len/2-cursor,y,top);
 }
 function horizontal(y,z,a,b,doors){partition(y,(a+b)/2,z,b-a,.20,doors.map(([u,w])=>[u-(a+b)/2,w]));}
 function vertical(y,x,a,b){partition(y,x,(a+b)/2,.20,b-a);}
 const rear=-6.05,frontLine=-2.40;
 // The ground-floor entrance opens to a public corridor. Classrooms are
 // upstairs only, with doors beside the LAST row, away from the board.
 const groundRooms=[
   {name:'Science Lab',door:-10.1,z:-9.2},
   {name:'Library',door:-1.1,z:-9.2},
   {name:'Canteen',door:-8.5,z:1.2},
   {name:'Teachers Room',door:5.1,z:1.2},
   {name:'Boys Toilet',door:9.65,z:1.2},
   {name:'Girls Toilet',door:13.1,z:1.2},
 ];
 const upperRooms=[
   {name:'Classroom A',door:1.45,z:-9.2},
   {name:'Classroom B',door:.45,z:1.2},
   {name:'Activity Room',door:5.1,z:1.2},
   {name:'Boys Toilet',door:9.65,z:1.2},
   {name:'Girls Toilet',door:13.1,z:1.2},
 ];
 const roomData=[...groundRooms.map(r=>({...r,floor:1,x:r.door})),...upperRooms.map(r=>({...r,floor:2,x:r.door}))];
 for(const y of [curb,deck]){
   const lower=y===curb;
   // The stair hall (x>3.3) is completely open to the corridor on both
   // storeys. Only the adjacent room's side wall and safety rails remain.
   horizontal(y,rear,L,3.3,lower?[[-10.1,1.85],[-1.1,1.85]]:[[1.45,1.85]]);
   if(lower){
     horizontal(y,frontLine,L,-2.2,[[-8.5,2.1]]);
     vertical(y,-5.5,B,rear);
     vertical(y,-2.2,frontLine,F);
   }else{
     horizontal(y,frontLine,L,2.2,[[.45,1.85]]);
   }
   horizontal(y,frontLine,2.2,R,[[5.1,1.65],[9.65,1.65],[13.1,1.45]]);
   vertical(y,3.3,B,rear);
   for(const x of [2.2,8,11.5])vertical(y,x,frontLine,F);
   for(const r of lower?groundRooms:upperRooms){
     const z=r.z<rear?rear+.135:frontLine-.135;
     sign(r.name,navy,r.door,y+2.91,z,1.45,.23,384,64,r.z<rear?0:Math.PI);
   }
   // Light strips and a distinct corridor floor.
   for(const x of [-11,-6,0,6,11])for(const z of [-9.1,-4.22,1.1]){
     // Don't mount fixtures over the open stairwell.
     if(y===curb&&x>=S.start&&z<-7.3)continue;
     box(cap,x,(y===curb?deck-th:roof)-.055,z,1.5,.11,.30);
     box(0xffefca,x,(y===curb?deck-th:roof)-.12,z,1.38,.035,.24);
   }
 }
 // Structural upper slab with real rectangular stairwell opening.
 const sb=S.z-S.half-.06,sf=S.z+S.half+.06;
 const slabs=[[L,R,B,sb],[L,S.start,sb,sf],[S.top,R,sb,sf],[L,R,sf,F]];
 for(const a of slabs)slab(0xc7d2d0,a,deck,th);
 for(const y of [curb,deck])part('plane',0x9eafb0,0,y+.023,(rear+frontLine)/2,R-L-.25,frontLine-rear-.14,1);
 part('plane',0xe3dfd0,0,curb+.012,m,site.width-.55,site.depth-.55,1);
 // 24 solid treads on a smooth navigation incline. Railings guard the
 // open sides on both levels, and the landing has a clear corridor door.
 const count=24,run=(S.top-S.bottom)/count,rise=(deck-curb)/count;
 for(let n=0;n<count;n++){
   const x=S.bottom+(n+.5)*run,y=curb+(n+1)*rise;
   box(n%2?0xb0bec2:0xa2b5b9,x,(curb+y)/2,S.z,run-.004,y-curb,2*S.half);
   box(navy,x-run/2+.035,y-.014,S.z,.055,.03,2*S.half-.08);
 }
 for(const side of [-1,1]){
   const z=S.z+side*(S.half+.035);
   for(let n=0;n<=8;n++){
     const x=S.bottom+(S.top-S.bottom)*n/8,y=ramp(x);
     box(navy,x,y+.48,z,.065,.96,.065);
   }
   box(teal,(S.bottom+S.top)/2,(deck+curb)/2+.96,z,Math.hypot(S.top-S.bottom,deck-curb),.085,.09,{roll:Math.atan2(deck-curb,S.top-S.bottom)});
   box(navy,(S.start+S.top)/2,deck+.5,z,S.top-S.start,.08,.10);
   box(navy,(S.start+S.top)/2,deck+.99,z,S.top-S.start,.08,.10);
   for(let n=0;n<=9;n++)box(navy,S.start+(S.top-S.start)*n/9,deck+.50,z,.065,1,.065);
 }
 box(navy,S.start,deck+.50,S.z,.10,.08,2*S.half);
 box(navy,S.start,deck+.98,S.z,.10,.08,2*S.half);
 for(const z of [S.z-.85,S.z,S.z+.85])box(navy,S.start,deck+.50,z,.07,1,.07);
 // Roof, clock and entry canopy. Sign is forward of the mounting face.
 slab(teal,[left-.16,right+.16,back-.16,front+.16],roof+.24,.24);
 for(const z of [back-.02,front+.02])box(brick,0,deck-.07,z,site.width+.1,.23,.15);
 for(const x of [left-.02,right+.02])box(brick,x,deck-.07,m,.15,.23,site.depth);
 box(teal,0,3.32,front+.60,6.4,.22,1.72);
 box(cap,0,3.45,front+.60,6.6,.07,1.82);
 for(const x of [-2.75,2.75]){box(navy,x,1.62,front+1.16,.19,3.05,.19);collide(x,front+1.16,.22,.22,3.21);}
 box(navy,0,roof+.72,front-.38,9.0,1.26,.52);
 sign('SCHOOL',navy,0,roof+.72,front-.09,7.8,.84,768,112);
 // The clock housing starts ON the roof slab, not at its underside.
 // Otherwise the housing and roof both render a downward face at roof Y.
 const clockBase=roof+.24;
 box(brick,0,clockBase+.70,m,3.9,1.4,3.5);
 box(teal,0,clockBase+1.49,m,4.15,.18,3.72);
 part('round',ivory,0,clockBase+.82,m+1.79,1.09,.09,1.09,{pitch:Math.PI/2});
 box(navy,0,clockBase+.95,m+1.86,.065,.28,.045);
 box(navy,.14,clockBase+.82,m+1.86,.28,.065,.045);
 furnishSchool(city,{L,R,B,F,deck,curb,blockers});
 return {bounds,slabs,blockers,roof,roomData};
}
export function schoolTraversal(lot,{bounds,slabs,blockers,roof}){
 const cs=Math.cos(lot.yaw),sn=Math.sin(lot.yaw);
 const local=(x,z)=>{const dx=x-lot.x,dz=z-lot.z;return [cs*dx-sn*dz,sn*dx+cs*dz];};
 const on=(x,z)=>x>=S.start&&x<=S.top&&Math.abs(z-S.z)<=S.half;
 const floor=(x,z)=>slabs.some(a=>contains(x,z,a));
 return {
  getGroundHeight(x,z,feet=0){
   const [u,v]=local(x,z);
   if(on(u,v))return ramp(u);
   return feet>=deck-.23&&floor(u,v)?deck:0;
  },
  getCeilingHeight(x,z,feet=0){
   const [u,v]=local(x,z);
   if(!contains(u,v,bounds))return Infinity;
   return feet<deck-.23&&floor(u,v)?deck-th:roof;
  },
  canDropFrom(x,z,feet){const [u,v]=local(x,z);return on(u,v)||feet>=deck-.23&&floor(u,v);},
  blocksGround(x,z,radius,feet=0,from){
   const [u,v]=local(x,z),p=from?local(from.x,from.z):[u,v];
   const lane=Math.abs(v-S.z)<=S.half-radius;
   if(on(u,v)){
     if(u>S.bottom-.04&&!lane)return true;
     if(!on(...p)&&u>S.bottom+.03&&p[0]<S.top-.02)return true;
     if(feet>=deck-.23&&!on(...p)&&p[0]<S.top-.02)return true;
   }
   if(on(...p)&&p[0]>S.bottom+.03&&p[0]<S.top-.03&&u>S.bottom&&u<S.top&&!lane)return true;
   if(feet>=deck-.23&&floor(...p)&&!on(u,v)&&!floor(u,v))return true;
   if(feet>=deck-.23&&contains(u,v,bounds)&&!on(u,v)){
     return blockers.some(g=>Math.hypot(Math.max(0,Math.abs(u-g.x)-g.w/2),Math.max(0,Math.abs(v-g.z)-g.d/2))<radius);
   }
   return false;
  }
 };
}
// One north-facing gate, permanently half open; the south boundary is solid.
export function addSchoolCampus(city){
 const {part,collide,sign}=city;
 const box=(color,x,y,z,w,h,d,opts)=>part('box',color,x,y,z,w,h,d,opts);
 const ground=(color,x,z,w,d,y=.024)=>part('plane',color,x,y,z,w,d,1);
 const H=1.86,t=.28,mid=(c.north+c.south)/2;
 ground(lawn,(c.left+c.right)/2,mid,c.right-c.left-.16,c.south-c.north-.16);
 function wall(x,z,w,d){
   box(0xd9cbb3,x,H/2,z,w,H,d);
   // Recess trim, avoid coplanar faces on piers/caps.
   box(brick,x,.18,z,w+.025,.36,d+.025);
   box(cap,x,H+.075,z,w+.10,.15,d+.10);
   collide(x,z,w+.10,d+.10,H+.15);
 }
 // Keep corner wall ends and caps from crossing at identical heights.
 // Horizontal wall spans the corners; side walls stop just inside it.
 for(const x of [c.left,c.right])wall(x,mid,t,c.south-c.north-.40);
 wall((c.left+c.right)/2,c.south,c.right-c.left+t,t);
 const x=c.northGateX,z=c.north,a=x-c.northGateWidth/2,b=x+c.northGateWidth/2;
 // Broad masonry gateway with raised sign and separate pilaster faces.
 // Terminate masonry and caps inside the thicker pilasters, not on
 // their inner face. Neither wall end nor cap protrudes into the gate.
 const westEnd=a-.59,eastStart=b+.59;
 wall((c.left+westEnd)/2,z,westEnd-c.left,t);
 wall((eastStart+c.right)/2,z,c.right-eastStart,t);
 for(const side of [-1,1]){
   const px=x+side*(c.northGateWidth/2+.37);
   box(brick,px,1.48,z,.74,2.96,.84);
   box(navy,px,.21,z,.84,.42,.94);
   box(cap,px,3.04,z,.87,.16,.98);
   box(teal,px,3.19,z,.68,.14,.71);
   box(navy,px,2.47,z-.46,.29,.46,.12);
   box(0xffe4aa,px,2.47,z-.54,.18,.30,.055);
   collide(px,z,.87,.98,3.26);
 }
 box(navy,x,3.54,z,c.northGateWidth+1.55,.60,.72);
 box(teal,x,3.91,z,c.northGateWidth+1.70,.14,.83);
 sign('SCHOOL CAMPUS',navy,x,3.54,z-.375,c.northGateWidth+1.15,.42,768,80,Math.PI);
 sign('SCHOOL CAMPUS',navy,x,3.54,z+.375,c.northGateWidth+1.15,.42,768,80);
 // Sliding leaf occupies the west half of the aperture and overlaps its
 // pocket along the inside of the wall. East half remains 3m clear.
 const gx=x-c.northGateWidth/2,gz=z+.31,len=c.northGateWidth-.12;
 for(const yy of [.27,1.58])box(navy,gx,yy,gz,len,.13,.12);
 for(let n=0;n<=16;n++)box(teal,gx-len/2+n*len/16,.925,gz,.065,1.22,.085);
 for(const u of [gx-len/2,gx+len/2])box(navy,u,.93,gz,.14,1.50,.14);
 for(const u of [gx-len*.35,gx+len*.35])part('round',navy,u,.12,gz,.22,.20,.22);
 box(cap,gx,.044,gz,len+.30,.07,.18);
 collide(gx,gz,len,.16,1.66);
 // Security booth with opaque windows, an open side doorway and desk.
 const bx=-72,bz=-81.45,bw=3.8,bd=3.8;
 ground(path,bx,bz,bw+.55,bd+.55,.065);
 box(brick,bx,.48,bz,bw,.96,bd);
 box(ivory,bx,1.88,bz,bw,1.84,bd);
 box(navy,bx,2.89,bz,bw+.38,.20,bd+.38);
 box(teal,bx,3.04,bz,bw+.48,.11,bd+.48);
 for(const side of [-1,1]){
   box(navy,bx,1.92,bz+side*(bd/2+.025),2.72,1.26,.10);
   box(glass,bx,1.92,bz+side*(bd/2+.092),2.52,1.08,.04);
   box(ivory,bx,1.92,bz+side*(bd/2+.126),.09,1.08,.035);
 }
 box(navy,bx+bw/2+.035,1.52,bz, .10,2.54,1.10);
 box(glass,bx+bw/2+.104,1.87,bz,.035,1.04,.82);
 box(cap,bx+bw/2+.135,1.10,bz+.32,.04,.09,.12);
 sign('SECURITY',navy,bx,2.71,bz-bd/2-.06,2.65,.28,384,64,Math.PI);
 collide(bx,bz,bw,bd,3.1);
 // Gate to school's west entrance, via the east edge of the sports court.
 ground(path,-63.5,-82.22,2.6,5.70,.082);
 ground(path,-55.0,-79.7,19.6,1.85,.084);
 ground(path,-46.5,-74.35,2.25,12.55,.086);
 ground(path,-43.75,-69.15,5.1,3.1,.09);
 ground(path,-56.0,-64.9,19.8,1.70,.087);
 // Playground replaces assembly court. Static colorful low-poly equipment.
 const px=c.playgroundX,pz=c.playgroundZ;
 ground(0xd3b28b,px,pz,11.4,9.4,.064);
 ground(0x92b4ad,px,pz,10.9,8.9,.071);
 const red=0xd86552,yellow=0xe5b74d,blue=0x5489b1,steel=0x56717b;
 // Slide: raised deck, access ladder, chute and side rails.
 const sx=px-3.1,sz=pz-1.7;
 for(const dx of [-.52,.52])for(const dz of [-.48,.48])box(steel,sx+dx,.95,sz+dz,.12,1.9,.12);
 box(yellow,sx,1.92,sz,1.24,.14,1.14);
 for(const side of [-1,1]){
   box(red,sx+side*.56,2.30,sz,.08,.66,1.12);
   // Ladder feet farther back; top meets the raised platform.
   const bottomZ=sz-1.03,topZ=sz-.48,bottomY=.09,topY=1.86;
   box(steel,sx+side*.40,(bottomY+topY)/2,(bottomZ+topZ)/2,.08,Math.hypot(topY-bottomY,topZ-bottomZ),.08,{pitch:Math.atan2(topZ-bottomZ,topY-bottomY)});
 }
 for(let n=0;n<6;n++)box(steel,sx,.32+n*.27,sz-1.03+(.32+n*.27-.09)*.55/1.77,.84,.065,.085);
 const dy=1.65,run=2.60,angle=Math.atan2(dy,run);
 box(blue,sx,1.09,sz+1.75,.86,.12,Math.hypot(dy,run),{pitch:angle});
 for(const side of [-1,1])box(blue,sx+side*.47,1.18,sz+1.75,.09,.25,Math.hypot(dy,run),{pitch:angle});
 collide(sx,sz+.70,1.30,3.9,2.6);
 // Two swings on braced A-frames.
 const ax=px+.25,az=pz-2.05;
 for(const dx of [-1.65,1.65])for(const side of [-1,1]){
   const footZ=az+side*1.24,headZ=az+side*.035,footY=.11,headY=2.55;
   const len=Math.hypot(headY-footY,headZ-footZ);
   // The top of each leg converges on the crossbar; feet spread outward.
   box(steel,ax+dx,(footY+headY)/2,(footZ+headZ)/2,.13,len,.13,
     {pitch:Math.atan2(headZ-footZ,headY-footY)});
   box(navy,ax+dx,.091,footZ,.32,.10,.32);
   collide(ax+dx,footZ,.32,.32,2.7);
   // Short braces at the A-frame ends, well clear of the swing seats.
 }
 for(const dx of [-1.65,1.65]){
   box(steel,ax+dx,1.35,az,.12,.10,1.27);
   box(navy,ax+dx,2.57,az,.22,.19,.21);
 }
 box(red,ax,2.66,az,3.56,.14,.16);
 for(const dx of [-.77,.77]){
   box(yellow,ax+dx,.83,az,.69,.10,.42);
   for(const side of [-1,1])box(steel,ax+dx+side*.28,1.76,az,.035,1.66,.035);
   collide(ax+dx,az,.72,.50,.9);
 }
 // Seesaw and climbing frame, separated from the walking route.
 const qx=px+2.65,qz=pz+1.80;
 box(steel,qx,.35,qz,.46,.70,.70);
 box(yellow,qx,.76,qz,3.10,.13,.32,{roll:.10});
 for(const side of [-1,1]){
   box(red,qx+side*1.32,.80+side*.13,qz,.46,.10,.53);
   box(steel,qx+side*1.05,1.04+side*.10,qz,.08,.40,.09);
   box(steel,qx+side*1.05,1.25+side*.10,qz,.08,.08,.40);
 }
 collide(qx,qz,3.15,.70,1.4);
 const mx=px-1.35,mz=pz+2.70;
 for(const dx of [-1.15,1.15])for(const dz of [-.66,.66]){
   box(steel,mx+dx,1.09,mz+dz,.10,2.18,.10);collide(mx+dx,mz+dz,.14,.14,2.18);
 }
 for(const dz of [-.66,.66])box(red,mx,2.18,mz+dz,2.40,.10,.10);
 for(let n=0;n<7;n++)box(yellow,mx-1.1+n*.367,2.18,mz,.075,.075,1.35);
 addPlanter(city,px-4.65,pz+3.55,{color:cap});
 addSchoolOutdoorFurniture(city);
 addSchoolFlowerBorders(city);
}
// All campus benches are authored here so their orientation is consistent.
 // addBench has its back at local -Z; yaw=PI faces the activity at north.
export const schoolOutdoorBenches=Object.freeze([
 {x:-62,z:-67.15,yaw:Math.PI,area:'court'},
 {x:-56.0,z:-67.15,yaw:Math.PI,area:'court'},
 {x:c.gardenX-1.77,z:c.gardenZ+3.70,yaw:Math.PI,area:'garden'},
 {x:c.gardenX+1.91,z:c.gardenZ+3.70,yaw:Math.PI,area:'garden'},
 {x:c.playgroundX-2.35,z:c.playgroundZ+4.55,yaw:Math.PI,area:'playground'},
 {x:c.playgroundX+2.35,z:c.playgroundZ+4.55,yaw:Math.PI,area:'playground'},
]);
export const schoolOutdoorBins=Object.freeze([
 {x:-59,z:-67.15},{x:c.gardenX+.07,z:c.gardenZ+3.70},
 {x:c.playgroundX,z:c.playgroundZ+4.55},{x:-60.4,z:-83.1},
]);
export function addSchoolOutdoorFurniture(city){
 for(const {x,z,yaw} of schoolOutdoorBenches){
   const cs=Math.cos(yaw),sn=Math.sin(yaw);
   const transform=(u,v)=>[x+cs*u+sn*v,z-sn*u+cs*v];
   addBench({
     part(shape,color,u,y,v,w,h,d,o){
       const [wx,wz]=transform(u,v);
       city.part(shape,color,wx,y+.08,wz,w,h,d,{...o,yaw:yaw+(o?.yaw??0)});
     },
     collide(u,v,w,d,h){
       const [wx,wz]=transform(u,v);
       city.collide(wx,wz,Math.abs(cs)*w+Math.abs(sn)*d,Math.abs(sn)*w+Math.abs(cs)*d,h+.08);
     }
   },0,0);
   city.part('plane',0xd8ccb0,x,.119,z,2.85,1.05,1);
 }
 // Lidded school litter/recycling bins, with a visible front opening.
 for(const [i,{x,z}] of schoolOutdoorBins.entries()){
   const color=i%2?0x438778:0x527e9d;
   city.part('box',navy,x,.16,z,.58,.16,.53);
   city.part('box',color,x,.53,z,.54,.66,.49);
   city.part('box',navy,x,.90,z,.62,.12,.57);
   city.part('box',darkBin,x,.76,z-.251,.34,.15,.024);
   city.part('box',ivory,x,.48,z-.254,.19,.20,.018);
   city.part('box',color,x,.48,z-.268,.055,.13,.016);
   city.collide(x,z,.62,.57,.96);
 }
}
const darkBin=0x263b44;
// Planting strips fill the narrow non-pedestrian gaps without touching the main door.
export function schoolFlowerBorders(){
 return [
   ...[-39.7,-34.65,-29.6,-24.55].flatMap(x=>[
     {x,z:-84.64,w:4.74,d:.67},{x,z:-53.70,w:4.74,d:.67}
   ]),
   ...[-81.9,-76.8,-71.7,-66.6,-61.5,-56.4].map(z=>({x:-22.46,z,w:.98,d:4.78})),
 ];
}
export function addSchoolFlowerBorders(city){
 const {part,collide}=city;
 const colors=[0xe5ad56,0xdb869d,0x947cc7,0xf2d9a1,0xdf795e];
 for(const [j,{x,z,w,d}] of schoolFlowerBorders().entries()){
   part('box',0xa28a72,x,.31,z,w,.60,d);
   part('box',0x766650,x,.621,z,w-.12,.045,d-.12);
   const alongX=w>d,span=Math.max(w,d),n=Math.floor(span/.52);
   for(let k=0;k<n;k++){
     const u=(k-(n-1)/2)*.52,xx=x+(alongX?u:0),zz=z+(alongX?0:u);
     part('crown',k%2?0x689956:0x4d844d,xx,.80,zz,.45,.40,.45,{cutoff:55});
     part('crown',colors[(j+k)%colors.length],xx,.99+(k%2)*.045,zz,.23,.21,.23,{cutoff:55});
   }
   collide(x,z,w,d,.65);
 }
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
