import assert from 'node:assert/strict';
import {test} from 'node:test';
import * as THREE from '../vendor/three.module.min.js';
import {treeSpecies,renderTree,createTreeGeometries,createTreeBatch,treeCanopyRadius} from '../core/objects/index.js';

test('six shared tree species produce deterministic finite geometry and trunk collision',()=>{
 const shapes=createTreeGeometries(THREE);
 for(const species of treeSpecies){
   const sample=()=>{
     const parts=[],collisions=[];
     renderTree({part:(...a)=>parts.push(a),collide:(...a)=>collisions.push(a)},12,-4,4,2,.12,species);
     return {parts,collisions};
   };
   const a=sample();assert.deepEqual(a,sample());
   assert.equal(a.collisions.length,1);assert.ok(a.parts.length>5);
   assert.ok(treeCanopyRadius(4,species)>0);
   for(const [shape,color,x,y,z,w,h,d] of a.parts){
     assert.ok(shapes[shape],shape);
     assert.ok([color,x,y,z,w,h,d].every(Number.isFinite));
     assert.ok(Math.min(w,h,d)>0);
   }
 }
 Object.values(shapes).forEach(g=>g.dispose());
});
test('shared tree batch supports elevation and optional collision',()=>{
 const scene=new THREE.Scene(),collisions=[];
 const batch=createTreeBatch(THREE,scene,{collide:(...args)=>collisions.push(args)});
 for(const [i,species] of treeSpecies.entries())batch.add({species,x:i*5,z:0});
 batch.add({species:'cherry',x:8,z:8,size:2,base:35,planter:true,collision:false});
 assert.equal(collisions.length,6);
 const meshes=batch.finish();
 assert.ok(meshes.length>0&&meshes.every(m=>m.isInstancedMesh&&m.parent===scene));
 assert.deepEqual(batch.finish(),[]);
 assert.throws(()=>batch.add({x:0,z:0}),/finished/);
 const matrix=new THREE.Matrix4();let roof=false;
 for(const mesh of meshes)for(let i=0;i<mesh.count;i++){
   mesh.getMatrixAt(i,matrix);if(matrix.elements[13]>35)roof=true;
 }
 assert.ok(roof);
 for(const m of meshes)m.dispose();
 for(const g of new Set(meshes.map(m=>m.geometry)))g.dispose();
 for(const m of new Set(meshes.map(m=>m.material)))m.dispose();
});
