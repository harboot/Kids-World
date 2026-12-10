import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from '../vendor/three.module.min.js';
import { createWorldManager } from '../core/world-manager.js';
import { createObjectQueue } from '../core/object-queue.js';
import { sceneVerticalFov } from '../core/scene-framing.js';
import { createSceneIntro } from '../core/cinematic.js';
import { areas } from '../game.js';
import { createBurgerShopScene } from '../areas/little-town/burger-shop-scene.js';

const sceneIds = ['burger-shop', 'happy-teeth', 'beauty-salon', 'family-massage', 'cafe-cake'];
const floorOrder = ['cashier', 'grill-prep', 'serving-counter', 'table-set-a', 'table-set-b', 'tray-stand', 'plant-pot'];
const wallOrder = ['menu-board', 'burger-lamp', 'poster'];
const build = (options = {}) => createBurgerShopScene({ THREE, scene: new THREE.Scene(), reducedMotion: () => true, ...options });

function advanceTo(queue, id) {
  while (queue.current && queue.current.id !== id) {
    assert.ok(queue.place(queue.current, { point: queue.current.object.position.clone() }));
  }
  assert.equal(queue.current?.id, id);
}

test('Little Town is listed in Choose Area with five scenes in order and loads each one', async t => {
  const worlds = createWorldManager(THREE, { areas, camera: new THREE.PerspectiveCamera() });
  t.after(() => worlds.unload());
  assert.equal(areas['little-town'].show, true);
  assert.ok(areas['little-town'].thumbnail.endsWith('/little-town/little-town.jpg'));
  const { sceneSession } = await worlds.load('little-town');
  assert.deepEqual(sceneSession.entries.map(scene => scene.id), sceneIds);
  assert.ok(sceneSession.current.config.renderScene.getObjectByName('Burger Shop shell'));
  for (const [index, id] of sceneIds.entries()) {
    const config = sceneSession.select(index);
    assert.equal(config.id, id);
    const shell = config.renderScene.children.find(child => child.name.endsWith(' shell'));
    assert.ok(shell, id);
    assert.ok(sceneSession.current.tapTargets.some(target => target.id === 'door'), id);
  }
});

test('the camera is centered on the room axis, above the furniture and frames three walls in landscape', () => {
  const { config } = build();
  assert.equal(config.position[0], 0);
  assert.equal(config.target[0], 0);
  assert.ok(config.position[1] > 3.25 && config.position[1] > config.target[1]);
  assert.ok(config.position[2] > 6);
  for (const aspect of [4 / 3, 16 / 9, 21 / 9]) {
    const camera = new THREE.PerspectiveCamera(sceneVerticalFov(aspect, config.framing), aspect, 0.07, 115);
    camera.position.set(...config.position);
    camera.lookAt(...config.target);
    camera.updateMatrixWorld();
    for (const x of [-5.2, 5.2]) for (const [y, z] of [[0, 3], [0, -3], [3.25, -3], [3.25, 3]]) {
      const { x: sx, y: sy } = new THREE.Vector3(x, y, z).project(camera);
      assert.ok(Math.abs(sx) < 0.85 && Math.abs(sy) < 0.85, `${aspect} ${x},${y},${z}`);
    }
  }
});

test('left, back and right walls are visible and the front stays open', () => {
  const scene = new THREE.Scene();
  createBurgerShopScene({ THREE, scene, reducedMotion: () => true });
  const shell = scene.getObjectByName('Burger Shop shell');
  const walls = name => shell.getObjectByName(name);
  assert.ok(walls('Side wall behind doorway'));
  assert.ok(walls('Side wall right').visible);
  assert.ok(walls('Window wall left'));
  assert.equal(walls('CCTV right wall'), undefined);
  assert.equal(walls('CCTV room enclosure').visible, false);
  const right = new THREE.Box3().setFromObject(walls('Side wall right'));
  assert.ok(right.min.x >= 5.2 - 1e-6 && right.max.z >= 3 - 1e-6);
});

