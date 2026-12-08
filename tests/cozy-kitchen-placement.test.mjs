import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from '../vendor/three.module.min.js';
import { areas } from '../game.js';
import { createObjectQueue } from '../core/object-queue.js';
import { createWorldManager } from '../core/world-manager.js';

test('Kitchen unpacks eleven independently placed items and restores their layout', async t => {
  const world = createWorldManager(THREE, { areas, camera: new THREE.PerspectiveCamera(),
    services: { reducedMotion: () => true } });
  t.after(() => world.unload());
  const visit = await world.load('home-decor', { sceneIndex: 2 });
  const kitchen = visit.sceneSession.current;
  const entries = kitchen.objectQueue;
  assert.deepEqual(entries.map(item => item.id), [
    'dining-table', 'dining-chair-1', 'dining-chair-2', 'spice-shelf', 'fridge',
    'sink-cabinet', 'blender-cabinet', 'oven-cabinet', 'stove-cabinet', 'corner-cabinet', 'empty-corner-cabinet',
  ]);
  const queue = createObjectQueue(entries);
  assert.ok(entries.every(item => !item.object.visible && item.requireSurfaceHit));
  assert.ok(entries[0].object.getObjectByName('Folded newspaper'));
  while (queue.current) {
    const { id, object } = queue.current;
    if (id === 'spice-shelf') {
      assert.equal(queue.place(queue.current, { point: new THREE.Vector3(0, 0, 0) }), false);
    }
    assert.equal(queue.place(queue.current, { point: object.position.clone() }), true, id);
  }
  const fridge = kitchen.tapTargets.find(target => target.id === 'fridge');
  assert.equal(fridge.onRotate(), true);
  assert.equal(fridge.object.rotation.y, Math.PI / 2);
  const fridgePosition = fridge.object.position.clone();
  world.selectScene(1);
  world.selectScene(2);
  const restored = visit.sceneSession.current;
  assert.equal(createObjectQueue(restored.objectQueue).remaining, 0);
  const restoredFridge = restored.objectQueue.find(item => item.id === 'fridge').object;
  assert.deepEqual(restoredFridge.position.toArray(), fridgePosition.toArray());
  assert.equal(restoredFridge.rotation.y, Math.PI / 2);
});

test('Kitchen residents cook, read, sing and finish the fridge sequence', async t => {
  const notes = [];
  const world = createWorldManager(THREE, { areas, camera: new THREE.PerspectiveCamera(),
    services: { reducedMotion: () => true, playCue: cue => notes.push(cue) } });
  t.after(() => world.unload());
  const visit = await world.load('home-decor', { sceneIndex: 2 });
  const kitchen = visit.sceneSession.current;
  const scene = kitchen.config.renderScene;
  const queue = createObjectQueue(kitchen.objectQueue);
  const tick = seconds => {
    for (let frame = 0; frame < seconds * 60; frame++) world.update(1 / 60);
  };
  const tap = id => kitchen.tapTargets.find(target => target.id === id).onTap();
  const placeNext = () => assert.ok(queue.place(queue.current, { point: queue.current.object.position.clone() }));
  const dad = scene.getObjectByName('Dad');
  const child = scene.getObjectByName('Child');
  const mom = scene.getObjectByName('Mom');
  const newspaper = scene.getObjectByName('Folded newspaper');
  const fridge = scene.getObjectByName('Fridge hinge');
  const flame = scene.getObjectByName('Stove flame');

  assert.ok(dad.getObjectByName('mustache'));
  placeNext();
  tap('dining-table');
  tick(5);
  assert.equal(dad.userData.activity, 'newspaper');
  assert.equal(newspaper.visible, false);
  assert.equal(dad.getObjectByName('Held newspaper').visible, true);
  assert.equal(dad.children[0].position.length(), 0, 'reads standing with no placed chair');
  tick(30);
  assert.equal(newspaper.visible, true);

  while (queue.current) placeNext();
  tap('dining-table');
  tick(7);
  assert.equal(dad.userData.activity, 'newspaper');
  assert.ok(dad.children[0].position.length() > .2, 'moves onto the chair');
  assert.equal(mom.userData.activity, 'cook');
  assert.equal(flame.visible, true);
  const cookingPosition = mom.position.clone();
  tap('dining-chair-2');
  tick(3);
  assert.equal(child.userData.activity, 'sing');
  assert.ok(notes.length > 0);
  tick(5);
  tap('fridge');
  assert.ok(fridge.rotation.y < -1);
  let ate = false;
  let turned = false;
  for (let frame = 0; frame < 900; frame++) {
    world.update(1 / 60);
    if (!child.getObjectByName('Held snack').visible) continue;
    ate = true;
    turned ||= Math.cos(child.rotation.y) > .8;
  }
  assert.ok(ate && turned, 'child takes snack and faces away while eating');
  assert.equal(fridge.rotation.y, 0);
  assert.equal(scene.getObjectByName('Fridge snack').visible, true);
  assert.deepEqual(mom.position.toArray(), cookingPosition.toArray());
});

