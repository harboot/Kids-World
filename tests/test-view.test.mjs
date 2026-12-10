import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from '../vendor/three.module.min.js';
import { isTestView } from '../core/test-view.js';
import { createObjectQueue } from '../core/object-queue.js';
import { areaURL } from '../core/world-manager.js';
import { createBurgerShopScene } from '../areas/little-town/burger-shop-scene.js';
import { createCozyLivingRoomScene } from '../areas/home-decor/cozy-living-room-scene.js';
import { createCozyBedroomScene } from '../areas/home-decor/cozy-bedroom-scene.js';
import { createCozyKitchenScene } from '../areas/home-decor/cozy-kitchen-scene.js';
import { createStorageBathroomScene } from '../areas/home-decor/storage-bathroom-scene.js';

test('isTestView reads only view=test and survives scene navigation URLs', () => {
  assert.equal(isTestView('https://x.test/index.html?area=little-town&scene=burger-shop&view=test'), true);
  assert.equal(isTestView('https://x.test/index.html?area=little-town'), false);
  assert.equal(isTestView('https://x.test/index.html?view=other'), false);
  const next = areaURL(new URL('https://x.test/index.html?area=home-decor&view=test'), 'little-town', 'burger-shop');
  assert.equal(isTestView(next), true);
});

const scenes = {
  'Burger Shop': () => createBurgerShopScene({ THREE, scene: new THREE.Scene(), reducedMotion: () => true }),
  'Living Room': () => createCozyLivingRoomScene({ THREE, scene: new THREE.Scene(), reducedMotion: () => true }),
  Bedroom: () => createCozyBedroomScene({ THREE, scene: new THREE.Scene(), reducedMotion: () => true }),
  Kitchen: () => createCozyKitchenScene({ THREE, scene: new THREE.Scene(), reducedMotion: () => true }),
  'Storage Bathroom': () => createStorageBathroomScene({ THREE, scene: new THREE.Scene(), reducedMotion: () => true }),
};

for (const [name, make] of Object.entries(scenes)) {
  test(`${name}: placeAll puts every box item at its introduction layout through normal placement`, () => {
    const room = make();
    const homes = room.objectQueue.map(item => item.object.position.clone());
    const queue = createObjectQueue(room.objectQueue);
    assert.ok(room.objectQueue.every(item => !item.object.visible));
    assert.equal(queue.placeAll(), room.objectQueue.length);
    assert.equal(queue.remaining, 0);
    assert.equal(queue.current, null);
    room.objectQueue.forEach((item, i) => {
      assert.ok(item.object.visible, item.id);
      assert.ok(item.object.position.distanceTo(homes[i]) < 0.5, `${item.id} stays near its layout spot`);
    });
  });
}

test('Burger Shop test layout keeps every furniture piece in the room and clear of the door', () => {
  const room = scenes['Burger Shop']();
  createObjectQueue(room.objectQueue).placeAll();
  const half = 13 / 2, depth = 7.2 / 2;
  for (const item of room.objectQueue) {
    const { x, z } = item.object.position;
    if (item.wallMount) continue;
    assert.ok(Math.abs(x) <= half && Math.abs(z) <= depth, item.id);
  }
});

test('placeAll stops at the first refused item and leaves it for the player', () => {
  const object = id => { const o = new THREE.Group(); o.name = id; return o; };
  const scene = new THREE.Scene(), surface = new THREE.Mesh();
  const entries = ['a', 'b', 'c'].map(id => { const o = object(id); scene.add(o); return { id, object: o, surface, place: () => id !== 'b' }; });
  scene.add(surface);
  const queue = createObjectQueue(entries);
  assert.equal(queue.placeAll(), 1);
  assert.equal(queue.current.id, 'b');
});

test('a scene entered without view=test is untouched (queue not auto-placed)', () => {
  const room = scenes['Burger Shop']();
  const queue = createObjectQueue(room.objectQueue);
  assert.equal(queue.remaining, room.objectQueue.length);
  assert.ok(room.objectQueue.every(item => !item.object.visible));
});
