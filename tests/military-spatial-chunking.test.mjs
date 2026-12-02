import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from '../vendor/three.module.min.js';
import { createScenery } from '../areas/military-base/scenery.js';
import { buildTerrain } from '../areas/military-base/terrain.js';

test('moving batches retain instances and refit bounds after crossing cells',()=>{
  const scene=new THREE.Scene();
  const kit=createScenery(THREE,scene);
  const moving=kit.movingParts();
  const a=kit.group('a',0,0,0), b=kit.group('b',65,0,0);
  moving.box(a,0xff0000,0,0,0,1,1,1);
  moving.box(b,0x00ff00,0,0,0,1,1,1);
  moving.build();
  const batches=scene.children.filter(o=>o.isInstancedMesh);
  assert.equal(batches.length,2);
  assert.equal(batches.reduce((n,m)=>n+m.count,0),2);
  a.position.x=100;
  moving.update();
  const moved=batches[0];
  assert.ok(moved.boundingSphere.center.x>99);
  assert.ok(moved.boundingSphere.radius<2);
  const matrix=new THREE.Matrix4();
  moved.getMatrixAt(0,matrix);
  assert.equal(matrix.elements[12],100);
});

test('desert chunks preserve all terrain triangles and shadow flags',()=>{
  const scene=new THREE.Scene();
  buildTerrain(createScenery(THREE,scene));
  const chunks=scene.children.filter(o=>o.isMesh&&o.name.startsWith('Moonlit desert'));
  assert.ok(chunks.length>1);
  assert.equal(chunks.reduce((n,m)=>n+(m.geometry.index?.count ?? m.geometry.attributes.position.count)/3,0),86*76*2);
  assert.ok(chunks.every(m=>m.receiveShadow&&m.geometry.boundingSphere.radius<40));
});
