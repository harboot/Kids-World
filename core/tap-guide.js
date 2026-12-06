import {createTutorialEngine} from './tutorial.js';
import {createTapPicker} from './tap-interactions.js';
import {getSceneTapped} from './scene-state.js';

// Find a visible, actually pickable point on the target, not its ground pivot.
export function createTapGuideProjector(THREE,{camera,canvas}){
  const pick=createTapPicker(THREE,camera),box=new THREE.Box3(),point=new THREE.Vector3();
  return (target,targets)=>{
    if(target.active===false||target.enabled?.()===false)return null;
    for(let node=target.object;node;node=node.parent)if(!node.visible)return null;
    const b=canvas.getBoundingClientRect();
    if(!b.width||!b.height)return null;
    target.object.updateWorldMatrix(true,true);camera.updateWorldMatrix(true,false);
    box.setFromObject(target.object);if(box.isEmpty())return null;
    for(const y of [.5,.7,.3,.9]){
      for(const x of [.5,.3,.7]){
        point.set(box.min.x+(box.max.x-box.min.x)*x,box.min.y+(box.max.y-box.min.y)*y,(box.min.z+box.max.z)/2).project(camera);
        if(Math.abs(point.x)>.94||Math.abs(point.y)>.94||Math.abs(point.z)>1)continue;
        const px=b.left+(point.x+1)*b.width/2,py=b.top+(1-point.y)*b.height/2;
        const under=canvas.ownerDocument?.elementFromPoint?.(px,py);
        if(under&&under!==canvas)continue;
        if(pick(targets,b,px,py)?.target===target)return {x:px,y:py};
      }
    }
    return null;
  };
}

// The guide owns one target at a time, and only actual accepted taps count.
export function createTapGuide({hand,project,enabled,now=()=>performance.now(),engine=createTutorialEngine({hand})}){
  let scene=null,targets=[],clicked=new Set(),selected=null,nextAt=0,point=null,projectAt=0;
  function cancel(){engine.cancel();selected=null;point=null;nextAt=now()+1200;}
  function mount(next){cancel();scene=next?.tapGuide?next:null;targets=scene?.tapTargets??[];clicked=scene?getSceneTapped(scene):new Set();}
  function mark(target){if(!scene)return;clicked.add(target.id);cancel();}
  function hint(){
    if(!scene||!enabled()){if(selected)cancel();return;}
    if(engine.running||now()<nextAt)return;
    selected=null;
    for(const target of targets){
      if(clicked.has(target.id)||target.guide===false)continue;
      const p=project(target,targets);if(!p)continue;
      selected=target;point=p;projectAt=now()+200;
      const candidate=target;
      if(engine.start({gesture:'tap',enabled:()=>enabled()&&selected===candidate,completed:()=>clicked.has(candidate.id),resolvePoints(){
        if(now()>=projectAt){point=project(candidate,targets);projectAt=now()+200;}
        return point?{from:point}:null;
      }}))return;
      selected=null;break;
    }
    nextAt=now()+600;
  }
  return {mount,mark,hint,cancel,dispose:cancel};
}
