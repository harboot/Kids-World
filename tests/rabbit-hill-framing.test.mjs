import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import { createRabbitHillScene } from '../areas/flower-garden/rabbit-hill-scene.js';
import { sceneVerticalFov } from '../core/scene-framing.js';

test('landscape framing preserves horizontal composition and distributes playable props',()=>{
  const r=createRabbitHillScene(THREE,{touch:true,signal:{aborted:false},reducedMotion:()=>false,playCue:()=>{}});
  r.scene.updateMatrixWorld(true);
  const horizontal=(ar,fov)=>Math.tan(fov*Math.PI/360)*ar;
  assert.equal(sceneVerticalFov(16/9,r.config.framing),62);
  assert.ok(Math.abs(horizontal(2.16,sceneVerticalFov(2.16,r.config.framing))-horizontal(16/9,62))<1e-8);
  for(const aspect of [16/9,2.16,2.4]){
    const c=new THREE.PerspectiveCamera(sceneVerticalFov(aspect,r.config.framing),aspect,.07,115);
    c.position.set(...r.config.position);c.lookAt(...r.config.target);c.updateMatrixWorld();
    const points=r.dragTargets.filter(t=>t.object.visible&&!t.id.startsWith('move-cloud-')).map(t=>{
      const p=t.object.getWorldPosition(new THREE.Vector3());
      if(t.id.startsWith('move-rabbit'))p.y+=.7;
      return p.project(c);
    });
    assert.ok(points.every(p=>Math.abs(p.x)<.9&&Math.abs(p.y)<.85),'all playable target centers stay in frame');
    assert.ok(points.some(p=>p.x<-.55),'left play zone');
    assert.ok(points.some(p=>p.x>.55),'right play zone');
    assert.ok(points.some(p=>Math.abs(p.x)<.15),'center play zone');
  }
});

