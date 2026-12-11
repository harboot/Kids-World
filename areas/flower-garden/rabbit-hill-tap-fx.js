import {createInteractionSequence} from '../../core/interaction-sequence.js';
import {actionEnvelope,smoothStep,advanceProgress,shakeAngle} from '../../core/object-animation.js';

// Small tap effects for Rabbit Hill scenery. All are update-loop driven (no timers),
// so they serialize with the scene state and never jump: every pose is eased.
function collect(effects){
  return {
    tapTargets:effects.map(e=>e.target),
    update(dt){for(const e of effects)e.update(dt);},
    captureState:()=>effects.map(e=>e.capture()),
    restoreState(s){effects.forEach((e,i)=>e.restore(s?.[i]));},
    reset(){for(const e of effects)e.reset();},
  };
}

// One-shot effect: tap plays pose(t) for `duration`, then returns to pose(0).
function oneShot(id,object,duration,pose,{silent=true,onStart,sceneId='rabbit-hill'}={}){
  const seq=createInteractionSequence({duration,available:()=>object.visible});
  return {
    target:{id,sceneId,object,silent,onTap(){if(!seq.start())return false;onStart?.();pose(seq.time);return true;}},
    update(dt){if(seq.active){seq.update(dt);pose(seq.time);}},
    capture:()=>seq.captureState(),restore(v){seq.restoreState(v);pose(seq.time);},reset(){seq.reset();pose(0);},
  };
}

// Two-state effect: each tap flips the target; progress eases between 0 and 1 and may be reversed midway.
function toggle(id,object,duration,pose,{silent=true,onTap,sceneId='rabbit-hill'}={}){
  let p=0,goal=0;
  return {
    target:{id,sceneId,object,silent,onTap(){if(!object.visible)return false;goal=goal?0:1;onTap?.(goal);return true;}},
    update(dt){if(p!==goal){p=advanceProgress(p,dt,duration,goal>p?1:-1);if(Math.abs(p-goal)<1e-6)p=goal;pose(smoothStep(p));}},
    capture:()=>({p,goal}),restore(s){p=s?.p??0;goal=s?.goal??0;pose(smoothStep(p));},reset(){p=0;goal=0;pose(0);},
  };
}

// Grow to `peak` times the size, hold briefly, shrink back.
export function createGrowTaps(list,peak=2,sceneId='rabbit-hill'){
  return collect(list.map(({id,object})=>oneShot(id,object,2.6,t=>{
    object.scale.setScalar(1+(peak-1)*smoothStep(actionEnvelope(t,2.6,.9,.9)));
  },{sceneId})));
}

// Tap lifts the stems (tall); tap again lowers them. `stems` is [{stem,head,h}] per flower.
export function createStemTaps(list,tall=2.3){
  return collect(list.map(({id,object,stems})=>toggle(id,object,.8,p=>{
    const f=1+(tall-1)*p;
    for(const {stem,head,h} of stems){stem.scale.y=h*f;stem.position.y=h*f/2;head.position.y=h*f;}
  })));
}

// Rainbow recolour of a batched fence: instance colours are eased between their own base and a rainbow.
export function createRainbowTaps(THREE,list,sceneId='rabbit-hill'){
  const rainbow=new THREE.Color(),mix=new THREE.Color(),m=new THREE.Matrix4();
  const records=list.map(({id,object})=>{
    const batches=[];
    object.traverse(n=>{
      if(!n.isInstancedMesh||!n.instanceColor)return;
      const base=[],hues=[];
      for(let i=0;i<n.count;i++){
        n.getColorAt(i,rainbow);base.push(rainbow.clone());
        n.getMatrixAt(i,m);hues.push((m.elements[12]*.07+i*.013+(n.id%3)*.05)%1);
      }
      batches.push({n,base,hues});
    });
    return {id,object,batches};
  });
  return collect(records.map(({id,object,batches})=>toggle(id,object,.9,p=>{
    for(const {n,base,hues} of batches){
      for(let i=0;i<n.count;i++){
        rainbow.setHSL((hues[i]+(i%2)*.5)%1,.8,.62);
        n.setColorAt(i,mix.copy(base[i]).lerp(rainbow,p));
      }
      n.instanceColor.needsUpdate=true;
    }
  },{sceneId})));
}

