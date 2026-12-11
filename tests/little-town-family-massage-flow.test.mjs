import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createMassageFlow } from '../areas/little-town/family-massage-flow.js';

test('customers come one by one, up to four inside, and each runs its own steps', () => {
  const flow = createMassageFlow({ random: () => 0, firstGap: [0, 0], maxInside: 2 });
  const seen = [];
  flow.subscribe(event => { if (['start', 'end', 'leave'].includes(event.type)) seen.push(`${event.type}:${event.step ?? ''}`); });
  flow.update(.1);
  assert.ok(flow.arrivalDue);
  const a = flow.arrive({ guest: 'a' }), b = flow.arrive({ guest: 'b' });
  assert.equal(flow.arrive({ guest: 'c' }), null, 'the room holds at most maxInside');
  for (const visit of [a, b]) { flow.atShelf(visit.id); assert.ok(flow.shoes(visit.id)); }
  flow.update(5);
  for (const visit of [a, b]) flow.seated(visit.id);
  // a: adult on a mat (towel tap, then the massage); b: child at the foot bath (stones tap, then the soak), at the same time.
  assert.ok(flow.call(a.id, 'mat') && flow.call(b.id, 'bath'));
  flow.placed(a.id); flow.placed(b.id);
  assert.equal(a.state, 'towel');
  assert.equal(b.state, 'stones');
  assert.ok(flow.tap(a.id, 'towel') && flow.tap(b.id, 'stones'));
  assert.equal(flow.tap(a.id, 'towel'), false);
  for (let i = 0; i < 5; i++) flow.update(3.5);
  assert.equal(a.state, 'rising');
  assert.equal(b.state, 'rising');
  for (const visit of [a, b]) { flow.risen(visit.id); assert.ok(flow.sip(visit.id)); }
  flow.update(10);
  assert.equal(a.state, 'leaving');
  assert.equal(seen.filter(entry => entry === 'end:tea').length, 2);
  flow.gone(a.id); flow.gone(b.id);
  assert.equal(flow.completedCount, 2);
});