test('the box opens with the door and window, then the floor pieces, then the wall decor', () => {
  const room = build();
  assert.deepEqual(room.objectQueue.map(item => item.id), ['door', 'curtains', ...floorOrder, ...wallOrder]);
  assert.deepEqual(room.dragTargets.map(target => target.id), [...floorOrder, ...wallOrder]);
  const queue = createObjectQueue(room.objectQueue);
  assert.ok(room.objectQueue.every(item => !item.object.visible));
  for (const item of room.objectQueue) {
    assert.equal(queue.current.id, item.id);
    assert.equal(queue.place(item, { point: item.object.position.clone() }), true, item.id);
  }
  assert.equal(queue.current, null);
});

test('shop pieces start in a left-to-right layout without overlap and inside the floor', () => {
  const room = build();
  const bounds = new Map(room.dragTargets.slice(0, floorOrder.length).map(({ id, object }) => [id, new THREE.Box3().setFromObject(object)]));
  const list = [...bounds];
  for (const [id, box] of list) {
    assert.ok(box.min.x >= -5.1 - 1e-6 && box.max.x <= 5.1 + 1e-6 && box.min.z >= -2.9 - 1e-6 && box.max.z <= 2.9 + 1e-6, id);
  }
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    const [a, b] = [list[i][1], list[j][1]];
    assert.ok(a.max.x <= b.min.x + 1e-6 || b.max.x <= a.min.x + 1e-6 || a.max.z <= b.min.z + 1e-6 || b.max.z <= a.min.z + 1e-6,
      `${list[i][0]} overlaps ${list[j][0]}`);
  }
  const center = id => bounds.get(id).getCenter(new THREE.Vector3());
  assert.ok(center('cashier').x < center('table-set-a').x && center('table-set-b').x < center('grill-prep').x);
  assert.ok(center('grill-prep').z < center('table-set-a').z && center('grill-prep').x > 0);
  assert.ok(center('serving-counter').x > 0 && center('cashier').x < -3.5);
});

test('the entrance, tables, cashier and kitchen stay reachable from the door', () => {
  const room = build();
  const blocks = room.dragTargets.slice(0, floorOrder.length).map(({ object }) => new THREE.Box3().setFromObject(object));
  const radius = 0.25, step = 0.1;
  const free = (x, z) => x > -5.1 + radius && x < 5.1 - radius && z > -2.9 + radius && z < 2.9 - radius &&
    blocks.every(b => x < b.min.x - radius || x > b.max.x + radius || z < b.min.z - radius || z > b.max.z + radius);
  const key = (x, z) => x + ',' + z;
  const start = [-4.3, 1.5];
  assert.ok(free(...start));
  const seen = new Set([key(...start)]), stack = [start];
  while (stack.length) {
    const [x, z] = stack.pop();
    for (const [dx, dz] of [[step, 0], [-step, 0], [0, step], [0, -step]]) {
      const nx = Math.round((x + dx) * 10) / 10, nz = Math.round((z + dz) * 10) / 10;
      if (!seen.has(key(nx, nz)) && free(nx, nz)) { seen.add(key(nx, nz)); stack.push([nx, nz]); }
    }
  }
  for (const [name, point] of [
    ['cashier front', [-3.6, -0.3]], ['table A left', [-3.1, 1.1]], ['table B right', [2.9, 1.1]],
    ['serving counter front', [3.0, 0.0]], ['kitchen aisle', [3.0, -1.6]], ['grill side', [4.8, -2.4]],
  ]) assert.ok(seen.has(key(...point)), name);
});

