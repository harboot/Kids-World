import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import {createWindmillMeadowScene,meadowGround} from '../areas/flower-garden/windmill-meadow-scene.js';
import {createObjectQueue,validateObjectQueue} from '../core/object-queue.js';
import {captureSceneState,restoreSceneState} from '../core/scene-state.js';
import {createObjectPreviewCamera} from '../core/renderer.js';

const make=()=>createWindmillMeadowScene(THREE,{reducedMotion:()=>true});
const ids=['windmill','pinwheels','sheep','lamb','sunflowers-1','sunflowers-2','tree-1','tree-2','swing-tree','kite-child','mushrooms','flowers-butterfly','wind-chimes','scarecrow','windmill-2','pinwheels-2','sheep-2','mushrooms-2','flowers-butterfly-2','wind-chimes-2'].map(x=>'meadow-'+x);
test('all twenty meadow objects have group previews and future animation pivots',()=>{
  const r=make(),items=validateObjectQueue(r.objectQueue,r.scene);
  assert.deepEqual(items.map(e=>e.id),ids);
  const [mill,pins,sheep,lamb,sun1,sun2,,,swing,kid,,flowers]=items.map(e=>e.object);
  assert.equal(mill.getObjectsByProperty('name','Windmill sail').length,4);
  const rotors=pins.getObjectsByProperty('name','Small windmill rotor');
  assert.equal(rotors.length,5);
  assert.equal(new Set(rotors.map(rotor=>rotor.parent.scale.x)).size,5);
  assert.ok(lamb.scale.x<sheep.scale.x);
  for(const object of [sheep,lamb])assert.equal(object.getObjectsByProperty('name','Sheep leg').length,4);
  for(const object of [sun1,sun2])assert.equal(object.getObjectsByProperty('name','Sunflower').length,7);
  assert.ok(swing.getObjectByName('Swing pivot'));
  assert.ok(kid.getObjectByName('rightShoulder')&&kid.getObjectByName('Kite flight pivot')&&kid.getObjectByName('Kite string'));
  assert.equal(flowers.getObjectsByProperty('name','Butterfly wing').length,2);
  for(const item of items){
    const model=item.object.clone(true);model.position.set(0,0,0);model.visible=true;
    for(const aspect of [1,16/9,2.4])assert.ok(createObjectPreviewCamera(THREE,model,aspect),item.id);
    model.traverse(n=>{if(n.isInstancedMesh)n.dispose();});
  }
});

test('queue hides models, accepts all homes, handles collision and restores placement',()=>{
  const r=make(),items=r.objectQueue,homes=items.map(e=>e.object.position.clone()),q=createObjectQueue(items);
  assert.ok(items.every(e=>!e.object.visible));
  const zone=r.dropZones[0];
  for(let i=0;i<items.length;i++){
    assert.equal(q.current,items[i]);
    assert.equal(q.place(q.current,{point:homes[i]}),true,items[i].id);
  }
  assert.equal(q.remaining,0);
  assert.ok(items.every(e=>e.object.visible));
  const mill=items[0].object,sheep=items[2].object,t=r.dragTargets.find(t=>t.id===items[2].id);
  assert.equal(zone.onDrop(t,{point:mill.position.clone()}),true);
  assert.ok(Math.hypot(mill.position.x-sheep.position.x,mill.position.z-sheep.position.z)>=1.98-1e-6);
  const flower=r.dragTargets.find(t=>t.id===items[4].id);
  assert.equal(zone.onDrop(flower,{point:sheep.position.clone()}),true);
  assert.ok(flower.object.position.distanceTo(sheep.position)<1e-6);
  for(const item of items){
    const p=item.object.position;assert.ok(Math.abs(p.y-meadowGround(p.x,p.z))<1e-7);
  }
  const snapshot=captureSceneState(r),rebuilt=make();
  restoreSceneState(rebuilt,snapshot);const restored=createObjectQueue(rebuilt.objectQueue);
  assert.equal(restored.remaining,0);
  for(let i=0;i<items.length;i++)assert.deepEqual(rebuilt.objectQueue[i].object.position.toArray(),items[i].object.position.toArray());
  q.close();restored.close();r.reset();
  for(let i=0;i<items.length;i++)assert.ok(items[i].object.position.distanceTo(homes[i])<1e-7);
});

test('large movable shadow disappears in inventory and follows placement',()=>{
  const r=make(),q=createObjectQueue(r.objectQueue),mesh=r.scene.getObjectByName('Sunset shadows toward camera');
  r.update(.01);const hidden=mesh.geometry.attributes.position.array.slice();
  assert.equal(q.place(q.current,{point:new THREE.Vector3(-5,0,-4)}),true);
  r.update(.01);assert.notDeepEqual(mesh.geometry.attributes.position.array,hidden);
  const visible=mesh.geometry.attributes.position.array.slice();
  const t=r.dragTargets.find(t=>t.id===ids[0]);r.dropZones[0].onDrop(t,{point:new THREE.Vector3(4,0,-4)});
  r.update(.01);assert.notDeepEqual(mesh.geometry.attributes.position.array,visible);
});

test('formerly depth-limited meadow props can be placed and dragged to foreground',()=>{
  for(const [key,margin] of [['windmill',2],['tree-1',1.1],['tree-2',1.2],['swing-tree',2],['kite-child',1.4]]){
    const r=make(),q=createObjectQueue(r.objectQueue),id='meadow-'+key;
    // Place each preceding queue entry at home, but keep it out of the foreground.
    while(q.current.id!==id){
      assert.ok(q.place(q.current,{point:q.current.object.position.clone()}));
    }
    const entry=q.current,target=r.dragTargets.find(t=>t.id===id);
    const front=new THREE.Vector3(0,0,4.5);
    assert.ok(q.place(entry,{point:front}),id);
    assert.ok(entry.object.position.z>2,id);
    assert.ok(entry.object.position.z<=4.5-margin+1e-7,id);
    assert.ok(r.dropZones[0].onDrop(target,{point:new THREE.Vector3(-2,0,4.5)}),id);
    assert.ok(entry.object.position.z>2,id);
    assert.ok(Math.abs(entry.object.position.y-meadowGround(entry.object.position.x,entry.object.position.z))<1e-7);
    q.close();
  }
});

test('added meadow items each have a working tap target and independent model',()=>{
  const r=make();
  for(const key of ['windmill','pinwheels','sheep','mushrooms','flowers-butterfly','wind-chimes']){
    const first=r.objectQueue.find(e=>e.id==='meadow-'+key),second=r.objectQueue.find(e=>e.id==='meadow-'+key+'-2');
    assert.notEqual(first.object,second.object);
    const tap=r.tapTargets.find(t=>t.id==='tap-'+second.id);
    assert.equal(tap.object,second.object);assert.ok(tap.onTap(),key);
  }
  r.update(.5);r.reset();
});
