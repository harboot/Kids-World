// Sunset Mart roof access uses a continuous walk surface under physical stair treads.
// All terrace furniture collision is height-aware, so it cannot block shoppers below.
export const martRoofDeck=5.759;
export const martStair=Object.freeze({start:47.35,end:57.65,edge:58.5,z:-44.8,half:.94});
const teal=0x277e78,deep=0x34565e,cream=0xf3dfb5,steel=0x829ca1,wood=0xb4875b;
const {start,end,edge,z:sz,half}=martStair;
const deck=martRoofDeck;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const height=x=>deck*clamp((x-start)/(end-start),0,1);

export function addMartRooftop(city,lot){
 const {part,collide,sign}=city;
 const l=lot.x-lot.width/2,r=lot.x+lot.width/2,b=lot.z-lot.depth/2,f=lot.z+lot.depth/2;
 const box=(c,x,y,z,w,h,d,options)=>part('box',c,x,y,z,w,h,d,options);
 const ground=(c,x,z,w,d,y=.073)=>part('plane',c,x,y,z,w,d,1);
 // Parking roof covers all three parked bays but not the driveway.
 const px=52.4,pz=-39.8,pw=10.4,pd=6.2;
 for(const x of [px-pw/2+.24,px+pw/2-.24])for(const z of [pz-pd/2+.16,pz+pd/2-.16]){
   box(cream,x,.18,z,.36,.36,.36);
   box(deep,x,1.66,z,.16,3.25,.16);
   collide(x,z,.36,.36,3.29);
 }
 for(const x of [px-pw/2+.24,px+pw/2-.24])box(deep,x,3.22,pz,.17,.22,pd+.15);
 for(let i=0;i<6;i++){
   const x=px+(i-2.5)*pw/6;
   box(i%2?0x7da7a8:0x9bbfc0,x,3.45,pz,pw/6-.018,.18,pd,{pitch:.055});
 }
 for(const z of [pz-pd/2,pz+pd/2])box(teal,px,3.46+(z-pz)*.055,z,pw+.14,.22,.12);
 for(const x of [px-3.2,px,px+3.2])box(cream,x,3.26,pz,.80,.075,.22);
 // Rear pedestrian apron and stair landing. Treads are open underneath.
 ground(0xdac9aa,start-.2,sz,1.7,2.1,.075);
 const n=32,run=(end-start)/n,rise=deck/n;
 for(let i=0;i<n;i++){
   const x=start+(i+.5)*run,y=(i+1)*rise;
   box(i%2?0xc5b9a0:0xd6c9ae,x,y-.07,sz,run-.006,.14,2*half);
   box(deep,x-run/2+.018,y-.022,sz,.035,.035,2*half-.08);
 }
 box(cream,(end+edge)/2,deck-.075,sz,edge-end+.04,.15,2*half);
 const slope=Math.atan2(deck,end-start),length=Math.hypot(end-start,deck);
 for(const side of [-1,1]){
   const z=sz+side*(half-.04);
   box(deep,(start+end)/2,deck/2-.20,z,length,.23,.12,{roll:slope});
   box(teal,(start+end)/2,deck/2+.98,z,length,.10,.10,{roll:slope});
   for(let i=0;i<=8;i++){
     const x=start+(end-start)*i/8,y=height(x);
     box(deep,x,y+.48,z,.075,.96,.075);
   }
   box(teal,(end+edge)/2,deck+.98,z,edge-end,.10,.10);
 }
 for(const x of [50.0,53.1,56.5]){
   const h=height(x)-.2;
   for(const s of [-1,1])box(deep,x,h/2,sz+s*.70,.16,h,.16);
 }
 box(deep,start-.42,1.75,sz-1.18,.12,3.50,.12);
 box(teal,start-.42,3.27,sz-1.18,1.12,.46,.16);
 sign('ROOFTOP',teal,start-.42,3.27,sz-1.09,1.02,.31,256,64);
 const blockers=[];
 function block(x,z,w,d){blockers.push({x,z,w,d});}
 function rail(ax,az,bx,bz){
   const dx=bx-ax,dz=bz-az,len=Math.hypot(dx,dz),yaw=Math.atan2(-dz,dx);
   for(const y of [deck+.58,deck+1.08])box(teal,(ax+bx)/2,y,(az+bz)/2,len,.085,.085,{yaw});
   const n=Math.ceil(len/1.65);
   for(let i=0;i<=n;i++)box(deep,ax+dx*i/n,deck+.55,az+dz*i/n,.075,1.10,.075);
 }
 rail(l,b,r,b);rail(r,b,r,f);rail(l,f,r,f);
 rail(l,b,l,sz-half-.10);rail(l,sz+half+.10,l,f);
 // Terrace paving, central seating and decorative sculpture.
 for(const [x,z] of [[lot.x-4.4,lot.z-1.2],[lot.x+4.4,lot.z-1.2],[lot.x,lot.z+2.5]]){
   part('round',0xc1a47e,x,deck+.015,z,3.65,.025,3.65);
   part('round',deep,x,deck+.40,z,.16,.76,.16);
   part('round',wood,x,deck+.80,z,1.34,.10,1.34);block(x,z,1.32,1.32);
   for(const s of [-1,1]){
     const cx=x+s*1.15;
     box(wood,cx,deck+.43,z,.47,.10,.65);
     box(deep,cx+s*.20,deck+.74,z,.075,.61,.65);
     for(const dz of [-.23,.23])box(deep,cx,deck+.20,z+dz,.09,.40,.09);
     block(cx,z,.50,.68);
   }
   part('pole',steel,x,deck+1.42,z,.09,1.18,.09);
   part('roof',0xe4b76f,x,deck+2.20,z,2.6,.54,2.6);
 }
 for(const [x,z] of [[lot.x-4.0,lot.z-5.5],[lot.x+4.1,lot.z+4.25]]){
   box(wood,x,deck+.48,z,2.3,.12,.65);
   box(deep,x,deck+.84,z-.28,2.3,.55,.10);
   for(const s of [-1,1])box(deep,x+s*.85,deck+.24,z,.12,.48,.50);
   block(x,z,2.3,.70);
 }
 for(const [x,z] of [[lot.x-7,lot.z+3.5],[lot.x+7,lot.z-5.6],[lot.x+7,lot.z+3.6],[lot.x-1.8,lot.z-5.7]]){
   box(cream,x,deck+.28,z,1.05,.56,1.05);
   box(0x7c694c,x,deck+.57,z,.88,.035,.88);
   for(let i=0;i<5;i++)part('crown',i%2?0x6eae75:0x568a57,x+Math.cos(i*2.4)*.22,deck+.83,z+Math.sin(i*2.4)*.22,.55,.65,.55);
   block(x,z,1.05,1.05);
 }
 // Sunset-inspired sculptural monument: mountain forms and sun on stone plinth.
 const mx=lot.x,mz=lot.z-3.85;
 part('round',0x9da7a0,mx,deck+.22,mz,1.9,.44,1.9);
 part('roof',0x476d75,mx-.30,deck+.99,mz,.96,1.08,.93);
 part('roof',0x74a69a,mx+.38,deck+.87,mz,.82,.84,.87);
 part('round',0xf1b849,mx,deck+1.58,mz-.18,.78,.15,.78,{pitch:Math.PI/2});
 block(mx,mz,1.9,1.9);
 // Billboard supports along front edge reserve a narrow non-walkable strip.
 block(lot.x,f-.72,15.9,.62);
 const inside=(x,z)=>x>=l&&x<=r&&z>=b&&z<=f;
 const stair=(x,z)=>x>=start&&x<=edge+.03&&Math.abs(z-sz)<=half;
 const onRoof=(x,z,feet)=>feet>=deck-.26&&inside(x,z);
 return {
  getGroundHeight(x,z,feet=0){
    if(stair(x,z))return height(x);
    return onRoof(x,z,feet)?deck:0;
  },
  getCeilingHeight(x,z,feet=0){
    if(inside(x,z)&&feet<deck-.26)return 5.45;
    return Infinity;
  },
  blocksGround(x,z,radius,feet=0,from){
    const gate=Math.abs(z-sz)<=half-radius;
    if(from&&stair(from.x,from.z)&&from.x>start+.12&&from.x<edge&&!gate&&x>start)return true;
    if(from&&onRoof(from.x,from.z,feet)){
      if(x<l+radius&&!(gate&&x>=start))return true;
      if(x>r-radius||z<b+radius||z>f-radius)return true;
    }
    if(!onRoof(x,z,feet)&&!(stair(x,z)&&height(x)>=deck-.26))return false;
    return blockers.some(o=>Math.hypot(Math.max(0,Math.abs(x-o.x)-o.w/2),Math.max(0,Math.abs(z-o.z)-o.d/2))<radius);
  }
 };
}
