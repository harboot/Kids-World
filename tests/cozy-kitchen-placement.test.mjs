import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from '../vendor/three.module.min.js';
import { areas } from '../game.js';
import { createObjectQueue } from '../core/object-queue.js';
import { createWorldManager } from '../core/world-manager.js';

test('Kitchen unpacks ten independently placed items and restores their layout', async t => {
  const world = createWorldManager(THREE, { areas, camera: new THREE.PerspectiveCamera(),
    services: { reducedMotion: () => true } });
  t.after(() => world.unload());
  const visit = await world.load('home-decor', { sceneIndex: 2 });
  const kitchen = visit.sceneSession.current;
  const entries = kitchen.objectQueue;
  assert.deepEqual(entries.map(item => item.id), [
    'dining-table', 'dining-chair-1', 'dining-chair-2', 'spice-shelf', 'fridge',
    'sink-cabinet', 'blender-cabinet', 'oven-cabinet', 'stove-cabinet', 'corner-cabinet',
  ]);
  const queue = createObjectQueue(entries);
  assert.ok(entries.every(item => !item.object.visible && item.requireSurfaceHit));
  assert.ok(entries[0].object.getObjectByName('Folded newspaper'));
  while (queue.current) {
    const { id, object } = queue.current;
    if (id === 'spice-shelf') {
      assert.equal(queue.place(queue.current, { point: new THREE.Vector3(0, 0, 0) }), false);
    }
    assert.equal(queue.place(queue.current, { point: object.position.clone() }), true, id);
  }
  const fridge = kitchen.tapTargets.find(target => target.id === 'fridge');
  assert.equal(fridge.onRotate(), true);
  assert.equal(fridge.object.rotation.y, Math.PI / 2);
  const fridgePosition = fridge.object.position.clone();
  world.selectScene(1);
  world.selectScene(2);
  const restored = visit.sceneSession.current;
  assert.equal(createObjectQueue(restored.objectQueue).remaining, 0);
  const restoredFridge = restored.objectQueue.find(item => item.id === 'fridge').object;
  assert.deepEqual(restoredFridge.position.toArray(), fridgePosition.toArray());
  assert.equal(restoredFridge.rotation.y, Math.PI / 2);
});
