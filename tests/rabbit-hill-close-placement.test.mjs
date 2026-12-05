import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import { createObjectPlacement as createHillPlacement } from '../core/object-placement.js';
import { createRabbitHillScene } from '../areas/flower-garden/rabbit-hill-scene.js';

test('touching trunks and rectangular edges are valid but penetration is not',()=>{
 const placement=createHillPlacement(THREE,p=>p);
 const a=new THREE.Group(),b=new THREE.Group(),mat=new THREE.Group();
 placement.register(a,.39);placement.register(b,.35);
 assert.ok(placement.free(b,new THREE.Vector3(.74,0,0)));
 assert.ok(!placement.free(b,new THREE.Vector3(.72,0,0)));
 mat.position.set(4,0,0);placement.register(mat,{halfX:1.28,halfZ:.88});
 assert.ok(placement.free(b,new THREE.Vector3(4,0,1.23)));
 assert.ok(!placement.free(b,new THREE.Vector3(4,0,1.21)));
 const p=placement.resolve(b,new THREE.Vector3(.7,0,0));
 assert.ok(p&&p.x<.82);
});

test('three ground soil circles and stationary nearby rabbit eating',()=>{
 const r=createRabbitHillScene(THREE,{touch:true,signal:{aborted:false},reducedMotion:()=>false,playCue:()=>{}});
 assert.equal(r.scene.children.filter(o=>o.name==='Carrot soil circle').length,3);
 assert.ok(!r.scene.getObjectByName('Planted carrot bed'));
 const rabbit=r.tapTargets.find(t=>t.id==='rabbit-0').object;
 const before=rabbit.position.clone();
 const src=r.dragTargets[1],zone=r.dropZones.find(z=>z.id==='rabbit-hill-ground');
 assert.equal(zone.onDrop(src,{point:new THREE.Vector3(before.x+1.02,0,before.z)}),true);
 const food=r.scene.getObjectByName('Rabbit Hill dropped carrot');
 assert.ok(Math.hypot(food.position.x-before.x,food.position.z-before.z)<=1.24);
 for(let i=0;i<12;i++){r.update(.1);assert.ok(rabbit.position.distanceTo(before)<.001,'nearby rabbit must not hop');}
 assert.ok(rabbit.getObjectByName('Rabbit head').rotation.x>.15);
});
