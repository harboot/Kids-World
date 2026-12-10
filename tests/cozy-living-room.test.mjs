import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from '../vendor/three.module.min.js';
import { createWorldManager } from '../core/world-manager.js';
import { createObjectQueue } from '../core/object-queue.js';
import { sceneVerticalFov } from '../core/scene-framing.js';
import { createSceneIntro } from '../core/cinematic.js';
import { createSceneRide } from '../core/scene-ride.js';
import { createDragDrop } from '../core/drag-drop.js';
import { createTapPicker } from '../core/tap-interactions.js';
import { areas } from '../game.js';
import { createCozyLivingRoomScene } from '../areas/home-decor/cozy-living-room-scene.js';

function advanceTo(queue, id) {
  while (queue.current && queue.current.id !== id) {
    assert.ok(queue.place(queue.current, { point: queue.current.object.position.clone() }));
  }
  assert.equal(queue.current?.id, id);
}

test('Home Decor opens Cozy Living Room through the area registry', async t => {
  const camera = new THREE.PerspectiveCamera();
  const worlds = createWorldManager(THREE, { areas, camera, services: { reducedMotion: () => false } });
  t.after(() => worlds.unload());
  const visit = await worlds.load('home-decor');
  assert.deepEqual(visit.sceneSession.entries.map(scene => scene.id), ['cozy-living-room', 'cozy-bedroom', 'cozy-kitchen', 'storage-bathroom']);
  const scene = visit.sceneSession.current.config.renderScene;
  assert.ok(scene.getObjectByName('Cozy Living Room shell'));
  let disposed = false;
  scene.getObjectByName('Raised foundation').geometry.addEventListener('dispose', () => { disposed = true; });
  worlds.unload();
  assert.equal(scene.parent, null);
  assert.equal(disposed, true);
});

test('Storage & Bathroom shows both rooms and their open front doorways in landscape', async t => {
  const camera = new THREE.PerspectiveCamera();
  const worlds = createWorldManager(THREE, { areas, camera });
  t.after(() => worlds.unload());
  const { sceneSession } = await worlds.load('home-decor', { sceneIndex: 3 });
  const { config, tapTargets, dragTargets } = sceneSession.current;
  assert.equal(config.id, 'storage-bathroom');
  const shell = config.renderScene.getObjectByName('Storage & Bathroom shell');
  const storageFloor = shell.getObjectByName('Storage floor');
  const bathroomFloor = shell.getObjectByName('Bathroom floor');
  assert.equal(storageFloor.scale.x / (storageFloor.scale.x + bathroomFloor.scale.x), .6);
  assert.ok(shell.getObjectByName('Room divider'));
  assert.ok([...tapTargets, ...dragTargets].every(({ object }) => !object.name.includes('wireframe')));

  const doorPoints = ['Storage', 'Bathroom'].flatMap(name => {
    const door = shell.getObjectByName(name + ' front wireframe doorway');
    assert.equal(door.position.z, storageFloor.scale.z / 2);
    assert.equal(door.children.length, 1);
    assert.ok(door.children[0].isLine);
    const vertices = door.children[0].geometry.getAttribute('position');
    return Array.from({ length: vertices.count }, (_, i) =>
      new THREE.Vector3().fromBufferAttribute(vertices, i).add(door.position));
  });

  for (const aspect of [4 / 3, 16 / 9, 21 / 9]) {
    const view = new THREE.PerspectiveCamera(sceneVerticalFov(aspect, config.framing), aspect, .07, 115);
    view.position.set(...config.position);
    view.lookAt(...config.target);
    view.updateMatrixWorld();
    for (const point of doorPoints) {
      const { x, y } = point.clone().project(view);
      assert.ok(Math.abs(x) < .85 && Math.abs(y) < .85, String(aspect));
    }
  }
});

