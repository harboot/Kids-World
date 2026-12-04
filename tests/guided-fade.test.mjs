import test from 'node:test';
import assert from 'node:assert/strict';
import { createFadeTransition } from '../core/cinematic.js';

test('guided fade switches exactly once at full black and unlocks after fade in', () => {
  let opacity = 0, switches = 0;
  const fade = createFadeTransition({ setOpacity: value => { opacity = value; } });
  assert.equal(fade.start(() => { assert.equal(opacity, 1); switches++; }), true);
  assert.equal(fade.start(() => { throw Error('duplicate switch'); }), false);
  fade.update(.125);
  assert.equal(opacity, .5);
  assert.equal(switches, 0);
  fade.update(.125);
  assert.equal(opacity, 1);
  assert.equal(switches, 1);
  fade.update(.175);
  assert.equal(opacity, .5);
  fade.update(.175);
  assert.equal(opacity, 0);
  assert.equal(fade.active, false);
  assert.equal(switches, 1);
});

test('cancel clears fade and prevents delayed viewpoint changes', () => {
  let opacity = 0, switches = 0;
  const fade = createFadeTransition({ setOpacity: value => { opacity = value; } });
  fade.start(() => switches++);
  fade.update(.1);
  fade.cancel();
  fade.update(1);
  assert.equal(opacity, 0);
  assert.equal(switches, 0);
  assert.equal(fade.active, false);
  assert.equal(fade.start(() => switches++), true);
  fade.update(1);
  assert.equal(opacity, 1);
  fade.cancel();
  assert.equal(opacity, 0);
  assert.equal(switches, 1);
});
