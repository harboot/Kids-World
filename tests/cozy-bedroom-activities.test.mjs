import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from '../vendor/three.module.min.js';
import { createCozyBedroomScene } from '../areas/home-decor/cozy-bedroom-scene.js';
import { createObjectQueue } from '../core/object-queue.js';

function bedroom() {
  const scene = new THREE.Scene();
  const room = createCozyBedroomScene({ THREE, scene, reducedMotion: () => true });
  const queue = createObjectQueue(room.objectQueue);
  while (queue.current) {
    assert.ok(queue.place(queue.current, { point: queue.current.object.position.clone() }));
  }
  return { room, scene, target: id => room.tapTargets.find(target => target.id === id) };
}

for (const [id, name, activity] of [
  ['bed', 'Child', 'recline'], ['cat-basket', 'Cat', 'nap'],
  ['bookshelf', 'Child', 'read'], ['star-rug', 'Child', 'play'],
]) {
  test(`Cozy Bedroom lets ${name} ${activity} and cancels when ${id} moves`, () => {
    const { room, scene, target } = bedroom();
    const actor = scene.getObjectByName(name);
    target(id).onTap();
    for (let i = 0; i < 840 && actor.userData.activity !== activity; i++) room.update(1 / 60);
    assert.equal(actor.userData.activity, activity);
    for (let i = 0; i < 28; i++) room.update(1 / 60);
    if (activity === 'recline') assert.ok(actor.children[0].rotation.x < -1.5);
    if (activity === 'nap') assert.ok(actor.children[0].position.y > 0.15);
    room.dragTargets.find(target => target.id === id).onDragState(true);
    assert.equal(actor.userData.activity, '');
    assert.equal(actor.children[0].rotation.x, 0);
  });
}

test('Cozy Bedroom saves and restores the bedside lamp switch', () => {
  const { room, target } = bedroom();
  const lamp = target('bedside-lamp');
  const shade = lamp.object.children[0].children[2];
  lamp.onTap();
  assert.ok(shade.material.emissiveIntensity > 0);
  const saved = room.captureState();
  lamp.onTap();
  assert.equal(shade.material.emissiveIntensity, 0);
  room.restoreState(saved);
  assert.ok(shade.material.emissiveIntensity > 0);
});
