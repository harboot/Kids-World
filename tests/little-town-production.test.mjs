import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from '../vendor/three.module.min.js';
import { createObjectQueue } from '../core/object-queue.js';
import { createDragDrop } from '../core/drag-drop.js';
import { createBurgerShopScene } from '../areas/little-town/burger-shop-scene.js';
import { createBurgerModel, createCupModel } from '../areas/little-town/burger-shop-food.js';
import { createSceneKit } from '../core/scene-kit.js';

function furnished(reducedMotion = () => false) {
  const scene = new THREE.Scene();
  const room = createBurgerShopScene({ THREE, scene, reducedMotion });
  const queue = createObjectQueue(room.objectQueue);
  while (queue.current) assert.ok(queue.place(queue.current, { point: queue.current.object.position.clone() }));
  const group = scene.getObjectByName('Burger Shop Residents');
  const run = (seconds, dt = 0.05) => { for (let t = 0; t < seconds; t += dt) room.update(dt, undefined); };
  const tap = id => room.tapTargets.find(target => target.id === id).onTap();
  const items = kind => room.dragTargets.filter(target => target.kind === kind);
  const ready = kind => items(kind).filter(target => target.object.visible && target.enabled());
  const target = id => room.dragTargets.find(entry => entry.id === id);
  return { scene, room, group, run, tap, items, ready, target };
}

test('tapping the grill makes the Grill Cook put burgers on the serving counter, at most three', () => {
  const { room, run, tap, items, ready, target } = furnished();
  assert.equal(items('burger').length, 3);
  assert.deepEqual(items('burger').map(entry => entry.id), ['burger-item-0', 'burger-item-1', 'burger-item-2']);
  assert.equal(ready('burger').length, 0);
  tap('grill-prep');
  run(0.5);
  assert.equal(ready('burger').length, 0, 'still being made');
  run(3);
  assert.equal(ready('burger').length, 1);
  tap('grill-prep'); tap('grill-prep'); tap('grill-prep');
  run(3.5);
  assert.equal(ready('burger').length, 3);
  const counter = target('serving-counter').object;
  for (const entry of items('burger')) assert.ok(entry.object.parent.parent === counter, 'child of the counter');
  // The three burgers sit on distinct slots of the counter top.
  const xs = items('burger').map(entry => entry.object.position.x).sort();
  assert.deepEqual(xs, [-0.8, 0, 0.8]);
});

test('tapping the drink machine puts cups on the red rack, at most three, one per shelf', () => {
  const { run, tap, items, ready, target } = furnished();
  for (let i = 0; i < 5; i++) tap('drink-machine');
  run(0.3);
  assert.equal(ready('drink').length, 0);
  run(2.5);
  assert.equal(ready('drink').length, 3);
  const rack = target('tray-return').object;
  for (const entry of items('drink')) assert.ok(entry.object.parent.parent === rack);
  assert.deepEqual(items('drink').map(entry => entry.object.position.y.toFixed(2)), ['0.40', '0.75', '1.10']);
});

test('a full line is refused with a small head shake and no penalty', () => {
  const { group, run, tap, ready } = furnished();
  for (let i = 0; i < 3; i++) tap('grill-prep');
  run(3.5);
  const cook = group.getObjectByName('Grill Cook');
  const head = cook.getObjectByName('head');
  let shook = false;
  tap('grill-prep');
  for (let t = 0; t < 0.9; t += 0.03) { run(0.03, 0.03); if (Math.abs(head.rotation.y) > 0.05) shook = true; }
  assert.ok(shook, 'the cook shakes their head');
  assert.equal(ready('burger').length, 3);
});

test('items can be dragged, consume() frees the slot and the next tap refills it', () => {
  const { run, tap, items, ready } = furnished();
  tap('grill-prep'); tap('grill-prep'); tap('grill-prep'); run(3.5);
  const [first] = ready('burger');
  assert.equal(first.kind, 'burger');
  assert.equal(typeof first.consume, 'function');
  assert.equal(first.consume(), true);
  assert.equal(first.object.visible, false);
  assert.equal(first.enabled(), false);
  assert.equal(first.consume(), false);
  assert.equal(ready('burger').length, 2);
  tap('grill-prep'); run(3.5);
  assert.equal(ready('burger').length, 3);
  assert.ok(items('burger').every(entry => entry.object.visible));
});

test('a real drag picks the item, not its furniture, and an unaccepted drop returns it to its slot', () => {
  const { room, run, tap, ready, target } = furnished();
  tap('grill-prep'); run(3.5);
  const [burger] = ready('burger');
  const home = burger.object.position.clone();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
  camera.position.set(...room.config.position); camera.lookAt(...room.config.target); camera.updateMatrixWorld();
  const canvas = { getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 800 }) };
  const accepted = [];
  const dragDrop = createDragDrop(THREE, { canvas, camera, onAccepted: (entry, zone) => accepted.push([entry.id, zone?.id]) });
  dragDrop.setScene(room.config.id, room.dragTargets, room.dropZones);
  const screen = point => {
    const p = point.clone().project(camera);
    return { clientX: (p.x + 1) * 400, clientY: (1 - p.y) * 400, pointerType: 'mouse' };
  };
  const top = burger.object.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.12, 0));
  dragDrop.prepare(screen(top));
  assert.equal(dragDrop.move({ ...screen(top), clientX: screen(top).clientX + 40, clientY: screen(top).clientY - 40 }), true);
  assert.equal(dragDrop.active, true);
  assert.equal(burger.object.scale.x > 1, true, 'lifted while held');
  assert.notDeepEqual(burger.object.position.toArray(), home.toArray());
  dragDrop.finish({ ...screen(top), clientX: 700, clientY: 100 });
  assert.deepEqual(burger.object.position.toArray(), home.toArray());
  assert.equal(burger.object.scale.x, 1);
  assert.deepEqual(accepted, []);
  assert.ok(burger.enabled(), 'still ready');
  // The furniture it stands on is still where it was.
  assert.ok(target('serving-counter').object.position.x > 0);
});

test('with reduced motion items are ready at once', () => {
  const { run, tap, ready } = furnished(() => true);
  tap('grill-prep'); tap('drink-machine');
  run(0.1);
  assert.equal(ready('burger').length, 1);
  assert.equal(ready('drink').length, 1);
});

test('food moves with its furniture and survives save and restore', () => {
  const { room, run, tap, items, ready, target } = furnished();
  tap('grill-prep'); tap('grill-prep'); tap('drink-machine'); run(3.5);
  const counter = target('serving-counter');
  const before = items('burger')[0].object.getWorldPosition(new THREE.Vector3());
  counter.object.position.x -= 1;
  counter.object.updateMatrixWorld(true);
  const after = items('burger')[0].object.getWorldPosition(new THREE.Vector3());
  assert.ok(Math.abs(before.x - after.x - 1) < 1e-6);
  const saved = JSON.parse(JSON.stringify(room.captureState()));
  tap('grill-prep'); run(3.5);
  items('burger')[0].consume();
  room.restoreState(saved);
  assert.equal(ready('burger').length, 2);
  assert.equal(ready('drink').length, 1);
  room.restoreState(undefined);
  assert.equal(ready('burger').length, 0);
});

test('the food models are small groups for the customer tables', () => {
  const kit = createSceneKit(THREE, new THREE.Scene(), { flatShading: true });
  for (const model of [createBurgerModel(THREE, kit), createCupModel(THREE, kit)]) {
    const box = new THREE.Box3().setFromObject(model);
    assert.ok(box.min.y >= -1e-6 && box.max.y < 0.45 && box.max.x - box.min.x < 0.4);
  }
});
