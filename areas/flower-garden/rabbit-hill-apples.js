import { addGroup } from '../../core/geometry.js';

// Area-owned activity: tap a fruit tree, sweep a ground-following basket over apples.
export function addRabbitHillApples(THREE,{scene,mesh,box,round,facet,matte,ground,terrainMesh,playCue,reducedMotion}) {
  const tx=-4.5,tz=-1.8,ty=ground(tx,tz);
  const tree=addGroup(THREE,scene,'Rabbit Hill apple tree',tx,ty,tz);
  const bark=matte(0x95623d),leaf=matte(0x5da94a),lightLeaf=matte(0x80c455);
  const trunk=new THREE.CylinderGeometry(.23,.39,2.5,8);
  mesh(trunk,bark,0,1.25,0,1,1,1,tree);
  const canopy=addGroup(THREE,tree,'Apple tree crown',0,2.25,0);
  for(const side of [-1,1]){
    const b=mesh(box,bark,side*.48,.03,0,.24,1.25,.25,canopy);b.rotation.z=-side*.65;
  }
  for(const [x,y,z,s] of [[0,1.05,0,1.4],[-1,.55,.2,1.05],[1,.6,.15,1.1],[0,.45,.75,1.05],[0,1.45,-.45,1]])
    mesh(round,y>1?lightLeaf:leaf,x,y,z,s,s*.9,s*.82,canopy);
  const red=matte(0xe9503e),gold=matte(0xf4b84b);
  function apple(parent,i){
    const g=addGroup(THREE,parent,'Apple '+i);
    mesh(round,i===4?gold:red,0,0,0,.24,.22,.24,g);
    mesh(box,bark,0,.235,0,.045,.12,.045,g);
    const l=mesh(facet,lightLeaf,.09,.27,0,.12,.045,.07,g);l.rotation.z=.3;
    return g;
  }
  const positions=[[-.96,.3,.89],[-.45,.8,1.05],[.28,.25,1.08],[.92,.64,.95],[.62,1.25,.9]];
  const landing=[[-5.55,.05],[-4.45,.65],[-3.25,.15],[-4.9,1.55],[-3.5,1.65]];
  const fruits=positions.map(([x,y,z],i)=>{
    const branch=apple(canopy,i);branch.position.set(x,y,z);
    const object=apple(scene,i);object.visible=false;
    return {branch,object,state:'branch',start:new THREE.Vector3(),end:new THREE.Vector3(),elapsed:0};
  });
  const basket=addGroup(THREE,scene,'Draggable apple basket');
  const home=new THREE.Vector3(-3.3,ground(-3.3,3.65),3.65);
  const wicker=matte(0xb9793e),rim=matte(0xe7b474);
  mesh(new THREE.CylinderGeometry(.65,.47,.42,16,1,true),wicker,0,.27,0,1,1,1,basket);
  mesh(new THREE.CylinderGeometry(.47,.47,.09,16),wicker,0,.09,0,1,1,1,basket);
  for(const [y,r] of [[.16,.52],[.32,.60],[.48,.65]]){
    const ring=mesh(new THREE.TorusGeometry(r,.045,5,20),rim,0,y,0,1,1,1,basket);ring.rotation.x=Math.PI/2;
  }
  mesh(new THREE.TorusGeometry(.60,.065,7,20,Math.PI),rim,0,.46,0,1,1,1,basket);
  const slots=[[-.24,.48,-.19],[.22,.48,-.18],[0,.48,.21],[-.18,.69,.04],[.20,.69,.06]];
  const stored=slots.map(([x,y,z],i)=>{const f=apple(basket,i);f.position.set(x,y,z);f.scale.setScalar(.86);f.visible=false;return f;});
  const target={id:'hill-apple-basket',sceneId:'rabbit-hill',object:basket,dragSurface:terrainMesh,
    onDragState(active){dragging=active;},onDragMove(){collectNearby();}};
  let dragging=false,shake=0,count=0,resetTime=0,busy=false;
  const end=new THREE.Vector3();
  function cue(note){playCue?.([[note,{duration:.12,level:.13,wave:'triangle'}]]);}
  function collectNearby(){
    for(const f of fruits){
      if(f.state!=='ground'||Math.hypot(f.object.position.x-basket.position.x,f.object.position.z-basket.position.z)>1.05)continue;
      f.state='collect';f.elapsed=0;f.start.copy(f.object.position);f.slot=count++;
      cue(72+f.slot*2);
    }
  }
  function shakeTree(){
    if(busy)return false;
    busy=true;shake=.85;cue(48);
    fruits.forEach((f,i)=>{
      f.branch.getWorldPosition(f.start);f.branch.visible=false;f.object.position.copy(f.start);
      f.end.set(landing[i][0],ground(...landing[i])+.24,landing[i][1]);
      f.state='fall';f.elapsed=-i*.10;f.object.visible=true;
    });
    return true;
  }
  function resetFruit(){
    busy=false;shake=0;count=0;resetTime=0;tree.rotation.z=0;
    fruits.forEach(f=>{f.state='branch';f.branch.visible=true;f.object.visible=false;});
    stored.forEach(f=>f.visible=false);
  }
  function reset(){dragging=false;basket.position.copy(home);resetFruit();}
  reset();
  return {
    tapTargets:[{id:'hill-apple-tree',sceneId:'rabbit-hill',object:tree,onTap:shakeTree,silent:true}],
    dragTargets:[target],
    dropZones:[{id:'hill-basket-ground',sceneId:'rabbit-hill',object:terrainMesh,accepts:t=>t===target,
      onDrop(t,hit){basket.position.copy(hit.point);collectNearby();return true;}}],
    update(dt){
      shake=Math.max(0,shake-dt);tree.rotation.z=reducedMotion?.()?0:Math.sin(shake*35)*shake*.095;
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
      if(busy&&fruits.every(f=>f.state==='stored')&&!dragging){
        resetTime+=dt;if(resetTime>=3)resetFruit();
      }
    },reset,
  };
}
