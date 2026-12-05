// Scene-local horizontal attraction. Gameplay owns actor state and animation.
export const distanceXZ=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);

export function nearbyActors(actors,target,{radius=Infinity,position=a=>a.position,eligible=()=>true}={}){
  return actors.filter(a=>eligible(a)&&distanceXZ(position(a),target)<=radius)
    .sort((a,b)=>distanceXZ(position(a),target)-distanceXZ(position(b),target));
}

/** Find a reachable point around a target, retaining position when already in reach. */
export function findAttractionPosition(THREE,{origin,target,radius,immediateReach=false,ground,constrain=p=>p,free=()=>true,
  reachTolerance=.12,boundTolerance=.07,distanceSteps=[0,.25,.5],angles=[0,.32,-.32,.64,-.64,.96,-.96,1.28,-1.28]}){
  const distance=distanceXZ(origin,target);
  if(immediateReach&&distance<=radius+reachTolerance)
    return {to:new THREE.Vector3(origin.x,ground(origin.x,origin.z),origin.z),turn:0,d:distance,immediate:true};
  const base=Math.atan2(origin.x-target.x,origin.z-target.z);
  for(const step of distanceSteps)for(const turn of angles){
    const d=radius+step;
    const p=new THREE.Vector3(target.x+Math.sin(base+turn)*d,0,target.z+Math.cos(base+turn)*d);
    const to=constrain(p.clone());
    if(distanceXZ(p,to)>boundTolerance||!free(to))continue;
    return {to,turn,d,immediate:false};
  }
  return null;
}
