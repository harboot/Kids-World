import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from '../vendor/three.module.min.js';
import { createTapPicker } from '../core/tap-interactions.js';
import { createFadeTransition, createSceneIntro } from '../core/cinematic.js';
import { createInteractiveSceneManager } from '../core/interactive-scenes.js';
import { createSceneRide } from '../core/scene-ride.js';
import { createWorldManager } from '../core/world-manager.js';
import { areas } from '../game.js';
import { createCozyBedroomScene } from '../areas/home-decor/cozy-bedroom-scene.js';
import { createObjectQueue } from '../core/object-queue.js';

function bedroom(reducedMotion = () => true, playCue) {
  const scene = new THREE.Scene();
  const room = createCozyBedroomScene({ THREE, scene, reducedMotion, playCue });
  const queue = createObjectQueue(room.objectQueue);
  while (queue.current) {
    assert.ok(queue.place(queue.current, { point: queue.current.object.position.clone() }));
  }
  return { room, scene, target: id => room.tapTargets.find(target => target.id === id) };
}

for (const [id, name, activity] of [
  ['bed', 'Child', 'recline'], ['cat-basket', 'Cat', 'nap'],
  ['bookshelf', 'Child', 'read'], ['star-rug', 'Child', 'play'],
]) {
  test(`Cozy Bedroom lets ${name} ${activity} and cancels when ${id} moves`, () => {
    const { room, scene, target } = bedroom();
    const actor = scene.getObjectByName(name);
    target(id).onTap();
    for (let i = 0; i < 840 && actor.userData.activity !== activity; i++) room.update(1 / 60);
    assert.equal(actor.userData.activity, activity);
    for (let i = 0; i < 28; i++) room.update(1 / 60);
    if (activity === 'recline') assert.ok(actor.children[0].rotation.x < -1.5);
    if (activity === 'nap') {
      const visual = actor.children[0];
      assert.ok(visual.position.y > 0.15);
      assert.ok(visual.getObjectByName('Cat eye').scale.y < 0.01);
      const center = visual.getWorldPosition(new THREE.Vector3());
      assert.ok(Math.hypot(center.x - target(id).object.position.x, center.z - target(id).object.position.z) < 0.035);
    }
    room.dragTargets.find(target => target.id === id).onDragState(true);
    assert.equal(actor.userData.activity, '');
    assert.equal(actor.children[0].rotation.x, 0);
  });
}

test('Cozy Bedroom saves and restores the bedside lamp switch', () => {
  const { room, target } = bedroom();
  const lamp = target('bedside-lamp');
  const shade = lamp.object.children[0].children[2];
  lamp.onTap();
  assert.ok(shade.material.emissiveIntensity > 0);
  const saved = room.captureState();
  lamp.onTap();
  assert.equal(shade.material.emissiveIntensity, 0);
  room.restoreState(saved);
  assert.ok(shade.material.emissiveIntensity > 0);
});

test('the child can approach from the side when the foot of the bed is against the room edge', () => {
  const { room, scene, target } = bedroom();
  const bed = target('bed');
  const drag = room.dragTargets.find(item => item.id === bed.id);
  const floor = room.dropZones.find(zone => zone.id === 'bedroom-floor');
  assert.ok(floor.onDrop(drag, { point: new THREE.Vector3(-2.8, 0, 4) }));
  const child = scene.getObjectByName('Child');
  bed.onTap();
  for (let i = 0; i < 840 && child.userData.activity !== 'recline'; i++) room.update(1 / 60);
  assert.equal(child.userData.activity, 'recline');
  assert.ok(Math.abs(child.position.x - bed.object.position.x) > 0.91);
});

test('Home Decor navigation preserves independent queues and finishes the fade on the new camera', async t => {
  const camera = new THREE.PerspectiveCamera();
  const worlds = createWorldManager(THREE, { areas, camera });
  t.after(() => worlds.unload());
  const { sceneSession } = await worlds.load('home-decor');
  const fade = createFadeTransition({ setOpacity() {} });
  let queue;
  const navigation = createInteractiveSceneManager({
    fade,
    resolveScene: (_entry, index) => worlds.selectScene(index),
    applyCamera: config => camera.position.set(...config.position),
    onChange: () => { queue = createObjectQueue(sceneSession.current.objectQueue); },
  });
  const placeNext = () => assert.ok(queue.place(queue.current, { point: queue.current.object.position.clone() }));
  function move(direction) {
    assert.ok(navigation.navigate(direction));
    assert.equal(navigation.navigate(direction), false);
    fade.update(0.25);
    fade.update(0.35);
    assert.equal(fade.active, false);
    assert.deepEqual(camera.position.toArray(), navigation.current.position);
  }

  navigation.mount(sceneSession.entries);
  placeNext();
  const livingRoom = sceneSession.current.config.renderScene;
  move(1);
  assert.equal(livingRoom.parent, null);
  assert.equal(navigation.current.id, 'cozy-bedroom');
  assert.equal(queue.current.id, 'door');
  placeNext();
  placeNext();
  const bedroom = sceneSession.current.config.renderScene;
  move(-1);
  assert.equal(bedroom.parent, null);
  assert.equal(navigation.current.id, 'cozy-living-room');
  assert.equal(queue.current.id, 'curtains');
  move(1);
  assert.equal(queue.current.id, 'wall-photo');
  assert.ok(sceneSession.current.objectQueue[0].object.visible);
  assert.equal(sceneSession.current.objectQueue[2].object.visible, false);
});

