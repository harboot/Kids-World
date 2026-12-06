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
    return {root,origin:x,initialX:x,y,z,dragging:false,speed:speed+i*speedStep};
  });
  function pose(){
    for(const c of clouds)if(!c.dragging)c.root.position.x=wrappedDrift(c.origin,clock.time,c.speed,min,max);
  }
  const dragTargets=clouds.map((c,i)=>({
    id:idPrefix+i,sceneId,object:c.root,guideGesture:'drag',
    constrainPosition(p){p.x=Math.max(min,Math.min(max,p.x));p.y=c.y;p.z=c.z;return p;},
    onDragState(active){c.dragging=active;},
    onDropPosition(p){
      // Preserve the current position as the new drift origin relative to scene time.
      const x=Math.max(min,Math.min(max,p.x));
      c.origin=x-clock.time*c.speed;c.root.position.set(x,c.y,c.z);return true;
    },
  }));
  function restoreState(offsets){
    clouds.forEach((c,i)=>{c.origin=Number.isFinite(offsets?.[i])?offsets[i]:c.initialX;c.dragging=false;});
    pose();
  }
  pose();
  return {dragTargets,pose,reset:()=>restoreState(),captureState:()=>clouds.map(c=>c.origin),restoreState};
}
