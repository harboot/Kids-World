import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from '../vendor/three.module.min.js';
import { createWorldManager } from '../core/world-manager.js';
import { areas as activeAreas } from '../game.js';


test('Kids World active registry builds only the independent Rabbit Hill scene', async t => {
  assert.deepEqual(Object.keys(activeAreas), ['flower-garden']);
  const camera = new THREE.PerspectiveCamera();
  const worlds = createWorldManager(THREE, { areas: activeAreas, camera, services: { reducedMotion: () => false } });
  t.after(() => worlds.unload());
  const visit = await worlds.load('flower-garden');
  assert.equal(Object.hasOwn(visit, 'viewmodel'), false);
  assert.deepEqual(visit.sceneSession.entries.map(scene => scene.id), ['rabbit-hill']);
  const { metadata } = await import('../areas/flower-garden/metadata.js');
  assert.equal(metadata.sceneCount, visit.sceneSession.entries.length);
  assert.ok(visit.sceneSession.current.tapTargets.length >= 3);
  worlds.update(.016, camera.position, .016, { interactiveScene: visit.sceneSession.current.config });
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
