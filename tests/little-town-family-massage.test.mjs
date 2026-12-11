import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from '../vendor/three.module.min.js';
import { createObjectQueue } from '../core/object-queue.js';
import { createAccessMap } from '../core/shop/access.js';
import { createFamilyMassageScene } from '../areas/little-town/family-massage-scene.js';
import { massageLayout } from '../areas/little-town/family-massage-layout.js';

const build = () => createFamilyMassageScene({ THREE, scene: new THREE.Scene(), reducedMotion: () => true });
const wallIds = ['scroll', 'fan', 'clock', 'sakura-frame', 'lanterns', 'fusuma', 'shelf', 'lucky-cat'];
const floorIds = ['massage-mat-a', 'massage-mat-b', 'massage-chair', 'reception-desk', 'waiting-bench', 'tea-counter', 'tea-table', 'shoe-shelf',
  'towel-shelf', 'towel-warmer', 'hot-stone-tray', 'foot-bath', 'byobu', 'ikebana', 'andon-lamp', 'bamboo', 'bonsai', 'zen-garden', 'genkan-mat'];

test('Family Massage has 19 floor pieces and exactly eight wall decorations', () => {
  const ids = build().objectQueue.map(item => item.id);
  assert.deepEqual(ids.filter(id => wallIds.includes(id)), wallIds);
  for (const id of floorIds) assert.ok(ids.includes(id), id);
  assert.equal(ids.length, 1 + floorIds.length + wallIds.length);
});

test('test view places everything and keeps the door and the massage places reachable', () => {
  const room = build();
  const queue = createObjectQueue(room.objectQueue);
  assert.equal(queue.placeAll(), room.objectQueue.length);
  const { width, depth, doorZ } = massageLayout;
  const shapes = room.stations.filter(station => station.object.visible && station.id !== 'genkan-mat').map(({ id, object, footprint }) =>
    ({ id, x: object.position.x, z: object.position.z, halfX: footprint.halfX, halfZ: footprint.halfZ, angle: object.rotation.y }));
  const sidesOf = ({ x, z, halfX, halfZ, angle }, gap = 0.45) => {
    const c = Math.cos(angle), s = Math.sin(angle);
    return [[halfX + gap, 0], [-halfX - gap, 0], [0, halfZ + gap], [0, -halfZ - gap]].map(([lx, lz]) => ({ x: x + lx * c + lz * s, z: z - lx * s + lz * c }));
  };
  const targets = shapes.filter(shape => ['massage-mat-a', 'massage-mat-b', 'massage-chair', 'foot-bath', 'tea-counter', 'tea-table', 'waiting-bench', 'reception-desk', 'shoe-shelf'].includes(shape.id))
    .map(shape => ({ id: shape.id, sides: sidesOf(shape) }));
  const map = createAccessMap({ bounds: { minX: -width / 2 + 0.3, maxX: width / 2 - 0.3, minZ: -depth / 2 + 0.3, maxZ: depth / 2 - 0.3 }, cell: 0.1, actorRadius: 0.26,
    doors: [{ x: -width / 2 + 0.62, z: doorZ }], targets, obstacles: () => shapes });
  const result = map.blockedTargets();
  assert.equal(result.doorOpen, true);
  assert.deepEqual(result.blocked, []);
});
