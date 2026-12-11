import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createMassageFlow } from '../areas/little-town/family-massage-flow.js';

test('a family visit runs shoes, bench, mats, the steps, rising, tea and leaving with no payment', () => {
  const flow = createMassageFlow({ random: () => 0, firstGap: [0, 0] });
  const seen = [];
  flow.subscribe(event => { if (event.type === 'start' || event.type === 'end') seen.push(`${event.type}:${event.step}`); });
  flow.update(.1);
  assert.ok(flow.arrivalDue);
  const visit = flow.arrive({ family: [] });
  assert.equal(flow.arrive({ family: [] }), null, 'one family at a time');
  flow.atShelf(visit.id);
  assert.ok(flow.shoes(visit.id));
  flow.update(5);
  assert.equal(visit.state, 'to-bench');
  flow.seated(visit.id);
  assert.ok(flow.call(visit.id, { towel: true, steam: false, stones: true }));
  flow.placed(visit.id);
  for (const step of ['towel', 'shoulder', 'back', 'feet', 'stones']) {
    assert.equal(visit.state, step);
    assert.ok(flow.tap(visit.id, step));
    assert.equal(flow.tap(visit.id, step), false, 'a running step ignores a second tap');
    flow.update(10);
  }
  assert.equal(visit.state, 'rising');
  flow.risen(visit.id);
  assert.ok(flow.tap(visit.id, 'tea'));
  flow.update(10);
  assert.equal(visit.state, 'leaving');
  assert.ok(seen.includes('end:tea'));
  flow.gone(visit.id);
  assert.equal(flow.completedCount, 1);
});
