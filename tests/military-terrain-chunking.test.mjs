import assert from 'node:assert/strict';
import {test} from 'node:test';
import * as THREE from '../vendor/three.module.min.js';
import {buildTerrain} from '../areas/military-base/terrain.js';

test('military terrain covers every original triangle once, including outer hills',()=>{
 const scene=new THREE.Scene();
 buildTerrain({THREE,scene,group(){return new THREE.Group();},part(){}});
 const meshes=scene.children;
 assert.ok(meshes.length>1);
 const reference=new THREE.PlaneGeometry(355,310,86,76).rotateX(-Math.PI/2).toNonIndexed();
 const p=reference.attributes.position;
 const key=(a,b,c)=>[a,b,c].map(v=>v.map(n=>n.toFixed(4)).join(',')).join(';');
 const expected=[];
 for(let i=0;i<p.count;i+=3)expected.push(key(...[i,i+1,i+2].map(j=>[p.getX(j),p.getZ(j)])));
 const actual=[];
 let highest=0;
 for(const mesh of meshes){
  const g=mesh.geometry, pos=g.attributes.position;
  assert.ok(Number.isFinite(g.boundingSphere.radius));
  assert.equal(g.attributes.color.count,pos.count);
  assert.equal(g.attributes.normal.count,pos.count);
  for(let i=0;i<g.index.count;i+=3){
   const ids=[i,i+1,i+2].map(j=>g.index.getX(j));
   actual.push(key(...ids.map(j=>[pos.getX(j),pos.getZ(j)])));
   for(const j of ids)highest=Math.max(highest,pos.getY(j));
  }
 }
 assert.deepEqual(actual.sort(),expected.sort());
 assert.ok(highest>15);
});
