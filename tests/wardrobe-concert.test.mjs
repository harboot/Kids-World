import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from '../vendor/three.module.min.js';
import { createDragDrop } from '../core/drag-drop.js';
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

test('real wardrobe drags equip and return items, and the stage restores all three looks', () => {
  const camera = new THREE.PerspectiveCamera();
  const { sceneFactories } = area.load({ camera });
  const canvas = { getBoundingClientRect: () => ({ left: 0, top: 0, width: 960, height: 540 }) };
  const drag = createDragDrop(THREE, { canvas, camera });
  function enter(factory) {
    const value = factory.build({ THREE, scene: new THREE.Scene(), reducedMotion: () => true });
    camera.position.fromArray(value.config.position);
    camera.fov = value.config.framing.verticalFov;
    camera.aspect = 16 / 9;
    camera.lookAt(...value.config.target);
    camera.updateMatrixWorld();
    camera.updateProjectionMatrix();
    drag.setScene(factory.id, value.dragTargets, value.dropZones);
    return value;
  }
  function gesture(entry, x = 0, y = .95) {
    const point = entry.pickObject.position.clone().project(camera);
    const destination = new THREE.Vector3(x, y, .2).project(camera);
    const pointer = p => ({ clientX: (p.x + 1) * 480, clientY: (1 - p.y) * 270, pointerType: 'touch' });
    drag.prepare(pointer(point));
    assert.ok(drag.move(pointer(destination)), entry.id);
    assert.ok(drag.finish(pointer(destination)), entry.id);
  }

  const aria = enter(sceneFactories[0]);
  const [shirt, skirt, dress, bow, wand, shoes] = aria.dragTargets;
  const home = shirt.object.position.clone();
  gesture(shirt, 1.33, 1.5);
  assert.equal(shirt.object.visible, true);
  assert.deepEqual(shirt.object.position, home);
  for (const entry of [shirt, skirt, bow, wand, shoes]) {
    gesture(entry);
    assert.equal(entry.object.visible, false, entry.id);
  }
  gesture(dress);
  assert.ok(aria.scene.getObjectByName('Aria').getObjectByName('fitted dress skirt'));
  assert.equal(shirt.object.visible, true);
  assert.equal(skirt.object.visible, true);
  gesture(shirt);
  assert.equal(dress.object.visible, true);
  assert.equal(skirt.object.visible, false, 'the separates return after the dress');
  aria.unload();

  for (const index of [1, 2]) {
    const room = enter(sceneFactories[index]);
    for (const entry of room.dragTargets) {
      gesture(entry);
      assert.equal(entry.object.visible, false, entry.id);
    }
    room.unload();
  }

  const stage = enter(area.load({ camera }).sceneFactories[3]);
  for (const [name, asset] of [['Aria', 'Magic wand'], ['Nova', 'Cherry handbag'], ['Luma', 'Sunshine umbrella']]) {
    assert.ok(stage.scene.getObjectByName(name).getObjectByName(asset));
  }
  assert.ok(stage.scene.getObjectByName('Aria').getObjectByName('Lavender skirt'));
  assert.ok(stage.scene.getObjectByName('Nova').getObjectByName('fitted dress skirt'));
  assert.ok(stage.scene.getObjectByName('Luma').getObjectByName('fitted dress skirt'));
  stage.unload();

  const revisited = enter(area.load({ camera }).sceneFactories[0]);
  assert.equal(revisited.dragTargets[4].object.visible, false);
  assert.equal(revisited.tapTargets[4].object.visible, true);
  revisited.tapTargets[4].onTap();
  assert.equal(revisited.dragTargets[4].object.visible, true);
  assert.equal(revisited.scene.getObjectByName('Aria').getObjectByName('Magic wand'), undefined);
  revisited.unload();

  const changedStage = enter(sceneFactories[3]);
  assert.equal(changedStage.scene.getObjectByName('Aria').getObjectByName('Magic wand'), undefined);
  assert.ok(changedStage.scene.getObjectByName('Nova').getObjectByName('Cherry handbag'));
  changedStage.unload();

  const fresh = enter(area.load({ camera: new THREE.PerspectiveCamera() }).sceneFactories[3]);
  assert.equal(fresh.scene.getObjectByName('Nova').getObjectByName('Cherry handbag'), undefined);
  fresh.unload();
});
