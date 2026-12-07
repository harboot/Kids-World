import {createInteractionSequence,sequenceProgress} from '../../core/interaction-sequence.js';
import {addGroup} from '../../core/geometry.js';
import {createNpcWalk} from '../../core/humanoid/walk.js';

const tau=2*Math.PI, clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
const pulse=(t,start,end)=>Math.sin(Math.PI*sequenceProgress(t,start,end-start));
const matching=(root,name)=>{const out=[];root.traverse(o=>{if(o.name.startsWith(name))out.push(o);});return out;};
const rests=nodes=>nodes.map(o=>({o,p:o.position.clone(),r:o.rotation.clone(),s:o.scale.clone(),v:o.visible}));
const resetNodes=nodes=>{for(const {o,p,r,s,v} of nodes){o.position.copy(p);o.rotation.copy(r);o.scale.copy(s);o.visible=v;}};
const cropKinds=new Set(['tomato','corn','pumpkin','cabbage','eggplant']);

// Scene-local, repeatable actions; only active visible roots receive frame updates.
export function addVegetableGardenActions(THREE,{inventory,mesh,matte,round,ground,startSceneRide}){
  const {records,placement,models}=inventory,controllers=[],tapTargets=[],birds=[];
  const scratch=new THREE.Vector3(),sample=new THREE.Vector3(),world=new THREE.Vector3(),rotation=new THREE.Quaternion(),scale=new THREE.Vector3();
  const free=(rec,p)=>placement.free(rec.object,p,rec.shape);
  function valid(rec,p){sample.copy(p);rec.constrain(sample);return Math.hypot(sample.x-p.x,sample.z-p.z)<.015&&free(rec,p);}
  function clearLine(rec,a,b){
    const count=Math.max(1,Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)/.15));
    for(let k=1;k<=count;k++){scratch.lerpVectors(a,b,k/count);if(!valid(rec,scratch))return false;}
    return true;
  }
  function cropGoal(rec,maxDistance){
    const origin=rec.object.position;
    const crops=records.filter(r=>cropKinds.has(r.kind)&&r.object.visible).sort((a,b)=>a.object.position.distanceToSquared(origin)-b.object.position.distanceToSquared(origin));
    for(const crop of crops){
      const center=crop.object.position,angle=Math.atan2(origin.x-center.x,origin.z-center.z);
      for(let k=0;k<12;k++){
        const a=angle+(k%2?1:-1)*Math.ceil(k/2)*tau/12;
        const goal=new THREE.Vector3(center.x+Math.sin(a)*1.43,0,center.z+Math.cos(a)*1.43);
        goal.y=ground(goal.x,goal.z);
        if(goal.distanceTo(origin)<=maxDistance&&clearLine(rec,origin,goal))return goal;
      }
    }
    return origin.clone();
  }
  function setup(rec,duration,pose,{begin=()=>true,finish=()=>{},save=()=>null,restore=()=>{},settle=()=>{}}={}){
    const {object,target}=rec;
    let dragging=false;
    const timeline=createInteractionSequence({duration,available:()=>object.visible&&!dragging});
    const c={rec,timeline,start(){
      if(!object.visible||dragging||timeline.active||begin()===false)return false;
      if(!timeline.start())return false;
      pose(timeline.time);return true;
    },update(dt){
      if(!timeline.active)return;
      timeline.update(dt);
      if(timeline.active)pose(timeline.time);
      else {if(object.visible)finish();settle();}
    },reset(){timeline.reset();settle();},capture(){return {time:timeline.captureState(),data:save()};},
    restore(state){timeline.restoreState(state?.time);restore(state?.data);if(timeline.active&&object.visible)pose(timeline.time);else settle();}};
    target.enabled=()=>!timeline.active;
    target.onDragState=active=>{dragging=active;};
    controllers.push(c);
    tapTargets.push({id:'tap-'+target.id,sceneId:'vegetable-garden',object,enabled:()=>object.visible&&!timeline.active&&!dragging,onTap:()=>c.start()});
    return c;
  }
  function fruitAction(rec,prefix,shakePrefix,dropHeight){
    const root=rec.object,fruits=rests(matching(root,prefix).filter(o=>prefix!=='Tomato fruit'||o.name!=='Tomato fruit 3'));
    const shake=rests(matching(root,shakePrefix));
    root.updateWorldMatrix(true,true);
    const drops=fruits.map(({o},i)=>{
      const clone=o.clone(true);
      clone.name='Falling '+o.name;root.add(clone);
      o.matrixWorld.decompose(world,rotation,scale);
      root.worldToLocal(world);clone.position.copy(world);clone.scale.copy(scale);
      clone.visible=false;
      return {clone,origin:clone.position.clone(),angle:i*2.399963,delay:.35+i*.085};
    });
    function settle(){resetNodes(shake);resetNodes(fruits);for(const d of drops){d.clone.visible=false;d.clone.position.copy(d.origin);d.clone.rotation.set(0,0,0);}}
    setup(rec,4.5,t=>{
      for(const {o,r} of shake)o.rotation.z=r.z+.12*Math.sin(t*24)*pulse(t,0,1.3);
      for(let i=0;i<drops.length;i++){
        const {clone,origin,angle,delay}=drops[i],f=fruits[i].o;
        const fallen=t>=delay&&t<3.75;
        f.visible=!fallen;clone.visible=fallen;
        if(!fallen)continue;
        const k=clamp((t-delay)/.68);
        clone.position.set(origin.x+Math.sin(angle)*.34*k,dropHeight+(origin.y-dropHeight)*(1-k*k)+.13*Math.abs(Math.sin(k*Math.PI*2))*(1-k),origin.z+Math.cos(angle)*.34*k);
        clone.rotation.z=k*1.4;
      }
    },{settle});
  }
  for(const rec of records){
    const root=rec.object, get=n=>root.getObjectByName(n), group=n=>rests(matching(root,n));
    if(rec.kind==='basket')continue;
    if(rec.kind==='tomato'){fruitAction(rec,'Tomato fruit','Tomato plant',.17);continue;}
    if(rec.kind==='eggplant'){fruitAction(rec,'Eggplant fruit','Eggplant plant',.25);continue;}
    if(rec.kind==='tree'){fruitAction(rec,'Apple fruit','Apple tree crown',.15);continue;}
    if(rec.kind==='greenhouse'){
      const door=get('Greenhouse door hinge');
      const eyeLocal=new THREE.Vector3(),lookLocal=new THREE.Vector3();
      const duration=5.5;
      setup(rec,duration,t=>{door.rotation.y=-1.45*smooth(t/.65)*smooth((duration-t)/.65);},
        {begin(){return startSceneRide?.({duration:4.8,transition:.85,sample(eye,look,{time}){
          if(!root.visible)return false;
          const k=smooth((time-.65)/1.7)*smooth((4.8-time)/1.35);
          eyeLocal.set(0,1.04,2.25-2.05*k);lookLocal.set(.45*Math.sin(time*1.35),.63,-.65);
          root.updateWorldMatrix(true,false);eye.copy(root.localToWorld(eyeLocal));look.copy(root.localToWorld(lookLocal));return true;
        }})!==false;},settle(){door.rotation.y=0;}});
    }else if(rec.kind==='corn'){
      const plants=group('Corn plant'),kernels=[];
      for(let i=0;i<12;i++){
        const p=mesh(round,matte(i%3===0?0xffd76c:0xfff3c9),0,.9,0,.065,.06,.065,root);
        p.name='Popping corn kernel';p.visible=false;kernels.push(p);
      }
      setup(rec,2.8,t=>{
        for(const {o,r} of plants)o.rotation.z=r.z+.24*Math.sin(t*13)*pulse(t,0,2);
        for(let i=0;i<kernels.length;i++){
          const p=kernels[i],k=(t-.35-i*.065)/1.15;
          p.visible=k>0&&k<1;
          if(p.visible){const a=i*2.399963;p.position.set((i%3-1)*.48+Math.cos(a)*k*.78,.9+1.15*Math.sin(Math.PI*k)-.8*k,Math.sin(a)*k*.78);p.rotation.set(k*4,k*7,0);}
        }
      },{settle(){resetNodes(plants);for(const p of kernels){p.visible=false;p.position.set(0,.9,0);}}});
    }else if(rec.kind==='pumpkin'){
      const fruit=group('Pumpkin fruit');
      setup(rec,3.4,t=>{fruit.forEach(({o,s},i)=>o.scale.copy(s).multiplyScalar(1+.46*pulse(t,i*.65,i*.65+1.75)));},{settle:()=>resetNodes(fruit)});
    }else if(rec.kind==='cabbage'){
      const leaves=group('Cabbage leaf pivot'),worms=group('Hidden cabbage caterpillar');
      setup(rec,4,t=>{
        const open=smooth(t/.75)*smooth((4-t)/.65);
        for(const {o,r} of leaves)o.rotation.x=r.x+.95*open;
        for(const {o,p} of worms){o.visible=open>.7;o.position.y=p.y+.07*open;o.rotation.y=Math.sin(t*8)*.42;o.scale.y=1+.12*Math.sin(t*12);}
      },{settle(){resetNodes(leaves);resetNodes(worms);}});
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
      const body=group('Snail retractable body');
      setup(rec,2.6,t=>{const k=smooth(t/.42)*smooth((2.6-t)/.75);for(const {o,p,s} of body){o.scale.copy(s).multiplyScalar(1-.82*k);o.position.z=p.z-.10*k;}},{settle:()=>resetNodes(body)});
    }else if(rec.kind==='sparrow'){
      const wing=group('Sparrow wing'),origin=new THREE.Vector3();let yaw=0;
      birds.push(setup(rec,4.8,t=>{
        const a=t/4.8*tau,k=pulse(t,0,4.8);
        root.position.set(origin.x+Math.sin(a)*1.25*k,origin.y,origin.z+(1-Math.cos(a))*.62*k);
        rec.constrain(root.position);root.position.y+=1.75*k;
        root.rotation.y=yaw+a;
        for(const {o,r} of wing)o.rotation.z=r.z+Math.sign(o.position.x)*.9*Math.sin(t*26)*smooth(k*4);
      },{begin(){origin.copy(root.position);yaw=root.rotation.y;return true;},
        finish(){root.position.copy(origin);root.rotation.y=yaw;},settle:()=>resetNodes(wing),
        save:()=>({origin:origin.toArray(),yaw}),restore:s=>{if(s){origin.fromArray(s.origin);yaw=s.yaw;}}}));
    }else if(['rabbit','cart','farmer'].includes(rec.kind)){
      const origin=new THREE.Vector3(),goal=new THREE.Vector3(),next=new THREE.Vector3();let yaw=0,blocked=false;
      const isCart=rec.kind==='cart',isFarmer=rec.kind==='farmer',duration=isCart?3.2:isFarmer?5.5:3.2;
      const wheels=group('Cart wheel'),head=group('Rabbit head'),body=group('Rabbit body');
      const joints=isFarmer?rec.result.joints:null;
      const arm=isFarmer?joints.get('rightShoulder'):null,elbow=isFarmer?joints.get('rightElbow'):null;
      const limbs=isFarmer?rests([arm,elbow]):[],walkCycle=isFarmer?createNpcWalk(rec.result):null;
      const previous=new THREE.Vector3(),spout=new THREE.Vector3();let lastT=0;
      let can=null,droplets=[];
      if(isFarmer){
        can=addGroup(THREE,rec.result.sockets.get('rightHand'),'Farmer watering can',.08,-.16,.04);models.wateringCan(can);can.scale.setScalar(.40);can.rotation.y=-Math.PI/2;can.visible=false;
        for(let i=0;i<6;i++){const p=mesh(round,matte(0x77cce6),.6,.55,.5,.035,.05,.035,root);p.visible=false;p.name='Farmer water droplet';droplets.push(p);}
      }
      function move(k){
        if(blocked)return;
        next.lerpVectors(origin,goal,k);next.y=ground(next.x,next.z);
        if(clearLine(rec,root.position,next))root.position.copy(next);else blocked=true;
      }
      function settle(){walkCycle?.reset();lastT=0;resetNodes(wheels);resetNodes(head);resetNodes(body);resetNodes(limbs);if(can){can.visible=false;for(const p of droplets)p.visible=false;}}
      setup(rec,duration,t=>{
        if(isCart){
          const k=Math.sin(Math.PI*t/duration);move(k);
          for(const {o,r} of wheels)o.rotation.x=r.x+(root.position.z-origin.z)/.32;
        }else if(isFarmer){
          previous.copy(root.position);const walk=smooth((t-1.15)/1.65);move(walk);
          walkCycle.update(root.position.distanceTo(previous),Math.max(0,t-lastT),{still:t>=2.8||t<1.15});lastT=t;
          if(t<1.15){arm.rotation.z=limbs[0].r.z-2.2*pulse(t,0,1.15);elbow.rotation.x=limbs[1].r.x-.55*Math.sin(t*19);}
          
          const watering=t>=2.8&&t<5.15;can.visible=watering;can.rotation.z=-.38;
          if(watering){arm.rotation.x=limbs[0].r.x-.65;elbow.rotation.x=limbs[1].r.x-.6;
            can.updateWorldMatrix(true,false);spout.set(.62,.56,0);root.worldToLocal(can.localToWorld(spout));}
          for(let i=0;i<droplets.length;i++){const p=droplets[i],k=((t*2+i/droplets.length)%1+1)%1;p.visible=watering;if(watering)p.position.set(spout.x,spout.y*(1-k*k),spout.z+.55*k);}
        }else{
          move(smooth(t/2.45));
          const hop=Math.abs(Math.sin(t*7.3))*.28*pulse(t,0,2.75);
          for(const {o,p} of body)o.position.y=p.y+hop;
          for(const {o,r} of head)o.rotation.x=r.x+.2*Math.sin(t*10)*pulse(t,0,3.2);
        }
      },{begin(){
        origin.copy(root.position);yaw=root.rotation.y;blocked=false;
        if(isCart){
          goal.copy(origin);for(const sign of [1,-1]){const candidate=origin.clone();candidate.z+=sign*1.05;candidate.y=ground(candidate.x,candidate.z);if(clearLine(rec,origin,candidate)){goal.copy(candidate);break;}}
        }else{
          goal.copy(cropGoal(rec,isFarmer?3.2:4.5));
          if(goal.distanceTo(origin)>.06)root.rotation.y=Math.atan2(goal.x-origin.x,goal.z-origin.z);
        }
        return true;
      },finish(){if(isCart)move(0);else move(1);},settle,
        save:()=>({origin:origin.toArray(),goal:goal.toArray(),yaw,blocked}),
        restore:s=>{if(s){origin.fromArray(s.origin);goal.fromArray(s.goal);yaw=s.yaw;blocked=s.blocked;}}});
    }
  }
  return {tapTargets,update(dt){for(const c of controllers)if(c.timeline.active)c.update(dt);},
    reset(){for(const c of controllers)c.reset();},
    captureState(){return Object.fromEntries(controllers.filter(c=>c.timeline.active).map(c=>[c.rec.target.id,c.capture()]));},
    restoreState(state){for(const c of controllers)c.restore(state?.[c.rec.target.id]);}};
}
