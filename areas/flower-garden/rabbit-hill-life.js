import { addGroup } from '../../core/geometry.js';
import { createSquirrelModel } from '../../core/objects/squirrels.js';
import { createWindBladeGeometry } from '../../core/objects/vegetation.js';
import { createObjectAction } from '../../core/object-animation.js';
import { createEnvironmentClock, wrappedDrift, createInstancedWind } from '../../core/environment-animation.js';

export function addRabbitHillLife(THREE,{scene,mesh,box,round,facet,matte,ground,rand,batchParts,reducedMotion}) {
  const clouds=[[-12,7.6,-14],[0,8.1,-18],[12,7.3,-13]].map(([x,y,z],i)=>{
    const g=addGroup(THREE,scene,'Moving cloud '+i,x,y,z);
    for(const [dx,dy,s] of [[-1.3,0,.95],[0,.25,1.25],[1.3,-.08,.85],[.45,-.12,1]])
      mesh(round,matte(0xf8fcff),dx,dy,0,1.3*s,.61*s,.75*s,g);
    batchParts(g);
    return {g,x,speed:.22+i*.05};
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
  const reaction=createObjectAction(2),clock=createEnvironmentClock(reducedMotion);
  function squirrelPose(){
    const time=clock.time,p=reaction.progress, a=p*Math.PI*2;
    const active=reaction.active&&!reducedMotion?.();
    const x=homeX+(active?.60*Math.sin(a):0),z=homeZ+(active?.42*(1-Math.cos(a)):0);
    squirrel.position.set(x,ground(x,z),z);
    squirrel.rotation.y=active?Math.atan2(.60*Math.cos(a),.42*Math.sin(a)):.45;
    body.position.y=active?.075*Math.sin(a*5)**2:0;
    for(const {paw,side,front} of paws)paw.rotation.x=active?.7*Math.sin(a*5+(side===1?Math.PI:0)+(front?0:Math.PI)):0;
    tail.rotation.z=.13*Math.sin(time*3);
    head.rotation.x=active?0:.08*Math.sin(time*2);
  }
  function pose(){
    const time=clock.time;
    for(const c of clouds)c.g.position.x=wrappedDrift(c.x,time,c.speed,-25,25);
    poseWind(time);
    for(const b of butterflies){
      const a=time*.65+b.phase,x=b.side*(4.1+1.25*Math.sin(a)),z=-.6+2.35*Math.cos(a*.87+b.phase);
      b.root.position.set(x,ground(x,z)+.8+.25*Math.sin(a*2.6),z);
      b.root.rotation.y=Math.atan2(b.side*1.25*Math.cos(a),-2.35*.87*Math.sin(a*.87+b.phase));
      for(const w of b.wings)w.g.rotation.z=w.side*Math.sin(time*15+b.phase)*.9;
    }
  }
  pose();squirrelPose();grass.computeBoundingSphere();grass.boundingSphere.radius+=.5;
  return {tapTargets:[{id:'hill-squirrel',sceneId:'rabbit-hill',object:squirrel,onTap(){return reaction.start();}}],update(dt){reaction.update(dt);if(clock.update(dt))pose();squirrelPose();},reset(){clock.reset();reaction.reset();pose();squirrelPose();}};
}
