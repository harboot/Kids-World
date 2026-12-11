import {createCarry} from '../../core/shop/carry.js';
import {playFarmSound} from './little-farm-audio.js';
import {addGroup} from '../../core/geometry.js';
import {clamp} from '../../core/math.js';
import {distanceXZ,nearbyActors,findAttractionPosition} from '../../core/object-attraction.js';
import {faceTargetYaw,smoothStep} from '../../core/object-animation.js';

const sceneId='little-farm';
export function addFarmActivities(THREE,{scene,surface,template,ground,mesh,matte,round,batchParts,playCue,shadows,wildlife,reducedMotion}){
  const carry=createCarry(THREE,scene,{reducedMotion:()=>reducedMotion?.()??false,seconds:.9});
  const ai=wildlife.activity,actors=ai.actors,cows=actors.filter(a=>a.kind==='cow');
  const tapTargets=[],dragTargets=[],dropZones=[];
  const box=new THREE.BoxGeometry(1,1,1),cyl=new THREE.CylinderGeometry(.5,.5,1,12);
  const ring=new THREE.TorusGeometry(1,.035,5,24);
  const part=(g,geo,c,x,y,z,w,h,d)=>mesh(geo,matte(c),x,y,z,w,h,d,g);
  const b=(g,c,x,y,z,w,h,d)=>part(g,box,c,x,y,z,w,h,d);
  const r=(g,c,x,y,z,w,h,d)=>part(g,round,c,x,y,z,w,h,d);
  const at=(name,x,z)=>addGroup(THREE,scene,name,x,ground(x,z),z);
  const point=new THREE.Vector3();
  const cue=(root,key)=>playFarmSound(playCue,key,root);
  const tap=(id,object,onTap,enabled)=>{const t={id:'tap-farm-'+id,sceneId,object,onTap,silent:true,enabled};tapTargets.push(t);return t;};
  const drag=(id,object,enabled,onDragState)=>{const t={id:'farm-'+id,sceneId,object,enabled,onDragState,guideGesture:'drag',dragSurface:surface,
    constrainPosition:p=>template.constrainPosition(p,.35)};dragTargets.push(t);return t;};
  const zone=(id,object,accepts,onDrop)=>dropZones.push({id:'farm-'+id,sceneId,object,accepts,onDrop});
  const register=(g,footprint,rx,rz)=>{ai.placement.register(g,footprint);shadows.push({object:g,rx,rz});};

  // Eggs are pooled in the coop rack; collected eggs and milk are counted in the closed warehouse.
  const coop=scene.getObjectByName('Chicken coop');
  const eggs=[];coop.traverse(o=>{if(/^Egg \d-\d$/.test(o.name))eggs.push(o);});
  const warehouse=at('Farm warehouse',0,-13.5);
  b(warehouse,0xc79a6c,0,1.4,-.9,5.8,2.8,.2);
  for(const x of [-2.8,2.8])b(warehouse,0xc79a6c,x,1.4,0,.2,2.8,2.2);
  for(const side of [-1,1])b(warehouse,0xa34d38,side*1.52,3.15,0,3.45,.2,2.7).rotation.z=-side*.35;
  // Closed warehouse: deliveries are counted without rendering stored inventory.
  b(warehouse,0xc79a6c,0,1.4,1.04,5.8,2.8,.18);
  for(const x of [-1.02,1.02]){
    b(warehouse,0x805b40,x,1.02,1.16,1.98,2.02,.10);
    for(let i=0;i<4;i++)b(warehouse,0xa77950,x-.73+i*.48,1.02,1.23,.045,1.94,.035);
    b(warehouse,0xd0a16b,x,1.02,1.25,1.92,.10,.06);
    part(warehouse,round,0xe6b85b,x*.15,1.08,1.28,.08,.08,.08);
  }
  let shake=0;
  function receive(){shake=.65;}
  function poseWarehouse(){warehouse.rotation.z=shake>0?Math.sin(shake*35)*.055*(shake/.65):0;}
  register(warehouse,{halfX:3,halfZ:1.25},3.1,1.35);
  let count=0,milkCount=0,lay=null,layWait=3;
  // Tapping an egg sends it hopping to the warehouse; a copy flies while the nest egg disappears.
  const warehouseTop=new THREE.Vector3();
  const flyTo=(model,from,onArrive,opts)=>carry.fly(model,from,out=>out.copy(warehouse.getWorldPosition(warehouseTop)).setY(warehouseTop.y+1.6),onArrive,opts);
  eggs.forEach((e,i)=>{const t=tap('egg-'+i,e,()=>{
    if(!coop.visible||!e.visible)return false;
    const flying=e.clone();flying.position.set(0,0,0);flying.scale.copy(e.getWorldScale(new THREE.Vector3()));
    flying.rotation.set(0,0,0);e.visible=false;
    flyTo(flying,e.getWorldPosition(new THREE.Vector3()),()=>{count++;receive();cue(warehouse,'egg');});
    layWait=Math.min(layWait,1);return true;
  },()=>coop.visible&&e.visible);t.guideRepeat=()=>coop.visible&&e.visible;});
  const world=(x,y,z)=>coop.localToWorld(new THREE.Vector3(x,y,z));
  const nestPositions=eggs.map(e=>world(e.parent.position.x,.69,.44)),ramp=world(0,.46,.85),from=new THREE.Vector3();
  const entrance=world(0,0,2.52);entrance.y=ground(entrance.x,entrance.z);
  function refreshCoop(){
    coop.updateWorldMatrix(true,true);
    eggs.forEach((e,i)=>nestPositions[i].copy(world(e.parent.position.x,.69,.44)));
    ramp.copy(world(0,.46,.85));entrance.copy(world(0,0,2.52));entrance.y=ground(entrance.x,entrance.z);
  }
  function startLay(){
    refreshCoop();
    if(!coop.visible)return;
    const slot=eggs.findIndex(e=>!e.visible);if(slot<0)return;
    const hen=actors.filter(a=>a.kind==='hen').find(a=>ai.available(a)&&ai.reachable(a,entrance));
    if(!hen||!ai.reserve(hen,'lay'))return;
    lay={hen,slot,stage:'approach',time:0,from:null};
  }
  function exitLay(){if(lay){ai.release(lay.hen);lay=null;}layWait=4;}
  function updateLay(dt){
    if(!lay){layWait-=dt;if(layWait<=0){layWait=1;startLay();}return;}
    const l=lay,a=l.hen;
    if(l.stage==='approach'){
      l.time+=dt;if(ai.approach(a,entrance,dt)){ai.stop(a);l.stage='enter';l.time=0;l.from=a.root.position.toArray();}
      else if(l.time>35)exitLay();return;
    }
    l.time+=dt;
    const inside=nestPositions[l.slot];from.fromArray(l.from);
    if(l.stage==='enter'){
      const t=clamp(l.time/2.2);
      if(t<.65)a.root.position.copy(from).lerp(ramp,smoothStep(t/.65));
      else a.root.position.copy(ramp).lerp(inside,smoothStep((t-.65)/.35));
      a.root.rotation.y=coop.rotation.y+Math.PI;
      a.legs.forEach((leg,i)=>leg.rotation.x=Math.sin(l.time*15+i*Math.PI)*.4);
      if(t===1){l.stage='sit';l.time=0;}
    }else if(l.stage==='sit'){
      a.root.position.copy(inside);a.root.position.y-=.10; a.legs.forEach(leg=>leg.rotation.x=.65);
      if(l.time>=3.5){l.stage='exit';l.time=0;}
    }else{
      const t=clamp(l.time/2.2);
      if(t<.35)a.root.position.copy(inside).lerp(ramp,smoothStep(t/.35));
      else a.root.position.copy(ramp).lerp(entrance,smoothStep((t-.35)/.65));
      a.root.rotation.y=coop.rotation.y;a.legs.forEach((leg,i)=>leg.rotation.x=Math.sin(l.time*15+i*Math.PI)*.4);
      if(t===1){eggs[l.slot].visible=true;cue(coop,'lay');exitLay();}
    }
  }

  // Empty bucket attracts one available adult cow; the bucket stays put.
  const bucket=at('Milk bucket',-2.0,3.28),bucketHome=bucket.position.clone();
  const bucketWall=new THREE.CylinderGeometry(.36,.26,.45,16,1,true);
  part(bucket,bucketWall,0x9eacb6,0,.25,0,1,1,1).material.side=THREE.DoubleSide;
  part(bucket,cyl,0x89949d,0,.035,0,.53,.07,.53);
  part(bucket,ring,0xc2cbd0,0,.49,0,.36,.36,.36).rotation.x=Math.PI/2;
  const milk=part(bucket,cyl,0xfff6e4,0,.10,0,.56,.035,.56);milk.name='Milk surface';milk.visible=false;
  const stream=part(bucket,cyl,0xffffec,0,.58,0,.045,.3,.045);stream.visible=false;stream.name='Milk stream';
  let milkCow=null,milkLevel=0,milking=false,milkGoal=null,milkYaw=0,milkWait=0,milkRetry=0,bucketDragging=false;
  function poseMilk(){milk.visible=milkLevel>0;milk.position.y=.09+milkLevel*.34;milk.scale.x=milk.scale.z=.53+.16*milkLevel;stream.visible=milking;}
  function detachMilk(){if(milkCow)ai.release(milkCow);milkCow=null;milking=false;milkGoal=null;milkWait=0;poseMilk();}
  const bucketTarget=drag('milk-bucket',bucket,()=>bucket.visible&&!milking,active=>{bucketDragging=active;if(active)detachMilk();});
  bucketTarget.guide=false;
  // Tapping a full bucket sends it to the warehouse; an empty one takes its place at once.
  tap('milk-bucket',bucket,()=>{
    if(!bucket.visible||milking||milkLevel<1)return false;
    const flying=bucket.clone();flying.rotation.set(0,0,0);flying.scale.copy(bucket.getWorldScale(new THREE.Vector3()));
    const from=bucket.getWorldPosition(new THREE.Vector3());
    detachMilk();milkLevel=0;poseMilk();
    flyTo(flying,from,()=>{milkCount++;receive();cue(warehouse,'full');});
    return true;
  },()=>bucket.visible&&milkLevel>=1&&!milking).guideRepeat=()=>bucket.visible&&milkLevel>=1&&!milking;
  const startMilk=()=>{if(!milkCow||milking||milkLevel>=1)return false;milking=true;cue(bucket,'milk');return true;};

  function findMilkCow(){
    for(const a of nearbyActors(cows,bucket.position,{position:a=>a.root.position,eligible:a=>ai.available(a)})){
      const offset=a.root.getObjectByName('Udder').position.z*a.root.scale.z;
      for(const yaw of [Math.PI,Math.PI/2,-Math.PI/2,0,Math.PI*.75,-Math.PI*.75]){
        const p=new THREE.Vector3(bucket.position.x-Math.sin(yaw)*offset,0,bucket.position.z-Math.cos(yaw)*offset);
        p.y=ground(p.x,p.z);
        if(!ai.reachable(a,p))continue;
        const path=ai.route(a,p);if(!path.length&&distanceXZ(a.root.position,p)>.18)continue;
        if(!ai.reserve(a,'milk'))break;
        milkCow=a;a.path=path;milkGoal=p.toArray();milkYaw=yaw;milkWait=0;return;
      }
    }
  }
  zone('milk-ground',surface,t=>t===bucketTarget,(t,hit)=>{
    if(milking)return false;
    const p=ai.placement.resolve(bucket,hit.point,{radius:.4,margin:.4});if(!p)return false;
    detachMilk();bucket.position.copy(p);return true;
  });
  shadows.push({object:bucket,rx:.48,rz:.40});
  function updateMilk(dt){
    if(!bucket.visible||bucketDragging){if(milkCow)detachMilk();return;}
    if(milkLevel>=1)return;
    if(!milkCow){milkRetry-=dt;if(milkRetry<=0){milkRetry=1;findMilkCow();}return;}
    if(!milkCow.root.visible){detachMilk();return;}
    if(!milking){
      milkWait+=dt;point.fromArray(milkGoal);
      if(ai.approach(milkCow,point,dt)){
        ai.stop(milkCow);milkCow.root.position.copy(point);milkCow.root.rotation.y=milkYaw;milkCow.root.updateWorldMatrix(true,true);startMilk();
      }else if(milkWait>35){detachMilk();milkRetry=1;}
      return;
    }
    milkLevel=Math.min(1,milkLevel+dt/2.6);
    if(milkLevel===1){detachMilk();cue(bucket,'full');}poseMilk();
  }

  // Pump, trough and refill. Animals take turns drinking when water is available.
  const trough=at('Farm water trough',.25,-2.05),pump=addGroup(THREE,trough,'Farm water pump',1.10,0,0);
  b(trough,0x8c6944,0,.14,0,1.60,.28,.75);
  for(const x of [-.77,.77])b(trough,0x9e754d,x,.32,0,.10,.38,.75);
  for(const z of [-.35,.35])b(trough,0x9e754d,0,.32,z,1.60,.38,.10);
  const water=b(trough,0x6cbdd6,0,.19,0,1.39,.035,.56);water.visible=false;
  const ripple=part(trough,ring,0xc3f3ed,0,.35,0,.4,.4,.4);ripple.rotation.x=-Math.PI/2;ripple.visible=false;
  part(pump,cyl,0x4c8169,0,.46,0,.30,.9,.30);
  b(pump,0x46745f,-.23,.76,0,.48,.13,.14);
  b(pump,0x46745f,-.46,.67,0,.13,.24,.14);
  const lever=addGroup(THREE,pump,'Pump handle',0,.82,0);b(lever,0x38494b,.26,0,0,.55,.09,.10);

  const flow=part(trough,cyl,0x8cd4ed,.64,.48,0,.065,.36,.065);flow.visible=false;
  register(trough,{halfX:1.7,halfZ:.43},1.45,.55);
  let waterLevel=0,pumping=0,drink=null,drinkWait=0,drinkServed=[];
  function poseWater(){water.visible=waterLevel>0;water.position.y=.19+.27*waterLevel;ripple.visible=waterLevel>0&&(pumping>0||drink?.drinking);ripple.position.y=water.position.y+.025;flow.visible=pumping>0;lever.rotation.z=pumping>0?Math.sin(pumping*13)*.6:0;}
  tap('pump',trough,()=>{if(!pump.visible||!trough.visible||pumping>0)return false;pumping=2;drinkServed=[];cue(trough,'pump');return true;},()=>pump.visible&&trough.visible&&pumping===0);
  function stopDrink(){if(drink){ai.release(drink.actor);drink=null;}drinkWait=.7;}
  function updateWater(dt){
    if(!pump.visible||!trough.visible)return;
    if(pumping>0){pumping=Math.max(0,pumping-dt);waterLevel=Math.min(1,waterLevel+dt*.6);if(!pumping)waterLevel=1;}
    if(waterLevel>0&&pumping===0){
      if(!drink){drinkWait-=dt;if(drinkWait<=0){
        drinkWait=1;
        for(const a of nearbyActors(actors,trough.position,{position:a=>a.root.position,eligible:a=>ai.available(a)&&!drinkServed.includes(a.i)})){
          const result=findAttractionPosition(THREE,{origin:a.root.position,target:trough.position,radius:a.cow?1.45:.72,ground,constrain:p=>template.constrainPosition(p,a.radius),free:p=>ai.reachable(a,p),angles:[0,.5,-.5,1,-1,1.5,-1.5,Math.PI]});
          if(result&&ai.reserve(a,'drink')){drink={actor:a,goal:result.to.toArray(),time:0,drinking:false};break;}
        }
      }}else{
        const d=drink,a=d.actor;d.time+=dt;
        if(!d.drinking){point.fromArray(d.goal);if(ai.approach(a,point,dt)){ai.stop(a);ai.eating(a,true);d.drinking=true;d.time=0;cue(trough,'drink');}else if(d.time>12){drinkServed.push(a.i);stopDrink();}}
        else{ai.turn(a,trough.position,dt);waterLevel=Math.max(0,waterLevel-dt*.09);if(d.time>=1.4||waterLevel===0){drinkServed.push(a.i);stopDrink();}}
      }
    }
    if(waterLevel<=0)stopDrink();
    if(drinkServed.length>=actors.filter(a=>a.root.visible).length&&waterLevel>0)drinkServed=[];
    poseWater();ripple.scale.setScalar(.22+.30*(.5+.5*Math.sin((pumping+ (drink?.time??0))*7)));
  }

  function reset(){
    exitLay();detachMilk();stopDrink();
    count=0;milkCount=0;shake=0;poseWarehouse();eggs.forEach(e=>e.visible=true);carry.clear();layWait=3;
    bucket.position.copy(bucketHome);milkLevel=0;milkRetry=0;bucketDragging=false;poseMilk();waterLevel=pumping=0;drinkWait=0;drinkServed=[];poseWater();
  }
  return {props:{warehouse,bucket,trough,pump},canMoveProp(g){if(g===coop)return !lay;return g===trough||g===pump?pumping===0:g!==bucket||!milking;},
    onPropMoved(g){if(g===coop)refreshCoop();if(g===trough){stopDrink();drinkServed=[];}},tapTargets,dragTargets,dropZones,reset,
    update(dt){dt=Math.min(dt,.1);carry.update(dt);shake=Math.max(0,shake-dt);poseWarehouse();updateLay(dt);updateMilk(dt);updateWater(dt);},
    captureState(){return {eggs:eggs.map(e=>e.visible),count,milkCount,shake,layWait,lay:lay?{hen:lay.hen.i,slot:lay.slot,stage:lay.stage,time:lay.time,from:lay.from}:null,
      bucket:bucket.position.toArray(),milkLevel,milkCow:milkCow?.i??null,milking,milkGoal,milkYaw,milkWait,milkRetry,waterLevel,pumping,drinkWait,drinkServed:[...drinkServed],drink:drink?{actor:drink.actor.i,goal:drink.goal,time:drink.time,drinking:drink.drinking}:null};},
    restoreState(s){reset();refreshCoop();if(!s)return;
      eggs.forEach((e,i)=>e.visible=s.eggs?.[i]!==false);count=s.count??0;milkCount=s.milkCount??0;shake=s.shake??0;poseWarehouse();layWait=s.layWait??3;
      if(s.lay&&ai.reserve(actors[s.lay.hen],'lay')){lay={...s.lay,hen:actors[s.lay.hen]};if(lay.stage!=='approach')updateLay(0);}
      bucket.position.fromArray(s.bucket??bucketHome.toArray());milkLevel=s.milkLevel??0;
      if(s.milkCow!==null&&s.milkCow!==undefined&&ai.reserve(actors[s.milkCow],'milk')){milkCow=actors[s.milkCow];milking=!!s.milking;milkGoal=s.milkGoal??milkCow.root.position.toArray();milkYaw=s.milkYaw??milkCow.root.rotation.y;milkWait=s.milkWait??0;}milkRetry=s.milkRetry??0;poseMilk();
      waterLevel=s.waterLevel??0;pumping=s.pumping??0;drinkWait=s.drinkWait??0;drinkServed=s.drinkServed??[];
      if(s.drink&&ai.reserve(actors[s.drink.actor],'drink')){drink={...s.drink,actor:actors[s.drink.actor]};ai.eating(drink.actor,drink.drinking);}poseWater();
    }};
}
