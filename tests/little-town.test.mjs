import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from '../vendor/three.module.min.js';
import { createWorldManager } from '../core/world-manager.js';
import { createObjectQueue } from '../core/object-queue.js';
import { sceneVerticalFov } from '../core/scene-framing.js';
import { createSceneIntro } from '../core/cinematic.js';
import { areas } from '../game.js';
import { createBurgerShopScene } from '../areas/little-town/burger-shop-scene.js';
import { createKitchenCabinetSnaps } from '../core/room/cabinet-snaps.js';
import { createCozyLivingRoomScene } from '../areas/home-decor/cozy-living-room-scene.js';

const sceneIds = ['burger-shop', 'happy-teeth', 'beauty-salon', 'family-massage', 'cafe-cake'];
const floorOrder = ['cashier', 'grill-prep', 'serving-counter', 'fries-station', 'drink-machine', 'condiment-stand',
  'kitchen-cabinet-a', 'kitchen-cabinet-b', 'kitchen-cabinet-c', 'kitchen-cabinet-d',
  'table-set-a', 'table-set-b', 'table-set-c', 'table-set-d', 'tray-return',
  'stool-pair', 'trash-bin', 'floor-mat'];
const wallOrder = ['menu-board', 'burger-lamp', 'poster', 'wall-clock', 'combo-poster',
  'neon-open', 'photo-frames', 'fries-sign', 'specials-board', 'soda-sign', 'bunting'];
// Bounds of what is drawn: hidden shapes (a cabinet's inactive form) do not count.
function visibleBox(root) {
  const box = new THREE.Box3();
  root.updateWorldMatrix(true, true);
  root.traverse(object => {
    if (!object.isMesh) return;
    for (let node = object; node && node !== root.parent; node = node.parent) if (!node.visible) return;
    box.expandByObject(object, false);
  });
  return box;
}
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

test('the camera is centered on the room axis, tilted about 30 degrees and 20% closer than before', () => {
  const { config } = build();
  assert.equal(config.position[0], 0);
  assert.equal(config.target[0], 0);
  const offset = new THREE.Vector3(...config.position).sub(new THREE.Vector3(...config.target));
  const tilt = Math.atan2(offset.y, offset.z);
  assert.ok(Math.abs(tilt - Math.PI / 6) < 0.04, String(tilt));
  // The previous pose sat 14.8 from its target; this one is 20% nearer.
  assert.ok(Math.abs(offset.length() / 14.78 - 0.8) < 0.01, String(offset.length()));
  assert.equal(config.framing.photoMagnification, 1.2);
  for (const aspect of [4 / 3, 16 / 9, 21 / 9]) {
    const camera = new THREE.PerspectiveCamera(sceneVerticalFov(aspect, config.framing), aspect, 0.07, 115);
    camera.position.set(...config.position);
    camera.lookAt(...config.target);
    camera.updateMatrixWorld();
    const view = (x, y, z) => new THREE.Vector3(x, y, z).project(camera);
    // The back wall, back floor and room center stay in view; the near corners may crop.
    for (const x of [-6.5, 6.5]) for (const [y, z] of [[0, -3.6], [3.25, -3.6], [0, 0]]) {
      const { x: sx, y: sy } = view(x, y, z);
      assert.ok(Math.abs(sx) < 0.85 && Math.abs(sy) < 0.95, `${aspect} ${x},${y},${z}`);
    }
    assert.ok(view(0, 0, 3.6).y > -0.95, 'front center of the floor');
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
  assert.deepEqual(room.dragTargets.filter(target => !target.kind).map(target => target.id), [...floorOrder, ...wallOrder]);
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
    .map(({ id, object }) => [id, visibleBox(object)]));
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
    .map(({ object }) => visibleBox(object));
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
    ['cashier front', [-4.3, 0.6]], ['table A left', [-4.2, 1.4]], ['table B front', [0.9, 2.9]], ['table C side', [-2.5, -1.1]],
    ['table D front', [3.4, 2.9]], ['serving counter front', [3.9, 0.0]], ['kitchen aisle', [3.9, -2.0]], ['grill side', [6.0, -2.9]],
    ['grill front', [4.4, -2.1]], ['fries front', [1.7, -2.3]], ['drink machine front', [-0.4, -2.1]], ['condiment front', [-1.7, -2.2]], ['cabinet run front', [-4.1, -2.1]], ['cabinet D front', [2.1, -0.3]], ['cabinet D staff side', [2.1, -2.0]],
    ['drink rack front', [0.6, -2.5]], ['stools front', [5.4, 2.4]], ['trash bin side', [-5.0, 3.0]],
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
  advanceTo(queue, 'tray-return');
  const floor = room.dropZones.find(zone => zone.id === 'burger-shop-floor');
  const tray = room.dragTargets.find(({ id }) => id === 'tray-return');
  assert.equal(queue.place(queue.current, { point: new THREE.Vector3(1.9, 0, -1.1) }), true);
  assert.equal(floor.onDrop(tray, { point: cashier.object.position.clone() }), true);
  assert.ok(tray.object.position.distanceTo(cashier.object.position) > 0.3);
});

