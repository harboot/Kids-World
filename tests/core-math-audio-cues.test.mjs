import test from 'node:test';
import assert from 'node:assert/strict';
import { clamp, lerp, smooth } from '../core/math.js';
import { note, noise, tone, bell, playSpatialCue, createCuePlayer } from '../core/audio-cues.js';
import { lerp as animationLerp } from '../core/object-animation.js';

test('clamp defaults to the unit interval and accepts explicit bounds', () => {
  assert.equal(clamp(-1), 0);
  assert.equal(clamp(2), 1);
  assert.equal(clamp(.25), .25);
  assert.equal(clamp(5, -1, 3), 3);
  assert.equal(clamp(-5, -1, 3), -1);
});

test('lerp and smooth behave as shared easing helpers', () => {
  assert.equal(lerp(2, 6, .5), 4);
  assert.equal(animationLerp, lerp);
  assert.equal(smooth(-3), 0);
  assert.equal(smooth(4), 1);
  assert.equal(smooth(.5), .5);
});

test('cue builders produce the CORE audio note format', () => {
  assert.deepEqual(note(60, .2, .1, .3, { wave: 'sine' }), [60, { duration: .2, level: .1, wave: 'sine' }, .3]);
  assert.deepEqual(noise(70, 60, .3, .05), [70, { duration: .3, level: .05, wave: 'noise', endPitch: 60, q: 1, attack: .025 }, 0]);
  assert.deepEqual(tone(40, 37, .5, .1, .2), [40, { duration: .5, level: .1, wave: 'triangle', endPitch: 37, attack: .035 }, .2]);
  const chime = bell([72, 76], .05);
  assert.equal(chime.length, 2);
  assert.equal(chime[1][2], .12);
  assert.equal(chime[1][1].wave, 'sine');
});

test('spatial cues use the source position and honour requireSource', () => {
  const calls = [];
  const playCue = (notes, spatial) => { calls.push(spatial); return true; };
  const notes = [note(60, .1, .1)];
  const source = { position: { x: 1, y: 2, z: 3 } };
  assert.equal(playSpatialCue(playCue, notes, source, { range: 30, near: 5, floorTolerance: 14, eyeOffset: .4 }), true);
  assert.deepEqual(calls[0], { x: 1, z: 3, eyeY: 2.4, range: 30, near: 5, floorTolerance: 14 });
  assert.equal(playSpatialCue(playCue, notes, { x: 0, y: 0, z: 0 }), true);
  assert.equal(calls[1].eyeY, .5);
  assert.equal(playSpatialCue(playCue, notes, null), true);
  assert.equal(calls[2], undefined);
  assert.equal(playSpatialCue(playCue, notes, null, { requireSource: true }), false);
  assert.equal(playSpatialCue(playCue, undefined, source), false);
  assert.equal(playSpatialCue(undefined, notes, source), false);
});

test('createCuePlayer looks up cues by key', () => {
  const play = createCuePlayer({ pop: [note(60, .1, .1)] });
  let played = 0;
  assert.equal(play(() => { played++; return true; }, 'pop'), true);
  assert.equal(played, 1);
  assert.equal(play(() => true, 'missing'), false);
});
