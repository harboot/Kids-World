import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from '../vendor/three.module.min.js';
import { buildDonut } from '../areas/kung-fu-hustle/donut.js';
import { buildSauce } from '../areas/kung-fu-hustle/sauce.js';
import { buildAxeGang } from '../areas/kung-fu-hustle/axe-gang.js';

// Measure the actual accessory geometry in the head joint's frame, not the
// scene/world Y axis (which changes during posing and placement).
function localBounds(head, object){
  head.updateWorldMatrix(true,true);
  const inverse=head.matrixWorld.clone().invert(), bounds=new THREE.Box3();
  object.traverse(mesh=>{
    if(!mesh.isMesh)return;
    mesh.geometry.computeBoundingBox();
    const transform=new THREE.Matrix4().multiplyMatrices(inverse,mesh.matrixWorld);
    bounds.union(mesh.geometry.boundingBox.clone().applyMatrix4(transform));
  });
  return bounds;
}
function checkHat(rig,name,min,max){
  const head=rig.joints.get('head'),socket=rig.sockets.get('head');
  const hat=socket.getObjectByName(name);
  assert.ok(hat);
  assert.equal(hat.parent,socket);
  const hair=head.children.find(child=>child.isMesh&&child.name==='hair');
  assert.ok(hair);
  const hairTop=localBounds(head,hair).max.y;
  const before=localBounds(head,hat);
  assert.ok(before.min.y>=min&&before.min.y<=max, 'hat lower edge must sit around the crown');
  assert.ok(before.min.y<hairTop-.025,'hat should overlap crown rather than float');
  const old=head.rotation.clone();
  head.rotation.set(.2,.4,-.1);
  const after=localBounds(head,hat);
  assert.ok(Math.abs(after.min.y-before.min.y)<1e-6);
  head.rotation.copy(old);
}
test('cook cap and all six fedoras sit on the head and follow its rotation',()=>{
  const scene=new THREE.Scene(),layout={solid(){}};
  const donut=buildDonut(THREE,scene,layout,new THREE.Group(),new THREE.PerspectiveCamera());
  checkHat(donut.rig,'Donut cook cap',.16,.20);
  const gang=buildAxeGang(THREE,scene,layout);
  assert.equal(gang.rigs.length,7);
  assert.equal(gang.rigs[0].root.getObjectByName('Gang fedora'),undefined);
  for(const rig of gang.rigs.slice(1))checkHat(rig,'Gang fedora',.16,.21);
});
test('shampoo foam is seated on the scalp and shrinks around that anchor',()=>{
  const sauce=buildSauce(THREE,new THREE.Scene(),{solid(){}});
  const head=sauce.rig.joints.get('head'),foam=head.getObjectByName('Sauce shampoo foam');
  assert.equal(foam.parent,head);
  const full=localBounds(head,foam);
  assert.ok(full.min.y>.19&&full.min.y<.24);
  assert.ok(full.max.y<.32);
  foam.scale.setScalar(.15);
  const small=localBounds(head,foam);
  assert.ok(small.min.y>.21&&small.max.y<.25);
});
