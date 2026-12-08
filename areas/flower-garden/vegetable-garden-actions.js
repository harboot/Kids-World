import {createInteractionSequence,sequenceProgress} from '../../core/interaction-sequence.js';

const tau=2*Math.PI, clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
const pulse=(t,start,end)=>Math.sin(Math.PI*sequenceProgress(t,start,end-start));
const matching=(root,name)=>{const out=[];root.traverse(o=>{if(o.name.startsWith(name))out.push(o);});return out;};
const rests=nodes=>nodes.map(o=>({o,p:o.position.clone(),r:o.rotation.clone(),s:o.scale.clone(),v:o.visible}));
const resetNodes=nodes=>{for(const {o,p,r,s,v} of nodes){o.position.copy(p);o.rotation.copy(r);o.scale.copy(s);o.visible=v;}};
// Scene-local, repeatable actions; only active visible roots receive frame updates.
export function addVegetableGardenActions(THREE,{inventory,startSceneRide,harvest,reducedMotion=()=>false,cue=()=>{}}){
  const {records}=inventory,controllers=[],tapTargets=[],birds=[];
  function setup(rec,duration,pose,{begin=()=>true,finish=()=>{},save=()=>null,restore=()=>{},settle=()=>{},available=()=>true,idle=null,resetIdle=()=>{}}={}){
    const {object,target}=rec;
    let dragging=false,idleTime=0;
    const timeline=createInteractionSequence({duration,available:()=>object.visible&&!dragging});
    const c={rec,timeline,start(){
      if(!object.visible||dragging||timeline.active||!available()||begin()===false)return false;
      if(!timeline.start())return false;
      pose(timeline.time);cue(rec.kind==='flock'?'sparrow':rec.kind,object);return true;
    },update(dt){
      if(!timeline.active){
        if(idle&&object.visible&&!dragging&&!reducedMotion?.()){idleTime+=dt;idle(idleTime);}
        return;
      }
      timeline.update(dt);
      if(timeline.active)pose(timeline.time);
      else {if(object.visible)finish();settle();}
    },reset(){timeline.reset();idleTime=0;settle();resetIdle();},
    get hasIdleState(){return !!idle&&idleTime>0;},
    capture(){return {time:timeline.captureState(),data:save(),idleTime};},
    restore(state){timeline.restoreState(state?.time);idleTime=state?.idleTime??0;restore(state?.data);
      settle();resetIdle();if(idle&&idleTime>0&&object.visible)idle(idleTime);
      if(timeline.active&&object.visible)pose(timeline.time);}};
    target.enabled=()=>!timeline.active;
    target.onDragState=active=>{dragging=active;};
    controllers.push(c);
    tapTargets.push({id:'tap-'+target.id,sceneId:'vegetable-garden',object,enabled:()=>object.visible&&!timeline.active&&!dragging&&available(),onTap:()=>c.start()});
    return c;
  }
  function lockRipeOwner(rec,fruit){
    const enabled=rec.target.enabled,onDrag=rec.target.onDragState;
    rec.target.enabled=()=>enabled()&&harvest.ownerMovable(fruit);
    rec.target.onDragState=active=>{onDrag(active);harvest.setOwnerDragging(rec.object,active);};
  }
  function registerFruit(rec,name,landingAngle=0){
    return harvest.register({id:rec.target.id+'-0',type:rec.kind==='tree'?rec.object.userData.fruitType:rec.kind,manualRelease:true,
      source:rec.object.getObjectByName(name),owner:rec.object,landingAngle});
  }
  function fruitAction(rec,name,shakePrefix,landingAngle=0){
    const root=rec.object,drop=registerFruit(rec,name,landingAngle);
    const shake=rests(matching(root,shakePrefix).filter(o=>o!==root));
    setup(rec,2.0,t=>{
      for(const {o,r} of shake)o.rotation.z=r.z+.12*Math.sin(t*24)*pulse(t,0,1.3);
    },{available:()=>drop.state==='branch',begin:()=>!drop.watered||drop.growth<drop.duration||harvest.release(drop,.38),settle(){resetNodes(shake);}});
    lockRipeOwner(rec,drop);
  }
  for(const rec of records){
    const root=rec.object, get=n=>root.getObjectByName(n), group=n=>rests(matching(root,n));
    if(rec.kind==='plot')continue;
    if(rec.kind==='tomato'){fruitAction(rec,'Tomato fruit 1','Tomato plant');continue;}
    if(rec.kind==='eggplant'){fruitAction(rec,'Eggplant fruit 1','Eggplant plant',Math.PI/2);continue;}
    if(rec.kind==='tree'){
      const drop=registerFruit(rec,'Orchard fruit');
      const crown=group('Apple tree crown');
      setup(rec,1.4,t=>{for(const {o,r} of crown)o.rotation.z=r.z+.10*Math.sin(t*22)*pulse(t,0,1.4);},
        {available:()=>drop.state==='branch'&&drop.watered&&drop.growth>=drop.duration,begin:()=>harvest.release(drop,.38),settle:()=>resetNodes(crown)});
      lockRipeOwner(rec,drop);
      continue;
    }
    if(rec.kind==='corn'){fruitAction(rec,'Corn ear','Corn plant',Math.PI/2);continue;}
    if(rec.kind==='greenhouse'){
      const door=get('Greenhouse door hinge');
      const eyeLocal=new THREE.Vector3(),lookLocal=new THREE.Vector3();
      const duration=8.5;
      setup(rec,duration,t=>{door.rotation.y=-1.45*smooth(t/.65)*smooth((duration-t)/.65);},
        {begin(){return startSceneRide?.({duration:7.8,transition:2.0,sample(eye,look,{time}){
          if(!root.visible)return false;
          const k=smooth((time-1.8)/2.5)*smooth((7.8-time)/2.0);
          eyeLocal.set(0,1.04,2.50-1.05*k);lookLocal.set(.45*Math.sin(time*1.35),.63,-.65);
          root.updateWorldMatrix(true,false);eye.copy(root.localToWorld(eyeLocal));look.copy(root.localToWorld(lookLocal));return true;
        }})!==false;},settle(){door.rotation.y=0;}});
    }else if(rec.kind==='pumpkin'){
      fruitAction(rec,'Pumpkin fruit','Pumpkin plant');
    }else if(rec.kind==='flowers'){
      const flowers=group('Flower bloom pivot'),butterfly=get('Flower butterfly'),wing=group('Butterfly wing'),base=butterfly.position.clone();
      setup(rec,3.5,t=>{
        const k=pulse(t,0,3.5),a=t/3.5*tau;
        for(const {o,s} of flowers)o.scale.copy(s).multiplyScalar(1+.3*k);
        butterfly.position.set(base.x+.76*Math.sin(a)*k,base.y+.78*k,base.z+.65*(1-Math.cos(a))*k);
        butterfly.rotation.y=a;
        for(const {o,r} of wing)o.rotation.z=r.z+Math.sign(o.position.x||r.z)*.85*Math.sin(t*30);
      },{settle(){resetNodes(flowers);resetNodes(wing);butterfly.position.copy(base);butterfly.rotation.y=0;}});
    }else if(rec.kind==='scarecrow'){
      const arms=group('Scarecrow arm'),body=group('Scarecrow torso pivot');
      setup(rec,2.7,t=>{
        for(const {o,r} of arms)o.rotation.z=r.z+.55*Math.sin(t*11)*pulse(t,0,2.7);
        body[0].o.rotation.y=.16*Math.sin(t*8)*pulse(t,0,2.7);
      },{begin(){for(const bird of birds)bird.start();return true;},settle(){resetNodes(arms);resetNodes(body);}});
    }else if(rec.kind==='well'){
      const crank=get('Well crank'),bucket=get('Well bucket'),rope=get('Well rope');
      const base=bucket.position.y,ropeBase=rope.scale.y,water=get('Well bucket water');
      setup(rec,4,t=>{
        const k=smooth(t/1.35)*smooth((4-t)/1.45);
        bucket.position.y=base-.48*k;rope.scale.y=ropeBase+(base-bucket.position.y)/.21;
        crank.rotation.x=k*tau*1.5;water.visible=t>=2.25;
      },{settle(){crank.rotation.x=0;bucket.position.y=base;rope.scale.y=ropeBase;water.visible=false;}});
    }else if(rec.kind==='snail'){
      const rest=rests(rec.result),bodies=group('Snail retractable body');
      // A slow out-and-back idle walk. Pause the path at its exact current
      // position while both snails retract into their shells.
      function patrol(t){
        for(let i=0;i<rest.length;i++){
          const {o,p}=rest[i],phase=t/14*tau,side=i?1:-1;
          o.position.x=p.x+side*.42*Math.sin(phase);
          o.rotation.y=side*(Math.cos(phase)>=0?1:-1)*Math.PI/2;
        }
      }
      setup(rec,4,t=>{
        const k=smooth(t/.45)*smooth((4-t)/.65);
        for(const {o,p,s} of bodies){o.scale.copy(s).multiplyScalar(1-.94*k);o.position.y=p.y+.25*k;o.position.z=p.z-.07*k;o.visible=k<.98;}
      },{idle:patrol,settle:()=>resetNodes(bodies),resetIdle:()=>resetNodes(rest)});
    }else if(rec.kind==='flock'){
      const rest=rests(rec.result),wings=rec.result.map(b=>rests(matching(b,'Sparrow wing')));
      const heads=rec.result.map(b=>rests(matching(b,'Sparrow head'))[0]);
      function idlePose(t){
        for(let i=0;i<rest.length;i++){
          const {o,r}=rest[i],phase=t*(.85+i*.12)+i*1.8;
          o.rotation.y=r.y+.25*Math.sin(phase);
          const {o:h,r:hr}=heads[i];h.rotation.y=hr.y+.35*Math.sin(phase*1.4);
          h.rotation.x=hr.x+.48*Math.pow(Math.max(0,Math.sin(phase*2.2)),8);
          const flutter=Math.pow(Math.max(0,Math.sin(phase*.8)),18);
          for(const {o:w,r:wr} of wings[i])w.rotation.z=wr.z+Math.sign(w.position.x)*.20*flutter*Math.sin(t*20+i);
        }
      }
      // Each bird launches, turns and comes home on a different flight path.
      birds.push(setup(rec,6.8,t=>{
        for(let i=0;i<rest.length;i++){
          const {o,p,r}=rest[i],u=clamp((t-i*.23)/(6.15-i*.18));
          const arc=Math.sin(Math.PI*u),a=[-1.35,.95,2.85][i];
          const reach=[4.7,5.3,4.2][i],h=[7.0,8.4,7.7][i];
          o.position.set(p.x+Math.sin(a)*reach*arc,p.y+h*arc,p.z+Math.cos(a)*reach*arc);
          o.rotation.y=r.y+(u<.5?a:a+Math.PI)*smooth(arc*5);
          for(const {o:w,r:wr} of wings[i]){
            const spread=smooth(arc*5);
            w.rotation.y=wr.y*(1-spread);
            w.rotation.z=wr.z*(1-spread)+Math.sign(w.position.x)*1.15*Math.sin(t*(14+i*2)+i)*spread;
          }
        }
      },{idle:idlePose,begin(){resetNodes(heads);return true;},settle(){resetNodes(rest);resetNodes(heads);for(const w of wings)resetNodes(w);}}));
    }
  }
  // Third-person viewpoint above and behind the farmer. The existing
  // ride controller handles smooth entry, exit, and cancellation.
  const farmer=inventory.farmer;
  tapTargets.push({id:'tap-vegetable-farmer',sceneId:'vegetable-garden',object:farmer,
    enabled:()=>farmer.visible&&typeof startSceneRide==='function',
    onTap:()=>startSceneRide?.({duration:14,transition:1.6,sample(eye,look){
      if(!farmer.visible)return false;
      const yaw=farmer.rotation.y;
      const x=Math.sin(yaw),z=Math.cos(yaw);
      eye.set(farmer.position.x-x*4.0,farmer.position.y+3.45,farmer.position.z-z*4.0);
      look.set(farmer.position.x+x*.95,farmer.position.y+1.05,farmer.position.z+z*.95);return true;
    }})===true});
  return {tapTargets,update(dt){for(const c of controllers)c.update(dt);},
    reset(){for(const c of controllers)c.reset();},
    captureState(){return Object.fromEntries(controllers.filter(c=>c.timeline.active||c.hasIdleState).map(c=>[c.rec.target.id,c.capture()]));},
    restoreState(state){for(const c of controllers)c.restore(state?.[c.rec.target.id]);}};
}
