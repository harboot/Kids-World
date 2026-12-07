import {playMeadowSound} from './windmill-meadow-audio.js';
import {createRotationalAnimation,createPendulumAnimation} from '../../core/mechanical-animation.js';
import {createInteractionSequence} from '../../core/interaction-sequence.js';
import {actionEnvelope,smoothStep} from '../../core/object-animation.js';

// Scene-owned model pivots and wind profile; CORE owns the animation math.
export function addMeadowMechanics(THREE,{inventory,wind,startSceneRide,playCue}){
  const get=id=>inventory.dragTargets.find(t=>t.id==='meadow-'+id).object;
  const large=get('windmill'),small=get('pinwheels'),tree=get('swing-tree'),child=get('kite-child');
  const rotorParts=[{root:large,pivot:large.getObjectByName('Large windmill rotor'),rate:.9},
    ...small.getObjectsByProperty('name','Small windmill rotor').map((pivot,i)=>({root:small,pivot,rate:3.6+i*.36}))];
  for(const [id,name,rate] of [['windmill-2','Large windmill rotor',.9],['pinwheels-2','Small windmill rotor',3.6]]){
    const root=get(id);root.getObjectsByProperty('name',name).forEach((pivot,i)=>rotorParts.push({root,pivot,rate:rate+i*.36}));
  }
  const rotors=rotorParts.map(p=>({...p,animation:createRotationalAnimation({response:2.4})}));
  const swing=tree.getObjectByName('Swing pivot'),pendulum=createPendulumAnimation({period:2.65,amplitude:.32,response:4});
  const swingAction=createInteractionSequence({duration:8.6,available:()=>tree.visible});
  const kite=child.getObjectByName('Kite flight pivot'),string=child.getObjectByName('Kite string');
  const hand=child.getObjectByName('rightHand'),shoulder=child.getObjectByName('rightShoulder'),elbow=child.getObjectByName('rightElbow');
  const kiteHome=kite.position.clone(),shoulderHome=shoulder.rotation.clone(),elbowHome=elbow.rotation.clone();
  const lift=createInteractionSequence({duration:15,available:()=>child.visible});
  const handLocal=new THREE.Vector3(),tipLocal=new THREE.Vector3(),direction=new THREE.Vector3(),up=new THREE.Vector3(0,1,0);
  function poseKite(){
    const t=wind.time,k=lift.active?smoothStep(actionEnvelope(lift.time,15,2,2.5)):0;
    const amount=wind.motion, breeze=wind.strength;
    kite.position.copy(kiteHome);
    kite.position.x+=k*(.8+Math.sin(t*1.7)*.30*breeze*amount);
    kite.position.y+=k*(2.65+.20*Math.sin(t*2.1)*breeze*amount);
    kite.position.z+=k*(Math.cos(t*1.4)*.22*breeze*amount-.85);
    kite.rotation.set(k*.12*Math.sin(t*1.4)*breeze*amount,k*.16*Math.sin(t*1.1)*breeze*amount,-k*.18*Math.sin(t*1.8)*breeze*amount);
    shoulder.rotation.copy(shoulderHome);shoulder.rotation.x-=k*.22*amount;
    shoulder.rotation.z+=k*Math.sin(t*1.7)*.08*breeze*amount;
    elbow.rotation.copy(elbowHome);elbow.rotation.x+=k*.17*amount;
    child.updateWorldMatrix(true,true);
    child.worldToLocal(hand.getWorldPosition(handLocal));
    if(!lift.active){kite.position.copy(handLocal);kite.position.y+=.62;kite.updateWorldMatrix(true,false);}
    tipLocal.set(0,-.62,0);kite.localToWorld(tipLocal);child.worldToLocal(tipLocal);
    direction.copy(tipLocal).sub(handLocal);
    string.position.copy(handLocal).addScaledVector(direction,.5);
    string.scale.y=direction.length();string.visible=string.scale.y>.015;
    if(string.visible)string.quaternion.setFromUnitVectors(up,direction.normalize());
  }
  const chimes=get('wind-chimes'),scarecrow=get('scarecrow');
  const bells=chimes.getObjectsByProperty('name','Chime pivot').map((pivot,i)=>({pivot,pendulum:createPendulumAnimation({period:1.1+i*.16,amplitude:.38,response:5})}));
  const dance=scarecrow.getObjectByName('Scarecrow dance pivot'),arms=scarecrow.getObjectsByProperty('name','Scarecrow arm'),legs=scarecrow.getObjectsByProperty('name','Scarecrow leg');
  const ringing=createInteractionSequence({duration:5,available:()=>chimes.visible});
  const chimes2=get('wind-chimes-2'),ringing2=createInteractionSequence({duration:5,available:()=>chimes2.visible});
  const bells2=chimes2.getObjectsByProperty('name','Chime pivot').map((pivot,i)=>({pivot,pendulum:createPendulumAnimation({period:1.1+i*.16,amplitude:.38,response:5})}));
  const dancing=createInteractionSequence({duration:6,available:()=>scarecrow.visible});
  const boost=createInteractionSequence({duration:7});
  function poseDance(){
    const t=dancing.time,k=t?actionEnvelope(t,6,.4,.7)*wind.motion:0;
    dance.rotation.z=k*.22*Math.sin(t*5);
    dance.rotation.y=k*.25*Math.sin(t*3);
    arms.forEach((a,i)=>a.rotation.z=(i?1:-1)*(Math.PI/2+k*.65*Math.sin(t*5+i*2)));
    legs.forEach((a,i)=>a.rotation.x=k*.6*Math.sin(t*5+i*Math.PI));
  }
  function sampleRide(eye,look){
    if(!tree.visible||!swingAction.active)return false;
    // The camera is at seated eye height, between the ropes, looking out from the seat.
    swing.updateWorldMatrix(true,false);
    eye.set(0,-1.04,-.12);swing.localToWorld(eye);
    look.set(0,-1.06,-8);swing.localToWorld(look);
    return true;
  }
  const soundKey={'swing-tree':'swing','kite-child':'kite','wind-chimes':'chimes','wind-chimes-2':'chimes','windmill-2':'windmill','pinwheels-2':'pinwheels'};
  const tap=(id,object,onTap)=>({id:'tap-meadow-'+id,sceneId:'windmill-meadow',object,silent:true,onTap(){if(!onTap())return false;playMeadowSound(playCue,soundKey[id]??id,object);return true;}});
  const tapTargets=[
    tap('windmill',large,()=>{if(!large.visible)return false;wind.gust();boost.start({restart:true});return true;}),
    tap('pinwheels',small,()=>{if(!small.visible)return false;wind.gust();boost.start({restart:true});return true;}),
    tap('swing-tree',tree,()=>{
      if(!tree.visible||!swingAction.start())return false;
      pendulum.reset();wind.gust();
      startSceneRide?.({sample:sampleRide,duration:8,transition:.65});
      return true;
    }),
    tap('wind-chimes',chimes,()=>{if(!ringing.start())return false;wind.gust();return true;}),
    ...['windmill-2','pinwheels-2'].map(id=>tap(id,get(id),()=>{if(!get(id).visible)return false;wind.gust();boost.start({restart:true});return true;})),
    tap('wind-chimes-2',chimes2,()=>{if(!ringing2.start())return false;wind.gust();return true;}),
    tap('scarecrow',scarecrow,()=>dancing.start()),
    tap('kite-child',child,()=>{if(!child.visible||!lift.start())return false;wind.gust();poseKite();return true;}),
  ];
  function reset(){
    for(const r of rotors){r.animation.reset();r.pivot.rotation.z=0;}
    pendulum.reset();swingAction.reset();swing.rotation.x=0;
    lift.reset();poseKite();boost.reset();ringing.reset();ringing2.reset();dancing.reset();poseDance();[...bells,...bells2].forEach(b=>{b.pendulum.reset();b.pivot.rotation.z=0;});
  }
  reset();
  return {tapTargets,
    update(dt){
      boost.update(dt);ringing.update(dt);ringing2.update(dt);dancing.update(dt);poseDance();
      if(chimes.visible)bells.forEach((b,i)=>b.pivot.rotation.z=b.pendulum.update(dt,(ringing.active?1.5:.17*wind.strength)*wind.motion));
      if(chimes2.visible)bells2.forEach(b=>b.pivot.rotation.z=b.pendulum.update(dt,(ringing2.active?1.5:.17*wind.strength)*wind.motion));
      for(const r of rotors)if(r.root.visible)r.pivot.rotation.z=r.animation.update(dt,-r.rate*(wind.strength+(boost.active?2.5*actionEnvelope(boost.time,7,.2,1.5):0))*wind.motion);
      if(swingAction.active){
        swingAction.update(dt);
        swing.rotation.x=swingAction.active?pendulum.update(dt,actionEnvelope(swingAction.time,8.6,.8,1.2)*wind.motion*(.65+.45*wind.strength)):0;
      }
      if(lift.active){const previous=lift.time;lift.update(dt);if(previous<12.5&&lift.time>=12.5)playMeadowSound(playCue,'kiteLand',child);}
      if(child.visible)poseKite();
    },
    reset,
    captureState(){return {rotors:rotors.map(r=>r.animation.captureState()),swing:swingAction.captureState(),pendulum:pendulum.captureState(),kite:lift.captureState(),boost:boost.captureState(),ringing:ringing.captureState(),dancing:dancing.captureState(),bells:bells.map(b=>b.pendulum.captureState()),ringing2:ringing2.captureState(),bells2:bells2.map(b=>b.pendulum.captureState())};},
    restoreState(state){
      reset();if(!state)return;
      rotors.forEach((r,i)=>{r.animation.restoreState(state.rotors?.[i]);r.pivot.rotation.z=r.animation.angle;});
      swingAction.restoreState(state.swing);pendulum.restoreState(state.pendulum);swing.rotation.x=swingAction.active?pendulum.angle:0;
      lift.restoreState(state.kite);poseKite();boost.restoreState(state.boost);ringing.restoreState(state.ringing);ringing2.restoreState(state.ringing2);bells2.forEach((b,i)=>{b.pendulum.restoreState(state.bells2?.[i]);b.pivot.rotation.z=b.pendulum.angle;});dancing.restoreState(state.dancing);poseDance();bells.forEach((b,i)=>{b.pendulum.restoreState(state.bells?.[i]);b.pivot.rotation.z=b.pendulum.angle;});
    },
  };
}