test('Home Decor waits for Play, runs a five-second opening, and opens the box once', async t => {
  const camera = new THREE.PerspectiveCamera();
  const worlds = createWorldManager(THREE, { areas, camera });
  t.after(() => worlds.unload());
  const { sceneSession } = await worlds.load('home-decor');
  const living = sceneSession.current;
  let ready = 0;
  let pose;
  const intro = createSceneIntro({ setOpacity() {}, setPose: value => { pose = value; } });
  const openBox = () => {
    ready++;
    assert.equal(createObjectQueue(living.objectQueue).current.id, 'door');
  };
  intro.mount(living, openBox);
  assert.equal(intro.waiting, true);
  intro.update(5);
  assert.equal(ready, 0);
  assert.equal(intro.start(), true);
  intro.update(0);
  assert.notDeepEqual(pose.position, living.config.position);
  intro.update(4.5);
  assert.deepEqual(pose.position, living.config.position);
  assert.equal(ready, 1);
  assert.equal(intro.active, true);
  intro.update(0.5);
  assert.equal(intro.active, false);
  assert.equal(intro.waiting, false);
  sceneSession.select(1);
  sceneSession.select(0);
  intro.mount(sceneSession.current, () => { ready++; });
  assert.equal(intro.waiting, false);
  assert.equal(ready, 2);
});

test('Cozy Bedroom loads independently and frames its floor across landscape ratios', async t => {
  const camera = new THREE.PerspectiveCamera();
  const worlds = createWorldManager(THREE, { areas, camera });
  t.after(() => worlds.unload());
  const { sceneSession } = await worlds.load('home-decor');
  const livingCamera = sceneSession.current.config;
  const config = sceneSession.select(1);
  assert.equal(config.id, 'cozy-bedroom');
  assert.ok(config.renderScene.getObjectByName('Cozy Bedroom shell'));
  assert.equal(config.renderScene.getObjectByName('Cozy Living Room shell'), undefined);

  function floorProjection(frame, aspect, depth) {
    const view = new THREE.PerspectiveCamera(sceneVerticalFov(aspect, frame.framing), aspect, 0.07, 115);
    view.position.set(...frame.position);
    view.lookAt(...frame.target);
    view.updateMatrixWorld();
    return [-4.5, 4.5].flatMap(x => [-depth, depth].map(z => new THREE.Vector3(x, 0, z).project(view)));
  }
  const width = corners => Math.max(...corners.map(point => point.x)) - Math.min(...corners.map(point => point.x));
  for (const aspect of [4 / 3, 16 / 9, 21 / 9]) {
    const corners = floorProjection(config, aspect, 3.4);
    // 20% closer: only the nearest floor corner may trim the bottom edge; sides and back stay inside.
    assert.ok(corners.every(({ x, y }) => Math.abs(x) < 0.9 && y > -1.25 && y < 0.9), String(aspect));
    assert.ok(width(corners) >= width(floorProjection(livingCamera, aspect, 3)), String(aspect));
  }
  assert.equal(sceneSession.select(0).id, 'cozy-living-room');
});

test('the placement bounds keep all four floor corners in landscape camera view', () => {
  const scene = new THREE.Scene();
  const { config, constrainPosition } = createCozyLivingRoomScene({ THREE, scene });
  for (const aspect of [4 / 3, 16 / 9, 21 / 9]) {
    const camera = new THREE.PerspectiveCamera(sceneVerticalFov(aspect, config.framing), aspect, 0.07, 115);
    camera.position.set(...config.position);
    camera.lookAt(...config.target);
    camera.updateMatrixWorld();
    for (const x of [-100, 100]) {
      for (const z of [-100, 100]) {
        const corner = constrainPosition(new THREE.Vector3(x, 2, z));
        assert.deepEqual(corner.toArray(), [Math.sign(x) * 4.4, 0, Math.sign(z) * 2.9]);
        corner.project(camera);
        assert.ok(Math.abs(corner.x) < 0.9 && corner.y > -1.25 && corner.y < 0.9, String(aspect));
      }
    }
  }
});

