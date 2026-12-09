import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from '../vendor/three.module.min.js';
import { sceneVerticalFov } from '../core/scene-framing.js';
import area from '../areas/wardrobe-concert/index.js';

test('wardrobe cameras match and all performers fit within landscape scene margins', () => {
  const rooms = [['Aria'], ['Nova'], ['Luma']];
  const expectedCast = [...rooms, rooms.flat()];
  let wardrobeView;
  for (const [index, factory] of area.load().sceneFactories.entries()) {
    const scene = new THREE.Scene();
    const { config, unload } = factory.build({ THREE, scene });
    const view = [config.position, config.target, config.framing];
    if (index === 0) wardrobeView = view;
    if (index < rooms.length) assert.deepEqual(view, wardrobeView);
    else assert.ok(config.position[2] > wardrobeView[0][2]);

    for (const name of expectedCast.at(index)) {
      const performer = scene.getObjectByName(name);
      assert.ok(performer, name);
      const { min, max } = new THREE.Box3().setFromObject(performer);
      assert.ok(Math.abs(min.y) < 0.001, `${name} stands on the floor`);
      for (const aspect of [4 / 3, 16 / 9, 20 / 9]) {
        const camera = new THREE.PerspectiveCamera(sceneVerticalFov(aspect, config.framing), aspect, .1, 30);
        camera.position.fromArray(config.position);
        camera.lookAt(...config.target);
        camera.updateMatrixWorld();
        for (const x of [min.x, max.x]) {
          for (const y of [min.y, max.y]) {
            for (const z of [min.z, max.z]) {
              const point = new THREE.Vector3(x, y, z).project(camera);
              assert.ok(Math.abs(point.x) < .88 && Math.abs(point.y) < .88, `${factory.id}: ${name} at ${aspect}`);
            }
          }
        }
      }
    }

    unload();
    for (const name of expectedCast.at(index)) assert.equal(scene.getObjectByName(name).children.length, 0);
  }
});
