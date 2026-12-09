import { createSceneIntro } from '../core/cinematic.js';
import { createTapPicker } from '../core/tap-interactions.js';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from '../vendor/three.module.min.js';
import { createDragDrop } from '../core/drag-drop.js';
import { createObjectQueue } from '../core/object-queue.js';
import { captureSceneState, restoreSceneState } from '../core/scene-state.js';
import { createStorageBathroomScene } from '../areas/home-decor/storage-bathroom-scene.js';

function setup(services = {}) {
  const scene = new THREE.Scene();
  const storage = createStorageBathroomScene({ THREE, scene, reducedMotion: () => true, ...services });
  const queue = createObjectQueue(storage.objectQueue);
  function place(point = queue.current.object.position.clone()) {
    assert.ok(queue.place(queue.current, { point }));
    storage.update(0);
  }
  function advanceTo(id) {
    while (queue.current && queue.current.id !== id) place();
    assert.equal(queue.current?.id, id);
  }
  return { scene, storage, queue, place, advanceTo };
}

test('four cartons can use all three shelf levels and follow independent racks', () => {
  const { storage, queue, place, advanceTo } = setup();
  const ids = storage.objectQueue.map(item => item.id);
  assert.equal(ids.filter(id => id.startsWith('storage-rack')).length, 4);
  assert.equal(ids.filter(id => id.startsWith('cardboard-box')).length, 4);
  const [rack, secondRack] = storage.objectQueue;
  advanceTo('cardboard-box');
  const carton = queue.current.object;
  function hitShelf(support, height) {
    const x = support.object.position.x, z = support.object.position.z;
    const origin = new THREE.Vector3(x, height + .15, z + .75);
    const ray = new THREE.Raycaster(origin, new THREE.Vector3(0, 0, -1), 0, .8);
    const hits = ray.intersectObject(queue.current.surface, true);
    assert.ok(hits.length);
    assert.deepEqual(hits[0].point.toArray(), [x, height, z]);
    return hits[0];
  }
  place(hitShelf(rack, .2).point);
  assert.equal(queue.place(queue.current, hitShelf(rack, .2)), false);
  place(hitShelf(rack, .85).point);
  place(hitShelf(rack, 1.5).point);
  place(hitShelf(secondRack, .85).point);

  const floorZone = storage.dropZones.find(zone => zone.id === 'storage-floor');
  const rackTarget = storage.dragTargets[0];
  assert.ok(floorZone.onDrop(rackTarget, { point: new THREE.Vector3(3.8, 0, 1) }));
  storage.update(0);
  assert.deepEqual(carton.position.toArray(), [3.8, .2, 1]);
  const state = captureSceneState(storage);
  const second = setup();
  restoreSceneState(second.storage, state);
  const loadedCarton = second.storage.objectQueue.find(item => item.id === 'cardboard-box').object;
  assert.deepEqual(loadedCarton.position.toArray(), [3.8, .2, 1]);
  const shelfZone = second.storage.dropZones.find(zone => zone.id === 'storage-rack-surfaces');
  const cartonTarget = second.storage.dragTargets.find(target => target.id === 'cardboard-box');
  assert.ok(shelfZone.onDrop(cartonTarget, { point: new THREE.Vector3(-3, 0, 1.65) }));
  assert.deepEqual(loadedCarton.position.toArray(), [-3, 0, 1.65]);
});

test('three chests and two tied bags are available, and the CCTV shows a solid door', () => {
  let ride;
  const { scene, storage, place, advanceTo } = setup({
    startSceneRide: options => { ride = options; return true; }, isSceneRide: () => Boolean(ride),
  });
  const ids = storage.objectQueue.map(item => item.id);
  assert.ok(ids.includes('storage-large-chest'));
  assert.equal(ids.filter(id => id.startsWith('storage-chest')).length, 2);
  assert.equal(ids.filter(id => id.startsWith('wrapped-bag')).length, 2);
  advanceTo('storage-chest');
  place();
  const chest = storage.tapTargets.find(target => target.id === 'storage-chest');
  const lid = chest.object.getObjectByName('Storage chest lid hinge');
  chest.onTap();
  assert.ok(lid.rotation.x < -1);
  const state = captureSceneState(storage);
  chest.onTap();
  assert.equal(lid.rotation.x, 0);
  restoreSceneState(storage, state);
  assert.ok(lid.rotation.x < -1);

  const cameras = storage.tapTargets.filter(target => target.id.endsWith('cctv'));
  assert.equal(cameras.length, 1);
  assert.equal(cameras[0].onTap(), true);
  assert.equal(ride.hold, true);
  const enclosure = scene.getObjectByName('Storage CCTV enclosure');
  const door = enclosure.getObjectByName('Storage CCTV solid door');
  const wireframe = scene.getObjectByName('Storage front wireframe doorway');
  storage.update(0);
  assert.ok(door.isMesh && enclosure.visible);
  const view = new THREE.PerspectiveCamera(38, 16 / 9, .07, 115);
  const look = new THREE.Vector3();
  ride.sample(view.position, look);
  view.lookAt(look);
  view.updateMatrixWorld();
  const projected = door.getWorldPosition(new THREE.Vector3()).project(view);
  assert.ok(Math.abs(projected.x) < .85 && Math.abs(projected.y) < .85);
  assert.equal(wireframe.visible, false);
  ride = null;
  storage.update(0);
  assert.equal(enclosure.visible, false);
  assert.equal(wireframe.visible, true);
});

