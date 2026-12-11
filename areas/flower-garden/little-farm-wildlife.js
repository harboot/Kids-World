import {createCarry} from '../../core/shop/carry.js';
import {playFarmSound} from './little-farm-audio.js';
import {addGroup} from '../../core/geometry.js';
import {createObjectPlacement} from '../../core/object-placement.js';
import {createAnimalNavigator} from '../../core/animal-navigation.js';
import {createAnimalMotion,recordTrail,pointBehind} from '../../core/animal-motion.js';
import {distanceXZ,nearbyActors,findAttractionPosition} from '../../core/object-attraction.js';
import {faceTargetYaw,actionEnvelope} from '../../core/object-animation.js';
import {createInteractionSequence} from '../../core/interaction-sequence.js';

const sceneId='little-farm';
export function addFarmWildlife(THREE,{scene,surface,template,ground,mesh,matte,round,batchParts,playCue,reducedMotion,shadows}){
  const sound=(key,root)=>playFarmSound(playCue,key,root);
  const placement=createObjectPlacement(THREE,template.constrainPosition);
  placement.register(scene.getObjectByName('Open cow shelter'),{halfX:2.5,halfZ:1.85});
  placement.register(scene.getObjectByName('Chicken coop'),{halfX:1.65,halfZ:1.85});
  const specs=[['Cow 1','cow'],['Cow 2','cow'],['Calf','calf'],['Hen 1','hen'],['Hen 2','hen'],['Rooster','rooster'],['Chick group','chick']];
  const actors=specs.map(([name,kind],i)=>{
    const root=scene.getObjectByName(name),cow=kind==='cow'||kind==='calf',small=kind==='chick';
    const a={root,kind,cow,i,home:root.position.clone(),originalHome:root.position.clone(),yaw:root.rotation.y,
      radius:cow?(kind==='calf'?.56:.90):small?.80:.36,
      speed:cow?(kind==='calf'?1.12:.92):small?1.12:.77,
      head:root.getObjectByName('Head'),tail:root.getObjectByName('Tail'),
      legs:root.getObjectsByProperty('name','Leg'),wings:root.getObjectsByProperty('name','Wing'),
      path:[],moving:false,blocked:0,reroute:0,phase:0,wait:1+i*.25,turn:0,trail:[],eating:false,
      action:createInteractionSequence({duration:cow?1.65:small?3.6:kind==='hen'?1.65:1.1})};
    placement.register(root,a.radius);return a;
  });
  actors[2].leader=actors[0];actors[2].followDistance=1.65;
  actors[6].leader=actors[3];actors[6].followDistance=1.8;
  const {minZ,maxZ,maxHalfWidth}=template.arena;
  const arenaContains=(x,z,r)=>z>=minZ+r&&z<=maxZ-r&&Math.abs(x)<=template.horizontalLimit(z)-r;
  const nav=createAnimalNavigator(THREE,{boundary:[[-maxHalfWidth,minZ],[maxHalfWidth,minZ],[maxHalfWidth,maxZ],[-maxHalfWidth,maxZ]],contains:(x,z,r)=>z>=minZ+r&&z<=3.8-r,heightAt:ground,collision:placement,actors,arenaContains,step:.5});
  const motion=createAnimalMotion({nav,heightAt:ground,turnRate:6,stuckSeconds:.5});
  function pose(a){
    if(a.kind==='chick'){
      const t=a.action.time;
      if(a.action.active)a.root.rotation.y=faceTargetYaw(a.root.position,{x:0,z:13});
      a.root.children.forEach((chick,i)=>{
        if(!chick.name.startsWith('Chick '))return;
        const hop=(t-i*.45)%1.5;
        chick.position.y=a.action.active&&hop>0&&hop<.45?Math.sin(Math.PI*hop/.45)*.32:0;
        chick.rotation.y=0;
        chick.getObjectsByProperty('name','Leg').forEach((leg,j)=>leg.rotation.x=a.moving?Math.sin(a.phase*14+j*Math.PI)*.4:0);
        chick.getObjectByName('Head').rotation.x=a.eating?.8:0;
      });
      a.root.position.y=ground(a.root.position.x,a.root.position.z);return;
    }
    const t=a.action.time,k=actionEnvelope(t,a.cow||a.kind==='hen'?1.65:1.1,.16,.25),amount=reducedMotion?.()?.35:1;
    const peck=a.eating?(.75+.25*Math.sin(a.phase*11)):a.moving?0:.25+.25*Math.sin(a.phase*2.7+a.i);
    a.head.rotation.x=(a.cow?.82:.95)*peck-(a.cow?.33:.18)*k;
    a.head.position.y=(a.cow?1.49:.68)-(a.cow?.43:.20)*peck;
    a.head.rotation.z=a.cow?.09*Math.sin(t*7)*k:0;
    a.tail.rotation.y=.24*Math.sin(a.phase*3+a.i)*amount;
    a.legs.forEach((leg,j)=>{const parity=a.cow?((j===0||j===3)?1:-1):(j===0?1:-1);
      leg.rotation.x=a.moving?Math.sin(a.phase*(a.cow?8:13))*parity*.43:0;});
    a.wings.forEach((wing,j)=>wing.rotation.z=(j?1:-1)*k*(.5+.55*Math.sin(t*22))*amount);
    a.root.position.y=ground(a.root.position.x,a.root.position.z)+(a.kind==='hen'?(t>0&&t<.58?Math.sin(Math.PI*t/.58)*.85*amount:0):a.cow&&a.kind!=='calf'?0:Math.max(0,Math.sin(t*11))*k*.13*amount);
  }
  let chickMeet=0;
  const tapTargets=actors.map(a=>({id:'tap-farm-'+a.root.name.toLowerCase().replaceAll(' ','-'),sceneId,object:a.root,silent:true,enabled:()=>a.root.visible&&!a.dragging,onTap(){
    if(!a.root.visible||a.dragging||a.activity||feeds.some(f=>f.assign?.actor===a)||!a.action.start())return false;
    a.moving=false;if(a.kind==='rooster')chickMeet=10;pose(a);sound(a.kind,a.root);return true;
  }}));
  // Reusable fixed supplies; a dropped serving is consumed a portion at a time.
  const box=new THREE.BoxGeometry(1,1,1),hayGeo=new THREE.CylinderGeometry(.5,.5,1,9);
  function foodModel(name,kind){
    const g=addGroup(THREE,scene,name);
    if(kind==='hay'){
      for(let i=0;i<12;i++){
        const blade=mesh(box,matte([0xe5c06b,0xd4a644,0xf1d685][i%3]),(i%4-1.5)*.13,.08+Math.floor(i/4)*.09,((i*7)%5-2)*.08,.46,.045,.075,g);
        blade.rotation.y=(i%5-2)*.42;
      }
    }else{
      for(let i=0;i<18;i++){const a=i*2.399963,r=.06+.28*(i%6)/5;
        mesh(round,matte(i%2?0xf1ac32:0xffd35b),Math.cos(a)*r,.055+(i%3)*.027,Math.sin(a)*r,.069,.045,.055,g);}
    }
    batchParts(g);return g;
  }
  const feeds=['hay','corn'].map((kind,i)=>{
    const x=i?6.6:-6.6,z=2.7;
    const base=addGroup(THREE,scene,i?'Corn feed station':'Hay feed station',x,ground(x,z),z);
    if(i){
      for(let j=0;j<5;j++){const x=(j-2)*.42;mesh(hayGeo,matte(0x719c41),x,.85,0,.10,1.7,.10,base);for(const side of [-1,1])mesh(round,matte(0x80aa49),x+side*.24,.65+side*.15,0,.35,.08,.16,base).rotation.z=side*.45;}
    }else{
      for(let j=0;j<5;j++)mesh(box,matte(0xd2ad58),(j%3-1)*.75,.26+Math.floor(j/3)*.48,0,.72,.45,.85,base);
      for(const x of [-.26,.26])mesh(box,matte(0x987543),x,.135,0,.055,.28,.80,base);
      for(let j=0;j<5;j++)mesh(box,matte(0xe9c978),-.35+j*.17,.16,.403,.12,.11,.025,base);
    }
    batchParts(base);
    const source=foodModel(i?'Corn supply':'Hay supply',kind),food=foodModel(i?'Dropped corn':'Dropped hay',kind);
    if(i){source.clear();mesh(round,matte(0xf2c13b),0,0,0,.18,.43,.18,source);mesh(round,matte(0x779e43),-.13,-.08,0,.08,.32,.12,source);}
    base.add(source);source.position.set(0,i?1.25:1.05,0);food.visible=false;
    shadows.push({object:base,rx:.58,rz:.45});
    placement.register(base,.95);
    const f={kind,source,food,home:source.position.clone(),base,remaining:0,assign:null,retry:0,served:[],dragging:false};
    const constrain=p=>template.constrainPosition(p,.35);
    f.supply={id:'farm-'+kind+'-supply',sceneId,object:source,pickObject:i?source:base,dragSurface:surface,guideGesture:'drag',enabled:()=>base.visible&&!food.visible,constrainPosition:constrain};
    f.dropped={id:'farm-'+kind+'-dropped',sceneId,object:food,dragSurface:surface,enabled:()=>food.visible,constrainPosition:constrain,onDragState:active=>{f.dragging=active;}};
    return f;
  });
  function clearAssignment(f){
    if(f.assign){const a=f.assign.actor;a.eating=false;a.path=[];a.moving=false;a.blocked=0;a.reroute=0;f.assign=null;}
  }
  function findFeeder(f){
    const candidates=nearbyActors(actors,f.food.position,{position:a=>a.root.position,eligible:a=>a.root.visible&&!a.dragging&&(f.kind==='hay'?a.cow:!a.cow)&&!a.activity&&!a.action.active&&!f.served.includes(a.i)});
    for(const a of candidates){
      const radius=a.cow?(a.kind==='calf'?.95:1.37):a.kind==='chick'?.85:.50;
      const origin=f.kind==='hay'?scene.getObjectByName('Open cow shelter').localToWorld(new THREE.Vector3(0,0,5)):a.root.position;
      const result=findAttractionPosition(THREE,{origin,target:f.food.position,radius,ground,
        constrain:p=>template.constrainPosition(p,a.radius),free:p=>nav.clear(a,p.x,p.z,true),
        distanceSteps:[0,.22,.42],angles:[0,.45,-.45,.9,-.9,1.35,-1.35,2,-2,Math.PI]});
      if(!result)continue;
      const route=nav.route(a,result.to,{exact:true,dynamic:true});
      if(!route.length)continue;
      a.action.reset();a.path=route;a.blocked=0;a.reroute=0;
      f.assign={actor:a,goal:{x:result.to.x,z:result.to.z},elapsed:0,wait:0};return;
    }
    if(!candidates.length)f.served=[];
  }
  function serve(f,t,p){
    if(t===f.supply&&(!f.base.visible||f.food.visible))return false;
    const fresh=t===f.supply;clearAssignment(f);f.food.position.copy(p);f.food.visible=true;
    if(fresh){f.remaining=f.kind==='hay'?3:4;f.served=[];f.source.visible=false;}
    f.food.scale.setScalar(Math.max(.35,f.remaining/(f.kind==='hay'?3:4)));
    f.retry=0;sound('feed',f.food);findFeeder(f);return true;
  }
  // Tapping a feed supply serves it: hay goes into the cow shelter, corn is scattered near the hens and chicks.
  const cornSpots=[[0,.9],[.9,0],[-.9,0],[0,-.9],[.8,.8],[-.8,.8],[1.5,0],[-1.5,0]];
  const carry=createCarry(THREE,scene,{reducedMotion:()=>reducedMotion?.()??false,seconds:.9});
  const fly=(f,p)=>{
    const flying=f.source.clone(true),from=f.source.getWorldPosition(new THREE.Vector3());
    flying.scale.copy(f.source.getWorldScale(new THREE.Vector3()));
    f.flying=true;f.source.visible=false;
    carry.fly(flying,from,out=>out.copy(p),()=>{f.flying=false;f.source.visible=true;if(!serve(f,f.supply,p))f.source.visible=true;},{arc:.8});
    return true;
  };
  function tapFeed(f){
    if(!f.base.visible||!f.source.visible||f.food.visible||f.flying)return false;
    if(f.kind==='hay'){
      const shelter=scene.getObjectByName('Open cow shelter');
      return shelter?.visible?fly(f,shelter.localToWorld(new THREE.Vector3(0,.48,1.55))):false;
    }
    for(const a of actors.filter(a=>!a.cow&&a.root.visible&&!a.dragging))
      for(const [dx,dz] of cornSpots){
        // Stay within the animal-accessible space so the food can never be stranded.
        const p=placement.resolve(f.food,new THREE.Vector3(a.root.position.x+dx,0,a.root.position.z+dz),{radius:.30,margin:.35,ignore:actors.map(x=>x.root),
          constrainPosition:p=>{p.z=Math.max(minZ+1.1,Math.min(2.65,p.z));return template.constrainPosition(p,.65);}});
        if(p)return fly(f,p);
      }
    return false;
  }
  for(const f of feeds)tapTargets.push({id:'tap-farm-'+f.kind+'-supply',sceneId,object:f.source,pickObject:f.supply.pickObject,silent:true,
    enabled:()=>f.base.visible&&f.source.visible&&!f.food.visible&&!f.flying,onTap:()=>tapFeed(f)});
  const dropZones=[];
  function updateFeed(f,dt){
    if(!f.food.visible||f.dragging)return;
    if(!f.assign){f.retry-=dt;if(f.retry<=0){f.retry=.7;findFeeder(f);}return;}
    const s=f.assign,a=s.actor;
    if(!a.eating){
      s.wait+=dt;
      if(distanceXZ(a.root.position,s.goal)>.16){
        if(s.wait>35){clearAssignment(f);f.retry=.5;return;}
        motion.chase(a,s.goal,dt,{reach:.15,replanDelay:.65});return;
      }
      a.path=[];a.moving=false;a.eating=true;sound('eat',a.root);
    }
    motion.turn(a,faceTargetYaw(a.root.position,f.food.position),dt);
    s.elapsed+=dt;
    if(s.elapsed>=1.35){f.served.push(a.i);f.remaining--;clearAssignment(f);f.food.scale.setScalar(Math.max(.35,f.remaining/(f.kind==='hay'?3:4)));
      if(f.remaining<=0){f.food.visible=false;f.source.visible=true;f.food.scale.setScalar(1);f.served=[];}else f.retry=.15;}
  }
  function wander(a,dt){
    if(a.action.active){
      if(a.kind==='hen'&&a.action.time<.58){a.moving=false;}
      else if(a.kind==='hen'||a.kind==='rooster'){const p=a.root.position,yaw=a.root.rotation.y;motion.move(a,{x:p.x+Math.sin(yaw)*.6,z:p.z+Math.cos(yaw)*.6},dt*(a.kind==='hen'?2.6:1));}
      else a.moving=false;return;
    }
    if(a.kind==='chick'&&chickMeet>0&&actors[5].root.visible){
      const rooster=actors[5],p=rooster.root.position;
      const goal=findAttractionPosition(THREE,{origin:a.root.position,target:p,radius:1.24,ground,constrain:p=>template.constrainPosition(p,a.radius),free:p=>nav.clear(a,p.x,p.z,true)});
      if(distanceXZ(a.root.position,p)>1.48&&goal)motion.chase(a,goal.to,dt,{reach:.15,replanDelay:.5});
      else {a.moving=false;a.path=[];motion.turn(a,faceTargetYaw(a.root.position,p),dt);}
      return;
    }
    const feed=feeds.find(f=>f.kind!=='hay'&&f.food.visible&&!f.dragging&&(f.kind==='hay'?a.cow:!a.cow)&&!f.served.includes(a.i));
    if(feed){
      const radius=a.cow?2.35:1.15,angle=a.i*2.399963;
      const goal={x:feed.food.position.x+Math.sin(angle)*radius,z:feed.food.position.z+Math.cos(angle)*radius};
      if(nav.clear(a,goal.x,goal.z,true)&&nav.line(a,a.root.position,goal,true)){
        a.path=[];a.blocked=0;if(distanceXZ(a.root.position,goal)>.2)motion.move(a,goal,dt);else a.moving=false;return;
      }
    }
    if(a.leader?.root.visible&&!feeds.some(f=>f.assign?.actor===a.leader)){
      const lead=a.leader;
      const goal=pointBehind(lead.trail,lead.root.position,lead.root.rotation.y,a.followDistance);
      // Followers can take small lateral steps if a sibling is in the way.
      if(distanceXZ(a.root.position,lead.root.position)>a.followDistance+.18)motion.chase(a,goal,dt,{reach:.18,replanDelay:1.2});else a.moving=false;
      return;
    }
    if(a.path.length){if(motion.followRoute(a,dt)||a.blocked>.7){a.path=[];a.moving=false;a.wait=1.4+(a.i%3)*.4;a.blocked=0;}return;}
    a.wait-=dt;if(a.wait>0){a.moving=false;return;}
    // Deterministic varied destinations, staggered to keep route planning cheap.
    const angle=a.turn++*2.399963+a.i*.91,range=a.cow?1.7:2.0;
    const x=a.home.x+Math.cos(angle)*range,z=Math.max(minZ+a.radius,Math.min(2.9,a.home.z+Math.sin(angle)*range));
    if(nav.clear(a,x,z,true)&&nav.line(a,a.root.position,{x,z},true)){a.path=[{x,z}];a.blocked=0;}
    else a.wait=.55;
  }
  function reset(){
    carry.clear();for(const f of feeds)f.flying=false;
    chickMeet=0;
    for(const a of actors){a.dragging=false;a.home.copy(a.originalHome);a.root.position.copy(a.home);a.root.rotation.y=a.yaw;a.path=[];a.moving=false;a.blocked=a.reroute=a.phase=a.turn=0;a.wait=1+a.i*.25;a.trail=[];a.eating=false;a.activity=null;a.action.reset();pose(a);}
    for(const f of feeds){clearAssignment(f);f.source.position.copy(f.home);f.source.visible=true;f.food.visible=false;f.food.scale.setScalar(1);f.remaining=f.retry=0;f.served=[];f.dragging=false;}
  }
  // Scene-owned farming activities temporarily reserve an animal from its usual AI.
  const activity={
    actors,placement,
    canMove(a){return !a.activity&&!feeds.some(f=>f.assign?.actor===a);},
    relocated(a){a.home.copy(a.root.position);a.path=[];a.trail=[];a.moving=false;a.action.reset();a.wait=1;pose(a);},
    available(a){return !!a&&a.root.visible&&!a.dragging&&!a.activity&&!a.action.active&&!feeds.some(f=>f.assign?.actor===a);},
    reserve(a,kind){if(!this.available(a))return false;a.activity=kind;a.action.reset();a.path=[];a.moving=false;a.eating=false;a.blocked=a.reroute=0;return true;},
    release(a){if(!a)return;a.activity=null;a.path=[];a.moving=false;a.eating=false;a.wait=1.2;},
    approach(a,goal,dt){motion.chase(a,goal,dt,{reach:.13,replanDelay:1});return distanceXZ(a.root.position,goal)<.18;},
    turn(a,goal,dt){motion.turn(a,faceTargetYaw(a.root.position,goal),dt);},
    stop(a){a.path=[];a.moving=false;},
    eating(a,value){a.eating=value;},
    reachable(a,point){return nav.clear(a,point.x,point.z,true);},
    route(a,point){return nav.route(a,point,{exact:true,dynamic:true});},
    pose,
  };
  return {activity,feedStations:feeds.map(f=>f.base),
    feedTray:{accepts:t=>t===feeds[0].supply||t===feeds[0].dropped,serve(t,p){return serve(feeds[0],t,p);},
      moving(){const f=feeds[0];return f.food.visible&&f.food.position.y>ground(f.food.position.x,f.food.position.z)+.15;}},tapTargets,dragTargets:[],dropZones,reset,
    update(dt){
      const step=Math.min(dt,.1);if(step<=0)return;carry.update(step);
      chickMeet=Math.max(0,chickMeet-step);feeds.forEach(f=>updateFeed(f,step));
      for(const a of actors){
        if(!a.root.visible||a.dragging)continue;
        if(a.action.active)a.action.update(step);
        const assigned=feeds.some(f=>f.assign?.actor===a);
        if(!assigned&&!a.activity)wander(a,step);
        a.phase+=step*(a.moving?1:.55);recordTrail(a.trail,a.root.position);pose(a);
      }
    },
    captureState(){return {chickMeet,actors:actors.map(a=>({position:a.root.position.toArray(),home:a.home.toArray(),yaw:a.root.rotation.y,path:a.path.map(p=>({...p})),phase:a.phase,wait:a.wait,turn:a.turn,trail:a.trail.map(p=>({...p})),action:a.action.captureState()})),
      feeds:feeds.map(f=>({position:f.food.visible?f.food.position.toArray():null,remaining:f.remaining,served:[...f.served],assignment:f.assign?{actor:f.assign.actor.i,goal:{...f.assign.goal},elapsed:f.assign.elapsed,wait:f.assign.wait,eating:f.assign.actor.eating}:null}))};},
    restoreState(state){reset();if(!state)return;chickMeet=state.chickMeet??0;
      actors.forEach((a,i)=>{const s=state.actors?.[i];if(!s)return;a.root.position.fromArray(s.position);a.home.fromArray(s.home??s.position);a.root.rotation.y=s.yaw;a.path=(s.path??[]).map(p=>({...p}));a.phase=s.phase??0;a.wait=s.wait??1;a.turn=s.turn??0;a.trail=(s.trail??[]).map(p=>({...p}));a.action.restoreState(s.action);pose(a);});
      feeds.forEach((f,i)=>{const s=state.feeds?.[i];if(!s?.position)return;f.food.position.fromArray(s.position);f.food.visible=true;f.source.visible=false;f.remaining=s.remaining;f.served=[...(s.served??[])];f.food.scale.setScalar(Math.max(.35,f.remaining/(f.kind==='hay'?3:4)));
        const saved=s.assignment,a=actors[saved?.actor];
        if(a?.root.visible){f.assign={actor:a,goal:{...saved.goal},elapsed:saved.elapsed,wait:saved.wait};a.eating=!!saved.eating;pose(a);}else findFeeder(f);});
    }};
}
