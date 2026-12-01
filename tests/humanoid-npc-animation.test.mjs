import assert from 'node:assert/strict';
import test from 'node:test';
import { createHumanoidCharacter } from '../core/humanoid/character-builder.js';
import { createNpcAnimationController } from '../core/humanoid/animation-controller.js';
import { NPC_ANIMATIONS, NPC_ANIMATION_NAMES } from '../core/humanoid/animation-library.js';
import { createEquipment } from '../core/humanoid/equipment.js';
const make=()=>createHumanoidCharacter({body:{preset:'muscular',height:2.1}});
const pose=actor=>actor.spec.joints.flatMap(j=>actor.joints.get(j.id).rotation.toArray().slice(0,3)).concat(actor.joints.get('hips').position.toArray());
const check=actor=>{
  for(const j of actor.spec.joints){
    const r=actor.joints.get(j.id).rotation.toArray();
    for(let i=0;i<3;i++){
      const v=r[i]-j.rotation[i],lim=j.rotationLimits[i];
      assert.ok(Number.isFinite(v)&&v>=lim[0]-1e-7&&v<=lim[1]+1e-7,j.id+' offset');
    }
  }
};
test('all 30 library entries sample finite bounded poses and keep world placement',()=>{
  assert.equal(NPC_ANIMATION_NAMES.length,30);
  for(const name of NPC_ANIMATION_NAMES){
    const actor=make(),controller=createNpcAnimationController(actor);
    try{
      actor.root.position.set(2,3,-4);
      controller.play(name,{blend:0,loop:NPC_ANIMATIONS[name].loop});
      for(let i=0;i<45;i++){
        controller.update(.05,{distance:.035});
        check(actor);assert.deepEqual(actor.root.position.toArray(),[2,3,-4]);
      }
    }finally{controller.dispose();actor.dispose();}
  }
});
test('walking legs retain gait under carry and wave, and freeze pauses all channels',()=>{
  const a=make(),b=make(),x=createNpcAnimationController(a,{initial:'walk'}),y=createNpcAnimationController(b,{initial:'walk'});
  try{
    x.play('carry',{blend:.2});for(let i=0;i<20;i++){x.update(.05,{distance:.055});y.update(.05,{distance:.055});}
    for(const id of ['leftHip','rightHip','leftKnee','rightKnee','leftAnkle','rightAnkle'])assert.deepEqual(a.joints.get(id).rotation.toArray(),b.joints.get(id).rotation.toArray());
    x.play('wave',{side:'left',blend:.12});x.update(.1,{distance:.04});
    const before=pose(a);x.freeze();x.update(2,{distance:2});assert.deepEqual(pose(a),before);
    x.unfreeze();x.update(.1,{distance:.1});assert.notDeepEqual(pose(a),before);
    x.stop(.1);x.update(.2,{distance:.1});assert.equal(x.state.action,null);
    x.setBase('jump',{duration:.5});x.update(.6);assert.equal(x.state.base,'idle');
  }finally{x.dispose();y.dispose();a.dispose();b.dispose();}
});
test('face blink, speech, look-at and sleep are reversible without exposing helmet face',()=>{
  const actor=make(),eye=actor.meshes.find(m=>m.name==='eye'),mouth=actor.meshes.find(m=>m.name==='mouth'),ey=eye.scale.y,my=mouth.scale.y;
  const x=createNpcAnimationController(actor);
  try{
    x.update(.08);assert.ok(eye.scale.y<ey*.2);
    x.setFace({talking:true,expression:'smile',lookYaw:.8});x.update(.2);
    assert.ok(mouth.scale.y>my);assert.ok(actor.joints.get('head').rotation.y>.3);
    x.setBase('sleep');x.update(.3);assert.ok(eye.scale.y<ey*.1);
    const helmet=createEquipment({version:1,id:'helmet',name:'Helmet',socket:'head',headwear:{style:'full_helmet',color:'#556644'},nodes:[]},actor);
    try{x.update(.2);assert.equal(eye.visible,false);assert.equal(mouth.visible,false);}finally{helmet.dispose();}
    x.reset();assert.equal(eye.scale.y,ey);assert.equal(mouth.scale.y,my);
    assert.throws(()=>createNpcAnimationController(actor),/already exists/);
  }finally{x.dispose();assert.equal(eye.scale.y,ey);assert.equal(mouth.scale.y,my);actor.dispose();}
});
test('reduced motion holds a stable pose and invalid requests fail without replacing current state',()=>{
  const actor=make(),x=createNpcAnimationController(actor);
  try{
    x.setBase('run',{blend:0});x.update(.1,{still:true,distance:.5});const a=pose(actor);
    x.update(.2,{still:true,distance:.5});assert.deepEqual(pose(actor),a);
    assert.throws(()=>x.play('missing'),/Unknown NPC animation/);
    assert.throws(()=>x.play('wave',{speed:0}),/Invalid animation/);
    assert.equal(x.state.base,'run');
  }finally{x.dispose();actor.dispose();}
});
