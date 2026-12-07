import {addGroup} from '../../core/geometry.js';
import {createPlacedDragTarget,snapShortFence} from '../../core/object-placement.js';
import {createMeadowPlayProps} from '../../core/objects/meadow-play-props.js';
import {poseMeadowSheep,poseMeadowMushrooms} from '../../core/objects/meadow-play-poses.js';
import {buildShortWoodenFence} from '../../core/objects/park-props.js';
import {createRabbitModel} from '../../core/objects/rabbits.js';
import {createRotationalAnimation,createWindResponse} from '../../core/mechanical-animation.js';
import {createInteractionSequence} from '../../core/interaction-sequence.js';
import {actionEnvelope,smoothStep} from '../../core/object-animation.js';

export function addRabbitHillPlayProps(THREE,{scene,mesh,matte,round,facet,box,batchParts,ground,terrainMesh,placement,constrainPosition,reducedMotion}){
  const factory=createMeadowPlayProps(THREE,{scene,mesh,matte,round,facet,batchParts});
  const records=[],actions=[],shadows=[],tapTargets=[],fences=[];
  const wind=createWindResponse({reducedMotion});
  function add(id,object,x,z,r,{margin=r,overlap=false,shadow}={}){
    object.position.copy(constrainPosition(new THREE.Vector3(x,0,z),margin));
    const target=overlap?{id,sceneId:'rabbit-hill',object,dragSurface:terrainMesh,constrainPosition:p=>constrainPosition(p,margin)}:
      createPlacedDragTarget({id,sceneId:'rabbit-hill',object,surface:terrainMesh,placement,constrain:constrainPosition,footprint:r,margin});
    records.push({target,home:object.position.clone(),margin,overlap});
    if(shadow)shadows.push({object,...shadow});
    return target;
  }
  function action(id,object,duration,pose,onStart){
    const seq=createInteractionSequence({duration,available:()=>object.visible});
    actions.push({seq,pose});
    tapTargets.push({id:'tap-'+id,sceneId:'rabbit-hill',object,onTap(){
      if(!seq.start({restart:id==='hill-pinwheels'}))return false;onStart?.();pose(seq.time);return true;
    }});
    return seq;
  }
  const wheels=factory.pinwheels();
  add('hill-pinwheels',wheels,3.6,-4.6,1.18,{margin:1.1});
  const rotors=wheels.getObjectsByProperty('name','Small windmill rotor').map((pivot,i)=>({pivot,rate:3.6+i*.36,animation:createRotationalAnimation({response:2.4})}));
  const boost=action('hill-pinwheels',wheels,7,()=>{},()=>wind.gust());
  const lamb=factory.sheep(true);
  const lambTarget=add('hill-lamb',lamb,1.5,1.6,.52,{shadow:{rx:.48,rz:.77,dx:.08,dz:.35}});
  const sheep={rig:lamb.getObjectByName('Sheep dance pivot'),head:lamb.getObjectByName('Sheep head'),legs:lamb.getObjectsByProperty('name','Sheep leg'),moving:false};
  const poseLamb=t=>poseMeadowSheep(sheep,t,0,reducedMotion?.()?.35:1);
  const dance=action('hill-lamb',lamb,5,poseLamb);
  lambTarget.onDragState=active=>{if(active){dance.reset();poseLamb(0);}};
  for(const [i,x,z] of [[1,-2.1,-7],[2,4.5,-7.2]]){
    const root=factory.mushrooms(),id='hill-colorful-mushrooms-'+i;
    add(id,root,x,z,.85,{overlap:true});
    const caps=root.getObjectsByProperty('name','Meadow mushroom');
    action(id,root,4.4,t=>poseMeadowMushrooms(caps,t));
  }
  for(const [i,x,z] of [[1,-10,-7.7],[2,10,-7.7]]){
    const root=addGroup(THREE,scene,'Short wooden fence '+i);
    buildShortWoodenFence(root,{mesh,matte,box,batchParts});
    add('hill-fence-'+i,root,x,z,{halfX:.96,halfZ:.16},{margin:1,shadow:{rx:1.05,rz:.29}});
    fences.push(root);
  }
  const bush=addGroup(THREE,scene,'Large peekaboo shrub'),parts=[];
  const canopy=addGroup(THREE,bush,'Peekaboo shrub canopy');
  for(const side of [-1,1]){
    const half=addGroup(THREE,canopy,side<0?'Peekaboo shrub left':'Peekaboo shrub right',side*.58,0,0);
    for(const [x,y,z,s,c] of [[0,.55,0,.83,0x518f42],[.34,.39,.12,.62,0x69a94a],[-.27,.45,.18,.62,0x78b757],[.02,.90,-.12,.65,0x85bc61]])
      mesh(round,matte(c),x,y,z,s,s*.8,s*.76,half);
    batchParts(half);parts.push(half);
  }
  const peek=createRabbitModel(THREE,{parent:bush,mesh,facet,rounded:round,matte,batchParts,name:'Peekaboo rabbit',scale:1.25,color:0xf7efe2});
  peek.root.visible=false;
  add('hill-peekaboo-shrub',bush,0,-6.2,1.25,{margin:1.5,shadow:{rx:1.8,rz:.9,dx:.16,dz:-.1}});
  function poseBush(t){
    const open=t?smoothStep(actionEnvelope(Math.max(0,t-.5),4,.65,.75)):0;
    const shake=t<.5?Math.sin(t*36)*.12*Math.sin(t*2*Math.PI):0;
    canopy.rotation.z=reducedMotion?.()?0:shake;
    parts.forEach((half,i)=>{half.position.x=(i?1:-1)*(.58+open*.85);});
    peek.root.visible=bush.visible&&open>.28;
    peek.root.position.set(0,-.15+.23*open,.30);
    peek.head.rotation.y=peek.root.visible?Math.sin(t*2.4)*.25:0;
  }
  action('hill-peekaboo-shrub',bush,4.5,poseBush);
  const dragTargets=records.map(r=>r.target);
  const zone={id:'hill-extra-ground',sceneId:'rabbit-hill',object:terrainMesh,accepts:t=>dragTargets.includes(t),onDrop(t,hit){
    const r=records.find(r=>r.target===t);if(!r)return false;
    const constrain=p=>constrainPosition(p,r.margin);
    const p=r.overlap?constrain(hit.point.clone()): (fences.includes(t.object)?snapShortFence(t.object,hit.point,fences,constrain,placement):null)??placement.resolve(t.object,hit.point,{margin:r.margin});
    if(!p)return false;t.object.position.copy(p);return true;
  }};
  function reset(){
    for(const r of records)r.target.object.position.copy(r.home);
    for(const a of actions){a.seq.reset();a.pose(0);}
    wind.reset();for(const r of rotors){r.animation.reset();r.pivot.rotation.z=0;}
  }
  return {dragTargets,tapTargets,dropZones:[zone],shadows,reset,
    update(dt){wind.update(dt);for(const a of actions)if(a.seq.active){a.seq.update(dt);a.pose(a.seq.time);}
      if(wheels.visible)for(const r of rotors)r.pivot.rotation.z=r.animation.update(dt,-r.rate*(wind.strength+(boost.active?2.5*actionEnvelope(boost.time,7,.2,1.5):0))*wind.motion);
    },
    captureState(){return {actions:actions.map(a=>a.seq.captureState()),wind:wind.captureState(),rotors:rotors.map(r=>r.animation.captureState())};},
    restoreState(s){wind.restoreState(s?.wind);actions.forEach((a,i)=>{a.seq.restoreState(s?.actions?.[i]);a.pose(a.seq.time);});rotors.forEach((r,i)=>{r.animation.restoreState(s?.rotors?.[i]);r.pivot.rotation.z=r.animation.angle;});}
  };
}
