import test from 'node:test';
import assert from 'node:assert/strict';
import { createAccessMap, distanceToShape, extents, pickInteractionSide } from '../core/shop/access.js';

const room = { minX: -4, maxX: 4, minZ: -2, maxZ: 2 };
const map = (obstacles, over = {}) => createAccessMap({
  bounds: room, cell: .2, actorRadius: .25, doors: [{ x: -3.6, z: 1.2 }],
  targets: [{ id: 'table', sides: [{ x: 0, z: -.9 }, { x: 0, z: .9 }] }], obstacles: () => obstacles, ...over,
});
const table = { id: 'table', x: 0, z: 0, halfX: .8, halfZ: .4 };

test('distance and extents handle circles and rotated rectangles', () => {
  assert.equal(distanceToShape({ x: 0, z: 0, radius: 1 }, 3, 0), 2);
  assert.ok(distanceToShape({ x: 0, z: 0, radius: 1 }, 0, 0) < 0);
  assert.ok(Math.abs(distanceToShape({ x: 0, z: 0, halfX: 1, halfZ: .5 }, 2, 0) - 1) < 1e-9);
  const turned = { x: 0, z: 0, halfX: 1, halfZ: .5, angle: Math.PI / 2 };
  assert.ok(Math.abs(distanceToShape(turned, 0, 2) - 1) < 1e-9);
  assert.ok(Math.abs(extents(turned).x - .5) < 1e-9 && Math.abs(extents(turned).z - 1) < 1e-9);
});

test('interaction side prefers priority then distance and falls back when blocked', () => {
  const sides = [{ id: 'front', x: 0, z: 1 }, { id: 'back', x: 0, z: -1 }, { id: 'left', x: -1, z: 0, priority: 1 }];
  assert.equal(pickInteractionSide(sides, { from: { x: 0, z: 3 } }).side.id, 'front');
  assert.equal(pickInteractionSide(sides, { from: { x: 0, z: -3 } }).side.id, 'back');
  const blocked = pickInteractionSide(sides, { from: { x: 0, z: 3 }, isBlocked: s => s.id === 'front' });
  assert.equal(blocked.side.id, 'back');
  assert.deepEqual(blocked.tried.map(s => s.id), ['front']);
  const reach = pickInteractionSide(sides, { isBlocked: s => s.id === 'front', reachable: s => s.id !== 'back' });
  assert.equal(reach.side.id, 'left');
  const none = pickInteractionSide(sides, { isBlocked: () => true });
  assert.equal(none.side, null);
  assert.equal(none.tried.length, 3);
  assert.equal(pickInteractionSide([], {}).side, null);
});

test('access map reaches both sides of an open table', () => {
  const a = map([table]).analyze();
  assert.equal(a.doorOpen, true);
  assert.equal(a.reached(0, .9), true);
  assert.equal(a.reached(0, -.9), true);
  assert.equal(a.reached(0, 0), false, 'inside furniture');
  assert.equal(a.passable(5, 0), false, 'outside the room');
});

test('a wall of furniture closes the far side but keeps the near one', () => {
  const wall = { id: 'shelf', x: 0, z: 0, halfX: 4, halfZ: .3 };
  const a = map([wall]).analyze();
  assert.equal(a.reached(0, 1), true);
  assert.equal(a.reached(0, -1), false);
  const blocked = map([wall]).blockedTargets();
  assert.deepEqual(blocked.blocked, [], 'target table is absent so its sides are not blocked individually');
});

test('placement check rejects moves that cut off the last access to a target', () => {
  const m = map([table, { id: 'screen', x: 2, z: 1.5, halfX: .3, halfZ: .3 }]);
  assert.equal(m.check({ id: 'chair', shape: { x: 2, z: 0, radius: .3 } }).valid, true);
  // Wall off the near side of the table; the far side is still reachable around the end.
  assert.equal(m.check({ id: 'shelf', shape: { x: 0, z: .9, halfX: .9, halfZ: .2 } }).valid, true);
  // Close both sides: two long shelves leave no free side.
  const closed = map([table, { id: 'shelf-a', x: 0, z: .9, halfX: 1.5, halfZ: .25 }]);
  const result = closed.check({ id: 'shelf-b', shape: { x: 0, z: -.9, halfX: 1.5, halfZ: .25 } });
  assert.deepEqual(result, { valid: false, reason: 'target', ids: ['table'] });
  // Moving the same shelf away is fine.
  assert.equal(closed.check({ id: 'shelf-a', shape: null }).valid, true);
});