test('one shared wall area takes any decoration on the upper part of the back, left and right walls', () => {
  const room = build();
  const queue = createObjectQueue(room.objectQueue);
  const zone = room.dropZones.find(entry => entry.id === 'shared-wall-decor');
  assert.ok(zone);
  const targets = room.dragTargets.filter(({ id }) => wallOrder.includes(id));
  assert.ok(targets.every(target => target.dragSurface === targets[0].dragSurface && zone.accepts(target)));
  assert.ok(room.objectQueue.filter(item => wallOrder.includes(item.id)).every(item => item.surface === targets[0].dragSurface));
  advanceTo(queue, 'menu-board');
  const board = queue.current;
  // Back wall: clamped into the wall height range and kept inside the wall length.
  assert.equal(queue.place(board, { point: new THREE.Vector3(100, 10, -3.59) }), true);
  const { x, y, z } = board.object.position;
  assert.ok(Math.abs(z + 3.59) < 1e-9 && y <= 2.8 - 0.5 + 1e-9 && x <= 6.5 - 0.85 - 0.08 + 1e-9);
  assert.equal(board.object.rotation.y, 0);
  // Right wall: turns to face the room.
  const lamp = room.objectQueue.find(item => item.id === 'burger-lamp');
  advanceTo(queue, 'burger-lamp');
  assert.equal(queue.place(lamp, { point: new THREE.Vector3(6.49, 2.0, 0.5) }), true);
  assert.ok(Math.abs(lamp.object.position.x - 6.49) < 1e-9);
  assert.ok(Math.abs(lamp.object.rotation.y + Math.PI / 2) < 1e-9);
  // Left wall: not across the doorway, but fine beside it.
  advanceTo(queue, 'poster');
  const poster = queue.current;
  assert.equal(queue.place(poster, { point: new THREE.Vector3(-6.49, 1.8, 2.0) }), false);
  assert.equal(poster.object.visible, false);
  assert.equal(queue.place(poster, { point: new THREE.Vector3(-6.49, 1.8, -0.5) }), true);
  assert.ok(Math.abs(poster.object.rotation.y - Math.PI / 2) < 1e-9);
  // Decorations never stack: the clock refuses the poster's spot.
  advanceTo(queue, 'wall-clock');
  assert.equal(queue.place(queue.current, { point: new THREE.Vector3(-6.49, 1.8, -0.5) }), false);
  assert.equal(queue.place(queue.current, { point: new THREE.Vector3(-6.49, 2.3, -2.6) }), true);
  assert.equal(queue.current.id, 'combo-poster');
  // Tapping the placed upper wall (below 1.25) is out of the area, so low points clamp upward.
  assert.equal(queue.place(queue.current, { point: new THREE.Vector3(0, 0.3, -3.59) }), true);
  assert.ok(room.dragTargets.find(({ id }) => id === 'combo-poster').object.position.y >= 1.25 + 0.52 - 1e-9);
  // A placed decoration can be dragged to another wall through the shared drop zone.
  const target = room.dragTargets.find(({ id }) => id === 'menu-board');
  assert.equal(zone.onDrop(target, { point: new THREE.Vector3(6.49, 2.0, -2.0) }), true);
  assert.ok(Math.abs(target.object.rotation.y + Math.PI / 2) < 1e-9);
  assert.ok(Math.abs(target.object.position.x - 6.49) < 1e-9);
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
  assert.ok(entries.find(item => item.id === 'tray-return').object.visible === false);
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

test('the shared wall guide is a thick double line in dark and bright yellow around all three walls', () => {
  const room = build();
  const scene = room.dragTargets[0].object.parent;
  const guide = scene.children.find(child => child.name === 'Shared wall placement outline');
  assert.ok(guide);
  assert.equal(guide.visible, false);
  assert.equal(guide.children.length, 3);
  for (const outline of guide.children) {
    const colors = new Set(outline.children.map(strip => strip.material.color.getHex()));
    assert.deepEqual([...colors].sort((a, b) => a - b), [0x2b1d14, 0xffd23f]);
    assert.ok(Math.min(...outline.children.map(strip => Math.min(strip.scale.x, strip.scale.y))) >= 0.05);
  }
  const target = room.dragTargets.find(({ id }) => id === 'menu-board');
  target.onDragState(true);
  assert.equal(guide.visible, true);
  target.onDragState(false);
  assert.equal(guide.visible, false);
  const home = new THREE.Scene();
  createCozyLivingRoomScene({ THREE, scene: home });
  const homeGuide = home.children.find(child => child.name === 'Wall Shelf placement outline');
  assert.ok(!homeGuide.isLineLoop && homeGuide.children.length > 0, 'Home Decor uses the thick double line too');
  assert.equal(home.getObjectByName('Shared wall placement outline'), undefined);
});

test('every counter and cabinet has drawer fronts and handles on its front only', () => {
  const room = build();
  const front = { cashier: 3, 'grill-prep': 4, 'serving-counter': 4, 'fries-station': 2, 'drink-machine': 1, 'condiment-stand': 2, 'kitchen-cabinet-b': 2 };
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
  for (const id of ['fries-station', 'drink-machine', 'condiment-stand', 'stool-pair', 'trash-bin', 'tray-return', 'floor-mat', 'wall-clock', 'combo-poster']) {
    assert.ok(ids.includes(id), id);
  }
  const box = id => visibleBox(room.dragTargets.find(target => target.id === id).object);
  // Visitor side of the serving counter and the staff aisle behind it stay at least a body wide.
  const counter = box('serving-counter');
  assert.ok(counter.min.z - box('grill-prep').max.z >= 0.9, 'kitchen aisle');
  for (const id of ['table-set-a', 'table-set-b', 'table-set-c', 'table-set-d']) {
    assert.ok(Math.abs(box(id).max.z - box(id).min.z) <= 1.05, id);
    assert.ok(box(id).min.z - counter.max.z >= 0.5 || box(id).max.x < counter.min.x || box(id).min.x > counter.max.x, id);
  }
  assert.equal(ids.includes('tray-stand'), false, 'the small stand between rack and drink machine is gone');
});

test('the four kitchen cabinets look like the serving counter, join it and each other, and turn into corner pieces', () => {
  const room = build();
  const get = id => room.dragTargets.find(target => target.id === id);
  const cabinets = ['kitchen-cabinet-a', 'kitchen-cabinet-b', 'kitchen-cabinet-c', 'kitchen-cabinet-d'];
  const shapes = () => room.captureState().furniture.filter(token => token.includes('#'));
  const groups = id => get(id).object.children[0].children.slice(0, 2); // straight and corner bodies (food items follow)
  // Same red body, cream top and drawers as the serving counter; empty worktop.
  const colorsOf = id => { const colors = new Set(); get(id).object.traverse(mesh => { if (mesh.isMesh) colors.add(mesh.material.color.getHex()); }); return colors; };
  for (const id of ['kitchen-cabinet-b', 'kitchen-cabinet-d']) {
    for (const color of [0xd1503f, 0xf6e6c8, 0xe36a56]) assert.ok(colorsOf(id).has(color), id);
    assert.ok(colorsOf('serving-counter').has(0xd1503f));
  }
  // Start layout: a corner piece in the back-left corner, joined by two straight ones, and one more
  // joined to the left end of the serving counter.
  assert.deepEqual(shapes(), ['kitchen-cabinet-a#corner']);
  assert.deepEqual(groups('kitchen-cabinet-a').map(group => group.visible), [false, true]);
  assert.deepEqual(groups('kitchen-cabinet-b').map(group => group.visible), [true, false]);
  const homes = Object.fromEntries(cabinets.map(id => [id, get(id).object.position.clone()]));
  const near = (a, b) => assert.ok(a.distanceTo(b) < 1e-6, `${a.toArray()} vs ${b.toArray()}`);
  near(homes['kitchen-cabinet-b'], homes['kitchen-cabinet-a'].clone().add(new THREE.Vector3(0.75 + 0.6, 0, -0.35)));
  near(homes['kitchen-cabinet-c'], homes['kitchen-cabinet-b'].clone().add(new THREE.Vector3(1.2, 0, 0)));
  near(homes['kitchen-cabinet-d'], get('serving-counter').object.position.clone().add(new THREE.Vector3(-1.8, 0, 0)));
  const drawerFaces = id => { let count = 0; get(id).object.traverse(mesh => { if (mesh.isMesh && mesh.visible && mesh.parent.visible !== false && Math.abs(mesh.scale.z - 0.04) < 1e-9 && mesh.scale.y > 0.3) count++; }); return count; };
  const visibleDrawers = id => { let count = 0; get(id).object.traverse(mesh => { if (!mesh.isMesh || Math.abs(mesh.scale.z - 0.04) > 1e-9 || mesh.scale.y < 0.3) return; for (let n = mesh; n; n = n.parent) if (n.visible === false) return; count++; }); return count; };
  assert.equal(visibleDrawers('kitchen-cabinet-b'), 2);
  assert.equal(visibleDrawers('kitchen-cabinet-a'), 0);
  assert.ok(drawerFaces('kitchen-cabinet-b') >= 2);

  const queue = createObjectQueue(room.objectQueue);
  const floor = room.dropZones.find(zone => zone.id === 'burger-shop-floor');
  for (const item of room.objectQueue) {
    if (item.id.startsWith('table-set-d')) break;
    assert.equal(queue.place(item, { point: item.object.position.clone() }), true, item.id);
  }
  for (const id of cabinets) near(get(id).object.position, homes[id]);
  // A slightly misplaced cabinet snaps back to the join; the corner piece stays a corner.
  assert.equal(floor.onDrop(get('kitchen-cabinet-c'), { point: homes['kitchen-cabinet-c'].clone().add(new THREE.Vector3(0.15, 0, 0.1)) }), true);
  near(get('kitchen-cabinet-c').object.position, homes['kitchen-cabinet-c']);
  // Dropped near a back corner it turns into a corner piece (no drawers), snapped into the corner.
  // The back-left corner is free once the first cabinet leaves it.
  assert.equal(floor.onDrop(get('kitchen-cabinet-a'), { point: new THREE.Vector3(0.3, 0, 0.1) }), true);
  assert.deepEqual(shapes(), []);
  assert.equal(visibleDrawers('kitchen-cabinet-a'), 2);
  assert.equal(floor.onDrop(get('kitchen-cabinet-d'), { point: new THREE.Vector3(-5.3, 0, -2.4) }), true);
  const turned = get('kitchen-cabinet-d').object;
  near(turned.position, new THREE.Vector3(-6.4 + 0.75, 0, -3.5 + 0.75));
  assert.equal(turned.rotation.y, 0);
  assert.deepEqual(shapes(), ['kitchen-cabinet-d#corner']);
  assert.equal(visibleDrawers('kitchen-cabinet-d'), 0);
  assert.deepEqual(groups('kitchen-cabinet-d').map(group => group.visible), [false, true]);
  const cornerBox = visibleBox(turned);
  assert.ok(cornerBox.min.x >= -6.4 - 1e-6 && cornerBox.min.z >= -3.5 - 1e-6);
  // Moved back beside the serving counter it is a straight cabinet again and joins it.
  assert.equal(floor.onDrop(get('kitchen-cabinet-d'), { point: homes['kitchen-cabinet-d'].clone().add(new THREE.Vector3(-0.15, 0, 0.12)) }), true);
  near(get('kitchen-cabinet-d').object.position, homes['kitchen-cabinet-d']);
  assert.deepEqual(shapes(), []);
  assert.equal(visibleDrawers('kitchen-cabinet-d'), 2);
  // Far from any corner or neighbour nothing changes shape.
  assert.equal(floor.onDrop(get('kitchen-cabinet-d'), { point: new THREE.Vector3(0.3, 0, 0.1) }), true);
  assert.deepEqual(shapes(), []);
  // The shapes survive leaving and coming back to the scene.
  assert.equal(floor.onDrop(get('kitchen-cabinet-b'), { point: new THREE.Vector3(-5.3, 0, -2.4) }), true);
  assert.deepEqual(shapes(), ['kitchen-cabinet-b#corner']);
  const state = room.captureState();
  room.restoreState({ ...state, furniture: [] });
  assert.deepEqual(shapes(), []);
  room.restoreState(state);
  assert.deepEqual(shapes(), state.furniture.filter(token => token.includes('#')));
});

test('the floor color cycles by tapping it, like the wall colors, and is restored with the scene', () => {
  const scene = new THREE.Scene();
  const room = createBurgerShopScene({ THREE, scene, reducedMotion: () => true });
  const tap = room.tapTargets.find(target => target.id === 'floor-color');
  assert.ok(tap);
  const tiles = scene.getObjectByName('Checker floor tiles');
  assert.equal(tap.object, tiles);
  const colorAt = index => { const color = new THREE.Color(); tiles.getColorAt(index, color); return color.getHex(); };
  const first = [colorAt(0), colorAt(1)];
  assert.equal(first[0], new THREE.Color(0xefe5d2).getHex());
  assert.equal(first[1], new THREE.Color(0xe4d7bf).getHex());
  const seen = new Set([first.join()]);
  for (let i = 0; i < 4; i++) { tap.onTap(); seen.add([colorAt(0), colorAt(1)].join()); }
  assert.equal(seen.size, 5);
  // Calm: every scheme keeps its two tiles close in color.
  const channels = hex => [hex >> 16 & 255, hex >> 8 & 255, hex & 255];
  for (const pair of seen) {
    const [a, b] = pair.split(',').map(Number);
    assert.ok(channels(a).every((value, i) => Math.abs(value - channels(b)[i]) <= 24), pair);
  }
  tap.onTap();
  assert.deepEqual([colorAt(0), colorAt(1)], first);
  tap.onTap();
  const saved = room.captureState();
  const changed = [colorAt(0), colorAt(1)];
  tap.onTap();
  assert.notDeepEqual([colorAt(0), colorAt(1)], changed);
  room.restoreState(saved);
  assert.deepEqual([colorAt(0), colorAt(1)], changed);
  assert.equal(saved.paint[2], 1);
  // Walls keep cycling too.
  const wall = room.tapTargets.find(target => target.id === 'side-wall-color');
  assert.ok(wall);
});

test('the shared cabinet snaps offer the back-right corner with the matching turn', () => {
  const snaps = createKitchenCabinetSnaps(THREE, { roomCorners: [{ x: -5.65, z: -2.75, turn: 0 }, { x: 5.65, z: -2.75, turn: 3 }] });
  const cabinet = new THREE.Group();
  snaps.registerMorph(cabinet, { halfWidth: 0.6, a: [0.75, -0.35], b: [-0.35, 0.75] });
  const [right] = snaps.candidates(cabinet, new THREE.Vector3(5.2, 0, -2.2), 0);
  assert.equal(right.shape, 'corner');
  assert.equal(right.turn, 3);
  assert.deepEqual(right.position.toArray(), [5.65, 0, -2.75]);
  assert.equal(snaps.candidates(cabinet, new THREE.Vector3(0, 0, 0), 0).length, 0);
  // Another piece that is a corner offers its L ports: a straight cabinet joins the end of the arm.
  const corner = new THREE.Group();
  corner.position.set(-5.65, 0, -2.75);
  snaps.registerMorph(corner, { halfWidth: 0.6, a: [0.75, -0.35], b: [-0.35, 0.75] });
  snaps.setShape(corner, 'corner');
  const [join] = snaps.candidates(cabinet, new THREE.Vector3(-4.2, 0, -3.0), 0);
  assert.equal(join.shape, undefined);
  assert.ok(Math.abs(join.position.x - (-5.65 + 0.75 + 0.6)) < 1e-9 && Math.abs(join.position.z - (-2.75 - 0.35)) < 1e-9);
});