// Sway: trees and similar upright props shake side to side around their base.
export function createSwayTaps(list,{reducedMotion,duration=1.6,sceneId='rabbit-hill'}={}){
  return collect(list.map(({id,object,amp=.06})=>oneShot(id,object,duration,t=>{
    object.rotation.z=reducedMotion?.()?0:shakeAngle(t,17,amp,Math.min(1,t/.08)*(1-t/duration));
  },{silent:false,sceneId})));
}

// Pulse: a soft vertical squash-and-stretch bounce around the object's origin (for large batched borders).
export function createPulseTaps(list,{reducedMotion,duration=1.1,sceneId='rabbit-hill',amp=.12}={}){
  return collect(list.map(({id,object})=>oneShot(id,object,duration,t=>{
    object.scale.y=1+(reducedMotion?.()?amp/3:amp)*shakeAngle(t,11,1,Math.min(1,t/.1)*(1-t/duration));
  },{silent:false,sceneId})));
}

// Picnic: items rise slowly, hang in the air for `hold` seconds, then drop with gravity and a small bounce.
export function createPicnicLift(group,items,{playCue,hold=3,rise=2.4,gravity=16}={}){
  const total=rise+hold+1.6;
  function height(item,t){
    const top=item.height,tf=t-rise-hold-item.delay;
    if(t<rise)return top*smoothStep(Math.min(1,t/rise));
    if(tf<0)return top;
    const fall=Math.sqrt(2*top/gravity);
    if(tf<fall)return top-.5*gravity*tf*tf;
    const v=gravity*fall*.28,s=tf-fall;
    return s<2*v/gravity?v*s-.5*gravity*s*s:0;
  }
  function pose(t){
    for(const item of items){
      const y=t?height(item,t):0;
      item.object.position.y=y;
      const lift=Math.min(1,y/item.height);
      item.object.rotation.z=item.tilt*Math.sin(t*2.2+item.phase)*lift;
      item.object.rotation.x=item.tilt*.6*Math.cos(t*1.9+item.phase)*lift;
    }
  }
  const e=oneShot('picnic-lift',group,total,pose,{silent:false});
  const update=e.update;
  let was=0;
  e.update=dt=>{const before=was;update(dt);was=e.capture();
    const drop=rise+hold+.37;if(before<drop&&was>=drop)playCue?.([[52,{wave:'noise',duration:.12,level:.12}],[45,{duration:.14,level:.1,endPitch:40},.02]]);};
  return collect([e]);
}

// Hop: a small eased bounce (two hops, shrinking) for rocks and similar props that stay put.
export function createHopTaps(list,{reducedMotion,duration=.9,height=.35,sceneId='rabbit-hill'}={}){
  return collect(list.map(({id,object,height:h=height})=>{
    const y0=object.position.y;
    return oneShot(id,object,duration,t=>{
      const u=Math.min(1,t/duration);
      object.position.y=y0+(t?h*(reducedMotion?.()?.4:1)*Math.abs(Math.sin(Math.PI*2*u))*(1-u):0);
    },{silent:false,sceneId});
  }));
}

// Wave: the water surface wobbles wider and its highlights slide sideways, then it settles.
export function createWaveTaps(list,{reducedMotion,duration=1.8,sceneId='rabbit-hill'}={}){
  return collect(list.map(({id,object,water,glints})=>oneShot(id,object,duration,t=>{
    const u=Math.min(1,t/duration),env=t?Math.sin(Math.PI*u)*(reducedMotion?.()?.4:1):0;
    glints.position.x=.7*env*Math.sin(t*7);water.scale.z=1+.3*env*Math.sin(t*9);
  },{silent:false,sceneId})));
}
