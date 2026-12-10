import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from '../vendor/three.module.min.js';
import { createWorldManager } from '../core/world-manager.js';
import { createObjectQueue } from '../core/object-queue.js';
import { sceneVerticalFov } from '../core/scene-framing.js';
import { createSceneIntro } from '../core/cinematic.js';
import { areas } from '../game.js';
import { createBurgerShopScene } from '../areas/little-town/burger-shop-scene.js';
import { createCozyLivingRoomScene } from '../areas/home-decor/cozy-living-room-scene.js';

const sceneIds = ['burger-shop', 'happy-teeth', 'beauty-salon', 'family-massage', 'cafe-cake'];
const floorOrder = ['cashier', 'grill-prep', 'serving-counter', 'fries-station', 'drink-machine', 'condiment-stand',
  'table-set-a', 'table-set-b', 'table-set-c', 'table-set-d', 'tray-stand', 'tray-return', 'napkin-dispenser',
  'stool-pair', 'trash-bin', 'plant-pot', 'floor-mat'];
const solidFloor = floorOrder.filter(id => id !== 'floor-mat');
const wallOrder = ['menu-board', 'burger-lamp', 'poster', 'wall-clock', 'combo-poster'];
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
  // About 30 degrees down (as before the steeper try), closer through a narrower field of view,
  // with a gentle 1.2x photo zoom.
  const tilt = Math.atan2(config.position[1] - config.target[1], config.position[2] - config.target[2]);
  assert.ok(Math.abs(tilt - Math.PI / 6) < 0.04, String(tilt));
  assert.ok(config.framing.verticalFov <= 41);
  assert.equal(config.framing.photoMagnification, 1.2);
  for (const aspect of [4 / 3, 16 / 9, 21 / 9]) {
    const camera = new THREE.PerspectiveCamera(sceneVerticalFov(aspect, config.framing), aspect, 0.07, 115);
    camera.position.set(...config.position);
    camera.lookAt(...config.target);
    camera.updateMatrixWorld();
    // The whole floor and the back wall stay in view; the top front corners of the side walls may crop.
    for (const x of [-6.5, 6.5]) for (const [y, z] of [[0, 3.6], [0, -3.6], [3.25, -3.6]]) {
      const { x: sx, y: sy } = new THREE.Vector3(x, y, z).project(camera);
      assert.ok(Math.abs(sx) < 0.9 && Math.abs(sy) < 0.85, `${aspect} ${x},${y},${z}`);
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
  assert.ok(walls('Rear wall panel'));
  assert.equal(walls('CCTV right wall'), undefined);
  assert.equal(walls('CCTV room enclosure').visible, false);
  const right = new THREE.Box3().setFromObject(walls('Side wall right'));
  assert.ok(right.min.x >= 6.5 - 1e-6 && right.max.z >= 3.6 - 1e-6);
});

test('the box opens with the door, then the floor pieces, then the wall decor', () => {
  const room = build();
  assert.deepEqual(room.objectQueue.map(item => item.id), ['door', ...floorOrder, ...wallOrder]);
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
  const bounds = new Map(room.dragTargets.slice(0, floorOrder.length).filter(({ id }) => id !== 'floor-mat')
    .map(({ id, object }) => [id, new THREE.Box3().setFromObject(object)]));
  const list = [...bounds];
  for (const [id, box] of list) {
    assert.ok(box.min.x >= -6.4 - 1e-6 && box.max.x <= 6.4 + 1e-6 && box.min.z >= -3.5 - 1e-6 && box.max.z <= 3.5 + 1e-6, id);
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
  const blocks = room.dragTargets.slice(0, floorOrder.length).filter(({ id }) => id !== 'floor-mat')
    .map(({ object }) => new THREE.Box3().setFromObject(object));
  const radius = 0.25, step = 0.1;
  const free = (x, z) => x > -6.4 + radius && x < 6.4 - radius && z > -3.5 + radius && z < 3.5 - radius &&
    blocks.every(b => x < b.min.x - radius || x > b.max.x + radius || z < b.min.z - radius || z > b.max.z + radius);
  const key = (x, z) => x + ',' + z;
  const start = [-5.6, 2.0];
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
    ['cashier front', [-5.2, -0.6]], ['table A left', [-4.2, 1.4]], ['table B front', [0.9, 2.9]], ['table C side', [-2.5, -1.1]],
    ['table D front', [3.4, 2.9]], ['serving counter front', [3.9, 0.0]], ['kitchen aisle', [3.9, -2.0]], ['grill side', [6.0, -2.9]],
    ['grill front', [4.4, -2.1]], ['fries front', [1.7, -2.3]], ['drink machine front', [-0.4, -2.1]], ['condiment front', [-3.4, -2.2]],
    ['tray return front', [5.4, 1.3]], ['stools front', [5.4, 2.4]], ['trash bin side', [-5.0, 3.0]],
  ]) assert.ok(seen.has(key(...point)), name);
});

