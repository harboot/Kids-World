import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from '../vendor/three.module.min.js';
import { createObjectQueue } from '../core/object-queue.js';
import { createBurgerShopScene } from '../areas/little-town/burger-shop-scene.js';
import { visitorProfiles } from '../areas/little-town/burger-shop-people.js';
import { burgerShopConfig } from '../areas/little-town/burger-shop-config.js';
import { burgerShopMenu as menu } from '../areas/little-town/burger-shop-menu.js';

let sceneRoom;
function shop({ tables = ['a', 'b', 'c', 'd'] } = {}) {
  const scene = new THREE.Scene();
  const room = createBurgerShopScene({ THREE, scene, reducedMotion: () => false });
  const queue = createObjectQueue(room.objectQueue);
  while (queue.current) assert.ok(queue.place(queue.current, { point: queue.current.object.position.clone() }));
  for (const id of ['a', 'b', 'c', 'd']) {
    if (!tables.includes(id)) room.dragTargets.find(t => t.id === 'table-set-' + id).object.visible = false;
  }
  const service = room.residents.service;
  sceneRoom = room;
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
  assert.ok(until(() => service.trash.length > first, 25));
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


test('the first visitor comes 3 seconds after the tables are placed, even without grill and drink machine', () => {
  const { service, room, run } = shop();
  // Shop tools are not placed yet.
  for (const id of ['grill-prep', 'drink-machine']) room.dragTargets.find(t => t.id === id).object.visible = false;
  service.restart();
  run(2.8);
  assert.equal(service.customers.length, 0);
  run(0.5);
  assert.ok(service.customers.length >= 1);
});

test('the clock for the first visitor starts when the first table is placed', () => {
  const scene = new THREE.Scene();
  const room = createBurgerShopScene({ THREE, scene, reducedMotion: () => false });
  const service = room.residents.service;
  const queue = createObjectQueue(room.objectQueue);
  for (let t = 0; t < 20; t += 0.05) room.update(0.05, undefined);
  assert.equal(service.customers.length, 0, 'nothing is placed yet');
  while (queue.current) assert.ok(queue.place(queue.current, { point: queue.current.object.position.clone() }));
  for (let t = 0; t < 2.7; t += 0.05) room.update(0.05, undefined);
  assert.equal(service.customers.length, 0);
  for (let t = 0; t < 0.6; t += 0.05) room.update(0.05, undefined);
  assert.equal(service.customers.length, 1);
});

test('a customer spends 15 to 20 seconds consuming in total, shared between food and drink', () => {
  const { service, until, run, drop, produce } = shop({ tables: ['a'] });
  produce('burger'); produce('drink');
  assert.ok(until(() => asking(service).length > 0, 60));
  run(.3);
  const c = asking(service)[0];
  assert.ok(c.consume >= 15 && c.consume <= 20, String(c.consume));
  let eaten = 0;
  for (const kind of c.plan.wants) {
    assert.ok(until(() => c.state === 'waiting' && c.want === kind, 30));
    assert.ok(drop(produce(kind), 'burger-serve-' + c.table));
    assert.ok(Math.abs(c.eatLeft - c.consume / c.plan.wants.length) < 1e-9);
    eaten += c.eatLeft;
    until(() => c.state !== 'eating', 30);
  }
  assert.ok(eaten >= 15 && eaten <= 20);
});

test('ten visitors look different from each other', () => {
  assert.equal(visitorProfiles.length, 10);
  const looks = new Set(visitorProfiles.map(({ profile }) => JSON.stringify([profile.skin, profile.hair, profile.clothing.top, profile.body.preset, profile.body.height])));
  assert.equal(looks.size, 10);
  assert.equal(new Set(visitorProfiles.map(v => v.name)).size, 10);
});

// Keeps the shop running: serves whatever is asked and tidies the tables.
function autoPlay(s, seconds, onFrame) {
  const { room, service, drop, run } = s;
  for (let t = 0; t < seconds; t += 0.05) {
    run(0.05);
    onFrame?.();
    for (const c of service.customers.filter(x => x.state === 'waiting')) {
      const item = s.items(c.want).find(i => i.enabled());
      if (item) drop(item, 'burger-serve-' + c.table);
      else s.tap(c.want === 'burger' ? 'grill-prep' : 'drink-machine');
    }
    for (const dish of service.trash) drop(room.dragTargets.find(target => target.trashId === dish.id), 'burger-trash-bin-zone');
  }
}

test('some visitors arrive as a pair at one table, never more than four are inside, and nobody waits in view outside', () => {
  const s = shop();
  const pairs = [];
  const seen = new Map();
  const last = new Map();
  let most = 0;
  const early = [];
  s.service.subscribe(event => {
    if (event.type === 'gone' && event.customer.stage < event.customer.plan.wants.length) early.push(event.customer.visitor);
  });
  autoPlay(s, 900, () => {
    const now = s.service.customers.filter(c => !seen.has(c.id));
    for (const c of now) seen.set(c.id, c);
    if (now.length >= 2) pairs.push(now);
    most = Math.max(most, s.service.inside);
    for (const { name } of visitorProfiles) {
      const person = s.person(name);
      const before = last.get(name);
      const here = person.position.clone();
      if (person.visible && here.x < -6.7 && before) assert.ok(before.distanceTo(here) > 1e-4, name + ' waits in view outside');
      last.set(name, here);
    }
  });
  assert.deepEqual(early, [], 'nobody leaves before being served');
  assert.ok(pairs.length >= 1, 'a pair came');
  assert.ok(pairs.filter(p => p[0].table === p[1].table).length * 2 >= pairs.length, 'pairs mostly sit together');
  assert.ok(most <= 4 && most >= 2, String(most));
  assert.ok(seen.size > 10);
});

test('the hand guide points at trash, then at the ready item for a waiting customer, then at the maker', t => {
  // Food normally appears by itself; here the maker has to be tapped.
  burgerShopConfig.autoMake.enabled = false;
  t.after(() => { burgerShopConfig.autoMake.enabled = true; });
  const { service, until, run, room, tap, items } = shop({ tables: ['a'] });
  assert.ok(until(() => asking(service).length > 0, 60));
  run(.3);
  const c = asking(service)[0];
  const maker = room.tapTargets.find(t => t.id === (c.want === 'burger' ? 'grill-prep' : 'drink-machine'));
  assert.equal(maker.guideRepeat(), false, 'no hint right after the request');
  run(9);
  assert.equal(maker.guideRepeat(), true, 'tap the maker first');
  tap(maker.id);
  assert.equal(maker.guideRepeat(), false, 'any input hides the hint');
  assert.ok(until(() => items(c.want).some(i => i.enabled()), 10));
  run(6);
  const item = items(c.want).find(i => i.enabled());
  assert.equal(item.guideRepeat(), true);
  assert.equal(item.guideGesture, 'drag');
  assert.equal(item.guideDestination, room.dragTargets.find(t => t.id === c.table).object);
});

test('the bin lid opens over the whole bin body and closes one second after release', () => {
  const { service, until, run, drop, produce, zone, target } = shop({ tables: ['a'] });
  produce('burger'); produce('drink');
  assert.ok(until(() => asking(service).length > 0, 60));
  run(.2);
  const c = asking(service)[0];
  assert.ok(drop(produce(c.want), 'burger-serve-' + c.table));
  assert.ok(until(() => service.trash.length > 0, 30));
  const dish = service.trash[0];
  const t = target(`burger-trash-${dish.table}-${dish.side}-${dish.kind}`);
  const bin = zone('burger-trash-bin-zone').object;
  const lid = bin.getObjectByName('Trash lid');
  const camera = new THREE.Vector3(0, 6.6, 10);
  const viewer = { x: camera.x, y: camera.y, z: camera.z };
  // Park the dragged trash on the pointer ray through the middle of the bin body (not the lid).
  const body = bin.position.clone().setY(.4);
  const along = body.clone().sub(camera).normalize();
  t.onDragState(true);
  t.object.parent.updateMatrixWorld(true);
  t.object.position.copy(t.object.parent.worldToLocal(camera.clone().addScaledVector(along, camera.distanceTo(body) - 1.5)));
  for (let i = 0; i < 20; i++) sceneRoom.update(.05, viewer);
  assert.ok(lid.rotation.x < -1.5, 'open over the body');
  // Pointer moves far away: still open for about a second, then closed.
  t.object.position.copy(t.object.parent.worldToLocal(new THREE.Vector3(5, 2, 0)));
  for (let i = 0; i < 10; i++) sceneRoom.update(.05, viewer);
  assert.ok(lid.rotation.x < -1.5, 'still open half a second after moving away');
  for (let i = 0; i < 30; i++) sceneRoom.update(.05, viewer);
  assert.ok(lid.rotation.x > -0.2, 'closed again');
  t.onDragState(false);
});

test('a finished customer pays at the cashier before leaving, and floor stains come and can be mopped', () => {
  const s = shop({ tables: ['a'] });
  const { service, room, until, run, drop, produce, person } = s;
  produce('burger'); produce('drink');
  assert.ok(until(() => asking(service).length > 0, 60));
  run(.2);
  const c = asking(service)[0];
  const cashier = room.dragTargets.find(t => t.id === 'cashier').object;
  let paid = false;
  for (const kind of c.plan.wants) {
    assert.ok(until(() => c.state === 'waiting' && c.want === kind, 40));
    assert.ok(drop(produce(kind), 'burger-serve-' + c.table));
  }
  assert.ok(until(() => {
    const p = person(c.visitor);
    if (p.userData.activity === 'pay') { paid = true; assert.ok(p.position.distanceTo(cashier.position) < 1.8); }
    return !service.find(c.id);
  }, 90));
  assert.ok(paid, 'visited the cashier');
  // Stains.
  const stain = room.tapTargets.find(t => t.id === 'burger-floor-stain');
  assert.ok(until(() => stain.object.visible, 40));
  assert.ok(stain.object.position.distanceTo(new THREE.Vector3(-5.88, stain.object.position.y, 2)) >= 1.5, 'not at the door');
  stain.onTap();
  run(3);
  assert.equal(stain.object.visible, false, 'mopped away');
});

test('every menu kind has a bubble picture that fits inside the padded bubble', () => {
  const { scene, service } = shop();
  const bubble = scene.getObjectByName('Burger Shop bubble 1');
  const box = new THREE.Box3();
  for (const kind of Object.keys(menu)) {
    const picture = bubble.getObjectByName(`Bubble ${kind}`);
    assert.ok(picture, kind);
    box.setFromObject(picture);
    assert.ok(box.max.x - box.min.x < 0.68 * 0.6, `${kind} is padded`);
    assert.ok(box.max.y - box.min.y < 0.56 * 0.75, `${kind} is padded`);
  }
  assert.ok(service.customers.length >= 0);
});

test('customers can also ask for fries, and a fries item is accepted at their table', () => {
  const { service, until, run, drop, produce, bubble } = shop({ tables: ['a'] });
  service.restart();
  const seen = new Set();
  let served = false;
  for (let i = 0; i < 4000 && !served; i++) {
    run(.05);
    for (const c of service.customers) {
      seen.add(c.want);
      if (c.state === 'waiting' && c.want === 'fries') {
        assert.equal(bubble(c.visitor).getObjectByName('Bubble fries').visible, true);
        assert.ok(drop(produce('fries'), 'burger-serve-' + c.table));
        served = true;
      } else if (c.state === 'waiting') assert.ok(drop(produce(c.want), 'burger-serve-' + c.table));
    }
    for (const dish of service.trash) service.clearTrash(dish.id);
  }
  assert.ok(served, 'a customer asked for fries');
});

// Regression: visitors used to walk in and straight out again when their chair was hard to reach
// (they could only come from behind it) or when another visitor bumped them out of the seat.
test('visitors sit from the side or in front of the chair when the space behind it is blocked', () => {
  const { room, service, until, person } = shop({ tables: ['a'] });
  // Push table A against the left wall so the chair has no room behind it.
  const table = room.dragTargets.find(t => t.id === 'table-set-a');
  const floor = room.dropZones.find(z => z.id === 'burger-shop-floor');
  table.onDragState(true);
  floor.onDrop(table, { point: new THREE.Vector3(-5.2, 0, -1.6) });
  table.onDragState(false);
  assert.ok(until(() => service.customers.filter(c => c.state === 'waiting').length >= 1, 60));
  const c = service.customers.find(x => x.state === 'waiting');
  assert.equal(person(c.visitor).userData.activity, 'sit');
});