test('Kitchen appliances sequence washing, juice, oven and fruit with two CCTV views', async t => {
  const feeds = [];
  let watching = false;
  const world = createWorldManager(THREE, { areas, camera: new THREE.PerspectiveCamera(),
    services: { startSceneRide: ride => feeds.push(ride), isSceneRide: () => watching } });
  t.after(() => world.unload());
  const { sceneSession } = await world.load('home-decor', { sceneIndex: 2 });
  const kitchen = sceneSession.current;
  const scene = kitchen.config.renderScene;
  const queue = createObjectQueue(kitchen.objectQueue);
  while (queue.current) assert.ok(queue.place(queue.current, { point: queue.current.object.position.clone() }));

  const object = name => scene.getObjectByName(name);
  const tap = id => kitchen.tapTargets.find(target => target.id === id).onTap();
  const tickUntil = (condition, seconds = 16) => {
    for (let i = 0; i < seconds * 60 && !condition(); i++) world.update(1 / 60);
    assert.ok(condition());
  };
  const mom = object('Mom');
  const dad = object('Dad');
  const child = object('Child');
  const flame = object('Stove flame');
  tickUntil(() => flame.visible);
  tap('sink-cabinet');
  tickUntil(() => object('Sink water stream').visible);
  assert.equal(mom.getObjectByName('Held plate').visible, true);
  tickUntil(() => flame.visible);
  assert.equal(object('Sink water stream').visible, false);

  tap('blender-cabinet');
  tickUntil(() => object('Blender juice').visible);
  tickUntil(() => child.getObjectByName('Held juice glass').visible);
  assert.equal(object('Child juice glass').visible, false);
  assert.equal(object('Dad juice glass').visible, true);
  tickUntil(() => dad.getObjectByName('Held juice glass').visible);
  assert.equal(object('Dad juice glass').visible, false);
  tickUntil(() => !dad.getObjectByName('Held juice glass').visible);

  tap('oven-cabinet');
  tickUntil(() => object('Oven light').visible);
  assert.equal(mom.userData.activity, 'use-oven');
  tickUntil(() => flame.visible);
  assert.equal(object('Oven light').visible, false);

  tap('corner-cabinet');
  tickUntil(() => dad.getObjectByName('Held apple').visible);
  assert.equal(object('Basket apple').visible, false);
  tickUntil(() => object('Basket apple').visible);

  const empty = object('Empty Corner Cabinet');
  assert.ok(empty.getObjectByName('Corner return countertop'));
  assert.equal(empty.getObjectByName('Woven fruit basket'), undefined);

  tap('cctv-1');
  tap('cctv-2');
  assert.deepEqual(feeds.map(feed => feed.label), ['CCTV 01', 'CCTV 02']);
  const firstPosition = new THREE.Vector3();
  const secondPosition = new THREE.Vector3();
  feeds[0].sample(firstPosition, new THREE.Vector3());
  feeds[1].sample(secondPosition, new THREE.Vector3());
  assert.ok(firstPosition.distanceTo(secondPosition) > 5);
  watching = true;
  world.update(1 / 60);
  watching = false;
  world.update(1 / 60);
});
