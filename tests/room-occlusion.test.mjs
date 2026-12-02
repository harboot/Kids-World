import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from '../vendor/three.module.min.js';
import { registerRoomOcclusion,withRoomOcclusion } from '../core/room-occlusion.js';
function fixture(){
 const scene=new THREE.Scene(),room=new THREE.Group(),content=new THREE.Group();
 scene.add(room);room.add(content);
 const make=(x,z)=>{const mesh=new THREE.Mesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshBasicMaterial());mesh.position.set(x,2,z);content.add(mesh);return mesh;};
 const center=make(0,0),side=make(8,6);
 const camera=new THREE.PerspectiveCamera(80,1,.1,115);
 camera.position.set(0,2,30);camera.lookAt(0,2,0);
 registerRoomOcclusion(THREE,scene,room,[content],[{min:[-2,0,9],max:[2,7,11]},
 {kind:'roof',min:[-11,19.5,-11],max:[11,20.5,11]}],{width:20,depth:20,height:20});
 return {scene,camera,center,side};
}
test('clip interior through doorway, restore after rendering',()=>{
 const {scene,camera,center,side}=fixture(),stats={};
 withRoomOcclusion(scene,camera,()=>{assert.equal(center.visible,true);assert.equal(side.visible,false);},stats);
 assert.equal(side.visible,true);assert.equal(stats.meshes,1);
});
test('near room and elevated views fail open',()=>{
 const {scene,camera,center,side}=fixture();
 for(const p of [[0,2,0],[0,21,30]]){
  camera.position.set(...p);camera.lookAt(0,2,0);
  withRoomOcclusion(scene,camera,()=>{assert.equal(center.visible,true);assert.equal(side.visible,true);});
 }
});
test('rear view excludes front portal and restores on exception',()=>{
 const {scene,camera,center,side}=fixture();
 camera.position.set(0,2,-30);camera.lookAt(0,2,0);
 assert.throws(()=>withRoomOcclusion(scene,camera,()=>{assert.equal(center.visible,false);throw Error('render');}));
 assert.equal(center.visible,true);assert.equal(side.visible,true);
});

test('coarse room rejection survives fine mesh bounds exclusions',()=>{
 const scene=new THREE.Scene(),room=new THREE.Group(),root=new THREE.Group();
 scene.add(room);room.add(root);
 const mesh=new THREE.Mesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshBasicMaterial());
 mesh.castShadow=true;root.add(mesh);
 const camera=new THREE.PerspectiveCamera(60,1,.1,115);
 camera.position.set(0,2,30);camera.lookAt(0,2,60);
 registerRoomOcclusion(THREE,scene,room,[root],[{min:[-3,0,9],max:[3,7,11]}],{width:20,depth:20,height:20},{allowShadowCasters:true});
 const stats={};
 withRoomOcclusion(scene,camera,()=>assert.equal(root.visible,false),stats);
 assert.equal(root.visible,true);assert.equal(stats.culled,1);assert.equal(stats.meshes,1);
});
test('shadow flags can be included in a scene without shadow lights',()=>{
 const scene=new THREE.Scene(),room=new THREE.Group(),root=new THREE.Group();
 scene.add(room);room.add(root);
 const mesh=new THREE.Mesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshBasicMaterial());
 mesh.castShadow=true;mesh.position.set(8,2,6);root.add(mesh);
 const camera=new THREE.PerspectiveCamera(80,1,.1,115);
 camera.position.set(0,2,30);camera.lookAt(0,2,0);
 registerRoomOcclusion(THREE,scene,room,[root],[{min:[-2,0,9],max:[2,7,11]}],{width:20,depth:20,height:20},{allowShadowCasters:true});
 const stats={};
 withRoomOcclusion(scene,camera,()=>assert.equal(mesh.visible,false),stats);
 assert.equal(mesh.visible,true);assert.equal(stats.meshes,1);
});
