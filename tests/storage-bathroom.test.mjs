import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from '../vendor/three.module.min.js';
import { createObjectQueue } from '../core/object-queue.js';
import { captureSceneState, restoreSceneState } from '../core/scene-state.js';
import { createStorageBathroomScene } from '../areas/home-decor/storage-bathroom-scene.js';

function setup(services = {}) {
  const scene = new THREE.Scene();
  const storage = createStorageBathroomScene({ THREE, scene, reducedMotion: () => true, ...services });
  const queue = createObjectQueue(storage.objectQueue);
  function place(point = queue.current.object.position.clone()) {
    assert.ok(queue.place(queue.current, { point }));
    storage.update(0);
  }
  function advanceTo(id) {
    while (queue.current && queue.current.id !== id) place();
    assert.equal(queue.current?.id, id);
  }
  return { scene, storage, queue, place, advanceTo };
}

test('four cartons can use all three shelf levels and follow independent racks', () => {
  const { storage, queue, place, advanceTo } = setup();
  const ids = storage.objectQueue.map(item => item.id);
  assert.equal(ids.filter(id => id.startsWith('storage-rack')).length, 4);
  assert.equal(ids.filter(id => id.startsWith('cardboard-box')).length, 4);
  const [rack, secondRack] = storage.objectQueue;
  advanceTo('cardboard-box');
  const carton = queue.current.object;
  function hitShelf(support, height) {
    const x = support.object.position.x, z = support.object.position.z;
    const origin = new THREE.Vector3(x, height + .15, z + .75);
    const ray = new THREE.Raycaster(origin, new THREE.Vector3(0, 0, -1), 0, .8);
    const hits = ray.intersectObject(queue.current.surface, true);
    assert.ok(hits.length);
    assert.deepEqual(hits[0].point.toArray(), [x, height, z]);
    return hits[0];
  }
  place(hitShelf(rack, .2).point);
  assert.equal(queue.place(queue.current, hitShelf(rack, .2)), false);
  place(hitShelf(rack, .85).point);
  place(hitShelf(rack, 1.5).point);
  place(hitShelf(secondRack, .85).point);

  const floorZone = storage.dropZones.find(zone => zone.id === 'storage-floor');
  const rackTarget = storage.dragTargets[0];
  assert.ok(floorZone.onDrop(rackTarget, { point: new THREE.Vector3(3.8, 0, 1) }));
  storage.update(0);
  assert.deepEqual(carton.position.toArray(), [3.8, .2, 1]);
  const state = captureSceneState(storage);
  const second = setup();
  restoreSceneState(second.storage, state);
  const loadedCarton = second.storage.objectQueue.find(item => item.id === 'cardboard-box').object;
  assert.deepEqual(loadedCarton.position.toArray(), [3.8, .2, 1]);
  const shelfZone = second.storage.dropZones.find(zone => zone.id === 'storage-rack-surfaces');
  const cartonTarget = second.storage.dragTargets.find(target => target.id === 'cardboard-box');
  assert.ok(shelfZone.onDrop(cartonTarget, { point: new THREE.Vector3(-3, 0, 2) }));
  assert.deepEqual(loadedCarton.position.toArray(), [-3, 0, 2]);
});

test('three chests and two tied bags are available, and the CCTV shows a solid door', () => {
  let ride;
  const { scene, storage, place, advanceTo } = setup({
    startSceneRide: options => { ride = options; return true; }, isSceneRide: () => Boolean(ride),
  });
  const ids = storage.objectQueue.map(item => item.id);
  assert.ok(ids.includes('storage-large-chest'));
  assert.equal(ids.filter(id => id.startsWith('storage-chest')).length, 2);
  assert.equal(ids.filter(id => id.startsWith('wrapped-bag')).length, 2);
  advanceTo('storage-chest');
  place();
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
  const enclosure = scene.getObjectByName('Storage CCTV enclosure');
  const door = enclosure.getObjectByName('Storage CCTV solid door');
  const wireframe = scene.getObjectByName('Storage front wireframe doorway');
  storage.update(0);
  assert.ok(door.isMesh && enclosure.visible);
  const view = new THREE.PerspectiveCamera(38, 16 / 9, .07, 115);
  const look = new THREE.Vector3();
  ride.sample(view.position, look);
  view.lookAt(look);
  view.updateMatrixWorld();
  const projected = door.getWorldPosition(new THREE.Vector3()).project(view);
  assert.ok(Math.abs(projected.x) < .85 && Math.abs(projected.y) < .85);
  assert.equal(wireframe.visible, false);
  ride = null;
  storage.update(0);
  assert.equal(enclosure.visible, false);
  assert.equal(wireframe.visible, true);
});

test('floor placement works in either room, with wall mounting and a dedicated exhaust opening', () => {
  const { scene, storage, queue, place, advanceTo } = setup();
  advanceTo('bathroom-toilet');
  assert.equal(queue.current.surface.name, 'Scene 4 shared floor');
  place(new THREE.Vector3(4.8, 0, -2));
  const toilet = storage.objectQueue.find(item => item.id === 'bathroom-toilet').object;
  const sink = queue.current.object;
  place(new THREE.Vector3(-.75, 0, -2.2));
  assert.ok(sink.position.x < 1.2);
  const mirror = queue.current;
  assert.equal(scene.getObjectByName('Bathroom Mirror placement outline').visible, true);
  assert.equal(queue.place(mirror, { point: new THREE.Vector3(3.55, 0, 0) }), false);
  place(new THREE.Vector3(-2.25, 1.85, -3.39));
  assert.deepEqual(mirror.object.position.toArray(), [-2.25, 1.85, -3.39]);
  advanceTo('bathroom-shower');
  place(new THREE.Vector3(-.1, 0, 1));
  assert.equal(queue.current.id, 'bathroom-exhaust');
  scene.updateMatrixWorld(true);
  const rearPanels = scene.getObjectByName('Storage & Bathroom shell').children.filter(child =>
    child.name.startsWith('Bathroom rear wall '));
  const ray = new THREE.Raycaster(new THREE.Vector3(5.14, 2.57, -2), new THREE.Vector3(0, 0, -1));
  assert.equal(ray.intersectObjects(rearPanels, false).length, 0);
  assert.equal(queue.place(queue.current, { point: new THREE.Vector3(2.5, 2.57, -3.39) }), false);
  place();
  assert.equal(queue.current.id, 'bathroom-towel-tissue');
  place(new THREE.Vector3(4.1, 1.15, -3.39));
  assert.equal(queue.remaining, 0);

  const ripple = toilet.getObjectByName('Flush ripple');
  storage.tapTargets.find(target => target.id === 'bathroom-toilet').onTap();
  assert.equal(ripple.visible, true);
  storage.update(1.2);
  assert.equal(ripple.visible, false);
  const faucet = storage.tapTargets.find(target => target.id === 'bathroom-sink');
  const stream = sink.getObjectByName('Faucet water stream');
  faucet.onTap();
  const state = captureSceneState(storage);
  faucet.onTap();
  assert.equal(stream.visible, false);
  restoreSceneState(storage, state);
  assert.equal(stream.visible, true);
});
