import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import { createFenceSnaps } from '../core/outdoor/fence-snap.js';
import { createBearsTreeHomeScene } from '../areas/imagination/bears-tree-home-scene.js';

test('fence pieces snap in line and at right angles', () => {
  const snaps = createFenceSnaps(THREE, { halfLength: .75 });
  const a = new THREE.Group(), b = new THREE.Group();
  snaps.register(a); snaps.register(b);
  const p = snaps.snap(b, new THREE.Vector3(1.7, 0, .1));
  assert.ok(Math.abs(p.x - 1.5) < 1e-6 && Math.abs(p.z) < 1e-6);
  assert.equal(b.rotation.y % Math.PI, 0);
  b.rotation.y = Math.PI / 2;
  const q = snaps.snap(b, new THREE.Vector3(.8, 0, .6));
  assert.ok(Math.abs(Math.abs(q.x) - .75) < 1e-6 && Math.abs(Math.abs(q.z) - .75) < 1e-6);
  assert.equal(snaps.snap(b, new THREE.Vector3(9, 0, 9)), null);
});

test("Bear's Tree Home frame builds a playable scene", () => {
  const result = createBearsTreeHomeScene({ THREE });
  assert.equal(result.config.id, 'bears-tree-home');
  assert.ok(result.scene.children.length > 3);
});
