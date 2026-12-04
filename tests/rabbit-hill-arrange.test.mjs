import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import { createRabbitHillScene } from '../areas/flower-garden/rabbit-hill-scene.js';
import { createHillPlacement } from '../areas/flower-garden/rabbit-hill-placement.js';

test('local footprint placement snaps or rejects overlap',()=>{
  const placement=createHillPlacement(THREE,p=>{p.x=Math.max(-3,Math.min(3,p.x));p.z=Math.max(-3,Math.min(3,p.z));return p;});
  const a=new THREE.Group(),b=new THREE.Group();a.position.x=2;
  placement.register(a,.7);placement.register(b,.8);
  const p=placement.resolve(a,b.position);
  assert.ok(p&&Math.hypot(p.x,p.z)>=1.5-1e-6);
  assert.equal(placement.resolve(a,b.position,{maxSearch:0}),null);
});

test('movable tree, planted carrot regrowth and feeding arc',()=>{
  const r=createRabbitHillScene(THREE,{touch:true,signal:{aborted:false},reducedMotion:()=>false,playCue:()=>{}});
  const tree=r.dragTargets.find(t=>t.id==='move-apple-tree'),treeZone=r.dropZones.find(z=>z.id==='hill-apple-tree-ground');
  const old=tree.object.position.clone();
  assert.equal(treeZone.onDrop(tree,{point:new THREE.Vector3(-.7,0,-3.8)}),true);
  assert.ok(tree.object.position.distanceTo(old)>.5);
  const tap=r.tapTargets.find(t=>t.id==='hill-apple-tree');
  assert.equal(tap.onTap(),true);
  for(let i=0;i<12;i++)r.update(.1);
  assert.equal(r.scene.children.filter(o=>o.name.startsWith('Fallen apple')&&o.visible).length,1);
  r.reset();assert.ok(tree.object.position.distanceTo(old)<.001);
  const src=r.dragTargets[1],zone=r.dropZones.find(z=>z.id==='rabbit-hill-ground');
  assert.equal(src.object.rotation.x,0);
  assert.equal(zone.onDrop(src,{point:new THREE.Vector3(3,0,1)}),true);
  assert.equal(src.object.visible,false);assert.equal(src.enabled(),false);
  const carrot=r.scene.getObjectByName('Rabbit Hill dropped carrot');
  const rabbits=r.tapTargets.filter(t=>t.id.startsWith('rabbit-')).map(t=>t.object);
  const before=rabbits.map(o=>o.position.clone());
  for(let i=0;i<32;i++){
    r.update(.1);
    for(const o of rabbits)assert.ok(Math.hypot(o.position.x-carrot.position.x,o.position.z-carrot.position.z)>.87,'rabbit does not walk through food');
  }
  assert.ok(rabbits.some((o,i)=>o.position.distanceTo(before[i])>.1)||rabbits[4].getObjectByName('Rabbit head').rotation.x>.15);
  assert.equal(src.enabled(),false);
  for(let i=0;i<85;i++)r.update(.1);
  assert.equal(src.object.visible,true);assert.equal(src.enabled(),true);
});