test('the box places floor furniture and wall models in order and reuses floor collision when moving them', () => {
  const scene = new THREE.Scene();
  const { objectQueue, dragTargets, dropZones } = createCozyLivingRoomScene({ THREE, scene });
  const homes = objectQueue.map(item => item.object.position.clone());
  const queue = createObjectQueue(objectQueue);
  assert.equal(queue.remaining, 17);
  assert.ok(objectQueue.every(item => !item.object.visible));
  const hit = (point) => ({ point });
  assert.deepEqual(objectQueue.slice(0, 3).map(item => item.id), ['door', 'curtains', 'wall-painting']);
  assert.equal(queue.place(objectQueue[1], hit(homes[1])), false);
  advanceTo(queue, 'sofa');
  assert.equal(queue.place(queue.current, hit(homes[3])), true);
  const armchairItem = queue.current;
  assert.equal(queue.place(armchairItem, hit(homes[3])), true);
  assert.ok(!armchairItem.object.position.equals(homes[3]));
  assert.equal(dropZones[0].onDrop(dragTargets[1], hit(homes[4])), true);

  for (let i = 5; i < homes.length; i++) {
    const item = queue.current;
    assert.equal(queue.place(item, hit(homes[i])), true, item.id);
    assert.ok(item.object.visible);
    assert.deepEqual(item.object.position.toArray(), homes[i].toArray(), item.id);
  }
  assert.equal(queue.current, null);

  const [sofa, armchair, table, rug] = dragTargets;
  const [floor] = dropZones;
  const occupied = armchair.object.position.clone();
  assert.equal(floor.onDrop(sofa, hit(occupied)), true);
  assert.ok(!sofa.object.position.equals(occupied));
  const corner = sofa.constrainPosition(new THREE.Vector3(100, 0, 100));
  assert.deepEqual(corner.toArray(), [4.4 - 1.23, 0, 2.9 - 0.53]);
  assert.equal(floor.onDrop(sofa, hit(new THREE.Vector3(100, 0, 0.45))), true);
  assert.deepEqual(sofa.object.position.toArray(), [4.4 - 1.23, 0, 0.45]);
  assert.equal(floor.onDrop(rug, hit(table.object.position.clone())), true);
  assert.deepEqual(rug.object.position.toArray(), table.object.position.toArray());
  assert.equal(floor.onDrop(table, hit(rug.object.position.clone())), true);
});

test('reopening Home Decor restores the current box item and placed furniture', async t => {
  const camera = new THREE.PerspectiveCamera();
  const worlds = createWorldManager(THREE, { areas, camera, services: { reducedMotion: () => false } });
  t.after(() => worlds.unload());
  const visit = await worlds.load('home-decor');
  const queue = createObjectQueue(visit.sceneSession.current.objectQueue);
  advanceTo(queue, 'sofa');
  const position = new THREE.Vector3(0, 0, 1);
  assert.equal(queue.place(queue.current, { point: position }), true);
  worlds.unload();

  const reopened = await worlds.load('home-decor');
  const entries = reopened.sceneSession.current.objectQueue;
  const restored = createObjectQueue(entries);
  assert.equal(restored.current.id, 'armchair');
  assert.ok(entries.slice(0, 4).every(item => item.object.visible));
  assert.deepEqual(entries[3].object.position.toArray(), position.toArray());
  assert.ok(entries.slice(4).every(item => !item.object.visible));
});

test('rotation cycles four orientations, fits a long sofa inside the wall, and restores its drag footprint', () => {
  const room = createCozyLivingRoomScene({ THREE, scene: new THREE.Scene(), reducedMotion: () => true });
  const queue = createObjectQueue(room.objectQueue);
  const [sofa] = room.tapTargets;
  const [dragSofa] = room.dragTargets;
  const angle = Math.PI / 2;
  assert.equal(sofa.onRotate(), false);
  advanceTo(queue, 'sofa');
  assert.equal(queue.place(queue.current, { point: new THREE.Vector3(0, 0, -9) }), true);
  assert.equal(sofa.object.position.z, -2.9 + 0.53);
  for (const turn of [1, 2, 3, 0]) {
    assert.equal(sofa.onRotate(), true);
    assert.equal(sofa.object.rotation.y, turn * angle);
    const halfX = turn % 2 ? 0.53 : 1.23;
    assert.equal(dragSofa.constrainPosition(new THREE.Vector3(99, 0, 0)).x, 4.4 - halfX);
  }
  assert.equal(sofa.object.position.z, -2.9 + 1.23);
});

