import {createTurtleModel,createKoiModel} from '../../core/objects/pond-wildlife.js';
import {createToySailboatModel} from '../../core/objects/park-props.js';
import {actionEnvelope,arc,rockingAngle,orbitPoint,wave} from '../../core/object-animation.js';
import {createInteractionSequence,sequenceProgress} from '../../core/interaction-sequence.js';
import {addGroup} from '../../core/geometry.js';

// All moving parts are local pivots; the placed roots never change position.
export function addPondExtras(THREE,{scene,mesh,matte,round,box,facet=round,batchParts,add,water,ripples,playCue,reducedMotion=()=>false}){
  const {root:turtle,limbs}=createTurtleModel(THREE,{parent:scene,mesh,matte,round,facet,batchParts});
  add('pond-turtle',turtle,'land',.85,-2.1,-5.1,{yaw:.2});
  const {root:turtle2,limbs:limbs2}=createTurtleModel(THREE,{parent:scene,mesh,matte,round,facet,batchParts});
  add('pond-turtle-2',turtle2,'land',.85,5,-8.7,{yaw:-.3});
  const koi=addGroup(THREE,scene,'Three koi group'),fish=[];
  const colors=[0xf4ebdf,0xf4bd55,0xf0e5d2];
  for(const [i,x,z] of [[0,-.53,-.16],[1,.49,-.12],[2,0,.53]]){
    const yaw=i*.7;
    const model=createKoiModel(THREE,{parent:koi,mesh,matte,round,batchParts,name:'Koi '+(i+1),
      x,z,color:colors[i],spotColor:i===1?0xf18b36:0xdf6737,yaw});
    fish.push({...model,x,z,yaw});
  }
  const koiTarget=add('pond-koi',koi,'water',.98,1.1,-1.5,{positionOffset:-.035});

  const {root:boat,body}=createToySailboatModel(THREE,{parent:scene,mesh,matte,round,box,batchParts});
  add('pond-boat',boat,'water',.66,3.8,1.85,{yaw:Math.PI/2});

  let times=[0,0,0,0],clock=0;
  const jumpDuration=.85,jumpSpacing=.48,jumpEnd=jumpSpacing*2+jumpDuration;
  const landed=[];
  const koiSequence=createInteractionSequence({duration:jumpEnd,available:()=>koi.visible,
    markers:fish.map((f,i)=>({at:i*jumpSpacing+jumpDuration,run:()=>landed.push(f)}))});
  const placeKoi=koiTarget.place;
  koiTarget.place=point=>{const placed=placeKoi(point);if(placed){koiSequence.reset();times[1]=0;pose();}return placed;};
  function onWaterTap(){
    if(!koiSequence.start())return false;
    times[1]=koiSequence.time;return true;
  }
  const roots=[turtle,koi,boat,turtle2];
  // Bridge earthquake: nearby turtles hide, koi jump and the boat rocks.
  function scare(center,radius){
    roots.forEach((root,i)=>{
      if(!root.visible||Math.hypot(root.position.x-center.x,root.position.z-center.z)>radius)return;
      if(i===1){onWaterTap();return;}
      if(!times[i]){times[i]=.001;if(i===2)emit(root);}
    });
  }
  function emit(root){ripples?.emit(root.position.x,root.position.z,{radius:.7,duration:1.1,strength:.55});}
  function pose(){
    const t=times[0],retract=t?actionEnvelope(t,2.4,1/3,.5):0;
    limbs.scale.setScalar(1-.82*retract);
    limbs2.scale.setScalar(1-.82*(times[3]?actionEnvelope(times[3],2.4,1/3,.5):0));
    fish.forEach((f,i)=>{
      const phase=times[1]-(i*jumpSpacing),u=sequenceProgress(times[1],i*jumpSpacing,jumpDuration);
      const jump=phase>0&&phase<jumpDuration?arc(u):0;
      const angle=i*Math.PI*2/3+clock*.48;
      const p=orbitPoint(angle,.48);f.root.position.x=p.x;f.root.position.z=p.z;
      f.root.rotation.y=Math.PI/2+angle;
      f.root.position.y=(reducedMotion()?.55:1)*jump*.8;
      f.root.rotation.x=jump*.4*Math.cos(Math.PI*u);
      f.tail.rotation.y=wave(clock,5,.22,i);
    });
    const k=times[2]?arc(times[2]/1.8):0;
    body.rotation.z=rockingAngle(times[2],11,reducedMotion()?.10:.32,k);
    body.rotation.x=.12*k*Math.cos(times[2]*7);body.position.y=-.19*k;
  }
  pose();
  return {onWaterTap,scare,tapTargets:roots.map((root,i)=>({id:['tap-pond-turtle','tap-pond-koi','tap-pond-boat','tap-pond-turtle-2'][i],sceneId:'duck-pond',object:root,onTap(){
    if(!root.visible)return false;if(i===1)return onWaterTap();times[i]=.001;if(i===2)emit(root);return true;
  }})),update(dt){
    if(!reducedMotion())clock+=dt;
    times=times.map((t,i)=>i===1?t:t&&t+dt<[2.4,jumpEnd,1.8,2.4][i]?t+dt:0);
    koiSequence.update(dt);times[1]=koiSequence.time;
    pose();
    for(const f of landed){
      const p=f.root.getWorldPosition(new THREE.Vector3());
      ripples?.emit(p.x,p.z,{radius:.7,duration:1.1,strength:.55});
    }
    landed.length=0;
  },reset(){times=[0,0,0,0];clock=0;koiSequence.reset();landed.length=0;pose();},captureState(){return {times:[...times],clock};},restoreState(s){times=[...(s?.times??[0,0,0]),0].slice(0,4);clock=s?.clock??0;koiSequence.restoreState(times[1]);times[1]=koiSequence.time;landed.length=0;pose();}};

}

