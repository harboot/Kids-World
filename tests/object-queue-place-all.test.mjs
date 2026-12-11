import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from '../vendor/three.module.min.js';
import { createObjectQueue } from '../core/object-queue.js';

test('placeAll stops at the first refused item and leaves it for the player', () => {
  const scene = new THREE.Scene(), surface = new THREE.Mesh();
  const entries = ['a', 'b', 'c'].map(id => { const o = new THREE.Group(); o.name = id; scene.add(o); return { id, object: o, surface, place: () => id !== 'b' }; });
  scene.add(surface);
  const queue = createObjectQueue(entries);
  assert.equal(queue.placeAll(), 1);
  assert.equal(queue.current.id, 'b');
});
