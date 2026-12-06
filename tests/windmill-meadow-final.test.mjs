import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import {createWindmillMeadowScene} from '../areas/flower-garden/windmill-meadow-scene.js';
import {createSceneIntro} from '../core/cinematic.js';
import {createObjectQueue} from '../core/object-queue.js';
import {hasSceneIntroCompleted} from '../core/scene-state.js';
import {sceneVerticalFov} from '../core/scene-framing.js';

test('meadow five-second opening previews wildlife and mechanics, resets, and mounts inventory once',()=>{
  let rides=0,ready=0,opacity,queue;
  const r=createWindmillMeadowScene(THREE,{startSceneRide:()=>rides++});
  const homes=r.objectQueue.map(e=>e.object.position.clone());
  const sheep=r.objectQueue[2].object.getObjectByName('Sheep dance pivot');
  const sunflower=r.objectQueue[4].object.getObjectByName('Sunflower');
  const wing=r.objectQueue[0].object.getObjectByName('Windmill sail').parent;
  const intro=createSceneIntro({setOpacity:a=>opacity=a});
  intro.mount(r,()=>{ready++;queue=createObjectQueue(r.objectQueue);});
  assert.equal(r.intro.duration,5);assert.equal(intro.waiting,true);assert.ok(intro.start());
  let danced=false,grew=false,turned=false;
  for(let i=0;i<89;i++){
    intro.update(.05);r.update(.05);
    danced ||= Math.abs(sheep.rotation.x)>.5;
    grew ||= sunflower.scale.y>1.4;
    turned ||= Math.abs(wing.rotation.z)>.1;
  }
  assert.ok(danced&&grew&&turned);
  assert.equal(ready,0);assert.equal(rides,0);
  intro.update(.06);assert.equal(ready,1);assert.equal(opacity,1);
  assert.equal(queue.remaining,14);
  assert.ok(r.objectQueue.every((e,i)=>!e.object.visible&&e.object.position.distanceTo(homes[i])<1e-8));
  assert.ok(Math.abs(sheep.rotation.x)<1e-8);assert.equal(sunflower.scale.y,1);
  intro.update(.5);assert.equal(intro.active,false);assert.equal(opacity,0);
  assert.ok(hasSceneIntroCompleted(r));
  intro.mount(r,()=>ready++);assert.equal(ready,2);assert.equal(intro.active,false);
  queue.close();
});

test('meadow assembled homes and fixed food remain within landscape camera framing',()=>{
  const r=createWindmillMeadowScene(THREE);
  r.scene.updateMatrixWorld(true);
  const objects=[...r.objectQueue.map(e=>e.object),r.scene.getObjectByName('Meadow grass food supply')];
  for(const aspect of [16/9,2.4]){
    const camera=new THREE.PerspectiveCamera(sceneVerticalFov(aspect,r.config.framing),aspect,.1,100);
    camera.position.set(...r.config.position);camera.lookAt(...r.config.target);camera.updateMatrixWorld(true);
    for(const object of objects){
      const b=new THREE.Box3().setFromObject(object);
      for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z]){
        const p=new THREE.Vector3(x,y,z).project(camera);
        assert.ok(Math.abs(p.x)<.92&&Math.abs(p.y)<.92,object.name+' '+aspect+' '+p.toArray());
      }
    }
  }
});
