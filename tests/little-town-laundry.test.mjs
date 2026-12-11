import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from '../vendor/three.module.min.js';
import { createObjectQueue } from '../core/object-queue.js';
import { createAccessMap } from '../core/shop/access.js';
import { createLaundryScene } from '../areas/little-town/laundry-scene.js';
import { laundryLayout } from '../areas/little-town/laundry-layout.js';

const build = () => createLaundryScene({ THREE, scene: new THREE.Scene(), reducedMotion: () => true });
const wallIds = ['wall-clock', 'shirt-poster', 'bubble-frame', 'hanger-frame', 'sock-bunting'];
const floorIds = ['washer-a', 'washer-b', 'dryer-a', 'dryer-b', 'iron-table', 'waiting-bench-a', 'waiting-bench-b', 'detergent-shelf',
  'laundry-cart', 'drying-rack', 'soap-machine', 'basket-stack', 'plant', 'trash-bin', 'floor-mat'];

test('Laundry has 15 floor pieces and exactly five wall decorations', () => {
  const ids = build().objectQueue.map(item => item.id);
  assert.deepEqual(ids.filter(id => wallIds.includes(id)), wallIds);
  for (const id of floorIds) assert.ok(ids.includes(id), id);
  assert.equal(ids.length, 1 + floorIds.length + wallIds.length);
});

test('with everything placed the door and every machine side stay reachable', () => {
  const room = build();
  assert.equal(createObjectQueue(room.objectQueue).placeAll(), room.objectQueue.length);
  const { width, depth, doorZ } = laundryLayout;
  const shapes = room.stations.filter(station => station.object.visible && station.id !== 'floor-mat').map(({ id, object, footprint }) =>
    ({ id, x: object.position.x, z: object.position.z, halfX: footprint.halfX, halfZ: footprint.halfZ, angle: object.rotation.y }));
  // The front of each machine and table (where a customer stands) and the sides of the benches.
  const front = ({ x, z, halfZ }) => [{ x, z: z + halfZ + 0.45 }];
  const targets = shapes.filter(shape => ['washer-a', 'washer-b', 'dryer-a', 'dryer-b', 'iron-table'].includes(shape.id)).map(shape => ({ id: shape.id, sides: front(shape) }))
    .concat(shapes.filter(shape => shape.id.startsWith('waiting-bench')).map(shape => ({ id: shape.id, sides: [{ x: shape.x, z: shape.z - shape.halfZ - 0.45 }] })));
  const map = createAccessMap({ bounds: { minX: -width / 2 + 0.3, maxX: width / 2 - 0.3, minZ: -depth / 2 + 0.3, maxZ: depth / 2 - 0.3 }, cell: 0.1, actorRadius: 0.26,
    doors: [{ x: -width / 2 + 0.62, z: doorZ }], targets, obstacles: () => shapes });
  const result = map.blockedTargets();
  assert.equal(result.doorOpen, true);
  assert.deepEqual(result.blocked, []);
});