test('the bedside lamp can be dropped on the cabinet and returned to the floor', () => {
  const { room, scene, target } = bedroom();
  const lamp = room.dragTargets.find(item => item.id === 'bedside-lamp');
  const cabinet = target('nightstand').object;
  const support = room.dropZones.find(zone => zone.id === 'bedside-lamp-surfaces');
  const camera = new THREE.PerspectiveCamera(38, 16 / 9, 0.07, 100);
  camera.position.set(...room.config.position);
  camera.lookAt(...room.config.target);
  camera.updateMatrixWorld();
  room.update(1 / 60);
  scene.updateMatrixWorld(true);
  const top = cabinet.position.clone().setY(0.8).project(camera);
  const bounds = { left: 0, top: 0, width: 900, height: 506 };
  const result = createTapPicker(THREE, camera)([support], bounds,
    (top.x + 1) * bounds.width / 2, (1 - top.y) * bounds.height / 2);
  assert.ok(result.hit.point.y > 0.79);
  assert.ok(support.onDrop(lamp, result.hit));
  assert.equal(lamp.object.position.y, 0.8);
  cabinet.position.x += 0.4;
  room.update(1 / 60);
  assert.equal(lamp.object.position.x, cabinet.position.x);
  assert.ok(support.onDrop(lamp, { point: new THREE.Vector3(0, 0, 2) }));
  assert.equal(lamp.object.position.y, 0);
});

test('the sleeptime blanket covers the child and clears once the bed is moved', () => {
  const { room, target, scene } = bedroom();
  const child = scene.getObjectByName('Child');
  const bed = target('bed');
  const blanket = bed.object.getObjectByName('Tucked blanket');
  assert.equal(blanket.visible, false);
  bed.onTap();
  for (let i = 0; i < 840 && !blanket.visible; i++) room.update(1 / 60);
  assert.equal(child.userData.activity, 'recline');
  assert.equal(blanket.visible, true);
  room.dragTargets.find(item => item.id === 'bed').onDragState(true);
  room.update(1 / 60);
  assert.equal(blanket.visible, false);
});

test('the child picks up the bubble toy, turns, blows bubbles, and returns it before the cabinet closes', () => {
  const cues = [];
  const { room, target, scene } = bedroom(() => true, notes => cues.push(notes));
  const child = scene.getObjectByName('Child');
  const cabinet = target('nightstand').object;
  const door = cabinet.getObjectByName('Bubble cabinet door');
  const toy = child.getObjectByName('Held bubble toy');
  const stored = cabinet.getObjectByName('Cabinet bubble toy');
  const bubbles = () => scene.children.filter(object => object.name === 'Soap bubble' && object.visible).length;
  const tick = frames => { for (let i = 0; i < frames; i++) room.update(1 / 60); };
  const facingCabinet = () => {
    const toward = cabinet.position.clone().sub(child.position).setY(0).normalize();
    return toward.dot(child.getWorldDirection(new THREE.Vector3()));
  };
  target('nightstand').onTap();
  for (let i = 0; i < 840 && child.userData.activity !== 'bubbles'; i++) tick(1);
  assert.equal(child.userData.activity, 'bubbles');
  tick(36);
  assert.ok(toy.visible && !stored.visible);
  assert.ok(facingCabinet() > 0.88);
  assert.equal(bubbles(), 0);
  assert.equal(cues.length, 1);
  tick(145);
  assert.ok(facingCabinet() < -0.94);
  assert.ok(bubbles() >= 4);
  assert.ok(cues.length > 1);
  tick(207);
  assert.ok(facingCabinet() > 0.94);
  assert.ok(toy.visible);
  tick(77);
  assert.equal(child.userData.activity, '');
  assert.equal(toy.visible, false);
  assert.equal(stored.visible, true);
  assert.equal(door.rotation.y, 0);
  const finishedCues = cues.length;
  tick(160);
  assert.equal(bubbles(), 0);
  assert.equal(cues.length, finishedCues);
});

