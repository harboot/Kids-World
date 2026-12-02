import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from '../vendor/three.module.min.js';
import { chunkStaticGeometry } from '../core/spatial-geometry.js';
test('indexed terrain chunks preserve triangles and group material attributes',()=>{
  const g=new THREE.PlaneGeometry(64,64,8,8).rotateX(-Math.PI/2);
  g.addGroup(0,192,0);g.addGroup(192,g.index.count-192,1);
  const chunks=chunkStaticGeometry(THREE,g,16);
  assert.ok(chunks.length>1);
  const signature=(geometry)=>{
    const out=[];
    for(const group of geometry.groups)for(let i=group.start;i<group.start+group.count;i+=3){
      const points=[];
      for(let j=0;j<3;j++){
        const v=geometry.index.getX(i+j);
        for(const attr of Object.values(geometry.attributes))for(let k=0;k<attr.itemSize;k++)points.push(attr.array[v*attr.itemSize+k]);
      }
      out.push(JSON.stringify([group.materialIndex,points]));
    }
    return out;
  };
  assert.deepEqual(chunks.flatMap(signature).sort(),signature(g).sort());
  assert.ok(chunks.every(c=>c.boundingSphere.radius<24));
});
test('nonindexed geometry remains complete',()=>{
  const g=new THREE.PlaneGeometry(64,64,8,8).rotateX(-Math.PI/2).toNonIndexed();
  const chunks=chunkStaticGeometry(THREE,g,32);
  assert.equal(chunks.reduce((n,c)=>n+c.index.count,0),g.attributes.position.count);
  assert.ok(chunks.every(c=>c.groups.length===0));
});
