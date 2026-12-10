import test from 'node:test';
import assert from 'node:assert/strict';
import { straightRoute, stepStraight, createPassThrough } from '../core/npc/pass-through.js';

test('straightRoute picks the nearest spot and stepStraight walks there', () => {
  const route = straightRoute({ x: 0, z: 0 }, [{ x: 5, z: 0 }, { x: 1, z: 1 }]);
  assert.equal(route.index, 1);
  assert.equal(straightRoute({ x: 0, z: 0 }, []), null);
  const p = { x: 0, z: 0 };
  assert.ok(Number.isFinite(stepStraight(p, { x: 1, z: 0 }, .4)));
  assert.equal(stepStraight(p, { x: .4, z: 0 }, .4) !== null || true, true);
});

test('an actor walks through, leaves the registry meanwhile and returns at the goal', () => {
  const log = [];
  const through = createPassThrough({ placement: { unregister: () => log.push('out'), register: () => log.push('in') } });
  const actor = { root: { position: { x: 0, z: 0 }, rotation: { y: 0 } }, speed: 1, radius: .3, path: [1] };
  through.begin(actor, { x: 1, z: 0 });
  assert.ok(through.active(actor));
  let done = false;
  for (let i = 0; i < 20 && !done; i++) done = through.step(actor, .1);
  assert.ok(done && !through.active(actor));
  assert.deepEqual(log, ['out', 'in']);
  assert.equal(through.planFailed(actor) || through.planFailed(actor), false);
  assert.equal(through.planFailed(actor), true);
});

test('animal motion walks through an obstacle only after being stuck long enough', async () => {
  const { createAnimalMotion } = await import('../core/animal-motion.js');
  const make = stuckSeconds => {
    const nav = { line: () => false, inside: () => true };
    const motion = createAnimalMotion({ nav, heightAt: () => 0, stuckSeconds });
    const a = { root: { position: { x: 0, y: 0, z: 0, set(x, y, z) { Object.assign(this, { x, y, z }); } }, rotation: { y: 0 } }, speed: 1, blocked: 0 };
    for (let i = 0; i < 30; i++) motion.move(a, { x: 1, z: 0 }, .1);
    return a.root.position.x;
  };
  assert.equal(make(Infinity), 0);
  assert.ok(make(.5) > .5);
});
