import { createObjectQueue } from '../core/object-queue.js';
import { markSceneIntroCompleted,hasSceneIntroCompleted } from '../core/scene-state.js';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from '../vendor/three.module.min.js';
import { createWorldManager } from '../core/world-manager.js';
import { areas as activeAreas } from '../game.js';


test('Kids World active registry loads Rabbit Hill first and switches to Duck Pond independently', async t => {
  assert.deepEqual(Object.keys(activeAreas), ['flower-garden', 'home-decor', 'wardrobe-concert', 'little-town', 'imagination']);
  const camera = new THREE.PerspectiveCamera();
  const worlds = createWorldManager(THREE, { areas: activeAreas, camera, services: { reducedMotion: () => false } });
  t.after(() => worlds.unload());
  const visit = await worlds.load('flower-garden');
  assert.equal(Object.hasOwn(visit, 'viewmodel'), false);
  assert.deepEqual(visit.sceneSession.entries.map(scene => scene.id), ['rabbit-hill','duck-pond','windmill-meadow','little-farm','vegetable-garden']);
  const { metadata } = await import('../areas/flower-garden/metadata.js');
  assert.equal(metadata.sceneCount, visit.sceneSession.entries.length);
  assert.ok(visit.sceneSession.current.tapTargets.length >= 3);
  worlds.update(.016, camera.position, .016, { interactiveScene: visit.sceneSession.current.config });
  const first = visit.sceneSession.current.config.renderScene;
  worlds.selectScene(1);
  assert.equal(visit.sceneSession.current.config.id, 'duck-pond');
  assert.ok(visit.sceneSession.current.config.renderScene.getObjectByName('Duck Pond water surface'));
  assert.equal(first.children.length, 0);
  const pond = visit.sceneSession.current.config.renderScene;
  worlds.selectScene(2);
  assert.equal(visit.sceneSession.current.config.id, 'windmill-meadow');
  assert.ok(visit.sceneSession.current.config.renderScene.getObjectByName('Windmill Meadow placement terrain'));
  assert.equal(pond.children.length, 0);
  const meadow = visit.sceneSession.current.config.renderScene;
  worlds.selectScene(3);
  assert.equal(visit.sceneSession.current.config.id, 'little-farm');
  assert.ok(visit.sceneSession.current.config.renderScene.getObjectByName('Egg nesting rack'));
  assert.equal(meadow.children.length, 0);
  const farm = visit.sceneSession.current.config.renderScene;
  worlds.selectScene(4);
  assert.equal(visit.sceneSession.current.config.id, 'vegetable-garden');
  assert.ok(visit.sceneSession.current.config.renderScene.getObjectByName('Carrot planting plot'));
  assert.equal(farm.children.length, 0);
  const garden = visit.sceneSession.current.config.renderScene;
  worlds.selectScene(0);
  assert.equal(garden.children.length, 0);
  assert.equal(visit.sceneSession.current.config.id, 'rabbit-hill');
  worlds.reset();
});


