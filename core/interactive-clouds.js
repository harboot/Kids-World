import { addGroup } from './geometry.js';
import { wrappedDrift } from './environment-animation.js';

// Shared cloud recipe; callers supply scene-local geometry, materials and clock.
// Preserve existing cloud shapes with optional lobe/scale overrides.
export function createInteractiveClouds(THREE,{
  scene,sceneId,mesh,matte,round,batchParts,clock,positions,
  idPrefix='move-cloud-',name=i=>'Moving cloud '+i,
  bounds=[-25,25],speed=.22,speedStep=.05,
  lobes=[[-1.3,0,.95],[0,.25,1.25],[1.3,-.08,.85],[.45,-.12,1]],
  scale=[1.3,.61,.75],color=0xf8fcff,
}){
  const [min,max]=bounds;
  if(!scene?.isObject3D||!sceneId||!clock||!Number.isFinite(clock.time)||
     !Number.isFinite(min)||!Number.isFinite(max)||min>=max||
     !Array.isArray(positions)||!positions.every(p=>p.length===3&&p.every(Number.isFinite)))
    throw new TypeError('Invalid interactive cloud settings');
  const clouds=positions.map(([x,y,z],i)=>{
    const root=addGroup(THREE,scene,name(i),x,y,z);
    for(const [dx,dy,s] of lobes)mesh(round,matte(color),dx,dy,0,s*scale[0],s*scale[1],s*scale[2],root);
    batchParts?.(root);
    return {root,origin:x,initialX:x,y,z,push:null,speed:speed+i*speedStep};
  });
  // A tap makes the cloud glide ahead by `pushDistance` (it keeps drifting from there) while it puffs up a little.
  const pushDistance=4,pushSeconds=1.4;
  function settle(c){if(c.push&&clock.time-c.push.start>=pushSeconds){c.origin+=pushDistance;c.push=null;c.root.scale.setScalar(1);}}
  function pose(){
    for(const c of clouds){
      settle(c);
      const e=c.push?Math.min(1,(clock.time-c.push.start)/pushSeconds):0,eased=e*e*(3-2*e);
      c.root.position.x=wrappedDrift(c.origin+pushDistance*eased,clock.time,c.speed,min,max);
      c.root.scale.setScalar(c.push?1+.14*Math.sin(Math.PI*eased):1);
    }
  }
  const dragTargets=[];
  const tapTargets=clouds.map((c,i)=>({
    id:'tap-'+idPrefix+i,sceneId,object:c.root,silent:true,
    onTap(){if(c.push)return false;c.push={start:clock.time};pose();return true;},
  }));
  function restoreState(offsets){
    clouds.forEach((c,i)=>{c.origin=Number.isFinite(offsets?.[i])?offsets[i]:c.initialX;c.push=null;c.root.scale.setScalar(1);});
    pose();
  }
  pose();
  return {dragTargets,tapTargets,pose,reset:()=>restoreState(),captureState:()=>clouds.map(c=>c.origin+(c.push?pushDistance:0)),restoreState};
}
