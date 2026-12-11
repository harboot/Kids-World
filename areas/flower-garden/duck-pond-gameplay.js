import {createCarry} from '../../core/shop/carry.js';
import { createObjectAction,smoothStep,arc,interpolateYaw,smoothTurn,faceTargetYaw,actionEnvelope,wingFlap,blendPose } from '../../core/object-animation.js';
import { nearbyActors,findAttractionPosition,distanceXZ } from '../../core/object-attraction.js';
import { captureTransform,restoreTransform } from '../../core/scene-state.js';
import {createInteractionSequence,sequenceProgress} from '../../core/interaction-sequence.js';
import {createAnimalMotion,recordTrail,pointBehind} from '../../core/animal-motion.js';
import {pondPoint} from './duck-pond-terrain.js';
import { createPondNavigator } from './duck-pond-navigation.js';
import { createDuckFood } from './duck-pond-food.js';
import { pondSounds,playPondSound } from './duck-pond-audio.js';

const PANIC=2.6;
export function addDuckPondGameplay(THREE,options){
  const {scene,objects,water,arenaContains,surfacePlacement,placementSurface,ripples,round,matte,playCue,reducedMotion=()=>false,signal}=options;
  const alive=()=>!signal?.aborted,available=(a)=>alive()&&a.root.visible&&!a.dragging;
  const actors=[objects.mother,...objects.ducklings].map((model,i)=>({
    ...model,i,radius:i===0?.65:.43,reach:i===0?.84:.60,speed:i===0?1.30:1.66,
    action:createObjectAction(1.16),greetTurn:0,greetYaw:0,dragging:false,path:[],moving:false,blocked:0,reroute:0,goal:null,feeding:false,
  }));
  const mother=actors[0],ignoreDucks=actors.map(a=>a.root);
  const nav=createPondNavigator(THREE,{water,surfacePlacement,actors,arenaContains,nonBlocking:objects.dragTargets.filter(t=>t.id==='pond-koi').map(t=>t.object)});
  const food=createDuckFood(THREE,options);
  const frog=objects.frog, frogDrag=objects.dragTargets.find(t=>t.id==='pond-frog');
  const blooms=objects.lilies.map(lily=>({...lily,value:0,target:0}));
  const droplets=new THREE.InstancedMesh(round,matte(0xb2e9f4),12);
  droplets.name='Frog splash droplets';droplets.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  droplets.frustumCulled=false;droplets.visible=false;scene.add(droplets);
  const dummy=new THREE.Object3D();
  let jump=null,splash=null,elapsed=0,cruise=false,settle=0,trail=[],feedPhase='idle',feedTime=0,wait=0;

  let paddleTime=0,bloomTime=0;
  const lilyAction=createInteractionSequence({duration:4.65,available:()=>alive()&&objects.lilyGroup.visible,
    markers:[{at:3.6,run(){for(const b of blooms)b.target=0;cue(pondSounds.bloom(0),objects.lilyGroup.position);}}]});
  function cue(notes,point){playPondSound(playCue,notes,point);}
  function quack(a){cue(a.i===0?pondSounds.mother:pondSounds.duckling(a.i),a.root.position);}
  function stopActor(a){a.path=[];a.goal=null;a.moving=false;a.feeding=false;a.blocked=0;a.reroute=0;}
  function stopCruise(){cruise=false;settle=0;trail=[];actors.forEach(stopActor);}
  function pauseFood(){if(food.dropped.visible){feedPhase='waiting';wait=.8;feedTime=0;}else feedPhase='idle';}
  const motion=createAnimalMotion({nav,heightAt:()=>water.height,canMove:a=>!a.i||(!a.greetTurn&&!a.action.active),stuckSeconds:.8});
  const {turn,followRoute,chase}=motion;
  function remember(){recordTrail(trail,mother.root.position);}
  function behind(distance){return pointBehind(trail,mother.root.position,mother.root.rotation.y,distance);}
  function startCruise(){
    if(!available(mother))return false;
    if(!mother.action.active){mother.action.start();quack(mother);}
    if(cruise)return true;
    stopCruise();pauseFood();
    mother.path=nav.cruise(mother);
    if(mother.path.length){
      cruise=true;settle=0;remember();
    }
    return true;
  }
  function updateCruise(dt){
    if(!available(mother)){stopCruise();return;}
    if(mother.path.length){
      followRoute(mother,dt);remember();
      mother.reroute=Math.max(0,mother.reroute-dt);
      if(mother.path.length&&mother.blocked>.65&&mother.reroute===0){
        // Replan around lilies or siblings instead of repeatedly swimming
        // into a stale waypoint. Try successive reachable points of the loop.
        const old=mother.path;let detour=[];
        for(let i=0;i<Math.min(old.length,3);i++){
          detour=nav.route(mother,old[i],{exact:true,dynamic:true});
          if(detour.length){mother.path=[...detour,...old.slice(i+1)];break;}
        }
        if(!detour.length){
          const next=nav.route(mother,old[Math.min(2,old.length-1)],{dynamic:true});
          mother.path=next.length?[...next,...old.slice(Math.min(3,old.length))]:old.slice(1);
        }
        mother.blocked=0;mother.reroute=.9;
      }
    }else settle+=dt;
    let order=0;
    for(const a of actors.slice(1)){
      if(!available(a))continue;
      order++;chase(a,behind(1.30+1.08*(order-1)),dt);
    }
    if(settle>2.4){stopCruise();if(food.dropped.visible)wait=.15;}
  }
  function invite(){
    if(!food.dropped.visible||cruise)return;
    actors.forEach(stopActor);
    const position=food.dropped.position,reserved=[];
    const nearby=nearbyActors(actors,position,{radius:3.2,position:a=>a.root.position,eligible:available});
    const candidates=[];
    for(const a of nearby){
      const free=p=>nav.clear(a,p.x,p.z)&&reserved.every(r=>distanceXZ(p,r.point)>=a.radius+r.radius+.035);
      const chosen=findAttractionPosition(THREE,{origin:a.root.position,target:position,radius:a.reach,
        immediateReach:false,ground:()=>water.height,free,distanceSteps:[0,.12,.28],
        angles:[0,.30,-.30,.60,-.60,.90,-.90,1.25,-1.25,1.6,-1.6,2.1,-2.1,Math.PI]});
      if(!chosen)continue;
      const goal={x:chosen.to.x,z:chosen.to.z},path=nav.route(a,goal,{exact:true});
      if(!path.length)continue;
      reserved.push({point:goal,radius:a.radius});
      a.goal=goal;a.path=path;a.feeding=true;a.blocked=0;candidates.push(a);
    }
    if(candidates.length){feedPhase='approach';feedTime=0;}
    else {feedPhase='waiting';wait=.65;}
  }
  function dropFood(target,hit){
    if(!alive()||!hit?.point||![hit.point.x,hit.point.z].every(Number.isFinite))return false;
    const source=food.sourceTargets.indexOf(target);
    if(source<0&&target!==food.floatingTarget||source>=0&&!food.spawner.ready(source))return false;
    if(!food.place(hit.point,ignoreDucks))return false;
    if(source>=0)food.spawner.consume(source);
    stopCruise();feedPhase='waiting';feedTime=0;wait=0;
    ripples.emit(food.dropped.position.x,food.dropped.position.z,{radius:.48,duration:1.1,strength:.45});
    cue(pondSounds.grain,food.dropped.position);
    invite();return true;
  }
  function updateFeed(dt){
    if(!food.dropped.visible){feedPhase='idle';return;}
    if(feedPhase==='waiting'){
      wait-=dt;if(wait<=0)invite();return;
    }
    if(feedPhase==='approach'){
      feedTime+=dt;
      let arrived=0,pending=0;
      for(const a of actors){
        if(!a.feeding)continue;
        if(!available(a)){stopActor(a);continue;}
        if(distanceXZ(a.root.position,food.dropped.position)<=a.reach+.32){
          a.path=[];a.moving=false;turn(a,Math.atan2(food.dropped.position.x-a.root.position.x,food.dropped.position.z-a.root.position.z),dt);
          arrived++;continue;
        }
        const finished=followRoute(a,dt);
        if(distanceXZ(a.root.position,food.dropped.position)<=a.reach+.32){a.path=[];a.moving=false;arrived++;continue;}
        if(finished||a.blocked>1.55||feedTime>6){stopActor(a);continue;}
        pending++;
      }
      if(!pending){
        if(arrived){feedPhase='eat';feedTime=0;cue(pondSounds.eat,food.dropped.position);}
        else {actors.forEach(stopActor);feedPhase='waiting';wait=.65;}
      }
    }else if(feedPhase==='eat'){
      if(!actors.some(a=>a.feeding&&available(a))){feedPhase='waiting';wait=.5;food.dropped.scale.setScalar(1);return;}
      feedTime+=dt;
      food.dropped.scale.setScalar(Math.max(.06,1-feedTime/1.65));
      if(feedTime>=1.65){food.dropped.visible=false;food.dropped.scale.setScalar(1);feedPhase='idle';actors.forEach(stopActor);}
    }
  }

  function poseDuck(a){
    const reduced=reducedMotion(),moving=a.moving&&!a.dragging;
    const flap=a.action.active&&!a.dragging,phase=a.action.progress;
    const fear=a.panic>0&&!a.dragging?Math.min(1,a.panic/.5,(PANIC-a.panic)/.25):0;
    a.body.position.y=(reduced?0:Math.sin(elapsed*(moving?8:2.6)+a.i)*(.019+(moving?.018:0)))+fear*(reduced?.02:Math.abs(Math.sin(elapsed*13+a.i))*.11);
    const eating=feedPhase==='eat'&&a.feeding&&!a.dragging&&!a.greetTurn&&!a.action.active;
    a.head.rotation.x=eating?.34+.23*Math.sin(feedTime*13):flap?.11*Math.sin(phase*Math.PI*3):0;
    for(let i=0;i<2;i++){
      const s=i===0?-1:1;
      a.wings[i].rotation.z=flap?s*(reduced?.20:.70)*arc(phase)*wingFlap(phase,Math.PI*7):0;
      a.feet[i].rotation.x=moving&&!reduced?.36*Math.sin(elapsed*9+i*Math.PI):0;
    }
  }
  function poseDragonfly(){
    const fly=objects.dragonfly,flight=bloomTime?actionEnvelope(bloomTime,4.65,.6,.85):0;
    const angle=bloomTime*2.8;
    fly.root.position.set(-.52+(Math.cos(angle)*.9+.52)*flight,.34+flight*.87,Math.sin(angle)*.72*flight);
    fly.root.rotation.y=flight?angle+Math.PI/2:0;
    for(const w of fly.wings)w.pivot.rotation.z=wingFlap(bloomTime,30,w.s*.65,flight);
  }
  function poseBloom(b){
    const t=smoothStep(b.value);
    for(const p of b.petals)p.pivot.rotation.x=blendPose(p.closed,p.open,b.value);
    b.blossom.scale.setScalar(1+.52*t);
  }

  const frogLanding=new THREE.Vector3();
  function startFrog(){
    if(!alive()||!frog.root.visible||jump)return false;
    const origin=frog.root.position.clone(),wet=surfacePlacement.constraint('water',.42),dry=surfacePlacement.constraint('shore',.34);
    const entry=surfacePlacement.collision.resolve(frog.root,origin,{radius:.42,margin:.42,constrainPosition:wet});
    if(!entry||distanceXZ(origin,entry)>3)return false;
    const [cx,cz]=pondPoint(0,0),opposite=Math.atan2(origin.z-cz,origin.x-cx)+Math.PI;
    // Find a clear landing on the far bank and a water-only route around placed props.
    const actor={root:frog.root,radius:.42};
    for(const delta of [0,.38,-.38,.76,-.76,1.12,-1.12,1.55,-1.55]){
      const [x,z]=pondPoint(opposite+delta,1.07);
      const exit=surfacePlacement.collision.resolve(frog.root,new THREE.Vector3(x,0,z),{radius:.42,margin:.34,constrainPosition:dry});
      if(!exit||distanceXZ(origin,exit)<4)continue;
      const end=surfacePlacement.collision.resolve(frog.root,exit,{radius:.42,margin:.42,constrainPosition:wet});
      if(!end||distanceXZ(end,exit)>2.5)continue;
      frog.root.position.copy(entry);
      const route=nav.route(actor,end,{exact:true,dynamic:true});
      frog.root.position.copy(origin);
      if(!route.length)continue;
      const points=[entry.toArray(),...route.map(p=>[p.x,water.height,p.z])];
      const lengths=[0];for(let i=1;i<points.length;i++)lengths.push(lengths[i-1]+Math.hypot(points[i][0]-points[i-1][0],points[i][2]-points[i-1][2]));
      exit.y+=.015;frogLanding.copy(exit);
      jump={from:origin.toArray(),to:entry.toArray(),exit:exit.toArray(),points,lengths,swim:Math.max(1.2,lengths.at(-1)/2.7),time:0,splashed:false};
      cue(pondSounds.frog,origin);return true;
    }
    return false;
  }
  // Reserve the destination while swimming so another object cannot occupy it.
  surfacePlacement.collision.register(frog.root,.42,()=>jump?[frog.root.position,frogLanding]:[frog.root.position]);
  frogDrag.enabled=()=>!jump;
  function setSplash(x,z){
    ripples.emit(x,z,{radius:1.05,duration:1.45,strength:.8});
    ripples.emit(x,z,{radius:.55,duration:.95,strength:.55});
    splash={x,z,time:0,radius:Math.max(.08,Math.min(.67,water.signedDistance(x,z)-.035))};
    cue(pondSounds.splash,{x,y:water.height,z});
  }
  function poseSplash(dt){
    if(!splash||reducedMotion()){droplets.visible=false;return;}
    splash.time+=dt;const t=Math.min(1,splash.time/.65);
    if(t>=1){droplets.visible=false;splash=null;return;}
    for(let i=0;i<droplets.count;i++){
      const a=i*Math.PI*2/droplets.count,r=splash.radius*t*(.68+(i%3)*.16);
      const h=Math.sin(Math.PI*t)*(.35+(i%4)*.09);
      dummy.position.set(splash.x+Math.cos(a)*r,water.height+.025+h,splash.z+Math.sin(a)*r);
      dummy.scale.setScalar(.046*(1-t*.65));dummy.rotation.set(0,a,0);dummy.updateMatrix();droplets.setMatrixAt(i,dummy.matrix);
    }
    droplets.instanceMatrix.needsUpdate=true;droplets.visible=true;
  }
  function poseFrog(j,dt){
    const t=j.time,root=frog.root,reduced=reducedMotion(),swimStart=.72,exitStart=swimStart+j.swim;
    let from=j.from,to=j.to,k=0,leap=0,swimming=false;
    if(t<swimStart){k=smoothStep(t/swimStart);leap=arc(t/swimStart);}
    else if(t<exitStart){
      if(!j.splashed){j.splashed=true;setSplash(j.to[0],j.to[2]);}
      swimming=true;
      const distance=(t-swimStart)/j.swim*j.lengths.at(-1);
      let i=1;while(i<j.lengths.length-1&&j.lengths[i]<distance)i++;
      from=j.points[i-1];to=j.points[i];k=(distance-j.lengths[i-1])/Math.max(.00001,j.lengths[i]-j.lengths[i-1]);
    }else{
      if(!j.splashed){j.splashed=true;setSplash(j.to[0],j.to[2]);}
      from=j.points.at(-1);to=j.exit;
      const q=Math.min(1,(t-exitStart)/.72);k=smoothStep(q);leap=arc(q);
    }
    const y=from[1]+(to[1]-from[1])*k+(reduced?0:swimming?-.07+.035*Math.sin(t*12):leap*.7);
    root.position.set(from[0]+(to[0]-from[0])*k,y,from[2]+(to[2]-from[2])*k);
    const angle=Math.atan2(to[0]-from[0],to[2]-from[2]);
    root.rotation.y=smoothTurn(root.rotation.y,angle,dt,15);
    const stroke=swimming?Math.sin(t*12)*.55:leap;
    for(let i=0;i<2;i++){frog.hindLegs[i].rotation.x=-stroke*.7;frog.frontLegs[i].rotation.x=stroke*.45;}
    frog.body.rotation.x=-leap*.14;
  }
  function resetFrogPose(){frog.body.rotation.x=0;for(const limb of [...frog.hindLegs,...frog.frontLegs])limb.rotation.x=0;}
  function finishFrog(){frog.root.position.fromArray(jump.exit);jump=null;resetFrogPose();}
  const tapFrog=startFrog;
  function onActorDrag(a,active){
    a.dragging=active;
    if(active){
      if(a===mother&&cruise)stopCruise();else stopActor(a);
      a.action.reset();a.greetTurn=0;a.moving=false;poseDuck(a);
      if(food.dropped.visible){actors.forEach(stopActor);feedPhase='waiting';wait=.4;}
    }
  }
  for(const a of actors){
    const target=objects.dragTargets.find(t=>t.object===a.root);
    target.onDragState=active=>onActorDrag(a,active);
    // Re-routing is done after a drop if the actor was following food.
    const place=target.place;
    target.place=point=>{const accepted=place(point);if(accepted&&food.dropped.visible&&!cruise){feedPhase='waiting';wait=.12;}return accepted;};
  }
  for(const root of [objects.lilyGroup,...objects.dragTargets.filter(t=>t.id==='pond-boat'||t.id==='pond-koi').map(t=>t.object)]){
    const target=objects.dragTargets.find(t=>t.object===root),place=target.place;
    target.place=point=>{
      const accepted=place(point);
      if(accepted&&cruise){
        mother.path=nav.cruise(mother);mother.blocked=0;mother.reroute=0;settle=0;
      }
      return accepted;
    };
  }
  // Dragging the existing food cancels the current feeding approach. The
  // accepted drop re-invites; a canceled drag retries at the original spot.
  food.floatingTarget.onDragState=active=>{
    if(active){stopCruise();feedPhase='waiting';wait=Infinity;}
    else {feedPhase='waiting';wait=.15;}
  };
  poseDragonfly();
  // Bridge earthquake: ducks in range flap, hop and quack; the mother swims off with her ducklings; a nearby frog leaps away.
  function scare(center,radius){
    let any=false;
    for(const a of actors){
      if(!available(a)||distanceXZ(a.root.position,center)>radius)continue;
      a.panic=PANIC;any=true;
      if(!a.action.active)a.action.start();
      quack(a);
    }
    if(any&&available(mother)&&mother.panic>0)startCruise();
    if(frog.root.visible&&distanceXZ(frog.root.position,center)<radius)startFrog();
  }
  // Tapping the grain bowl scatters food on the water in front of the mother duck; ducks swim over to eat it.
  const foodSpots=[[0,1.5],[1.5,0],[-1.5,0],[0,-1.5],[1.3,1.3],[-1.3,1.3],[2.4,0],[-2.4,0]];
  const foodCarry=createCarry(THREE,scene,{reducedMotion,seconds:.9});
  let foodFlying=false;
  function tapFood(){
    const source=food.sourceTargets[0];
    if(!alive()||food.dropped.visible||foodFlying||!food.spawner.ready(0))return false;
    const base=mother.root.position,flyer=food.sources[0].clone(true),from=food.sources[0].getWorldPosition(new THREE.Vector3());
    flyer.scale.copy(food.sources[0].getWorldScale(new THREE.Vector3()));
    const aim=new THREE.Vector3(base.x,water.height+.03,base.z+1.5);
    foodFlying=true;
    foodCarry.fly(flyer,from,out=>out.copy(aim),()=>{
      foodFlying=false;
      for(const [dx,dz] of foodSpots)if(dropFood(source,{point:new THREE.Vector3(base.x+dx,0,base.z+dz)}))return;
    },{arc:1});
    return true;
  }
  const foodTaps=food.sources.map((object,i)=>({id:'tap-pond-food-'+i,sceneId:'duck-pond',object:food.tray,silent:true,enabled:()=>!food.dropped.visible&&!foodFlying&&food.spawner.ready(i),onTap:tapFood}));
  return {
    tapTargets:[
      ...actors.map(a=>({id:a.i===0?'tap-pond-mother-duck':'tap-pond-duckling-'+a.i,sceneId:'duck-pond',object:a.root,silent:true,onTap(){
        if(!available(a))return false;
        if(a.i===0)return startCruise();
        if(a.greetTurn||a.action.active)return false;
        a.greetTurn=.36;a.greetYaw=a.root.rotation.y;a.moving=false;return true;
      }})),
      {id:'tap-pond-frog',sceneId:'duck-pond',object:frog.root,silent:true,onTap:tapFrog},
      ...foodTaps,
      {id:'tap-pond-lily-1',sceneId:'duck-pond',object:objects.lilyGroup,silent:true,onTap(){
        if(!alive()||!objects.lilyGroup.visible)return false;
        if(!lilyAction.start())return false;
        bloomTime=lilyAction.time;for(const b of blooms)b.target=1;
        cue(pondSounds.bloom(1),objects.lilyGroup.position);return true;
      }},
    ],
    dragTargets:[],dropZones:[],scare,
    update(dt){
      if(!alive()||!Number.isFinite(dt)||dt<=0)return;
      foodCarry.update(dt);
      // Bound movement substeps so a long frame cannot skip a narrow obstacle.
      dt=Math.min(dt,5);
      const steps=Math.max(1,Math.ceil(dt/.055)),step=dt/steps;
      for(let i=0;i<steps;i++){
        elapsed+=step;
        if(cruise)updateCruise(step);else updateFeed(step);
        if(jump){jump.time+=step;poseFrog(jump,step);if(jump.time>=1.44+jump.swim)finishFrog();}
      }
      // One gentle wake/paddle effect, shared by the lead duck and bounded by
      // the existing ripple pool. Never emits from an invisible inventory root.
      paddleTime=Math.max(0,paddleTime-dt);
      if(paddleTime===0&&available(mother)&&mother.moving){
        paddleTime=1.25;
        const p=mother.root.position;
        ripples.emit(p.x,p.z,{radius:.44,duration:1.05,strength:.27});
        cue(pondSounds.paddle,p);
      }
      for(const a of actors){
        if(a.panic>0)a.panic=Math.max(0,a.panic-dt);
        if(a.greetTurn>0){
          a.greetTurn=Math.max(0,a.greetTurn-dt);
          const p=a.root.position,yaw=faceTargetYaw(p,{x:0,z:9.5});
          a.root.rotation.y=interpolateYaw(a.greetYaw,yaw,smoothStep(sequenceProgress(.36-a.greetTurn,0,.36)));
          if(!a.greetTurn){a.action.start();quack(a);}
        }else a.action.update(dt);
        if(a.root.visible)poseDuck(a);
      }
      lilyAction.update(dt);bloomTime=lilyAction.time;
      if(!bloomTime)for(const b of blooms)b.target=0;
      for(const b of blooms){const direction=Math.sign(b.target-b.value);b.value+=direction*Math.min(Math.abs(b.target-b.value),dt/(reducedMotion()?.32:.95));poseBloom(b);}
      poseDragonfly();
      poseSplash(dt);
    },
    captureState(){
      return {elapsed,cruise,settle,paddleTime,bloomTime,trail:trail.map(p=>({...p})),feedPhase,feedTime,wait:Number.isFinite(wait)?wait:.15,
        food:captureTransform(food.dropped),spawner:food.spawner.snapshot(),jump:jump?structuredClone(jump):null,
        actors:actors.map(a=>({path:a.path.map(p=>({...p})),goal:a.goal?{...a.goal}:null,feeding:a.feeding,moving:a.moving,
          blocked:a.blocked,reroute:a.reroute,greetTurn:a.greetTurn,greetYaw:a.greetYaw,panic:a.panic||0,action:a.action.remaining})),blooms:blooms.map(b=>({value:b.value,target:b.target}))};
    },
    restoreState(state){
      ({elapsed,cruise,settle,trail,feedPhase,feedTime,wait,jump}=state);
      paddleTime=state.paddleTime??0;lilyAction.restoreState(state.bloomTime);bloomTime=lilyAction.time;
      restoreTransform(food.dropped,state.food);food.spawner.restore(state.spawner);
      actors.forEach((a,i)=>{const {action,...fields}=state.actors[i];Object.assign(a,fields);a.dragging=false;a.action.restore(action);poseDuck(a);});
      blooms.forEach((b,i)=>{Object.assign(b,state.blooms[i]);poseBloom(b);});poseDragonfly();
      if(jump)frogLanding.fromArray(jump.exit);else resetFrogPose();
      splash=null;droplets.visible=false;
    },
    reset(){
      foodCarry.clear();foodFlying=false;
      stopCruise();feedPhase='idle';feedTime=wait=elapsed=paddleTime=bloomTime=0;lilyAction.reset();food.reset();
      for(const a of actors){a.action.reset();a.greetTurn=0;a.panic=0;a.dragging=false;poseDuck(a);}
      jump=null;splash=null;droplets.visible=false;resetFrogPose();
      for(const b of blooms){b.value=b.target=0;poseBloom(b);}
      poseDragonfly();
    },
  };
}