test('lazy scene factories isolate lifetime, targets, updates and resources; failed candidates preserve current scene', async t => {
  const calls = [], signals = [], disposed = [];
  const shared = new THREE.BoxGeometry();
  shared.addEventListener('dispose', () => disposed.push('shared'));
  const factory = (id, fail = false) => ({
    id,
    build({ scene, signal, onCleanup }) {
      calls.push('build ' + id);
      signals.push(signal);
      onCleanup(() => calls.push('cleanup ' + id));
      const geometry = fail ? new THREE.BoxGeometry() : shared;
      if (fail) geometry.addEventListener('dispose', () => disposed.push('failed'));
      const material = new THREE.MeshBasicMaterial();
      material.addEventListener('dispose', () => disposed.push(id));
      const object = new THREE.Mesh(geometry, material);
      scene.add(object);
      if (fail) throw new Error('bad scene');
      return {
        config: {id, position:[0,3,8], target:[0,0,0], renderScene:scene},
        tapTargets: [{id:'same-target', sceneId:id, object, onTap(){}}],
        update(){ calls.push('update ' + id); },
        reset(){ calls.push('reset ' + id); },
        unload(){ calls.push('unload ' + id); },
      };
    },
  });
  const metadata = {...activeAreas['flower-garden'], sceneCount:3};
  const entries = [factory('one'), factory('two'), factory('bad', true)];
  const entry = {...metadata, loadModule: async () => ({ default: {...metadata, load:()=>({sceneFactories:entries})} })};
  const worlds = createWorldManager(THREE,{areas:{'flower-garden':entry},camera:new THREE.PerspectiveCamera()});
  t.after(()=>worlds.unload());
  const visit = await worlds.load('flower-garden');
  assert.deepEqual(calls.filter(x=>x.startsWith('build')), ['build one']);
  const first = visit.sceneSession.current;
  worlds.update(.01);
  worlds.selectScene(1);
  assert.equal(signals[0].aborted,true);
  assert.equal(first.config.renderScene.parent,null);
  assert.equal(disposed.includes('shared'),false);
  assert.deepEqual(visit.sceneSession.current.tapTargets.map(x=>x.sceneId),['two']);
  worlds.update(.01);
  assert.deepEqual(calls.filter(x=>x.startsWith('update')),['update one','update two']);
  assert.throws(()=>worlds.selectScene(2),/bad scene/);
  assert.equal(signals[2].aborted,true);
  assert.equal(visit.sceneSession.current.config.id,'two');
  assert.ok(disposed.includes('failed'));
  worlds.reset();
  assert.equal(visit.sceneSession.current.config.id,'one');
  assert.equal(signals[1].aborted,true);
  worlds.unload();
  assert.equal(signals[3].aborted,true);
  assert.equal(disposed.filter(x=>x==='shared').length,1);
});


test('queue-enabled scenes retain layout and progress across scene navigation', async t=>{
  const factories=['one','two'].map(id=>({id,build({scene}){
    const object=new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshBasicMaterial());
    const surface=new THREE.Mesh(new THREE.PlaneGeometry(),new THREE.MeshBasicMaterial());
    scene.add(object,surface);
    return {config:{id,position:[0,3,8],target:[0,0,0],renderScene:scene},
      objectQueue:[{id,object,surface,place(p){object.position.copy(p);return true;}}],
      reset(){object.position.set(0,0,0);}};
  }}));
  const metadata={...activeAreas['flower-garden'],sceneCount:2};
  const entry={...metadata,loadModule:async()=>({default:{...metadata,load:()=>({sceneFactories:factories})}})};
  const worlds=createWorldManager(THREE,{areas:{'flower-garden':entry},camera:new THREE.PerspectiveCamera()});
  const visit=await worlds.load('flower-garden');
  t.after(()=>worlds.unload());
  const first=visit.sceneSession.current,root=first.objectQueue[0].object;
  root.position.set(9,0,9);
  worlds.reset();
  assert.deepEqual(root.position.toArray(),[0,0,0]);
  const queue=createObjectQueue(first.objectQueue);
  assert.equal(queue.place(queue.current,{point:new THREE.Vector3(3,0,2)}),true);
  markSceneIntroCompleted(first);
  worlds.selectScene(1);
  assert.equal(first.config.renderScene.parent,null);
  assert.equal(first.config.renderScene.children.length,0);
  worlds.selectScene(0);
  const rebuilt=visit.sceneSession.current;
  assert.notEqual(rebuilt,first);
  assert.deepEqual(rebuilt.objectQueue[0].object.position.toArray(),[3,0,2]);
  assert.equal(rebuilt.objectQueue[0].object.visible,true);
  assert.equal(createObjectQueue(rebuilt.objectQueue).remaining,0);
  assert.equal(hasSceneIntroCompleted(rebuilt),true);
  worlds.reset();assert.deepEqual(rebuilt.objectQueue[0].object.position.toArray(),[3,0,2]);
  for(let i=0;i<20;i++){
    const previous=visit.sceneSession.current.config.renderScene;
    worlds.selectScene(1);assert.equal(previous.children.length,0);
    const second=visit.sceneSession.current.config.renderScene;
    worlds.selectScene(0);assert.equal(second.children.length,0);
    assert.deepEqual(visit.sceneSession.current.objectQueue[0].object.position.toArray(),[3,0,2]);
  }
  worlds.unload();
  const reloaded=await worlds.load('flower-garden');
  assert.deepEqual(reloaded.sceneSession.current.objectQueue[0].object.position.toArray(),[3,0,2]);
  assert.equal(hasSceneIntroCompleted(reloaded.sceneSession.current),true);
});
