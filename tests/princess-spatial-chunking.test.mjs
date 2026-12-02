import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from '../vendor/three.module.min.js';
import { createParts } from '../areas/princess-gallery/parts.js';
test('gallery static chunks preserve instance transforms and layers',()=>{
  const parts=createParts(THREE), source=new THREE.Group(), target=new THREE.Group();
  const material=parts.matte(0xffffff);
  for(let i=0;i<64;i++){
    const mesh=parts.part(source,'sphere',material,i<32?-15:15,1,i%4,1,1,1);
    mesh.layers.set(2);
  }
  parts.batch(source,target,12);
  assert.equal(target.children.length,2);
  assert.equal(target.children.reduce((n,m)=>n+m.count,0),64);
  assert.ok(target.children.every(m=>m.layers.mask===4 && m.material===material && m.boundingSphere.radius<5));
  const matrix=new THREE.Matrix4();
  const xs=target.children.map(m=>{m.getMatrixAt(0,matrix);return matrix.elements[12];});
  assert.deepEqual(xs,[-15,15]);
});
test('moving and transparent batches remain intact',()=>{
  const parts=createParts(THREE);
  for(const transparent of [false,true]){
    const source=new THREE.Group(),target=new THREE.Group();
    const material=parts.matte(0xffffff,{transparent});
    for(let i=0;i<64;i++)parts.part(source,'sphere',material,i,0,0,1,1,1);
    parts.batch(source,target,transparent?12:0);
    assert.equal(target.children.length,1);
    assert.equal(target.children[0].count,64);
  }
});
