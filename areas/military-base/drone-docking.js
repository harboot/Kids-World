import { createRoadsidePlacement } from './roads.js';
import { helipad, surveyPads } from './layout.js';
export const dockOffsets=[[-1.7,-1.7],[1.7,-1.7],[-1.7,1.7],[1.7,1.7]];
const smooth=t=>t*t*(3-2*t);
// Four extended survey circuits. All routes return to their own pad.
// Fly south of the Titan before turning north via its western clearance
// corridor; the northern traverse is outside the helipad takeoff column.
const circuits=[
  [[-55,22],[-55,47],[-17,47],[-17,22]],
  [[52,20],[52,-16],[39,-16],[39,8],[14,20]],
  [[-18,18],[-18,-53],[3,-53],[3,-18],[-5,18]],
  [[-59,24],[-59,-54],[54,-54],[54,24]],
];
const approachZ=[22,20,18,24];
const plans=new WeakMap();
export const dockingPeriod=118; // maximum circuit, including charging
export function buildPatrolPlan(pad,index){
  const z=approachZ[index],start=[pad.x,pad.z],gate=[pad.x,z];
  const points=[start,gate,...circuits[index],gate,start];
  const segments=[];let length=0;
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);
    if(l<.001)continue;
    segments.push({a,b,l,start:length,yaw:Math.atan2(b[0]-a[0],b[1]-a[1])});length+=l;
  }
  const patrolSeconds=Math.max(35,length/5.2);
  return {segments,length,patrolSeconds,period:5+patrolSeconds+5+14};
}
export function sampleDockingFlight(time,pad,index,out={}){
  let plan=plans.get(pad);
  if(!plan||plan.index!==index){plan={...buildPatrolPlan(pad,index),index};plans.set(pad,plan);}
  const {segments,length,patrolSeconds,period}=plan;
  const t=((time+8+index*6)%period+period)%period;
  const h=18+index*3;
  let x=pad.x,z=pad.z,y=.64,yaw=segments[0].yaw,rotor=0,state='charging';
  if(t<5){y+=(h-.64)*smooth(t/5);rotor=Math.min(1,t*2);state='takeoff';}
  else if(t<5+patrolSeconds){
    const distance=(t-5)/patrolSeconds*length;
    const seg=segments.find(s=>distance<s.start+s.l)??segments.at(-1);
    const u=Math.max(0,Math.min(1,(distance-seg.start)/seg.l));
    x=seg.a[0]+(seg.b[0]-seg.a[0])*u;z=seg.a[1]+(seg.b[1]-seg.a[1])*u;
    y=h;yaw=seg.yaw;rotor=1;state='patrol';
  }else if(t<10+patrolSeconds){
    const u=(t-5-patrolSeconds)/5;
    y=h+(.64-h)*smooth(u);yaw=segments.at(-1).yaw;rotor=Math.min(1,(1-u)*10);state='landing';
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
