import test from 'node:test';
import assert from 'node:assert/strict';
import { createShopAudio } from '../core/shop/shop-audio.js';

const make = (extra = {}) => {
  const plays = []; let t = 0;
  const audio = createShopAudio({ playCue: notes => (plays.push(notes), true), now: () => t, sounds: { door: [[84, { duration: 1, level: .05 }]], hum: [[40, { duration: 5, level: .05 }]], hum2: [[41, { duration: 5, level: .05 }]] }, maxVoices: 2, ...extra });
  return { audio, plays, tick: s => { t += s; } };
};

test('the same cue is not repeated too fast and the voice cap leaves room for priority cues', () => {
  const { audio, plays, tick } = make();
  assert.equal(audio.play('hum'), true);
  assert.equal(audio.play('hum'), false);
  tick(.5);
  assert.equal(audio.play('hum2'), true);
  tick(.5);
  assert.equal(audio.play('pop'), false);   // two long voices are still sounding
  assert.equal(audio.play('door'), true);   // priority cues always play
  assert.equal(audio.play('nothing'), false);
  assert.equal(plays.length, 3);
});

test('photo mode plays no effects and the CCTV views skip bubble pops', () => {
  let photo = true, ride = false;
  const { audio } = make({ isPhoto: () => photo, isRide: () => ride });
  assert.equal(audio.play('door'), false);
  photo = false; ride = true;
  assert.equal(audio.play('bubble'), false);
  assert.equal(audio.play('door'), true);
});
