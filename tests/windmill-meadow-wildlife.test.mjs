import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import {createWindmillMeadowScene,meadowGround} from '../areas/flower-garden/windmill-meadow-scene.js';
import {createObjectQueue} from '../core/object-queue.js';
import {captureSceneState,restoreSceneState} from '../core/scene-state.js';
const make=()=>createWindmillMeadowScene(THREE);
const tap=(r,id)=>r.tapTargets.find(t=>t.id==='tap-meadow-'+id);
const advance=(r,t)=>{for(let i=0;i<Math.ceil(t*60);i++)r.update(1/60);};
function placed(r){const q=createObjectQueue(r.objectQueue);while(q.current)assert.ok(q.place(q.current,{point:q.current.object.position.clone()}));return q;}
test('sheep stands on hind legs, sways and returns to rest; hidden sheep cannot dance',()=>{
  const r=make(),q=createObjectQueue(r.objectQueue),target=tap(r,'sheep');
  assert.equal(target.onTap(),false);
  while(q.current)assert.ok(q.place(q.current,{point:q.current.object.position.clone()}));
  for(const id of ['sheep','lamb']){
    const t=tap(r,id),rig=t.object.getObjectByName('Sheep dance pivot'),legs=t.object.getObjectsByProperty('name','Sheep leg');
    assert.ok(t.onTap());advance(r,.9);assert.ok(rig.rotation.x< -1.5);
    assert.ok(legs.filter(l=>l.position.z<0).every(l=>l.rotation.x>1.5));
    const sway=rig.rotation.z;advance(r,.4);assert.notEqual(rig.rotation.z,sway);
    advance(r,5);assert.ok(Math.abs(rig.rotation.x)<1e-8);assert.ok(legs.every(l=>Math.abs(l.rotation.x)<1e-8));
  }
});
test('nature reactions are repeatable, serialized, and reset to rest',()=>{
  const r=make();placed(r);
  for(const id of ['tree-1','tree-2','sunflowers-1','sunflowers-2','flowers-butterfly','mushrooms'])assert.ok(tap(r,id).onTap());
  advance(r,1);
  assert.ok(tap(r,'tree-1').object.getObjectByName('Meadow bird 1').visible);
  assert.ok(tap(r,'sunflowers-1').object.getObjectByName('Sunflower').scale.y>1.8);
  assert.ok(tap(r,'flowers-butterfly').object.getObjectByName('Butterfly').position.y>1);
  const caps=tap(r,'mushrooms').object.getObjectsByProperty('name','Meadow mushroom');
  assert.ok(caps.some(c=>c.scale.x>1)&&caps.some(c=>c.scale.x===1));
  const restored=make();restoreSceneState(restored,captureSceneState(r));
  assert.ok(tap(restored,'tree-1').object.getObjectByName('Meadow bird 1').visible);
  advance(restored,5);assert.equal(tap(restored,'tree-1').object.getObjectByName('Meadow bird 1').visible,false);
  assert.equal(tap(restored,'sunflowers-1').object.getObjectByName('Sunflower').scale.y,1);
  assert.equal(tap(restored,'flowers-butterfly').object.getObjectByName('Butterfly').position.y,.81);
  assert.ok(tap(restored,'mushrooms').object.getObjectsByProperty('name','Meadow mushroom').every(c=>c.scale.x===1));
  assert.ok(tap(restored,'tree-1').onTap());
});
test('front-right grass supply is independent of inventory and feeds both sheep on repeat drops',()=>{
  const r=make();placed(r);
  const source=r.dragTargets.find(t=>t.id==='meadow-grass-food'),food=r.dragTargets.find(t=>t.id==='meadow-dropped-grass'),zone=r.dropZones.find(z=>z.id==='meadow-grass-drop');
  assert.ok(source.object.position.x>4&&source.object.position.z>2);
  assert.equal(r.objectQueue.length,14);
  for(const id of ['sheep','lamb']){
    const sheep=tap(r,id).object;
    const before=sheep.position.clone(),point=before.clone().add(new THREE.Vector3(0,0,.35));
    assert.ok(zone.onDrop(source,{point}));
    assert.ok(food.object.visible);
    advance(r,.7);assert.ok(food.object.scale.x<1);
    advance(r,2);assert.ok(!food.object.visible);assert.ok(source.enabled());
    assert.ok(Math.abs(sheep.position.y-meadowGround(sheep.position.x,sheep.position.z))<1e-6);
  }
  const sheep=tap(r,'sheep').object;
  assert.ok(zone.onDrop(source,{point:sheep.position.clone().add(new THREE.Vector3(-2,0,0))}));
  advance(r,5);assert.equal(food.object.visible,false);
  r.reset();assert.equal(food.object.visible,false);
});
