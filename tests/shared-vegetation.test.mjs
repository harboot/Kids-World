import assert from 'node:assert/strict';
import {test} from 'node:test';
import * as THREE from '../vendor/three.module.min.js';
import {flowerSpecies,shrubSpecies,grassSpecies,renderFlower,renderShrub,renderGrass,
 createVegetationGeometries,createVegetationBatch,wildflowerRows,sunflowerRows} from '../core/objects/index.js';

test('all vegetation models have finite positive parts and registered shapes',()=>{
 const shapes=createVegetationGeometries(THREE);
 for(const [speciesList,render] of [[flowerSpecies,renderFlower],[shrubSpecies,renderShrub],[grassSpecies,renderGrass]]){
   const silhouettes=new Set();
   for(const species of speciesList){
     const parts=[];render({part:(...p)=>parts.push(p)},{x:2,z:3,base:1,size:.7,species,variant:2});
     assert.ok(parts.length);
     for(const [shape,color,x,y,z,w,h,d] of parts){
       assert.ok(shapes[shape],shape);
       assert.ok([color,x,y,z,w,h,d].every(Number.isFinite));assert.ok(Math.min(w,h,d)>0);
     }
     silhouettes.add(JSON.stringify(parts.map(p=>[p[0],...p.slice(2,8)])));
   }
   assert.equal(silhouettes.size,speciesList.length);
 }
 Object.values(shapes).forEach(g=>g.dispose());
});
test('Flower Garden recipes retain wind anchor and petal counts',()=>{
 for(const [rows,count] of [[wildflowerRows({x:2,y:.4,z:3,h:.5,bloom:.1}),5],[sunflowerRows({x:2,y:.4,z:3,h:1.5,r:.24}),10]]){
   assert.equal(rows.petals.length,count);
   for(const row of Object.values(rows).flat())assert.deepEqual(row.slice(8),[2,.4,3]);
 }
});
test('vegetation batch instancing and optional shrub collision',()=>{
 const scene=new THREE.Scene(),collisions=[];
 const batch=createVegetationBatch(THREE,scene,{collide:(...p)=>collisions.push(p)});
 batch.add({kind:'flower',species:'tulip',x:0,z:0});
 batch.add({kind:'grass',species:'reed',x:1,z:0});
 batch.add({kind:'shrub',species:'round',x:3,z:0});
 batch.add({kind:'shrub',species:'hedge',x:5,z:0,collision:true});
 assert.equal(collisions.length,1);
 assert.throws(()=>batch.add({kind:'grass',species:'unknown',x:0,z:0}),/Invalid/);
 const meshes=batch.finish();
 assert.ok(meshes.length&&meshes.every(m=>m.isInstancedMesh));
 assert.deepEqual(batch.finish(),[]);
 for(const m of meshes)m.dispose();
 for(const g of new Set(meshes.map(m=>m.geometry)))g.dispose();
 for(const m of new Set(meshes.map(m=>m.material)))m.dispose();
});
