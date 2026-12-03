import { furnishSpecialRooms } from './school-special-rooms.js';

// Static school furnishings. Ground objects reuse the city collision grid;
// upper-storey objects use the school's existing floor-aware blocker list.
const wood=0xbc8d62,metal=0x526a76,navy=0x314c5c,white=0xf4f3e6,
 ceramic=0xdbe7e5,teal=0x418e88,blue=0x6597bc,dark=0x364a52;
export const schoolChildSeat=Object.freeze({top:.30,offset:.67,depth:.36,tableTop:.66});
export const schoolDeskRows=Object.freeze([-11.25,-8.7,-6.15,-3.60]);
export function schoolClassroomBounds(B,F){return [[B+.24,-6.05-.16],[-2.40+.16,F-.24]];}
export function schoolDeskColumns(z0,z1){return [z0+1.08,(z0+z1)/2,z1-1.08];}
export function furnishSchool({part,collide},{L,R,B,F,deck,curb,blockers}){
 const box=(c,x,y,z,w,h,d,o)=>part('box',c,x,y,z,w,h,d,o);
 const solid=(y,x,z,w,d,h)=>{
   if(y===deck)blockers.push({x,z,w,d});
   else collide(x,z,w,d,y+h);
 };
 function desk(y,x,z,color=wood){
   // Students face -X. Chairs are behind the desk, leaving the rear aisle.
   const {top,offset,depth,tableTop}=schoolChildSeat;
   box(color,x,y+tableTop-.045,z,.65,.09,1.13);
   for(const a of [-1,1])for(const b of [-1,1])
     box(metal,x+a*.25,y+(tableTop-.09)/2,z+b*.46,.075,tableTop-.09,.075);
   box(0xc8a57e,x-.25,y+.48,z,.065,.22,.96);
   const cx=x+offset;
   box(teal,cx,y+top-.035,z,depth,.07,.49);
   box(teal,cx+depth/2-.035,y+top+.17,z,.07,.34,.49);
   for(const a of [-1,1])for(const b of [-1,1])
     box(metal,cx+a*(depth/2-.05),y+(top-.07)/2,z+b*.19,.055,top-.07,.055);
   solid(y,x,z,.65,1.13,tableTop);
   solid(y,cx,z,depth,.51,top+.34);
   box(0xf0e3b8,x-.05,y+tableTop+.012,z-.17,.31,.022,.39);
   box(0x4f7fa1,x+.14,y+tableTop+.027,z+.22,.025,.025,.25);
 }
 function classroom(z0,z1){
   const y=deck,mid=(z0+z1)/2;
   // Whiteboard sits on the -X teaching wall, not beside the doorway.
   box(navy,L+.10,y+2.25,mid,.12,1.88,4.35);
   box(white,L+.176,y+2.25,mid,.034,1.69,4.16);
   box(metal,L+.27,y+1.33,mid,.22,.075,4.20);
   for(let i=0;i<3;i++)box([0x304955,0x458989,0xc56959][i],L+.29,y+1.39,mid-.27+i*.22,.04,.04,.16);
   box(wood,L+1.65,y+.82,mid,1.10,.11,1.80);
   for(const dx of [-.44,.44])for(const dz of [-.75,.75])
     box(metal,L+1.65+dx,y+.39,mid+dz,.085,.78,.085);
   solid(y,L+1.65,mid,1.12,1.82,.88);
   box(0x527d92,L+1.63,y+.90,mid-.45,.35,.06,.48);
   // Four rows of three individual desks. Wide perimeter and rear aisles.
   const zs=schoolDeskColumns(z0,z1);
   for(const x of schoolDeskRows)for(const z of zs)desk(y,x,z);
   // Wall-mounted storage at the back, away from the door/rear aisle.
   const bx=z1-.33;
   box(0x557987,-.75,y+.57,bx,2.05,1.14,.48);
   for(const x of [-1.40,-.72,-.04]){
     box(wood,x,y+.57,bx-.255,.61,.97,.036);
     box(navy,x+.19,y+.62,bx-.282,.08,.035,.025);
   }
   solid(y,-.75,bx,2.05,.51,1.14);
   for(let j=0;j<7;j++){
     const h=.21+(j%3)*.055;
     box([0x739bb5,0xd6a15e,0x86a76b,0xbb788c][j%4],-1.55+j*.13,y+1.14+h/2,bx,.105,h,.30);
   }
   part('pole',metal,.04,y+1.17,bx,.24,.06,.24);
   part('pole',metal,.04,y+1.32,bx,.055,.25,.055);
   part('round',0x6099ba,.04,y+1.49,bx,.34,.34,.34);
   for(const [dx,dy,dz] of [[.08,.08,.115],[-.11,-.025,.09],[.04,-.10,-.095]])
     part('crown',0x79a76c,.04+dx,y+1.49+dy,bx+dz,.15,.13,.09);
   const rear=z1<0,wallZ=rear?z1+.06:z0-.06,faceZ=rear?-1:1;
   function poster(x,c){
     box(wood,x,y+2.26,wallZ,1.8,1.12,.09);
     box(0xf7efda,x,y+2.26,wallZ+faceZ*.061,1.65,.97,.025);
     box(c,x,y+2.63,wallZ+faceZ*.082,1.46,.16,.018);
   }
   poster(-10.6,0x6a9bad);
   for(let j=0;j<4;j++){
     const x=-11.15+j*.36;
     if(j%2===0)box([0xd77f67,0x7ea96b][j/2],x,y+2.20,wallZ+faceZ*.091,.23,.25,.02,{roll:j===2?Math.PI/4:0});
     else part('round',j===1?0xe2b756:0x8b86c7,x,y+2.20,wallZ+faceZ*.102,.24,.04,.24,{pitch:Math.PI/2});
   }
   poster(-6.45,0x78a68d);
   for(let j=0;j<5;j++)box([0x6b9da7,0x91b56c,0xe0ad60][j%3],-7.01+j*.28,y+2.08+.055*j,wallZ+faceZ*.091,.18,.28+.11*j,.02);
   part('pole',navy,L+.095,y+3.59,mid,.54,.10,.54,{roll:Math.PI/2});
   part('pole',white,L+.16,y+3.59,mid,.46,.04,.46,{roll:Math.PI/2});
   box(navy,L+.191,y+3.68,mid,.022,.18,.025);
   box(navy,L+.194,y+3.59,mid+.062,.022,.025,.13);
   for(const z of [mid-1.55,mid+1.55]){
     box(0x6e9293,L+.43,y+.28,z,.58,.55,.62);
     box(0x90aca6,L+.43,y+.57,z,.64,.075,.68);
     solid(y,L+.43,z,.64,.68,.61);
   }
 }
 for(const [z0,z1] of schoolClassroomBounds(B,F))classroom(z0,z1);
 // Each toilet is independently accessed from the main corridor, with
 // separate cubicles, washbasin, mirror, soap, bin and opaque privacy panels.
 function toilet(y,l,r,boys){
   const mid=(l+r)/2,z=F-1.10,partition=0x79a1a5;
   const floorColor=boys?0xb1cbd7:0xdac0c8;
   part('plane',floorColor,mid,y+.026,(F-2.40)/2,r-l-.22,F+2.40-.24,1);
   // Two ceramic WCs along the exterior wall. Each has a visible seat,
   // recessed dark opening, tank and flush button.
   for(const x of [l+(r-l)*.25,l+(r-l)*.75]){
     box(ceramic,x,y+.19,z,.42,.38,.43);
     part('round',white,x,y+.40,z-.20,.62,.30,.72);
     part('round',dark,x,y+.565,z-.20,.35,.035,.44);
     part('round',ceramic,x,y+.588,z-.20,.54,.045,.62);
     part('round',0x526b72,x,y+.618,z-.20,.32,.022,.40);
     box(white,x,y+.66,z+.32,.58,.64,.25);
     box(metal,x+.12,y+1.00,z+.32,.09,.035,.08);
     solid(y,x,z,.63,.97,1.02);
   }
   box(partition,mid,y+1.08,F-1.02,.095,2.16,1.92);
   solid(y,mid,F-1.02,.095,1.92,2.16);
   // Short staggered screens give privacy without blocking entry.
   for(const x of [l+.27,r-.27]){
     box(partition,x,y+1.05,F-2.08,.40,2.10,.09);
     solid(y,x,F-2.08,.40,.09,2.10);
   }
   const sx=l+.32,sz=.18;
   box(0x698996,sx,y+.40,sz,.45,.80,1.10);
   box(white,sx,y+.85,sz,.62,.14,1.22);
   box(0x73939f,sx+.07,y+.926,sz,.34,.025,.63);
   box(metal,sx-.12,y+1.05,sz,.08,.24,.08);
   box(metal,sx-.025,y+1.16,sz,.25,.065,.08);
   box(navy,l+.139,y+1.67,sz,.055,.96,1.03);
   box(0xa2c9d2,l+.177,y+1.67,sz,.03,.83,.91);
   box(0xe2b967,l+.18,y+1.26,sz+.65,.12,.24,.15);
   solid(y,sx,sz,.62,1.22,.92);
   part('pole',0x577782,r-.35,y+.28,-.76,.40,.56,.40);
   part('pole',metal,r-.35,y+.57,-.76,.44,.065,.44);
   solid(y,r-.35,-.76,.44,.44,.61);
 }
 for(const y of [curb,deck]){
   toilet(y,8.10,11.40,true);
   toilet(y,11.60,R-.10,false);
 }
 // A compact starter canteen; the entrance and centre aisle are clear.
 const y=curb;
 box(0x547d82,-12.85,y+.56,3.94,3.25,1.12,1.10);
 box(wood,-12.85,y+1.15,3.94,3.35,.10,1.24);
 for(const x of [-13.75,-12.85,-11.95]){
   box(white,x,y+1.25,3.94,.55,.10,.46);
   box(0xd3a05d,x,y+1.37,3.94,.36,.15,.31);
 }
 solid(y,-12.85,3.94,3.35,1.24,1.21);
 for(const x of [-12.65,-5.05]){
   const z=.65;
   box(wood,x,y+.75,z,1.75,.10,.95);
   for(const dx of [-.70,.70])for(const dz of [-.35,.35])
     box(metal,x+dx,y+.35,z+dz,.09,.70,.09);
   solid(y,x,z,1.75,.95,.81);
   for(const side of [-1,1]){
     box(teal,x,y+.44,z+side*.91,1.55,.095,.45);
     for(const dx of [-.60,.60])box(metal,x+dx,y+.22,z+side*.91,.09,.44,.35);
     solid(y,x,z+side*.91,1.55,.45,.50);
   }
 }
 furnishSpecialRooms({part,solid},{L,R,B,F,deck,curb});
}
