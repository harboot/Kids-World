import {captureTransform,restoreTransform} from '../../core/scene-state.js';
import { createOrchardTreeModel } from '../../core/objects/trees.js';
import { addGroup } from '../../core/geometry.js';
import { createObjectAction,shakeAngle,easedHop } from '../../core/object-animation.js';
import { distanceXZ } from '../../core/object-attraction.js';

// Area-owned activity: tap a fruit tree, sweep a ground-following basket over apples.
export function addRabbitHillApples(THREE,{scene,mesh,box,round,facet,matte,ground,terrainMesh,playCue,reducedMotion,placement,constrainPosition}) {
  const tx=-4.5,tz=-1.8,ty=ground(tx,tz);
  const {tree,canopy,bark,lightLeaf,trunkRadius}=createOrchardTreeModel(THREE,{parent:scene,mesh,box,round,matte,name:'Rabbit Hill apple tree',x:tx,y:ty,z:tz});
  placement.register(tree,trunkRadius);
  const treeHome=tree.position.clone();
  const red=matte(0xe9503e),gold=matte(0xf4b84b);
  function apple(parent,i){
    const g=addGroup(THREE,parent,'Apple '+i);
    mesh(round,i===4?gold:red,0,0,0,.24,.22,.24,g);
    mesh(box,bark,0,.235,0,.045,.12,.045,g);
    const l=mesh(facet,lightLeaf,.09,.27,0,.12,.045,.07,g);l.rotation.z=.3;
    return g;
  }
  const positions=[[-1.05,.35,.98],[-.48,.88,1.06],[.28,.23,1.17],[1.02,.61,1.02],[.61,1.35,.92]];
  const landing=[[-1.05,1.85],[.05,2.45],[1.25,1.95],[-.4,3.35],[1.0,3.45]];
  const fruits=positions.map(([x,y,z],i)=>{
    const branch=apple(canopy,i);branch.position.set(x,y,z);
    const object=apple(scene,i);object.name='Fallen apple '+i;object.visible=false;
    return {branch,object,state:'branch',start:new THREE.Vector3(),end:new THREE.Vector3(),elapsed:0};
  });
  const basket=addGroup(THREE,scene,'Draggable apple basket');
  const home=new THREE.Vector3(-4.6,ground(-4.6,2.8),2.8);
  const wicker=matte(0xb9793e),rim=matte(0xe7b474);
  mesh(new THREE.CylinderGeometry(.65,.47,.42,16,1,true),wicker,0,.27,0,1,1,1,basket);
  mesh(new THREE.CylinderGeometry(.47,.47,.09,16),wicker,0,.09,0,1,1,1,basket);
  for(const [y,r] of [[.16,.52],[.32,.60],[.48,.65]]){
    const ring=mesh(new THREE.TorusGeometry(r,.045,5,20),rim,0,y,0,1,1,1,basket);ring.rotation.x=Math.PI/2;
  }
  mesh(new THREE.TorusGeometry(.60,.065,7,20,Math.PI),rim,0,.46,0,1,1,1,basket);
  const slots=[[-.24,.48,-.19],[.22,.48,-.18],[0,.48,.21],[-.18,.69,.04],[.20,.69,.06]];
  const stored=slots.map(([x,y,z],i)=>{const f=apple(basket,i);f.position.set(x,y,z);f.scale.setScalar(.86);f.visible=false;return f;});
  const target={id:'hill-apple-basket',sceneId:'rabbit-hill',object:basket,dragSurface:terrainMesh,constrainPosition:p=>constrainPosition(p,.45),
    onDragState(active){dragging=active;},onDragMove(){collectNearby();}};
  const treeTarget={id:'move-apple-tree',sceneId:'rabbit-hill',object:tree,dragSurface:terrainMesh,constrainPosition:p=>constrainPosition(p,.8)};
  placement.register(basket,.65);
  for(const f of fruits)placement.register(f.object,.24,()=>f.state==='fall'?[f.end]:f.state==='ground'?[f.object.position]:[]);
  let dragging=false,count=0;
  const shake=createObjectAction(.85);
  const end=new THREE.Vector3();
  function cue(note){
    if(note===48)playCue?.([[83,{wave:'noise',q:.7,endPitch:72,duration:.32,level:.10,attack:.035}]]);
    else if(note===55)playCue?.([[55,{endPitch:43,duration:.12,level:.14,attack:.006}],
      [69,{wave:'noise',duration:.08,level:.035},.015]]);
    else playCue?.([[note,{duration:.16,level:.08,attack:.015}],
      [note+7,{duration:.22,level:.05,attack:.015},.065]]);
  }
  function collect(f){
    if(!basket.visible||f.state!=='ground'||count>=slots.length)return false;
    f.state='collect';f.elapsed=0;f.start.copy(f.object.position);f.slot=count++;cue(72+f.slot*2);return true;
  }
  function collectNearby(){
    for(const f of fruits){
      if(f.state!=='ground'||distanceXZ(f.object.position,basket.position)>1.05)continue;
      collect(f);
    }
  }
  function shakeTree(){
    const i=fruits.findIndex(f=>f.state==='branch');
    if(!tree.visible||i<0)return false;
    const f=fruits[i], [dx,dz]=landing[i];
    const dest=placement.resolve(f.object,new THREE.Vector3(tree.position.x+dx,0,tree.position.z+dz),{radius:.24,margin:.25});
    if(!dest)return false;
    shake.start({restart:true});cue(48);
    f.branch.getWorldPosition(f.start);f.branch.visible=false;f.object.position.copy(f.start);
    f.end.copy(dest);f.end.y=ground(dest.x,dest.z)+.24;
    f.state='fall';f.elapsed=0;f.object.visible=true;
    return true;
  }
  function resetFruit(){
    shake.reset();count=0;tree.rotation.z=0;
    fruits.forEach(f=>{f.state='branch';f.branch.visible=true;f.object.visible=false;});
    stored.forEach(f=>f.visible=false);
  }
  function reset(){dragging=false;basket.position.copy(home);tree.position.copy(treeHome);resetFruit();}
  reset();
  const fruitTargets=fruits.map((f,i)=>({id:'move-fallen-apple-'+i,sceneId:'rabbit-hill',object:f.object,enabled:()=>f.state==='ground'}));
  return {
    tapTargets:[{id:'hill-apple-tree',sceneId:'rabbit-hill',object:tree,onTap:shakeTree,silent:true}],
    dragTargets:[target,treeTarget,...fruitTargets],
    dropZones:[{id:'hill-apple-basket-drop',sceneId:'rabbit-hill',object:basket,accepts:t=>basket.visible&&fruitTargets.includes(t),onDrop(t,hit){const f=fruits[fruitTargets.indexOf(t)];if(!f||!collect(f))return false;if(hit?.point){f.start.copy(hit.point);f.object.position.copy(hit.point);}return true;}},
      {id:'hill-basket-ground',sceneId:'rabbit-hill',object:terrainMesh,accepts:t=>t===target,
      onDrop(t,hit){const p=placement.resolve(basket,hit.point,{ignore:fruits.filter(f=>f.state==='ground'||f.state==='collect').map(f=>f.object)});if(!p)return false;basket.position.copy(p);collectNearby();return true;}},
      {id:'hill-apple-tree-ground',sceneId:'rabbit-hill',object:terrainMesh,accepts:t=>t===treeTarget,onDrop(t,hit){const p=placement.resolve(tree,hit.point,{margin:.85});if(!p)return false;tree.position.copy(p);return true;}}],
    update(dt){
      shake.update(dt);tree.rotation.z=reducedMotion?.()?0:shakeAngle(shake.remaining,35,.095,shake.remaining);
      for(const f of fruits){
        if(f.state==='fall'){
          f.elapsed+=dt;if(f.elapsed<0)continue;
          const t=Math.min(1,f.elapsed/.85);
          f.object.position.lerpVectors(f.start,f.end,t);
          f.object.position.y=f.start.y+(f.end.y-f.start.y)*t*t;
          if(t===1){f.state='ground';cue(55);}
        } else if(f.state==='collect'){
          f.elapsed+=dt;const t=Math.min(1,f.elapsed/.30);
          basket.updateWorldMatrix(true,false);end.set(...slots[f.slot]);basket.localToWorld(end);
          f.object.position.lerpVectors(f.start,end,t);f.object.position.y+=easedHop(t,.5);
          if(t===1){f.state='stored';f.object.visible=false;stored[f.slot].visible=true;}
        }
      }
      if(dragging)collectNearby();
      // Fruit stays on the ground or in the basket until scene reset.
    },
    captureState(){return {count,shake:shake.remaining,stored:stored.map(f=>f.visible),
      fruits:fruits.map(f=>({state:f.state,elapsed:f.elapsed,slot:f.slot,start:f.start.toArray(),end:f.end.toArray(),branch:f.branch.visible,object:captureTransform(f.object)}))};},
    restoreState(state){
      dragging=false;count=state.count;shake.restore(state.shake);
      stored.forEach((f,i)=>f.visible=state.stored[i]);
      fruits.forEach((f,i)=>{const data=state.fruits[i];f.state=data.state;f.elapsed=data.elapsed;f.slot=data.slot;
        f.start.fromArray(data.start);f.end.fromArray(data.end);f.branch.visible=data.branch;restoreTransform(f.object,data.object);});
    },reset,
  };
}