test('placement check rejects blocking the door and leaving the room', () => {
  const m = map([table]);
  const door = m.check({ id: 'plant', shape: { x: -3.6, z: 1.2, radius: .4 } });
  assert.deepEqual(door, { valid: false, reason: 'door', ids: [] });
  assert.equal(m.check({ id: 'plant', shape: { x: 3.9, z: 0, radius: .4 } }).reason, 'bounds');
  assert.equal(m.check({ id: 'wide', shape: { x: 3, z: 0, halfX: 1.5, halfZ: .2, angle: 0 } }).reason, 'bounds');
  assert.equal(m.check({ id: 'wide', shape: { x: 3, z: 0, halfX: 1.5, halfZ: .2, angle: Math.PI / 2 } }).valid, true, 'rotated it fits');
});

test('rotating furniture is checked with its rotated footprint', () => {
  const doorway = map([], { targets: [] });
  assert.equal(doorway.check({ id: 'bar', shape: { x: -3.6, z: -.6, halfX: .1, halfZ: 1.0 } }).valid, true);
  const m = map([{ id: 'a', x: -3.2, z: 0, halfX: .1, halfZ: 2 }], { targets: [] });
  assert.equal(m.check({ id: 'a', shape: { x: -3.2, z: 0, halfX: 2, halfZ: .1, angle: 0 } }).reason, 'bounds');
});

test('an already broken layout can be repaired and does not lock moves', () => {
  const bad = map([table, { id: 'a', x: 0, z: .9, halfX: 1.5, halfZ: .25 }, { id: 'b', x: 0, z: -.9, halfX: 1.5, halfZ: .25 }]);
  assert.equal(bad.blockedTargets().blocked.length, 1);
  assert.equal(bad.check({ id: 'a', shape: { x: 0, z: 1.5, halfX: 1.5, halfZ: .25 } }).valid, true);
  assert.equal(bad.check({ id: 'extra', shape: { x: 3, z: 1.5, radius: .2 } }).valid, true);
});

test('closed door is reported', () => {
  const m = map([{ id: 'x', x: -3.6, z: 1.2, radius: 1 }]);
  assert.equal(m.analyze().doorOpen, false);
  assert.equal(m.blockedTargets().blocked.length, 1);
});

test('invalid access setups throw', () => {
  assert.throws(() => createAccessMap({ bounds: { minX: 1, maxX: 0, minZ: 0, maxZ: 1 }, doors: [{ x: 0, z: 0 }] }), TypeError);
  assert.throws(() => createAccessMap({ bounds: room, doors: [] }), /door/);
  assert.throws(() => createAccessMap({ bounds: room, cell: 0, doors: [{ x: 0, z: 0 }] }), TypeError);
  assert.throws(() => createAccessMap({ bounds: { minX: 0, maxX: 1000, minZ: 0, maxZ: 1000 }, doors: [{ x: 0, z: 0 }] }), RangeError);
});

test('route finds a walkable path through a gap, picks the nearest goal and refuses blocked goals', () => {
  const map = createAccessMap({
    bounds: { minX: -4, maxX: 4, minZ: -3, maxZ: 3 }, cell: .1, actorRadius: .26, doors: [{ x: -3.5, z: 0 }],
    // A wall at x = 0 with a gap only 0.6 wide at z in [-0.3, 0.3].
    obstacles: () => [{ id: 'upper', x: 0, z: 1.8, halfX: .1, halfZ: 1.5 }, { id: 'lower', x: 0, z: -1.8, halfX: .1, halfZ: 1.5 }],
  }).analyze();
  const route = map.route({ x: -3.5, z: 0 }, [{ x: 3, z: 2 }, { x: 3, z: -.2 }]);
  assert.ok(route, 'a path exists through the 0.6 gap');
  assert.equal(route.index, 1, 'the nearer goal wins');
  assert.deepEqual(route.points.at(-1), { x: 3, z: -.2 });
  const line = [{ x: -3.5, z: 0 }, ...route.points];
  const crossing = line.slice(1).map((b, i) => [line[i], b]).find(([a, b]) => a.x < 0 && b.x >= 0);
  const z = crossing[0].z + (crossing[1].z - crossing[0].z) * (0 - crossing[0].x) / (crossing[1].x - crossing[0].x);
  assert.ok(Math.abs(z) < .35, 'passes through the gap, z=' + z);
  assert.equal(map.route({ x: -3.5, z: 0 }, [{ x: 0, z: 1.8 }]), null, 'inside an obstacle');
  const closed = createAccessMap({
    bounds: { minX: -4, maxX: 4, minZ: -3, maxZ: 3 }, cell: .1, actorRadius: .26, doors: [{ x: -3.5, z: 0 }],
    obstacles: () => [{ id: 'full', x: 0, z: 0, halfX: .1, halfZ: 3 }],
  }).analyze();
  assert.equal(closed.route({ x: -3.5, z: 0 }, [{ x: 3, z: 0 }]), null);
});
