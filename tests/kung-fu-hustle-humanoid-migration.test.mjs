import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from '../vendor/three.module.min.js';
import { buildDonut, donutCounter } from '../areas/kung-fu-hustle/donut.js';
import { buildSauce } from '../areas/kung-fu-hustle/sauce.js';
import { buildFong } from '../areas/kung-fu-hustle/fong.js';
import { EYE_HEIGHT } from '../core/player.js';

test('bakery, barber and lollipop seller share the humanoid builder without sharing animation state',()=>{
  const scene=new THREE.Scene(),layout={solid(){}};
  const donut=buildDonut(THREE,scene,layout,new THREE.Group(),new THREE.PerspectiveCamera());
  const sauce=buildSauce(THREE,scene,layout);
  const fong=buildFong(THREE,scene,layout,new THREE.Group());
  for(const npc of [donut,sauce,fong]){
    assert.equal(npc.rig.joints.size,18);
    assert.equal(npc.rig.sockets.size,9);
    assert.equal(npc.rig.root.parent,npc.root);
    assert.equal(npc.rig.joints.get('leftElbow').parent,npc.rig.joints.get('leftShoulder'));
    assert.ok(npc.rig.meshes.length>0);
  }
  assert.notEqual(donut.rig.joints.get('head'),sauce.rig.joints.get('head'));
  const hand=fong.root.getObjectByName('Fong held lollipop');
  assert.equal(hand.parent,fong.rig.sockets.get('leftHand'));
  const before=donut.rig.joints.get('leftWrist').getWorldPosition(new THREE.Vector3());
  donut.update(1,{x:donutCounter.x-1,y:EYE_HEIGHT,z:donutCounter.z});
  const after=donut.rig.joints.get('leftWrist').getWorldPosition(new THREE.Vector3());
  assert.ok(before.distanceTo(after)>.05);
  sauce.trigger.act();sauce.update(3);
  fong.trigger.act();fong.update(.3);
  for(const npc of [donut,sauce,fong]){
    npc.reset();npc.root.updateMatrixWorld(true);
    for(const joint of npc.rig.joints.values())assert.ok(joint.matrixWorld.elements.every(Number.isFinite));
  }
});
