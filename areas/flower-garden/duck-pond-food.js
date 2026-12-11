import { addGroup } from '../../core/geometry.js';
import { createObjectSpawner } from '../../core/object-spawner.js';

// A single fixed grain bowl on the right bank.
// Restocking is immediate and remains independent of the 7-item inventory.
export function createDuckFood(THREE,{scene,mesh,box,round,facet,matte,batchParts,ground,water,placementSurface,surfacePlacement}){
  const tray=addGroup(THREE,scene,'Duck food supply',9.2,ground(9.2,-2.1),-2.1);
  mesh(box,matte(0x986442),0,.075,0,.80,.15,.64,tray);
  mesh(box,matte(0xd7aa75),0,.16,0,.75,.025,.59,tray);
  const bowlGeo=new THREE.CylinderGeometry(.28,.24,.075,16);
  const grains=[0xecc568,0xc89142,0xffdd8c,0xc4a15c];
  function portion(parent,x,y,z,name){
    const root=addGroup(THREE,parent,name,x,y,z);
    for(let i=0;i<7;i++){
      const angle=i*2.399963,r=i===0?0:.13+(i%3)*.025;
      const piece=mesh(i%2?round:facet,matte(grains[i%4]),Math.cos(angle)*r,.043+(i%2)*.025,Math.sin(angle)*r,.085,.051,.061,root);
      piece.rotation.y=angle;piece.rotation.z=.19*(i%3-1);
    }
    batchParts(root);return root;
  }
  const sources=[0].map((x,i)=>{
    mesh(bowlGeo,matte(0xe9c999),x,.206,0,1,1,1,tray);
    return portion(scene,x+tray.position.x,tray.position.y+.25,tray.position.z,'Duck grain portion '+(i+1));
  });
  batchParts(tray);
  // Invisible, enlarged tap area covering the whole tray and bowl (the grain alone is too small to hit).
  const hit=mesh(box,new THREE.MeshBasicMaterial({visible:false}),0,.5,0,1.7,1,1.3,tray);
  hit.name='Duck food tap area';
  surfacePlacement.collision.register(tray,{halfX:.40,halfZ:.34});
  const spawner=createObjectSpawner(sources,{delay:0});
  const dropped=portion(scene,0,water.height+.026,0,'Floating duck food');
  dropped.visible=false;
  // Food may touch a duck's beak, but it must not be buried under a bridge/lily.
  const constrain=surfacePlacement.constraint('water',.17);
  const sourceTargets=sources.map((object,i)=>({id:'pond-food-'+i,sceneId:'duck-pond',object,dragSurface:placementSurface,
    enabled:()=>spawner.ready(i),constrainPosition:p=>{const next=constrain(p,.17);if(next)next.y=water.height+.026;return next;}}));
  const floatingTarget={id:'pond-floating-food',sceneId:'duck-pond',object:dropped,dragSurface:placementSurface,
    enabled:()=>dropped.visible,constrainPosition:p=>{const next=constrain(p,.17);if(next)next.y=water.height+.026;return next;}};
  function place(point,ignore){
    const p=surfacePlacement.collision.resolve(dropped,point,{radius:.17,margin:.17,ignore,constrainPosition:constrain});
    if(!p)return false;
    dropped.position.set(p.x,water.height+.026,p.z);dropped.scale.setScalar(1);dropped.visible=true;
    return true;
  }
  return {tray,sources,dropped,spawner,sourceTargets,floatingTarget,place,
    reset(){spawner.reset();dropped.visible=false;dropped.scale.setScalar(1);}};
}
