import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from '../vendor/three.module.min.js';
import { createWorldManager } from '../core/world-manager.js';
import { areas as activeAreas } from '../game.js';


test('Kids World active registry builds only the independent Rabbit Hill scene', async t => {
  assert.deepEqual(Object.keys(activeAreas), ['garden']);
  const camera = new THREE.PerspectiveCamera();
  const worlds = createWorldManager(THREE, { areas: activeAreas, camera, services: { reducedMotion: () => false } });
  t.after(() => worlds.unload());
  const visit = await worlds.load('garden');
  assert.equal(Object.hasOwn(visit, 'viewmodel'), false);
  assert.deepEqual(visit.area.interactiveScenes.map(scene => scene.id), ['rabbit-hill']);
  const { metadata } = await import('../areas/flower-garden/metadata.js');
  assert.equal(metadata.sceneCount, visit.area.interactiveScenes.length);
  assert.ok(visit.area.tapTargets.length >= 3);
  worlds.update(.016, camera.position, .016, { interactiveScene: visit.area.interactiveScenes[0] });
  worlds.reset();
});

