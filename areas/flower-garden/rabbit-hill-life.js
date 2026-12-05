import { addGroup } from '../../core/geometry.js';

export function addRabbitHillLife(THREE,{scene,mesh,box,round,facet,matte,ground,rand,batchParts,reducedMotion}) {
  const clouds=[[-12,7.6,-14],[0,8.1,-18],[12,7.3,-13]].map(([x,y,z],i)=>{
    const g=addGroup(THREE,scene,'Moving cloud '+i,x,y,z);
    for(const [dx,dy,s] of [[-1.3,0,.95],[0,.25,1.25],[1.3,-.08,.85],[.45,-.12,1]])
      mesh(round,matte(0xf8fcff),dx,dy,0,1.3*s,.61*s,.75*s,g);
    batchParts(g);
    return {g,x,speed:.22+i*.05};
  });
  // Short, locally anchored instanced blades: one matrix update per batch per frame.
  const blade=new THREE.ConeGeometry(1,1,3);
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
  const dummy=new THREE.Object3D();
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
  // A small red squirrel with articulated paws and a bushy tail.
  const squirrel=addGroup(THREE,scene,'Rabbit Hill squirrel');
  squirrel.scale.setScalar(1.75);
  const body=addGroup(THREE,squirrel,'Squirrel body');
  const coat=matte(0xb76f39),cream=matte(0xe6b67f),dark=matte(0x302924);
  mesh(round,coat,0,.23,-.04,.16,.20,.28,body);
  mesh(round,cream,0,.21,.13,.12,.15,.15,body);
  const head=addGroup(THREE,body,'Squirrel head',0,.37,.15);
  mesh(round,coat,0,0,0,.15,.16,.145,head);
  mesh(round,cream,0,-.045,.13,.09,.07,.09,head);
  mesh(facet,dark,0,-.02,.205,.035,.027,.025,head);
  const paws=[];
  for(const side of [-1,1]){
    mesh(facet,coat,side*.09,.15,-.025,.05,.10,.05,head);
    mesh(round,dark,side*.115,.035,.09,.025,.032,.024,head);
    for(const front of [true,false]){
      const paw=addGroup(THREE,body,'Squirrel paw',side*.11,.15,front?.14:-.19);
      mesh(round,coat,0,-.07,.025,.065,.10,.11,paw);
      batchParts(paw);paws.push({paw,side,front});
    }
  }
  const tail=addGroup(THREE,body,'Bushy tail',0,.20,-.27);
  mesh(round,coat,0,.17,-.13,.18,.30,.18,tail).rotation.x=-.35;
  mesh(round,matte(0xc98243),0,.42,-.12,.16,.23,.15,tail).rotation.x=.30;
  batchParts(head);batchParts(body);batchParts(tail);
  const homeX=-4.6,homeZ=-1.55;
  let reaction=0,time=0;
  function squirrelPose(){
    const p=1-reaction/2, a=p*Math.PI*2;
    const active=reaction>0&&!reducedMotion?.();
    const x=homeX+(active?.60*Math.sin(a):0),z=homeZ+(active?.42*(1-Math.cos(a)):0);
    squirrel.position.set(x,ground(x,z),z);
    squirrel.rotation.y=active?Math.atan2(.60*Math.cos(a),.42*Math.sin(a)):.45;
    body.position.y=active?.075*Math.sin(a*5)**2:0;
    for(const {paw,side,front} of paws)paw.rotation.x=active?.7*Math.sin(a*5+(side===1?Math.PI:0)+(front?0:Math.PI)):0;
    tail.rotation.z=.13*Math.sin(time*3);
    head.rotation.x=active?0:.08*Math.sin(time*2);
  }
  function pose(){
    for(const c of clouds)c.g.position.x=((c.x+time*c.speed+25)%50)-25;
    blades.forEach((b,i)=>{
      const lean=b.lean+.22*Math.sin(time*2.1+b.x*.65+b.z*.33+b.phase*.3);
      dummy.position.set(b.x+Math.sin(lean)*b.h*.35,b.y+b.h*.46,b.z);
      dummy.rotation.set(.06*Math.sin(time*1.7+b.phase),0,-lean);
      dummy.scale.set(.065,b.h,.065);dummy.updateMatrix();grass.setMatrixAt(i,dummy.matrix);
    });grass.instanceMatrix.needsUpdate=true;
    for(const b of butterflies){
      const a=time*.65+b.phase,x=b.side*(4.1+1.25*Math.sin(a)),z=-.6+2.35*Math.cos(a*.87+b.phase);
      b.root.position.set(x,ground(x,z)+.8+.25*Math.sin(a*2.6),z);
      b.root.rotation.y=Math.atan2(b.side*1.25*Math.cos(a),-2.35*.87*Math.sin(a*.87+b.phase));
      for(const w of b.wings)w.g.rotation.z=w.side*Math.sin(time*15+b.phase)*.9;
    }
  }
  pose();squirrelPose();grass.computeBoundingSphere();grass.boundingSphere.radius+=.5;
  return {tapTargets:[{id:'hill-squirrel',sceneId:'rabbit-hill',object:squirrel,onTap(){if(reaction>0)return false;reaction=2;}}],update(dt){reaction=Math.max(0,reaction-dt);if(!reducedMotion?.()){time+=dt;pose();}squirrelPose();},reset(){time=0;reaction=0;pose();squirrelPose();}};
}
