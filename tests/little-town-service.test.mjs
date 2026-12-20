import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from '../vendor/three.module.min.js';
import { createBurgerShopScene } from '../areas/little-town/burger-shop-scene.js';
import { burgerShopConfig as config } from '../areas/little-town/burger-shop-config.js';

function shop(options = {}) {
  const scene = new THREE.Scene();
  const room = createBurgerShopScene({ THREE, scene, reducedMotion: () => false, ...options });
  const service = room.residents.service;
  const run = (seconds, dt = .05) => { for (let t = 0; t < seconds; t += dt) room.update(dt, undefined); };
  const until = (condition, limit = 120) => {
    for (let t = 0; t < limit; t += .05) { if (condition()) return true; room.update(.05, undefined); }
    return condition();
  };
  const target = id => room.tapTargets.find(t => t.id === id);
  const bubbles = () => scene.children.filter(o => o.name.startsWith('Burger Shop bubble') && o.visible);
  return { scene, room, service, run, until, target, bubbles };
}

test('opens with a fully furnished tap-only shop and NPCs arrive without input', () => {
  const { room, target, service, until, bubbles } = shop();
  assert.deepEqual(room.objectQueue, []);
  assert.deepEqual(room.dragTargets, []);
  assert.equal(room.tapGuide, false);
  for (const id of ['door', 'table-set-a', 'table-set-b', 'cashier', 'grill-prep', 'serving-counter', 'fries-cabinet', 'trash-bin'])
    assert.ok(target(id).object.visible, id);
  assert.ok(until(() => service.customers.some(c => c.state === 'waiting'), 60));
  assert.ok(bubbles().length <= config.maxBubbles);
});

test('waiter walks to a cabinet, carries every food kind and serves customers without any taps', () => {
  const { room, service, run } = shop();
  const waiter = room.residents.actors.waiter.root;
  const carried = new Set(), delivered = new Set();
  let moved = 0, paid = false, departed = 0, previous = waiter.position.clone();
  service.subscribe(event => {
    if (event.type === 'serve') delivered.add(event.kind);
    if (event.type === 'gone') departed++;
  });
  for (let i = 0; i < 3600; i++) {
    run(.05);
    const current = waiter.position.clone();
    moved += previous.distanceTo(current);
    previous = current;
    for (const kind of ['burger', 'drink', 'fries']) {
      if (waiter.getObjectByName('Waiter carrying ' + kind).visible) carried.add(kind);
    }
    if (room.residents.actors.visitors.some(actor => actor.root.userData.activity === 'pay')) paid = true;
  }
  assert.ok(moved > 10, 'waiter actually walks');
  assert.deepEqual([...carried].sort(), ['burger', 'drink', 'fries']);
  assert.deepEqual([...delivered].sort(), ['burger', 'drink', 'fries']);
  assert.ok(paid && departed > 0, 'customers pay and leave on their own');
});

test('counter burger floats into six separated layers, ignores repeated taps, and reassembles', () => {
  const { target, until, run } = shop();
  const burger = target('burger-item-0');
  assert.ok(until(() => burger.canDeliver(), 8));
  const model = burger.object.getObjectByName('Burger');
  const layers = ['Bottom bun', 'Patty', 'Cheese', 'Tomato', 'Lettuce', 'Top bun'].map(name => model.getObjectByName(name));
  assert.ok(layers.every(Boolean));
  const original = layers.map(layer => layer.position.y);
  burger.onTap();
  run(1.1);
  assert.equal(burger.canDeliver(), false, 'busy until reveal ends');
  assert.ok(model.position.y > .2);
  for (let i = 1; i < layers.length; i++) assert.ok(layers[i].position.y - layers[i - 1].position.y > .14);
  burger.onTap();
  run(3);
  assert.deepEqual(layers.map(layer => layer.position.y), original);
  assert.equal(model.position.y, 0);
});

test('served burger remains visible through the reveal even near the end of eating', () => {
  const { room, service, until, run } = shop();
  assert.ok(until(() => service.customers.some(c => c.eatingKind === 'burger'), 150));
  const customer = service.customers.find(c => c.eatingKind === 'burger');
  const target = room.tapTargets.find(t => t.id === 'burger-table-food-' + customer.table + ':' + customer.side);
  assert.ok(target.enabled());
  customer.eatLeft = .05;
  target.onTap();
  run(1);
  assert.ok(target.object.visible);
  assert.ok(target.object.getObjectByName('Top bun').position.y > .8);
  run(3);
  assert.ok(target.object.getObjectByName('Top bun').position.y < .4);
});

test('trash and stains clear automatically and the bin lid opens', () => {
  const { scene, room, service, until } = shop();
  assert.ok(until(() => service.trash.length > 0, 120));
  const ids = service.trash.map(t => t.id);
  assert.ok(until(() => scene.getObjectByName('Trash lid').rotation.x < -.8, 8));
  assert.ok(until(() => ids.every(id => !service.trash.some(t => t.id === id)), 12));
  const stain = room.residents.visits.spill.tapTarget;
  assert.ok(until(() => stain.object.visible, 60));
  assert.ok(until(() => !stain.object.visible, 12));
});

