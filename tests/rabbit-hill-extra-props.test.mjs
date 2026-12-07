import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import {createRabbitHillScene} from '../areas/flower-garden/rabbit-hill-scene.js';
import {createObjectQueue} from '../core/object-queue.js';
const make=()=>createRabbitHillScene(THREE,{reducedMotion:()=>false});
const get=(r,id)=>r.objectQueue.find(e=>e.id===id).object;
const tap=(r,id)=>r.tapTargets.find(t=>t.id==='tap-'+id).onTap();
const tick=(r,t)=>{for(let i=0;i<Math.round(t*20);i++)r.update(.05);};

test('extra inventory props preserve shared animation and reset independently',()=>{
  const r=make();
  assert.equal(r.objectQueue.length,25);
  assert.equal(r.objectQueue.filter(e=>/^decor-mushrooms/.test(e.id)).length,2);
  const wheels=get(r,'hill-pinwheels');
  const rotors=wheels.getObjectsByProperty('name','Small windmill rotor');
  assert.equal(rotors.length,5);tick(r,.5);const before=rotors[0].rotation.z;
  assert.ok(tap(r,'hill-pinwheels'));tick(r,.5);assert.notEqual(rotors[0].rotation.z,before);
  const lamb=get(r,'hill-lamb'),pivot=lamb.getObjectByName('Sheep dance pivot');
  assert.ok(tap(r,'hill-lamb'));tick(r,1);assert.ok(pivot.rotation.x<-1);
  const a=get(r,'hill-colorful-mushrooms-1'),b=get(r,'hill-colorful-mushrooms-2');
  const cap=a.getObjectByName('Meadow mushroom'),other=b.getObjectByName('Meadow mushroom');
  assert.ok(tap(r,'hill-colorful-mushrooms-1'));tick(r,.5);assert.ok(cap.scale.x>1.5);assert.equal(other.scale.x,1);
  assert.ok(tap(r,'hill-colorful-mushrooms-2'));tick(r,.5);assert.ok(other.scale.x>1.5);
  tick(r,6);assert.equal(Math.abs(pivot.rotation.x),0);assert.equal(cap.scale.x,1);assert.equal(other.scale.x,1);
  r.reset();assert.equal(rotors[0].rotation.z,0);
});

test('large bush shakes, parts, reveals rabbit, restores and can replay',()=>{
  const r=make(),bush=get(r,'hill-peekaboo-shrub'),left=bush.getObjectByName('Peekaboo shrub left'),right=bush.getObjectByName('Peekaboo shrub right'),rabbit=bush.getObjectByName('Peekaboo rabbit');
  assert.equal(rabbit.visible,false);
  assert.ok(tap(r,'hill-peekaboo-shrub'));tick(r,.2);assert.notEqual(bush.getObjectByName('Peekaboo shrub canopy').rotation.z,0);
  tick(r,.42);assert.ok(rabbit.visible&&Math.abs(left.position.x+.70)<.01,'rabbit reaches before the branches separate');
  tick(r,.98);assert.ok(left.position.x<-1&&right.position.x>1&&rabbit.visible);
  for(const side of ['left','right']){
    const paw=bush.getObjectByName('Peekaboo '+side+' paw'),grip=bush.getObjectByName(side[0].toUpperCase()+side.slice(1)+' shrub grip');
    assert.ok(paw.getWorldPosition(new THREE.Vector3()).distanceTo(grip.getWorldPosition(new THREE.Vector3()))<1e-7);
  }
  const rebuilt=make();rebuilt.restoreState(r.captureState());assert.ok(get(rebuilt,'hill-peekaboo-shrub').getObjectByName('Peekaboo rabbit').visible);
  assert.equal(tap(r,'hill-peekaboo-shrub'),false);tick(r,4);assert.equal(rabbit.visible,false);assert.equal(left.position.x,-.70);
  assert.ok(tap(r,'hill-peekaboo-shrub'));r.reset();assert.equal(rabbit.visible,false);
  const q=createObjectQueue(r.objectQueue);assert.equal(tap(r,'hill-peekaboo-shrub'),false);assert.equal(tap(r,'hill-lamb'),false);q.close();
});

test('two short fences snap side by side and can be moved independently',()=>{
  const r=make(),zone=r.dropZones.find(z=>z.id==='hill-extra-ground');
  const one=r.dragTargets.find(t=>t.id==='hill-fence-1'),two=r.dragTargets.find(t=>t.id==='hill-fence-2');
  assert.ok(zone.onDrop(one,{point:new THREE.Vector3(-10,0,-10)}));
  const first=one.object.position.clone();
  assert.ok(zone.onDrop(two,{point:new THREE.Vector3(first.x+2.1,0,first.z+.1)}));
  assert.ok(Math.abs(two.object.position.x-first.x-1.92)<1e-7);assert.equal(two.object.position.z,first.z);
  assert.ok(zone.onDrop(two,{point:new THREE.Vector3(9,0,-10)}));assert.ok(one.object.position.equals(first));
});
