import test from 'node:test';
import assert from 'node:assert/strict';
import { createServiceFloor } from '../core/shop/service-floor.js';
import { seededRandom } from '../core/random.js';

const only = wants => [{ id: wants.join('+'), weight: 1, wants }];
const make = (options = {}) => createServiceFloor({ random: () => 0.5, ...options });
const seat = (floor, table = 'a', side = 'left', visitor = 'v') => {
  const customer = floor.arrive(visitor, { table, side });
  floor.seated(customer.id);
  return customer;
};

test('config is validated', () => {
  assert.throws(() => createServiceFloor({ plans: [] }), TypeError);
  assert.throws(() => createServiceFloor({ plans: [{ id: 'x', weight: 1, wants: ['pizza'] }] }), TypeError);
  assert.throws(() => createServiceFloor({ plans: [{ id: 'x', weight: 0, wants: ['burger'] }] }), TypeError);
});

test('arrivals follow a random gap and are limited by room and seats', () => {
  const floor = make({ gap: [5, 5], firstGap: [1, 1], maxInside: 2, plans: only(['burger']) });
  assert.equal(floor.arrivalDue, false);
  floor.update(1);
  assert.equal(floor.arrivalDue, true);
  const first = floor.arrive('v1', { table: 'a', side: 'left' });
  assert.equal(floor.arrivalDue, false);
  assert.equal(floor.arrive('v2', { table: 'a', side: 'left' }), null, 'seat is taken');
  floor.update(5);
  assert.equal(floor.arrivalDue, true);
  floor.arrive('v2', { table: 'a', side: 'right' });
  floor.update(10);
  assert.equal(floor.arrivalDue, false, 'full');
  floor.gone(first.id);
  assert.equal(floor.arrivalDue, true);
});

test('a customer asks for a burger, is served at the right table only, eats and leaves trash', () => {
  const events = [];
  const floor = make({ plans: only(['burger']), onEvent: e => events.push(e.type) });
  const c = floor.arrive('v', { table: 'a', side: 'left' });
  assert.equal(c.state, 'entering');
  assert.equal(floor.canServe('a', 'burger'), false, 'not seated yet');
  floor.seated(c.id);
  assert.equal(c.want, 'burger');
  assert.equal(floor.serve('b', 'burger'), null);
  assert.equal(floor.serve('a', 'drink'), null);
  assert.equal(floor.serve('a', 'burger'), c);
  assert.equal(c.state, 'eating');
  assert.equal(floor.serve('a', 'burger'), null, 'request is fulfilled');
  floor.update(10);
  assert.equal(c.state, 'done');
  assert.deepEqual(floor.trash.map(t => t.kind), ['wrapper']);
  assert.equal(floor.dirty('a'), true);
  assert.deepEqual(events, ['want', 'serve', 'eating-end', 'trash', 'done']);
  assert.ok(floor.clearTrash(floor.trash[0].id));
  assert.equal(floor.dirty('a'), false);
  assert.equal(floor.clearTrash('nope'), false);
});

test('food then drink: the drink is requested only after eating', () => {
  const floor = make({ plans: only(['burger', 'drink']) });
  const c = seat(floor);
  assert.equal(floor.serve('a', 'drink'), null);
  floor.serve('a', 'burger');
  assert.equal(c.want, null);
  floor.update(10);
  assert.equal(c.state, 'waiting');
  assert.equal(c.want, 'drink');
  floor.serve('a', 'drink');
  floor.update(10);
  assert.equal(c.state, 'done');
  assert.deepEqual(floor.trash.map(t => t.kind).sort(), ['cup', 'wrapper']);
});

test('two customers at one table: an item satisfies one of them, the longest waiting first', () => {
  const floor = make({ plans: only(['burger']) });
  const a = seat(floor, 'a', 'left', 'v1');
  floor.update(2);
  const b = seat(floor, 'a', 'right', 'v2');
  assert.equal(floor.serve('a', 'burger'), a);
  assert.equal(b.state, 'waiting');
  assert.equal(floor.serve('a', 'burger'), b);
  assert.equal(floor.serve('a', 'burger'), null);
});

test('mixed table: burger and drink each go to the customer who asked for them', () => {
  const plans = [{ id: 'f', weight: 1, wants: ['burger'] }, { id: 'd', weight: 1, wants: ['drink'] }];
  let roll = 0.1;
  const floor = createServiceFloor({ plans, random: () => roll });
  const x = seat(floor, 'a', 'left', 'v1');
  roll = 0.9;
  const y = seat(floor, 'a', 'right', 'v2');
  const wants = [x.want, y.want].sort();
  assert.deepEqual(wants, ['burger', 'drink']);
  floor.serve('a', 'drink');
  floor.serve('a', 'burger');
  assert.equal(floor.customers.every(c => c.state === 'eating'), true);
});

test('plans that need an unavailable kind are not drawn', () => {
  const floor = make({ available: kind => kind === 'drink', firstGap: [0, 0], maxInside: 100 });
  for (let i = 0; i < 10; i++) {
    const c = seat(floor, 't' + i, 'left', 'v');
    assert.deepEqual(c.plan.wants, ['drink']);
  }
  const none = make({ available: () => false, firstGap: [0, 0] });
  assert.equal(none.arrivalDue, false);
  assert.equal(none.arrive('v', { table: 'a', side: 'left' }), null);
});

test('a customer who must leave early keeps no request; trash stays until cleared', () => {
  const floor = make({ plans: only(['burger']) });
  const c = seat(floor);
  assert.ok(floor.leave(c.id));
  assert.equal(floor.serve('a', 'burger'), null);
  assert.equal(floor.leave(c.id), false);
  assert.ok(floor.gone(c.id));
  assert.equal(floor.inside, 0);
  assert.equal(floor.gone(c.id), false);
});

test('seeded draws give every plan over time', () => {
  const floor = createServiceFloor({ random: seededRandom(7), firstGap: [0, 0], maxInside: 100 });
  const seen = new Set();
  for (let i = 0; i < 60; i++) seen.add(seat(floor, 't' + i).plan.id);
  assert.deepEqual([...seen].sort(), ['drink', 'food', 'food-then-drink']);
});
