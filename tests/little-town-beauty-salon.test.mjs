import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from '../vendor/three.module.min.js';
import { createObjectQueue } from '../core/object-queue.js';
import { createAccessMap } from '../core/shop/access.js';
import { createBeautySalonScene } from '../areas/little-town/beauty-salon-scene.js';
import { salonLayout } from '../areas/little-town/beauty-salon-layout.js';

const build = () => createBeautySalonScene({ THREE, scene: new THREE.Scene(), reducedMotion: () => true });
const wallIds = ['style-poster', 'hairstyle-board', 'wall-clock', 'scissors-sign', 'heart-frame', 'price-list', 'flower-art', 'bow-sign'];

test('Beauty Salon has the approved furniture and exactly eight wall decorations', () => {
  const ids = build().objectQueue.map(item => item.id);
  assert.deepEqual(ids.filter(id => wallIds.includes(id)), wallIds);
  for (const id of ['door', 'reception-desk', 'wash-chair', 'comb-trolley', 'accessory-rack', 'towel-shelf', 'dryer-stand', 'child-seat',
    'trash-bin', 'floor-mat', 'plant', 'magazine-rack', 'swivel-chair-a', 'swivel-chair-b', 'styling-mirror-a', 'styling-mirror-b',
    'supply-cabinet-a', 'supply-cabinet-b', 'bench-a', 'bench-b']) assert.ok(ids.includes(id), id);
  assert.equal(ids.length, 1 + 19 + wallIds.length);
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
  const chairs = shapes.filter(shape => shape.id.startsWith('swivel-chair-'));
  const targets = shapes.filter(shape => ['swivel-chair-a', 'swivel-chair-b', 'wash-chair', 'comb-trolley', 'accessory-rack', 'reception-desk'].includes(shape.id))
    .map(shape => ({ id: shape.id, sides: sidesOf(shape) }));
  const map = createAccessMap({ bounds: { minX: -width / 2 + 0.3, maxX: width / 2 - 0.3, minZ: -depth / 2 + 0.3, maxZ: depth / 2 - 0.3 }, cell: 0.1, actorRadius: 0.26,
    doors: [{ x: -width / 2 + 0.62, z: doorZ }], targets, obstacles: () => shapes });
  const result = map.blockedTargets();
  assert.equal(result.doorOpen, true);
  assert.deepEqual(result.blocked, []);
  for (const chair of chairs) for (const side of sidesOf(chair)) assert.ok(result.map.reached(side.x, side.z), `${chair.id} ${side.x},${side.z}`);
  // Room for a hairdresser and an assistant behind each chair.
  for (const chair of chairs) for (const dx of [-0.35, 0.35]) assert.ok(result.map.reached(chair.x + dx, chair.z - chair.halfZ - 0.55), `${chair.id} staff ${dx}`);
});
