import test from 'node:test';
import assert from 'node:assert/strict';
import { createIdleVariations, idleStyleIds, idleStyles } from '../core/humanoid/idle-variations.js';
import { seededRandom } from '../core/random.js';

function run(idle, seconds, busy = false) {
  const seen = [];
  for (let t = 0; t < seconds; t += .1) {
    idle.update(.1, { busy });
    if (idle.style && seen.at(-1) !== idle.style) seen.push(idle.style);
  }
  return seen;
}

test('every idle style samples finite offsets for known joints only', () => {
  assert.equal(idleStyleIds.length, 6);
  for (const id of idleStyleIds) for (const u of [0, .25, .5, .75, 1]) {
    idleStyles[id].sample((joint, x = 0, y = 0, z = 0) => {
      assert.match(joint, /^(head|neck|chest|spine|(left|right)(Shoulder|Elbow|Wrist|Hip|Knee|Ankle))$/);
      assert.ok([x, y, z].every(Number.isFinite));
    }, u, u * idleStyles[id].duration);
  }
});

test('gestures vary, never repeat back to back, and wait while busy', () => {
  const seen = run(createIdleVariations({ random: seededRandom(5) }), 300);
  assert.ok(new Set(seen).size >= 4);
  assert.ok(seen.every((id, i) => id !== seen[i - 1]));
  assert.deepEqual(run(createIdleVariations({ random: seededRandom(5) }), 300, true), []);
});

test('weight fades in and back to zero', () => {
  const idle = createIdleVariations({ random: seededRandom(1) });
  idle.start('stretch');
  assert.equal(idle.weight, 0);
  for (let i = 0; i < 20; i++) idle.update(.1);
  assert.equal(idle.weight, 1);
  assert.equal(idle.jobBlend(), 0);
  for (let i = 0; i < 40; i++) idle.update(.1);
  assert.equal(idle.style, null);
});
