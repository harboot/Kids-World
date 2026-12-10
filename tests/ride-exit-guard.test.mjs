import test from 'node:test';
import assert from 'node:assert/strict';
import { guardRideExit } from '../core/ride-exit-guard.js';

function fakeElement() {
  const map = {};
  return { addEventListener: (t, f) => { map[t] = f; }, fire: (t, e = {}) => map[t]?.(e) };
}

test('touch ghost click after a tap that started the ride does not close it', () => {
  const el = fakeElement(); let exits = 0;
  guardRideExit(el, () => exits++);
  el.fire('click', { detail: 1 }); // synthesized click, no pointerdown on the overlay
  assert.equal(exits, 0);
});

test('real tap or mouse click (pointerdown then click) still exits', () => {
  const el = fakeElement(); let exits = 0;
  guardRideExit(el, () => exits++);
  el.fire('pointerdown'); el.fire('click', { detail: 1 });
  assert.equal(exits, 1);
  el.fire('click', { detail: 1 }); // pressed flag consumed
  assert.equal(exits, 1);
});

test('keyboard activation (detail 0) exits; cancelled press does not arm', () => {
  const el = fakeElement(); let exits = 0;
  guardRideExit(el, () => exits++);
  el.fire('click', { detail: 0 });
  assert.equal(exits, 1);
  el.fire('pointerdown'); el.fire('pointercancel'); el.fire('click', { detail: 1 });
  assert.equal(exits, 1);
});

test('missing element is ignored', () => { assert.doesNotThrow(() => guardRideExit(null, () => {})); });