test('floor placement works in either room, with wall mounting and a dedicated exhaust opening', () => {
  const { scene, storage, queue, place, advanceTo } = setup();
  advanceTo('bathroom-toilet');
  assert.equal(queue.current.surface.name, 'Scene 4 shared floor');
  place(new THREE.Vector3(4.8, 0, -2));
  const toilet = storage.objectQueue.find(item => item.id === 'bathroom-toilet').object;
  const sink = queue.current.object;
  place(new THREE.Vector3(-.75, 0, -2.2));
  assert.ok(sink.position.x < 1.2);
  const mirror = queue.current;
  assert.equal(scene.getObjectByName('Bathroom Mirror placement outline').visible, false);
  assert.equal(queue.place(mirror, { point: new THREE.Vector3(3.55, 0, 0) }), false);
  place(new THREE.Vector3(-2.25, 1.85, -3.39));
  assert.deepEqual(mirror.object.position.toArray(), [-2.25, 1.85, -3.39]);
  advanceTo('bathroom-shower');
  place(new THREE.Vector3(-.1, 0, 1));
  assert.equal(queue.current.id, 'bathroom-exhaust');
  scene.updateMatrixWorld(true);
  const rearPanels = scene.getObjectByName('bathroom-rear-wall-color').children;
  const ray = new THREE.Raycaster(new THREE.Vector3(5.14, 2.57, -2), new THREE.Vector3(0, 0, -1));
  assert.equal(ray.intersectObjects(rearPanels, false).length, 0);
  assert.equal(queue.place(queue.current, { point: new THREE.Vector3(2.5, 2.57, -3.39) }), false);
  place();
  assert.equal(queue.current.id, 'bathroom-towel-tissue');
  place(new THREE.Vector3(4.1, 1.15, -3.39));
  assert.equal(queue.remaining, 0);

  const ripple = toilet.getObjectByName('Flush ripple');
  storage.tapTargets.find(target => target.id === 'bathroom-toilet').onTap();
  assert.equal(ripple.visible, false);
  for (let step = 0; step < 700 && !ripple.visible; step++) storage.update(1 / 30);
  assert.equal(ripple.visible, true);
  storage.update(1.2);
  assert.equal(ripple.visible, false);
  const faucet = storage.tapTargets.find(target => target.id === 'bathroom-sink');
  const stream = sink.getObjectByName('Faucet water stream');
  faucet.onTap();
  for (let step = 0; step < 700 && !stream.visible; step++) storage.update(1 / 30);
  assert.equal(stream.visible, true);
  restoreSceneState(storage, captureSceneState(storage));
  assert.equal(stream.visible, false);
});

