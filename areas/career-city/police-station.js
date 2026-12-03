import { siteFootprint, sites } from './layout.js';
import { curb } from './streets.js';
import { policeParking } from './emergency-layout.js';
import { furnishPoliceStation } from './police-station-furnishings.js';

const blue=0x6488b4, navy=0x263f65, ivory=0xe9e3d5, white=0xd9e2e5, glass=0x6f9fae, metal=0x4c5c68;
export const policeStationDeck=4.18;
const deck=policeStationDeck, thickness=0.20;
const stair={left:9.10,right:10.92,landing:-5.10,steps:22,run:0.32};
const near=(n,a,b)=>n>=a&&n<=b;

export function buildPoliceStation(city){
  const {part,collide,sign}=city, site=sites['police-station'];
  const {left,right,back,front,openings}=siteFootprint(site);
  const mid=(back+front)/2,roof=deck+3.47,lo=deck-thickness;
  const blockers=[];
  const box=(t,x,y,z,w,h,d,options)=>part('box',t,x,y,z,w,h,d,options);
  const slab=(t,l,r,b,f,y,h)=>box(t,(l+r)/2,y-h/2,(b+f)/2,r-l,h,f-b);
  const groundWall=(t,x,z,w,d,top=lo,base=curb,solid=true)=>{
    box(t,x,(top+base)/2,z,w,top-base,d);if(solid)collide(x,z,w,d,top);
  };
  const upperWall=(t,x,z,w,d)=>{
    box(t,x,(deck+roof)/2,z,w,roof-deck,d);blockers.push({x,z,w,d});
  };
  slab(0xb6bfc1,left,right,back,14,curb,curb);
  collide(0,(back+14)/2,site.width,14-back,curb);
  for(const x of [left+0.2,right-0.2]){
    groundWall(blue,x,mid,0.4,site.depth);upperWall(white,x,mid,0.4,site.depth);
  }
  groundWall(blue,0,back+0.2,site.width-0.8,0.4);
  upperWall(white,0,back+0.2,site.width-0.8,0.4);
  let cursor=left+0.4;
  for(const entry of openings){
    const start=entry.x-entry.width/2,end=entry.x+entry.width/2;
    groundWall(blue,(cursor+start)/2,front-0.2,start-cursor,0.4);
    groundWall(blue,entry.x,front-0.2,entry.width,0.4,lo,curb+entry.height,false);
    for(const side of [-1,1])box(navy,entry.x+side*(entry.width/2+0.08),curb+entry.height/2,front+0.035,0.16,entry.height,0.16);
    box(navy,entry.x,curb+entry.height+0.095,front+0.065,entry.width+0.24,0.19,0.24);
    cursor=end;
  }
  groundWall(blue,(cursor+right-0.4)/2,front-0.2,right-0.4-cursor,0.4);
  upperWall(white,0,front-0.2,site.width-0.8,0.4);
  // Solid garage/office separation, with a staff passage near the back.
  const divider=-4.65,doorZ=-7.8,dw=1.55,rear=back+0.4,face=front-0.4;
  for(const [a,b] of [[rear,doorZ-dw/2],[doorZ+dw/2,face]])groundWall(ivory,divider,(a+b)/2,0.25,b-a);
  groundWall(ivory,divider,doorZ,0.25,dw,lo,2.55,false);
  for(const z of [doorZ-dw/2,doorZ+dw/2])box(metal,divider,1.34,z,0.30,2.44,0.095);
  box(metal,divider,2.55,doorZ,0.31,0.12,dw+0.12);
  // Second storey floor, with a real opening for the staircase.
  const l=left+0.4,r=right-0.4,run=stair.steps*stair.run,bottom=stair.landing+run;
  const slabs=[[l,r,rear,stair.landing],[l,stair.left-0.05,stair.landing,bottom],
    [stair.right+0.05,r,stair.landing,bottom],[l,r,bottom,face]];
  for(const a of slabs)slab(0xc9cfd0,...a,deck,thickness);
  const rise=(deck-curb)/stair.steps;
  for(let i=0;i<stair.steps;i++){
    const z=stair.landing+(stair.steps-i-0.5)*stair.run,top=curb+(i+1)*rise;
    groundWall(i%2?0xa8b6bd:0xb1bfc5,(stair.left+stair.right)/2,z,stair.right-stair.left,stair.run,top);
    if(i%4===0)box(navy,stair.left+0.04,top+0.43,z,0.075,0.86,0.075);
  }
  box(navy,stair.left+0.04,(deck+curb)/2+0.88,stair.landing+run/2,0.09,0.09,Math.hypot(run,deck-curb),{pitch:Math.atan2(deck-curb,run)});
  for(const g of [{x:stair.left-0.07,z:(stair.landing+bottom)/2,w:0.12,d:run},
    {x:stair.right+0.07,z:(stair.landing+bottom)/2,w:0.12,d:run},
    {x:(stair.left+stair.right)/2,z:bottom+0.065,w:stair.right-stair.left,d:0.12}]){
    blockers.push(g);
    for(const h of [0.45,0.94])box(navy,g.x,deck+h,g.z,g.w,0.085,g.d);
    const n=Math.ceil(Math.max(g.w,g.d)/0.78);
    for(let i=0;i<=n;i++){
      const t=i/n-0.5;
      box(navy,g.x+(g.w>g.d?g.w*t:0),deck+0.48,g.z+(g.d>g.w?g.d*t:0),0.07,0.96,0.07);
    }
  }
  slab(navy,left-0.2,right+0.2,back-0.2,front+0.2,roof+0.24,0.24);
  slab(0x8b9ca6,left+0.04,right-0.04,back+0.04,front-0.04,roof+0.32,0.08);
  for(const z of [back-0.02,front+0.02]){
    box(navy,0,roof+0.52,z,site.width+0.25,0.42,0.22);
    box(ivory,0,roof+0.77,z,site.width+0.42,0.10,0.30);
    box(navy,0,deck-0.08,z,site.width+0.25,0.24,0.24);
  }
  for(const x of [left-0.02,right+0.02]){
    box(navy,x,roof+0.52,mid,0.22,0.42,site.depth);
    box(ivory,x,roof+0.77,mid,0.30,0.10,site.depth+0.22);
    box(navy,x,deck-0.08,mid,0.24,0.24,site.depth);
  }
  function window(x,y,z,w,h,yaw=0){
    const c=Math.cos(yaw),s=Math.sin(yaw);
    const p=(t,u,v,ww,hh,dd,off=0)=>box(t,x+c*u+s*off,y+v,z-s*u+c*off,ww,hh,dd,{yaw});
    p(navy,0,0,w+0.18,h+0.18,0.10);p(glass,0,0,w,h,0.055,0.074);
    p(ivory,0,0,0.075,h,0.035,0.114);p(0xaacbd0,0,h*0.29,w-0.12,0.055,0.018,0.12);
    p(navy,0,-h/2-0.12,w+0.28,0.12,0.25,0.08);
  }
  for(const x of [-8.4,-4.2,0,4.2,8.4]){
    window(x,deck+1.78,front+0.035,2.84,1.72);
    window(x,deck+1.78,front-0.445,2.70,1.58,Math.PI);
  }
  for(const x of [-10.96,-6.30,-2.10,2.10,6.30,10.96])box(0xc1d0d9,x,deck+1.66,front+0.06,0.25,2.85,0.19);
  for(const x of [-3.4,0.4,4.5]){
    window(x,2.04,front+0.035,2.4,1.65);
    window(x,2.04,front-0.445,2.25,1.50,Math.PI);
  }
  for(const side of [-1,1])for(const z of [-7.8,-3.6,0.4])window(side*(right+0.035),deck+1.75,z,2.1,1.55,side*Math.PI/2);
  const lobby=openings.at(-1).x;
  box(navy,lobby,3.25,front+0.65,3.05,0.22,1.38);
  box(ivory,lobby,3.39,front+0.65,3.16,0.07,1.47);
  for(const x of [lobby-1.32,lobby+1.32]){
    box(navy,x,2.98,front+0.22,0.12,0.42,0.52);
    box(metal,x,2.2,front+0.06,0.21,0.34,0.18);
    box(0xffe3a9,x,2.2,front+0.164,0.14,0.23,0.055);
  }
  box(navy,0,3.61,front+0.12,9.7,0.62,0.20);
  sign('POLICE STATION',navy,0,3.61,front+0.23,9.5,0.51);
  // Raised central crest, gold shield with a dark inset and a large star.
  // Mount above the cornice, clear of the five second-floor windows.
  box(navy,0,roof+1.16,front-0.42,4.4,2.02,0.96);
  box(ivory,0,roof+2.19,front-0.42,4.62,0.16,1.12);
  const emblemY=roof+1.16, emblemZ=front+0.10;
  box(0xe1b85b,0,emblemY+0.24,emblemZ,1.95,1.27,0.16);
  part('gable',0xe1b85b,0,emblemY-0.38,emblemZ,1.95,0.72,0.16,{roll:Math.PI});
  box(navy,0,emblemY+0.24,emblemZ+0.096,1.68,1.05,0.06);
  part('gable',navy,0,emblemY-0.29,emblemZ+0.096,1.68,0.57,0.06,{roll:Math.PI});
  sign('★',navy,0,emblemY+0.22,emblemZ+0.135,1.45,0.90,256,160);
  // Architectural depth, masonry plinth, garage frame and entrance columns.
  for(const [a,b] of [[left+0.43,-10.68],[-6.43,8.0],[10.45,right-0.42]]){
    if(b>a)box(0x9aaeb8,(a+b)/2,curb+0.24,front+0.035,b-a,0.48,0.09);
  }
  for(const x of [-10.9,-6.25,6.85,10.9]){
    box(0x3f628b,x,1.78,front+0.075,0.26,3.10,0.19);
    box(ivory,x,3.35,front+0.13,0.43,0.16,0.30);
    box(navy,x,curb+0.20,front+0.13,0.42,0.40,0.28);
  }
  for(const x of [-10.48,-6.62]){
    box(metal,x,2.74,front+0.14,0.20,0.34,0.18);
    box(0xffe5ad,x,2.74,front+0.25,0.13,0.23,0.055);
  }
  for(const side of [-1,1]){
    box(0x9aaeb8,side*(right+0.03),curb+0.24,mid,0.10,0.48,site.depth-0.25);
    for(const z of [back+0.70,front-0.70]){
      box(metal,side*(right+0.09),deck/2,z,0.12,deck-0.28,0.12);
      for(const y of [1.15,3.1])box(navy,side*(right+0.075),y,z,0.18,0.09,0.18);
    }
  }
  for(const x of [-6.8,4.8]){
    box(metal,x,roof+0.63,mid-2.2,1.72,0.62,1.03);
    box(navy,x,roof+0.96,mid-2.2,1.55,0.05,0.92);
    for(const u of [-0.46,-0.15,0.15,0.46])box(ivory,x+u,roof+0.99,mid-2.2,0.055,0.025,0.78);
  }
  part('pole',metal,8.7,roof+1.18,back+1.7,0.09,1.72,0.09);
  box(metal,8.7,roof+1.85,back+1.7,1.1,0.06,0.07);
  const bay=openings[0];
  for(const side of [-1,1]){
    part('plane',ivory,bay.x+side*1.66,curb+0.015,front+2.1,0.10,4.0,1);
    box(metal,bay.x+side*(bay.width/2-0.055),1.70,front-0.25,0.075,3.10,0.09);
  }
  box(metal,bay.x,3.52,front-0.25,bay.width-0.14,0.18,0.34);
  // Dedicated marked parking bays on the raised forecourt.
  const parkZ=front+policeParking.frontOffset, parkX=policeParking.centers[0]-policeParking.spacing/2;
  for(let i=0;i<=policeParking.centers.length;i++){
    part('plane',ivory,parkX+i*policeParking.spacing,curb+0.019,parkZ,.095,5.25,1);
  }
  part('plane',ivory,(policeParking.centers[0]+policeParking.centers.at(-1))/2,
    curb+0.020,parkZ-2.625,policeParking.spacing*policeParking.centers.length,.095,1);
  furnishPoliceStation(city,{deck,back,front,blockers});
  return {slabs,blockers};
}

export function policeStationTraversal(lot,{slabs,blockers}){
  const local=(x,z)=>[x-lot.x,z-lot.z];
  const under=(u,v)=>slabs.some(([l,r,b,f])=>near(u,l,r)&&near(v,b,f));
  const upper=(x,z,feet)=>feet>=deck-0.23&&under(...local(x,z));
  return {
    getGroundHeight(x,z,feet){return upper(x,z,feet)?deck:0;},
    getCeilingHeight(x,z,feet){return feet<deck-0.23&&under(...local(x,z))?deck-thickness:Infinity;},
    canDropFrom(x,z,feet){return upper(x,z,feet);},
    blocksGround(x,z,radius,feet){
      const [u,v]=local(x,z),run=stair.steps*stair.run;
      if(near(v,stair.landing,stair.landing+run)&&Math.abs(u-stair.left)<radius){
        const y=deck-(v-stair.landing)/run*(deck-curb);
        if(feet>y-0.25&&feet<y+0.94)return true;
      }
      if(feet<deck-0.33||feet>deck+1.72)return false;
      return blockers.some(g=>Math.hypot(Math.max(0,Math.abs(u-g.x)-g.w/2),Math.max(0,Math.abs(v-g.z)-g.d/2))<radius);
    }
  };
}
