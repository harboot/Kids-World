import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import {createDuckPondScene} from '../areas/flower-garden/duck-pond-scene.js';
import {pondPoint} from '../areas/flower-garden/duck-pond-terrain.js';
test('bench faces pond on placement, drag, cancellation and reset',()=>{
  const s=createDuckPondScene(THREE),b=s.dragTargets.find(t=>t.id==='pond-bench');
  const [x,z]=pondPoint(0,0);
  const check=()=>assert.ok(Math.abs(b.object.rotation.y-Math.atan2(x-b.object.position.x,z-b.object.position.z))<1e-8);
  check();
  for(const [a,c] of [[-8,0],[8,0],[0,-5]]){assert.ok(b.place(new THREE.Vector3(a,0,c)));check();}
  const home=b.object.position.clone();
  b.object.position.set(8,0,3);b.onDragMove();check();
  b.object.position.copy(home);b.onDragState(false);check();
  s.reset();check();
});

test('both enlarged benches face the lake and trigger their own seated ride',()=>{
  const rides=[],s=createDuckPondScene(THREE,{startSceneRide:ride=>{rides.push(ride);return true;}});
  const ids=['pond-bench','pond-bench-2'],[x,z]=pondPoint(0,0);
  for(const id of ids){
    const b=s.dragTargets.find(t=>t.id===id),o=b.object;
    assert.equal(o.scale.x,1.3);
    assert.ok(Math.abs(o.rotation.y-Math.atan2(x-o.position.x,z-o.position.z))<1e-8);
    assert.ok(s.tapTargets.find(t=>t.id==='tap-'+id).onTap());
    const eye=new THREE.Vector3(),look=new THREE.Vector3();assert.ok(rides.at(-1).sample(eye,look));
    assert.ok(eye.distanceTo(o.position)<1.6);
  }
  assert.equal(rides.length,2);assert.notEqual(rides[0],rides[1]);
  assert.equal(s.objectQueue.find(e=>e.id==='pond-boat').object.rotation.y,Math.PI/2);
  assert.ok(s.scene.getObjectsByProperty('name','Fixed pond-side tree').filter(o=>o.position.z>12.2).length>=4);
});
