import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import { createRabbitHillScene } from '../areas/flower-garden/rabbit-hill-scene.js';
import { sceneVerticalFov } from '../core/scene-framing.js';

test('landscape framing preserves horizontal composition and distributes playable props',()=>{
  const r=createRabbitHillScene(THREE,{touch:true,signal:{aborted:false},reducedMotion:()=>false,playCue:()=>{}});
  r.scene.updateMatrixWorld(true);
  const horizontal=(ar,fov)=>Math.tan(fov*Math.PI/360)*ar;
  assert.equal(sceneVerticalFov(16/9,r.config.framing),48);
  assert.equal(r.config.framing.photoMagnification,1.2);
  assert.ok(Math.abs(horizontal(4/3,sceneVerticalFov(4/3,r.config.framing))-horizontal(16/9,48))<1e-8);
  assert.equal(sceneVerticalFov(2.4,r.config.framing),44);
  for(const aspect of [4/3,16/9,2.16,2.4]){
    const c=new THREE.PerspectiveCamera(sceneVerticalFov(aspect,r.config.framing),aspect,.07,115);
    c.position.set(...r.config.position);c.lookAt(...r.config.target);c.updateMatrixWorld();
    const points=r.dragTargets.filter(t=>t.object.visible&&!t.id.startsWith('move-cloud-')).map(t=>{
      const p=t.object.getWorldPosition(new THREE.Vector3());
      if(t.id.startsWith('move-rabbit'))p.y+=.7;
      return p.project(c);
    });
    assert.ok(points.every(p=>Math.abs(p.x)<.9&&Math.abs(p.y)<.85),'all playable target centers stay in frame');
    assert.ok(points.some(p=>p.x<-.40),'left play zone');
    assert.ok(points.some(p=>p.x>.40),'right play zone');
    assert.ok(points.some(p=>Math.abs(p.x)<.15),'center play zone');
  }
});


test('wide arena allows placement farther left and right without side fence',()=>{
  const r=createRabbitHillScene(THREE,{signal:{aborted:false},reducedMotion:()=>false});
  const fence=r.scene.getObjectByName('Wooden meadow fence');
  r.scene.updateMatrixWorld(true);
  const bounds=new THREE.Box3().setFromObject(fence);
  assert.ok(bounds.max.z-bounds.min.z<.3&&bounds.max.z<-12,'rear fence only, outside play');
  const flower=r.dragTargets.find(t=>t.id==='decor-flower-clump-0');
  const item=r.objectQueue.find(t=>t.id===flower.id);
  const zone=r.dropZones.find(t=>t.id==='decor-ground');
  for(const side of [-1,1]){
    const hit={point:new THREE.Vector3(side*13,0,-11.2)};
    assert.equal(item.place(hit.point,hit),true);
    assert.ok(side*flower.object.position.x>12.5);
    assert.equal(zone.onDrop(flower,hit),true);
    for(const aspect of [4/3,16/9,2.16,2.4]){
      const c=new THREE.PerspectiveCamera(sceneVerticalFov(aspect,r.config.framing),aspect,.07,115);
      c.position.set(...r.config.position);c.lookAt(...r.config.target);c.updateMatrixWorld();
      assert.ok(Math.abs(flower.object.position.clone().project(c).x)<.95);
    }
  }
});

test('close-up homes and sky targets fit the landscape view, including tablets',()=>{
  const r=createRabbitHillScene(THREE,{reducedMotion:()=>false});
  for(const aspect of [4/3,16/9,2.4]){
    const c=new THREE.PerspectiveCamera(sceneVerticalFov(aspect,r.config.framing),aspect,.07,115);
    c.position.set(...r.config.position);c.lookAt(...r.config.target);c.updateMatrixWorld();
    for(const t of r.dragTargets.filter(t=>t.object.visible)){
      const b=new THREE.Box3().setFromObject(t.object);
      for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z]){
        const p=new THREE.Vector3(x,y,z).project(c);
        assert.ok(Math.abs(p.x)<.98&&Math.abs(p.y)<.98,t.id+' '+aspect);
      }
    }
  }
});

test('large trees can be placed independently in both extended rear corners',()=>{
  const r=createRabbitHillScene(THREE,{reducedMotion:()=>false});
  const zone=r.dropZones.find(z=>z.id==='hill-tree-ground');
  for(const [i,side] of [[0,-1],[1,1]]){
    const target=r.dragTargets.find(t=>t.id==='hill-tree-'+i);
    assert.ok(zone.onDrop(target,{point:new THREE.Vector3(side*13,0,-11.2)}));
    assert.ok(side*target.object.position.x>12);
    for(const aspect of [4/3,16/9,2.4]){
      const c=new THREE.PerspectiveCamera(sceneVerticalFov(aspect,r.config.framing),aspect,.07,115);
      c.position.set(...r.config.position);c.lookAt(...r.config.target);c.updateMatrixWorld();
      const b=new THREE.Box3().setFromObject(target.object);
      for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z]){
        const p=new THREE.Vector3(x,y,z).project(c);
        assert.ok(Math.abs(p.x)<.98&&Math.abs(p.y)<.98,target.id+' '+aspect);
      }
    }
  }
});
