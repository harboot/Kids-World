import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import {createRabbitHillScene} from '../areas/flower-garden/rabbit-hill-scene.js';
import {createObjectQueue,validateObjectQueue} from '../core/object-queue.js';

test('Rabbit Hill queues every durable movable root, preserves activities and resets',()=>{
  const r=createRabbitHillScene(THREE,{touch:true,signal:{aborted:false},reducedMotion:()=>true});
  const entries=validateObjectQueue(r.objectQueue,r.scene);
  assert.equal(entries.length,13);
  assert.equal(entries.length,r.dragTargets.filter(t=>!t.id.includes('carrot')).length);
  for(const item of entries){
    const target=r.dragTargets.find(t=>t.id===item.id);
    for(const [x,z] of [[100,100],[-100,100],[100,-100],[-100,-100],[0,0]]){
      const expected=new THREE.Vector3(x,0,z),actual=expected.clone();
      target.constrainPosition(expected);item.constrainPreview(actual);
      assert.deepEqual(actual.toArray(),expected.toArray(),item.id);
    }
  }
  const queue=createObjectQueue(entries);
  assert.ok(entries.every(e=>!e.object.visible));
  assert.equal(r.tapTargets.find(t=>t.id==='hill-apple-tree').onTap(),false);
  assert.equal(r.tapTargets.find(t=>t.id==='rabbit-0').onTap(),false);
  assert.equal(r.tapTargets.find(t=>t.id==='hill-squirrel').onTap(),false);
  r.update(.1);
  assert.equal(queue.place(entries[1],{point:new THREE.Vector3()}),false);
  assert.equal(queue.place(queue.current,{point:new THREE.Vector3(NaN,0,100)}),false);
  assert.equal(queue.remaining,13);
  assert.equal(entries.filter(e=>e.id.startsWith('hill-tree-')).length,2);
  assert.ok(!r.dragTargets.some(e=>e.id==='decor-crate'));
  const positions=[[100,-100],[-6,0],[6,0],[-2,1],[-5,2],[5,1],[-3,-1],[3,-1],[-2,3],[-1,0],[0,2],[2,1],[4,-2]];
  for(const [x,z] of positions){
    const item=queue.current;
    assert.equal(queue.place(item,{point:new THREE.Vector3(x,0,z)}),true,item.id);
    assert.equal(item.object.visible,true);
    r.update(.1);
  }
  assert.equal(queue.current,null);
  const rabbit=entries.find(e=>e.id==='move-rabbit-0').object;
  const home=rabbit.position.clone();
  r.update(1);
  assert.equal(rabbit.position.x,home.x);assert.equal(rabbit.position.z,home.z);
  assert.equal(r.tapTargets.find(t=>t.id==='hill-squirrel').onTap(),true);
  queue.close();r.reset();
  const again=createObjectQueue(entries);
  assert.equal(again.remaining,13);
  assert.ok(entries.every(e=>!e.object.visible));
  again.close();
});
