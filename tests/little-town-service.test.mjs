import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from '../vendor/three.module.min.js';
import { createObjectQueue } from '../core/object-queue.js';
import { createBurgerShopScene } from '../areas/little-town/burger-shop-scene.js';
import { visitorProfiles } from '../areas/little-town/burger-shop-people.js';

function shop({ tables = ['a', 'b', 'c', 'd'] } = {}) {
  const scene = new THREE.Scene();
  const room = createBurgerShopScene({ THREE, scene, reducedMotion: () => false });
  const queue = createObjectQueue(room.objectQueue);
  while (queue.current) assert.ok(queue.place(queue.current, { point: queue.current.object.position.clone() }));
  for (const id of ['a', 'b', 'c', 'd']) {
    if (!tables.includes(id)) room.dragTargets.find(t => t.id === 'table-set-' + id).object.visible = false;
  }
  const service = room.residents.service;
  const run = (seconds, dt = 0.05) => { for (let t = 0; t < seconds; t += dt) room.update(dt, undefined); };
  const until = (condition, limit = 120) => { for (let t = 0; t < limit; t += 0.05) { if (condition()) return true; room.update(0.05, undefined); } return condition(); };
  const target = id => room.dragTargets.find(t => t.id === id);
  const zone = id => room.dropZones.find(z => z.id === id);
  const tap = id => room.tapTargets.find(t => t.id === id).onTap();
  const items = kind => room.dragTargets.filter(t => t.kind === kind);
  const bubble = visitor => scene.getObjectByName(`Burger Shop bubble ${visitorProfiles.findIndex(v => v.name === visitor) + 1}`);
  const person = name => scene.getObjectByName(name);
  // Same steps as the drag-drop engine: a zone must accept, then onDrop must not refuse.
  function drop(item, zoneId) {
    const z = zone(zoneId);
    item.onDragState?.(true);
    const accepted = z.accepts(item) && z.onDrop(item, { point: new THREE.Vector3() }) !== false;
    item.onDragState?.(false);
    return accepted;
  }
  function produce(kind) {
    const maker = kind === 'burger' ? 'grill-prep' : 'drink-machine';
    tap(maker);
    assert.ok(until(() => items(kind).some(i => i.enabled()), 30), kind);
    return items(kind).find(i => i.enabled());
  }
  return { scene, room, service, run, until, target, zone, tap, items, bubble, person, drop, produce };
}
const asking = service => service.customers.filter(c => c.state === 'waiting');

test('a visitor walks in from outside, sits, and a picture bubble shows what they want', () => {
  const { service, until, bubble, person, run } = shop();
  assert.ok(until(() => asking(service).length > 0, 60));
  run(.3);
  const c = asking(service)[0];
  assert.ok(['burger', 'drink'].includes(c.want));
  const b = bubble(c.visitor);
  assert.equal(b.visible, true);
  assert.equal(b.getObjectByName(c.want === 'burger' ? 'Bubble burger' : 'Bubble drink').visible, true);
  assert.equal(b.getObjectByName(c.want === 'burger' ? 'Bubble drink' : 'Bubble burger').visible, false);
  assert.equal(person(c.visitor).userData.activity, 'sit');
});

