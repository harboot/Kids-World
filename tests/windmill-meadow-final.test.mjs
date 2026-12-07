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
  for(const aspect of [4/3,16/9,2.4]){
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

test('close-up meadow retains accessible sky controls and 1.2x photo setting',()=>{
  const r=createWindmillMeadowScene(THREE);
  assert.equal(r.config.framing.verticalFov,48);
  assert.equal(r.config.framing.photoMagnification,1.2);
  const sun=r.scene.getObjectByName('Setting sun'),moon=r.scene.getObjectByName('Meadow moon');
  const check=object=>{
    for(const aspect of [4/3,16/9,2.4]){
      const camera=new THREE.PerspectiveCamera(sceneVerticalFov(aspect,r.config.framing),aspect,.1,100);
      camera.position.set(...r.config.position);camera.lookAt(...r.config.target);camera.updateMatrixWorld(true);
      const p=object.getWorldPosition(new THREE.Vector3()).project(camera);
      assert.ok(Math.abs(p.x)<.94&&Math.abs(p.y)<.94,object.name+' '+aspect);
      if(object===sun||object===moon){
        r.scene.updateMatrixWorld(true);const ray=new THREE.Raycaster();ray.setFromCamera(new THREE.Vector2(p.x,p.y),camera);
        const hit=ray.intersectObjects(r.scene.children,true).find(h=>{for(let n=h.object;n;n=n.parent)if(!n.visible)return false;return true;});
        assert.equal(hit?.object,object,object.name+' must not be obscured by mountains');
      }
    }
  };
  check(sun);
  for(const t of r.dragTargets.filter(t=>t.id.startsWith('move-meadow-cloud-')))check(t.object);
  assert.ok(r.tapTargets.find(t=>t.id==='tap-meadow-sun').onTap());
  for(let i=0;i<100;i++)r.update(.05);
  assert.ok(moon.visible);check(moon);
});

test('wide rear meadow permits independent left and right placement in the close-up view',()=>{
  const r=createWindmillMeadowScene(THREE);
  const left=r.objectQueue.find(e=>e.id==='meadow-tree-1'),right=r.objectQueue.find(e=>e.id==='meadow-tree-2');
  const q=createObjectQueue(r.objectQueue);
  while(q.current){
    const item=q.current,point=item===left?new THREE.Vector3(-13,0,-10):item===right?new THREE.Vector3(13,0,-10):item.object.position.clone();
    assert.ok(q.place(item,{point}),item.id);
  }
  assert.ok(left.object.position.x<-12&&right.object.position.x>12);
  for(const aspect of [4/3,16/9,2.4]){
    const camera=new THREE.PerspectiveCamera(sceneVerticalFov(aspect,r.config.framing),aspect,.1,100);
    camera.position.set(...r.config.position);camera.lookAt(...r.config.target);camera.updateMatrixWorld(true);
    for(const item of [left,right]){
      const b=new THREE.Box3().setFromObject(item.object);
      for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z]){
        const p=new THREE.Vector3(x,y,z).project(camera);
        assert.ok(Math.abs(p.x)<.97&&Math.abs(p.y)<.97,item.id+' '+aspect);
      }
    }
  }
});
