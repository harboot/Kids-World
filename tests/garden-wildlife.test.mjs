import assert from 'node:assert/strict';
import {test} from 'node:test';
import * as THREE from '../vendor/three.module.min.js';
import {addGardenWildlife,duckPose,sheepPose,squirrelPose,FROG_PADS} from '../areas/flower-garden/garden-wildlife.js';
import {POND,pondDistance,createTerrain} from '../areas/flower-garden/garden-terrain.js';
const ground=createTerrain(45,58).getTerrainHeight;
test('duck family stays in water away from bridge; frog pads are on water',()=>{
  for(let i=0;i<4;i++)for(let t=0;t<120;t+=.1){
    const p=duckPose(i,t,{});assert.ok(pondDistance(p.x,p.z)<.95);
    assert.ok(Math.abs(p.x-POND.x)>1.8);assert.ok(ground(p.x,p.z)<POND.waterY);
  }
  for(const [x,z] of FROG_PADS){assert.ok(pondDistance(x,z)<.95);assert.ok(ground(x,z)<POND.waterY);}
});
test('sheep remain on back hill and squirrel climbs and returns',()=>{
  for(let t=0;t<120;t+=.1)for(let i=0;i<2;i++){const p=sheepPose(i,t,ground,{});assert.ok(p.y>2);assert.ok(p.z<27);}
  const p=squirrelPose(11,ground,{});assert.ok(p.y-ground(p.x,p.z)>1.8);
  assert.deepEqual(squirrelPose(0,ground,{}),squirrelPose(16,ground,{}));
});
test('wildlife counts, instancing, reset, reduced motion and cleanup',()=>{
  const scene=new THREE.Scene();let still=false;
  const flowerBeds=Array.from({length:17},(_,i)=>[i-8,5,1.5,1.5,0]);
  const life=addGardenWildlife(THREE,{scene,getTerrainHeight:ground,flowerBeds,reducedMotion:()=>still});
  const root=scene.getObjectByName('Flower Garden ambient wildlife');
  assert.equal(root.children.filter(o=>o.isInstancedMesh).length,5);
  assert.equal(root.children.filter(o=>o.name.startsWith('Duckling')).length,3);
  assert.equal(root.children.filter(o=>o.name.startsWith('Hill sheep')).length,2);
  const duck=root.getObjectByName('Mother duck'),start=duck.position.clone();
  life.update(1,{x:-14,y:1.6,z:13});assert.ok(!duck.position.equals(start));
  life.reset();assert.ok(duck.position.equals(start));
  still=true;life.update(1,null);assert.ok(duck.position.equals(start));
  life.unload();assert.equal(root.parent,null);
});
