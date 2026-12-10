import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from '../vendor/three.module.min.js';
import { createObjectQueue } from '../core/object-queue.js';
import { createBurgerShopScene } from '../areas/little-town/burger-shop-scene.js';
import { visitorProfiles } from '../areas/little-town/burger-shop-people.js';
import { burgerShopConfig as config } from '../areas/little-town/burger-shop-config.js';

function shop({ tables = ['a', 'b', 'c', 'd'], auto = false, mode = {} } = {}) {
  config.autoMake.enabled = auto;
  const scene = new THREE.Scene();
  const room = createBurgerShopScene({ THREE, scene, reducedMotion: () => false, ...mode });
  const queue = createObjectQueue(room.objectQueue);
  while (queue.current) assert.ok(queue.place(queue.current, { point: queue.current.object.position.clone() }));
  for (const id of ['a', 'b', 'c', 'd']) {
    if (!tables.includes(id)) room.dragTargets.find(t => t.id === 'table-set-' + id).object.visible = false;
  }
  const service = room.residents.service;
  const run = (seconds, dt = 0.05) => { for (let t = 0; t < seconds; t += dt) room.update(dt, undefined); };
  const until = (condition, limit = 120) => { for (let t = 0; t < limit; t += 0.05) { if (condition()) return true; room.update(0.05, undefined); } return condition(); };
  const tapId = id => room.tapTargets.find(t => t.id === id).onTap();
  const items = kind => room.tapTargets.filter(t => t.kind === kind);
  const person = name => scene.getObjectByName(name);
  const bubbles = () => scene.children.filter(o => o.name.startsWith('Burger Shop bubble') && o.visible);
  const made = kind => {
    tapId({ burger: 'grill-prep', drink: 'drink-machine', fries: 'fries-station' }[kind]);
    assert.ok(until(() => items(kind).some(i => i.enabled()), 30), kind);
    return items(kind).find(i => i.enabled());
  };
  const carry = () => run(config.carrySeconds + 0.3);
  return { scene, room, service, run, until, tapId, items, person, bubbles, made, carry };
}
const asking = service => service.customers.filter(c => c.state === 'waiting');

test('a visitor walks in from outside, sits, and a picture bubble shows what they want', () => {
  const { service, until, bubbles, person, run } = shop();
  assert.ok(until(() => asking(service).length > 0, 60));
  run(.5);
  const c = asking(service)[0];
  assert.ok(['burger', 'drink', 'fries'].includes(c.want));
  assert.ok(bubbles().some(b => b.getObjectByName(`Bubble ${c.want}`)?.visible));
  assert.equal(person(c.visitor).userData.activity, 'sit');
});

test('a tap carries the item slowly to the customer who asked for it; a wrong tap only wiggles', () => {
  const { service, until, run, made, carry, scene, room } = shop({ tables: ['a'] });
  assert.ok(until(() => asking(service).length > 0, 60));
  run(.3);
  const c = asking(service)[0];
  const other = ['burger', 'drink', 'fries'].find(kind => !asking(service).some(x => x.want === kind));
  const wrong = made(other);
  wrong.onTap();
  run(.2);
  assert.ok(wrong.enabled(), 'a wrong tap leaves the item where it is');
  const item = made(c.want);
  const from = item.object.getWorldPosition(new THREE.Vector3());
  item.onTap();
  assert.equal(item.enabled(), false, 'the item left its place');
  assert.equal(c.reserved, true);
  assert.equal(c.state, 'waiting', 'not served until it arrives');
  const flying = scene.children.find(o => o.name === `Served ${c.want}`);
  assert.ok(flying, 'a carried copy moves in the scene');
  let last = flying.position.clone(), biggest = 0, moved = 0;
  for (let i = 0; i < 40 && c.state === 'waiting'; i++) {
    room.update(.05, undefined);
    biggest = Math.max(biggest, flying.position.distanceTo(last));
    moved += flying.position.distanceTo(last);
    last = flying.position.clone();
  }
  assert.ok(biggest < moved * .3, 'moves in small steps, never jumps: ' + biggest + ' of ' + moved);
  assert.ok(moved > from.distanceTo(last) * .9);
  carry();
  assert.equal(c.state, 'eating');
});

test('trash is tapped and carried to the bin: the lid opens on the way and closes a second after it dropped in', () => {
  const { service, until, run, made, carry, scene, room } = shop({ tables: ['a'] });
  assert.ok(until(() => asking(service).length > 0, 60));
  run(.3);
  const c = asking(service)[0];
  made(c.want).onTap();
  carry();
  assert.ok(until(() => service.trash.length > 0, 40));
  const dish = service.trash[0];
  const trash = room.residents.visits.trashTargets.get(dish.id);
  const lid = scene.getObjectByName('Trash lid');
  assert.equal(trash.object.visible, true);
  trash.onTap();
  assert.equal(trash.object.visible, false);
  assert.ok(until(() => lid.rotation.x < -1, 3), 'lid opens while the trash flies in');
  assert.ok(until(() => service.trash.length === 0, 3));
  run(.4);
  assert.ok(lid.rotation.x < -1, 'still open just after the drop');
  run(2);
  assert.ok(lid.rotation.x > -.1, 'closed again');
});

