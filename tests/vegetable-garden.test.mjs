import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import {createVegetableGardenScene,vegetableBeds,vegetableGround,vegetablePathX} from '../areas/flower-garden/vegetable-garden-scene.js';
import {sceneVerticalFov} from '../core/scene-framing.js';
import {createObjectQueue} from '../core/object-queue.js';
import {captureSceneState,restoreSceneState} from '../core/scene-state.js';
import {cameraAnglePose} from '../core/scene-camera.js';

test('Vegetable Garden retains six accessible soil beds, dry play terrain and wide framing',()=>{
  const r=createVegetableGardenScene(THREE),s=r.scene;
  assert.equal(r.config.id,'vegetable-garden');
  assert.equal(r.config.title,'Vegetable Garden');
  assert.equal(r.objectQueue.length,27);
  assert.equal(r.tapTargets.length,0);
  assert.equal(r.dragTargets.length,30);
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

test('Phase 5B supplies exactly 27 individually placeable models and one fixed watering can',()=>{
  const r=createVegetableGardenScene(THREE);
  const kinds=r.objectQueue.reduce((counts,{object})=>{
    const k=object.userData.inventoryKind;counts[k]=(counts[k]??0)+1;return counts;
  },{});
  assert.deepEqual(kinds,{greenhouse:1,tomato:2,corn:2,pumpkin:2,cabbage:2,eggplant:1,flowers:2,
    scarecrow:1,well:1,cart:1,basket:2,tree:2,rabbit:2,sparrow:3,snail:2,farmer:1});
  const wateringCan=r.scene.getObjectByName('Garden watering can');assert.ok(wateringCan.visible);
  assert.ok(!r.objectQueue.some(item=>item.object===wateringCan));
  assert.ok(r.tutorial,'automatic CORE inventory hand tutorial');
  const homes=r.objectQueue.map(item=>item.object.position.clone()),q=createObjectQueue(r.objectQueue);
  assert.equal(q.remaining,27);
  assert.ok(r.objectQueue.every(item=>!item.object.visible));
  for(let i=0;i<homes.length;i++){
    const item=q.current;
    assert.equal(item,r.objectQueue[i]);
    assert.ok(q.place(item,{point:homes[i]}),item.id);
    assert.ok(item.object.position.distanceTo(homes[i])<.25,item.id+' unobstructed home');
    assert.equal(item.object.visible,true);
  }
  assert.equal(q.remaining,0);
  assert.ok(r.objectQueue.every(item=>item.object.visible));
  const zone=r.dropZones[0],first=r.dragTargets.find(t=>t.id==='vegetable-greenhouse'),
    cart=r.dragTargets.find(t=>t.id==='vegetable-cart');
  // The cart cannot occupy the greenhouse footprint; return or snap to a free point.
  const old=cart.object.position.clone();
  const accepted=zone.onDrop(cart,{point:first.object.position.clone()});
  if(accepted){
    const delta=cart.object.position.clone().sub(first.object.position);
    assert.ok(Math.abs(delta.x)>=1.32+.79-1e-6||Math.abs(delta.z)>=1.18+1.45-1e-6);
  }else assert.ok(cart.object.position.equals(old));
  const state=captureSceneState(r),rebuilt=createVegetableGardenScene(THREE);
  restoreSceneState(rebuilt,state);
  assert.equal(createObjectQueue(rebuilt.objectQueue).remaining,0);
  assert.deepEqual(rebuilt.objectQueue.map(item=>item.object.position.toArray()),r.objectQueue.map(item=>item.object.position.toArray()));
  q.reset();r.reset();r.update(0);
  assert.ok(r.objectQueue.every(item=>!item.object.visible));
  assert.ok(wateringCan.visible);
});

test('5B models expose independent animation pivots and greenhouse glass remains transparent',()=>{
  const r=createVegetableGardenScene(THREE),s=r.scene;
  for(const name of ['Greenhouse door hinge','Tomato fruit 1','Corn ear','Pumpkin fruit','Cabbage leaf pivot',
    'Eggplant fruit 1','Flower butterfly','Scarecrow arm','Well crank','Well bucket','Well rope','Cart wheel',
    'Harvest contents','Apple fruit 1','Rabbit head','Sparrow wing','Snail retractable body','Farmer straw hat']){
    assert.ok(s.getObjectByName(name),name);
  }
  let transparent=0;
  s.getObjectByName('Greenhouse').traverse(o=>{if(o.isMesh&&o.material.transparent)transparent++;});
  assert.ok(transparent>=6);
  assert.equal(s.getObjectByName('Hidden cabbage caterpillar').visible,false);
  assert.equal(s.getObjectByName('Harvest contents').visible,false);
  assert.ok(s.getObjectByName('Garden farmer').getObjectByName('Farmer straw hat'));
  const finite=new THREE.Vector3();
  for(const {object} of r.objectQueue){
    const box=new THREE.Box3().setFromObject(object);
    assert.ok(box.getSize(finite).toArray().every(v=>Number.isFinite(v)&&v>0),object.name);
  }
});
