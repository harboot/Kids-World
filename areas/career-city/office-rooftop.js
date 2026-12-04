import { worldPoint } from './layout.js';
import { slateElevator } from './office-lobby.js';
import { curb } from './streets.js';
import { createElevatorTransition } from './elevator-transition.js';
import { renderTree } from '../../core/objects/trees.js';
import { renderFlower, renderShrub, flowerSpecies } from '../../core/objects/vegetation.js';

const navy=0x354d5b, steel=0xaabbbd, ivory=0xe6e0cd, wood=0xb28c66, green=0x759c62;
export function addSlateRoof(city, shaft, top, crownHeight = 3.38) {
  const {part}=city, {x,z,width,depth}=shaft;
  const deck=top+.10, left=x-width/2,right=x+width/2,back=z-depth/2,front=z+depth/2;
  const blockers=[];
  const box=(t,u,y,v,w,h,d)=>part('box',t,u,y,v,w,h,d);
  const solid=(t,u,v,w,h,d)=>{
    box(t,u,deck+h/2,v,w,h,d);blockers.push({x:u,z:v,w,d});
  };
  const plane=(t,u,v,w,d,y=deck+.012)=>part('plane',t,u,y,v,w,d,1);
  box(0xc6c6b9,x,top+.05,z,width,.10,depth);
  // Clear laminated glass with thin dark base/top rails; only the safety
  // boundary is solid for navigation. Use the existing glass material.
  function rail(u,v,length,yaw){
    const cs=Math.cos(yaw),sn=Math.sin(yaw);
    const at=d=>[u+cs*d,v-sn*d];
    const n=Math.ceil(length/2.25),pitch=length/n;
    const bar=(color,h,w,d)=>part('box',color,u,deck+h,v,w,.075,d,{yaw});
    bar(navy,.055,length,.085);bar(steel,1.18,length,.09);
    for(let j=0;j<n;j++){
      const [px,pz]=at((j+.5)*pitch-length/2);
      if(city.glaze)city.glaze(px,deck+.61,pz,pitch-.075,1.09,.045,yaw);
      else part('box',0x9dcbd6,px,deck+.61,pz,pitch-.075,1.09,.045,{yaw});
    }
    for(let j=0;j<=n;j++){
      const [px,pz]=at(j*pitch-length/2);
      box(navy,px,deck+.62,pz,.065,1.15,.065);
    }
  }
  for(const edge of [left+.06,right-.06])rail(edge,z,depth-.12,Math.PI/2);
  for(const edge of [back+.06,front-.06])rail(x,edge,width-.24,0);
  // Mount solid letters directly into the windowless dark crown, on the
  // two long faces only. The rear of each extrusion meets the wall.
  const nameY=top-crownHeight/2;
  for(const side of [-1,1]){
    const u=side>0?right-.015:left+.015;
    city.lettering(u,nameY,z,depth*.76,2.12,side*Math.PI/2);
  }
  // The rooftop elevator is aligned to the ground-floor shaft. The player
  // arrives outside the closed doors and never needs to enter a cabin.
  const e=slateElevator, ew=e.width+.12, ed=2.15, ez=e.entranceZ, cabinZ=ez-.09-ed/2;
  // Shorter enclosure leaves a walkable rear passage, same door anchor.
  solid(0x34485e,e.x,cabinZ,ew,2.88,ed);
  box(navy,e.x,deck+2.93,cabinZ,ew+.14,.13,ed+.14);
  box(navy,e.x,deck+1.35,ez+.10,2.49,2.70,.12);
  for(const side of [-1,1]){
    box(steel,side*.55,deck+1.23,ez+.185,1.07,2.38,.045);
    box(ivory,side*1.24,deck+1.32,ez+.21,.13,2.64,.09);
    box(0x788b90,side*.52,deck+1.23,ez+.215,.032,2.28,.015);
  }
  box(ivory,0,deck+2.62,ez+.21,2.48,.14,.09);
  box(navy,0,deck+2.80,ez+.16,.63,.23,.10);
  box(0x8ed7bd,0,deck+2.80,ez+.222,.34,.10,.02);
  box(steel,1.43,deck+1.20,ez+.19,.18,.36,.08);
  box(0x8ed7bd,1.43,deck+1.18,ez+.24,.09,.09,.025);
  // Furnish only the center strip: the full perimeter is an overlook.
  plane(0x7d8f9c,x,z,width-.19,depth-.19);
  plane(0x849b83,x,1.4,1.92,12.6,deck+.024);
  for(const v of [-4.0,3.55,7.0]){
    solid(ivory,x,v,1.38,.37,1.42);
    box(0x77664d,x,deck+.386,v,1.25,.032,1.29);
    for(let n=0;n<5;n++){
      const a=n*2.4;
      renderShrub({part},{x:x+.38*Math.cos(a),z:v+.39*Math.sin(a),base:deck+.41,size:.26,species:'round',variant:n});
      renderFlower({part},{x:x+.45*Math.cos(a),z:v+.45*Math.sin(a),base:deck+.41,size:.35,species:flowerSpecies[n%flowerSpecies.length],variant:n,yaw:a});
    }
    if(v===7.0)renderTree({part,collide:()=>{}},x,v,1.45,1,deck+.41,'cherry',{planter:true});
  }
  // One two-sided central bench island, looking toward both glass edges.
  const v=-.95;
  solid(navy,x,v,.85,.44,1.65);
  for(const s of [-1,1]){
    box(wood,x+s*.25,deck+.48,v,.46,.09,1.60);
    box(wood,x+s*.055,deck+.73,v,.07,.38,1.60);
  }
  // One small cafe table and two seats, also kept in the center strip.
  const tz=5.22;
  part('pole',navy,x,deck+.39,tz,.10,.78,.10);
  part('round',wood,x,deck+.82,tz,.72,.09,.72);
  blockers.push({x,z:tz,w:.72,d:.72});
  for(const s of [-1,1]){
    const u=x+s*.57;
    solid(0x548c98,u,tz,.38,.43,.38);
    box(navy,u+s*.16,deck+.63,tz,.075,.36,.38);
  }
  return {deck,left,right,back,front,blockers};
}

