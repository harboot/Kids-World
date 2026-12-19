import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from '../vendor/three.module.min.js';
import { createObjectQueue } from '../core/object-queue.js';
import { createBurgerShopScene } from '../areas/little-town/burger-shop-scene.js';
import { staffRoles, visitorProfiles } from '../areas/little-town/burger-shop-people.js';

function furnished(reducedMotion = () => false) {
  const scene = new THREE.Scene();
  const room = createBurgerShopScene({ THREE, scene, reducedMotion }, { arrange: true });
  const queue = createObjectQueue(room.objectQueue);
  while (queue.current) assert.ok(queue.place(queue.current, { point: queue.current.object.position.clone() }));
  const group = scene.getObjectByName('Burger Shop Residents');
  const find = name => group.getObjectByName(name);
  const run = (seconds, dt = 0.05) => { for (let t = 0; t < seconds; t += dt) room.update(dt, undefined); };
  return { scene, room, group, find, run };
}

test('the Burger Shop has four kitchen staff with their own jobs and ten visitors, and one waiter', () => {
  const { group } = furnished();
  assert.equal(staffRoles.length, 4);
  assert.equal(visitorProfiles.length, 10);
  assert.equal(group.children.length, 15);
  assert.deepEqual(new Set(staffRoles.map(role => role.job)).size, 4);
  assert.ok(group.children.some(child => child.name === 'Waiter'));
  for (const child of group.children) assert.ok(child.getObjectByName('head') || child.children.length, child.name);
});

test('each staff member stands at their own station and does their job, no matter what the visitors do', () => {
  const { room, find, run } = furnished();
  run(12);
  const station = id => room.dragTargets.find(target => target.id === id).object;
  const seen = new Set();
  for (const role of staffRoles) {
    const person = find(role.name);
    assert.ok(person.visible, role.name);
    assert.equal(person.userData.activity, role.job, role.name);
    seen.add(person.userData.activity);
    assert.ok(person.position.distanceTo(station(role.station).position) < 1.6, role.name);
  }
  assert.equal(seen.size, 4);
});

test('staff follow a station that the player moves', () => {
  const { room, find, run } = furnished();
  run(8);
  const target = room.dragTargets.find(item => item.id === 'fries-station');
  const cook = find('Fries Cook');
  const floor = room.dropZones.find(zone => zone.id === 'burger-shop-floor');
  target.onDragState(true);
  assert.ok(floor.onDrop(target, { point: new THREE.Vector3(-2.2, 0, -0.2) }));
  target.onDragState(false);
  assert.ok(Math.abs(target.object.position.x - 1.7) > 1);
  run(25);
  assert.equal(cook.userData.activity, 'fries');
  assert.ok(cook.position.distanceTo(target.object.position) < 1.6, String(cook.position.toArray()));
});

test('staff stay hidden until their station is unpacked', () => {
  const scene = new THREE.Scene();
  const room = createBurgerShopScene({ THREE, scene, reducedMotion: () => false }, { arrange: true });
  createObjectQueue(room.objectQueue);
  for (let t = 0; t < 1; t += 0.05) room.update(0.05, undefined);
  const group = scene.getObjectByName('Burger Shop Residents');
  for (const role of staffRoles) assert.equal(group.getObjectByName(role.name).visible, false, role.name);
});

test('visitors come in through the door, sit on reachable seats and wait to be served; at most four are inside', () => {
  const { find, run } = furnished();
  const names = visitorProfiles.map(v => v.name);
  const seated = new Set();
  const seats = new Set();
  let most = 0;
  for (let t = 0; t < 200; t += 0.1) {
    run(0.1, 0.05);
    const inside = names.filter(name => find(name).visible);
    most = Math.max(most, inside.length);
    for (const name of inside) {
      const person = find(name);
      if (person.userData.activity === 'sit') {
        seated.add(name);
        seats.add(`${Math.round(person.position.x * 2)},${Math.round(person.position.z * 2)}`);
      }
      assert.ok(Math.abs(person.position.x) < 8.3 && Math.abs(person.position.z) < 3.6, name);
    }
  }
  assert.ok(most >= 2 && most <= 4, String(most));
  assert.ok(seated.size >= 3, [...seated].join());
  assert.ok(seats.size >= 3, String(seats.size));
});

test('visitors do not sit at a table that was taken away or fully blocked', () => {
  const { room, find, run } = furnished();
  for (const target of room.dragTargets.filter(item => item.id.startsWith('table-set'))) target.object.visible = false;
  run(30);
  for (const { name } of visitorProfiles) assert.equal(find(name).visible, false, name);
});

test('reduced motion keeps the job poses still', () => {
  const { find, run } = furnished(() => true);
  run(10);
  const cook = find('Grill Cook');
  const before = cook.position.toArray().join();
  run(2);
  assert.equal(cook.position.toArray().join(), before);
  assert.equal(cook.userData.activity, 'grill');
});

test('the cashier stands behind the counter (the plain side) and the cooks on the drawer side, also after a turn', () => {
  const { room, find, run } = furnished();
  run(10);
  const side = (name, id) => {
    const object = room.dragTargets.find(target => target.id === id).object;
    object.updateMatrixWorld(true);
    return object.worldToLocal(find(name).position.clone()).z;
  };
  assert.ok(side('Cashier', 'cashier') < -0.4, String(side('Cashier', 'cashier')));
  for (const [name, id] of [['Grill Cook', 'grill-prep'], ['Fries Cook', 'fries-station'], ['Drinks Server', 'drink-machine']]) {
    assert.ok(side(name, id) > 0.4, name);
  }
  // Turn the cashier counter by tapping its rotate handler; the cashier ends up behind it again.
  const tap = room.tapTargets.find(target => target.id === 'cashier');
  assert.ok(tap.onRotate());
  run(15);
  assert.ok(side('Cashier', 'cashier') < -0.4, String(side('Cashier', 'cashier')));
});
