import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createMassageFlow } from '../areas/little-town/family-massage-flow.js';

test('a family is served one person at a time: shoes, bench, mat or foot bath, tea, leaving, no payment', () => {
  const flow = createMassageFlow({ random: () => 0, firstGap: [0, 0] });
  const seen = [];
  flow.subscribe(event => { if (['start', 'end', 'done'].includes(event.type)) seen.push(`${event.type}:${event.step ?? ''}`); });
  flow.update(.1);
  assert.ok(flow.arrivalDue);
  const visit = flow.arrive({ family: [1, 2] });
  assert.equal(flow.arrive({ family: [] }), null, 'one family at a time');
  flow.atShelf(visit.id);
  assert.ok(flow.shoes(visit.id));
  flow.update(5);
  flow.seated(visit.id);
  // First person: an adult on a mat (towel tap, then the massage runs on its own).
  assert.ok(flow.call(visit.id, 'mat'));
  assert.equal(flow.call(visit.id, 'mat'), false, 'only one person at a time');
  flow.placed(visit.id);
  assert.equal(visit.state, 'towel');
  assert.ok(flow.tap(visit.id, 'towel'));
  assert.equal(flow.tap(visit.id, 'towel'), false);
  flow.update(3);
  assert.equal(visit.state, 'shoulder');
  for (let i = 0; i < 4; i++) flow.update(3.5);
  assert.equal(visit.state, 'rising');
  flow.risen(visit.id);
  assert.ok(flow.sip(visit.id));
  flow.update(10);
  assert.equal(visit.state, 'waiting', 'the next person is next');
  // Second person: a child at the foot bath.
  assert.ok(flow.call(visit.id, 'bath'));
  flow.placed(visit.id);
  assert.equal(visit.state, 'stones');
  assert.ok(flow.tap(visit.id, 'stones'));
  flow.update(3);
  assert.equal(visit.state, 'steam');
  flow.update(6);
  flow.risen(visit.id);
  assert.ok(flow.skipTea(visit.id));
  assert.equal(visit.state, 'finished');
  assert.ok(seen.includes('end:tea') && seen.filter(entry => entry.startsWith('done')).length === 2);
  flow.gone(visit.id);
  assert.equal(flow.completedCount, 1);
});
