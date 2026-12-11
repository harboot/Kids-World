import {createCarry} from '../../core/shop/carry.js';
import {poseMeadowSheep,poseMeadowMushrooms} from '../../core/objects/meadow-play-poses.js';
import {playMeadowSound} from './windmill-meadow-audio.js';
import {addGroup} from '../../core/geometry.js';
import {createInteractionSequence} from '../../core/interaction-sequence.js';
import {actionEnvelope,smoothStep,faceTargetYaw,smoothTurn} from '../../core/object-animation.js';
import {createAnimalNavigator} from '../../core/animal-navigation.js';
import {createAnimalMotion} from '../../core/animal-motion.js';
import {distanceXZ,nearbyActors,findAttractionPosition} from '../../core/object-attraction.js';
import {createObjectSpawner} from '../../core/object-spawner.js';

const sceneId='windmill-meadow',TAU=Math.PI*2;
export function addMeadowWildlife(THREE,{scene,surface,template,ground,inventory,mesh,matte,round,facet,batchParts,reducedMotion,playCue}){
  const byId=id=>inventory.dragTargets.find(t=>t.id==='meadow-'+id);
  const tapTargets=[],actions=[];
  const motionAmount=()=>reducedMotion?.()?.35:1;
  function action(id,root,duration,pose,canStart=()=>true){
    const seq=createInteractionSequence({duration,available:()=>root.visible});
    const entry={seq,pose,root};actions.push(entry);
    tapTargets.push({id:'tap-meadow-'+id,sceneId,object:root,silent:true,onTap(){
      if(!root.visible||!canStart()||!seq.start())return false;
      pose(seq.time);playMeadowSound(playCue,id.startsWith('tree-')?'birds':id.startsWith('sunflowers-')?'bloom':id.startsWith('flowers-butterfly')?'butterfly':id==='sheep-2'?'sheep':id==='mushrooms-2'?'mushrooms':id,root);return true;
    }});
    return seq;
  }
  const actors=['sheep','lamb','sheep-2'].map((id,i)=>{
    const target=byId(id),root=target.object,rig=root.getObjectByName('Sheep dance pivot');
    const head=root.getObjectByName('Sheep head'),legs=root.getObjectsByProperty('name','Sheep leg');
    const a={id,root,rig,head,legs,radius:i===1?.52:.78,speed:i===1?1.5:1.65,path:[],moving:false,blocked:0,reroute:0,phase:0,dragging:false};
    target.onDragState=active=>{a.dragging=active;if(active){a.path=[];a.moving=false;a.dance.reset();poseSheep(a);}};
    a.dance=action(id,root,5,t=>poseSheep(a,t),()=>!a.dragging&&(!feeding||feeding.actor!==a));
    return a;
  });
  const {minZ,maxZ,maxHalfWidth}=template.arena;
  const arenaContains=(x,z,r)=>z>=minZ+r&&z<=maxZ-r&&Math.abs(x)<=template.horizontalLimit(z)-r+1e-7;
  const nav=createAnimalNavigator(THREE,{boundary:[[-maxHalfWidth,minZ],[maxHalfWidth,minZ],[maxHalfWidth,maxZ],[-maxHalfWidth,maxZ]],contains:()=>true,heightAt:ground,collision:inventory.placement,actors,arenaContains});
  const movement=createAnimalMotion({nav,heightAt:ground,canMove:a=>a.root.visible&&!a.dragging,stuckSeconds:.6});
  const poseSheep=(a,t=0,eating=0)=>poseMeadowSheep(a,t,eating,motionAmount());

  // Fixed source at the front-right, outside the sequential inventory.
  const grassGeo=new THREE.ConeGeometry(1,1,4);
  function bunch(name){
    const g=addGroup(THREE,scene,name);
    for(let i=0;i<13;i++){
      const a=i*2.399963,r=.07+.15*(i%4)/3,h=.32+.12*(i%3);
      const b=mesh(grassGeo,matte([0x61a23e,0x87bb4c,0xa5cb61][i%3]),Math.cos(a)*r,h*.46,Math.sin(a)*r,.085,h,.085,g);
      b.rotation.z=Math.sin(a)*.32;b.rotation.x=Math.cos(a)*.25;
    }
    batchParts(g);return g;
  }
  const source=bunch('Meadow grass food supply'),food=bunch('Dropped meadow grass');
  const home=template.constrainPosition(new THREE.Vector3(4.7,0,2.7),.3);
  source.position.copy(home);food.visible=false;
  inventory.placement.register(source,.30);
  const spawner=createObjectSpawner([source],{delay:0});
  const constrain=p=>template.constrainPosition(p,.23);
  let feeding=null,retry=0;
  // Tapping the grass bunch drops fresh grass in front of a sheep, which walks over and eats it.
  let nextSheep=0,flying=false;
  const carry=createCarry(THREE,scene,{reducedMotion:()=>reducedMotion?.()??false,seconds:.9});
  const spots=[[0,.9],[.9,0],[-.9,0],[0,-.9],[.8,.8],[-.8,.8]];
  function dropGrass(point){
    const p=inventory.placement.resolve(food,point,{radius:.23,margin:.23,ignore:actors.map(a=>a.root)});if(!p)return false;
    const flyer=source.clone(true),from=source.getWorldPosition(new THREE.Vector3());
    flying=true;source.visible=false;
    carry.fly(flyer,from,out=>out.copy(p),()=>{
      flying=false;source.visible=true;
      food.position.copy(p);food.visible=true;food.scale.setScalar(1);spawner.consume(0);
      feeding=null;retry=0;playMeadowSound(playCue,'grass',food);findFeeder();
    },{arc:.8});
    return true;
  }
  function feedSheep(){
    if(food.visible||!source.visible||flying)return false;
    for(let n=0;n<actors.length;n++){
      const a=actors[(nextSheep+n)%actors.length];
      if(!a.root.visible||a.dragging)continue;
      const scale=a.root.scale.x;
      for(const [dx,dz] of spots)if(dropGrass(new THREE.Vector3(a.root.position.x+dx*scale,0,a.root.position.z+dz*scale))){nextSheep=(nextSheep+n+1)%actors.length;return true;}
    }
    return false;
  }
  tapTargets.push({id:'tap-meadow-grass-food',sceneId,object:source,silent:true,enabled:()=>!food.visible&&!flying,onTap:feedSheep});
  function findFeeder(){
    for(const a of nearbyActors(actors,food.position,{position:a=>a.root.position,eligible:a=>a.root.visible&&!a.dragging})){
      const radius=a.root.scale.x*.92;
      const result=findAttractionPosition(THREE,{origin:a.root.position,target:food.position,radius,immediateReach:true,ground,
        constrain:p=>template.constrainPosition(p,a.radius),free:p=>nav.clear(a,p.x,p.z,true)});
      if(!result)continue;
      const path=result.immediate?[]:nav.route(a,result.to,{exact:true,dynamic:true});
      if(!result.immediate&&!path.length)continue;
      a.dance.reset();poseSheep(a);a.path=path;a.blocked=0;feeding={actor:a,time:0,wait:0};return;
    }
  }
  function updateFood(dt){
    if(!food.visible)return;
    if(!feeding){retry-=dt;if(retry<=0){retry=.6;findFeeder();}return;}
    const a=feeding.actor;
    if(!a.root.visible||a.dragging){a.path=[];a.moving=false;poseSheep(a);feeding=null;return;}
    const reach=a.root.scale.x*1.15;
    if(distanceXZ(a.root.position,food.position)>reach){
      feeding.wait+=dt;
      if(!a.path.length||feeding.wait>10){a.path=[];a.moving=false;poseSheep(a);feeding=null;return;}
      movement.followRoute(a,dt);if(a.moving)a.phase+=dt;poseSheep(a);return;
    }
    a.path=[];a.moving=false;
    a.root.rotation.y=smoothTurn(a.root.rotation.y,faceTargetYaw(a.root.position,food.position),dt);
    const previous=feeding.time;feeding.time+=dt;
    if(previous===0||previous<1&&feeding.time>=1)playMeadowSound(playCue,'eat',a.root);
    poseSheep(a,0,Math.min(1,feeding.time*4)*(.8+.2*Math.sin(feeding.time*11)));
    food.scale.setScalar(Math.max(.08,1-feeding.time/2));
    if(feeding.time>=2){food.visible=false;food.scale.setScalar(1);poseSheep(a);feeding=null;}
  }

  for(const id of ['tree-1','tree-2']){
    const tree=byId(id).object,birds=[];
    for(let i=0;i<3;i++){
      const bird=addGroup(THREE,tree,'Meadow bird '+(i+1));
      mesh(round,matte([0x6c9ac9,0xe7b454,0xcf8267][i]),0,0,0,.14,.12,.23,bird);
      mesh(round,matte(0xf0dfb4),0,.06,.16,.105,.105,.13,bird);
      mesh(facet,matte(0xf1a13d),0,.035,.29,.045,.042,.08,bird);
      for(const side of [-1,1])mesh(round,matte(0x342b25),side*.067,.095,.23,.024,.027,.025,bird);
      batchParts(bird);
      mesh(facet,matte(0x795840),0,0,-.23,.08,.04,.15,bird);
      const wings=[-1,1].map(side=>{
        const wing=addGroup(THREE,bird,'Bird wing',side*.10,0,0);
        mesh(round,matte(0x9a795e),side*.13,0,-.02,.20,.035,.105,wing);return wing;
      });
      bird.visible=false;birds.push({bird,wings});
    }
    action(id,tree,5,t=>{
      for(let i=0;i<birds.length;i++){
        const {bird,wings}=birds[i],p=(t-i*.22)/(4.5-i*.22);
        bird.visible=t>0&&p>0&&p<1;if(!bird.visible)continue;
        const a=p*TAU,spread=Math.sin(Math.PI*p);
        bird.position.set(Math.sin(a)*2.1*spread,3.05+spread*(.65+i*.24), (1-Math.cos(a))*1.35*spread);
        bird.rotation.y=a+Math.PI/2;
        wings.forEach((w,j)=>w.rotation.z=(j?1:-1)*Math.sin(t*20+i)*.85*motionAmount());
      }
    });
  }
  for(const id of ['sunflowers-1','sunflowers-2']){
    const root=byId(id).object,plants=root.getObjectsByProperty('name','Sunflower');
    action(id,root,4.6,t=>plants.forEach((p,i)=>{
      const k=t?smoothStep(actionEnvelope(t,4.6,.75,.8)):0;
      p.scale.set(1+.35*k,1+1.05*k,1+.35*k);
      p.rotation.z=Math.sin(t*4.2+i*.65)*.17*k*motionAmount();
    }));
  }
  for(const suffix of ['', '-2']){
  const flowers=byId('flowers-butterfly'+suffix).object,butterfly=flowers.getObjectByName('Butterfly'),perch=butterfly.position.clone();
  const wings=butterfly.getObjectsByProperty('name','Butterfly wing');
  action('flowers-butterfly'+suffix,flowers,5,t=>{
    const p=t/5,a=p*TAU,arc=Math.sin(Math.PI*p);
    butterfly.position.set(perch.x+Math.sin(a)*.95,perch.y+arc*.95,perch.z+(1-Math.cos(a))*.50);
    butterfly.rotation.y=t?a:0;
    wings.forEach((w,i)=>w.rotation.z=(i?1:-1)*(.23+Math.sin(t*22)*.75*arc*motionAmount()));
  });
  }
  for(const suffix of ['', '-2']){
  const mushrooms=byId('mushrooms'+suffix).object,caps=mushrooms.getObjectsByProperty('name','Meadow mushroom');
  action('mushrooms'+suffix,mushrooms,4.4,t=>poseMeadowMushrooms(caps,t));
  }
  function reset(){
    carry.clear();flying=false;source.visible=true;
    actions.forEach(e=>{e.seq.reset();e.pose(0);});
    actors.forEach(a=>{a.path=[];a.moving=false;a.dragging=false;a.phase=0;poseSheep(a);});
    feeding=null;retry=0;source.position.copy(home);spawner.reset();food.visible=false;food.scale.setScalar(1);
  }
  return {tapTargets,dragTargets:[],dropZones:[],
    update(dt){for(const e of actions){if(e.seq.active){e.seq.update(dt);e.pose(e.seq.time);}}updateFood(dt);carry.update(dt);},
    reset,
    captureState(){return {actions:actions.map(e=>e.seq.captureState()),food:food.visible?food.position.toArray():null,
      feeding:feeding?{id:feeding.actor.id,time:feeding.time,wait:feeding.wait,path:feeding.actor.path,phase:feeding.actor.phase}:null};},
    restoreState(state){reset();if(!state)return;
      actions.forEach((e,i)=>{e.seq.restoreState(state.actions?.[i]);e.pose(e.seq.time);});
      if(state.food){food.position.fromArray(state.food);food.visible=true;
        const a=actors.find(a=>a.id===state.feeding?.id);
        if(a){const f=state.feeding;a.path=f.path??[];a.phase=f.phase??0;feeding={actor:a,time:f.time,wait:f.wait};food.scale.setScalar(Math.max(.08,1-f.time/2));}
      }
    }};
}
