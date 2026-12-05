import { addGroup } from '../../core/geometry.js';
import { createSquirrelModel } from '../../core/objects/squirrels.js';
import { createWindBladeGeometry } from '../../core/objects/vegetation.js';
import { createObjectAction } from '../../core/object-animation.js';
import { createEnvironmentClock, wrappedDrift, createInstancedWind } from '../../core/environment-animation.js';

export function addRabbitHillLife(THREE,{scene,mesh,box,round,facet,matte,ground,rand,batchParts,reducedMotion,terrainMesh,placement,constrainPosition}) {
  const clouds=[[-12,7.6,-14],[0,8.1,-18],[12,7.3,-13]].map(([x,y,z],i)=>{
    const g=addGroup(THREE,scene,'Moving cloud '+i,x,y,z);
    for(const [dx,dy,s] of [[-1.3,0,.95],[0,.25,1.25],[1.3,-.08,.85],[.45,-.12,1]])
      mesh(round,matte(0xf8fcff),dx,dy,0,1.3*s,.61*s,.75*s,g);
    batchParts(g);
    return {g,x,initialX:x,y,z,dragging:false,speed:.22+i*.05};
  });
  // Short, locally anchored instanced blades: one matrix update per batch per frame.
  const blade=createWindBladeGeometry(THREE);
  const blades=[];
  for(let i=0;i<100;i++){
    const x=(rand()-.5)*19,z=-6+rand()*13;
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
    return {root,wings,side:i<4?-1:1,phase:i*2.17};
  });
  const {root:squirrel,body,head,paws,tail}=createSquirrelModel(THREE,{parent:scene,mesh,round,facet,matte,batchParts,name:'Rabbit Hill squirrel',scale:1.75});
  const homeX=-4.6,homeZ=-1.55;
  let dragging=false;
  squirrel.position.set(homeX,ground(homeX,homeZ),homeZ);
  squirrel.rotation.y=.45;
  placement.register(squirrel,.42);
  const reaction=createObjectAction(2),clock=createEnvironmentClock(reducedMotion);
  function squirrelPose(){
    const time=clock.time;
    const pose=reaction.active&&!dragging?Math.min(1,reaction.progress*10,(1-reaction.progress)*10):0;
    const rise=pose*pose*(3-2*pose);
    body.rotation.x=-.85*rise;
    body.position.y=.11*rise;
    body.position.z=-.12*rise;
    for(const {paw,front} of paws)paw.rotation.x=front?.75*rise:-.35*rise;
    tail.rotation.x=.65*rise;
    tail.rotation.z=.13*Math.sin(time*3);
    head.rotation.x=.25*rise+.04*Math.sin(time*2)*(1-rise);
    head.rotation.y=reducedMotion?.()?0:Math.sin(reaction.progress*Math.PI*2)*.65*rise;
  }
  function pose(){
    const time=clock.time;
    for(const c of clouds)if(!c.dragging)c.g.position.x=wrappedDrift(c.x,time,c.speed,-25,25);
    poseWind(time);
    for(const b of butterflies){
      const a=time*.65+b.phase,x=b.side*(4.1+1.25*Math.sin(a)),z=-.6+2.35*Math.cos(a*.87+b.phase);
      b.root.position.set(x,ground(x,z)+.8+.25*Math.sin(a*2.6),z);
      b.root.rotation.y=Math.atan2(b.side*1.25*Math.cos(a),-2.35*.87*Math.sin(a*.87+b.phase));
      for(const w of b.wings)w.g.rotation.z=w.side*Math.sin(time*15+b.phase)*.9;
    }
  }
  pose();squirrelPose();grass.computeBoundingSphere();grass.boundingSphere.radius+=.5;
  const dragTarget={id:'move-squirrel',sceneId:'rabbit-hill',object:squirrel,dragSurface:terrainMesh,
    constrainPosition:p=>constrainPosition(p,.42),
    onDragState(active){dragging=active;if(active){reaction.reset();squirrelPose();}}};
  const cloudTargets=clouds.map((c,i)=>({id:'move-cloud-'+i,sceneId:'rabbit-hill',object:c.g,
    constrainPosition(p){p.x=Math.max(-25,Math.min(25,p.x));p.y=c.y;p.z=c.z;return p;},
    onDragState(active){c.dragging=active;},
    onDropPosition(p){c.x=p.x-clock.time*c.speed;c.g.position.x=p.x;return true;}}));
  return {tapTargets:[{id:'hill-squirrel',sceneId:'rabbit-hill',object:squirrel,onTap(){return squirrel.visible&&!dragging&&reaction.start();}}],
    dragTargets:[dragTarget,...cloudTargets],dropZones:[{id:'squirrel-ground',sceneId:'rabbit-hill',object:terrainMesh,
      accepts:t=>t===dragTarget,onDrop(t,hit){const p=placement.resolve(squirrel,hit.point,{margin:.42});if(!p)return false;squirrel.position.copy(p);return true;}}],
    update(dt){reaction.update(dt);if(clock.update(dt))pose();squirrelPose();},
    captureState(){return {time:clock.time,reaction:reaction.remaining,clouds:clouds.map(c=>c.x)};},
    restoreState(state){clock.restore(state.time);clouds.forEach((c,i)=>{c.x=state.clouds?.[i]??c.initialX;c.dragging=false;});reaction.restore(state.reaction);dragging=false;pose();squirrelPose();},
    reset(){clock.reset();clouds.forEach(c=>{c.x=c.initialX;c.dragging=false;});reaction.reset();dragging=false;squirrel.position.set(homeX,ground(homeX,homeZ),homeZ);squirrel.rotation.y=.45;pose();squirrelPose();}};
}

