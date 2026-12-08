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
