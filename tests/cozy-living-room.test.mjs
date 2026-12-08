import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from '../vendor/three.module.min.js';
import { createWorldManager } from '../core/world-manager.js';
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