test('dragging the shower by its riser or base reaches the rear wall', () => {
  const { storage } = setup();
  const shower = storage.dragTargets.find(target => target.id === 'bathroom-shower').object;
  shower.visible = true;
  const camera = new THREE.PerspectiveCamera(38, 16 / 9, .07, 115);
  camera.position.set(...storage.config.position);
  camera.lookAt(...storage.config.target);
  camera.updateMatrixWorld();
  const width = 1280, height = 720;
  const canvas = { getBoundingClientRect: () => ({ left: 0, top: 0, width, height }) };
  const drag = createDragDrop(THREE, { canvas, camera });
  drag.setScene(storage.config.id, storage.dragTargets, storage.dropZones);
  const pointer = position => {
    const point = position.clone().project(camera);
    return { clientX: (point.x + 1) * width / 2, clientY: (1 - point.y) * height / 2, pointerType: 'mouse' };
  };

  for (const grabHeight of [1.78, .055]) {
    shower.position.set(3.8, 0, .2);
    shower.updateMatrixWorld(true);
    const grab = new THREE.Vector3(3.8, grabHeight, .06);
    const release = pointer(grab.clone().add(new THREE.Vector3(0, 0, -3.24)));
    if (grabHeight > 1) {
      const ray = new THREE.Raycaster();
      ray.setFromCamera(new THREE.Vector2(release.clientX / width * 2 - 1, 1 - release.clientY / height * 2), camera);
      assert.equal(ray.intersectObject(storage.dropZones.find(zone => zone.id === 'bathroom-floor').object, true).length, 0);
    }
    drag.prepare(pointer(grab));
    assert.equal(drag.move(release), true);
    assert.ok(Math.abs(shower.position.z - (-3.3 + .43)) < .035, String(grabHeight));
    assert.equal(drag.finish(release), true);
    assert.ok(Math.abs(shower.position.z - (-3.3 + .43)) < .035, String(grabHeight));
  }
});

test('the nearest resident reaches the shower through both doorways and uses a privacy mosaic', () => {
  const { scene, storage } = setup();
  const dad = scene.getObjectByName('Dad');
  const child = scene.getObjectByName('Child');
  dad.position.set(-2.4, 0, 1.2);
  child.position.set(-5, 0, -2);
  const shower = storage.tapTargets.find(target => target.id === 'bathroom-shower');
  shower.object.position.set(3.6, 0, -.9);
  shower.object.visible = true;
  const water = scene.getObjectByName('Running shower');
  const mosaic = dad.getObjectByName('Shower privacy mosaic');
  shower.onTap();
  assert.equal(dad.userData.activity, 'approach:storage-shower');
  assert.notEqual(child.userData.activity, 'approach:storage-shower');
  assert.equal(water.visible, false);

  let previousZ = dad.position.z;
  const crossings = [];
  for (let i = 0; i < 540 && !water.visible; i++) {
    storage.update(1 / 30);
    if ((previousZ < 3.4) !== (dad.position.z < 3.4)) crossings.push(dad.position.x);
    previousZ = dad.position.z;
  }
  assert.equal(crossings.length, 2);
  assert.ok(Math.abs(crossings[0] + 2.4) < .46);
  assert.ok(Math.abs(crossings[1] - 3.6) < .46);
  assert.equal(dad.userData.activity, 'storage-shower');
  assert.equal(water.visible, true);
  assert.equal(mosaic.visible, true);
  assert.equal(child.getObjectByName('Shower privacy mosaic').visible, false);

  const target = storage.dragTargets.find(item => item.id === shower.id);
  target.onDragState(true);
  assert.equal(water.visible, false);
  assert.equal(mosaic.visible, false);
  target.onDragState(false);
});

test('residents inspect placed storage furniture, use the toilet and return to the storage room', () => {
  const scene = new THREE.Scene();
  const storage = createStorageBathroomScene({ THREE, scene, reducedMotion: () => false });
  createObjectQueue(storage.objectQueue);
  const rack = storage.objectQueue.find(item => item.id === 'storage-rack').object;
  rack.position.set(-4.3, 0, -.95);
  rack.visible = true;
  const toilet = storage.objectQueue.find(item => item.id === 'bathroom-toilet').object;
  toilet.position.set(3.6, 0, -1.05);
  toilet.visible = true;
  const actors = ['Dad', 'Child'].map(name => scene.getObjectByName(name));
  let inspected = false, usedToilet = false, returned = false, flushed = false;
  const returning = new Set();
  for (let i = 0; i < 2400 && !returned; i++) {
    storage.update(1 / 30);
    for (const actor of actors) {
      const { activity } = actor.userData;
      if (activity === 'inspect-storage') inspected = true;
      if (activity === 'use-storage-toilet') {
        usedToilet = true;
        returning.add(actor);
      }
      if (toilet.getObjectByName('Flush ripple').visible) flushed = true;
      if (returning.has(actor) && actor.position.x < 1.2 && actor.position.z < 3.35) returned = true;
    }
  }
  assert.ok(inspected);
  assert.ok(usedToilet);
  assert.ok(flushed);
  assert.ok(returned);
});

