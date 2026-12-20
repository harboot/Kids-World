import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from '../vendor/three.module.min.js';
import { createObjectQueue } from '../core/object-queue.js';
import { createAccessMap } from '../core/shop/access.js';
import { createHappyTeethScene } from '../areas/little-town/happy-teeth-scene.js';
import { teethLayout } from '../areas/little-town/happy-teeth-layout.js';

const build = () => createHappyTeethScene({ THREE, scene: new THREE.Scene(), reducedMotion: () => true }, { arrange: true });
const wallIds = ['tooth-chart', 'brushing-poster', 'wall-clock', 'smile-sign', 'reward-chart'];

test('Happy Teeth has the approved furniture, exactly five wall decorations and big tap items', () => {
  const room = build();
  const ids = room.objectQueue.map(item => item.id);
  assert.deepEqual(ids.filter(id => wallIds.includes(id)), wallIds);
  assert.equal(ids.filter(id => id.startsWith('exam-chair-')).length, 2);
  assert.equal(ids.filter(id => id.startsWith('tool-table-')).length, 2);
  assert.equal(ids.filter(id => id.startsWith('exam-lamp')).length, 0);
  assert.equal(ids.filter(id => id.startsWith('tooth-model')).length, 1);
  assert.equal(ids.filter(id => id.startsWith('supply-cabinet-')).length, 2);
  assert.equal(ids.filter(id => id.startsWith('bench-')).length, 2);
  for (const id of ['door', 'reception-desk', 'sticker-dispenser', 'towel-shelf', 'sink-mirror', 'child-bench', 'trash-bin', 'floor-mat', 'plant', 'magazine-rack']) assert.ok(ids.includes(id), id);
  const items = room.tapTargets.filter(target => target.kind);
  assert.deepEqual(items.map(item => item.kind).sort(), ['mirror', 'mirror', 'sticker', 'sticker', 'sticker', 'toothbrush', 'toothbrush']);
  for (const item of items) {
    assert.ok(item.pickObject && Math.max(item.pickObject.scale.x, item.pickObject.scale.z) >= 0.5, item.id);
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

function clinic(reducedMotion = false) {
  const scene = new THREE.Scene();
  const room = createHappyTeethScene({ THREE, scene, reducedMotion: () => reducedMotion });
  const flow = room.residents.visits.flow;
  const target = id => room.tapTargets.find(t => t.id === id);
  const run = seconds => { for (let t = 0; t < seconds; t += .05) room.update(.05); };
  const until = (condition, seconds = 160) => {
    for (let t = 0; t < seconds; t += .05) { if (condition()) return true; room.update(.05); }
    return condition();
  };
  return { scene, room, flow, target, run, until };
}

test('default clinic needs no arranging or taps and repeatedly completes patient visits', () => {
  const { room, flow, until, target } = clinic();
  assert.deepEqual(room.objectQueue, []);
  assert.deepEqual(room.dragTargets, []);
  assert.equal(room.tapGuide, false);
  assert.ok(target('exam-chair-a').object.visible);
  const events = new Set(), chairs = new Set();
  flow.subscribe(e => { events.add(e.type); if (e.type === 'exam') chairs.add(e.visit.chair); });
  assert.ok(until(() => flow.completedCount >= 3, 240), JSON.stringify(flow.visits.map(v => v.state)));
  for (const event of ['call','exam','brush','brush-done','mirror','stick','lower','gone']) assert.ok(events.has(event), event);
  assert.equal(chairs.size, 2);
});

test('tap effects cannot interrupt examination and return to their original pose', () => {
  const { scene, room, flow, target, run, until } = clinic();
  assert.ok(until(() => flow.visits.some(v => v.state === 'exam')));
  const visit = flow.visits.find(v => v.state === 'exam');
  const station = room.stations.find(s => s.id === visit.chair);
  const original = station.on;
  target(visit.chair).onTap();
  target('tooth-model').onTap();
  target('sink-mirror').onTap();
  target('trash-bin').onTap();
  target('reception-desk').onTap();
  target('magazine-rack').onTap();
  target('sticker-dispenser').onTap();
  target('towel-shelf').onTap();
  const brush = target('toothbrush-1');
  brush.onTap();
  run(.5);
  assert.equal(station.on, original);
  assert.ok(scene.getObjectByName('Tooth magic sparkle 0').visible);
  assert.ok(scene.getObjectByName('Sink bubble 0').visible);
  assert.ok(scene.getObjectByName('Reception coin 0').visible);
  assert.ok(scene.getObjectByName('Magazine picture 0').visible);
  assert.ok(brush.object.children[0].position.y > .1);
  assert.ok(Math.abs(scene.getObjectByName('Trash lid').rotation.x) > .1);
  room.restoreState(undefined);
  assert.equal(flow.inside, 0);
  assert.equal(scene.getObjectByName('Tooth magic sparkle 0').visible, false);
  assert.equal(scene.getObjectByName('Trash lid').rotation.x, 0);
  assert.equal(brush.object.children[0].position.y, 0);
  assert.ok(until(() => flow.visits.some(v => v.state === 'exam')));
});

test('reduced-motion clinic still completes visits and removes floor stains automatically', () => {
  const { room, flow, until } = clinic(true);
  assert.ok(until(() => flow.completedCount > 0));
  const stain = room.residents.visits.spill.tapTarget;
  assert.ok(until(() => stain.object.visible, 90));
  assert.ok(until(() => !stain.object.visible, 15));
});
