import {createTutorialEngine} from './tutorial.js';
import {createTapPicker} from './tap-interactions.js';
import {getSceneTapped} from './scene-state.js';

// Find a visible, actually pickable point on the target, not its ground pivot.
export function createTapGuideProjector(THREE,{camera,canvas}){
  const pick=createTapPicker(THREE,camera),box=new THREE.Box3(),point=new THREE.Vector3();
  return function project(target,targets){
    if(target.active===false||target.enabled?.()===false)return null;
    for(let node=target.object;node;node=node.parent)if(!node.visible)return null;
    const b=canvas.getBoundingClientRect();
    if(!b.width||!b.height)return null;
    const root=target.pickObject??target.object;root.updateWorldMatrix(true,true);camera.updateWorldMatrix(true,false);
    box.setFromObject(root);if(box.isEmpty())return null;
    for(const y of [.5,.7,.3,.9]){
      for(const [x,z] of [[.5,.5],[.3,.5],[.7,.5],[.5,.25],[.5,.75],[.25,.25],[.75,.75]]){
        point.set(box.min.x+(box.max.x-box.min.x)*x,box.min.y+(box.max.y-box.min.y)*y,box.min.z+(box.max.z-box.min.z)*z).project(camera);
        if(Math.abs(point.x)>.94||Math.abs(point.y)>.94||Math.abs(point.z)>1)continue;
        const px=b.left+(point.x+1)*b.width/2,py=b.top+(1-point.y)*b.height/2;
        const under=canvas.ownerDocument?.elementFromPoint?.(px,py);
        if(under&&under!==canvas)continue;
        if(pick(targets,b,px,py)?.target===target){
          if(target.guideGesture==='drag'){
            if(target.guideDestination){
              const destination={object:target.guideDestination};
              const to=project(destination,[destination]);
              return to?{x:px,y:py,to}:null;
            }
            const distance=Math.min(90,b.width*.12);
            return {x:px,y:py,to:{x:px+(px<b.left+b.width/2?distance:-distance),y:py}};
          }
          return {x:px,y:py};
        }
      }
    }
    return null;
  };
}

// No idle delay: the hand shows as soon as a target is valid and stays until that target is tapped (or stops being valid).
export const TAP_GUIDE_PAUSE_MS=0;
const GESTURE_MS=1800,REPETITIONS=3,REST_MS=300;
// `slot` 0 is the normal guide. A scene may show more hands at once (`scene.tapGuideHands`, only for targets whose
// `guideRepeat(slot)` says they are the slot's hint): slot 1 is a second guide with its own hand element.
export function createTapGuide({hand,project,enabled,slot=0,now=()=>performance.now(),engine=createTutorialEngine({hand})}){
  let scene=null,targets=[],tapTargets=[],dragTargets=[],clicked=new Set(),selected=null,nextAt=0,point=null,projectAt=0,cursor=0,endAt=0,wasEnabled=false;
  const pause=()=>scene?.tapGuidePauseMs??TAP_GUIDE_PAUSE_MS;
  function cancel(){engine.cancel();selected=null;point=null;nextAt=now()+pause();}
  function mount(next,onlyTargetId){
    cancel();scene=next?.tapGuide&&(next.tapGuideHands??1)>slot?next:null;tapTargets=scene?.tapTargets??[];dragTargets=scene?.dragTargets??[];
    targets=[...tapTargets,...dragTargets.filter(t=>t.guideGesture==='drag')];
    if(onlyTargetId)targets=targets.filter(target=>target.id===onlyTargetId);
    clicked=scene?getSceneTapped(scene):new Set();cursor=0;wasEnabled=false;
  }
  // Only the hand that points at the tapped target goes away; a second hand on another target keeps going.
  function mark(target){if(!scene||!targets.includes(target))return;clicked.add(target.id);if(selected===target)cancel();}
  function hint(){
    if(!scene||!enabled()){if(wasEnabled||selected)cancel();wasEnabled=false;return;}
    if(!wasEnabled){wasEnabled=true;nextAt=Math.max(nextAt,now()+pause());}
    if(selected){
      if(engine.running)return;
      cancel();
    }
    if(now()<nextAt)return;
    const order=Array.from({length:targets.length},(_,i)=>(cursor+i)%targets.length);
    order.sort((a,b)=>(targets[b].guideRepeat?.(slot)?1:0)-(targets[a].guideRepeat?.(slot)?1:0));
    for(const index of order){
      const target=targets[index];
      if(target.guide===false||(slot>0&&!target.guideRepeat)||(target.guideRepeat?!target.guideRepeat(slot):clicked.has(target.id)))continue;
      const drag=target.guideGesture==='drag',pickTargets=drag?dragTargets:tapTargets;
      const p=project(target,pickTargets);if(!p)continue;
      selected=target;point=p;projectAt=now()+200;endAt=Infinity;
      cursor=(index+1)%targets.length;
      if(engine.start({gesture:drag?'drag':'tap',gestureMs:GESTURE_MS,repetitions:REPETITIONS,restMs:REST_MS,persistent:true,
        enabled:()=>enabled()&&selected===target,completed:()=>target.active===false||target.enabled?.()===false||(target.guideRepeat?!target.guideRepeat(slot):clicked.has(target.id)),resolvePoints(){
          // The hand stays on the last good spot when the target is briefly hidden or off screen; it only goes away when the target is tapped or no longer valid.
          if(now()>=projectAt){point=project(target,pickTargets)??point;projectAt=now()+200;}
          return point?{from:point,to:point.to}:null;
        }}))return;
      selected=null;break;
    }
    nextAt=now()+200;
  }
  return {mount,mark,hint,cancel,dispose:cancel};
}