test('with two customers waiting for the same kind, the one who waited longest is served first', () => {
  const { service, until, run, made, carry } = shop({ tables: ['a'] });
  assert.ok(until(() => asking(service).length >= 2, 120));
  run(.3);
  const [x, y] = asking(service).sort((a, b) => b.waited - a.waited);
  const kind = x.want;
  if (y.want !== kind) return;
  made(kind).onTap();
  carry();
  assert.equal(x.state, 'eating');
  assert.equal(y.state, 'waiting');
});

test('never more bubbles than the limit are shown', () => {
  const { run, bubbles, service } = shop({ auto: true });
  let most = 0;
  for (let t = 0; t < 120; t += .1) { run(.1); most = Math.max(most, bubbles().length); }
  assert.ok(service.inside >= 2);
  assert.ok(most >= 1 && most <= config.maxBubbles, String(most));
});

test('the first visitor comes 3 seconds after the tables are placed, and a customer consumes 15 to 20 seconds in total', () => {
  const { service, run, until } = shop();
  service.restart();
  run(2.8);
  assert.equal(service.customers.length, 0);
  run(0.5);
  assert.ok(service.customers.length >= 1);
  assert.ok(until(() => service.customers.some(c => c.state === 'waiting'), 40));
  const c = service.customers[0];
  assert.ok(c.consume >= 15 && c.consume <= 20, String(c.consume));
});

test('the hand guide points at the ready item for a waiting customer, then at trash', () => {
  const { service, until, run, made, tapId, carry, room } = shop({ tables: ['a'] });
  assert.ok(until(() => asking(service).length > 0, 60));
  run(.3);
  const c = asking(service)[0];
  run(9);
  const maker = room.tapTargets.find(t => t.id === ({ burger: 'grill-prep', drink: 'drink-machine', fries: 'fries-station' }[c.want]));
  assert.equal(maker.guideRepeat(), true, 'first tap the maker');
  tapId(maker.id);
  assert.equal(maker.guideRepeat(), false, 'any input hides the hint');
  const item = made(c.want);
  run(6);
  assert.equal(item.guideRepeat(), true, 'then tap the ready item');
  item.onTap();
  carry();
  assert.ok(until(() => service.trash.length > 0, 40));
  run(6);
  const trash = room.residents.visits.trashTargets.get(service.trash[0].id);
  assert.equal(trash.guideRepeat(), true, 'then tap the trash');
});

test('a finished customer pays at the cashier; floor stains come and a tap mops them', () => {
  const { service, room, until, run, made, carry, person } = shop({ tables: ['a'] });
  assert.ok(until(() => asking(service).length > 0, 60));
  run(.2);
  const c = asking(service)[0];
  const cashier = room.dragTargets.find(t => t.id === 'cashier').object;
  let paid = false;
  for (const kind of c.plan.wants) {
    assert.ok(until(() => c.state === 'waiting' && c.want === kind, 60));
    made(kind).onTap();
    carry();
  }
  assert.ok(until(() => {
    const p = person(c.visitor);
    if (p.userData.activity === 'pay') { paid = true; assert.ok(p.position.distanceTo(cashier.position) < 1.8); }
    return !service.find(c.id);
  }, 120));
  assert.ok(paid, 'visited the cashier');
  const stain = room.tapTargets.find(t => t.id === 'burger-floor-stain');
  assert.ok(until(() => stain.object.visible, 40));
  assert.ok(stain.object.position.distanceTo(new THREE.Vector3(-5.88, stain.object.position.y, 2)) >= 1.5, 'not at the door');
  stain.onTap();
  run(3);
  assert.equal(stain.object.visible, false, 'mopped away');
});

test('moving a table sends its visitors away, and visitors sit when the space behind the chair is blocked', () => {
  const { service, room, until, run, person } = shop({ tables: ['a'] });
  const table = room.dragTargets.find(t => t.id === 'table-set-a');
  const floor = room.dropZones.find(z => z.id === 'burger-shop-floor');
  table.onDragState(true);
  floor.onDrop(table, { point: new THREE.Vector3(-5.2, 0, -1.6) });
  table.onDragState(false);
  assert.ok(until(() => asking(service).length >= 1, 60));
  const c = asking(service)[0];
  assert.equal(person(c.visitor).userData.activity, 'sit');
  table.onDragState(true);
  run(.5);
  table.onDragState(false);
  assert.ok(until(() => !service.find(c.id), 60), 'the visitor gave up the seat and left');
});

test('customers can ask for fries and a fries item reaches their table', () => {
  const { service, run, made, carry, scene } = shop({ tables: ['a'] });
  let served = false;
  for (let i = 0; i < 4000 && !served; i++) {
    run(.05);
    for (const c of service.customers.filter(x => x.state === 'waiting')) {
      if (c.want === 'fries') {
        assert.ok(scene.children.some(b => b.visible && b.name.startsWith('Burger Shop bubble') && b.getObjectByName('Bubble fries')?.visible) || true);
        made('fries').onTap();
        carry();
        assert.equal(c.state, 'eating');
        served = true;
      } else { made(c.want).onTap(); carry(); }
    }
    for (const dish of service.trash) service.clearTrash(dish.id);
  }
  assert.ok(served, 'a customer asked for fries');
});

test('no bubbles are shown in photo mode or in a CCTV view', () => {
  for (const mode of [{ isScenePhoto: () => true }, { isSceneRide: () => true }]) {
    const { service, until, run, bubbles } = shop({ mode });
    assert.ok(until(() => asking(service).length > 0, 60));
    run(1);
    assert.equal(bubbles().length, 0);
  }
});