test('turning finds nearby space around furniture', () => {
  const createRoom = z => {
    const room = createCozyLivingRoomScene({ THREE, scene: new THREE.Scene(), reducedMotion: () => true });
    const queue = createObjectQueue(room.objectQueue);
    advanceTo(queue, 'sofa');
    assert.equal(queue.place(queue.current, { point: new THREE.Vector3(0, 0, 0) }), true);
    assert.equal(queue.place(queue.current, { point: new THREE.Vector3(0, 0, z) }), true);
    return room;
  };
  const snug = createRoom(1.65);
  assert.equal(snug.tapTargets[0].onRotate(), true);
  assert.ok(snug.tapTargets[0].object.position.z < 0);

  const blocked = createRoom(1.15);
  const [sofa] = blocked.tapTargets;
  const before = sofa.object.position.clone();
  assert.equal(sofa.onRotate(), true);
  assert.ok(sofa.object.position.distanceTo(before) <= 1.5);
  assert.equal(sofa.object.rotation.y, Math.PI / 2);
});

test('a clear turn animates for a quarter second and restores its committed facing after leaving mid-turn', async t => {
  const camera = new THREE.PerspectiveCamera();
  const worlds = createWorldManager(THREE, { areas, camera, services: { reducedMotion: () => false } });
  t.after(() => worlds.unload());
  const visit = await worlds.load('home-decor');
  const room = visit.sceneSession.current;
  const queue = createObjectQueue(room.objectQueue);
  advanceTo(queue, 'sofa');
  assert.equal(queue.place(queue.current, { point: new THREE.Vector3(0, 0, 0) }), true);
  const [sofa] = room.tapTargets;
  const model = sofa.object.children[0];
  assert.equal(sofa.onRotate(), true);
  assert.equal(model.rotation.y, -Math.PI / 2);
  assert.equal(sofa.onRotate(), false);
  room.update(0.125);
  assert.ok(model.rotation.y > -Math.PI / 2 && model.rotation.y < 0);
  worlds.unload();

  const restored = (await worlds.load('home-decor')).sceneSession.current;
  const [restoredSofa] = restored.tapTargets;
  assert.equal(restoredSofa.object.rotation.y, Math.PI / 2);
  assert.equal(restoredSofa.object.children[0].rotation.y, 0);
  assert.equal(restored.dragTargets[0].constrainPosition(new THREE.Vector3(99, 0, 0)).x, 4.4 - 0.53);
  assert.equal(restoredSofa.onRotate(), true);
  restored.update(0.25);
  assert.equal(restoredSofa.object.children[0].rotation.y, 0);
  assert.equal(restoredSofa.object.rotation.y, Math.PI);
});

