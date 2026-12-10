import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createClinicFlow } from '../areas/little-town/happy-teeth-flow.js';

test('a check-up goes bench, chair, exam, brush, mirror, sticker, lower, leave in order', () => {
  const flow = createClinicFlow({ chairs: ['a', 'b'], random: () => 0 });
  const visit = flow.arrive({ patient: 'p' });
  assert.ok(flow.seated(visit.id));
  assert.equal(flow.call(visit.id, 'a'), true);
  assert.equal(flow.startExam('a'), false);          // not in the chair yet
  assert.ok(flow.inChair(visit.id));
  assert.ok(flow.startExam('a'));
  assert.equal(flow.scrub('a', 1), false);            // the exam comes first
  flow.update(5);
  assert.equal(visit.state, 'brush');
  assert.equal(flow.canMirror(visit.id), false);
  flow.scrub('a', 0.6); flow.scrub('a', 0.6);
  assert.equal(visit.state, 'mirror');
  assert.equal(flow.canStick(visit.id), false);
  assert.ok(flow.showMirror(visit.id));
  flow.update(3);
  assert.ok(flow.stick(visit.id, 'star'));
  flow.update(2);
  assert.equal(visit.state, 'lowering');
  assert.ok(flow.leave(visit.id));
  assert.ok(flow.gone(visit.id));
  assert.equal(flow.completedCount, 1);
});

test('capacity counts a parent too and a taken chair is refused', () => {
  const flow = createClinicFlow({ chairs: ['a'], maxInside: 3, random: () => 0 });
  const pair = flow.arrive({ patient: 'c', escort: 'p' });
  assert.equal(flow.freeSlots, 1);
  assert.equal(flow.arrive({ patient: 'x', escort: 'y' }), null);
  const other = flow.arrive({ patient: 'z' });
  flow.seated(pair.id); flow.seated(other.id);
  assert.ok(flow.call(pair.id, 'a'));
  assert.equal(flow.call(other.id, 'a'), false);
});
