import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import {createRabbitHillScene} from '../areas/flower-garden/rabbit-hill-scene.js';
import {createObjectQueue,validateObjectQueue} from '../core/object-queue.js';

test('Rabbit Hill queues every durable movable root, preserves activities and resets',()=>{
  const r=createRabbitHillScene(THREE,{touch:true,signal:{aborted:false},reducedMotion:()=>true});
  const entries=validateObjectQueue(r.objectQueue,r.scene);
  assert.equal(entries.length,25);
  assert.equal(entries.length,r.dragTargets.filter(t=>!t.id.includes('carrot')&&!t.id.startsWith('move-cloud-')&&!t.id.startsWith('move-fallen-apple-')).length);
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
  assert.equal(queue.remaining,25);
  assert.equal(entries.filter(e=>e.id.startsWith('hill-tree-')).length,2);
  assert.ok(!r.dragTargets.some(e=>e.id==='decor-crate'));
  const positions=[[100,-100],[-6,0],[6,0],[-2,1],[-5,2],[5,1],[-3,-1],[3,-1],[-2,3],[-1,0],[0,2],[2,1],[4,-2],[0,-3],[-4,-3],[4,2],[0,3],[-10,-9],[-6,-8],[-3,-8],[0,-8],[3,-8],[6,-8],[9,-8],[12,-9]];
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
  assert.equal(again.remaining,25);
  assert.ok(entries.every(e=>!e.object.visible));
  again.close();
});

test('all 25 inventory model silhouettes fit the square preview independent of aspect ratio',async()=>{
  const {createObjectPreviewCamera,OBJECT_PREVIEW_FILL}=await import('../core/renderer.js');
  const r=createRabbitHillScene(THREE,{touch:true,signal:{aborted:false},reducedMotion:()=>true});
  const queue=createObjectQueue(r.objectQueue);
  for(const item of r.objectQueue){
    const model=item.object.clone(true);model.position.set(0,0,0);model.visible=true;
    for(const aspect of [16/9,2.4,1]){
      const camera=createObjectPreviewCamera(THREE,model,aspect);
      assert.ok(camera,item.id);
      const bounds=new THREE.Box2(),v=new THREE.Vector3(),instance=new THREE.Matrix4();
      model.traverseVisible(node=>{
        if(!node.isMesh)return;
        const positions=node.geometry.attributes.position;
        for(let n=0;n<(node.isInstancedMesh?node.count:1);n++){
          if(node.isInstancedMesh)node.getMatrixAt(n,instance);
          for(let i=0;i<positions.count;i++){
            v.fromBufferAttribute(positions,i);
            if(node.isInstancedMesh)v.applyMatrix4(instance);
            v.applyMatrix4(node.matrixWorld).project(camera);
            assert.ok(v.z>=-1&&v.z<=1,item.id+' depth');
            bounds.expandByPoint(new THREE.Vector2(v.x*Math.max(1,aspect),v.y*Math.max(1,1/aspect)));
          }
        }
      });
      const size=bounds.getSize(new THREE.Vector2());
      const fill=Math.max(size.x,size.y)/2;
      assert.ok(Math.abs(fill-OBJECT_PREVIEW_FILL)<1e-6,item.id+' fill '+fill);
      const center=bounds.getCenter(new THREE.Vector2());
      assert.ok(Math.abs(center.x)<1e-6&&Math.abs(center.y)<1e-6,item.id+' center');
    }
    model.traverse(node=>{if(node.isInstancedMesh)node.dispose();});
  }
  queue.close();
});
