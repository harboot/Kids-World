import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createAnimationDistanceGate } from '../core/animation-distance.js';
const actor = {x:0,y:0,z:0};
const viewer = x => ({x,y:0,z:0});
test('near full rate, medium and far throttled, distant paused', () => {
  for (const [distance,min,max] of [[10,60,60],[40,14,16],[80,5,6],[130,0,0]]) {
    const gate = createAnimationDistanceGate();
    let count=0;
    for(let i=0;i<60;i++) count += Number(gate(1/60,viewer(distance),actor));
    assert.ok(count>=min && count<=max, String(count));
  }
});
test('returns immediately when near again, force and missing viewer fail open', () => {
  const gate=createAnimationDistanceGate();
  assert.equal(gate(.016,viewer(130),actor),false);
  assert.equal(gate(.016,viewer(130),actor,true),true);
  assert.equal(gate(.016,viewer(130),actor),false);
  assert.equal(gate(.016,viewer(10),actor),true);
  assert.equal(gate(.016,undefined,actor),true);
});
test('distance hysteresis and elevation', () => {
  const gate=createAnimationDistanceGate();
  assert.equal(gate(.016,viewer(24),actor),true);
  assert.equal(gate(.016,viewer(27),actor),true);
  assert.equal(gate(.016,viewer(29),actor),true);
  assert.equal(gate(.016,viewer(24),actor),false);
  assert.equal(gate(.016,viewer(21),actor),true);
  assert.equal(gate(.016,{x:0,y:130,z:0},actor),false);
});
