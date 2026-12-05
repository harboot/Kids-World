import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import { createRabbitHillScene } from '../areas/flower-garden/rabbit-hill-scene.js';
import { validateTapTargets } from '../core/tap-interactions.js';
import { validateDragTargets } from '../core/drag-drop.js';
test('Rabbit Hill exposes three rabbits and three planted carrots in an independent scene', () => {
  const controller = new AbortController();
  const hill = createRabbitHillScene(THREE,{touch:false,signal:controller.signal,reducedMotion:()=>false,playCue:()=>{}});
  validateTapTargets(hill.tapTargets,[hill.config]);
  validateDragTargets(hill.dragTargets,hill.dropZones,[hill.config]);
  assert.equal(hill.tapTargets.filter(t=>/^rabbit-\d+$/.test(t.id)).length,3);
  assert.equal(hill.dragTargets.filter(t=>/^rabbit-carrot-\d+$/.test(t.id)).length,3);
  hill.update(.016);
  hill.reset();
  controller.abort();
});

test('Rabbit Hill contains only planted carrot supply, not legacy patch or tray', () => {
  const hill = createRabbitHillScene(THREE,{signal:new AbortController().signal});
  assert.equal(hill.scene.getObjectByName('Carrot patch'),undefined);
  assert.equal(hill.scene.getObjectByName('Rabbit feeding tray'),undefined);
  assert.equal(hill.scene.getObjectByName('Carrot patch marker'),undefined);
  const soil = hill.scene.children.filter(o=>o.name==='Carrot soil circle');
  assert.equal(soil.length,3);
  const rabbits = hill.tapTargets.filter(t=>/^rabbit-\d+$/.test(t.id));
  const homes = rabbits.map(t=>t.object.position.clone());
  for (const target of rabbits) assert.notEqual(target.onTap(),false);
  hill.update(.4);
  assert.notDeepEqual(rabbits[0].object.position.toArray(),homes[0].toArray());
  assert.ok(rabbits[1].object.getObjectByName('Rabbit body').rotation.x<0);
  assert.notEqual(rabbits[2].object.getObjectByName('Rabbit head').rotation.x,0);
  hill.reset();
  rabbits.forEach((target,i)=>assert.deepEqual(target.object.position.toArray(),homes[i].toArray()));
});

test('carrot feeding consumes a planted carrot and returns rabbits to their homes', () => {
  const hill = createRabbitHillScene(THREE,{signal:new AbortController().signal,reducedMotion:()=>true});
  const target = hill.dragTargets.find(t=>t.id==='rabbit-carrot-0');
  const zone = hill.dropZones.find(t=>t.id==='rabbit-hill-ground');
  const rabbit = hill.tapTargets.find(t=>t.id==='rabbit-0').object;
  const home = rabbit.position.clone();
  // Place the carrot near the first rabbit, but clear of its footprint.
  const hit = {point: new THREE.Vector3(home.x+1.3,0,home.z)};
  assert.equal(zone.onDrop(target,hit),true);
  assert.equal(target.object.visible,false);
  hill.update(.016);
  const dropped = hill.scene.getObjectByName('Rabbit Hill dropped carrot');
  assert.equal(dropped.visible,true);
  for(let i=0;i<180;i++)hill.update(.05);
  assert.equal(dropped.visible,false);
  assert.equal(target.object.visible,true);
  assert.ok(rabbit.position.distanceTo(home)<1e-6);
});

test('squirrel can be moved, stands for two seconds and retains its placed location',()=>{
  const hill=createRabbitHillScene(THREE,{signal:new AbortController().signal,reducedMotion:()=>false});
  const tap=hill.tapTargets.find(t=>t.id==='hill-squirrel');
  const drag=hill.dragTargets.find(t=>t.id==='move-squirrel');
  const zone=hill.dropZones.find(z=>z.id==='squirrel-ground');
  assert.equal(tap.object,drag.object);
  const home=tap.object.position.clone();
  assert.equal(zone.onDrop(drag,{point:new THREE.Vector3(0,0,2)}),true);
  const moved=tap.object.position.clone();assert.ok(moved.distanceTo(home)>1);
  const body=tap.object.getObjectByName('Squirrel body');
  assert.equal(tap.onTap(),true);hill.update(.25);assert.ok(body.rotation.x<-.5);
  hill.update(1.5);assert.ok(body.rotation.x<-.5);hill.update(.25);assert.ok(Math.abs(body.rotation.x)<1e-8);
  assert.deepEqual(tap.object.position.toArray(),moved.toArray());
  hill.reset();assert.deepEqual(tap.object.position.toArray(),home.toArray());
  const soil=hill.scene.children.filter(o=>o.name==='Carrot soil circle');
  assert.ok(soil.every(o=>o.position.x>2.5));
  const carrots=hill.dragTargets.filter(t=>/^rabbit-carrot-\d+$/.test(t.id));
  assert.ok(carrots.every((t,i)=>Math.abs(t.object.position.x-soil[i].position.x)<1e-6));
});
