import { createInteractiveClouds } from '../../core/interactive-clouds.js';
import { addGroup } from '../../core/geometry.js';
import { createSquirrelModel } from '../../core/objects/squirrels.js';
import { createWindBladeGeometry } from '../../core/objects/vegetation.js';
import { createObjectAction,wave } from '../../core/object-animation.js';
import { createEnvironmentClock, createInstancedWind } from '../../core/environment-animation.js';

export function addRabbitHillLife(THREE,{scene,mesh,box,round,facet,matte,ground,rand,batchParts,reducedMotion,terrainMesh,placement,constrainPosition}) {
  const clock=createEnvironmentClock(reducedMotion);
  const clouds=createInteractiveClouds(THREE,{scene,sceneId:'rabbit-hill',mesh,matte,round,batchParts,clock,
    positions:[[-10,5.9,-16],[0,6.4,-18],[10,5.8,-16]]});
  // Short, locally anchored instanced blades: one matrix update per batch per frame.
  const blade=createWindBladeGeometry(THREE);
  const blades=[];
  for(let i=0;i<100;i++){
    const x=(rand()-.5)*30,z=-12+rand()*19;
    if(Math.abs(x)<3.3&&z>-3.5&&z<4.6)continue;
    const h=.14+rand()*.20;
    blades.push({x,z,y:ground(x,z),h,phase:rand()*Math.PI*2,lean:(rand()-.5)*.3});
  }
  const grass=new THREE.InstancedMesh(blade,matte(0x5fa34e),blades.length);
  grass.name='Wind animated meadow grass';grass.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  scene.add(grass);
  const poseWind=createInstancedWind(THREE,grass,blades);
  const wingShape=new THREE.SphereGeometry(1,8,5);
  const butterflies=Array.from({length:8},(_,i)=>{
    const root=addGroup(THREE,scene,'Flying butterfly '+i);
    const wings=[-1,1].map(side=>{
      const g=addGroup(THREE,root,'Wing');
      const color=[0xf5ac35,0x8d94ee,0xf284b6,0x64c9d1][i%4];
      mesh(wingShape,matte(color),side*.18,0,0,.23,.035,.17,g);
      mesh(wingShape,matte(color),side*.13,0,.15,.16,.028,.13,g);
      mesh(wingShape,matte(0xffe7a5),side*.20,.038,-.01,.055,.012,.055,g);
      return {g,side};
    });
    mesh(round,matte(0x58463d),0,0,0,.055,.055,.23,root);
    return {root,wings,side:i<4?-1:1,phase:i*2.17,startle:createObjectAction(2.2)};
  });
  const {root:squirrel,body,head,paws,tail}=createSquirrelModel(THREE,{parent:scene,mesh,round,facet,matte,batchParts,name:'Rabbit Hill squirrel',scale:1.75});
  const homeX=-4.6,homeZ=-1.55;
  let dragging=false;
  squirrel.position.set(homeX,ground(homeX,homeZ),homeZ);
  squirrel.rotation.y=.45;
  placement.register(squirrel,.42);
  const reaction=createObjectAction(2);
  function squirrelPose(){
    const time=clock.time;
    const pose=reaction.active&&!dragging?Math.min(1,reaction.progress*10,(1-reaction.progress)*10):0;
    const rise=pose*pose*(3-2*pose);
    body.rotation.x=-.85*rise;
    body.position.y=.11*rise;
    body.position.z=-.12*rise;
    for(const {paw,front} of paws)paw.rotation.x=front?.75*rise:-.35*rise;
    tail.rotation.x=.65*rise;
    tail.rotation.z=wave(time,3,.13);
    head.rotation.x=.25*rise+.04*Math.sin(time*2)*(1-rise);
    head.rotation.y=reducedMotion?.()?0:Math.sin(reaction.progress*Math.PI*2)*.65*rise;
  }
  function pose(){
    const time=clock.time;
    clouds.pose();
    poseWind(time);
    for(const b of butterflies){
      const a=time*.65+b.phase,x=b.side*(4.1+1.25*Math.sin(a)),z=-.6+2.35*Math.cos(a*.87+b.phase);
      // A tapped butterfly flutters faster and loops up in the air, then settles back onto its path.
      const up=b.startle.active?Math.sin(Math.PI*b.startle.progress)**2:0;
      b.root.position.set(x,ground(x,z)+.8+.25*Math.sin(a*2.6)+.9*up,z);
      b.root.rotation.y=Math.atan2(b.side*1.25*Math.cos(a),-2.35*.87*Math.sin(a*.87+b.phase));
      for(const w of b.wings)w.g.rotation.z=wave(time,15+20*up,w.side*.9,b.phase);
    }
  }
  pose();squirrelPose();grass.computeBoundingSphere();grass.boundingSphere.radius+=.5;
  const dragTarget={id:'move-squirrel',sceneId:'rabbit-hill',object:squirrel,dragSurface:terrainMesh,
    constrainPosition:p=>constrainPosition(p,.42),
    onDragState(active){dragging=active;if(active){reaction.reset();squirrelPose();}}};
  return {tapTargets:[{id:'hill-squirrel',sceneId:'rabbit-hill',object:squirrel,onTap(){return squirrel.visible&&!dragging&&reaction.start();}},...butterflies.map((b,i)=>({id:'tap-butterfly-'+i,sceneId:'rabbit-hill',object:b.root,onTap:()=>b.startle.start()})),...clouds.tapTargets],
    dragTargets:[dragTarget],dropZones:[{id:'squirrel-ground',sceneId:'rabbit-hill',object:terrainMesh,
      accepts:t=>t===dragTarget,onDrop(t,hit){const p=placement.resolve(squirrel,hit.point,{margin:.42});if(!p)return false;squirrel.position.copy(p);return true;}}],
    update(dt){reaction.update(dt);let startled=false;for(const b of butterflies)if(b.startle.active){b.startle.update(dt);startled=true;}if(clock.update(dt)||startled)pose();squirrelPose();},
    captureState(){return {time:clock.time,reaction:reaction.remaining,clouds:clouds.captureState(),startle:butterflies.map(b=>b.startle.remaining)};},
    restoreState(state){clock.restore(state.time);clouds.restoreState(state.clouds);reaction.restore(state.reaction);butterflies.forEach((b,i)=>b.startle.restore(state.startle?.[i]??0));dragging=false;pose();squirrelPose();},
    reset(){clock.reset();clouds.reset();reaction.reset();butterflies.forEach(b=>b.startle.reset());dragging=false;squirrel.position.set(homeX,ground(homeX,homeZ),homeZ);squirrel.rotation.y=.45;pose();squirrelPose();}};
}