test('residents walk around a newly placed obstacle and keep clear of one another and the floor edges', () => {
  const room = createCozyLivingRoomScene({ THREE, scene: new THREE.Scene() });
  const actors = room.config.renderScene.getObjectByName('Living Room Residents').children;
  assert.deepEqual(actors.map(actor => actor.name), ['Mom', 'Child', 'Cat']);
  const starts = actors.map(actor => actor.position.clone());
  const radii = [0.28, 0.24, 0.57];
  const queue = createObjectQueue(room.objectQueue);
  const dt = 1 / 60;
  for (let frame = 0; frame < 57; frame++) room.update(dt);
  assert.ok(actors[0].position.x > starts[0].x);

  advanceTo(queue, 'sofa');
  const sofa = queue.current.object;
  assert.equal(queue.place(queue.current, { point: new THREE.Vector3(-1.6, 0, 0.35) }), true);
  const farthest = [0, 0, 0];
  for (let frame = 0; frame < 1050; frame++) {
    room.update(dt);
    actors.forEach((actor, i) => {
      const { x, z } = actor.position;
      const radius = radii[i];
      assert.ok(Math.abs(x) + radius <= 4.4 + 1e-6 && Math.abs(z) + radius <= 2.9 + 1e-6);
      const dx = Math.max(0, Math.abs(x - sofa.position.x) - 1.23);
      const dz = Math.max(0, Math.abs(z - sofa.position.z) - 0.53);
      assert.ok(Math.hypot(dx, dz) >= radius - 1e-6, actor.name + ' entered sofa');
      for (let j = 0; j < i; j++) {
        assert.ok(actor.position.distanceTo(actors[j].position) >= radius + radii[j] - 1e-6);
      }
      farthest[i] = Math.max(farthest[i], actor.position.distanceTo(starts[i]));
    });
  }
  assert.ok(farthest.every(distance => distance > 1.5), String(farthest));
});

test('furniture preview leaves the previous collision position active until the drag is committed', () => {
  const room = createCozyLivingRoomScene({ THREE, scene: new THREE.Scene() });
  const mom = room.config.renderScene.getObjectByName('Mom');
  const queue = createObjectQueue(room.objectQueue);
  const start = mom.position.clone();
  advanceTo(queue, 'sofa');
  assert.equal(queue.place(queue.current, { point: new THREE.Vector3(0, 0, 0) }), true);
  const [sofa] = room.dragTargets;
  sofa.onDragState(true);
  sofa.object.position.set(-2.2, 0, 0.35);
  for (let frame = 0; frame < 115; frame++) room.update(1 / 60);
  assert.ok(mom.position.x - start.x > 0.7);
  sofa.object.position.set(0, 0, 0);
  sofa.onDragState(false);
  assert.equal(room.dropZones[0].onDrop(sofa, { point: mom.position.clone() }), true);
});

test('resident positions and facing survive a room revisit, and reduced motion pauses autonomous walking', async t => {
  let reduced = false;
  const worlds = createWorldManager(THREE, {
    areas, camera: new THREE.PerspectiveCamera(), services: { reducedMotion: () => reduced },
  });
  t.after(() => worlds.unload());
  const visit = await worlds.load('home-decor');
  const room = visit.sceneSession.current;
  createObjectQueue(room.objectQueue);
  for (let frame = 0; frame < 240; frame++) room.update(1 / 60);
  const capture = () => worlds.active.sceneSession.current.config.renderScene
    .getObjectByName('Living Room Residents').children.map(actor => [...actor.position.toArray(), actor.rotation.y]);
  const snapshot = capture();
  worlds.unload();
  const restored = (await worlds.load('home-decor')).sceneSession.current;
  assert.deepEqual(capture(), snapshot);
  reduced = true;
  for (let frame = 0; frame < 200; frame++) restored.update(1 / 60);
  assert.deepEqual(capture(), snapshot);
});

