import assert from 'node:assert/strict';
import {test} from 'node:test';
import * as THREE from '../vendor/three.module.min.js';
import {createParts} from '../areas/princess-gallery/parts.js';
test('plain Lambert batches combine colors without changing transforms',()=>{
 const parts=createParts(THREE), source=new THREE.Group(), target=new THREE.Group();
 parts.part(source,'box',parts.matte(0xff0000),1,0,0,1,1,1);
 parts.part(source,'box',parts.matte(0x00ff00),2,0,0,1,1,1);
 parts.batch(source,target);
 assert.equal(target.children.length,1);
 const mesh=target.children[0],color=new THREE.Color(),matrix=new THREE.Matrix4();
 assert.equal(mesh.count,2);mesh.getColorAt(0,color);assert.equal(color.getHex(),0xff0000);
 mesh.getColorAt(1,color);assert.equal(color.getHex(),0x00ff00);
 mesh.getMatrixAt(1,matrix);assert.equal(matrix.elements[12],2);
});
test('transparent and emissive materials remain separate',()=>{
 const parts=createParts(THREE), source=new THREE.Group(), target=new THREE.Group();
 for(const color of [0xff0000,0x00ff00]) {
 parts.part(source,'box',parts.matte(color,{transparent:true,opacity:.5}),0,0,0,1,1,1);
 parts.part(source,'box',parts.matte(color,{emissive:color}),0,0,0,1,1,1);
 }
 parts.batch(source,target);assert.equal(target.children.length,4);
});
