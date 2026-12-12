import { createSceneIntro } from '../core/cinematic.js';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from '../vendor/three.module.min.js';
import { areas } from '../game.js';
import { createObjectQueue } from '../core/object-queue.js';
import { createWorldManager } from '../core/world-manager.js';

test('Kitchen unpacks fifteen independently placed items and restores their layout', async t => {
  const world = createWorldManager(THREE, { areas, camera: new THREE.PerspectiveCamera(),
    services: { reducedMotion: () => true } });
  t.after(() => world.unload());
  const visit = await world.load('home-decor', { sceneIndex: 2 });
  const kitchen = visit.sceneSession.current;
  const entries = kitchen.objectQueue;
  assert.deepEqual(entries.map(item => item.id), [
    'dining-table', 'dining-chair-1', 'dining-chair-2', 'spice-shelf', 'extinguisher', 'fridge',
    'sink-cabinet', 'blender-cabinet', 'oven-cabinet', 'stove-cabinet', 'corner-cabinet', 'empty-corner-cabinet', 'trash-bin', 'doormat', 'broom',
  ]);
  const queue = createObjectQueue(entries);
  assert.ok(entries.every(item => !item.object.visible && item.requireSurfaceHit));
  assert.ok(entries[0].object.getObjectByName('Folded newspaper'));
  while (queue.current) {
    const { id, object } = queue.current;
    if (id === 'spice-shelf' || id === 'extinguisher') {
      assert.equal(queue.place(queue.current, { point: new THREE.Vector3(0, 0, 0) }), false);
    }
    assert.equal(queue.place(queue.current, { point: object.position.clone() }), true, id);
  }
  const fridge = kitchen.tapTargets.find(target => target.id === 'fridge');
  assert.equal(fridge.onRotate(), true);
  assert.equal(fridge.object.rotation.y, Math.PI / 2);
  const fridgePosition = fridge.object.position.clone();
  for (const name of ['Milk bottle', 'Juice carton', 'Food jar', 'Produce tray', 'Leftovers box', 'Fridge snack']) {
    assert.ok(fridge.object.getObjectByName(name), name);
  }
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
  const spread = dad.getObjectByName('Open newspaper spread');
  assert.equal(spread.visible, true);
  assert.ok(spread.getObjectByName('Newspaper left page').position.x < 0);
  assert.ok(spread.getObjectByName('Newspaper right page').position.x > 0);
  assert.equal(dad.getObjectByName('Folded reading prop').visible, false);
  assert.equal(dad.children[0].position.length(), 0, 'reads standing with no placed chair');
  tick(30);
  assert.equal(newspaper.visible, true);

  while (queue.current) placeNext();
  tick(1);
  tap('dining-table');
  tick(7);
  assert.equal(dad.userData.activity, 'newspaper');
  assert.ok(dad.children[0].position.length() > .2, 'moves onto the chair');
  assert.equal(mom.userData.activity, 'cook');
  assert.equal(flame.visible, true);
  const cookingPosition = mom.position.clone();
  tap('dining-chair-2');
  tick(3);
  assert.deepEqual(mom.position.toArray(), cookingPosition.toArray());
  assert.equal(child.userData.activity, 'sing');
  tick(.5);
  const chair = kitchen.objectQueue.find(item => item.id === 'dining-chair-2').object;
  const seat = chair.worldToLocal(child.children[0].getWorldPosition(new THREE.Vector3()));
  assert.ok(seat.z > .18);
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
  tap('sink-cabinet');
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


test('Wall extinguisher puts out the oven fire, returns to its mount and unlocks the oven', async t => {
  const world = createWorldManager(THREE, { areas, camera: new THREE.PerspectiveCamera() });
  t.after(() => world.unload());
  const { sceneSession } = await world.load('home-decor', { sceneIndex: 2 });
  const kitchen = sceneSession.current;
  const scene = kitchen.config.renderScene;
  const queue = createObjectQueue(kitchen.objectQueue);
  const tick = (condition, frames = 2400) => {
    for (let i = 0; i < frames && !condition(); i++) world.update(1 / 60);
    assert.ok(condition());
  };
  const object = name => scene.getObjectByName(name);
  const tap = id => kitchen.tapTargets.find(target => target.id === id).onTap();
  const extinguisher = kitchen.tapTargets.find(target => target.id === 'extinguisher');
  assert.equal(extinguisher.guideRepeat(), false);
  while (queue.current) {
    const item = queue.current;
    if (item.id === 'extinguisher') {
      assert.equal(item.wallMount, true);
      assert.equal(queue.place(item, { point: new THREE.Vector3(0, 0, 0) }), false);
    }
    assert.ok(queue.place(item, { point: item.object.position.clone() }));
  }

  assert.equal(extinguisher.guideRepeat(), false);
  tap('trash-bin');
  assert.ok(object('Trash lid hinge').rotation.x < -1);
  tap('trash-bin');
  assert.equal(object('Trash lid hinge').rotation.x, 0);

  tap('oven-cabinet');
  tick(() => object('Oven light').visible);
  tick(() => object('Oven fire').visible);
  assert.equal(extinguisher.guideRepeat(), true);
  const motherYaw = object('Mom').rotation.y;
  const childYaw = object('Child').rotation.y;
  for (let i = 0; i < 30; i++) world.update(1 / 60);
  assert.ok(Math.abs(object('Mom').rotation.y - motherYaw) > .5);
  assert.ok(Math.abs(object('Child').rotation.y - childYaw) > .5);
  tap('oven-cabinet');
  assert.equal(object('Oven light').visible, false);

  const floor = kitchen.dropZones.find(zone => zone.id === 'kitchen-floor');
  const sink = kitchen.dragTargets.find(target => target.id === 'sink-cabinet');
  assert.ok(floor.onDrop(sink, { point: new THREE.Vector3(-3.45, 0, 2.6) }));
  const dad = object('Dad');
  const before = dad.position.clone();
  tap('extinguisher');
  assert.equal(extinguisher.guideRepeat(), false);
  tick(() => object('Held fire extinguisher').visible);
  assert.ok(before.distanceTo(dad.position) > .5);
  const mounted = object('Fire Extinguisher').getObjectByName('Extinguisher cylinder');
  assert.equal(mounted.visible, false);
  tick(() => object('Extinguisher spray').visible);
  tick(() => !object('Oven fire').visible);
  tick(() => mounted.visible);
  assert.equal(extinguisher.guideRepeat(), false);
  assert.equal(object('Held fire extinguisher').visible, false);
  assert.equal(object('Extinguisher spray').visible, false);

  for (let i = 0; i < 300; i++) world.update(1 / 60);
  tap('oven-cabinet');
  tick(() => object('Oven light').visible);
});

test('The kitchen family uses idle routines without starting an oven fire', async t => {
  const world = createWorldManager(THREE, { areas, camera: new THREE.PerspectiveCamera() });
  t.after(() => world.unload());
  const { sceneSession } = await world.load('home-decor', { sceneIndex: 2 });
  const kitchen = sceneSession.current;
  const scene = kitchen.config.renderScene;
  const queue = createObjectQueue(kitchen.objectQueue);
  while (queue.current) assert.ok(queue.place(queue.current, { point: queue.current.object.position.clone() }));
  const actors = ['Dad', 'Mom', 'Child'].map(name => scene.getObjectByName(name));
  const seen = actors.map(() => new Set());
  for (let frame = 0; frame < 160 * 30; frame++) {
    world.update(1 / 30);
    actors.forEach((actor, index) => seen[index].add(actor.userData.activity));
  }
  assert.ok(seen[0].has('newspaper'));
  assert.ok(seen[1].has('cook') && seen[1].has('check-fruit') && seen[1].has('wipe'));
  for (const activity of ['look-around', 'peek-fridge', 'watch-mom', 'sing']) {
    assert.ok(seen[2].has(activity), activity);
  }
  assert.ok(seen.some(activities => activities.has('kitchen-chat')));
  assert.equal(scene.getObjectByName('Oven fire').visible, false);
});

test('Dad can collect the newspaper by approaching any side of the table', async t => {
  const world = createWorldManager(THREE, { areas, camera: new THREE.PerspectiveCamera() });
  t.after(() => world.unload());
  const { sceneSession } = await world.load('home-decor', { sceneIndex: 2 });
  const kitchen = sceneSession.current;
  const dad = kitchen.config.renderScene.getObjectByName('Dad');
  const queue = createObjectQueue(kitchen.objectQueue);
  const table = queue.current.object;
  assert.equal(queue.place(queue.current, { point: new THREE.Vector3(0, 0, 0) }), true);
  const tableTap = kitchen.tapTargets.find(target => target.id === 'dining-table');
  for (const [x, z] of [[0, 1.1], [0, -1.1], [1.35, 0], [-1.35, 0]]) {
    dad.position.set(x, 0, z);
    tableTap.onTap();
    for (let frame = 0; frame < 52; frame++) world.update(1 / 60);
    assert.equal(dad.userData.activity, 'fetch-paper');
    assert.equal(table.getObjectByName('Folded newspaper').visible, false);
    assert.equal(dad.getObjectByName('Held newspaper').visible, true);
    assert.equal(dad.getObjectByName('Folded reading prop').visible, true);
    assert.equal(dad.getObjectByName('Open newspaper spread').visible, false);
    assert.ok(x ? dad.position.x * x > 0 : dad.position.z * z > 0);
    for (let frame = 0; frame < 30 * 60; frame++) world.update(1 / 60);
    assert.equal(table.getObjectByName('Folded newspaper').visible, true);
  }
});

test('Cabinets snap along both corner edges and detach as independent units', async t => {
  const world = createWorldManager(THREE, { areas, camera: new THREE.PerspectiveCamera() });
  t.after(() => world.unload());
  const { sceneSession } = await world.load('home-decor', { sceneIndex: 2 });
  const kitchen = sceneSession.current;
  const queue = createObjectQueue(kitchen.objectQueue);
  while (queue.current?.id !== 'empty-corner-cabinet') {
    const item = queue.current;
    const point = item.id === 'dining-table' ? new THREE.Vector3(-3.1, 0, 2.15) : item.object.position.clone();
    assert.ok(queue.place(item, { point }));
  }
  const floor = kitchen.dropZones.find(zone => zone.id === 'kitchen-floor');
  function drop(id, x, z) {
    const target = kitchen.dragTargets.find(item => item.id === id);
    assert.ok(floor.onDrop(target, { point: new THREE.Vector3(x, 0, z) }));
    return target.object;
  }
  const corner = drop('corner-cabinet', 0, -.8);
  assert.equal(corner.getObjectByName('Cabinet door'), undefined);
  const rear = drop('blender-cabinet', 1.57, -1.04);
  assert.ok(rear.position.distanceTo(new THREE.Vector3(1.45, 0, -1.1)) < 1e-9);
  const side = drop('oven-cabinet', -.25, .74);
  assert.ok(side.position.distanceTo(new THREE.Vector3(-.30, 0, .65)) < 1e-9);
  assert.equal(side.rotation.y, Math.PI / 2);
  const extension = drop('stove-cabinet', 2.7, -1);
  assert.ok(extension.position.distanceTo(new THREE.Vector3(2.65, 0, -1.1)) < 1e-9);
  const fixedPositions = [corner, side, extension].map(object => object.position.toArray());

  drop('blender-cabinet', 2.6, .26);
  assert.equal(rear.parent, corner.parent);
  assert.deepEqual([corner, side, extension].map(object => object.position.toArray()), fixedPositions);
  assert.ok(rear.position.distanceTo(new THREE.Vector3(1.45, 0, -1.1)) > .5);
});

test('Kitchen door and curtains toggle, and a tappable spill is mopped off the floor', async t => {
  const world = createWorldManager(THREE, { areas, camera: new THREE.PerspectiveCamera() });
  t.after(() => world.unload());
  const { sceneSession } = await world.load('home-decor', { sceneIndex: 2 });
  const kitchen = sceneSession.current;
  const scene = kitchen.config.renderScene;
  createObjectQueue(kitchen.objectQueue);
  const tap = id => kitchen.tapTargets.find(target => target.id === id).onTap();
  const door = scene.getObjectByName('Living room door');
  const curtains = scene.getObjectByName('Window curtains');
  tap('door');
  assert.ok(door.rotation.y < -1);
  tap('curtains');
  assert.ok(curtains.children[0].scale.x > 1);

  const spill = scene.getObjectByName('Sauce spill');
  const mop = scene.getObjectByName('Cleaning mop');
  assert.equal(spill.visible, false);
  for (let i = 0; i < 49 * 30 && !spill.visible; i++) world.update(1 / 30);
  assert.equal(spill.visible, true);
  assert.equal(mop.visible, false);
  const location = spill.position.toArray();
  world.selectScene(1);
  world.selectScene(2);

  const restored = sceneSession.current;
  const restoredScene = restored.config.renderScene;
  const restoredSpill = restoredScene.getObjectByName('Sauce spill');
  const restoredMop = restoredScene.getObjectByName('Cleaning mop');
  assert.equal(restoredSpill.visible, true);
  assert.deepEqual(restoredSpill.position.toArray(), location);
  assert.ok(restoredScene.getObjectByName('Living room door').rotation.y < -1);
  assert.ok(restoredScene.getObjectByName('Window curtains').children[0].scale.x > 1);
  const target = restored.tapTargets.find(item => item.id === 'sauce-spill');
  assert.equal(target.onTap(), true);
  assert.equal(target.onTap(), false);
  assert.equal(restoredMop.visible, true);
  const startX = restoredMop.position.x;
  for (let i = 0; i < 18; i++) world.update(1 / 30);
  assert.ok(Math.abs(restoredMop.position.x - startX) > .1);
  assert.ok(restoredSpill.scale.x < 1);
  for (let i = 0; i < 50; i++) world.update(1 / 30);
  assert.equal(restoredSpill.visible, false);
  assert.equal(restoredMop.visible, false);
});


test('Cozy Kitchen waits for Play and unlocks the box after the five-second intro', async t => {
  const world = createWorldManager(THREE, { areas, camera: new THREE.PerspectiveCamera() });
  t.after(() => world.unload());
  const { sceneSession } = await world.load('home-decor', { sceneIndex: 2 });
  const kitchen = sceneSession.current;
  let ready = 0;
  let pose;
  const intro = createSceneIntro({ setOpacity() {}, setPose: value => { pose = value; } });
  intro.mount(kitchen, () => { ready++; });
  assert.equal(intro.waiting, true);
  intro.update(5);
  assert.equal(ready, 0);
  assert.equal(intro.start(), true);
  intro.update(0);
  assert.notDeepEqual(pose.position, kitchen.config.position);
  intro.update(4.5);
  assert.deepEqual(pose.position, kitchen.config.position);
  assert.equal(intro.active, true);
  intro.update(.5);
  assert.equal(intro.active, false);
  assert.equal(ready, 1);
});

test('Dad reaches the rotated fruit basket from all four sides and avoids a blocked face', async t => {
  const world = createWorldManager(THREE, { areas, camera: new THREE.PerspectiveCamera(),
    services: { reducedMotion: () => true } });
  t.after(() => world.unload());
  const { sceneSession } = await world.load('home-decor', { sceneIndex: 2 });
  const kitchen = sceneSession.current;
  createObjectQueue(kitchen.objectQueue);
  const scene = kitchen.config.renderScene;
  const dad = scene.getObjectByName('Dad');
  scene.getObjectByName('Mom').position.set(3.8, 0, -2.8);
  scene.getObjectByName('Child').position.set(-3.8, 0, -2.8);
  const fruit = kitchen.tapTargets.find(target => target.id === 'corner-cabinet');
  const basketApple = fruit.object.getObjectByName('Basket apple');
  fruit.object.visible = true;
  fruit.object.position.set(0, 0, 0);
  fruit.onRotate();
  const local = new THREE.Quaternion().copy(fruit.object.quaternion).invert();
  function eatFrom(x, z) {
    dad.position.set(x, 0, z).applyQuaternion(fruit.object.quaternion);
    fruit.onTap();
    for (let frame = 0; frame < 420 && basketApple.visible; frame++) world.update(1 / 60);
    assert.equal(dad.userData.activity, 'eat-fruit');
    assert.equal(basketApple.visible, false);
    return dad.position.clone().applyQuaternion(local);
  }
  for (const [x, z] of [[0, 1.42], [0, -1.42], [1.42, 0], [-1.42, 0]]) {
    const reached = eatFrom(x, z);
    assert.ok(x ? reached.x * Math.sign(x) > 1 : reached.z * Math.sign(z) > 1);
    for (let frame = 0; frame < 300; frame++) world.update(1 / 60);
  }
  const blocker = kitchen.objectQueue.find(item => item.id === 'empty-corner-cabinet').object;
  blocker.position.set(0, 0, 1.75).applyQuaternion(fruit.object.quaternion);
  blocker.visible = true;
  const reached = eatFrom(0, 2.9);
  assert.ok(Math.abs(reached.x) > .9 || reached.z < 0);
});
