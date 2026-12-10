import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import { createObjectInventory } from '../core/object-inventory.js';

const constrain = (p, m = 0) => { p.x = Math.max(-10 + m, Math.min(10 - m, p.x)); p.z = Math.max(-10 + m, Math.min(10 - m, p.z)); p.y = 0; return p; };
const surface = new THREE.Object3D();
const make = options => createObjectInventory(THREE, { sceneId: 'test', surface, constrainPosition: constrain, ...options });
const prop = () => new THREE.Group();
const drop = (inventory, target, x, z) => inventory.dropZone.onDrop(target, { point: new THREE.Vector3(x, 0, z) });

test('add positions props, builds targets and exposes queue order', () => {
  const inventory = make();
  const a = prop(), b = prop();
  inventory.add('a', a, { x: 20, z: 0, footprint: .5 });
  inventory.add('b', b, { x: 2, z: 2, footprint: .5, shadow: { rx: 1, rz: 1 } });
  assert.equal(a.position.x, 9.5);
  assert.deepEqual(inventory.order, ['a', 'b']);
  assert.deepEqual(inventory.dragTargets.map(t => t.object), [a, b]);
  assert.equal(inventory.dragTargets[0].dragSurface, surface);
  assert.deepEqual(inventory.shadows, [{ object: b, rx: 1, rz: 1 }]);
  assert.equal(inventory.dropZones[0], inventory.dropZone);
  assert.equal(inventory.dropZone.id, 'test-inventory-ground');
});

test('objects without a start position keep the one they already have', () => {
  const inventory = make();
  const a = prop();
  a.position.set(1, 0, 3);
  inventory.add('a', a, { footprint: .5 });
  assert.deepEqual(a.position.toArray(), [1, 0, 3]);
});

test('drop zone only accepts its own targets and moves the object', () => {
  const inventory = make();
  const a = prop();
  inventory.add('a', a, { x: 0, z: 0, footprint: .5 });
  const [target] = inventory.dragTargets;
  assert.equal(inventory.dropZone.accepts(target), true);
  assert.equal(inventory.dropZone.accepts({}), false);
  assert.equal(drop(inventory, target, 3, 4), true);
  assert.deepEqual([a.position.x, a.position.z], [3, 4]);
  assert.equal(inventory.dropZone.onDrop({}, { point: new THREE.Vector3() }), false);
  assert.equal(inventory.dropZone.onDrop(target, {}), false);
});

test('solid props are pushed apart while overlap props may share a spot', () => {
  const inventory = make();
  const a = prop(), b = prop(), flower = prop();
  inventory.add('a', a, { x: -5, z: 0, footprint: 1 });
  inventory.add('b', b, { x: 5, z: 0, footprint: 1 });
  inventory.add('flower', flower, { x: 5, z: 5, footprint: 1, overlap: true });
  drop(inventory, inventory.dragTargets[1], -5, 0);
  assert.ok(Math.hypot(a.position.x - b.position.x, a.position.z - b.position.z) >= 2 - 1e-6);
  drop(inventory, inventory.dragTargets[2], a.position.x, a.position.z);
  assert.ok(flower.position.distanceTo(a.position) < 1e-6);
});

test('snap runs before collision resolution and may decline', () => {
  const inventory = make();
  const a = prop();
  const calls = [];
  let snapTo = new THREE.Vector3(7, 0, 7);
  inventory.add('a', a, { x: 0, z: 0, footprint: .5, snap: (point, record) => { calls.push(record.object); return snapTo; } });
  const [target] = inventory.dragTargets;
  drop(inventory, target, 1, 1);
  assert.deepEqual(a.position.toArray(), [7, 0, 7]);
  snapTo = null;
  drop(inventory, target, 1, 1);
  assert.deepEqual([a.position.x, a.position.z], [1, 1]);
  assert.deepEqual(calls, [a, a]);
});

test('reset restores home positions and extra target fields are merged', () => {
  const inventory = make();
  const a = prop();
  inventory.add('a', a, { x: 1, z: 1, footprint: .5, target: { guideGesture: 'drag' } });
  const [target] = inventory.dragTargets;
  assert.equal(target.guideGesture, 'drag');
  drop(inventory, target, 6, 6);
  inventory.reset();
  assert.deepEqual([a.position.x, a.position.z], [1, 1]);
  assert.equal(inventory.recordFor(target).object, a);
});