test('wall pieces stay in the box until mounted, and the window glass and curtains share one tap target', () => {
  const scene = new THREE.Scene();
  const room = createCozyLivingRoomScene({ THREE, scene });
  const homes = room.objectQueue.map(item => item.object.position.clone());
  const queue = createObjectQueue(room.objectQueue);
  advanceTo(queue, 'curtains');
  room.update(1 / 60);
  const window = queue.current;
  assert.equal(window.id, 'curtains');
  assert.equal(window.object.visible, false);
  assert.equal(window.requireSurfaceHit, true);
  assert.equal(scene.getObjectByName('Window and curtains placement outline').visible, false);
  assert.equal(queue.place(window, { point: new THREE.Vector3(0, 0, 0) }), false);
  assert.ok(queue.place(window, { point: homes[1] }));
  room.update(1 / 60);
  assert.equal(scene.getObjectByName('Window and curtains placement outline').visible, false);
  assert.equal(scene.getObjectByName('Landscape Painting placement outline').visible, false);
  const glass = window.object.getObjectByName('Window glass');
  assert.ok(glass.material.transparent);
  assert.ok(glass.material.opacity < 0.2);
  assert.equal(glass.material.depthWrite, false);
  assert.ok(window.object.getObjectByName('Window curtains'));
  const tap = room.tapTargets.find(target => target.id === window.id);
  const panel = window.object.getObjectByName('Curtain pleat').parent;
  const camera = new THREE.PerspectiveCamera(37, 16 / 9);
  camera.position.set(...room.config.position);
  camera.lookAt(...room.config.target);
  camera.updateMatrixWorld(true);
  const pick = createTapPicker(THREE, camera);
  function tapPart(name) {
    const position = window.object.getObjectByName(name).getWorldPosition(new THREE.Vector3()).project(camera);
    const hit = pick([tap], { left: 0, top: 0, width: 1600, height: 900 },
      (position.x + 1) * 800, (1 - position.y) * 450);
    assert.equal(hit?.target, tap);
    hit.target.onTap();
  }
  tapPart('Window glass');
  assert.ok(panel.scale.x > 1);
  tapPart('Curtain pleat');
  assert.equal(panel.scale.x, 1);

  for (const home of homes.slice(2)) assert.ok(queue.place(queue.current, { point: home }));
  const photo = room.tapTargets.find(target => target.id === 'wall-photo');
  photo.onTap();
  assert.equal(photo.object.getObjectByName('Cat portrait').parent.visible, true);
  const photoDrop = room.dropZones.find(zone => zone.id === 'wall-photo-wall');
  const photoDrag = room.dragTargets.find(target => target.id === photo.id);
  assert.equal(photoDrop.onDrop(photoDrag, { point: new THREE.Vector3(0, 0, 0) }), false);
  assert.ok(photoDrop.onDrop(photoDrag, { point: new THREE.Vector3(-4.49, 2.22, 1.8) }));
  assert.equal(photo.object.position.z, 1.8);
});

test('the two CCTV feeds hold their viewpoints and BACK restores the exact play pose', () => {
  const camera = new THREE.PerspectiveCamera(76, 16 / 9);
  const labels = [];
  const ride = createSceneRide(THREE, { camera, setActive: (active, label) => labels.push([active, label]) });
  const scene = new THREE.Scene();
  const room = createCozyLivingRoomScene({
    THREE, scene, startSceneRide: options => ride.start(options), isSceneRide: () => ride.active,
  });
  const enclosure = scene.getObjectByName('CCTV room enclosure');
  const ray = new THREE.Raycaster();
  camera.position.set(...room.config.position);
  camera.lookAt(...room.config.target);
  const start = camera.position.clone(), rotation = camera.quaternion.clone();
  const viewpoints = [];
  for (const target of room.tapTargets.filter(target => target.id.startsWith('cctv-'))) {
    assert.equal(target.onTap(), true);
    ride.update(1 / 60);
    room.update(1 / 60);
    assert.equal(enclosure.visible, true);
    assert.ok(camera.position.distanceTo(start) > 5, 'the camera cuts inside on the first frame');
    enclosure.updateWorldMatrix(true, true);
    ray.setFromCamera(new THREE.Vector2(0, 0.94), camera);
    assert.equal(ray.intersectObject(enclosure, true)[0]?.object.name, 'CCTV ceiling');
    for (let i = 0; i < 600; i++) ride.update(1 / 60);
    assert.equal(ride.active, true);
    viewpoints.push(camera.position.clone());
    ride.cancel();
    room.update(1 / 60);
    assert.equal(enclosure.visible, false);
    assert.ok(camera.position.equals(start));
    assert.ok(camera.quaternion.equals(rotation));
  }
  assert.equal(viewpoints.length, 2);
  assert.ok(viewpoints[0].distanceTo(viewpoints[1]) > 6);
  assert.deepEqual(labels, [[true, 'CCTV 01'], [false, undefined], [true, 'CCTV 02'], [false, undefined]]);
});

