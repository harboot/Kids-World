import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from '../vendor/three.module.min.js';
import { createObjectCornerProjector } from '../core/object-screen-corner.js';

test('object corner follows projected visible bounds through movement, turn, and resize', () => {
  const projector = createObjectCornerProjector(THREE);
  const camera = new THREE.OrthographicCamera(-4, 4, 3, -3, 0.1, 20);
  camera.position.z = 8;
  const object = new THREE.Group();
  const model = new THREE.Mesh(new THREE.BoxGeometry(2, 1, 1));
  const hidden = new THREE.Mesh(new THREE.BoxGeometry(6, 6, 1));
  hidden.visible = false;
  object.add(model, hidden);
  const corner = () => projector(object, camera, 800, 600)?.toArray();
  assert.deepEqual(corner(), [500, 350]);
  object.position.set(1, 1, 0);
  assert.deepEqual(corner().map(Math.round), [600, 250]);
  model.rotation.z = Math.PI / 2;
  assert.deepEqual(corner().map(Math.round), [550, 300]);
  assert.deepEqual(projector(object, camera, 400, 300).toArray().map(Math.round), [275, 150]);
  object.position.x = 20;
  assert.equal(corner(), undefined);
});
