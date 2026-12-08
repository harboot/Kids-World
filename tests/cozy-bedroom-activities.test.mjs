import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from '../vendor/three.module.min.js';
import { createFadeTransition } from '../core/cinematic.js';
import { createInteractiveSceneManager } from '../core/interactive-scenes.js';
import { createWorldManager } from '../core/world-manager.js';
import { areas } from '../game.js';
import { createCozyBedroomScene } from '../areas/home-decor/cozy-bedroom-scene.js';
import { createObjectQueue } from '../core/object-queue.js';

function bedroom() {
  const scene = new THREE.Scene();
  const room = createCozyBedroomScene({ THREE, scene, reducedMotion: () => true });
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
    if (activity === 'nap') assert.ok(actor.children[0].position.y > 0.15);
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
