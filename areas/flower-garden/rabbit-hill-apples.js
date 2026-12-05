import { addGroup } from '../../core/geometry.js';
import { createObjectAction } from '../../core/object-animation.js';
import { distanceXZ } from '../../core/object-attraction.js';

// Area-owned activity: tap a fruit tree, sweep a ground-following basket over apples.
export function addRabbitHillApples(THREE,{scene,mesh,box,round,facet,matte,ground,terrainMesh,playCue,reducedMotion,placement,constrainPosition}) {
  const tx=-4.5,tz=-1.8,ty=ground(tx,tz);
  const tree=addGroup(THREE,scene,'Rabbit Hill apple tree',tx,ty,tz);
  const bark=matte(0x95623d),leaf=matte(0x5da94a),lightLeaf=matte(0x80c455);
  const trunk=new THREE.CylinderGeometry(.19,.39,2.5,10);
  placement.register(tree,.39);
  const treeHome=tree.position.clone();
  mesh(trunk,bark,0,1.25,0,1,1,1,tree);
  const canopy=addGroup(THREE,tree,'Apple tree crown',0,2.25,0);
  for(const side of [-1,1]){
    const b=mesh(box,bark,side*.48,.03,0,.24,1.25,.25,canopy);b.rotation.z=-side*.65;
  }
  for(const [x,y,z,s] of [[0,1.05,-.25,1.3],[-1,.55,-.1,.95],[1,.6,-.05,1.0],[0,.32,.45,.92],[0,1.58,-.45,.82],[-.7,1.23,-.5,.85],[.78,1.20,-.45,.78]])
    mesh(round,y>1?lightLeaf:leaf,x,y,z,s,s*.86,s*.72,canopy);
  for(const side of [-1,1])mesh(round,bark,side*.25,.12,.16,.34,.17,.30,tree);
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
  function cue(note){playCue?.([[note,{duration:.12,level:.13,wave:'triangle'}]]);}
  function collectNearby(){
    for(const f of fruits){
      if(f.state!=='ground'||distanceXZ(f.object.position,basket.position)>1.05)continue;
      f.state='collect';f.elapsed=0;f.start.copy(f.object.position);f.slot=count++;
      cue(72+f.slot*2);
    }
  }
  function shakeTree(){
    const i=fruits.findIndex(f=>f.state==='branch');
    if(i<0)return false;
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
  return {
    tapTargets:[{id:'hill-apple-tree',sceneId:'rabbit-hill',object:tree,onTap:shakeTree,silent:true}],
    dragTargets:[target,treeTarget],
    dropZones:[{id:'hill-basket-ground',sceneId:'rabbit-hill',object:terrainMesh,accepts:t=>t===target,
      onDrop(t,hit){const p=placement.resolve(basket,hit.point,{ignore:fruits.filter(f=>f.state==='ground'||f.state==='collect').map(f=>f.object)});if(!p)return false;basket.position.copy(p);collectNearby();return true;}},
      {id:'hill-apple-tree-ground',sceneId:'rabbit-hill',object:terrainMesh,accepts:t=>t===treeTarget,onDrop(t,hit){const p=placement.resolve(tree,hit.point,{margin:.85});if(!p)return false;tree.position.copy(p);return true;}}],
    update(dt){
      shake.update(dt);tree.rotation.z=reducedMotion?.()?0:Math.sin(shake.remaining*35)*shake.remaining*.095;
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
          f.object.position.lerpVectors(f.start,end,t);f.object.position.y+=Math.sin(Math.PI*t)*.5;
          if(t===1){f.state='stored';f.object.visible=false;stored[f.slot].visible=true;}
        }
      }
      if(dragging)collectNearby();
      // Fruit stays on the ground or in the basket until scene reset.
    },reset,
  };
}