test('the bedroom waits for Play and finishes its own five-second opening', () => {
  const room = createCozyBedroomScene({ THREE, scene: new THREE.Scene() });
  const intro = createSceneIntro({ setOpacity() {} });
  let ready = false;
  intro.mount(room, () => { ready = true; });
  assert.ok(intro.waiting);
  assert.equal(ready, false);
  assert.ok(intro.start());
  intro.update(4.5);
  assert.equal(ready, true);
  assert.ok(intro.active);
  intro.update(0.5);
  assert.equal(intro.active, false);
});

test('both bedroom CCTV viewpoints close the room and BACK restores the main camera', () => {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera();
  const labels = [];
  const ride = createSceneRide(THREE, { camera, setActive: (active, label) => { if (active) labels.push(label); } });
  const room = createCozyBedroomScene({ THREE, scene,
    startSceneRide: config => ride.start(config), isSceneRide: () => ride.active });
  const main = camera.position.fromArray(room.config.position).clone();
  const views = [];
  const enclosure = scene.getObjectByName('CCTV room enclosure');
  const cameras = room.tapTargets.filter(target => target.id.startsWith('cctv-'));
  assert.equal(cameras.length, 2);
  for (const target of cameras) {
    assert.ok(target.onTap());
    ride.update(0.1);
    room.update(0.1);
    assert.equal(enclosure.visible, true);
    views.push(camera.position.clone());
    ride.cancel();
    room.update(0.1);
    assert.equal(enclosure.visible, false);
    assert.ok(camera.position.equals(main));
  }
  assert.ok(views[0].distanceTo(views[1]) > 5);
  assert.deepEqual(labels, ['CCTV 01', 'CCTV 02']);
});

test('overlapping bedroom residents separate and can use furniture afterwards', () => {
  const { room, target, scene } = bedroom();
  const child = scene.getObjectByName('Child');
  const cat = scene.getObjectByName('Cat');
  cat.position.copy(child.position);
  room.update(1 / 60);
  for (let i = 0; i < 120; i++) room.update(1 / 60);
  assert.ok(cat.position.distanceTo(child.position) >= 0.56 - 1e-6);
  target('cat-basket').onTap();
  target('bed').onTap();
  for (let i = 0; i < 840 && (cat.userData.activity !== 'nap' || child.userData.activity !== 'recline'); i++) {
    room.update(1 / 60);
  }
  assert.equal(cat.userData.activity, 'nap');
  assert.equal(child.userData.activity, 'recline');
});

test('waking up leaves the bed messy, and the next tap tidies it before sleep is available again', () => {
  const { room, target, scene } = bedroom();
  const bed = target('bed');
  const child = scene.getObjectByName('Child');
  const messy = bed.object.getObjectByName('Messy bedding');
  const tickUntil = predicate => {
    for (let i = 0; i < 1_440 && !predicate(); i++) room.update(1 / 60);
    assert.ok(predicate());
  };
  bed.onTap();
  tickUntil(() => child.userData.activity === 'recline');
  tickUntil(() => messy.visible);
  const saved = room.captureState();
  bed.onTap();
  tickUntil(() => child.userData.activity === 'tidy');
  tickUntil(() => !messy.visible);
  room.restoreState(saved);
  assert.equal(messy.visible, true);
  bed.onTap();
  tickUntil(() => child.userData.activity === 'tidy');
  tickUntil(() => !messy.visible);
  bed.onTap();
  tickUntil(() => child.userData.activity === 'recline');
});

test('the wardrobe animates and cycles three outfit color pairs, with save and restore', () => {
  const { room, target, scene } = bedroom();
  const wardrobe = target('wardrobe');
  const child = scene.getObjectByName('Child');
  const shirt = child.getObjectByName('top');
  const shorts = child.getObjectByName('shorts');
  const color = () => [shirt.material.color.getHex(), shorts.material.color.getHex()];
  const initial = color();
  function changeOutfit() {
    wardrobe.onTap();
    for (let i = 0; i < 1_200 && child.userData.activity !== 'dress'; i++) room.update(1 / 60);
    assert.equal(child.userData.activity, 'dress');
    assert.ok(wardrobe.object.getObjectByName('Wardrobe left door').rotation.y < -1);
    for (let i = 0; i < 180; i++) room.update(1 / 60);
    assert.equal(child.userData.activity, '');
    return color();
  }
  const second = changeOutfit();
  const saved = room.captureState();
  const third = changeOutfit();
  for (let i = 0; i < 2; i++) assert.equal(new Set([initial[i], second[i], third[i]]).size, 3);
  assert.deepEqual(changeOutfit(), initial);
  room.restoreState(saved);
  assert.deepEqual(color(), second);
});