test('a wall-facing shower has a reachable fallback, and a sink user waits beside the bathroom door', () => {
  const { scene, storage } = setup();
  const dad = scene.getObjectByName('Dad');
  const child = scene.getObjectByName('Child');
  dad.position.set(3.6, 0, -.35);
  child.position.set(4.86, 0, 4.25);
  const shower = storage.tapTargets.find(target => target.id === 'bathroom-shower');
  const sink = storage.tapTargets.find(target => target.id === 'bathroom-sink');
  shower.object.position.set(3.8, 0, -2.84);
  shower.object.rotation.y = Math.PI;
  shower.object.visible = true;
  sink.object.position.set(4.75, 0, -.95);
  sink.object.visible = true;
  const water = scene.getObjectByName('Running shower');
  const faucet = sink.object.getObjectByName('Faucet water stream');
  shower.onTap();
  sink.onTap();
  assert.equal(dad.userData.activity, 'approach:storage-shower');
  assert.equal(child.userData.activity, 'approach:wait-for-bathroom');

  let sawWaiting = false, sawShower = false;
  for (let i = 0; i < 900 && !faucet.visible; i++) {
    storage.update(1 / 30);
    if (water.visible) sawShower = true;
    if (dad.position.x > 1.2 && dad.position.z < 3.4) {
      assert.ok(child.position.z >= 3.4 || child.userData.activity === 'wash-storage-hands');
    }
    if (child.userData.activity === 'wait-for-bathroom') {
      sawWaiting = true;
      assert.ok(child.position.x > 4.6 && child.position.z > 3.7);
    }
  }
  assert.ok(sawWaiting && sawShower && faucet.visible);
  assert.equal(child.userData.activity, 'wash-storage-hands');
  assert.equal(water.visible, false);
});

test('opening the small chests calls Child to roll the car and Dad to clear rack dust', () => {
  const scene = new THREE.Scene();
  const storage = createStorageBathroomScene({ THREE, scene });
  createObjectQueue(storage.objectQueue);
  const tap = id => storage.tapTargets.find(target => target.id === id);
  const toyChest = tap('storage-chest'), cleaningChest = tap('storage-chest-2');
  const rack = storage.objectQueue[0].object;
  rack.visible = toyChest.object.visible = cleaningChest.object.visible = true;
  rack.position.set(-4.5, 0, -1.4);
  toyChest.object.position.set(-1.8, 0, -.65);
  cleaningChest.object.position.set(-3.8, 0, .55);
  const car = tap('storage-chest-car'), duster = tap('storage-chest-duster');
  const dust = scene.getObjectByName('Storage rack dust');
  const toy = scene.getObjectByName('Toy car in play');
  const camera = new THREE.PerspectiveCamera(38, 16 / 9, .07, 115);
  camera.position.set(...storage.config.position);
  camera.lookAt(...storage.config.target);
  const pick = createTapPicker(THREE, camera);
  const bounds = { left: 0, top: 0, width: 1280, height: 720 };
  function pickProp(target, meshName) {
    camera.updateMatrixWorld();
    const point = target.object.getObjectByName(meshName).getWorldPosition(new THREE.Vector3()).project(camera);
    return pick(storage.tapTargets, bounds, (point.x + 1) * 640, (1 - point.y) * 360)?.target;
  }
  assert.notEqual(pickProp(car, 'Car cabin'), car);
  toyChest.onTap();
  assert.equal(pickProp(car, 'Car cabin'), car);
  assert.equal(scene.getObjectByName('Child').userData.activity, 'approach:play-storage-car');
  let firstFloorPoint, moved = false;
  for (let i = 0; i < 360; i++) {
    storage.update(1 / 30);
    if (toy.visible && toy.parent === scene) {
      firstFloorPoint ??= toy.position.clone();
      if (firstFloorPoint.distanceTo(toy.position) > .12) moved = true;
    }
  }
  assert.ok(moved);
  assert.equal(toy.visible, false);
  assert.equal(car.object.visible, true);

  assert.equal(dust.visible, false);
  cleaningChest.onTap();
  storage.update(0);
  assert.equal(pickProp(duster, 'Duster feathers'), duster);
  assert.equal(dust.visible, true);
  const dad = scene.getObjectByName('Dad');
  assert.equal(dad.userData.activity, 'approach:collect-storage-duster');
  let cleaned = false;
  for (let i = 0; i < 420 && dust.visible; i++) {
    storage.update(1 / 30);
    if (dad.userData.activity === 'dust-storage-rack' && dust.count < 10) cleaned = true;
  }
  assert.ok(cleaned);
  assert.equal(dust.visible, false);
  assert.equal(duster.object.visible, true);
  assert.equal(scene.getObjectByName('Held storage duster').visible, false);
});

