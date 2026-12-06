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