export function slateRoofTraversal(lot, roof, {hud, reducedMotion=()=>false, onArrive=()=>{}}={}){
  const {deck,left,right,back,front,blockers,datacenter}=roof;
  const c=Math.cos(lot.yaw),s=Math.sin(lot.yaw);
  const local=(x,z)=>[c*(x-lot.x)-s*(z-lot.z),s*(x-lot.x)+c*(z-lot.z)];
  const within=(u,v)=>u>=left&&u<=right&&v>=back&&v<=front;
  const onRoof=(x,z,feet)=>feet>=deck-.30&&within(...local(x,z));
  const inDC=(u,v)=>datacenter&&Math.abs(u)<=datacenter.width/2&&Math.abs(v)<=datacenter.depth/2;
  const dcLevel=feet=>datacenter&&feet>=datacenter.floor-.23&&feet<deck-.30;
  const hits=(list,u,v,r)=>list.some(g=>Math.hypot(Math.max(0,Math.abs(u-g.x)-g.w/2),Math.max(0,Math.abs(v-g.z)-g.d/2))<r);
  const [x,z]=worldPoint(lot,0,slateElevator.entranceZ+1.35);
  // Three.js camera looks along -Z at yaw zero; the lift opens toward
  // the lot's +Z. Face away from the lift on both arrival floors.
  const yaw=lot.yaw+Math.PI;
  const elevator=createElevatorTransition({x,z,yaw,lower:curb,upper:deck,stops:datacenter?[{elevation:curb,label:'Go up to datacenter'},{elevation:datacenter.floor,label:'Go up to rooftop'},{elevation:deck,label:'Go down to lobby'}]:undefined,upLabel:'Go up to rooftop',downLabel:'Go down to lobby',hud,reducedMotion,onArrive});
  return {
    ...elevator,
    getGroundHeight(x,z,feet){return onRoof(x,z,feet)?deck:dcLevel(feet)&&inDC(...local(x,z))?datacenter.floor:0;},
    getCeilingHeight(x,z,feet){
      const [u,v]=local(x,z);
      if(dcLevel(feet)&&inDC(u,v))return datacenter.ceiling;
      if(feet<deck-.30&&Math.abs(u)<=lot.width/2&&Math.abs(v)<=lot.depth/2)return curb+4.35-.18;
      return Infinity;
    },
    blocksGround(x,z,radius,feet,from){
      const [u,v]=local(x,z);
      if(dcLevel(feet)){
        if(from&&inDC(...local(from.x,from.z))&&(!inDC(u,v)||Math.abs(u)>datacenter.width/2-radius-.24||Math.abs(v)>datacenter.depth/2-radius-.24))return true;
        return inDC(u,v)&&hits(datacenter.blockers,u,v,radius);
      }
      if(feet<deck-.30)return false;
      if(from&&onRoof(from.x,from.z,feet)&&(!within(u,v)||u<left+radius||u>right-radius||v<back+radius||v>front-radius))return true;
      if(!within(u,v))return false;
      return hits(blockers,u,v,radius);
    },
  };
}
