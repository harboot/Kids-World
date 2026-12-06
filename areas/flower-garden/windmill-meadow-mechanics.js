import {createRotationalAnimation,createPendulumAnimation} from '../../core/mechanical-animation.js';
import {createInteractionSequence} from '../../core/interaction-sequence.js';
import {actionEnvelope,smoothStep} from '../../core/object-animation.js';

// Scene-owned model pivots and wind profile; CORE owns the animation math.
export function addMeadowMechanics(THREE,{inventory,wind,startSceneRide}){
  const get=id=>inventory.dragTargets.find(t=>t.id==='meadow-'+id).object;
  const large=get('windmill'),small=get('pinwheels'),tree=get('swing-tree'),child=get('kite-child');
  const rotorParts=[{root:large,pivot:large.getObjectByName('Large windmill rotor'),rate:.9},
    ...small.getObjectsByProperty('name','Small windmill rotor').map((pivot,i)=>({root:small,pivot,rate:3.6+i*.36}))];
  const rotors=rotorParts.map(p=>({...p,animation:createRotationalAnimation({response:2.4})}));
  const swing=tree.getObjectByName('Swing pivot'),pendulum=createPendulumAnimation({period:2.65,amplitude:.32,response:4});
  const swingAction=createInteractionSequence({duration:8.6,available:()=>tree.visible});
  const kite=child.getObjectByName('Kite flight pivot'),string=child.getObjectByName('Kite string');
  const hand=child.getObjectByName('rightHand'),shoulder=child.getObjectByName('rightShoulder'),elbow=child.getObjectByName('rightElbow');
  const kiteHome=kite.position.clone(),shoulderHome=shoulder.rotation.clone(),elbowHome=elbow.rotation.clone();
  const lift=createInteractionSequence({duration:6,available:()=>child.visible});
  const handLocal=new THREE.Vector3(),tipLocal=new THREE.Vector3(),direction=new THREE.Vector3(),up=new THREE.Vector3(0,1,0);
  function poseKite(){
    const t=wind.time,k=lift.active?smoothStep(actionEnvelope(lift.time,6,.8,1)):0;
    const amount=wind.motion, breeze=wind.strength;
    kite.position.copy(kiteHome);
    kite.position.x+=Math.sin(t*1.7)*.20*breeze*amount+k*.32;
    kite.position.y+=(.12*Math.sin(t*2.1)*breeze+k*.42)*amount;
    kite.position.z+=Math.cos(t*1.4)*.13*breeze*amount-k*.24;
    kite.rotation.set(.12*Math.sin(t*1.4)*breeze*amount,.16*Math.sin(t*1.1)*breeze*amount,-.18*Math.sin(t*1.8)*breeze*amount);
    shoulder.rotation.copy(shoulderHome);shoulder.rotation.x-=k*.22*amount;
    shoulder.rotation.z+=Math.sin(t*1.7)*.08*breeze*amount;
    elbow.rotation.copy(elbowHome);elbow.rotation.x+=k*.17*amount;
    child.updateWorldMatrix(true,true);
    child.worldToLocal(hand.getWorldPosition(handLocal));
    tipLocal.set(0,-.62,0);kite.localToWorld(tipLocal);child.worldToLocal(tipLocal);
    direction.copy(tipLocal).sub(handLocal);
    string.position.copy(handLocal).addScaledVector(direction,.5);
    string.scale.y=direction.length();string.quaternion.setFromUnitVectors(up,direction.normalize());
  }
  function sampleRide(eye,look){
    if(!tree.visible||!swingAction.active)return false;
    // The camera is at seated eye height, between the ropes, looking out from the seat.
    swing.updateWorldMatrix(true,false);
    eye.set(0,-1.04,-.12);swing.localToWorld(eye);
    look.set(0,-1.06,-8);swing.localToWorld(look);
    return true;
  }
  const tap=(id,object,onTap)=>({id:'tap-meadow-'+id,sceneId:'windmill-meadow',object,onTap});
  const tapTargets=[
    tap('windmill',large,()=>{if(!large.visible)return false;wind.gust();return true;}),
    tap('pinwheels',small,()=>{if(!small.visible)return false;wind.gust();return true;}),
    tap('swing-tree',tree,()=>{
      if(!tree.visible||!swingAction.start())return false;
      pendulum.reset();wind.gust();
      startSceneRide?.({sample:sampleRide,duration:8,transition:.65});
      return true;
    }),
    tap('kite-child',child,()=>{if(!child.visible||!lift.start())return false;wind.gust();poseKite();return true;}),
  ];
  function reset(){
    for(const r of rotors){r.animation.reset();r.pivot.rotation.z=0;}
    pendulum.reset();swingAction.reset();swing.rotation.x=0;
    lift.reset();poseKite();
  }
  return {tapTargets,
    update(dt){
      for(const r of rotors)if(r.root.visible)r.pivot.rotation.z=r.animation.update(dt,-r.rate*wind.strength*wind.motion);
      if(swingAction.active){
        swingAction.update(dt);
        swing.rotation.x=swingAction.active?pendulum.update(dt,actionEnvelope(swingAction.time,8.6,.8,1.2)*wind.motion*(.65+.45*wind.strength)):0;
      }
      if(lift.active)lift.update(dt);
      if(child.visible)poseKite();
    },
    reset,
    captureState(){return {rotors:rotors.map(r=>r.animation.captureState()),swing:swingAction.captureState(),pendulum:pendulum.captureState(),kite:lift.captureState()};},
    restoreState(state){
      reset();if(!state)return;
      rotors.forEach((r,i)=>{r.animation.restoreState(state.rotors?.[i]);r.pivot.rotation.z=r.animation.angle;});
      swingAction.restoreState(state.swing);pendulum.restoreState(state.pendulum);swing.rotation.x=swingAction.active?pendulum.angle:0;
      lift.restoreState(state.kite);poseKite();
    },
  };
}