test('both cutaway walls cycle five independent paint colors and restore the saved pair', () => {
  const scene = new THREE.Scene();
  let watching = false;
  const room = createCozyLivingRoomScene({ THREE, scene, isSceneRide: () => watching });
  const [side, rear] = ['side-wall-color', 'rear-wall-color'].map(id => room.tapTargets.find(target => target.id === id));
  const color = target => target.object.children[0].material.color.getHex();
  const originalRear = color(rear);
  for (const target of [side, rear]) {
    const original = color(target), seen = new Set();
    for (let i = 0; i < 5; i++) {
      target.onTap();
      seen.add(color(target));
      assert.ok(target.object.children.every(panel => panel.material.color.getHex() === color(target)));
    }
    assert.equal(seen.size, 5);
    assert.equal(color(target), original);
  }
  side.onTap();
  assert.equal(color(rear), originalRear);
  const saved = room.captureState();
  const expected = color(side);
  side.onTap();
  rear.onTap();
  room.restoreState(saved);
  assert.equal(color(side), expected);
  assert.equal(color(rear), originalRear);

  const enclosure = scene.getObjectByName('CCTV room enclosure');
  assert.equal(enclosure.visible, false);
  watching = true;
  room.update(1 / 60);
  assert.equal(enclosure.visible, true);
  assert.ok(enclosure.getObjectByName('CCTV ceiling'));
  assert.equal(enclosure.getObjectByName('CCTV right wall').material.color.getHex(), color(side));
  assert.equal(enclosure.getObjectByName('CCTV front wall').material.color.getHex(), color(rear));
  watching = false;
  room.update(1 / 60);
  assert.equal(enclosure.visible, false);
});

test('dragging furniture preserves the grab offset and releasing off the room keeps the last valid preview', () => {
  const scene = new THREE.Scene();
  const room = createCozyLivingRoomScene({ THREE, scene });
  const queue = createObjectQueue(room.objectQueue);
  advanceTo(queue, 'sofa');
  assert.ok(queue.place(queue.current, { point: new THREE.Vector3(-1, 0, 0.4) }));
  const [sofa] = room.dragTargets;
  const camera = new THREE.OrthographicCamera(-6, 6, 4, -4, 0.1, 30);
  camera.position.set(0, 10, 0);
  camera.up.set(0, 0, -1);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld();
  const canvas = { getBoundingClientRect: () => ({ left: 0, top: 0, width: 1200, height: 800 }) };
  const point = (x, z) => ({ clientX: (x + 6) * 100, clientY: (z + 4) * 100, pointerType: 'mouse' });
  const accepted = [];
  const drag = createDragDrop(THREE, { canvas, camera, onAccepted: target => accepted.push(target.id) });
  drag.setScene(room.config.id, room.dragTargets, room.dropZones);
  drag.prepare(point(-0.25, 0.4));
  assert.equal(drag.move(point(1.3, 0.8)), true);
  const preview = sofa.object.position.clone();
  assert.ok(preview.distanceTo(new THREE.Vector3(0.55, 0, 0.8)) < 1e-8);
  drag.move(point(2, -1.2)); // Residents must not block the preview.
  assert.ok(sofa.object.position.distanceTo(new THREE.Vector3(1.25, 0, -1.2)) < 1e-8);
  drag.move(point(1.3, 0.8));
  drag.move(point(5.4, 0.7)); // Inside the canvas but past the floor edge.
  assert.ok(sofa.object.position.equals(preview));
  drag.finish(point(6.5, 0.7));
  assert.ok(sofa.object.position.equals(preview));
  assert.deepEqual(accepted, ['sofa']);
});

