import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from '../vendor/three.module.min.js';
import { createObjectQueue } from '../core/object-queue.js';
import { createAccessMap } from '../core/shop/access.js';
import { createLaundryScene } from '../areas/little-town/laundry-scene.js';
import { laundryLayout } from '../areas/little-town/laundry-layout.js';

const build = () => createLaundryScene({ THREE, scene: new THREE.Scene(), reducedMotion: () => true }, { arrange: true });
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

function laundry(reducedMotion = false) {
  const scene = new THREE.Scene();
  const room = createLaundryScene({ THREE, scene, reducedMotion: () => reducedMotion });
  const flow = room.residents.visits.flow;
  const target = id => room.tapTargets.find(t => t.id === id);
  const model = id => room.stations.find(s => s.id === id).model;
  const run = seconds => { for (let t = 0; t < seconds; t += .05) room.update(.05); };
  const until = (condition, seconds = 240) => {
    for (let t = 0; t < seconds; t += .05) { if (condition()) return true; room.update(.05); }
    return condition();
  };
  return { scene, room, flow, target, model, run, until };
}

test('normal Laundry completes all steps for eight customers without taps', () => {
  const { room, flow, until } = laundry();
  assert.deepEqual(room.objectQueue, []);
  assert.deepEqual(room.dragTargets, []);
  assert.equal(room.tapGuide, false);
  assert.ok(room.stations.every(s => s.object.visible));
  const steps = new Set(), washers = new Set(), dryers = new Set(), finished = [], aborted = [];
  flow.subscribe(e => {
    if (e.type === 'start') {
      steps.add(e.step);
      if (e.step === 'washing') washers.add(e.visit.washer);
      if (e.step === 'drying') dryers.add(e.visit.dryer);
    }
    if (e.type === 'gone') (e.visit.aborted ? aborted : finished).push(e.visit.id);
  });
  assert.ok(until(() => {
    assert.ok(flow.inside <= 4);
    for (const key of ['washer', 'dryer']) {
      const ids = flow.visits.map(v => v[key]).filter(Boolean);
      assert.equal(ids.length, new Set(ids).size);
    }
    assert.ok(flow.visits.filter(v => v.iron).length <= 1);
    return finished.length >= 8;
  }, 640), JSON.stringify({ finished, aborted, states: flow.visits.map(v => v.state) }));
  assert.deepEqual(aborted, []);
  assert.deepEqual([...steps].sort(), ['drying', 'ironing', 'washing']);
  assert.equal(washers.size, 2);
  assert.equal(dryers.size, 2);
});

test('Laundry taps remain cosmetic during service; animations and transfers reset safely', () => {
  const { room, flow, target, model, run, until } = laundry();
  assert.ok(until(() => flow.visits.some(v => v.state === 'washing')));
  const visit = flow.visits.find(v => v.state === 'washing');
  const drum = model(visit.washer).userData.drum;
  const before = flow.visits.map(v => [v.id, v.state, v.busy]);
  const stack = model('iron-table').userData.stack.children;
  const ys = stack.map(p => p.position.y);
  const lid = model('trash-bin').userData.lid;
  const rack = model('drying-rack').userData.hung[0];
  const drumBefore = drum.rotation.z;
  for (const id of [visit.washer, 'dryer-a', 'iron-table', 'trash-bin', 'drying-rack', 'basket-stack', 'soap-machine', 'detergent-shelf', 'laundry-cart', 'plant']) target(id).onTap();
  room.residents.visits.guestTargets[visit.guest.index].onTap();
  assert.deepEqual(flow.visits.map(v => [v.id, v.state, v.busy]), before);
  run(.5);
  assert.notEqual(drum.rotation.z, drumBefore);
  assert.ok(model(visit.washer).getObjectByName('Magic soap bubble 0').visible);
  assert.ok(model('dryer-a').getObjectByName('Dancing sock 0').visible);
  assert.ok(stack[3].position.y > ys[3]);
  assert.ok(lid.rotation.x < 0);
  assert.notEqual(rack.rotation.z, 0);
  room.restoreState(undefined);
  assert.equal(flow.inside, 0);
  assert.equal(drum.rotation.z, 0);
  assert.ok(!model('washer-a').getObjectByName('Magic soap bubble 0').visible);
  assert.ok(!model('washer-b').getObjectByName('Magic soap bubble 0').visible);
  assert.ok(!model('dryer-a').getObjectByName('Dancing sock 0').visible);
  assert.deepEqual(stack.map(p => p.position.y), ys);
  assert.equal(lid.rotation.x, 0);
  assert.equal(rack.rotation.z, 0);
  assert.ok(until(() => flow.visits.some(v => v.state === 'ironing')));
  const iron = model('iron-table').userData.iron;
  run(.3);
  assert.notEqual(iron.position.z, .05);
  room.restoreState(undefined);
  assert.equal(iron.position.z, .05);
});

test('reduced motion Laundry still completes full visits automatically', () => {
  const { flow, until } = laundry(true);
  let completed = 0;
  flow.subscribe(e => { if (e.type === 'gone' && !e.visit.aborted) completed++; });
  assert.ok(until(() => completed >= 2, 300));
});
