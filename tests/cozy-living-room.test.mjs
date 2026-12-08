import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from '../vendor/three.module.min.js';
import { createWorldManager } from '../core/world-manager.js';
import { createObjectQueue } from '../core/object-queue.js';
import { sceneVerticalFov } from '../core/scene-framing.js';
import { areas } from '../game.js';
import { createCozyLivingRoomScene } from '../areas/home-decor/cozy-living-room-scene.js';

test('Home Decor opens Cozy Living Room through the area registry', async t => {
  const camera = new THREE.PerspectiveCamera();
  const worlds = createWorldManager(THREE, { areas, camera, services: { reducedMotion: () => false } });
  t.after(() => worlds.unload());
  const visit = await worlds.load('home-decor');
  assert.deepEqual(visit.sceneSession.entries.map(scene => scene.id), ['cozy-living-room']);
  const scene = visit.sceneSession.current.config.renderScene;
  assert.ok(scene.getObjectByName('Cozy Living Room shell'));
  let disposed = false;
  scene.getObjectByName('Raised foundation').geometry.addEventListener('dispose', () => { disposed = true; });
  worlds.unload();
  assert.equal(scene.parent, null);
  assert.equal(disposed, true);
});

test('the placement bounds keep all four floor corners in landscape camera view', () => {
  const scene = new THREE.Scene();
  const { config, constrainPosition } = createCozyLivingRoomScene({ THREE, scene });
  for (const aspect of [4 / 3, 16 / 9, 21 / 9]) {
    const camera = new THREE.PerspectiveCamera(sceneVerticalFov(aspect, config.framing), aspect, 0.07, 115);
    camera.position.set(...config.position);
    camera.lookAt(...config.target);
    camera.updateMatrixWorld();
    for (const x of [-100, 100]) {
      for (const z of [-100, 100]) {
        const corner = constrainPosition(new THREE.Vector3(x, 2, z));
        assert.deepEqual(corner.toArray(), [Math.sign(x) * 4.4, 0, Math.sign(z) * 2.9]);
        corner.project(camera);
        assert.ok(Math.abs(corner.x) < 0.85 && Math.abs(corner.y) < 0.85, String(aspect));
      }
    }
  }
});

test('the box places twelve furniture models in order and reuses floor collision when moving them', () => {
  const scene = new THREE.Scene();
  const { objectQueue, dragTargets, dropZones } = createCozyLivingRoomScene({ THREE, scene });
  const homes = objectQueue.map(item => item.object.position.clone());
  const queue = createObjectQueue(objectQueue);
  assert.equal(queue.remaining, 12);
  assert.ok(objectQueue.every(item => !item.object.visible));
  const hit = (point) => ({ point });
  assert.equal(queue.place(objectQueue[1], hit(homes[1])), false);
  assert.equal(queue.place(queue.current, hit(homes[0])), true);
  assert.equal(queue.place(queue.current, hit(homes[0])), false);
  assert.equal(queue.current.id, 'armchair');
  assert.equal(queue.current.object.visible, false);

  for (let i = 1; i < homes.length; i++) {
    const item = queue.current;
    assert.equal(queue.place(item, hit(homes[i])), true, item.id);
    assert.ok(item.object.visible);
    assert.deepEqual(item.object.position.toArray(), homes[i].toArray(), item.id);
  }
  assert.equal(queue.current, null);

  const [sofa, armchair, table, rug] = dragTargets;
  const [floor] = dropZones;
  assert.equal(floor.onDrop(sofa, hit(armchair.object.position.clone())), false);
  assert.deepEqual(sofa.object.position.toArray(), homes[0].toArray());
  const corner = sofa.constrainPosition(new THREE.Vector3(100, 0, 100));
  assert.deepEqual(corner.toArray(), [4.4 - 1.23, 0, 2.9 - 0.53]);
  assert.equal(floor.onDrop(sofa, hit(new THREE.Vector3(100, 0, 0.45))), true);
  assert.deepEqual(sofa.object.position.toArray(), [4.4 - 1.23, 0, 0.45]);
  assert.equal(floor.onDrop(rug, hit(table.object.position.clone())), true);
  assert.deepEqual(rug.object.position.toArray(), table.object.position.toArray());
  assert.equal(floor.onDrop(table, hit(rug.object.position.clone())), true);
});

