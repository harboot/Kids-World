import assert from 'node:assert/strict';
import {test} from 'node:test';
import * as THREE from '../vendor/three.module.min.js';
import {batchRigidJointParts} from '../areas/kung-fu-hustle/rigid-batching.js';
test('rigid head batches retain triangles and leave stretchable joints untouched',()=>{
 const head=new THREE.Group(),arm=new THREE.Group();
 for(const joint of [head,arm])for(const color of [0xff0000,0x00ff00]){
  const m=new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshStandardMaterial({color,roughness:.84,flatShading:true}));
  m.position.x=joint.children.length; joint.add(m);
 }
 batchRigidJointParts(THREE,{joints:new Map([['head',head],['leftShoulder',arm]])});
 const visible=head.children.filter(m=>m.visible);
 assert.equal(visible.length,1);assert.equal(visible[0].geometry.index.count,72);
 assert.equal(arm.children.length,2);assert.ok(arm.children.every(m=>m.visible));
 assert.equal(head.children.length,3);
});
