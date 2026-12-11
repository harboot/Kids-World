import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from '../vendor/three.module.min.js';
import { createObjectQueue } from '../core/object-queue.js';
import { createAccessMap } from '../core/shop/access.js';
import { createBeautySalonScene } from '../areas/little-town/beauty-salon-scene.js';
import { salonLayout } from '../areas/little-town/beauty-salon-layout.js';

const build = () => createBeautySalonScene({ THREE, scene: new THREE.Scene(), reducedMotion: () => true });
const wallIds = ['style-poster', 'scissors-sign', 'heart-frame', 'flower-art', 'bow-sign'];

test('Beauty Salon has the approved furniture and exactly five wall decorations', () => {
  const ids = build().objectQueue.map(item => item.id);
  assert.deepEqual(ids.filter(id => wallIds.includes(id)), wallIds);
  for (const id of ['door', 'reception-desk', 'wash-chair', 'comb-trolley', 'towel-shelf', 'dryer-stand', 'child-seat',
    'trash-bin', 'floor-mat', 'plant', 'magazine-rack', 'styling-set-a', 'styling-set-b',
    'supply-cabinet-a', 'supply-cabinet-b', 'bench-a', 'bench-b']) assert.ok(ids.includes(id), id);
  assert.equal(ids.length, 1 + 16 + wallIds.length);
});

test('test view places everything and the layout keeps the door and every piece reachable', () => {
  const room = build();
  const queue = createObjectQueue(room.objectQueue);
  assert.equal(queue.placeAll(), room.objectQueue.length);
  assert.equal(queue.remaining, 0);
  const { width, depth, doorZ } = salonLayout;
  const shapes = room.stations.filter(station => station.object.visible && station.id !== 'floor-mat').map(({ id, object, footprint }) =>
    ({ id, x: object.position.x, z: object.position.z, halfX: footprint.halfX, halfZ: footprint.halfZ, angle: object.rotation.y }));
  const sidesOf = ({ x, z, halfX, halfZ, angle }, gap = 0.45) => {
    const c = Math.cos(angle), s = Math.sin(angle);
    return [[halfX + gap, 0], [-halfX - gap, 0], [0, halfZ + gap], [0, -halfZ - gap]].map(([lx, lz]) => ({ x: x + lx * c + lz * s, z: z - lx * s + lz * c }));
  };
  const chairs = shapes.filter(shape => shape.id.startsWith('styling-set-'));
  const targets = shapes.filter(shape => ['styling-set-a', 'styling-set-b', 'wash-chair', 'comb-trolley', 'reception-desk'].includes(shape.id))
    .map(shape => ({ id: shape.id, sides: sidesOf(shape) }));
  const map = createAccessMap({ bounds: { minX: -width / 2 + 0.3, maxX: width / 2 - 0.3, minZ: -depth / 2 + 0.3, maxZ: depth / 2 - 0.3 }, cell: 0.1, actorRadius: 0.26,
    doors: [{ x: -width / 2 + 0.62, z: doorZ }], targets, obstacles: () => shapes });
  const result = map.blockedTargets();
  assert.equal(result.doorOpen, true);
  assert.deepEqual(result.blocked, []);
  for (const chair of chairs) for (const side of sidesOf(chair).slice(0, 3)) assert.ok(result.map.reached(side.x, side.z), `${chair.id} ${side.x},${side.z}`);
});
