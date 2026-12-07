import {playFarmSound} from './little-farm-audio.js';
import {addGroup} from '../../core/geometry.js';
import {distanceXZ,nearbyActors,findAttractionPosition} from '../../core/object-attraction.js';
import {faceTargetYaw,smoothStep} from '../../core/object-animation.js';

const sceneId='little-farm';
const clamp=x=>Math.max(0,Math.min(1,x));
export function addFarmActivities(THREE,{scene,surface,template,ground,mesh,matte,round,batchParts,playCue,shadows,wildlife}){
  const ai=wildlife.activity,actors=ai.actors,cows=actors.filter(a=>a.kind==='cow');
  const tapTargets=[],dragTargets=[],dropZones=[];
  const box=new THREE.BoxGeometry(1,1,1),cyl=new THREE.CylinderGeometry(.5,.5,1,12);
  const ring=new THREE.TorusGeometry(1,.035,5,24),eggGeo=new THREE.SphereGeometry(1,12,8);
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

  // Eggs are pooled in the coop rack; collected eggs and milk are displayed in the warehouse.
  const coop=scene.getObjectByName('Chicken coop');
  const eggs=[];coop.traverse(o=>{if(/^Egg \d-\d$/.test(o.name))eggs.push(o);});
  const warehouse=at('Farm warehouse',0,-13.5);
  b(warehouse,0xc79a6c,0,1.4,-.9,5.8,2.8,.2);
  for(const x of [-2.8,2.8])b(warehouse,0xc79a6c,x,1.4,0,.2,2.8,2.2);
  for(const side of [-1,1])b(warehouse,0xa34d38,side*1.52,3.15,0,3.45,.2,2.7).rotation.z=-side*.35;
  for(const y of [.35,1.25])b(warehouse,0x9e6c42,0,y,.35,5.5,.16,1.35);
  const collected=Array.from({length:8},(_,i)=>{const e=part(warehouse,eggGeo,0xfff1d9,-2.3+(i%4)*.53,.67+Math.floor(i/4)*.9,.4,.24,.34,.24);e.name='Collected egg '+(i+1);e.visible=false;return e;});
  const milkJars=Array.from({length:6},(_,i)=>{const jar=addGroup(THREE,warehouse,'Stored milk '+(i+1),.7+i%3*.65,.53+Math.floor(i/3)*.9,.4);part(jar,cyl,0xfff7df,0,.25,0,.42,.5,.42);part(jar,cyl,0x9eacb6,0,.54,0,.25,.09,.25);jar.visible=false;return jar;});
  register(warehouse,{halfX:3,halfZ:1.25},3.1,1.35);
  let count=0,milkCount=0,lay=null,layWait=3,eggDragging=false;
  const eggTargets=eggs.map((e,i)=>drag('egg-'+i,e,()=>coop.visible&&e.visible,active=>{eggDragging=active;}));
  zone('warehouse-egg-drop',warehouse,t=>eggTargets.includes(t),t=>{
    const i=eggTargets.indexOf(t);if(!coop.visible||!eggs[i]?.visible)return false;
    eggs[i].visible=false;collected[Math.min(count,collected.length-1)].visible=true;count++;layWait=Math.min(layWait,1);cue(warehouse,'egg');return true;
  });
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
    if(!coop.visible||eggDragging)return;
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

  // Milk bucket snaps beneath the udder; a second tap starts the short filling sequence.
  const bucket=at('Milk bucket',-2.0,3.28),bucketHome=bucket.position.clone();
  const bucketWall=new THREE.CylinderGeometry(.36,.26,.45,16,1,true);
  part(bucket,bucketWall,0x9eacb6,0,.25,0,1,1,1).material.side=THREE.DoubleSide;
  part(bucket,cyl,0x89949d,0,.035,0,.53,.07,.53);
  part(bucket,ring,0xc2cbd0,0,.49,0,.36,.36,.36).rotation.x=Math.PI/2;
  const milk=part(bucket,cyl,0xfff6e4,0,.10,0,.56,.035,.56);milk.name='Milk surface';milk.visible=false;
  const stream=part(bucket,cyl,0xffffec,0,.58,0,.045,.3,.045);stream.visible=false;stream.name='Milk stream';
  let milkCow=null,milkLevel=0,milking=false;
  function poseMilk(){milk.visible=milkLevel>0;milk.position.y=.09+milkLevel*.34;milk.scale.x=milk.scale.z=.53+.16*milkLevel;stream.visible=milking;}
  function detachMilk(){if(milkCow)ai.release(milkCow);milkCow=null;milking=false;poseMilk();}
  const bucketTarget=drag('milk-bucket',bucket,()=>bucket.visible&&!milking);
  zone('warehouse-milk-drop',warehouse,t=>t===bucketTarget&&milkLevel>=1,()=>{if(milkLevel<1||milking)return false;milkJars[Math.min(milkCount,milkJars.length-1)].visible=true;milkCount++;detachMilk();milkLevel=0;bucket.position.copy(bucketHome);poseMilk();cue(warehouse,'full');return true;});
  const startMilk=()=>{if(!milkCow||milking||milkLevel>=1)return false;milking=true;cue(bucket,'milk');return true;};
  tap('milk-bucket',bucket,()=>milkCow?startMilk():milkLevel>=1?(milkLevel=0,poseMilk(),cue(bucket,'bucket'),true):false,()=>!!milkCow||milkLevel>=1);
  for(const a of cows){
    const udder=a.root.getObjectByName('Udder');
    tap('udder-'+a.i,udder,startMilk,()=>milkCow===a&&!milking);
    zone('milk-cow-'+a.i,a.root,t=>t===bucketTarget&&milkLevel===0,()=>{
      if(!bucket.visible)return false;
      if(milkCow!==a){if(!ai.available(a))return false;detachMilk();if(!ai.reserve(a,'milk'))return false;milkCow=a;}
      // Turn side-on so the udder and bucket are readable.
      a.root.rotation.y=Math.PI/2*(a.i===0?1:-1);a.root.updateWorldMatrix(true,true);
      udder.getWorldPosition(point);bucket.position.set(point.x,ground(point.x,point.z),point.z+.25);
      poseMilk();cue(bucket,'bucket');return true;
    });
  }
  zone('milk-ground',surface,t=>t===bucketTarget,(t,hit)=>{
    if(milking)return false;
    const p=ai.placement.resolve(bucket,hit.point,{radius:.4,margin:.4});if(!p)return false;
    detachMilk();bucket.position.copy(p);return true;
  });
  shadows.push({object:bucket,rx:.48,rz:.40});
  function updateMilk(dt){if(!milking)return;milkLevel=Math.min(1,milkLevel+dt/2.6);if(milkLevel===1){detachMilk();cue(bucket,'full');}poseMilk();}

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
  tap('pump',pump,()=>{if(!pump.visible||!trough.visible||pumping>0)return false;pumping=2;drinkServed=[];cue(trough,'pump');return true;},()=>pump.visible&&trough.visible&&pumping===0);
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

  // Brush returns to its station after a short brushing sequence.
  const brush=at('Cow grooming brush',-.65,3.45),brushHome=brush.position.clone();
  b(brush,0xb37c43,0,.12,0,.50,.13,.25);
  b(brush,0xd9ae6a,.26,.13,0,.36,.10,.13);
  for(let i=0;i<5;i++)for(let j=0;j<3;j++)b(brush,0xe7cea0,-.20+i*.10,.04,-.08+j*.08,.055,.10,.055);
  const heart=addGroup(THREE,scene,'Grooming heart');
  r(heart,0xf0839e,-.10,.07,0,.15,.15,.09);r(heart,0xf0839e,.10,.07,0,.15,.15,.09);
  b(heart,0xf0839e,0,-.07,0,.23,.23,.12).rotation.z=Math.PI/4;heart.visible=false;
  let grooming=null;
  const brushTarget=drag('brush',brush,()=>!grooming);
  for(const a of cows)zone('brush-cow-'+a.i,a.root,t=>t===brushTarget,()=>{
    if(grooming||!ai.reserve(a,'brush'))return false;
    grooming={actor:a,time:0};cue(a.root,'brush');return true;
  });
  function updateBrush(dt){
    if(!grooming)return;const g=grooming,a=g.actor;g.time+=dt;
    a.root.updateWorldMatrix(true,false);
    point.set(Math.cos(a.root.rotation.y)>=0?.70:-.70,1.18,.28*Math.sin(g.time*8));a.root.localToWorld(point);
    brush.position.copy(point);brush.rotation.set(0,a.root.rotation.y,Math.PI/2);
    heart.visible=true;heart.position.copy(a.root.position);heart.position.y+=2.15+g.time*.22;heart.scale.setScalar(.8+.16*Math.sin(g.time*7));
    if(g.time>=2.6){ai.release(a);grooming=null;brush.position.copy(brushHome);brush.rotation.set(0,0,0);heart.visible=false;}
  }

  function reset(){
    exitLay();detachMilk();stopDrink();if(grooming)ai.release(grooming.actor);grooming=null;
    count=0;milkCount=0;milkJars.forEach(j=>j.visible=false);eggs.forEach(e=>e.visible=true);collected.forEach(e=>e.visible=false);eggDragging=false;layWait=3;
    bucket.position.copy(bucketHome);milkLevel=0;poseMilk();waterLevel=pumping=0;drinkWait=0;drinkServed=[];poseWater();
    brush.position.copy(brushHome);brush.rotation.set(0,0,0);heart.visible=false;
  }
  return {props:{warehouse,bucket,trough,pump},canMoveProp(g){if(g===coop)return !lay&&!eggDragging;return g===trough||g===pump?pumping===0:g!==bucket||!milking;},
    onPropMoved(g){if(g===coop)refreshCoop();if(g===trough){stopDrink();drinkServed=[];}},tapTargets,dragTargets,dropZones,reset,
    update(dt){dt=Math.min(dt,.1);updateLay(dt);updateMilk(dt);updateWater(dt);updateBrush(dt);},
    captureState(){return {eggs:eggs.map(e=>e.visible),count,milkCount,layWait,lay:lay?{hen:lay.hen.i,slot:lay.slot,stage:lay.stage,time:lay.time,from:lay.from}:null,
      bucket:bucket.position.toArray(),milkLevel,milkCow:milkCow?.i??null,milking,waterLevel,pumping,drinkWait,drinkServed:[...drinkServed],drink:drink?{actor:drink.actor.i,goal:drink.goal,time:drink.time,drinking:drink.drinking}:null,
      grooming:grooming?{actor:grooming.actor.i,time:grooming.time}:null};},
    restoreState(s){reset();refreshCoop();if(!s)return;
      eggs.forEach((e,i)=>e.visible=s.eggs?.[i]!==false);count=s.count??0;milkCount=s.milkCount??0;milkJars.forEach((j,i)=>j.visible=i<milkCount);collected.forEach((e,i)=>e.visible=i<count);layWait=s.layWait??3;
      if(s.lay&&ai.reserve(actors[s.lay.hen],'lay')){lay={...s.lay,hen:actors[s.lay.hen]};if(lay.stage!=='approach')updateLay(0);}
      bucket.position.fromArray(s.bucket??bucketHome.toArray());milkLevel=s.milkLevel??0;
      if(s.milkCow!==null&&s.milkCow!==undefined&&ai.reserve(actors[s.milkCow],'milk')){milkCow=actors[s.milkCow];milking=!!s.milking;}poseMilk();
      waterLevel=s.waterLevel??0;pumping=s.pumping??0;drinkWait=s.drinkWait??0;drinkServed=s.drinkServed??[];
      if(s.drink&&ai.reserve(actors[s.drink.actor],'drink')){drink={...s.drink,actor:actors[s.drink.actor]};ai.eating(drink.actor,drink.drinking);}poseWater();
      if(s.grooming&&ai.reserve(actors[s.grooming.actor],'brush')){grooming={actor:actors[s.grooming.actor],time:s.grooming.time};updateBrush(0);}
    }};
}
