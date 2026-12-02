import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from '../vendor/three.module.min.js';
import { faces, chunkedFaces } from '../areas/waterfall-valley/landform.js';

test('spatial faces preserve triangle data, colours, normals and material across cells', () => {
  const scene=new THREE.Scene(), other=new THREE.Scene();
  const material=new THREE.MeshBasicMaterial({vertexColors:true});
  const original=faces(THREE,scene,'original',material);
  const split=chunkedFaces(THREE,other,'split',material);
  const color=[new THREE.Color(0xff0000),new THREE.Color(0x00ff00),new THREE.Color(0x0000ff)];
  for(const x of [-33,-1,31,65]) {
    const a=[x,0,0],b=[x+4,1,0],c=[x,0,3];
    original.triangle(a,b,c,color);split.triangle(a,b,c,color);
  }
  const mesh=original.finish(), chunks=split.finish();
  assert.ok(chunks.length>1);
  for(const attribute of ['position','color','normal']){
    const expected=Array.from(mesh.geometry.getAttribute(attribute).array);
    const actual=chunks.flatMap(m=>Array.from(m.geometry.getAttribute(attribute).array));
    assert.deepEqual(actual,expected);
  }
  for(const chunk of chunks){
    assert.equal(chunk.material,material);
    const p=chunk.geometry.getAttribute('position');
    const { center, radius } = chunk.geometry.boundingSphere;
    const point = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      // Three.js takes a square root when constructing the sphere.
      const distance = center.distanceTo(point.fromBufferAttribute(p, i));
      assert.ok(distance <= radius);
    }
  }
});
test('empty chunked geometry does not create an empty mesh',()=>{
  const scene=new THREE.Scene();
  assert.deepEqual(chunkedFaces(THREE,scene,'empty',new THREE.MeshBasicMaterial()).finish(),[]);
  assert.equal(scene.children.length,0);
});
