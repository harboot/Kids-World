import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createLaundryFlow } from '../areas/little-town/laundry-flow.js';

const machines = { washers: ['washer-a'], dryers: ['dryer-a'], iron: true, seats: 2 };
const seconds = { load: 1, washing: 1, drying: 1, ironing: 1, show: 1 };
const make = () => { const flow = createLaundryFlow({ seconds, random: () => 0, firstGap: [0, 0] }); flow.setMachines(machines); return flow; };
const run = (flow, time) => { for (let i = 0; i < time * 10; i++) flow.update(.1); };

test('one customer goes washer, dryer, iron table and leaves', () => {
  const flow = make();
  const visit = flow.arrive({ guest: {} });
  assert.equal(visit.washer, null);
  flow.arrived(visit.id);
  assert.equal(visit.state, 'queue');                  // everybody sits down first
  assert.equal(flow.tapMachine('washer-a'), false);   // clothes are not in yet
  assert.ok(flow.tapCustomer(visit.id));
  assert.equal(visit.state, 'to-washer');
  flow.arrived(visit.id);
  assert.equal(visit.state, 'loading');
  run(flow, 1.2);
  assert.equal(visit.state, 'wash-ready');
  assert.ok(flow.tapMachine('washer-a'));
  run(flow, 1.2);
  assert.equal(visit.state, 'to-dryer');
  flow.arrived(visit.id);
  assert.ok(flow.tapMachine('dryer-a'));
  run(flow, 1.2);
  assert.equal(visit.state, 'to-iron');
  flow.arrived(visit.id);
  assert.ok(flow.tapMachine('iron-table'));
  run(flow, 1.2);
  assert.equal(visit.state, 'show');
  run(flow, 1.2);
  assert.equal(visit.state, 'leaving');
  assert.ok(flow.gone(visit.id));
  assert.equal(flow.completedCount, 1);
});

test('a seated customer cannot go while the washer is taken', () => {
  const flow = make();
  const first = flow.arrive({ guest: {} }), second = flow.arrive({ guest: {} });
  flow.arrived(first.id); flow.arrived(second.id);
  assert.ok(flow.tapCustomer(first.id));
  assert.equal(flow.tapCustomer(second.id), false);
  flow.arrived(first.id);
  run(flow, 1.2);
  flow.tapMachine('washer-a');
  run(flow, 1.2);                        // the clothes leave the washer
  assert.ok(flow.tapCustomer(second.id));
  assert.equal(second.washer, 'washer-a');
});

test('no more than four customers inside', () => {
  const flow = createLaundryFlow({ random: () => 0 });
  flow.setMachines({ washers: ['a', 'b', 'c', 'd', 'e'], dryers: [], iron: false, seats: 9 });
  for (let i = 0; i < 6; i++) flow.arrive({ guest: {} });
  assert.equal(flow.inside, 4);
});