test('Scene 4 walls cycle independently and retain their paint after restoration', () => {
  const { scene, storage } = setup();
  const ids = ['storage-rear-wall-color', 'storage-side-wall-color', 'bathroom-rear-wall-color', 'divider-wall-color'];
  const targets = ids.map(id => storage.tapTargets.find(target => target.id === id));
  const colors = () => targets.map(({ object }) => object.children[0].material.color.getHex());
  const initial = colors();
  for (const [index, target] of targets.entries()) {
    const choices = new Set();
    for (let n = 0; n < 5; n++) {
      target.onTap();
      choices.add(colors()[index]);
      for (const other of [0, 1, 2, 3].filter(other => other !== index)) {
        assert.equal(colors()[other], initial[other]);
      }
    }
    assert.equal(choices.size, 5);
    assert.equal(colors()[index], initial[index]);
  }
  for (const target of targets) target.onTap();
  const expected = colors();
  const state = captureSceneState(storage);
  for (const target of targets) target.onTap();
  restoreSceneState(storage, state);
  assert.deepEqual(colors(), expected);
  assert.equal(scene.getObjectByName('Storage CCTV front wall').material.color.getHex(), expected[0]);
  assert.equal(scene.getObjectByName('Storage CCTV upper divider').material.color.getHex(), expected[3]);
  for (const panel of targets[2].object.children) assert.equal(panel.material.color.getHex(), expected[2]);
});

test('a bath mat in the doorway lets Dad exit and the waiting Child take a turn', () => {
  const { scene, storage } = setup();
  const dad = scene.getObjectByName('Dad');
  const child = scene.getObjectByName('Child');
  dad.position.set(3.6, 0, 1.85);
  child.position.set(4.85, 0, 4.25);
  const toilet = storage.tapTargets.find(target => target.id === 'bathroom-toilet');
  const sink = storage.tapTargets.find(target => target.id === 'bathroom-sink');
  toilet.object.position.set(4.6, 0, -1.5);
  sink.object.position.set(2.5, 0, -1.75);
  toilet.object.visible = sink.object.visible = true;

  const mat = storage.dragTargets.find(target => target.id === 'bathroom-mat');
  const shelf = storage.dragTargets.find(target => target.id === 'bathroom-rack');
  const bathroomFloor = storage.dropZones.find(zone => zone.id === 'bathroom-floor');
  const doorway = new THREE.Vector3(3.6, 0, 2.84);
  assert.ok(bathroomFloor.onDrop(mat, { point: doorway.clone() }));
  mat.object.visible = true;
  assert.deepEqual(mat.object.position.toArray(), doorway.toArray());
  assert.ok(bathroomFloor.onDrop(shelf, { point: doorway.clone() }));
  assert.ok(shelf.object.position.distanceTo(doorway) > .7);

  // A layout from before the fix may still have a blocked storage door.
  const oldRack = storage.objectQueue.find(item => item.id === 'storage-rack').object;
  oldRack.position.set(-2.4, 0, 2.9);
  oldRack.visible = true;
  toilet.onTap();
  sink.onTap();
  assert.equal(dad.userData.activity, 'approach:use-storage-toilet');
  assert.equal(child.userData.activity, 'approach:wait-for-bathroom');

  let dadCleared = false;
  for (let i = 0; i < 900 && child.userData.activity !== 'wash-storage-hands'; i++) {
    storage.update(1 / 30);
    if (dad.position.z >= 3.8) dadCleared = true;
    if (child.position.z < 3.35) assert.ok(dadCleared);
  }
  assert.ok(dadCleared);
  assert.equal(child.userData.activity, 'wash-storage-hands');
});

test('opening the cleaning chest waits for a rack and cancels the request if closed', () => {
  const { scene, storage } = setup();
  const chest = storage.tapTargets.find(target => target.id === 'storage-chest-2');
  const dad = scene.getObjectByName('Dad');
  const rack = storage.objectQueue[0].object;
  chest.object.visible = true;
  chest.onTap();
  storage.update(.8);
  assert.notEqual(dad.userData.activity, 'approach:collect-storage-duster');
  chest.onTap();
  rack.visible = true;
  storage.update(.8);
  assert.notEqual(dad.userData.activity, 'approach:collect-storage-duster');
  rack.visible = false;
  chest.onTap();
  storage.update(.8);
  rack.visible = true;
  storage.update(.8);
  assert.equal(dad.userData.activity, 'approach:collect-storage-duster');
});

