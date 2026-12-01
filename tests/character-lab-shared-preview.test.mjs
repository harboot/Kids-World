import assert from 'node:assert/strict';
import test from 'node:test';
import { createCharacter } from '../character-lab/character.js';
import { createSharedPreview, previewNames } from '../character-lab/shared-preview.js';
import { createNpcAnimationController } from '../core/humanoid/animation-controller.js';

const pose=actor=>[...actor.joints.values()].flatMap(j=>[...j.position.toArray(),...j.rotation.toArray().slice(0,3)]);

test('preview exposes all shared base and action entries; freeze is a transport control',()=>{
  assert.equal(previewNames('base').length,11);
  assert.equal(previewNames('action').length,18);
  assert.deepEqual(previewNames('control'),['freeze']);
});
test('preview drives distance-based gait and layered actions without moving actor root',()=>{
  const actor=createCharacter(),preview=createSharedPreview(actor);
  try{
    preview.setBase('walk');const before=pose(actor);
    for(let i=0;i<20;i++)preview.update(.05);
    assert.notDeepEqual(pose(actor),before);
    assert.deepEqual(actor.root.position.toArray(),[0,0,0]);
    preview.playAction('carry');preview.update(.25);
    assert.equal(preview.state.action,'carry');assert.equal(preview.state.base,'walk');
    preview.toggleFreeze();const frozen=pose(actor);preview.update(.5);
    assert.deepEqual(pose(actor),frozen);
    preview.resume();preview.update(.1);assert.notDeepEqual(pose(actor),frozen);
    preview.setSpeed(.5);preview.stop();preview.update(.5);
    assert.equal(preview.state.action,null);
    preview.reset();assert.equal(preview.state.base,'idle');
  }finally{preview.dispose();actor.dispose();}
});
test('leaving preview releases controller and restores rest transforms',()=>{
  const actor=createCharacter(),preview=createSharedPreview(actor);
  try{
    preview.setBase('sit');preview.update(.3);
    preview.setFace({expression:'smile',talking:true});preview.update(.2);
    assert.throws(()=>createNpcAnimationController(actor),/already exists/);
    preview.dispose();
    for(const j of actor.spec.joints){
      assert.deepEqual(actor.joints.get(j.id).position.toArray(),j.position);
      assert.deepEqual(actor.joints.get(j.id).rotation.toArray().slice(0,3),j.rotation);
    }
    const again=createSharedPreview(actor);again.dispose();
  }finally{preview.dispose();actor.dispose();}
});
