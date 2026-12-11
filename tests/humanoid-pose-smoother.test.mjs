import test from 'node:test';
import assert from 'node:assert/strict';
import { createPoseSmoother } from '../core/humanoid/pose-smoother.js';

test('pose smoother blends a sudden target change instead of jumping', () => {
  const smoother = createPoseSmoother({ rate: 10 });
  assert.equal(smoother.step(.016, { x: 0 }).x, 0);
  const first = smoother.step(.016, { x: 1 }).x;
  assert.ok(first > 0 && first < .5);
  for (let i = 0; i < 120; i++) smoother.step(.016, { x: 1 });
  assert.ok(Math.abs(smoother.step(.016, { x: 1 }).x - 1) < 1e-3);
  assert.equal(smoother.step(.016, { x: 0 }, true).x, 0);
});