test('both residents assemble and dismantle the lit Christmas tree from clear sides of the large chest', () => {
  const { scene, storage } = setup();
  const chest = storage.tapTargets.find(target => target.id === 'storage-large-chest');
  const tree = storage.tapTargets.find(target => target.id === 'storage-christmas-tree');
  const rack = storage.objectQueue[0].object;
  const hinge = chest.object.getObjectByName('Storage chest lid hinge');
  const lights = tree.object.getObjectByName('Christmas tree lights');
  const star = tree.object.getObjectByName('Christmas tree star');
  chest.object.position.set(-2.8, 0, .5);
  rack.position.set(-2.8, 0, 1.48);
  rack.visible = chest.object.visible = true;
  assert.equal(tree.object.visible, false);
  chest.onTap();
  assert.ok(hinge.rotation.x < 0);

  const dad = scene.getObjectByName('Dad'), child = scene.getObjectByName('Child');
  let workedTogether = false;
  for (let i = 0; i < 500 && !lights.visible; i++) {
    storage.update(1 / 30);
    if ([dad, child].every(actor => actor.userData.activity === 'christmas-tree-work')) {
      workedTogether = true;
      assert.ok(dad.position.distanceTo(child.position) > .6);
      assert.equal(hinge.rotation.x, 0);
      for (const actor of [dad, child]) {
        assert.ok(actor.position.z < 1.34 || Math.abs(actor.position.x + 2.8) > .95);
      }
    }
  }
  assert.ok(workedTogether && lights.visible && star.visible);
  assert.ok(star.children.every(mesh => mesh.material.emissiveIntensity > 0));
  assert.equal(tree.object.parent, chest.object);
  chest.onTap();
  assert.equal(hinge.rotation.x, 0);
  const saved = captureSceneState(storage);
  const reopened = setup();
  restoreSceneState(reopened.storage, saved);
  assert.equal(reopened.scene.getObjectByName('Christmas tree lights').visible, true);

  workedTogether = false;
  tree.onTap();
  for (let i = 0; i < 500 && tree.object.visible; i++) {
    storage.update(1 / 30);
    if ([dad, child].every(actor => actor.userData.activity === 'christmas-tree-work')) workedTogether = true;
  }
  assert.ok(workedTogether);
  assert.equal(tree.object.visible, false);
  assert.equal(lights.visible, false);
  assert.equal(hinge.rotation.x, 0);
});

test('the small chests can be used from behind when blocked across the front and sides', () => {
  const { scene, storage } = setup();
  const chest = storage.tapTargets.find(target => target.id === 'storage-chest');
  chest.object.position.set(-2.3, 0, 0);
  chest.object.visible = true;
  for (const [index, x, z] of [[0, -2.3, .85], [1, -3.31, 0], [2, -1.29, 0]]) {
    const rack = storage.objectQueue[index].object;
    rack.position.set(x, 0, z);
    rack.visible = true;
  }
  const child = scene.getObjectByName('Child');
  child.position.set(-2.3, 0, -2);
  scene.getObjectByName('Dad').position.set(-5.25, 0, -2);
  chest.onTap();
  for (let i = 0; i < 180 && child.userData.activity !== 'play-storage-car'; i++) storage.update(1 / 30);
  assert.equal(child.userData.activity, 'play-storage-car');
  assert.ok(child.position.z < -.62);
});

test('Scene 4 waits for Play and returns to the main camera after its five-second intro', () => {
  const room = createStorageBathroomScene({ THREE, scene: new THREE.Scene() });
  let pose, opens = 0;
  const intro = createSceneIntro({ setOpacity() {}, setPose(value) { pose = value; } });
  const openBox = () => {
    opens++;
    assert.equal(createObjectQueue(room.objectQueue).current.id, 'storage-rack');
  };
  intro.mount(room, openBox);
  assert.equal(intro.waiting, true);
  intro.update(5);
  assert.equal(opens, 0);
  assert.equal(intro.start(), true);
  intro.update(0);
  assert.ok(pose.position[0] < room.config.position[0]);
  intro.update(4);
  assert.equal(opens, 0);
  intro.update(.5);
  assert.deepEqual(pose.position, room.config.position);
  assert.deepEqual(pose.target, room.config.target);
  assert.equal(opens, 1);
  assert.equal(intro.active, true);
  intro.update(.5);
  assert.equal(intro.active, false);
  intro.mount(room, openBox);
  assert.equal(intro.waiting, false);
  assert.equal(opens, 2);
});
