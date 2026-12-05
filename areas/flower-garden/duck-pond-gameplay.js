import { createObjectAction,smoothStep } from '../../core/object-animation.js';
import { nearbyActors,findAttractionPosition,distanceXZ } from '../../core/object-attraction.js';
import { captureTransform,restoreTransform } from '../../core/scene-state.js';
import { createPondNavigator } from './duck-pond-navigation.js';
import { createDuckFood } from './duck-pond-food.js';
import { pondSounds,playPondSound } from './duck-pond-audio.js';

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
  function cue(notes,point){playPondSound(playCue,notes,point);}
  function quack(a){cue(a.i===0?pondSounds.mother:pondSounds.duckling(a.i),a.root.position);}
  function stopActor(a){a.path=[];a.goal=null;a.moving=false;a.feeding=false;a.blocked=0;a.reroute=0;}
  function stopCruise(){cruise=false;settle=0;trail=[];actors.forEach(stopActor);}
  function pauseFood(){if(food.dropped.visible){feedPhase='waiting';wait=.8;feedTime=0;}else feedPhase='idle';}
  function turn(a,angle,dt){
    if(a.i&&(a.greetTurn>0||a.action.active))return;
    const yaw=a.root.rotation.y,d=Math.atan2(Math.sin(angle-yaw),Math.cos(angle-yaw));
    a.root.rotation.y=yaw+d*Math.min(1,dt*9);
  }
  function move(a,goal,dt){
    if(a.i&&(a.greetTurn>0||a.action.active)){a.moving=false;return false;}
    const p=a.root.position,dx=goal.x-p.x,dz=goal.z-p.z,d=Math.hypot(dx,dz);
    if(d<.075){a.moving=false;return true;}
    const stride=Math.min(d,a.speed*dt),angle=Math.atan2(dx,dz);
    // Small angular alternatives help a duck pass siblings without overlap.
    for(const offset of [0,.42,-.42,.85,-.85,1.27,-1.27]){
      const dir=angle+offset,x=p.x+Math.sin(dir)*stride,z=p.z+Math.cos(dir)*stride;
      if(!nav.line(a,p,{x,z},true))continue;
      const nextDistance=Math.hypot(x-goal.x,z-goal.z);
      p.set(x,water.height,z);turn(a,dir,dt);a.moving=true;
      // Sideways shuffling near the same obstacle also counts as stalled.
      a.blocked=d-nextDistance<stride*.45?a.blocked+dt:Math.max(0,a.blocked-dt*2);
      return distanceXZ(p,goal)<.075;
    }
    a.moving=false;a.blocked+=dt;turn(a,angle,dt);return false;
  }
  function followRoute(a,dt){
    if(!a.path.length){a.moving=false;return true;}
    if(move(a,a.path[0],dt))a.path.shift();
    return a.path.length===0;
  }
  function remember(){
    const p=mother.root.position,last=trail.at(-1);
    if(!last||distanceXZ(last,p)>.125){trail.push({x:p.x,z:p.z});if(trail.length>220)trail.shift();}
  }
  function behind(distance){
    let next=mother.root.position;
    for(let i=trail.length-1;i>=0;i--){
      const p=trail[i],d=distanceXZ(p,next);
      if(d>=distance&&d>0){const t=distance/d;return {x:next.x+(p.x-next.x)*t,z:next.z+(p.z-next.z)*t};}
      distance-=d;next=p;
    }
    const yaw=mother.root.rotation.y;
    return {x:next.x-Math.sin(yaw)*distance,z:next.z-Math.cos(yaw)*distance};
  }
  function chase(a,goal,dt){
    if(a.greetTurn>0||a.action.active){a.moving=false;return;}
    if(distanceXZ(a.root.position,goal)<.23){a.path=[];a.moving=false;return;}
    a.reroute=Math.max(0,a.reroute-dt);
    if(a.blocked<.4&&nav.line(a,a.root.position,goal)){
      a.path=[];move(a,goal,dt);return;
    }
    if(a.reroute===0||a.path.length===0){
      if(a.reroute===0){a.path=nav.route(a,goal,{dynamic:true});a.reroute=.8;}
    }
    followRoute(a,dt);
  }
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
    a.body.position.y=reduced?0:Math.sin(elapsed*(moving?8:2.6)+a.i)*(.019+(moving?.018:0));
    const eating=feedPhase==='eat'&&a.feeding&&!a.dragging&&!a.greetTurn&&!a.action.active;
    a.head.rotation.x=eating?.34+.23*Math.sin(feedTime*13):flap?.11*Math.sin(phase*Math.PI*3):0;
    for(let i=0;i<2;i++){
      const s=i===0?-1:1;
      a.wings[i].rotation.z=flap?s*(reduced?.20:.70)*Math.sin(phase*Math.PI)*Math.sin(phase*Math.PI*7):0;
      a.feet[i].rotation.x=moving&&!reduced?.36*Math.sin(elapsed*9+i*Math.PI):0;
    }
  }
  function poseDragonfly(){
    const fly=objects.dragonfly,flight=bloomTime?Math.max(0,Math.min(1,bloomTime/.6,(4.65-bloomTime)/.85)):0;
    const angle=bloomTime*2.8;
    fly.root.position.set(-.52+(Math.cos(angle)*.9+.52)*flight,.34+flight*.87,Math.sin(angle)*.72*flight);
    fly.root.rotation.y=flight?angle+Math.PI/2:0;
    for(const w of fly.wings)w.pivot.rotation.z=flight*w.s*.65*Math.sin(bloomTime*30);
  }
  function poseBloom(b){
    const t=smoothStep(b.value);
    for(const p of b.petals)p.pivot.rotation.x=p.closed+(p.open-p.closed)*t;
    b.blossom.scale.setScalar(1+.52*t);
  }

  function startFrog(){
    if(!alive()||!frog.root.visible||jump)return false;
    const origin=frog.root.position,constrain=surfacePlacement.constraint('water',.36);
    const p=surfacePlacement.collision.resolve(frog.root,origin,{radius:.42,margin:.36,constrainPosition:constrain});
    if(!p||distanceXZ(origin,p)>3)return false;
    jump={from:origin.toArray(),to:[p.x,water.height,p.z],yaw:frog.root.rotation.y,time:0,splashed:false};
    cue(pondSounds.frog,origin);
    return true;
  }
  // Reserve the shore home while the frog is away, so a decoration cannot
  // occupy its return position. No dragging during the short leap.
  const frogHome=new THREE.Vector3();
  surfacePlacement.collision.register(frog.root,.42,()=>jump?[frog.root.position,frogHome]:[frog.root.position]);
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
    const t=j.time,from=j.from,to=j.to,root=frog.root,reduced=reducedMotion();
    let k=0,y=from[1],leap=0;
    if(t<.72){k=smoothStep(t/.72);leap=Math.sin(Math.PI*t/.72);y=from[1]+(to[1]-from[1])*k+(reduced?0:leap*.7);}
    else if(t<1.38){
      k=1;y=to[1]-(reduced?0:.22*Math.sin(Math.PI*Math.min(1,(t-.72)/.43)));
      if(!j.splashed){j.splashed=true;setSplash(to[0],to[2]);}
    }else{
      if(!j.splashed){j.splashed=true;setSplash(to[0],to[2]);}
      const q=Math.min(1,(t-1.38)/.66);k=1-smoothStep(q);leap=Math.sin(Math.PI*q);
      y=from[1]+(to[1]-from[1])*k+(reduced?0:leap*.53);
    }
    root.position.set(from[0]+(to[0]-from[0])*k,y,from[2]+(to[2]-from[2])*k);
    const angle=Math.atan2(to[0]-from[0],to[2]-from[2])+(t>=1.38?Math.PI:0),yaw=root.rotation.y;
    root.rotation.y=yaw+Math.atan2(Math.sin(angle-yaw),Math.cos(angle-yaw))*Math.min(1,dt*15);
    for(let i=0;i<2;i++){frog.hindLegs[i].rotation.x=-leap*.7;frog.frontLegs[i].rotation.x=leap*.45;}
    frog.body.rotation.x=-leap*.14;
  }
  function resetFrogPose(){frog.body.rotation.x=0;for(const limb of [...frog.hindLegs,...frog.frontLegs])limb.rotation.x=0;}
  function finishFrog(){frog.root.position.fromArray(jump.from);frog.root.rotation.y=jump.yaw;jump=null;resetFrogPose();}
  function tapFrog(){const ok=startFrog();if(ok)frogHome.fromArray(jump.from);return ok;}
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
  const foodTargets=[...food.sourceTargets,food.floatingTarget];
  const zone={id:'duck-pond-food-drop',sceneId:'duck-pond',object:placementSurface,accepts:t=>foodTargets.includes(t),onDrop:dropFood};
  return {
    tapTargets:[
      ...actors.map(a=>({id:a.i===0?'tap-pond-mother-duck':'tap-pond-duckling-'+a.i,sceneId:'duck-pond',object:a.root,silent:true,onTap(){
        if(!available(a))return false;
        if(a.i===0)return startCruise();
        if(a.greetTurn||a.action.active)return false;
        a.greetTurn=.36;a.greetYaw=a.root.rotation.y;a.moving=false;return true;
      }})),
      {id:'tap-pond-frog',sceneId:'duck-pond',object:frog.root,silent:true,onTap:tapFrog},
      {id:'tap-pond-lily-1',sceneId:'duck-pond',object:objects.lilyGroup,silent:true,onTap(){
        if(!alive()||!objects.lilyGroup.visible)return false;
        if(bloomTime>0)return false;
        bloomTime=.001;for(const b of blooms)b.target=1;
        cue(pondSounds.bloom(1),objects.lilyGroup.position);return true;
      }},
    ],
    dragTargets:foodTargets,dropZones:[zone],
    update(dt){
      if(!alive()||!Number.isFinite(dt)||dt<=0)return;
      // Bound movement substeps so a long frame cannot skip a narrow obstacle.
      dt=Math.min(dt,5);
      const steps=Math.max(1,Math.ceil(dt/.055)),step=dt/steps;
      for(let i=0;i<steps;i++){
        elapsed+=step;
        if(cruise)updateCruise(step);else updateFeed(step);
        if(jump){jump.time+=step;poseFrog(jump,step);if(jump.time>=2.04)finishFrog();}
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
        if(a.greetTurn>0){
          a.greetTurn=Math.max(0,a.greetTurn-dt);
          const p=a.root.position,yaw=Math.atan2(-p.x,9.5-p.z),delta=Math.atan2(Math.sin(yaw-a.greetYaw),Math.cos(yaw-a.greetYaw));
          a.root.rotation.y=a.greetYaw+delta*smoothStep(1-a.greetTurn/.36);
          if(!a.greetTurn){a.action.start();quack(a);}
        }else a.action.update(dt);
        if(a.root.visible)poseDuck(a);
      }
      if(bloomTime>0){
        bloomTime+=dt;
        if(bloomTime>=3.6&&blooms[0].target===1){for(const b of blooms)b.target=0;cue(pondSounds.bloom(0),objects.lilyGroup.position);}
        if(bloomTime>=4.65)bloomTime=0;
      }
      for(const b of blooms){const direction=Math.sign(b.target-b.value);b.value+=direction*Math.min(Math.abs(b.target-b.value),dt/(reducedMotion()?.32:.95));poseBloom(b);}
      poseDragonfly();
      poseSplash(dt);
    },
    captureState(){
      return {elapsed,cruise,settle,paddleTime,bloomTime,trail:trail.map(p=>({...p})),feedPhase,feedTime,wait:Number.isFinite(wait)?wait:.15,
        food:captureTransform(food.dropped),spawner:food.spawner.snapshot(),jump:jump?{...jump,from:[...jump.from],to:[...jump.to]}:null,
        actors:actors.map(a=>({path:a.path.map(p=>({...p})),goal:a.goal?{...a.goal}:null,feeding:a.feeding,moving:a.moving,
          blocked:a.blocked,reroute:a.reroute,greetTurn:a.greetTurn,greetYaw:a.greetYaw,action:a.action.remaining})),blooms:blooms.map(b=>({value:b.value,target:b.target}))};
    },
    restoreState(state){
      ({elapsed,cruise,settle,trail,feedPhase,feedTime,wait,jump}=state);
      paddleTime=state.paddleTime??0;bloomTime=state.bloomTime??0;
      restoreTransform(food.dropped,state.food);food.spawner.restore(state.spawner);
      actors.forEach((a,i)=>{const {action,...fields}=state.actors[i];Object.assign(a,fields);a.dragging=false;a.action.restore(action);poseDuck(a);});
      blooms.forEach((b,i)=>{Object.assign(b,state.blooms[i]);poseBloom(b);});poseDragonfly();
      if(jump)frogHome.fromArray(jump.from);else resetFrogPose();
      splash=null;droplets.visible=false;
    },
    reset(){
      stopCruise();feedPhase='idle';feedTime=wait=elapsed=paddleTime=bloomTime=0;food.reset();
      for(const a of actors){a.action.reset();a.greetTurn=0;a.dragging=false;poseDuck(a);}
      jump=null;splash=null;droplets.visible=false;resetFrogPose();
      for(const b of blooms){b.value=b.target=0;poseBloom(b);}
      poseDragonfly();
    },
  };
}
