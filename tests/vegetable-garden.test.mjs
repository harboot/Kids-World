import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import {createVegetableGardenScene,vegetableBeds,vegetableGround,vegetablePathX} from '../areas/flower-garden/vegetable-garden-scene.js';
import {sceneVerticalFov} from '../core/scene-framing.js';
import {cameraAnglePose} from '../core/scene-camera.js';

test('Vegetable Garden 5A has six accessible empty soil beds, dry play terrain and wide framing',()=>{
  const r=createVegetableGardenScene(THREE),s=r.scene;
  assert.equal(r.config.id,'vegetable-garden');
  assert.equal(r.config.title,'Vegetable Garden');
  assert.equal(r.objectQueue.length,0);
  assert.equal(r.tapTargets.length,0);
  assert.equal(r.dragTargets.length,3);
  const beds=s.getObjectByName('Vegetable Garden planting beds');
  assert.equal(beds.children.length,6);
  assert.ok(s.getObjectByName('Irrigation water surface'));
  assert.ok(s.getObjectByName('Vegetable Garden distant rolling hills'));
  assert.ok(s.getObjectByName('Vegetable Garden soft shadows'));
  s.updateMatrixWorld(true);
  const ray=new THREE.Raycaster();
  const trail=s.getObjectByName('Vegetable Garden winding path');
  ray.set(new THREE.Vector3(vegetablePathX(0),4,0),new THREE.Vector3(0,-1,0));
  assert.ok(ray.intersectObject(trail).length,'trail faces up');
  for(const b of vegetableBeds){
    const mesh=beds.getObjectByName('Planting bed '+b.id);
    assert.ok(mesh);
    assert.equal(mesh.userData.bedId,b.id);
    ray.set(new THREE.Vector3(b.x,4,b.z),new THREE.Vector3(0,-1,0));
    assert.ok(ray.intersectObject(mesh).length,'soil faces up');
    assert.equal(vegetableGround(b.x,b.z),.25);
  }
  for(const aspect of [4/3,16/9,2.4]){
    const camera=new THREE.PerspectiveCamera(sceneVerticalFov(aspect,r.config.framing),aspect,.05,1000);
    camera.position.set(...r.config.position);camera.lookAt(...r.config.target);camera.updateMatrixWorld();
    for(const obj of [...beds.children,...r.dragTargets.map(t=>t.object)]){
      const bounds=new THREE.Box3().setFromObject(obj);
      for(const x of [bounds.min.x,bounds.max.x])for(const y of [bounds.min.y,bounds.max.y])for(const z of [bounds.min.z,bounds.max.z]){
        const point=new THREE.Vector3(x,y,z).project(camera);
        assert.ok(Math.abs(point.x)<.95&&Math.abs(point.y)<.95,obj.name+' framing '+aspect);
      }
    }
  }
  assert.notDeepEqual(cameraAnglePose(r.config,0).position,cameraAnglePose(r.config,2).position);
});

test('Vegetable Garden clouds can move, pause, reset and restore through CORE',()=>{
  let reduced=false;
  const r=createVegetableGardenScene(THREE,{reducedMotion:()=>reduced});
  const cloud=r.dragTargets[0],initial=cloud.object.position.clone();
  r.update(1);
  assert.notEqual(cloud.object.position.x,initial.x);
  const next=cloud.object.position.clone();next.x+=2;
  assert.ok(cloud.onDropPosition(cloud.constrainPosition(next)));
  const saved=cloud.object.position.clone(),snapshot=r.captureState();
  reduced=true;r.update(1);assert.ok(cloud.object.position.equals(saved));
  r.reset();assert.ok(cloud.object.position.distanceTo(initial)<1e-8);
  r.restoreState(snapshot);assert.ok(cloud.object.position.distanceTo(saved)<1e-8);
  const rebuilt=createVegetableGardenScene(THREE);
  rebuilt.restoreState(snapshot);assert.ok(rebuilt.dragTargets[0].object.position.distanceTo(saved)<1e-8);
});
