import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import {createWaterSurface} from '../core/water-surface.js';
import {createSurfacePlacement} from '../core/surface-placement.js';
import {createSceneTemplate} from '../core/scene-template.js';
import {createObjectQueue} from '../core/object-queue.js';
import {buildDuckPondTerrain} from '../areas/flower-garden/duck-pond-terrain.js';
import {createDuckPondScene} from '../areas/flower-garden/duck-pond-scene.js';

const V=(x,z)=>new THREE.Vector3(x,0,z);
function make(){
  const scene=new THREE.Scene(),ground=()=>.4;
  const template=createSceneTemplate({id:'test-pond',title:'Test pond',renderScene:scene,ground});
  const surface=new THREE.Group();scene.add(surface);
  const water=createWaterSurface(THREE,{parent:surface,boundary:[[-2,-1],[2,-1],[2,1],[-2,1]],center:[0,0],height:.1});
  const policy=createSurfacePlacement(THREE,{constrainArena:template.constrainPosition,ground,water,shoreWidth:.8});
  return {scene,surface,template,water,policy};
}
test('land, water and shore snap to nearest eligible surface and preserve height',()=>{
  const {policy}=make();
  assert.equal(policy.classify(0,0),'water');assert.equal(policy.classify(2.4,0),'shore');assert.equal(policy.classify(3,0),'land');
  const land=policy.constraint('land',.2)(V(0,0));
  assert.ok(policy.allows(land.x,land.z,'land',.2));assert.equal(land.y,.4);
  assert.ok(Math.abs(Math.hypot(land.x,land.z)-2)<.13);
  const wet=policy.constraint('water',.2)(V(5,0));
  assert.ok(policy.allows(wet.x,wet.z,'water',.2));assert.equal(wet.y,.1);
  assert.ok(Math.abs(wet.x-1.8)<.13);
  const corner=policy.constraint('water',.2)(V(5,4));
  assert.ok(policy.allows(corner.x,corner.z,'water',.2));
  assert.ok(corner.distanceTo(new THREE.Vector3(1.8,.1,.8))<.14);
  const shore=policy.constraint('shore',.2)(V(0,0));
  assert.ok(policy.allows(shore.x,shore.z,'shore',.2));assert.equal(shore.y,.4);
  const both=V(2.4,0);assert.equal(policy.constraint(['land','shore'],.2)(both),both);
  assert.equal(both.x,2.4);
  const impossible=V(0,0);assert.equal(policy.constraint('shore',.5)(impossible),null);
  assert.deepEqual(impossible.toArray(),[0,0,0]);
});
test('same surface rule handles inventory and placed roots with collision rejection and valid snapping',()=>{
  const {scene,surface,template,policy}=make();
  const root=new THREE.Group(),other=new THREE.Group();scene.add(root,other);
  other.position.set(1.7,.1,0);policy.collision.register(other,.24);
  const target=policy.createTarget({id:'test-duck',sceneId:'test-pond',object:root,surface,allowed:'water',footprint:.2});
  const zone=policy.createDropZone({id:'pond-drop',sceneId:'test-pond',surface,targets:[target]});
  const result=template.complete({dragTargets:[target],dropZones:[zone],inventory:{order:[target.id],surface}});
  const item=result.objectQueue[0],preview=V(4,0);
  item.constrainPreview(preview);assert.ok(policy.allows(preview.x,preview.z,'water',.2));
  const queue=createObjectQueue(result.objectQueue);
  assert.equal(queue.place(item,{point:V(4,0)}),true);
  assert.ok(policy.allows(root.position.x,root.position.z,'water',.2));
  assert.ok(root.position.distanceTo(other.position)>=.439);
  assert.equal(zone.onDrop(target,{point:V(-6,2)}),true);
  assert.ok(policy.allows(root.position.x,root.position.z,'water',.2));
});
test('Duck Pond has a unified placement surface, irregular boundary and tappable ripples',()=>{
  const scene=new THREE.Scene(),matte=c=>new THREE.MeshLambertMaterial({color:c});
  const {ground,water,placementSurface,terrainMesh,waterMesh}=buildDuckPondTerrain(THREE,{scene,matte});
  assert.equal(terrainMesh.parent,placementSurface);assert.equal(waterMesh.parent,placementSurface);
  const template=createSceneTemplate({id:'duck-pond',title:'Duck Pond',renderScene:scene,ground});
  const policy=createSurfacePlacement(THREE,{constrainArena:template.constrainPosition,ground,water,shoreWidth:.82});
  for(const kind of ['land','shore','water'])for(const [x,z] of [[0,-.65],[7,4],[-8,-4],[3,2]]){
    const snapped=policy.constraint(kind,.2)(V(x,z));assert.ok(snapped,kind);
    assert.ok(policy.allows(snapped.x,snapped.z,kind,.2),kind);
    const bounded=template.constrainPosition(snapped.clone(),.2);
    assert.ok(Math.hypot(snapped.x-bounded.x,snapped.z-bounded.z)<1e-8);
    assert.ok(Math.abs(snapped.y-(kind==='water'?water.height:ground(snapped.x,snapped.z)))<1e-8);
  }
  const result=createDuckPondScene(THREE,{scene:new THREE.Scene()});
  result.objectQueue.find(e=>e.id==='pond-koi').object.visible=false;
  const ripple=result.scene.getObjectByName('Water ripples'),tap=result.tapTargets.find(t=>t.id==='duck-pond-water');
  const before=ripple.children.filter(o=>o.visible).length;
  assert.equal(tap.onTap({hit:{point:V(0,-.65)}}),true);
  assert.equal(ripple.children.filter(o=>o.visible).length,before+1);
  result.update(2);assert.equal(ripple.children.filter(o=>o.visible).length,before);
  result.reset();
  assert.equal(ripple.children.filter(o=>o.visible).length,before);
});
