import test from 'node:test';
import assert from 'node:assert/strict';
import { createProductionLine } from '../core/shop/production.js';

const make = () => createProductionLine({ kinds: { burger: { slots: 3, seconds: 1 }, drink: { slots: 3, seconds: 0 } } });

test('requests fill the lowest free slot, become ready after their time and stop at the maximum', () => {
  const line = make(), events = [];
  line.subscribe(event => events.push(`${event.type}:${event.kind}:${event.slot}`));
  assert.deepEqual(line.request('burger'), { ok: true, slot: 0 });
  assert.deepEqual(line.states('burger'), ['making', 'empty', 'empty']);
  line.request('burger'); line.request('burger');
  assert.equal(line.isFull('burger'), true);
  assert.deepEqual(line.request('burger'), { ok: false, reason: 'full' });
  assert.equal(line.readyCount('burger'), 0);
  line.update(0.6);
  assert.equal(line.readyCount('burger'), 0);
  line.update(0.5);
  assert.deepEqual(line.states('burger'), ['ready', 'ready', 'ready']);
  assert.equal(events.filter(e => e.startsWith('ready')).length, 3);
  assert.deepEqual(line.request('unknown'), { ok: false, reason: 'unknown-kind' });
});

test('consume frees only ready slots and the next request reuses the gap', () => {
  const line = make();
  line.request('burger'); line.request('burger');
  assert.equal(line.consume('burger', 0), false, 'still being made');
  line.update(2);
  assert.equal(line.consume('burger', 0), true);
  assert.equal(line.consume('burger', 0), false);
  assert.equal(line.count('burger'), 1);
  assert.equal(line.request('burger').slot, 0);
  assert.equal(line.consume('drink', 9), false);
});

test('zero seconds makes an item ready at once and the lines are independent', () => {
  const line = make();
  line.request('drink');
  assert.deepEqual(line.states('drink'), ['ready', 'empty', 'empty']);
  assert.equal(line.count('burger'), 0);
});

test('state keeps ready items, drops unfinished ones and ignores stale data', () => {
  const line = make();
  line.request('burger'); line.request('burger'); line.update(2); line.request('burger'); line.request('drink');
  const saved = JSON.parse(JSON.stringify(line.captureState()));
  assert.deepEqual(saved, { burger: [0, 1], drink: [0] });
  const other = make();
  other.restoreState(saved);
  assert.deepEqual(other.states('burger'), ['ready', 'ready', 'empty']);
  other.restoreState({ burger: [7, 'x', -1], drink: 'bad' });
  assert.deepEqual(other.states('burger'), ['empty', 'empty', 'empty']);
  other.restoreState(null);
  assert.equal(other.count('drink'), 0);
});

test('invalid configuration is rejected', () => {
  assert.throws(() => createProductionLine({}), TypeError);
  assert.throws(() => createProductionLine({ kinds: { a: { slots: 0 } } }), TypeError);
  assert.throws(() => createProductionLine({ kinds: { a: { slots: 2, seconds: -1 } } }), TypeError);
});
