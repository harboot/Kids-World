import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from '../vendor/three.module.min.js';
import wardrobe from '../areas/wardrobe-concert/index.js';
import { metadata } from '../areas/wardrobe-concert/metadata.js';
import { cityStreetLayout } from '../areas/wardrobe-concert/city-night-street.js';

const build = (index = 4) => {
  const scene = new THREE.Scene();
  return wardrobe.load({camera:new THREE.PerspectiveCamera()}).sceneFactories[index].build({THREE,scene,reducedMotion:()=>false});
};

test('the fifth scene is registered without changing the original scene order', () => {
  const ids = ['aria-wardrobe','nova-wardrobe','luma-wardrobe','concert-stage','city-night-concert'];
  assert.equal(metadata.sceneCount, 5);
  assert.deepEqual(metadata.scenes.map(s=>s.id),ids);
  assert.deepEqual(wardrobe.load().sceneFactories.map(s=>s.id),ids);
  const room=build();
  assert.equal(room.config.id,'city-night-concert');
  assert.deepEqual(room.objectQueue,[]);
  assert.deepEqual(room.tapTargets,[]);
  assert.equal(room.tapGuide,false);
  assert.equal(room.tutorial,false);
  assert.equal(room.scene.background.getHex(),0x141a39);
});

test('street has buildings on both sides and a clear central performance area', () => {
  const room=build(), street=room.scene.getObjectByName('City Night Street');
  const buildings=street.children.filter(g=>g.name.endsWith(' building'));
  assert.equal(buildings.length,10);
  assert.equal(buildings.filter(g=>g.position.x<0).length,5);
  const { minX,maxX,minZ,maxZ }=cityStreetLayout.performance;
  const reserved=new THREE.Box3(new THREE.Vector3(minX,.06,minZ),new THREE.Vector3(maxX,3,maxZ));
  room.scene.updateMatrixWorld(true);
  for(const g of street.children) {
    if(g.name==='Pedestrian avenue'||g.name==='Moon and stars') continue;
    assert.ok(!new THREE.Box3().setFromObject(g).intersectsBox(reserved),g.name);
  }
  assert.ok(street.getObjectByName('Street lamp'));
  assert.ok(street.getObjectByName('Sidewalk planter'));
});

test('scene has finite instanced bounds and visible streetscape at reference camera', () => {
  const room=build(), camera=new THREE.PerspectiveCamera(room.config.framing.verticalFov,16/9,.1,120);
  camera.position.set(...room.config.position);
  camera.lookAt(...room.config.target);
  camera.updateMatrixWorld(true);
  const frustum=new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  room.scene.updateMatrixWorld(true);
  const street=room.scene.getObjectByName('City Night Street');
  let batchCount=0;
  street.traverse(mesh=>{
    if(!mesh.isInstancedMesh)return;
    batchCount++;
    assert.ok(mesh.count>0 && mesh.boundingSphere.radius>0 && Number.isFinite(mesh.boundingSphere.radius));
    assert.ok(mesh.instanceMatrix.array.every(Number.isFinite));
  });
  assert.ok(batchCount>0);
  for(const side of [-1,1]){
    assert.ok(street.children.some(g=>g.name.endsWith(' building')&& Math.sign(g.position.x)===side &&
      frustum.intersectsBox(new THREE.Box3().setFromObject(g))));
  }
});

test('the existing indoor concert still builds its performers and draggable equipment',()=>{
  const room=build(3);
  assert.equal(room.config.id,'concert-stage');
  for(const name of ['Aria','Nova','Luma'])assert.ok(room.scene.getObjectByName(name));
  assert.ok(room.objectQueue.length>0);
  assert.ok(!room.scene.getObjectByName('City Night Street'));
  room.update(.016);
  room.unload();
});
