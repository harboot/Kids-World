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
  assert.ok(scene.getObjectByName('Pond garden fence'));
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
