import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from '../vendor/three.module.min.js';
import { createHumanoidCharacter } from '../core/humanoid/character-builder.js';
import { createNpcWalk } from '../core/humanoid/walk.js';

test('walk distance controls phase, knees bend, stance feet remain at rest height',()=>{
  const rig=createHumanoidCharacter({});
  const walk=createNpcWalk(rig);
  const left=rig.joints.get('leftAnkle'),right=rig.joints.get('rightAnkle');
  const point=o=>o.getWorldPosition(new THREE.Vector3());
  const base=point(left).y;
  const {cycleDistance}=walk.reset();
  let maxKnee=0,maxLift=0;
  for(let i=0;i<120;i++){
    const state=walk.update(cycleDistance/60,1/60);
    const ys=[point(left).y,point(right).y];
    assert.ok(Math.abs(Math.min(...ys)-base)<.003,'at least one stance foot remains grounded');
    assert.ok(ys.every(y=>y>=base-.003));
    maxLift=Math.max(maxLift,...ys.map(y=>y-base));
    maxKnee=Math.max(maxKnee,rig.joints.get('leftKnee').rotation.x);
    assert.ok(Number.isFinite(state.phase));
  }
  assert.ok(maxKnee>.2);assert.ok(maxLift>.02);
  const phase=walk.update(0,0).phase;
  for(let i=0;i<60;i++)walk.update(0,1/60);
  const stopped=walk.update(0,0);
  assert.equal(stopped.phase,phase);assert.equal(stopped.weight,0);
  assert.ok(Math.abs(rig.joints.get('leftKnee').rotation.x)<1e-6);
  assert.equal(walk.update(.2,.1,{still:true}).weight,0);
  assert.equal(walk.reset().phase,0);
  rig.dispose();
});
test('distance-driven phase is independent of frame subdivision and actor elevation',()=>{
  const a=createHumanoidCharacter({}),b=createHumanoidCharacter({});
  const wa=createNpcWalk(a),wb=createNpcWalk(b);
  b.root.position.y=8;
  for(let i=0;i<60;i++)wa.update(.006,1/60);
  for(let i=0;i<30;i++)wb.update(.012,1/30);
  assert.ok(Math.abs(wa.update(0,0).phase-wb.update(0,0).phase)<1e-9);
  assert.equal(b.root.position.y,8);
  a.dispose();b.dispose();
});