test('the very first furniture selection plays its feedback and requests its action', () => {
  const scene = new THREE.Scene();
  const room = createCozyLivingRoomScene({ THREE, scene });
  const queue = createObjectQueue(room.objectQueue);
  advanceTo(queue, 'sofa');
  assert.ok(queue.place(queue.current, { point: new THREE.Vector3(-1, 0, -0.65) }));
  const [sofa] = room.tapTargets;
  const model = sofa.object.children[0];
  sofa.onTap();
  assert.ok(model.scale.y < 1);
  assert.equal(scene.getObjectByName('Mom').userData.activity, 'approach:sit');
  room.update(0.25);
  assert.equal(model.scale.y, 1);
});

test('Cozy Bedroom unpacks its wall and floor inventory and restores the rotated bed', async t => {
  const worlds = createWorldManager(THREE, { areas, camera: new THREE.PerspectiveCamera(),
    services: { reducedMotion: () => true } });
  t.after(() => worlds.unload());
  const { sceneSession } = await worlds.load('home-decor');
  sceneSession.select(1);
  const bedroom = sceneSession.current;
  const queue = createObjectQueue(bedroom.objectQueue);
  assert.deepEqual(bedroom.objectQueue.map(item => item.id), [
    'door', 'curtains', 'wall-photo', 'bed', 'nightstand', 'bedside-lamp', 'star-rug', 'bookshelf', 'cat-basket', 'wardrobe', 'toy-train', 'music-box', 'wobble-penguin', 'space-rocket',
  ]);
  assert.equal(queue.place(queue.current, { point: new THREE.Vector3() }), false);
  while (queue.current) {
    const item = queue.current;
    assert.ok(queue.place(item, { point: item.object.position.clone() }), item.id);
  }
  const bed = bedroom.tapTargets.find(target => target.id === 'bed');
  assert.equal(bed.onRotate(), true);
  const pose = bed.object.quaternion.toArray();
  sceneSession.select(0);
  sceneSession.select(1);
  const restored = sceneSession.current.objectQueue.find(item => item.id === 'bed');
  assert.equal(restored.object.visible, true);
  assert.deepEqual(restored.object.quaternion.toArray(), pose);
});

test('Mom waters the houseplant from the rear when the front is blocked', () => {
  const scene = new THREE.Scene();
  const room = createCozyLivingRoomScene({ THREE, scene, reducedMotion: () => true });
  createObjectQueue(room.objectQueue);
  const plant = room.tapTargets.find(target => target.id === 'houseplant');
  const sofa = room.objectQueue.find(item => item.id === 'sofa').object;
  const mom = scene.getObjectByName('Mom');
  mom.position.set(0, 0, -1.55);
  plant.object.position.set(0, 0, 0);
  plant.object.visible = true;
  sofa.position.set(0, 0, .99);
  sofa.visible = true;
  plant.onTap();
  for (let frame = 0; frame < 150 && mom.userData.activity !== 'water'; frame++) room.update(1 / 60);
  assert.equal(mom.userData.activity, 'water');
  assert.ok(mom.position.z < -.65);
});

test('Home Decor cameras are 20% closer and PHOTO magnifies 1.2x on every scene', async t => {
  const camera = new THREE.PerspectiveCamera();
  const worlds = createWorldManager(THREE, { areas, camera });
  t.after(() => worlds.unload());
  const { sceneSession } = await worlds.load('home-decor');
  const before = [
    ['cozy-living-room', [7.7, 8.8, 10.7]], ['cozy-bedroom', [7.35, 8.75, 10.65]],
    ['cozy-kitchen', [7.35, 8.75, 10.65]], ['storage-bathroom', [2.8, 10.4, 12.9]],
  ];
  for (const [index, [id, old]] of before.entries()) {
    const config = sceneSession.select(index);
    assert.equal(config.id, id);
    const dist = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
    assert.ok(Math.abs(dist(config.position, config.target) / dist(old, config.target) - 0.8) < 0.02, id);
    assert.equal(config.framing.photoMagnification, 1.2, id);
  }
});