test('the cashier starts turned toward the room and rotation, bounds and dropping keep footprints valid', () => {
  const room = build();
  const cashier = room.dragTargets.find(({ id }) => id === 'cashier');
  assert.equal(cashier.object.rotation.y, Math.PI / 2);
  const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} !~ ${expected}`);
  near(cashier.constrainPosition(new THREE.Vector3(-99, 0, 0)).x, -6.4 + 0.43);
  near(cashier.constrainPosition(new THREE.Vector3(0, 0, 99)).z, 3.5 - 0.75);
  const queue = createObjectQueue(room.objectQueue);
  advanceTo(queue, 'cashier');
  assert.equal(queue.place(queue.current, { point: new THREE.Vector3(-5.95, 0, -0.6) }), true);
  const tap = room.tapTargets.find(({ id }) => id === 'cashier');
  assert.equal(tap.onRotate(), true);
  assert.equal(cashier.object.rotation.y, Math.PI);
  near(cashier.constrainPosition(new THREE.Vector3(-99, 0, 0)).x, -6.4 + 0.75);
  advanceTo(queue, 'tray-stand');
  const floor = room.dropZones.find(zone => zone.id === 'burger-shop-floor');
  const tray = room.dragTargets.find(({ id }) => id === 'tray-stand');
  assert.equal(queue.place(queue.current, { point: new THREE.Vector3(1.9, 0, -1.1) }), true);
  assert.equal(floor.onDrop(tray, { point: cashier.object.position.clone() }), true);
  assert.ok(tray.object.position.distanceTo(cashier.object.position) > 0.3);
});

test('wall decor mounts to its wall and refuses points off the mounting area', () => {
  const room = build();
  const queue = createObjectQueue(room.objectQueue);
  advanceTo(queue, 'menu-board');
  const board = queue.current;
  assert.equal(queue.place(board, { point: new THREE.Vector3(10, 10, -3.59) }), false);
  assert.equal(queue.place(board, { point: new THREE.Vector3(2.1, 2.0, -3.59) }), true);
  assert.ok(Math.abs(board.object.position.z + 3.59) < 1e-9);
  advanceTo(queue, 'poster');
  assert.equal(queue.place(queue.current, { point: new THREE.Vector3(-6.49, 1.9, -2.2) }), true);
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
  assert.equal(queue.place(queue.current, { point: new THREE.Vector3(-0.2, 0, 2.4) }), true);
  const placed = visit.sceneSession.current.objectQueue.find(item => item.id === 'table-set-a').object.position.toArray();
  worlds.unload();
  const reopened = await worlds.load('little-town');
  const entries = reopened.sceneSession.current.objectQueue;
  const restored = createObjectQueue(entries);
  assert.equal(restored.current.id, 'table-set-b');
  assert.deepEqual(entries.find(item => item.id === 'table-set-a').object.position.toArray(), placed);
  assert.ok(entries.find(item => item.id === 'tray-stand').object.visible === false);
});

test('Burger Shop reads as a fast-food restaurant: no window, checker floor, glass door and signage', () => {
  const scene = new THREE.Scene();
  const room = createBurgerShopScene({ THREE, scene, reducedMotion: () => true });
  const shell = scene.getObjectByName('Burger Shop shell');
  assert.equal(scene.getObjectByName('Window glass'), undefined);
  assert.equal(scene.getObjectByName('Curtain rail'), undefined);
  assert.equal(room.tapTargets.some(target => target.id === 'curtains'), false);
  assert.ok(shell.getObjectByName('Checker floor tiles'));
  assert.equal(shell.getObjectByName('Staggered oak planks'), undefined);
  assert.ok(scene.getObjectByName('Door glass'));
  assert.ok(scene.getObjectByName('Door push bar'));
  assert.equal(scene.getObjectByName('Door panel'), undefined);
  const decor = scene.getObjectByName('Burger Shop decor');
  for (const name of ['Back wall tiles', 'Right wall tiles', 'Valance stripe', 'Left wall tiles rear', 'Left wall tiles front']) {
    assert.ok(decor.getObjectByName(name), name);
  }
  assert.ok(decor.children.every(mesh => !room.dragTargets.some(target => target.object === mesh)));
  const floor = new THREE.Box3().setFromObject(shell.getObjectByName('Living room subfloor'));
  assert.ok(floor.max.x - floor.min.x >= 13 - 1e-6 && floor.max.z - floor.min.z >= 7.2 - 1e-6);
});

test('Home Decor rooms keep their window, wooden door and plank floor', () => {
  const other = new THREE.Scene();
  createCozyLivingRoomScene({ THREE, scene: other });
  const shell = other.getObjectByName('Cozy Living Room shell');
  assert.ok(other.getObjectByName('Window glass'));
  assert.ok(other.getObjectByName('Door panel'));
  assert.equal(shell.getObjectByName('Checker floor tiles'), undefined);
  assert.ok(shell.getObjectByName('Staggered oak planks').count > 0);
});

test('the wall placement guide is a thick double line in dark and bright yellow in Little Town only', () => {
  const room = build();
  const outline = room.dragTargets.find(({ id }) => id === 'menu-board');
  const scene = outline.object.parent;
  const guides = scene.children.filter(child => child.name === 'Picture Menu Board placement outline');
  assert.equal(guides.length, 1);
  const [guide] = guides;
  assert.equal(guide.isLineLoop, undefined);
  assert.equal(guide.visible, false);
  const colors = new Set(guide.children.map(strip => strip.material.color.getHex()));
  assert.deepEqual([...colors].sort((a, b) => a - b), [0x2b1d14, 0xffd23f]);
  const widths = guide.children.map(strip => Math.min(strip.scale.x, strip.scale.y));
  assert.ok(Math.min(...widths) >= 0.05);
  const dark = guide.children.filter(strip => strip.material.color.getHex() === 0x2b1d14);
  const light = guide.children.filter(strip => strip.material.color.getHex() === 0xffd23f);
  assert.ok(dark.every(strip => light.every(top => top.renderOrder > strip.renderOrder)));
  outline.onDragState(true);
  assert.equal(guide.visible, true);

  const home = new THREE.Scene();
  createCozyLivingRoomScene({ THREE, scene: home });
  const homeGuide = home.children.find(child => child.name === 'Wall Shelf placement outline');
  assert.equal(homeGuide.isLineLoop, true);
});

test('every counter and cabinet has drawer fronts and handles on its front only', () => {
  const room = build();
  const front = { cashier: 3, 'grill-prep': 4, 'serving-counter': 4, 'fries-station': 2, 'drink-machine': 1, 'condiment-stand': 2 };
  for (const [id, count] of Object.entries(front)) {
    const object = room.dragTargets.find(target => target.id === id).object;
    const faces = [], handles = [];
    object.traverse(mesh => {
      if (!mesh.isMesh) return;
      if (mesh.scale.z > 0.035 && mesh.scale.z < 0.045 && mesh.scale.y > 0.2 && mesh.position.z > 0.3) faces.push(mesh);
      else if (mesh.scale.z === 0.05 && mesh.scale.y === 0.035) handles.push(mesh);
    });
    assert.equal(faces.length, count, id);
    assert.ok(handles.length >= count, id);
    // Nothing drawer-like on the back half of the model.
    object.traverse(mesh => {
      if (mesh.isMesh && mesh.scale.z <= 0.045 && mesh.scale.y > 0.2) assert.ok(mesh.position.z > 0, `${id} back drawer`);
    });
  }
});

test('the shop has more dining sets, serving extras and room for service sides', () => {
  const room = build();
  const ids = room.dragTargets.map(({ id }) => id);
  assert.equal(ids.filter(id => id.startsWith('table-set-')).length, 4);
  for (const id of ['fries-station', 'drink-machine', 'condiment-stand', 'napkin-dispenser', 'stool-pair', 'trash-bin', 'tray-return', 'floor-mat', 'wall-clock', 'combo-poster']) {
    assert.ok(ids.includes(id), id);
  }
  const box = id => new THREE.Box3().setFromObject(room.dragTargets.find(target => target.id === id).object);
  // Visitor side of the serving counter and the staff aisle behind it stay at least a body wide.
  const counter = box('serving-counter');
  assert.ok(counter.min.z - box('grill-prep').max.z >= 0.9, 'kitchen aisle');
  for (const id of ['table-set-a', 'table-set-b', 'table-set-c', 'table-set-d']) {
    assert.ok(Math.abs(box(id).max.z - box(id).min.z) <= 1.05, id);
    assert.ok(box(id).min.z - counter.max.z >= 0.5 || box(id).max.x < counter.min.x || box(id).min.x > counter.max.x, id);
  }
  assert.equal(room.dragTargets.find(({ id }) => id === 'tray-return').object.rotation.y, Math.PI * 1.5);
});
