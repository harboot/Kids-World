import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import { createSceneKit } from '../core/scene-kit.js';
import { setupSceneLighting } from '../core/scene-lighting.js';

test('scene kit caches materials per colour and honours flat shading', () => {
  const scene = new THREE.Scene();
  const smooth = createSceneKit(THREE, scene);
  const flat = createSceneKit(THREE, scene, { flatShading: true });
  assert.equal(smooth.matte(0xff0000), smooth.matte(0xff0000));
  assert.notEqual(smooth.matte(0xff0000), smooth.matte(0x00ff00));
  assert.equal(smooth.matte(0xff0000).flatShading, false);
  assert.equal(flat.matte(0xff0000).flatShading, true);
  assert.equal(smooth.materials.size, 2);
});

test('scene kit shares lazily created unit primitives', () => {
  const kit = createSceneKit(THREE, new THREE.Scene());
  assert.equal(kit.box, kit.box);
  assert.equal(kit.round.parameters.detail, 1);
  assert.equal(kit.facet.parameters.detail, 0);
  assert.notEqual(kit.round, kit.facet);
});

test('kit mesh places and scales into the given parent', () => {
  const scene = new THREE.Scene();
  const group = new THREE.Group();
  scene.add(group);
  const kit = createSceneKit(THREE, scene);
  const inScene = kit.mesh(kit.box, kit.matte(1), 1, 2, 3, 4, 5, 6);
  const inGroup = kit.mesh(kit.box, kit.matte(1), 0, 0, 0, 1, 1, 1, group);
  assert.equal(inScene.parent, scene);
  assert.deepEqual(inScene.position.toArray(), [1, 2, 3]);
  assert.deepEqual(inScene.scale.toArray(), [4, 5, 6]);
  assert.equal(inGroup.parent, group);
});

test('scene lighting creates sky, fog and the hemisphere/sun rig', () => {
  const scene = new THREE.Scene();
  const { hemisphere, sun } = setupSceneLighting(THREE, scene, {
    sky: 0x112233, fogColor: 0x445566, fog: [10, 50],
    hemisphere: [0xffffff, 0x888888], sun: { color: 0xffeeaa, position: [-1, 2, 3] },
  });
  assert.equal(scene.background.getHex(), 0x112233);
  assert.equal(scene.fog.color.getHex(), 0x445566);
  assert.deepEqual([scene.fog.near, scene.fog.far], [10, 50]);
  assert.equal(hemisphere.intensity, 2.2);
  assert.equal(sun.intensity, 2.1);
  assert.deepEqual(sun.position.toArray(), [-1, 2, 3]);
  assert.deepEqual(scene.children, [hemisphere, sun]);
});

test('scene lighting defaults the fog colour to the sky and rejects bad input', () => {
  const scene = new THREE.Scene();
  setupSceneLighting(THREE, scene, { sky: 0xabcdef, fog: [1, 2], hemisphere: [1, 2], sun: { color: 3, position: [0, 1, 0] } });
  assert.equal(scene.fog.color.getHex(), 0xabcdef);
  assert.throws(() => setupSceneLighting(THREE, new THREE.Scene(), { sky: 1, fog: [1], hemisphere: [1, 2], sun: { position: [0, 0, 0] } }), TypeError);
  assert.throws(() => setupSceneLighting(THREE, new THREE.Scene(), { sky: 1, fog: [1, 2], hemisphere: [1, 2] }), TypeError);
});

test('scene kit can build MeshStandardMaterial and rejects unknown types', () => {
  const scene = new THREE.Scene();
  const std = createSceneKit(THREE, scene, { material: 'standard', flatShading: true });
  assert.ok(std.matte(0xff0000) instanceof THREE.MeshStandardMaterial);
  assert.equal(std.matte(0xff0000).flatShading, true);
  assert.equal(std.matte(0xff0000), std.matte(0xff0000));
  assert.ok(createSceneKit(THREE, scene).matte(1) instanceof THREE.MeshLambertMaterial);
  assert.throws(() => createSceneKit(THREE, scene, { material: 'phong' }), TypeError);
});

test('scene lighting fog is optional but still validated when given', () => {
  const scene = new THREE.Scene();
  const rig = setupSceneLighting(THREE, scene, { sky: 0x123456, hemisphere: [1, 2], sun: { color: 3, position: [0, 1, 0] } });
  assert.equal(scene.fog, null);
  assert.equal(scene.background.getHex(), 0x123456);
  assert.deepEqual(scene.children, [rig.hemisphere, rig.sun]);
  assert.throws(() => setupSceneLighting(THREE, new THREE.Scene(), { sky: 1, fog: [1], hemisphere: [1, 2], sun: { position: [0, 0, 0] } }), TypeError);
});
