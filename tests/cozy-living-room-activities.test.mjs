import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from '../vendor/three.module.min.js';
import { furnitureActivities } from '../areas/home-decor/living-room-activities.js';
import { createObjectQueue } from '../core/object-queue.js';
import { createCozyLivingRoomScene } from '../areas/home-decor/cozy-living-room-scene.js';

const step = room => room.update(1 / 60);
function until(room, predicate, seconds = 12) {
  for (let i = 0; i < seconds * 60; i++) {
    step(room);
    if (predicate()) return true;
  }
  return false;
}
function fixture() {
  const scene = new THREE.Scene();
  const room = createCozyLivingRoomScene({ THREE, scene });
  const queue = createObjectQueue(room.objectQueue);
  const find = id => room.tapTargets.find(target => target.id === id);
  return { scene, room, queue, find };
}

test('a rotated sofa is approached on its new front side, and dragging frees the seat', () => {
  const { scene, room, queue, find } = fixture();
  const sofa = find('sofa');
  const mom = scene.getObjectByName('Mom');
  sofa.onTap();
  assert.equal(mom.userData.activity, undefined);
  for (let i = 0; i < 3; i++) assert.ok(queue.place(queue.current, { point: queue.current.object.position.clone() }));
  assert.ok(queue.place(queue.current, { point: new THREE.Vector3(-1, 0, -0.65) }));
  assert.ok(sofa.onRotate());
  for (let i = 0; i < 16; i++) step(room);
  sofa.onTap();
  assert.equal(mom.userData.activity, 'approach:sit');
  assert.ok(until(room, () => mom.userData.activity === 'sit'));
  assert.ok(mom.position.x > sofa.object.position.x + 0.7);
  for (let i = 0; i < 30; i++) step(room);
  assert.ok(mom.children[0].position.length() > 0.5);
  room.dragTargets[0].onDragState(true);
  assert.equal(mom.userData.activity, '');
  assert.equal(mom.children[0].position.length(), 0);
  sofa.onTap();
  assert.equal(mom.userData.activity, '');
  room.dragTargets[0].onDragState(false);
  sofa.onTap();
  assert.ok(until(room, () => mom.userData.activity === 'sit'));
});

test('fixtures and switches repeat and restore, and an idle resident uses placed furniture automatically', () => {
  const { scene, room, queue, find } = fixture();
  const homes = room.objectQueue.map(({ object }) => object.position.clone());
  for (const home of homes) assert.ok(queue.place(queue.current, { point: home }));
  const lamp = find('floor-lamp');
  const tv = find('tv-console');
  const cabinet = find('sideboard');
  const door = find('door');
  const curtains = find('curtains');
  const glow = lamp.object.children[0].children.find(mesh => mesh.isPointLight);
  const picture = tv.object.getObjectByName('TV picture');
  const child = scene.getObjectByName('Child');
  const mom = scene.getObjectByName('Mom');
  assert.equal(glow.visible, false);
  lamp.onTap();
  cabinet.onTap();
  door.onTap();
  curtains.onTap();
  tv.onTap();
  assert.equal(child.userData.activity, 'approach:watch');
  assert.equal(picture.visible, true);
  tv.onTap();
  assert.equal(child.userData.activity, '');
  assert.equal(picture.visible, false);
  const saved = room.captureState();
  assert.deepEqual(saved.furniture, ['floor-lamp', 'sideboard']);
  assert.ok(saved.curtainsClosed && saved.doorOpen);
  lamp.onTap();
  door.onTap();
  room.restoreState(saved);
  assert.equal(glow.visible, true);
  assert.notEqual(door.object.getObjectByName('Living room door').rotation.y, 0);
  assert.ok(until(room, () => /^(sit|wipe|read|water)$/.test(mom.userData.activity), 30));
});

test('each resident activity reaches its pose when the furniture has an open approach', async t => {
  const actions = [
    ['armchair', 'nap', 'Cat'],
    ['coffee-table', 'wipe', 'Mom', 'Cleaning cloth'],
    ['rug', 'play', 'Child', 'Toy block'],
    ['tv-console', 'watch', 'Child'],
    ['bookshelf', 'read', 'Mom', 'Open book'],
    ['houseplant', 'water', 'Mom', 'Watering can'],
    ['toy-basket', 'toys', 'Child', 'Toy block'],
    ['cat-house', 'hide', 'Cat'],
    ['rocking-chair', 'rock', 'Child'],
  ];
  for (const [id, action, name, prop] of actions) {
    await t.test(id, () => {
      const scene = new THREE.Scene();
      const room = createCozyLivingRoomScene({ THREE, scene, reducedMotion: () => true });
      createObjectQueue(room.objectQueue);
      const target = room.tapTargets.find(entry => entry.id === id);
      // Isolate one placed station and keep manual interaction available with reduced motion.
      target.object.position.set(0, 0, -0.45);
      target.object.visible = true;
      target.onTap();
      const actor = scene.getObjectByName(name);
      assert.ok(until(room, () => actor.userData.activity === action, 14));
      if (prop) assert.equal(actor.getObjectByName(prop).visible, true);
      const duration = furnitureActivities[id].seconds;
      for (let i = 0; i < (duration - 1) * 60; i++) step(room);
      assert.equal(actor.userData.activity, action);
      assert.ok(until(room, () => actor.userData.activity === '', 2));
      if (prop) assert.equal(actor.getObjectByName(prop).visible, false);
    });
  }
});
