import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import {createLittleFarmScene,farmGround} from '../areas/flower-garden/little-farm-scene.js';
import {cameraAnglePose} from '../core/scene-camera.js';

test('Little Farm phase 4A has fixed shelters, visible eggs and free-range animal models',()=>{
  const r=createLittleFarmScene(THREE),s=r.scene;
  assert.equal(r.config.id,'little-farm');
  const names=['Open cow shelter','Chicken coop','Cow 1','Cow 2','Calf','Hen 1','Hen 2','Hen 3','Rooster','Chick 1','Chick 2','Chick 3'];
  for(const name of names){
    const obj=s.getObjectByName(name);assert.ok(obj,name);
    assert.equal(obj.position.y,farmGround(obj.position.x,obj.position.z));
    for(const aspect of [16/9,21/9]){
      const camera=new THREE.PerspectiveCamera(aspect===16/9?68:52,aspect,.05,1000);
      camera.position.set(...r.config.position);camera.lookAt(...r.config.target);camera.updateMatrixWorld();
      const center=new THREE.Box3().setFromObject(obj).getCenter(new THREE.Vector3()).project(camera);
      assert.ok(Math.abs(center.x)<.95&&Math.abs(center.y)<.95,name+' framing');
    }
  }
  assert.equal(s.getObjectByName('Egg nesting rack').children.filter(o=>/^Nest /.test(o.name)).length,3);
  assert.ok(s.getObjectByName('Egg 2-2'));
  assert.ok(s.getObjectByName('Farm soft shadows'));
  assert.notDeepEqual(cameraAnglePose(r.config,0).position,cameraAnglePose(r.config,2).position);
  assert.equal(r.objectQueue.length,0);
  assert.equal(r.tapTargets.length,0);
});
test('Little Farm cloud and wind lifecycle honors reduced motion and restores state',()=>{
  let reduced=false;
  const r=createLittleFarmScene(THREE,{reducedMotion:()=>reduced});
  const cloud=r.dragTargets[0],initial=cloud.object.position.clone();
  r.update(.5);assert.notEqual(cloud.object.position.x,initial.x);
  const state=r.captureState(),saved=cloud.object.position.clone();
  reduced=true;r.update(.5);assert.ok(cloud.object.position.equals(saved));
  r.reset();assert.ok(cloud.object.position.distanceTo(initial)<1e-8);
  r.restoreState(state);assert.ok(cloud.object.position.distanceTo(saved)<1e-8);
});
