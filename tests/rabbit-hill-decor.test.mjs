import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import { createRabbitHillScene } from '../areas/flower-garden/rabbit-hill-scene.js';
import { validateDragTargets } from '../core/drag-drop.js';

test('rabbit bounds and grouped movable picnic decorations',()=>{
  const r=createRabbitHillScene(THREE,{touch:true,signal:{aborted:false},reducedMotion:()=>false,playCue:()=>{}});
  validateDragTargets(r.dragTargets,r.dropZones,[r.config]);
  const rd=r.dragTargets.find(t=>t.id==='move-rabbit-0'),rz=r.dropZones.find(t=>t.id==='rabbit-reposition-ground');
  const original=rd.object.position.clone();
  const accepted=rz.onDrop(rd,{point:new THREE.Vector3(21,0,-17)});
  if(!accepted)assert.ok(rd.object.position.distanceTo(original)<.001);
  assert.ok(rd.object.position.x<=8.5&&rd.object.position.z>=-4.5);
  const pic=r.dragTargets.find(t=>t.id==='picnic-set'),dz=r.dropZones.find(t=>t.id==='decor-ground'),home=pic.object.position.clone();
  assert.equal(dz.onDrop(pic,{point:new THREE.Vector3(-.4,0,-.4)}),true);
  assert.ok(pic.object.position.distanceTo(home)>1);assert.ok(pic.object.children.length>0);
  assert.equal(r.dragTargets.filter(t=>t.id.startsWith('decor-')).length,4);
  r.reset();assert.ok(pic.object.position.distanceTo(home)<.001);
});

