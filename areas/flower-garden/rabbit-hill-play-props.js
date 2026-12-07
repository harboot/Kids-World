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
  // Mirrored, overlapping lobes create a single rounded shrub when closed.
  // The inner sprigs belong to the same two animated branches, not loose balls.
  for(const side of [-1,1]){
    const half=addGroup(THREE,canopy,side<0?'Peekaboo shrub left':'Peekaboo shrub right',side*.70,0,0);
    for(const [x,y,z,sx,sy,sz,c] of [
      [.20,.48,-.12,.83,.55,.69,0x47853c],
      [-.30,.55,.04,.72,.62,.66,0x579b46],
      [.47,.46,.14,.56,.44,.54,0x69a94a],
      [-.43,.66,.23,.56,.57,.54,0x76b356],
      [.03,.87,-.12,.68,.63,.61,0x77b85b],
      [-.23,1.10,-.06,.60,.48,.53,0x85bc61],
      [.28,.77,.34,.53,.42,.43,0x649f4c],
      [-.21,.41,.44,.56,.36,.41,0x6aab50],
    ])mesh(round,matte(c),x*side,y,z,sx,sy,sz,half);
    // Contact point on the front-facing inner foliage, followed by the paw.
    const grip=addGroup(THREE,half,side<0?'Left shrub grip':'Right shrub grip',-side*.43,.75,.66);
    batchParts(half);parts.push({half,grip,side});
  }
  const peek=createRabbitModel(THREE,{parent:bush,mesh,facet,rounded:round,matte,batchParts,name:'Peekaboo rabbit',scale:1.55,color:0xf7efe2});
  // Scene-local articulated forelegs: shoulders, elbows and paws follow each
  // branch's contact point. No changes to the standard hopping rabbit rig.
  const arms=parts.map(({side,grip})=>{
    const arm=addGroup(THREE,peek.body,side<0?'Peekaboo left arm':'Peekaboo right arm');
    const upper=mesh(round,matte(0xf7efe2),0,0,0,1,1,1,arm);
    const lower=mesh(round,matte(0xf7efe2),0,0,0,1,1,1,arm);
    const paw=mesh(round,matte(0xfff3df),0,0,0,.102,.115,.079,arm);paw.name=side<0?'Peekaboo left paw':'Peekaboo right paw';
    const shoulder=new THREE.Vector3(side*.18,.48,.10);
    return {side,grip,arm,upper,lower,paw,shoulder};
  });
  const gripPoint=new THREE.Vector3(),rest=new THREE.Vector3(),elbow=new THREE.Vector3(),direction=new THREE.Vector3(),up=new THREE.Vector3(0,1,0);
  function segment(mesh,a,b,r){
    direction.copy(b).sub(a);mesh.position.copy(a).addScaledVector(direction,.5);
    mesh.scale.set(r,Math.max(.04,direction.length()*.58),r*.82);
    mesh.quaternion.setFromUnitVectors(up,direction.normalize());
  }
  peek.root.visible=false;
  add('hill-peekaboo-shrub',bush,0,-6.2,1.25,{margin:1.5,shadow:{rx:1.8,rz:.9,dx:.16,dz:-.1}});
  function poseBush(t){
    // Rustle, reach, push both branches, hold the opening, then release.
    const open=t?smoothStep(actionEnvelope(Math.max(0,t-.60),3.9,.85,.75)):0;
    const reach=t?smoothStep(actionEnvelope(Math.max(0,t-.34),4.10,.26,.35)):0;
    const shake=t<.55?Math.sin(t*36)*.075*Math.sin(t*Math.PI/.55):0;
    canopy.rotation.z=reducedMotion?.()?0:shake;
    parts.forEach(({half,side})=>{
      half.position.x=side*(.70+open*.50);
      half.rotation.z=-side*.15*open;
      half.rotation.y=side*.10*open;
    });
    peek.root.visible=bush.visible&&reach>.08;
    peek.root.position.set(0,-.43+.48*reach,-.24+.10*open);
    peek.head.rotation.y=peek.root.visible?Math.sin(t*2.4)*.18*open:0;
    peek.ears.forEach((ear,i)=>ear.rotation.z=(i?1:-1)*(.10+.16*open));
    // At full reach every paw stays on the branch as it opens and closes.
    bush.updateWorldMatrix(true,true);
    for(const a of arms){
      a.grip.getWorldPosition(gripPoint);peek.body.worldToLocal(gripPoint);
      rest.set(a.side*.12,.18,.30);
      a.paw.position.copy(rest).lerp(gripPoint,reach);
      elbow.copy(a.shoulder).lerp(a.paw.position,.52);
      elbow.y-=.09;elbow.z+=.035;
      segment(a.upper,a.shoulder,elbow,.086);segment(a.lower,elbow,a.paw.position,.075);
      a.paw.rotation.z=-a.side*.35*reach;
    }
  }
  poseBush(0);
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
