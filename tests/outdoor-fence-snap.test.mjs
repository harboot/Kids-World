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

test("Bear's Tree Home box holds 19 items, snaps fences and keeps the house clear", () => {
  const result = createBearsTreeHomeScene({ THREE });
  assert.equal(result.objectQueue.length, 19);
  const ids = result.dragTargets.map(t => t.id);
  assert.ok(['daisy-bed', 'beehive-1', 'fence-1', 'gate', 'pumpkin-1', 'lantern'].every(id => ids.includes(id)));
  const zone = result.dropZones[0], fence = result.dragTargets.find(t => t.id === 'fence-2'), other = result.dragTargets.find(t => t.id === 'fence-1');
  other.object.position.set(0, 0, 0);
  assert.ok(zone.onDrop(fence, { point: new THREE.Vector3(1.6, 0, .1) }));
  assert.ok(Math.abs(fence.object.position.x - 1.5) < 1e-6 && Math.abs(fence.object.position.z) < 1e-6);
  const hive = result.dragTargets.find(t => t.id === 'beehive-1');
  assert.ok(zone.onDrop(hive, { point: new THREE.Vector3(0, 0, -7) }));
  assert.ok(Math.hypot(hive.object.position.x, hive.object.position.z + 8.6) > 1.5 || Math.abs(hive.object.position.x) > 3);
});

test("Bruno and Mimi roam the yard inside its bounds and react to taps", () => {
  const result = createBearsTreeHomeScene({ THREE });
  const bruno = result.scene.getObjectByName('Bruno the Bear'), mimi = result.scene.getObjectByName('Mimi the Bunny');
  let moved = 0, last = bruno.position.clone();
  for (let i = 0; i < 60 * 40; i++) {
    result.update(1 / 60);
    for (const o of [bruno, mimi]) assert.ok(Number.isFinite(o.position.x) && o.position.z > -6.2 && o.position.z < 4.2);
    moved += bruno.position.distanceTo(last); last.copy(bruno.position);
  }
  assert.ok(moved > 3);
  assert.ok(result.tapTargets.every(t => t.onTap() === true));
});

test("Bear's Tree Home taps play and the door lets Bruno in and out", () => {
  const result = createBearsTreeHomeScene({ THREE });
  const run = seconds => { for (let i = 0; i < seconds * 60; i++) result.update(1 / 60); };
  const bruno = result.scene.getObjectByName('Bruno the Bear');
  for (let round = 0; round < 2; round++) { for (const t of result.tapTargets) t.onTap(); run(4); }
  assert.ok(result.tapTargets.length >= 20);
  const door = result.tapTargets.find(t => t.id === 'tap-door');
  run(8);
  if (!bruno.visible) run(6);
  door.onTap(); run(20);
  assert.equal(door.onTap(), true);
  run(10);
  assert.equal(bruno.visible, true);
});
