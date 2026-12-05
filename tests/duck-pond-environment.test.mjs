import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import { createDuckPondScene } from '../areas/flower-garden/duck-pond-scene.js';
import { pondGround,pondPoint,pondRadius,POND_WATER_Y } from '../areas/flower-garden/duck-pond-terrain.js';
import { cameraAnglePose } from '../core/scene-camera.js';
import { STANDARD_SCENE } from '../core/scene-template.js';

test('Duck Pond has continuous shoreline, distinct terrain and fixed environment',()=>{
  const scene=new THREE.Scene();
  const result=createDuckPondScene(THREE,{scene});
  assert.equal(result.config.id,'duck-pond');
  assert.equal(result.config.renderScene,scene);
  const terrain=scene.getObjectByName('Duck Pond terrain and looping path');
  const water=scene.getObjectByName('Duck Pond water surface');
  assert.ok(terrain?.isMesh&&water?.isMesh);
  assert.ok(scene.getObjectByName('Arched wooden bridge'));
  const fence=scene.getObjectByName('Pond garden fence');
  assert.ok(fence);
  const fenceBounds=new THREE.Box3().setFromObject(fence);
  assert.ok(fenceBounds.max.z<-6.5);
  assert.equal(result.config.framing.verticalFov,68);
  assert.ok(pondGround(0,-.65)<POND_WATER_Y);
  for(let i=0;i<80;i++){
    const [x,z]=pondPoint(i*Math.PI/40);
    assert.ok(Math.abs(pondRadius(x,z)-1)<1e-8);
    assert.ok(Math.abs(pondGround(x,z)-POND_WATER_Y)<1e-8);
  }
  const pos=water.geometry.attributes.position;
  for(let i=0;i<pos.count;i++)assert.ok(Math.abs(pos.getY(i)-POND_WATER_Y)<1e-6);
  const normal=water.geometry.attributes.normal;
  for(let i=0;i<normal.count;i++)assert.ok(normal.getY(i)>.99);
  assert.deepEqual(result.config.position,[...STANDARD_SCENE.position]);
  assert.notDeepEqual(cameraAnglePose(result.config,0).position,cameraAnglePose(result.config,2).position);
});
test('Duck Pond ambient animation resets and restores scene-owned state',()=>{
  let reduced=false;
  const scene=new THREE.Scene(),result=createDuckPondScene(THREE,{scene,reducedMotion:()=>reduced});
  const cloud=scene.getObjectByName('Drifting pond cloud'),x=cloud.position.x;
  result.update(.5);assert.notEqual(cloud.position.x,x);
  const state=result.captureState(),next=cloud.position.x;
  result.reset();assert.equal(cloud.position.x,x);
  result.restoreState(state);assert.equal(cloud.position.x,next);
  reduced=true;result.update(.5);assert.equal(cloud.position.x,next);
});

test('expanded pond reaches the foreground, fixed tree trunks stay outside play and food is on right bank',()=>{
  const r=createDuckPondScene(THREE),scene=r.scene;
  const camera=new THREE.PerspectiveCamera(62,16/9,.05,1000);
  camera.position.set(...r.config.position);camera.lookAt(...r.config.target);camera.updateMatrixWorld();
  const [x,z]=pondPoint(Math.PI/2);
  assert.ok(z>5.5);
  assert.ok(new THREE.Vector3(x,POND_WATER_Y,z).project(camera).y<-.98);
  const food=scene.getObjectByName('Duck food supply'),p=food.position;
  assert.ok(pondRadius(p.x,p.z)>1.03);
  const projected=p.clone().project(camera);
  assert.ok(projected.x>.65&&projected.x<.94);
  assert.ok(r.dragTargets.filter(t=>t.id.startsWith('pond-food-')).length===1);
  const trees=[...scene.getObjectsByProperty('name','Fixed pond-side tree'),];
  assert.ok(trees.length>6);
  for(const {position:{x,z}} of trees)assert.ok(z< -6.2||z>4.5||Math.abs(x)>Math.min(9.5,(9.5-z)*1.12));
  assert.equal(r.objectQueue.filter(e=>e.id.includes('tree')||e.id.includes('willow')).length,3);
});

test('soft shadows follow movable pond objects and hide unplaced objects',()=>{
  const r=createDuckPondScene(THREE),overlay=r.scene.getObjectByName('Duck Pond soft object shadows');
  assert.ok(overlay?.isMesh&&overlay.material.transparent);
  assert.equal(overlay.material.depthWrite,false);
  const a=overlay.geometry.attributes.position,initial=Array.from(a.array);
  const turtle=r.objectQueue.find(e=>e.id==='pond-turtle').object;
  turtle.visible=false;r.update(.05);
  const collapsed=Array.from(a.array);
  assert.notDeepEqual(collapsed,initial);
  turtle.visible=true;turtle.position.x+=.6;r.update(.05);
  assert.notDeepEqual(Array.from(a.array),collapsed);
  r.reset();assert.deepEqual(Array.from(a.array),initial);
});
