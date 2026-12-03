import { sites, siteFootprint } from './layout.js';
import { treatmentBed } from './emergency-layout.js';
import { curb } from './streets.js';

export const hospitalDeck=4.56;
export const hospitalStair=Object.freeze({x:1.25,half:1.10,bottom:2.30,top:-5.30,approach:2.90});
const white=0xf3f0df,teal=0x369b96,navy=0x355e68,mint=0x9bc9bf,steel=0x829ca1,
  cream=0xf3e3bf,blue=0x77a9be,red=0xd95c59,floorTint=0xd8dfd5;
const deck=hospitalDeck,th=.24,roof=8.15;
const S=hospitalStair;
const site=sites.hospital;
const {left,right,back,front,openings}=siteFootprint(site);
const L=left+.34,R=right-.34,B=back+.34,F=front-.34;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const ramp=z=>curb+(deck-curb)*clamp((S.bottom-z)/(S.bottom-S.top),0,1);
const inside=(x,z,l,r,b,f)=>x>=l&&x<=r&&z>=b&&z<=f;
const distance=(x,z,g)=>Math.hypot(Math.max(0,Math.abs(x-g.x)-g.w/2),Math.max(0,Math.abs(z-g.z)-g.d/2));
export function buildHospital(city){
 const {part,collide,sign}=city;
 const upper=[];
 const box=(c,x,y,z,w,h,d,opts)=>part('box',c,x,y,z,w,h,d,opts);
 const slab=(c,l,r,b,f,y,h)=>{if(r>l&&f>b)box(c,(l+r)/2,y-h/2,(b+f)/2,r-l,h,f-b);};
 const plane=(c,x,y,z,w,d)=>part('plane',c,x,y,z,w,d,1);
 function obstacle(x,z,w,d,y,h){
   if(y>=deck-.05)upper.push({x,z,w,d});
   else collide(x,z,w,d,y+h);
 }
 function wall(x,z,w,d,y=curb,top=deck-th,c=white,solid=true){
   if(w<=0||d<=0||top<=y)return;
   box(c,x,(y+top)/2,z,w,top-y,d);
   if(solid)obstacle(x,z,w,d,y,top-y);
 }
 function furniture(c,x,z,w,h,d,y=curb){
   box(c,x,y+h/2,z,w,h,d);obstacle(x,z,w,d,y,h);
 }
 // Ground slab and forecourt preserve the original garage positions.
 slab(0xc3ccca,left,right,back,14,curb,curb);
 collide(0,(back+14)/2,site.width,14-back,curb);
 plane(floorTint,0,curb+.022,(back+front)/2,site.width-.7,site.depth-.7);
 plane(0xc0c7c5,0,curb+.018,(front+14)/2,site.width,14-front);
 for(const bay of openings.slice(0,-1))for(const s of [-1,1]){
   plane(cream,bay.x+s*2.22,curb+.042,front+2.2,.10,4.1);
   plane(0x58aaa0,bay.x+s*1.70,curb+.045,front-2.95,.09,5.7);
 }
 // Both ambulance openings and patient entry use the existing site footprint.
 for(const x of [left+.17,right-.17]){
   wall(x,(back+front)/2,.34,site.depth,curb,deck-th);
   collide(x,(back+front)/2,.34,site.depth,roof);
 }
 wall(0,back+.17,site.width-.68,.34,curb,deck-th);
 collide(0,back+.17,site.width-.68,.34,roof);
 let cursor=L;
 for(const e of openings){
   const a=e.x-e.width/2,b=e.x+e.width/2;
   wall((cursor+a)/2,front-.17,a-cursor,.34);
   if(a>cursor)collide((cursor+a)/2,front-.17,a-cursor,.34,roof);
   wall(e.x,front-.17,e.width,.34,curb+e.height,deck-th,white,false);
   for(const s of [-1,1])box(teal,e.x+s*(e.width/2+.075),curb+e.height/2,front+.07,.15,e.height,.14);
   box(teal,e.x,curb+e.height+.09,front+.10,e.width+.18,.16,.20);
   cursor=b;
 }
 wall((cursor+R)/2,front-.17,R-cursor,.34);
 collide((cursor+R)/2,front-.17,R-cursor,.34,roof);
 // Upper shell with genuine window openings and continuous perimeter collision.
 function facade(x,z,length,yaw,centers){
   const c=Math.cos(yaw),s=Math.sin(yaw),p=(color,u,y,v,w,h,d)=>box(color,x+c*u+s*v,y,z-s*u+c*v,w,h,d,{yaw});
   p(white,0,deck+.48,0,length,.96,.34);
   p(white,0,roof-.37,0,length,.74,.34);
   const low=deck+.96,high=roof-.74;
   let a=-length/2;
   for(const u of centers){
     const w=2.55,lo=u-w/2,hi=u+w/2;
     p(white,(a+lo)/2,(low+high)/2,0,lo-a,high-low,.34);
     p(blue,u,(low+high)/2,.028,w-.06,high-low-.04,.18);
     p(navy,u,(low+high)/2,.144,.065,high-low-.08,.065);
     for(const side of [-1,1])p(teal,u+side*w/2,(low+high)/2,.185,.105,high-low+.10,.12);
     p(cream,u,low-.065,.20,w+.17,.12,.30);
     a=hi;
   }
   p(white,(a+length/2)/2,(low+high)/2,0,length/2-a,high-low,.34);
 }
 facade(0,front-.17,site.width-.68,0,[-8.9,-4.45,0,4.45,8.9]);
 facade(0,back+.17,site.width-.68,Math.PI,[-8.9,-4.45,0,4.45,8.9]);
 facade(left+.17,(back+front)/2,site.depth,-Math.PI/2,[-4.5,0,4.5]);
 facade(right-.17,(back+front)/2,site.depth,Math.PI/2,[-4.5,0,4.5]);
 // No upstairs wall spans a ground opening in the global obstacle list.
 for(const g of [{x:0,z:front-.17,w:site.width,d:.34},{x:0,z:back+.17,w:site.width,d:.34},
 {x:left+.17,z:(back+front)/2,w:.34,d:site.depth},{x:right-.17,z:(back+front)/2,w:.34,d:site.depth}])upper.push(g);
 const sl=S.x-S.half-.09,sr=S.x+S.half+.09,st=S.top,sb=S.approach;
 const slabs=[[L,R,B,st],[L,sl,st,sb],[sr,R,st,sb],[L,R,sb,F]];
 for(const a of slabs)slab(0xcbd8d4,...a,deck,th);
 // Physical steps over a smooth navigation surface; stairwell actually open.
 const count=28,run=(S.bottom-S.top)/count,rise=(deck-curb)/count;
 for(let i=0;i<count;i++){
   const z=S.bottom-(i+.5)*run,y=curb+(i+1)*rise;
   box(i%2?0xaac4bf:0xc0d0c8,S.x,(curb+y)/2,z,2*S.half,y-curb,run-.006);
   box(navy,S.x,y-.026,z+run/2-.021,2*S.half-.06,.038,.035);
 }
 for(const side of [-1,1]){
   const x=S.x+side*S.half;
   for(let i=0;i<=7;i++){
     const z=S.bottom-(S.bottom-S.top)*i/7,y=ramp(z);
     box(navy,x,y+.48,z,.085,.96,.085);
   }
   box(teal,x,(deck+curb)/2+.98,(S.top+S.bottom)/2,.095,.10,Math.hypot(S.bottom-S.top,deck-curb),{pitch:Math.atan2(deck-curb,S.bottom-S.top)});
   // Side collision on ground level is kept away from the stair centre.
   const edge=x+side*.10;
   collide(edge,(S.top+S.bottom)/2,.12,S.bottom-S.top,deck);
   upper.push({x:edge,z:(st+sb)/2,w:.14,d:sb-st});
   box(navy,edge,deck+.50,(st+sb)/2,.095,1.0,sb-st);
 }
 upper.push({x:S.x,z:sb+.04,w:2*S.half+.16,d:.12});
 box(teal,S.x,deck+.55,sb+.04,2*S.half+.16,.10,.12);
 for(const x of [sl+.12,S.x,sr-.12])box(navy,x,deck+.53,sb+.04,.075,1.06,.075);
 // Roof, cornices, medical cross, two sheltered entrances and signage.
 slab(white,left-.22,right+.22,back-.22,front+.22,roof+.24,.24);
 for(const z of [front+.02,back-.02])box(teal,0,roof+.40,z,site.width+.44,.32,.20);
 for(const x of [left-.12,right+.12])box(teal,x,roof+.40,(back+front)/2,.20,.32,site.depth-.20);
 for(const z of [front+.06,back-.06])box(teal,0,deck-.06,z,site.width+.12,.28,.21);
 for(const x of [left-.055,right+.055])box(teal,x,deck-.06,(back+front)/2,.21,.28,site.depth);
 box(teal,0,roof+1.24,front-.60,4.0,2.05,.82);
 box(white,0,roof+1.24,front-.15,.53,1.51,.09);
 for(const s of [-1,1])box(white,s*.51,roof+1.24,front-.15,.49,.53,.09);
 sign('HOSPITAL',teal,0,roof+.03,front+.19,8.6,.47,768,72);
 for(const [i,e] of openings.entries()){
   const ambulance=i<2;
   const w=e.width+.45,h=curb+e.height+.20,d=ambulance?1.85:1.58;
   box(ambulance?red:teal,e.x,h,front+d/2,w,.17,d);
   box(cream,e.x,h+.13,front+d/2,w-.12,.08,d-.10);
   sign(ambulance?'EMERGENCY':'PATIENT ENTRANCE',ambulance?red:teal,e.x,h,front+d+.03,w-.15,.16,512,64);
 }
 for(const x of [4.1,6.65]){
   box(navy,x,2.05,front+.035,2.15,1.66,.12);
   box(blue,x,2.05,front+.112,1.95,1.44,.055);
   box(white,x,2.05,front+.153,.07,1.42,.028);
 }
 for(const x of [-7.8,7.8]){
   box(steel,x,roof+.58,back+2.1,1.6,.63,1.0);
   for(let i=0;i<5;i++)box(navy,x-.48+i*.24,roof+.91,back+2.1,.08,.035,.77);
 }
 // Ground treatment room: broad opening at z=-6.7 for the stretcher.
 const wallTop=deck-th;
 for(const [a,b] of [[B,-8.1],[-5.55,-3.0]])wall(3.65,(a+b)/2,.22,b-a);
 wall(3.65,-6.825,.22,2.55,curb+2.55,wallTop,white,false);
 // A second 2.4m opening on the front treatment partition.
 for(const [a,b] of [[3.65,5.75],[8.15,R]])wall((a+b)/2,-3.0,b-a,.22);
 wall(6.95,-3,2.4,.22,curb+2.55,wallTop,white,false);
 sign('TREATMENT / ER',teal,6.95,2.80,-2.855,4.1,.38,512,72);
 sign('TREATMENT',teal,7.3,3.03,B+.055,4.1,.42,512,72);
 // Furniture helpers register collision only on their own storey.
 function bed(x,z,y=curb,tint=mint){
   for(const s of [-1,1])box(steel,x,y+.25,z+s*.78,.84,.50,.13);
   box(navy,x,y+.52,z,1.02,.13,2.12);
   box(white,x,y+.68,z,.96,.20,2.04);
   box(tint,x,y+.81,z+.32,.92,.065,1.15);
   box(cream,x,y+.83,z-.72,.72,.14,.37);
   for(const s of [-1,1]){
     box(steel,x+s*.52,y+.94,z+.28,.065,.08,1.10);
     for(const dz of [-.21,.76])box(steel,x+s*.52,y+.83,z+dz,.055,.24,.055);
   }
   obstacle(x,z,1.12,2.14,y,1.0);
   box(steel,x+.85,y+.66,z-.70,.09,1.32,.09);
   box(navy,x+.85,y+1.30,z-.70,.44,.32,.15);
   box(0xa1d5a0,x+.85,y+1.30,z-.603,.35,.24,.026);
   obstacle(x+.85,z-.70,.43,.28,y,1.48);
 }
 function cabinet(x,z,w,y=curb){
   furniture(cream,x,z,w,1.90,.53,y);
   for(let i=0;i<3;i++){
     box(mint,x,y+.39+i*.55,z+.284,w-.10,.48,.036);
     box(navy,x+.20,y+.40+i*.55,z+.32,.12,.045,.045);
   }
 }
 function desk(x,z,w,y=curb){
   furniture(teal,x,z,w,.89,.83,y);
   box(white,x,y+.94,z,w+.08,.10,.92);
   box(navy,x-.33,y+1.24,z-.15,.52,.43,.11);
   box(blue,x-.33,y+1.24,z-.077,.43,.34,.023);
   box(steel,x-.33,y+1.01,z+.16,.45,.045,.20);
 }
 function chair(x,z,y=curb,tint=blue){
   for(const s of [-1,1])box(steel,x+s*.22,y+.20,z,.07,.40,.43);
   box(tint,x,y+.45,z,.53,.10,.50);
   box(tint,x,y+.77,z-.22,.53,.54,.09);
   obstacle(x,z,.55,.54,y,1.04);
 }
 function bench(x,z,y=curb){
   box(navy,x,y+.23,z,2.12,.46,.11);
   for(let i=0;i<3;i++){
     const u=x+(i-1)*.71;
     box(blue,u,y+.46,z,.66,.12,.52);box(blue,u,y+.77,z-.24,.65,.53,.11);
   }
   obstacle(x,z,2.12,.61,y,1.03);
 }
 bed(treatmentBed.x,treatmentBed.z);
 bed(9.55,-8.55,curb,blue);
 cabinet(9.5,B+.46,2.9);
 cabinet(5.1,B+.46,1.6);
 // Main reception and waiting area are to the right of the staircase.
 desk(6.25,.60,3.0);
 sign('RECEPTION',teal,6.25,1.42,1.08,2.4,.35,384,72);
 chair(6.25,-.35);
 bench(9.45,-1.88);bench(9.55,.60);
 furniture(cream,10.8,2.52,.53,.86,.43);
 box(teal,10.8,1.15,2.52,.58,.34,.48);
 sign('WAITING AREA',teal,9.05,2.74,-2.85,2.7,.33,384,64);
 // Keep the original ambulance-to-treatment path visibly marked.
 const guide=[[openings[0].x,front-.30],[openings[0].x,-6.75],[4.65,-6.75],[4.65,-8.0]];
 for(let i=1;i<guide.length;i++){
   const [x,z]=guide[i-1],[u,v]=guide[i],len=Math.hypot(u-x,v-z);
   part('plane',teal,(x+u)/2,curb+.057,(z+v)/2,.12,len-.12,1,{yaw:Math.atan2(u-x,v-z)});
 }
 cabinet(-10.8,-9.8,1.25);
 // Second floor: three ward rooms along the back, open central corridor,
 // nurse station and doctor consultation room on the front half.
 for(const x of [-4.1,4.1])wall(x,(B-7.3)/2,.22,-7.3-B,deck,roof);
 for(const [a,b] of [[L,-4.1],[-4.1,4.1],[4.1,R]]){
   const mid=(a+b)/2,half=.93;
   wall((a+mid-half)/2,-7.3,mid-half-a,.22,deck,roof);
   wall((mid+half+b)/2,-7.3,b-mid-half,.22,deck,roof);
   wall(mid,-7.3,2*half,.22,deck+2.45,roof,white,false);
 }
 for(const [i,x] of [-7.9,0,7.9].entries()){
   sign('WARD '+(i+1),teal,x,deck+2.69,-7.15,2.0,.31,256,64);
   bed(x-1.25,-9.32,deck,i%2?blue:mint);
   cabinet(x+1.65,B+.53,1.35,deck);
   chair(x+1.65,-8.55,deck);
 }
 // Open nurse station on west side, doctor office on east side.
 desk(-6.9,-.75,3.1,deck);
 sign('NURSE STATION',teal,-6.9,deck+1.43,-.25,2.8,.35,384,64);
 chair(-6.9,-1.76,deck);
 cabinet(-10.5,1.9,1.55,deck);
 bench(-7.4,2.0,deck);
 // Office with a doorway toward the corridor.
 wall(4.2,.10,.22,6.4,deck,roof);
 for(const [a,b] of [[4.2,6.6],[8.6,R]])wall((a+b)/2,-3.15,b-a,.22,deck,roof);
 wall(7.6,-3.15,2.0,.22,deck+2.45,roof,white,false);
 sign('DOCTOR',teal,7.6,deck+2.67,-3.29,2.1,.33,256,64,Math.PI);
 desk(8.6,.65,2.35,deck);
 chair(8.6,-.35,deck);
 chair(7.9,1.75,deck);
 cabinet(10.25,2.30,1.6,deck);
 bed(5.9,.55,deck,blue);
 for(const y of [deck-th,roof])for(const z of [-9,-5.9,-.1])for(const x of [-8, -3.2, 6.8]){
   box(steel,x,y-.075,z,2.1,.12,.42);
   box(0xfff6d7,x,y-.145,z,1.94,.035,.34);
 }
 for(const [x,z] of [[-10.6,-5.6],[10.8,-5.7]]){
   furniture(cream,x,z,.63,.55,.63,deck);
   for(let i=0;i<4;i++)part('crown',i%2?0x6fa16d:0x4f875f,x+Math.cos(i*1.6)*.16,deck+.82,z+Math.sin(i*1.6)*.16,.42,.63,.42);
 }
 return {upper,slabs};
}
export function hospitalTraversal(lot,{upper,slabs}){
 const local=(x,z)=>[x-lot.x,z-lot.z];
 const floor=(u,v)=>slabs.some(([l,r,b,f])=>inside(u,v,l,r,b,f));
 const onStair=(u,v)=>Math.abs(u-S.x)<=S.half+.01&&v>=S.top&&v<=S.approach;
 const upperAt=(u,v,feet)=>feet>=deck-.18&&floor(u,v);
 return {
   getGroundHeight(x,z,feet=0){
     const [u,v]=local(x,z);
     if(onStair(u,v))return ramp(v);
     return upperAt(u,v,feet)?deck:0;
   },
   getCeilingHeight(x,z,feet=0){
     const [u,v]=local(x,z);
     if(!inside(u,v,L,R,B,F))return Infinity;
     return feet<deck-.18&&floor(u,v)?deck-th:roof;
   },
   canDropFrom(x,z,feet){const [u,v]=local(x,z);return onStair(u,v)||upperAt(u,v,feet);},
   blocksGround(x,z,radius,feet=0,from){
     const [u,v]=local(x,z),p=from?local(from.x,from.z):[u,v];
     const inLane=Math.abs(u-S.x)<=S.half-radius;
     // Ascend/descend only along the stair axis, never through the side rails.
     if(onStair(...p)&&p[1]<S.bottom-.06&&p[1]>S.top+.06&&(!inLane&&v>S.top&&v<S.approach))return true;
     if(onStair(u,v)&&v<S.bottom+.03&&!inLane)return true;
     if(feet>=deck-.18){
       if(upperAt(...p,feet)||onStair(...p)){
         if(!inside(u,v,L+radius,R-radius,B+radius,F-radius))return true;
         if(onStair(u,v))return !inLane;
         if(!floor(u,v))return true;
       }
       if(floor(u,v))return upper.some(g=>distance(u,v,g)<radius);
     }
     // Prevent entry into the high end of the stair from the ground ward corridor.
     if(feet<deck-.18&&onStair(u,v)&&ramp(v)>feet+.23&&!onStair(...p))return true;
     return false;
   },
 };
}
