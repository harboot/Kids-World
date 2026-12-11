import test from 'node:test';
import assert from 'node:assert/strict';
import { createShopVisit, VISIT_PHASES } from '../core/shop/visit.js';
import { createHandGuide } from '../core/hand-guide.js';
import { composeLifecycle } from '../core/scene-lifecycle.js';

const burger = () => ({
  required: ['grill', 'counter'],
  defaults: {
    phases: {
      arrive: [{ id: 'walk-in', action: 'auto' }],
      request: [{ id: 'order', action: 'tap', target: 'visitor' }],
      finish: [{ id: 'eat', action: 'auto' }],
      leave: [{ id: 'walk-out', action: 'auto' }],
      tidy: [{ id: 'wipe', action: 'tap', target: 'table' }],
    },
  },
  requests: [
    { id: 'plain', bubble: 'burger', phases: { serve: [{ id: 'cook', action: 'tap', target: 'cook' }, { id: 'carry', action: 'tap', target: 'waiter' }] } },
    { id: 'cheese', bubble: 'burger-cheese', phases: { serve: [
      { id: 'cook', action: 'tap', target: 'cook' },
      { id: 'cheese', action: 'drag', target: 'burger', item: 'cheese', bubble: 'cheese' },
      { id: 'bun', action: 'tap', target: 'cook' },
      { id: 'carry', action: 'tap', target: 'waiter' }] } },
  ],
});
const playPlain = v => {
  v.complete('walk-in'); v.input('tap', { target: 'visitor' });
  v.input('tap', { target: 'cook' }); v.input('tap', { target: 'waiter' });
  v.complete('eat'); v.complete('walk-out'); v.input('tap', { target: 'table' });
};
const ready = (config = burger()) => { const v = createShopVisit(config); v.setPlaced('grill'); v.setPlaced('counter'); return v; };

test('config is validated', () => {
  assert.throws(() => createShopVisit({ requests: [] }), TypeError);
  assert.throws(() => createShopVisit({ requests: [{ id: 'a', phases: {} }] }), /no steps/);
  assert.throws(() => createShopVisit({ requests: [{ id: 'a', phases: { dance: [] } }] }), /Unknown phase/);
  assert.throws(() => createShopVisit({ requests: [{ id: 'a', phases: { serve: [{ id: 'x', action: 'tap' }] } }] }), /needs a target/);
  assert.throws(() => createShopVisit({ requests: [{ id: 'a', phases: { serve: [{ id: 'x', action: 'choose', choices: ['a'], expect: 'b' }] } }] }), /unknown choice/);
  assert.throws(() => createShopVisit({ requests: [{ id: 'a', phases: { serve: [{ id: 'x', action: 'auto' }, { id: 'x', action: 'auto' }] } }] }), /Duplicate/);
  assert.throws(() => createShopVisit({ requests: [{ id: 'a', phases: { serve: [{ id: 'x', action: 'auto' }] } }, { id: 'a', phases: { serve: [{ id: 'y', action: 'auto' }] } }] }), /unique/);
});

test('OPEN needs every required piece and reports what is missing', () => {
  const v = createShopVisit(burger());
  assert.deepEqual(v.open(), { ok: false, missing: ['grill', 'counter'] });
  assert.deepEqual(v.nextAction(), { kind: 'place', id: 'grill' });
  v.setPlaced('grill');
  assert.deepEqual(v.open().missing, ['counter']);
  v.setPlaced('counter');
  assert.deepEqual(v.nextAction(), { kind: 'sign', to: 'open' });
  assert.equal(v.open().ok, true);
  assert.equal(v.isOpen, true);
  assert.equal(v.phase, 'arrive');
  assert.equal(v.canDecorate(), false);
});

test('a full visit runs through every phase in order and starts the next visitor', () => {
  const v = ready(); const events = [];
  v.subscribe(e => events.push(e));
  v.open();
  assert.equal(v.requestId, 'plain');
  assert.equal(v.bubble(), null);
  assert.equal(v.nextAction(), null, 'walking in is not a tap');
  assert.equal(v.input('tap', { target: 'visitor' }).reason, 'wrong-action');
  assert.equal(v.complete('walk-in').ok, true);
  assert.equal(v.phase, 'request');
  assert.equal(v.bubble(), 'burger');
  playPlain(v);
  const phases = events.filter(e => e.type === 'phase').map(e => e.phase);
  assert.deepEqual(phases.slice(0, 6), VISIT_PHASES);
  assert.equal(events.find(e => e.type === 'visit-complete').count, 1);
  assert.equal(v.visitCount, 1);
  assert.equal(v.requestId, 'cheese', 'next visitor arrives while open');
  assert.equal(v.phase, 'arrive');
});

test('wrong taps are ignored without penalty and nothing is timed', () => {
  const v = ready(); v.open(); v.complete('walk-in');
  const before = JSON.stringify(v.captureState());
  for (const r of [v.input('tap', { target: 'cook' }), v.input('drag', { target: 'visitor' }), v.complete('walk-in')]) assert.equal(r.ok, false);
  assert.equal(JSON.stringify(v.captureState()), before);
  assert.equal(v.phase, 'request');
  assert.equal(v.input('tap', { target: 'visitor' }).ok, true);
});

