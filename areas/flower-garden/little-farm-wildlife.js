import {addGroup} from '../../core/geometry.js';
import {createObjectPlacement} from '../../core/object-placement.js';
import {createAnimalNavigator} from '../../core/animal-navigation.js';
import {createAnimalMotion,recordTrail,pointBehind} from '../../core/animal-motion.js';
import {distanceXZ,nearbyActors,findAttractionPosition} from '../../core/object-attraction.js';
import {faceTargetYaw,actionEnvelope} from '../../core/object-animation.js';
import {createInteractionSequence} from '../../core/interaction-sequence.js';

const sceneId='little-farm';
const note=(pitch,duration,level,offset=0,extra={})=>[pitch,{duration,level,...extra},offset];
const calls={
  cow:[note(43,.66,.13,0,{wave:'triangle',endPitch:36}),note(55,.55,.045,0,{wave:'sine',endPitch:48})],
  calf:[note(57,.45,.10,0,{wave:'triangle',endPitch:51})],
  hen:[note(74,.11,.09,0,{wave:'triangle',endPitch:68}),note(76,.12,.08,.16,{wave:'triangle',endPitch:70})],
  rooster:[note(69,.14,.09),note(77,.20,.11,.17,{wave:'triangle'}),note(81,.38,.10,.38,{wave:'triangle',endPitch:74})],
  chick:[note(88,.10,.07,0,{endPitch:94}),note(91,.12,.06,.16,{endPitch:85})],
  feed:[note(76,.22,.05,0,{wave:'noise',endPitch:62})],
  eat:[note(73,.16,.055,0,{wave:'noise',endPitch:61})],
};
export function addFarmWildlife(THREE,{scene,surface,template,ground,mesh,matte,round,batchParts,playCue,reducedMotion,shadows}){
  const sound=(key,root)=>playCue?.(calls[key],{x:root.position.x,z:root.position.z,eyeY:root.position.y+.5,range:28,near:4,floorTolerance:9});
  const placement=createObjectPlacement(THREE,template.constrainPosition);
  placement.register(scene.getObjectByName('Open cow shelter'),{halfX:2.5,halfZ:1.85});
  placement.register(scene.getObjectByName('Chicken coop'),{halfX:1.65,halfZ:1.85});
  const specs=[['Cow 1','cow'],['Cow 2','cow'],['Calf','calf'],['Hen 1','hen'],['Hen 2','hen'],['Hen 3','hen'],['Rooster','rooster'],['Chick 1','chick'],['Chick 2','chick'],['Chick 3','chick']];
  const actors=specs.map(([name,kind],i)=>{
    const root=scene.getObjectByName(name),cow=kind==='cow'||kind==='calf',small=kind==='chick';
    const a={root,kind,cow,i,home:root.position.clone(),yaw:root.rotation.y,
      radius:cow?(kind==='calf'?.56:.90):small?.18:.36,
      speed:cow?(kind==='calf'?1.12:.62):small?1.12:.77,
      head:root.getObjectByName('Head'),tail:root.getObjectByName('Tail'),
      legs:root.getObjectsByProperty('name','Leg'),wings:root.getObjectsByProperty('name','Wing'),
      path:[],moving:false,blocked:0,reroute:0,phase:0,wait:1+i*.25,turn:0,trail:[],eating:false,
      action:createInteractionSequence({duration:cow?1.65:1.1})};
    placement.register(root,a.radius);return a;
  });
  actors[2].leader=actors[0];actors[2].followDistance=1.65;
  for(let i=7;i<10;i++){actors[i].leader=actors[3];actors[i].followDistance=.72+(i-7)*.48;}
  const {minZ,maxZ,maxHalfWidth}=template.arena;
  const arenaContains=(x,z,r)=>z>=minZ+r&&z<=maxZ-r&&Math.abs(x)<=template.horizontalLimit(z)-r;
  const nav=createAnimalNavigator(THREE,{boundary:[[-maxHalfWidth,minZ],[maxHalfWidth,minZ],[maxHalfWidth,maxZ],[-maxHalfWidth,maxZ]],contains:(x,z,r)=>z>=-2.6+r&&z<=3.8-r,heightAt:ground,collision:placement,actors,arenaContains,step:.5});
  const motion=createAnimalMotion({nav,heightAt:ground,turnRate:6});
  function pose(a){
    const t=a.action.time,k=actionEnvelope(t,a.cow?1.65:1.1,.16,.25),amount=reducedMotion?.()?.35:1;
    const peck=a.eating?(.75+.25*Math.sin(a.phase*11)):a.moving?0:.25+.25*Math.sin(a.phase*2.7+a.i);
    a.head.rotation.x=(a.cow?.82:.95)*peck-(a.cow?.33:.18)*k;
    a.head.position.y=(a.cow?1.49:.68)-(a.cow?.43:.20)*peck;
    a.head.rotation.z=a.cow?.09*Math.sin(t*7)*k:0;
    a.tail.rotation.y=.24*Math.sin(a.phase*3+a.i)*amount;
    a.legs.forEach((leg,j)=>{const parity=a.cow?((j===0||j===3)?1:-1):(j===0?1:-1);
      leg.rotation.x=a.moving?Math.sin(a.phase*(a.cow?8:13))*parity*.43:0;});
    a.wings.forEach((wing,j)=>wing.rotation.z=(j?1:-1)*k*(.5+.55*Math.sin(t*22))*amount);
    a.root.position.y=ground(a.root.position.x,a.root.position.z)+(a.cow&&a.kind!=='calf'?0:Math.max(0,Math.sin(t*11))*k*.13*amount);
  }
  const tapTargets=actors.map(a=>({id:'tap-farm-'+a.root.name.toLowerCase().replaceAll(' ','-'),sceneId,object:a.root,silent:true,onTap(){
    if(a.activity||feeds.some(f=>f.assign?.actor===a)||!a.action.start())return false;
    a.moving=false;pose(a);sound(a.kind,a.root);return true;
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
    const x=i?4.25:-4.25,z=3.35;
    const base=addGroup(THREE,scene,i?'Corn feed station':'Hay feed station',x,ground(x,z),z);
    if(i){
      mesh(hayGeo,matte(0x9c7148),0,.12,0,.92,.24,.78,base);
      mesh(round,matte(0xd3b78b),0,.25,-.20,.40,.43,.30,base);
      mesh(hayGeo,matte(0x9c7950),0,.58,-.22,.26,.09,.26,base);
    }else{
      mesh(box,matte(0xd2ad58),0,.13,0,.92,.26,.78,base);
      for(const x of [-.26,.26])mesh(box,matte(0x987543),x,.135,0,.055,.28,.80,base);
      for(let j=0;j<5;j++)mesh(box,matte(0xe9c978),-.35+j*.17,.16,.403,.12,.11,.025,base);
    }
    batchParts(base);
    const source=foodModel(i?'Corn supply':'Hay supply',kind),food=foodModel(i?'Dropped corn':'Dropped hay',kind);
    base.add(source);source.position.set(0,.28,0);food.visible=false;
    shadows.push({object:base,rx:.58,rz:.45});
    placement.register(base,.48);
    const f={kind,source,food,home:source.position.clone(),base,remaining:0,assign:null,retry:0,served:[],dragging:false};
    const constrain=p=>template.constrainPosition(p,.35);
    f.supply={id:'farm-'+kind+'-supply',sceneId,object:source,dragSurface:surface,guideGesture:'drag',enabled:()=>base.visible&&!food.visible,constrainPosition:constrain};
    f.dropped={id:'farm-'+kind+'-dropped',sceneId,object:food,dragSurface:surface,enabled:()=>food.visible,constrainPosition:constrain,onDragState:active=>{f.dragging=active;}};
    return f;
  });
  function clearAssignment(f){
    if(f.assign){const a=f.assign.actor;a.eating=false;a.path=[];a.moving=false;a.blocked=0;a.reroute=0;f.assign=null;}
  }
  function findFeeder(f){
    const candidates=nearbyActors(actors,f.food.position,{position:a=>a.root.position,eligible:a=>(f.kind==='hay'?a.cow:!a.cow)&&!a.activity&&!f.served.includes(a.i)});
    for(const a of candidates){
      const radius=a.cow?(a.kind==='calf'?.95:1.37):a.kind==='chick'?.28:.50;
      const result=findAttractionPosition(THREE,{origin:a.root.position,target:f.food.position,radius,ground,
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
    if(fresh){f.remaining=f.kind==='hay'?3:7;f.served=[];f.source.visible=false;}
    f.food.scale.setScalar(Math.max(.35,f.remaining/(f.kind==='hay'?3:7)));
    f.retry=0;sound('feed',f.food);findFeeder(f);return true;
  }
  const dropZones=feeds.map(f=>({id:'farm-'+f.kind+'-drop',sceneId,object:surface,
    accepts:t=>t===f.supply||t===f.dropped,onDrop(t,hit){
      if(t===f.supply&&(!f.base.visible||f.food.visible))return false;
      // Stay within the animal-accessible space so a child cannot strand the food.
      const p=placement.resolve(f.food,hit.point,{radius:.30,margin:.35,ignore:actors.map(a=>a.root),
        constrainPosition:p=>{p.z=Math.max(-1.35,Math.min(2.65,p.z));return template.constrainPosition(p,.65);}});
      if(!p)return false;
      return serve(f,t,p);
    }}));
  function updateFeed(f,dt){
    if(!f.food.visible||f.dragging)return;
    if(!f.assign){f.retry-=dt;if(f.retry<=0){f.retry=.7;findFeeder(f);}return;}
    const s=f.assign,a=s.actor;
    if(!a.eating){
      s.wait+=dt;
      if(distanceXZ(a.root.position,s.goal)>.16){
        if(!a.path.length||a.blocked>.9||s.wait>12){clearAssignment(f);f.retry=.5;return;}
        motion.followRoute(a,dt);return;
      }
      a.path=[];a.moving=false;a.eating=true;sound('eat',a.root);
    }
    motion.turn(a,faceTargetYaw(a.root.position,f.food.position),dt);
    s.elapsed+=dt;
    if(s.elapsed>=1.35){f.served.push(a.i);f.remaining--;clearAssignment(f);f.food.scale.setScalar(Math.max(.35,f.remaining/(f.kind==='hay'?3:7)));
      if(f.remaining<=0){f.food.visible=false;f.source.visible=true;f.food.scale.setScalar(1);f.served=[];}else f.retry=.15;}
  }
  function wander(a,dt){
    if(a.action.active){
      if(a.kind==='hen'||a.kind==='rooster'){const p=a.root.position,yaw=a.root.rotation.y;motion.move(a,{x:p.x+Math.sin(yaw)*.6,z:p.z+Math.cos(yaw)*.6},dt);}
      else a.moving=false;return;
    }
    const feed=feeds.find(f=>f.food.visible&&!f.dragging&&(f.kind==='hay'?a.cow:!a.cow)&&!f.served.includes(a.i));
    if(feed){
      const radius=a.cow?2.35:1.15,angle=a.i*2.399963;
      const goal={x:feed.food.position.x+Math.sin(angle)*radius,z:feed.food.position.z+Math.cos(angle)*radius};
      if(nav.clear(a,goal.x,goal.z,true)&&nav.line(a,a.root.position,goal,true)){
        a.path=[];a.blocked=0;if(distanceXZ(a.root.position,goal)>.2)motion.move(a,goal,dt);else a.moving=false;return;
      }
    }
    if(a.leader){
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
    const x=a.home.x+Math.cos(angle)*range,z=Math.max(-1.6,Math.min(2.9,a.home.z+Math.sin(angle)*range));
    if(nav.clear(a,x,z,true)&&nav.line(a,a.root.position,{x,z},true)){a.path=[{x,z}];a.blocked=0;}
    else a.wait=.55;
  }
  function reset(){
    for(const a of actors){a.root.position.copy(a.home);a.root.rotation.y=a.yaw;a.path=[];a.moving=false;a.blocked=a.reroute=a.phase=a.turn=0;a.wait=1+a.i*.25;a.trail=[];a.eating=false;a.activity=null;a.action.reset();pose(a);}
    for(const f of feeds){clearAssignment(f);f.source.position.copy(f.home);f.source.visible=true;f.food.visible=false;f.food.scale.setScalar(1);f.remaining=f.retry=0;f.served=[];f.dragging=false;}
  }
  // Scene-owned farming activities temporarily reserve an animal from its usual AI.
  const activity={
    actors,placement,
    available(a){return !!a&&!a.activity&&!feeds.some(f=>f.assign?.actor===a);},
    reserve(a,kind){if(!this.available(a))return false;a.activity=kind;a.action.reset();a.path=[];a.moving=false;a.eating=false;a.blocked=a.reroute=0;return true;},
    release(a){if(!a)return;a.activity=null;a.path=[];a.moving=false;a.eating=false;a.wait=1.2;},
    approach(a,goal,dt){motion.chase(a,goal,dt,{reach:.13,replanDelay:1});return distanceXZ(a.root.position,goal)<.18;},
    turn(a,goal,dt){motion.turn(a,faceTargetYaw(a.root.position,goal),dt);},
    stop(a){a.path=[];a.moving=false;},
    eating(a,value){a.eating=value;},
    reachable(a,point){return nav.clear(a,point.x,point.z,true);},
    pose,
  };
  return {activity,feedStations:feeds.map(f=>f.base),
    feedTray:{accepts:t=>t===feeds[0].supply||t===feeds[0].dropped,serve(t,p){return serve(feeds[0],t,p);},
      moving(){const f=feeds[0];return f.food.visible&&f.food.position.y>ground(f.food.position.x,f.food.position.z)+.15;}},tapTargets,dragTargets:feeds.flatMap(f=>[f.supply,f.dropped]),dropZones,reset,
    update(dt){
      const step=Math.min(dt,.1);if(step<=0)return;
      feeds.forEach(f=>updateFeed(f,step));
      for(const a of actors){
        if(a.action.active)a.action.update(step);
        const assigned=feeds.some(f=>f.assign?.actor===a);
        if(!assigned&&!a.activity)wander(a,step);
        a.phase+=step*(a.moving?1:.55);recordTrail(a.trail,a.root.position);pose(a);
      }
    },
    captureState(){return {actors:actors.map(a=>({position:a.root.position.toArray(),yaw:a.root.rotation.y,path:a.path.map(p=>({...p})),phase:a.phase,wait:a.wait,turn:a.turn,trail:a.trail.map(p=>({...p})),action:a.action.captureState()})),
      feeds:feeds.map(f=>({position:f.food.visible?f.food.position.toArray():null,remaining:f.remaining,served:[...f.served],assignment:f.assign?{actor:f.assign.actor.i,goal:{...f.assign.goal},elapsed:f.assign.elapsed,wait:f.assign.wait,eating:f.assign.actor.eating}:null}))};},
    restoreState(state){reset();if(!state)return;
      actors.forEach((a,i)=>{const s=state.actors?.[i];if(!s)return;a.root.position.fromArray(s.position);a.root.rotation.y=s.yaw;a.path=(s.path??[]).map(p=>({...p}));a.phase=s.phase??0;a.wait=s.wait??1;a.turn=s.turn??0;a.trail=(s.trail??[]).map(p=>({...p}));a.action.restoreState(s.action);pose(a);});
      feeds.forEach((f,i)=>{const s=state.feeds?.[i];if(!s?.position)return;f.food.position.fromArray(s.position);f.food.visible=true;f.source.visible=false;f.remaining=s.remaining;f.served=[...(s.served??[])];f.food.scale.setScalar(Math.max(.35,f.remaining/(f.kind==='hay'?3:7)));
        const saved=s.assignment,a=actors[saved?.actor];
        if(a){f.assign={actor:a,goal:{...saved.goal},elapsed:saved.elapsed,wait:saved.wait};a.eating=!!saved.eating;pose(a);}else findFeeder(f);});
    }};
}
