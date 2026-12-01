import { createNpcWalk } from './walk.js';
import { createSagittalIK } from './ik.js';
import { NPC_ANIMATIONS } from './animation-library.js';
import { createNpcFace } from './animation-face.js';

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
const mix=(a,b,t)=>a+(b-a)*t;
const states=new WeakSet();
function settings(name,input={}){
  const def=Object.hasOwn(NPC_ANIMATIONS,name)?NPC_ANIMATIONS[name]:null;
  if(!def)throw new Error('Unknown NPC animation '+name);
  const opts={speed:1,intensity:1,weight:1,blend:.18,duration:def.duration,loop:def.loop,side:['clap','push','pull','carry','dance'].includes(name)?'both':'right',...input};
  for(const k of ['speed','duration','blend','weight','intensity']){
    if(!Number.isFinite(opts[k])||opts[k]<0||(k==='speed'||k==='duration')&&opts[k]<=0)throw new Error('Invalid animation '+k);
  }
  if(opts.weight>1||opts.intensity>2||!['left','right','both'].includes(opts.side)||typeof opts.loop!=='boolean')throw new Error('Invalid animation options.');
  return {name,def,opts,time:0};
}

// One controller per actor, opt-in. Owns joint rotations and hips position,
// never the root transform, world navigation, collision, sound or missions.
export function createNpcAnimationController(character,{initial='idle',face=true,faceOptions={},walkOptions={}}={}){
  if(states.has(character))throw new Error('NPC animation controller already exists.');
  const spec=character.spec, joints=spec.joints.filter(j=>j.id!=='root'),idx=new Map(joints.map((j,i)=>[j.id,i*3]));
  const targets=joints.map(j=>character.joints.get(j.id));
  const hips=character.joints.get('hips'),hipRest=spec.joints.find(j=>j.id==='hips').position;
  const L=spec.dimensions.thighLength+spec.dimensions.shinLength;
  const n=joints.length*3+1,last=n-1;
  const basePose=new Float64Array(n),baseFrom=new Float64Array(n),desired=new Float64Array(n);
  const actionPose=new Float64Array(n),actionFrom=new Float64Array(n),actionTarget=new Float64Array(n);
  const weights=new Float64Array(n),fromWeights=new Float64Array(n),targetWeights=new Float64Array(n);
  const gait=createNpcWalk(character,walkOptions);
  const solve=createSagittalIK({upperLength:spec.dimensions.thighLength,lowerLength:spec.dimensions.shinLength,hipLimits:[-1.4,1],kneeLimits:[0,2.1],ankleLimits:[-.9,.85]});
  const angles=[0,0,0];
  let phase=0,moveWeight=0,base=settings(initial),action=null,baseBlend=1,actionBlend=1,actionFade=.18,frozen=false,disposed=false;
  if(base.def.layer!=='base')throw new Error('Initial animation must be a base pose.');
  const facial=face?createNpcFace(character,faceOptions):null;
  let faceState={expression:'neutral',talking:false,lookYaw:0,lookPitch:0};
  function resetJoints(){
    for(let i=0;i<joints.length;i++)targets[i].rotation.set(...joints[i].rotation);
    hips.position.set(...hipRest);
  }
  function readBase(out){
    for(let i=0;i<joints.length;i++){const j=joints[i],r=targets[i].rotation,k=i*3;out[k]=r.x-j.rotation[0];out[k+1]=r.y-j.rotation[1];out[k+2]=r.z-j.rotation[2];}
    out[last]=hips.position.y-hipRest[1];
  }
  function sample(state,out,mask=null,still=false){
    const o=state.opts;
    const t=still?(state.name==='sleep'||state.name==='sit'||state.name==='kneel'||state.name==='carry'?0:.25):o.loop?(state.time%o.duration)/o.duration:clamp(state.time/o.duration,0,1);
    state.def.sample((id,x=0,y=0,z=0)=>{
      const k=idx.get(id);if(k===undefined)return;
      out[k]=x*o.intensity;out[k+1]=y*o.intensity;out[k+2]=z*o.intensity;
      if(mask)mask.fill(o.weight,k,k+3);
    },v=>{out[last]=v*L*o.intensity;if(mask)mask[last]=o.weight;},o,t);
  }
  function movingPose(distance,dt,still){
    resetJoints();
    if(base.name==='walk'){
      gait.update(still?0:distance,dt,{still});
      readBase(desired);
      return;
    }
    const running=base.name==='run',stride=L*(running?1.3:.55),stance=running?.46:.74;
    if(!still)phase=(phase+distance/stride)%1;
    const moving=!still&&distance>1e-6;
    moveWeight=still?0:mix(moveWeight,Number(moving),1-Math.exp(-dt*15));
    const weight=moveWeight;
    const travel=stride*stance, reach=travel*.5*weight;
    const drop=L-Math.sqrt(Math.max(0,L*L-reach*reach))+(running?.025:.12)*L;
    desired[last]=-drop;
    for(let i=0;i<2;i++){
      const side=i?'right':'left',p=(phase+i*.5)%1,t=clamp((p-stance)/(1-stance),0,1);
      const z=(p<stance?travel*(.5-p/stance):travel*(smooth(t)-.5))*weight;
      const lift=p<stance?0:L*(running?.21:.055)*Math.sin(Math.PI*t)**2*weight;
      solve(-L+drop+lift,z,angles);
      for(const [j,a] of [['Hip',angles[0]],['Knee',angles[1]],['Ankle',angles[2]]])desired[idx.get(side+j)]=a;
      desired[idx.get(side+'Shoulder')]=(running?-.30:-.55)+z/travel*(running?1.25:.35);
      desired[idx.get(side+'Elbow')]=running?-.95:-.70;
    }
    desired[idx.get('chest')]=running?.23:.32;
  }
  function apply(){
    for(let i=0;i<joints.length;i++){
      const j=joints[i],k=i*3;
      const value=a=>j.rotation[a]+clamp(mix(basePose[k+a],actionPose[k+a],weights[k+a]),...j.rotationLimits[a]);
      targets[i].rotation.set(value(0),value(1),value(2));
    }
    hips.position.y=hipRest[1]+clamp(mix(basePose[last],actionPose[last],weights[last]),-.6*L,.15*L);
    hips.position.x=hipRest[0];hips.position.z=hipRest[2];
  }
  function setBase(name,input={}){
    if(disposed)throw new Error('NPC animation controller is disposed.');
    const next=settings(name,input);if(next.def.layer!=='base')throw new Error('Expected a base animation.');
    baseFrom.set(basePose);baseBlend=0;base=next;phase=0;moveWeight=0;
    if(name==='walk'){resetJoints();gait.reset();apply();}
    return controller;
  }
  function transitionAction(next,blend){
    actionFrom.set(actionPose);fromWeights.set(weights);actionBlend=0;actionFade=blend;action=next;
  }
  function play(name,input={}){
    if(disposed)throw new Error('NPC animation controller is disposed.');
    if(name==='freeze'){frozen=true;return controller;}
    const next=settings(name,input);
    if(next.def.layer!=='action')return setBase(name,input);
    transitionAction(next,next.opts.blend);return controller;
  }
  function update(dt,{distance=0,still=false}={}){
    if(!Number.isFinite(dt)||dt<0||!Number.isFinite(distance)||distance<0)throw new Error('Invalid NPC animation update.');
    if(disposed||frozen)return;
    base.time+=dt*base.opts.speed;
    if(!base.opts.loop&&base.time>=base.opts.duration){setBase('idle',{blend:base.opts.blend});}
    desired.fill(0);
    if(['walk','run','sneak'].includes(base.name))movingPose(distance,dt,still);
    else {sample(base,desired,null,still);for(let i=0;i<n;i++)desired[i]*=base.opts.weight;}
    baseBlend=base.opts.blend===0?1:Math.min(1,baseBlend+dt/base.opts.blend);
    for(let i=0;i<n;i++)basePose[i]=mix(baseFrom[i],desired[i],smooth(baseBlend));
    if(action){
      action.time+=dt*action.opts.speed;
      if(!action.opts.loop&&action.time>=action.opts.duration)transitionAction(null,action.opts.blend);
    }
    actionTarget.fill(0);targetWeights.fill(0);
    if(action)sample(action,actionTarget,targetWeights,still);
    actionBlend=actionFade===0?1:Math.min(1,actionBlend+dt/actionFade);
    const w=smooth(actionBlend);
    for(let i=0;i<n;i++){
      // Blend weighted offsets, not untouched joints, so walking legs remain
      // owned by the base gait when playing an upper-body action.
      weights[i]=mix(fromWeights[i],targetWeights[i],w);
      actionPose[i]=weights[i]>1e-8?mix(actionFrom[i]*fromWeights[i],actionTarget[i]*targetWeights[i],w)/weights[i]:0;
    }
    apply();
    const head=character.joints.get('head'),rest=joints.find(j=>j.id==='head');
    if(!still&&rest){
      head.rotation.y=rest.rotation[1]+clamp(head.rotation.y-rest.rotation[1]+clamp(faceState.lookYaw,-1,1)*.65,...rest.rotationLimits[1]);
      head.rotation.x=rest.rotation[0]+clamp(head.rotation.x-rest.rotation[0]-clamp(faceState.lookPitch,-1,1)*.35,...rest.rotationLimits[0]);
    }
    facial?.update(dt,{...faceState,talking:faceState.talking||action?.name==='talk',closed:base.name==='sleep',still});
  }
  const controller={
    setBase,play,update,
    stop(blend=.18){if(!Number.isFinite(blend)||blend<0)throw new Error('Invalid stop blend.');transitionAction(null,blend);return controller;},
    freeze(){frozen=true;return controller;},unfreeze(){frozen=false;return controller;},
    setFace(next={}){for(const k of ['lookYaw','lookPitch'])if(next[k]!==undefined&&!Number.isFinite(next[k]))throw new Error('Invalid look direction.');if(next.expression!==undefined&&!['neutral','smile','sad','angry','surprised'].includes(next.expression))throw new Error('Invalid face expression.');if(next.talking!==undefined&&typeof next.talking!=='boolean')throw new Error('Invalid talking state.');faceState={...faceState,...next};return controller;},
    get state(){return {base:base.name,action:action?.name??null,frozen};},
    reset(){frozen=false;base=settings(initial);action=null;baseBlend=1;actionBlend=1;phase=0;moveWeight=0;basePose.fill(0);baseFrom.fill(0);actionPose.fill(0);actionFrom.fill(0);weights.fill(0);fromWeights.fill(0);resetJoints();gait.reset();facial?.reset();faceState={expression:'neutral',talking:false,lookYaw:0,lookPitch:0};update(0);},
    dispose(){if(disposed)return;disposed=true;resetJoints();facial?.dispose();states.delete(character);},
  };
  states.add(character);update(0);return controller;
}
