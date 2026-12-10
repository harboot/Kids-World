import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from '../vendor/three.module.min.js';
import { createObjectQueue } from '../core/object-queue.js';
import { createAccessMap } from '../core/shop/access.js';
import { createHappyTeethScene } from '../areas/little-town/happy-teeth-scene.js';
import { teethLayout } from '../areas/little-town/happy-teeth-layout.js';

const build = () => createHappyTeethScene({ THREE, scene: new THREE.Scene(), reducedMotion: () => true });
const wallIds = ['tooth-chart', 'brushing-poster', 'wall-clock', 'schedule-board', 'smile-sign', 'reward-chart', 'photo-frame', 'xray-panel'];

test('Happy Teeth has the approved furniture, exactly eight wall decorations and big gameplay items', () => {
  const room = build();
  const ids = room.objectQueue.map(item => item.id);
  assert.deepEqual(ids.filter(id => wallIds.includes(id)), wallIds);
  assert.equal(ids.filter(id => id.startsWith('exam-chair-')).length, 2);
  assert.equal(ids.filter(id => id.startsWith('tool-table-')).length, 2);
  assert.equal(ids.filter(id => id.startsWith('exam-lamp-')).length, 2);
  assert.equal(ids.filter(id => id.startsWith('tooth-model-')).length, 2);
  assert.equal(ids.filter(id => id.startsWith('supply-cabinet-')).length, 2);
  assert.equal(ids.filter(id => id.startsWith('bench-')).length, 2);
  for (const id of ['door', 'reception-desk', 'sticker-dispenser', 'towel-shelf', 'sink-mirror', 'child-bench', 'trash-bin', 'floor-mat', 'plant', 'magazine-rack']) assert.ok(ids.includes(id), id);
  const items = room.dragTargets.filter(target => target.kind);
  assert.deepEqual(items.map(item => item.kind).sort(), ['mirror', 'mirror', 'sticker', 'sticker', 'sticker', 'toothbrush', 'toothbrush']);
  for (const item of items) {
    const hit = item.object.children.find(child => child.name.endsWith('hit area'));
    assert.ok(hit && Math.max(hit.scale.x, hit.scale.z) >= 0.5, item.id);
  }
});

test('test view places everything and the layout keeps the door and every piece reachable', () => {
  const room = build();
  const queue = createObjectQueue(room.objectQueue);
  assert.equal(queue.placeAll(), room.objectQueue.length);
  assert.equal(queue.remaining, 0);
  const { width, depth, doorZ } = teethLayout;
  const shapes = room.stations.filter(station => station.object.visible && station.id !== 'floor-mat').map(({ id, object, footprint }) =>
    ({ id, x: object.position.x, z: object.position.z, halfX: footprint.halfX, halfZ: footprint.halfZ, angle: object.rotation.y }));
  const sidesOf = ({ x, z, halfX, halfZ, angle }, gap = 0.45) => {
    const c = Math.cos(angle), s = Math.sin(angle);
    return [[halfX + gap, 0], [-halfX - gap, 0], [0, halfZ + gap], [0, -halfZ - gap]].map(([lx, lz]) => ({ x: x + lx * c + lz * s, z: z - lx * s + lz * c }));
  };
  const chairs = shapes.filter(shape => shape.id.startsWith('exam-chair-'));
  const targets = [...chairs, ...shapes.filter(shape => ['tool-table-a', 'tool-table-b', 'sticker-dispenser', 'reception-desk'].includes(shape.id))]
    .map(shape => ({ id: shape.id, sides: sidesOf(shape) }));
  const map = createAccessMap({ bounds: { minX: -width / 2 + 0.3, maxX: width / 2 - 0.3, minZ: -depth / 2 + 0.3, maxZ: depth / 2 - 0.3 }, cell: 0.1, actorRadius: 0.26,
    doors: [{ x: -width / 2 + 0.62, z: doorZ }], targets, obstacles: () => shapes });
  const result = map.blockedTargets();
  assert.equal(result.doorOpen, true);
  assert.deepEqual(result.blocked, []);
  // A chair can be reached from all four sides.
  for (const chair of chairs) for (const side of sidesOf(chair)) assert.ok(result.map.reached(side.x, side.z), `${chair.id} ${side.x},${side.z}`);
  // Room for a doctor and an assistant behind each chair.
  for (const chair of chairs) for (const dx of [-0.35, 0.35]) assert.ok(result.map.reached(chair.x + dx, chair.z - chair.halfZ - 0.55), `${chair.id} staff ${dx}`);
});
