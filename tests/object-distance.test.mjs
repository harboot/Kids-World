import assert from 'node:assert/strict';
import { test } from 'node:test';
import { spatialBuckets, registerDistanceBatch, withDistanceCulling } from '../core/object-distance.js';
test('spatial buckets retain each original index and separate negative cells',()=>{
  assert.deepEqual(spatialBuckets([[-1,0],[0,0],[31,0],[32,0]], p=>p),[[0],[1,2],[3]]);
});
function fixture(radius=10,castShadow=false,distance=60) {
  const scene={};
  const mesh={visible:true,castShadow,computeBoundingSphere(){},updateWorldMatrix(){},
    boundingSphere:{radius,clone(){return {radius,center:{distanceToSquared:p=>p.x*p.x},applyMatrix4(){return this;}}}}};
  registerDistanceBatch(scene,mesh,distance);
  return {scene,mesh};
}
test('culling uses bounds, hysteresis and restores visibility',()=>{
  const {scene,mesh}=fixture();
  const stats={};
  for(const [x,visible] of [[65,true],[71,false],[68,false],[65,true]]) {
    withDistanceCulling(scene,{x},()=>assert.equal(mesh.visible,visible),stats);
    assert.equal(mesh.visible,true);
    assert.equal(stats.culled,Number(!visible));
  }
  assert.throws(()=>withDistanceCulling(scene,{x:100},()=>{throw Error('render');}));
  assert.equal(mesh.visible,true);
});
test('shadow casters and already hidden meshes are never overridden',()=>{
  const {scene,mesh}=fixture(10,true);
  withDistanceCulling(scene,{x:100},()=>assert.equal(mesh.visible,true));
  const other=fixture();other.mesh.visible=false;
  withDistanceCulling(other.scene,{x:0},()=>assert.equal(other.mesh.visible,false));
  assert.equal(other.mesh.visible,false);
});
test('cutoffs shorter than hysteresis still restore a batch inside its bounds', () => {
  const { scene, mesh } = fixture(1, false, 1);
  for (const [x, visible] of [[3, false], [1.5, false], [.5, true], [1.5, true], [3, false]]) {
    withDistanceCulling(scene, { x }, () => assert.equal(mesh.visible, visible));
    assert.equal(mesh.visible, true);
  }
});
