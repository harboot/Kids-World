import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from '../vendor/three.module.min.js';
import { createObjectQueue } from '../core/object-queue.js';
import { captureSceneState, restoreSceneState } from '../core/scene-state.js';
import { createStorageBathroomScene } from '../areas/home-decor/storage-bathroom-scene.js';

test('storage box placement stays inside the storage room and a carton follows its rack', () => {
  const storage = createStorageBathroomScene({ THREE, scene: new THREE.Scene(), reducedMotion: () => true });
  const queue = createObjectQueue(storage.objectQueue);
  const point = (x, y, z) => new THREE.Vector3(x, y, z);
  const place = (x, y, z) => assert.equal(queue.place(queue.current, { point: point(x, y, z) }), true);
  const [rack, carton] = storage.objectQueue;
  assert.deepEqual(storage.objectQueue.map(item => item.id), ['storage-rack', 'cardboard-box', 'storage-chest', 'broom', 'bucket']);
  place(5, 0, -2);
  assert.ok(rack.object.position.x + .77 < 1.2);
  storage.update(0);
  const top = point(rack.object.position.x, 1.5, rack.object.position.z);
  const ray = new THREE.Raycaster(top.clone().add(point(0, 2, 0)), point(0, -1, 0));
  carton.surface.updateWorldMatrix(true, true);
  const hit = ray.intersectObject(carton.surface, true)[0];
  assert.ok(hit.point.distanceTo(top) < 1e-8);
  assert.equal(queue.place(carton, hit), true);

  const [floorZone, shelfZone] = storage.dropZones;
  const [rackTarget, cartonTarget] = storage.dragTargets;
  assert.ok(floorZone.onDrop(rackTarget, { point: point(-4, 0, 1) }));
  storage.update(0);
  assert.deepEqual(carton.object.position.toArray(), [-4, 1.5, 1]);
  assert.ok(shelfZone.onDrop(cartonTarget, { point: point(-3, 0, -1) }));
  storage.update(0);
  assert.deepEqual(carton.object.position.toArray(), [-3, 0, -1]);
});

test('the storage chest saves its lid state and the single CCTV opens the standard room feed', () => {
  const scene = new THREE.Scene();
  let ride;
  const storage = createStorageBathroomScene({
    THREE, scene, reducedMotion: () => true, startSceneRide: options => { ride = options; return true; },
    isSceneRide: () => Boolean(ride),
  });
  const queue = createObjectQueue(storage.objectQueue);
  for (const x of [-4.8, -3.25, -1.7]) {
    assert.ok(queue.place(queue.current, { point: new THREE.Vector3(x, 0, -1.5) }));
  }
  const chest = storage.tapTargets.find(target => target.id === 'storage-chest');
  const lid = chest.object.getObjectByName('Storage chest lid hinge');
  chest.onTap();
  assert.ok(lid.rotation.x < -1);
  const state = captureSceneState(storage);
  chest.onTap();
  assert.equal(lid.rotation.x, 0);
  restoreSceneState(storage, state);
  assert.ok(lid.rotation.x < -1);

  const cameras = storage.tapTargets.filter(target => target.id.endsWith('cctv'));
  assert.equal(cameras.length, 1);
  assert.equal(cameras[0].onTap(), true);
  assert.equal(ride.hold, true);
  const eye = new THREE.Vector3(), look = new THREE.Vector3();
  ride.sample(eye, look);
  assert.ok(eye.x < 1.2 && look.x < 1.2);
  const enclosure = scene.getObjectByName('Storage CCTV enclosure');
  storage.update(0);
  assert.equal(enclosure.visible, true);
  ride = null;
  storage.update(0);
  assert.equal(enclosure.visible, false);
});
