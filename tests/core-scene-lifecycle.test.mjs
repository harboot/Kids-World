import test from 'node:test';
import assert from 'node:assert/strict';
import { createAmbientCue, composeLifecycle } from '../core/scene-lifecycle.js';

test('ambient cue waits, cycles through cues and repeats at the interval', () => {
  const played = [];
  const cue = createAmbientCue({ cues: ['birds', 'breeze'], play: k => played.push(k) });
  assert.equal(cue.update(7.9), false);
  assert.equal(cue.update(.1), true);
  assert.equal(cue.update(8.9), false);
  cue.update(.1);
  cue.update(9);
  assert.deepEqual(played, ['birds', 'breeze', 'birds']);
});

test('function cues run directly and state round-trips with legacy keys', () => {
  let n = 0;
  const cue = createAmbientCue({ first: 2, interval: 3, cues: [() => n++] });
  cue.update(2);
  const state = cue.captureState();
  assert.deepEqual(state, { ambientWait: 3, ambientIndex: 1 });
  cue.update(3);
  cue.restoreState(state);
  assert.deepEqual(cue.captureState(), state);
  cue.restoreState(undefined);
  assert.deepEqual(cue.captureState(), { ambientWait: 2, ambientIndex: 0 });
  cue.update(1);
  cue.reset();
  assert.deepEqual(cue.captureState(), { ambientWait: 2, ambientIndex: 0 });
});

test('composeLifecycle applies modules in order and skips missing hooks', () => {
  const log = [];
  const mod = name => ({ reset: () => log.push('reset ' + name), captureState: () => ({ name }), restoreState: s => log.push(name + ':' + JSON.stringify(s)) });
  const life = composeLifecycle({ a: mod('a'), b: mod('b'), c: { reset: () => log.push('reset c') } });
  life.reset();
  assert.deepEqual(life.captureState(), { a: { name: 'a' }, b: { name: 'b' } });
  life.restoreState({ a: 1 });
  assert.deepEqual(log, ['reset a', 'reset b', 'reset c', 'a:1', 'b:undefined']);
  assert.doesNotThrow(() => life.restoreState(undefined));
});