test('the cashier starts turned toward the room and rotation, bounds and dropping keep footprints valid', () => {
  const room = build();
  const cashier = room.dragTargets.find(({ id }) => id === 'cashier');
  assert.equal(cashier.object.rotation.y, Math.PI / 2);
  const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} !~ ${expected}`);
  near(cashier.constrainPosition(new THREE.Vector3(-99, 0, 0)).x, -5.1 + 0.35);
  near(cashier.constrainPosition(new THREE.Vector3(0, 0, 99)).z, 2.9 - 0.75);
  const queue = createObjectQueue(room.objectQueue);
  advanceTo(queue, 'cashier');
  assert.equal(queue.place(queue.current, { point: new THREE.Vector3(-4.7, 0, -0.35) }), true);
  const tap = room.tapTargets.find(({ id }) => id === 'cashier');
  assert.equal(tap.onRotate(), true);
  assert.equal(cashier.object.rotation.y, Math.PI);
  near(cashier.constrainPosition(new THREE.Vector3(-99, 0, 0)).x, -5.1 + 0.75);
  advanceTo(queue, 'tray-stand');
  const floor = room.dropZones.find(zone => zone.id === 'burger-shop-floor');
  const tray = room.dragTargets.find(({ id }) => id === 'tray-stand');
  assert.equal(queue.place(queue.current, { point: new THREE.Vector3(1.1, 0, -0.85) }), true);
  assert.equal(floor.onDrop(tray, { point: cashier.object.position.clone() }), true);
  assert.ok(tray.object.position.distanceTo(cashier.object.position) > 0.3);
});

test('wall decor mounts to its wall and refuses points off the mounting area', () => {
  const room = build();
  const queue = createObjectQueue(room.objectQueue);
  advanceTo(queue, 'menu-board');
  const board = queue.current;
  assert.equal(queue.place(board, { point: new THREE.Vector3(10, 10, -2.99) }), false);
  assert.equal(queue.place(board, { point: new THREE.Vector3(1.2, 2.0, -2.99) }), true);
  assert.equal(board.object.position.z, -2.99);
  advanceTo(queue, 'poster');
  assert.equal(queue.place(queue.current, { point: new THREE.Vector3(-5.19, 1.9, -1.8) }), true);
});

test('Play starts a five-second intro that returns to the centered main camera', async t => {
  const worlds = createWorldManager(THREE, { areas, camera: new THREE.PerspectiveCamera() });
  t.after(() => worlds.unload());
  const { sceneSession } = await worlds.load('little-town');
  const scene = sceneSession.current;
  assert.equal(scene.intro.duration, 5);
  let ready = 0, pose;
  const intro = createSceneIntro({ setOpacity() {}, setPose: value => { pose = value; } });
  intro.mount(scene, () => ready++);
  assert.equal(intro.waiting, true);
  assert.equal(intro.start(), true);
  intro.update(0);
  assert.equal(pose.position[0], 0);
  assert.notDeepEqual(pose.position, scene.config.position);
  intro.update(4.5);
  assert.deepEqual(pose.position, scene.config.position);
  assert.equal(ready, 1);
  intro.update(0.5);
  assert.equal(intro.active, false);
});

test('leaving and reopening Little Town restores the box item and the placed layout', async t => {
  const worlds = createWorldManager(THREE, { areas, camera: new THREE.PerspectiveCamera(), services: { reducedMotion: () => false } });
  t.after(() => worlds.unload());
  const visit = await worlds.load('little-town');
  const queue = createObjectQueue(visit.sceneSession.current.objectQueue);
  advanceTo(queue, 'table-set-a');
  assert.equal(queue.place(queue.current, { point: new THREE.Vector3(-0.2, 0, 1.9) }), true);
  const placed = visit.sceneSession.current.objectQueue.find(item => item.id === 'table-set-a').object.position.toArray();
  worlds.unload();
  const reopened = await worlds.load('little-town');
  const entries = reopened.sceneSession.current.objectQueue;
  const restored = createObjectQueue(entries);
  assert.equal(restored.current.id, 'table-set-b');
  assert.deepEqual(entries.find(item => item.id === 'table-set-a').object.position.toArray(), placed);
  assert.ok(entries.find(item => item.id === 'tray-stand').object.visible === false);
});