test('drag steps check the target and item, bubbles follow the step', () => {
  const v = ready(); v.open();
  playPlain(v);
  v.complete('walk-in'); v.input('tap', { target: 'visitor' });
  assert.equal(v.bubble(), 'burger-cheese');
  v.input('tap', { target: 'cook' });
  assert.equal(v.bubble(), 'cheese');
  assert.deepEqual(v.nextAction(), { kind: 'step', phase: 'serve', id: 'cheese', action: 'drag', target: 'burger', item: 'cheese' });
  assert.equal(v.input('drag', { target: 'burger', item: 'pickle' }).reason, 'wrong-item');
  assert.equal(v.input('drag', { target: 'plate', item: 'cheese' }).reason, 'wrong-target');
  assert.equal(v.input('drag', { target: 'burger', item: 'cheese' }).ok, true);
  assert.equal(v.bubble(), 'burger-cheese');
});

test('choose steps accept listed choices and remember the pick', () => {
  const v = ready({
    requests: [{ id: 'style', bubble: 'hair', phases: {
      arrive: [{ id: 'in', action: 'auto' }],
      serve: [{ id: 'pick', action: 'choose', choices: ['ribbon', 'clip'], expect: 'ribbon' }] } }],
  });
  v.open(); v.complete('in');
  assert.deepEqual(v.nextAction(), { kind: 'step', phase: 'serve', id: 'pick', action: 'choose', target: undefined, choice: 'ribbon' });
  assert.equal(v.input('choose', { choice: 'clip' }).reason, 'wrong-choice');
  assert.equal(v.input('choose', { choice: 'bow' }).reason, 'wrong-choice');
  assert.equal(v.input('choose', { choice: 'ribbon' }).ok, true);
  assert.equal(v.visitCount, 1);
});

test('closing lets the running visit finish, then allows decorating', () => {
  const v = ready(); const events = [];
  v.subscribe(e => events.push(e.type));
  v.open(); v.complete('walk-in');
  assert.deepEqual(v.close(), { ok: true, finishing: true });
  assert.equal(v.canDecorate(), false);
  v.input('tap', { target: 'visitor' }); v.input('tap', { target: 'cook' }); v.input('tap', { target: 'waiter' });
  v.complete('eat'); v.complete('walk-out'); v.input('tap', { target: 'table' });
  assert.equal(v.active, false);
  assert.equal(v.isOpen, false);
  assert.equal(v.canDecorate(), true);
  assert.ok(events.includes('closed'));
  assert.equal(v.close().finishing, false);
  assert.equal(v.open().ok, true, 'can reopen');
});

test('closing an idle shop is immediate and reopening during a finish cancels the close', () => {
  const v = ready(); v.open(); v.complete('walk-in');
  v.close(); v.open();
  assert.equal(v.closing, false);
  const idle = ready();
  idle.open(); idle.complete('walk-in');
  assert.equal(idle.close().finishing, true);
  const empty = createShopVisit({ required: [], requests: [{ id: 'a', phases: { serve: [{ id: 's', action: 'tap', target: 't' }] } }] });
  assert.equal(empty.open().ok, true);
  empty.input('tap', { target: 't' });
  assert.equal(empty.visitCount, 1);
});

test('state round-trips and bad state falls back to a closed shop', () => {
  const v = ready(); v.open(); v.complete('walk-in'); v.input('tap', { target: 'visitor' });
  const state = JSON.parse(JSON.stringify(v.captureState()));
  const w = createShopVisit(burger()); w.restoreState(state);
  assert.deepEqual(w.captureState(), state);
  assert.equal(w.input('tap', { target: 'cook' }).ok, true);
  const x = createShopVisit(burger());
  x.restoreState({ open: true, placed: ['grill'], visit: { request: 'gone', phase: 'serve', step: 9 } });
  assert.equal(x.isOpen, false);
  assert.equal(x.active, false);
  x.restoreState(undefined);
  assert.equal(x.isOpen, false);
  x.reset();
  assert.deepEqual(x.captureState(), { open: false, closing: false, order: 0, count: 0, placed: [], visit: null });
});

test('composes with the scene lifecycle and the hand guide', () => {
  const v = ready();
  const guide = createHandGuide({ source: () => v.nextAction() });
  const life = composeLifecycle({ visit: v, guide });
  assert.deepEqual(guide.update(0), { kind: 'sign', to: 'open' }, 'no idle delay');
  assert.deepEqual(guide.update(.1), { kind: 'sign', to: 'open' }, 'stays while valid');
  v.open(); v.complete('walk-in');
  guide.update(0);
  assert.equal(guide.hint.target, 'visitor');
  const saved = life.captureState();
  life.reset();
  assert.equal(v.isOpen, false);
  life.restoreState(saved);
  assert.equal(v.phase, 'request');
});

test('hand guide can be disabled and validates options', () => {
  let on = false;
  const guide = createHandGuide({ source: () => ({ kind: 'x' }), enabled: () => on });
  assert.equal(guide.update(5), null);
  on = true;
  assert.equal(guide.update(0).kind, 'x');
  guide.restoreState({ idle: 'bad' });
  assert.equal(guide.hint, null);
  assert.throws(() => createHandGuide({ delay: 1 }), TypeError);
  const t = { id: 'a' }, once = createHandGuide({ sources: () => [{ target: t }] });
  assert.equal(once.update(0).target, t);
  once.tapped(t);
  assert.equal(once.update(5), null, 'hidden once tapped, even while still valid');
});
