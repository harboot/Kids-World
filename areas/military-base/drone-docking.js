import { createRoadsidePlacement } from './roads.js';
import { helipad, surveyPads } from './layout.js';
export const dockOffsets=[[-1.7,-1.7],[1.7,-1.7],[-1.7,1.7],[1.7,1.7]];
const smooth=t=>t*t*(3-2*t);
export const dockingPeriod=54;
export function sampleDockingFlight(time,pad,index,out={}){
  const t=((time+8+index*6)%dockingPeriod+dockingPeriod)%dockingPeriod;
  const h=19+index*2.1,r=4.3+index*.32,side=index%2?1:-1;
  let x=pad.x,z=pad.z,y=.64,yaw=0,rotor=0,state='charging';
  if(t<5){y+= (h-.64)*smooth(t/5);rotor=Math.min(1,t*2);state='takeoff';}
  else if(t<35){
    const a=(t-5)/30*Math.PI*2;
    x+=side*r*(1-Math.cos(a));z+=r*Math.sin(a);
    y=h;yaw=Math.atan2(side*Math.sin(a),Math.cos(a));
    rotor=1;state='patrol';
  }else if(t<40){
    y=h+(.64-h)*smooth((t-35)/5);rotor=Math.min(1,(40-t)*2);state='landing';
  }
  Object.assign(out,{x,y,z,yaw,rotor,state});return out;
}
export function buildDroneDocking(kit,moving){
  const {group,box,part,solid,sign}=kit,{add}=moving;
  const place=createRoadsidePlacement(kit);
  // Keep below helicopter cruise and outside its takeoff column. Keep
  // candidate flight loops clear of the Titan gantry and tall edge towers.
  const candidates=[];
  for(const z of [37,40,32,12,8,15,30,42,-17,-13,-9])
    for(const x of [-5,-8,-18,-21,-2,0,16,20,29,32,36])candidates.push([x,z]);
  const free=(x,z)=>Math.hypot(x-helipad.x,z-helipad.z)>20&&surveyPads.every(p=>Math.hypot(x-p.x,z-p.z)>7)&&Boolean(place(x,z,0));
  let site=candidates.find(([x,z])=>{
    for(const dx of [-3.1,-1.55,0,1.55,3.1])for(const dz of [-3.1,-1.55,0,1.55,3.1])if(!free(x+dx,z+dz))return false;
    return true;
  });
  // If a full square cannot fit, use a smaller linear apron with four
  // pads, still validating each landing column instead of covering a road.
  let offsets=dockOffsets;
  if(!site){
    offsets=[[-4.8,0],[-1.6,0],[1.6,0],[4.8,0]];
    site=candidates.find(([x,z])=>offsets.every(([dx,dz])=>[-1.2,0,1.2].every(a=>[-1.2,0,1.2].every(b=>free(x+dx+a,z+dz+b)))));
  }
  if(!site)return null;
  const [x,z]=site,root=group('Drone Docking Station',x,0,z);
  const dark=0x30464e,metal=0x708d8a,blue=0x65dfff,green=0x8cf5b4,amber=0xf6bd61;
  const pads=offsets.map(([dx,dz],i)=>{
    const pad=group('Drone charging pad '+(i+1),dx,0,dz,0,root);
    box(pad,dark,0,.15,0,2.96,.30,2.96);
    box(pad,metal,0,.315,0,2.74,.035,2.74);
    solid(pad,0,0,2.96,2.96,.33);
    part(pad,'rotorRing',blue,0,.36,0,1.03,.036,1.03,[],true);
    for(const xx of [-1.25,1.25])for(const zz of [-1.25,1.25])box(pad,amber,xx,.355,zz,.16,.05,.16,[],true);
    // Contacts and flat induction surface; no overhead obstruction.
    for(const xx of [-.53,.53])box(pad,dark,xx,.35,0,.29,.05,.68);
    const charge=group('Drone charging indicator '+(i+1),0,.385,1.28,0,pad);
    add(charge,'box',green,0,0,0,.72,.06,.075,[],true);
    const ready=group('Drone standby indicator '+(i+1),0,.385,1.28,0,pad);
    add(ready,'box',blue,0,0,0,.72,.06,.075,[],true);
    return {x:x+dx,z:z+dz,charge,ready};
  });
  return {root,pads,update(index,state,time){
    const p=pads[index],charging=state==='charging';
    p.charge.scale.setScalar(charging?(.70+.30*Math.sin(time*2.8)):0);
    p.ready.scale.setScalar(charging?0:1);
  }};
}