test('scene reset clears in-flight waiter food, reservations and burger animation', () => {
  const { room, service, until, run } = shop();
  const waiter = room.residents.actors.waiter.root;
  assert.ok(until(() => waiter.userData.carrying, 90));
  room.restoreState(undefined);
  assert.equal(service.inside, 0);
  assert.equal(waiter.userData.carrying, false);
  for (const kind of ['burger', 'drink', 'fries']) assert.equal(waiter.getObjectByName('Waiter carrying ' + kind).visible, false);
  run(1);
  assert.equal(service.inside, 0);
  assert.ok(until(() => service.servedCount > 0 && service.customers.some(c => c.state === 'eating'), 120));
});

test('no bubbles are shown in photo or CCTV mode', () => {
  for (const options of [{ isScenePhoto: () => true }, { isSceneRide: () => true }]) {
    const { service, until, run, bubbles } = shop(options);
    assert.ok(until(() => service.customers.some(c => c.state === 'waiting'), 60));
    run(1);
    assert.equal(bubbles().length, 0);
  }
});

test('fries jump and soda bubbles float, then food becomes available again', () => {
  for (const kind of ['fries', 'drink']) {
    const { target, until, run } = shop();
    const food = target(kind + '-item-0');
    assert.ok(until(() => food.canDeliver(), 12));
    const parts = [];
    food.object.traverse(part => { if (part.name.startsWith(kind === 'fries' ? 'Jumping fry' : 'Soda bubble')) parts.push(part); });
    assert.ok(parts.length >= 5);
    const y = parts.map(part => part.position.y);
    food.onTap();
    run(.65);
    assert.equal(food.canDeliver(), false);
    assert.ok(parts.some((part, i) => kind === 'fries' ? part.position.y > y[i] + .15 : part.visible && part.position.y > .4));
    run(3);
    assert.ok(parts.every((part, i) => kind === 'fries' ? part.position.y === y[i] : !part.visible));
  }
});

test('chef tosses a patty and waiter spins while the restaurant continues', () => {
  const { room, target, run, until, service } = shop();
  const cook = target('burger-person-grill-cook');
  const patty = cook.object.getObjectByName('Tossed patty');
  cook.onTap(); run(.5);
  assert.ok(patty.visible && cook.object.getObjectByName('Cook spatula').visible);
  assert.ok(patty.rotation.x > 1);
  run(2); assert.equal(patty.visible, false);
  const waiter = room.residents.actors.waiter;
  const yaw = waiter.visual.rotation.y;
  target('burger-person-waiter').onTap(); run(.6);
  assert.ok(Math.abs(waiter.visual.rotation.y - yaw) > 1);
  run(2); assert.equal(waiter.visual.rotation.y, yaw);
  assert.ok(until(() => service.customers.some(c => c.state === 'eating'), 120));
  const customer = room.residents.actors.visitors.find(actor => actor.root.visible);
  assert.ok(customer);
  target('burger-person-' + customer.name.toLowerCase().replaceAll(' ', '-')).onTap();
  run(.6);
  room.restoreState(undefined);
  assert.equal(service.inside, 0);
});

test('prop effects activate and restore without changing inventory', () => {
  const { scene, room, target, run } = shop();
  const coin = scene.getObjectByName('Play coin 0');
  const fridge = scene.getObjectByName('Fridge door hinge');
  const frost = scene.getObjectByName('Cold puff 0');
  const sauce = scene.getObjectByName('Sauce heart droplet 0');
  const stool = scene.getObjectByName('Spinning stool 0');
  const plate = scene.getObjectByName('Magic plate');
  const lid = scene.getObjectByName('Trash lid');
  const lamp = scene.getObjectByName('Lamp top bun').material;
  for (const id of ['cashier', 'burger-mini-fridge', 'condiment-stand', 'burger-stool-0', 'burger-magic-plate', 'trash-bin', 'burger-lamp']) target(id).onTap();
  run(.8);
  assert.ok(coin.visible);
  assert.ok(Math.abs(fridge.rotation.y) > 1 && frost.visible);
  assert.ok(sauce.visible);
  assert.ok(stool.rotation.y > 1);
  assert.ok(plate.position.y > 1.1);
  assert.ok(Math.abs(lid.rotation.x) > .05);
  assert.equal(lamp.emissiveIntensity, .65);
  room.restoreState(undefined);
  assert.equal(coin.visible, false);
  assert.equal(fridge.rotation.y, 0);
  assert.equal(frost.visible, false);
  assert.equal(sauce.visible, false);
  assert.equal(stool.rotation.y, 0);
  assert.equal(plate.position.y, .89);
  assert.notEqual(lamp.emissiveIntensity, .65);
  assert.deepEqual(room.objectQueue, []);
});