test('the train starts and stops, and the music box opens without replaying audio on restore', () => {
  const scene = new THREE.Scene();
  let cues = 0;
  const room = createCozyBedroomScene({ THREE, scene, playCue: () => { cues++; } });
  const queue = createObjectQueue(room.objectQueue);
  while (queue.current) {
    assert.ok(queue.place(queue.current, { point: queue.current.object.position.clone() }));
  }
  const find = id => room.tapTargets.find(target => target.id === id);
  const toy = find('toy-train');
  const engine = toy.object.getObjectByName('Train engine');
  const start = engine.position.clone();
  toy.onTap();
  room.update(0.15);
  assert.ok(engine.position.distanceTo(start) > 0.05);
  toy.onTap();
  const stop = engine.position.clone();
  room.update(0.2);
  assert.ok(engine.position.equals(stop));
  assert.equal(cues, 2);
  const box = find('music-box');
  const dancer = box.object.getObjectByName('Music box dancer');
  box.onTap();
  room.update(0.15);
  assert.ok(dancer.visible && dancer.rotation.y > 0);
  assert.equal(cues, 3);
  const saved = room.captureState();
  box.onTap();
  assert.equal(dancer.visible, false);
  room.restoreState(saved);
  assert.equal(dancer.visible, true);
  assert.equal(cues, 3);
});

for (const reduced of [false, true]) {
  test(`the new penguin and rocket toys react, settle and can be retriggered (reduced motion: ${reduced})`, () => {
    const { room, target } = bedroom(() => reduced);
    const penguin = target('wobble-penguin');
    const rocket = target('space-rocket');
    const body = penguin.object.getObjectByName('Wobble penguin body');
    const ship = rocket.object.getObjectByName('Toy rocket body');
    for (let i = 0; i < 2; i++) {
      penguin.onTap();
      rocket.onTap();
      room.update(0.16);
      assert.ok(Math.abs(body.rotation.z) > 0.05);
      assert.ok(ship.position.y > 0.15);
      for (let j = 0; j < 20; j++) room.update(0.1);
      assert.equal(body.rotation.z, 0);
      assert.equal(ship.position.y, 0);
    }
  });
}

test('cabinet supports any one of the four small objects, rejecting a second until freed', () => {
  const { room, target } = bedroom();
  const ids = ['bedside-lamp', 'music-box', 'wobble-penguin', 'space-rocket'];
  const objects = ids.map(id => room.dragTargets.find(item => item.id === id));
  const cabinet = target('nightstand').object;
  const surface = room.dropZones.find(zone => zone.id === 'bedside-lamp-surfaces');
  for (const object of objects) {
    const top = cabinet.position.clone().setY(0.8);
    assert.ok(surface.accepts(object));
    assert.ok(surface.onDrop(object, { point: top }));
    assert.deepEqual(object.object.position.toArray(), top.toArray());
    for (const other of objects.filter(item => item !== object)) {
      const before = other.object.position.clone();
      assert.equal(other.constrainPosition(top.clone()), null);
      assert.equal(surface.onDrop(other, { point: top }), false);
      assert.equal(room.objectQueue.find(item => item.id === other.id).place(top.clone()), false);
      assert.ok(other.object.position.equals(before));
    }
    cabinet.position.x += 0.1;
    room.update(1 / 60);
    assert.equal(object.object.position.x, cabinet.position.x);
    assert.ok(surface.onDrop(object, { point: new THREE.Vector3(0, 0, 2) }));
    assert.equal(object.object.position.y, 0);
  }
});

test('bedroom score and furniture cues use the shared audio bus and current object height', () => {
  const scene = new THREE.Scene();
  const cues = [];
  const room = createCozyBedroomScene({ THREE, scene, playCue: (notes, source) => cues.push({ notes, source }) });
  assert.ok(room.music.bars.length >= 8);
  const queue = createObjectQueue(room.objectQueue);
  const find = id => room.tapTargets.find(target => target.id === id);
  assert.equal(find('space-rocket').onTap(), false);
  assert.equal(cues.length, 0);
  while (queue.current) assert.ok(queue.place(queue.current, { point: queue.current.object.position.clone() }));
  for (const id of ['bedside-lamp', 'wobble-penguin', 'space-rocket']) {
    const target = find(id);
    target.object.position.y = .8;
    target.onTap();
    assert.ok(target.silent);
    assert.ok(Math.abs(cues.at(-1).source.eyeY - 1.2) < 1e-6);
    assert.ok(cues.at(-1).notes.length);
    target.object.position.y = 0;
  }
  assert.equal(cues.length, 3);
});