test('a full visit: serve the right table, eat, trash to the bin with the lid opening, visitor walks out and vanishes', () => {
  const { service, until, run, drop, produce, bubble, person, target, zone } = shop();
  produce('burger'); produce('drink');
  assert.ok(until(() => asking(service).length > 0, 90));
  run(.3);
  const c = asking(service)[0];
  const kind = c.want;
  const wrong = ['a', 'b', 'c', 'd'].map(x => 'table-set-' + x).find(id => id !== c.table);
  const item = produce(kind);
  const other = kind === 'burger' ? 'drink' : 'burger';
  // Wrong kind or wrong table is refused and the item stays available.
  const otherItem = produce(other);
  assert.equal(drop(otherItem, 'burger-serve-' + c.table), false);
  assert.equal(drop(item, 'burger-serve-' + wrong), false);
  assert.ok(item.enabled());
  assert.equal(drop(item, 'burger-serve-' + c.table), true);
  assert.equal(item.enabled(), false, 'the item was used up');
  assert.equal(bubble(c.visitor).visible && c.state === 'waiting', false);
  run(.5);
  assert.equal(bubble(c.visitor).visible, false, 'the bubble disappears once fulfilled');
  assert.equal(c.state, 'eating');
  assert.equal(person(c.visitor).userData.activity, 'sit');
  const first = service.trash.length;
  assert.ok(until(() => service.trash.length > first || c.state !== 'eating', 20));
  const dish = service.trash.at(-1);
  const trash = target(`burger-trash-${dish.table}-${dish.side}-${dish.kind}`);
  assert.equal(trash.object.visible, true);
  // Plans with a second request now ask for the drink; serve the rest of the plan.
  while (service.find(c.id) && c.plan.wants[c.stage] && c.state !== 'leaving') {
    assert.ok(until(() => c.state === 'waiting' || c.state === 'done' || c.state === 'leaving', 20));
    if (c.state === 'waiting') assert.ok(drop(produce(c.want), 'burger-serve-' + c.table));
    until(() => c.state === 'done' || c.state === 'leaving' || c.stage >= c.plan.wants.length, 20);
  }
  assert.ok(until(() => !service.find(c.id), 60), 'the visitor left');
  assert.equal(person(c.visitor).visible, false);
  assert.ok(person(c.visitor).position.x > -6.6, 'back at the door mark after vanishing');
  // Trash stays until dragged to the bin.
  const lid = zone('burger-trash-bin-zone').object.getObjectByName('Trash lid');
  const pile = service.trash.slice();
  assert.ok(pile.length >= 1);
  const t = target(`burger-trash-${pile[0].table}-${pile[0].side}-${pile[0].kind}`);
  assert.ok(lid.rotation.x === 0);
  t.onDragState(true);
  t.object.parent.worldToLocal(zone('burger-trash-bin-zone').object.position.clone());
  const bin = zone('burger-trash-bin-zone').object.position;
  t.object.parent.updateMatrixWorld(true);
  t.object.position.copy(t.object.parent.worldToLocal(bin.clone()));
  run(.5);
  assert.ok(lid.rotation.x < -1.5, 'the lid opens while trash is near the bin');
  assert.equal(drop(t, 'burger-trash-bin-zone'), true);
  assert.equal(t.object.visible, false);
  assert.equal(service.trash.length, pile.length - 1);
  run(1.5);
  assert.ok(lid.rotation.x === 0, 'the lid closes again');
});

test('two customers at one table: a burger or a drink is accepted when it satisfies one of them', () => {
  const { service, until, drop, produce, run } = shop({ tables: ['a'] });
  produce('burger'); produce('burger'); produce('drink'); produce('drink');
  assert.ok(until(() => service.customers.filter(c => c.state === 'waiting').length >= 2, 200));
  run(.2);
  const [x, y] = asking(service);
  assert.equal(x.table, y.table);
  for (const kind of ['burger', 'drink']) {
    const wanted = asking(service).filter(c => c.want === kind).length;
    for (let i = 0; i < wanted; i++) assert.equal(drop(produce(kind), 'burger-serve-' + x.table), true, kind);
    const extra = produce(kind);
    assert.equal(drop(extra, 'burger-serve-' + x.table), false, 'no one else wants it');
  }
});

test('moving a table sends its visitors away', () => {
  const { service, until, run, drop, produce, room, target, person } = shop({ tables: ['a'] });
  produce('burger'); produce('drink');
  assert.ok(until(() => asking(service).length > 0, 90));
  run(.2);
  const c = asking(service)[0];
  const table = target('table-set-a');
  table.onDragState(true);
  run(.5);
  table.onDragState(false);
  assert.ok(until(() => !service.find(c.id), 60), 'the visitor gave up the seat and left');
  assert.equal(person(c.visitor).visible, false);
});

test('a table with trash is not used again until the trash is cleaned', () => {
  const { service, until, run, drop, produce, zone, target } = shop({ tables: ['a'] });
  produce('burger'); produce('drink');
  assert.ok(until(() => asking(service).length > 0, 90));
  run(.2);
  const first = asking(service)[0];
  assert.ok(drop(produce(first.want), 'burger-serve-' + first.table));
  assert.ok(until(() => service.trash.length > 0, 30));
  const newest = Math.max(...service.customers.map(c => c.id));
  run(60);
  assert.ok(Math.max(0, ...service.customers.map(c => c.id)) <= newest || service.customers.length === 0, 'nobody new sat at the dirty table');
  assert.ok(service.dirty('table-set-a'));
  for (const dish of service.trash) {
    const t = target(`burger-trash-${dish.table}-${dish.side}-${dish.kind}`);
    assert.ok(drop(t, 'burger-trash-bin-zone'));
  }
  assert.equal(service.dirty('table-set-a'), false);
  assert.ok(until(() => service.customers.some(c => c.id > newest), 90), 'a new visitor comes once the table is clean');
});

test('arrivals depend on which items can be made', () => {
  const { service, run, room } = shop();
  room.dragTargets.find(t => t.id === 'grill-prep').object.visible = false;
  run(120);
  assert.ok(service.servedCount === 0);
  for (const c of service.customers) assert.deepEqual(c.plan.wants, ['drink']);
});