test('reopening Home Decor restores the current box item and placed furniture', async t => {
  const camera = new THREE.PerspectiveCamera();
  const worlds = createWorldManager(THREE, { areas, camera, services: { reducedMotion: () => false } });
  t.after(() => worlds.unload());
  const visit = await worlds.load('home-decor');
  const queue = createObjectQueue(visit.sceneSession.current.objectQueue);
  const position = new THREE.Vector3(0, 0, 1);
  assert.equal(queue.place(queue.current, { point: position }), true);
  worlds.unload();

  const reopened = await worlds.load('home-decor');
  const entries = reopened.sceneSession.current.objectQueue;
  const restored = createObjectQueue(entries);
  assert.equal(restored.current.id, 'armchair');
  assert.equal(entries[0].object.visible, true);
  assert.deepEqual(entries[0].object.position.toArray(), position.toArray());
  assert.ok(entries.slice(1).every(item => !item.object.visible));
});

test('rotation cycles four orientations, fits a long sofa inside the wall, and restores its drag footprint', () => {
  const room = createCozyLivingRoomScene({ THREE, scene: new THREE.Scene(), reducedMotion: () => true });
  const queue = createObjectQueue(room.objectQueue);
  const [sofa] = room.tapTargets;
  const [dragSofa] = room.dragTargets;
  const angle = Math.PI / 2;
  assert.equal(sofa.onRotate(), false);
  assert.equal(queue.place(queue.current, { point: new THREE.Vector3(0, 0, -9) }), true);
  assert.equal(sofa.object.position.z, -2.9 + 0.53);
  for (const turn of [1, 2, 3, 0]) {
    assert.equal(sofa.onRotate(), true);
    assert.equal(sofa.object.rotation.y, turn * angle);
    const halfX = turn % 2 ? 0.53 : 1.23;
    assert.equal(dragSofa.constrainPosition(new THREE.Vector3(99, 0, 0)).x, 4.4 - halfX);
  }
  assert.equal(sofa.object.position.z, -2.9 + 1.23);
});

test('turning snaps around nearby furniture, or rejects a blocked turn without changing the sofa', () => {
  const createRoom = z => {
    const room = createCozyLivingRoomScene({ THREE, scene: new THREE.Scene(), reducedMotion: () => true });
    const queue = createObjectQueue(room.objectQueue);
    assert.equal(queue.place(queue.current, { point: new THREE.Vector3(0, 0, 0) }), true);
    assert.equal(queue.place(queue.current, { point: new THREE.Vector3(0, 0, z) }), true);
    return room;
  };
  const snug = createRoom(1.65);
  assert.equal(snug.tapTargets[0].onRotate(), true);
  assert.ok(snug.tapTargets[0].object.position.z < 0);

  const blocked = createRoom(1.15);
  const [sofa] = blocked.tapTargets;
  const before = sofa.object.position.clone();
  assert.equal(sofa.onRotate(), false);
  assert.ok(sofa.object.position.equals(before));
  assert.equal(sofa.object.rotation.y, 0);
});

test('a clear turn animates for a quarter second and restores its committed facing after leaving mid-turn', async t => {
  const camera = new THREE.PerspectiveCamera();
  const worlds = createWorldManager(THREE, { areas, camera, services: { reducedMotion: () => false } });
  t.after(() => worlds.unload());
  const visit = await worlds.load('home-decor');
  const room = visit.sceneSession.current;
  const queue = createObjectQueue(room.objectQueue);
  assert.equal(queue.place(queue.current, { point: new THREE.Vector3(0, 0, 0) }), true);
  const [sofa] = room.tapTargets;
  const model = sofa.object.children[0];
  assert.equal(sofa.onRotate(), true);
  assert.equal(model.rotation.y, -Math.PI / 2);
  assert.equal(sofa.onRotate(), false);
  room.update(0.125);
  assert.ok(model.rotation.y > -Math.PI / 2 && model.rotation.y < 0);
  worlds.unload();

  const restored = (await worlds.load('home-decor')).sceneSession.current;
  const [restoredSofa] = restored.tapTargets;
  assert.equal(restoredSofa.object.rotation.y, Math.PI / 2);
  assert.equal(restoredSofa.object.children[0].rotation.y, 0);
  assert.equal(restored.dragTargets[0].constrainPosition(new THREE.Vector3(99, 0, 0)).x, 4.4 - 0.53);
  assert.equal(restoredSofa.onRotate(), true);
  restored.update(0.25);
  assert.equal(restoredSofa.object.children[0].rotation.y, 0);
  assert.equal(restoredSofa.object.rotation.y, Math.PI);
});
