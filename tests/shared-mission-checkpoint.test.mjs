import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import {createMissionCheckpoint,CHECKPOINT_COLOR,CHECKPOINT_HEIGHT} from '../core/mission-checkpoint.js';
import {createMotorcycleModel} from '../core/objects/index.js';
test('shared checkpoint is yellow, sky-reaching, nonblocking and reusable indoors',()=>{
 const scene=new THREE.Scene(),c=createMissionCheckpoint(THREE,scene,{radius:.62,layer:2});
 assert.equal(c.root.visible,false);
 c.show({x:4,y:.12,z:6});assert.ok(c.root.visible);
 assert.deepEqual(c.root.position.toArray(),[4,.12,6]);
 assert.ok(CHECKPOINT_HEIGHT>=100);
 for(const mesh of c.root.children){assert.equal(mesh.material.color.getHex(),CHECKPOINT_COLOR);assert.equal(mesh.castShadow,false);assert.ok(mesh.layers.isEnabled(2));}
 for(const mesh of c.root.children.slice(0,2)){assert.equal(mesh.geometry.parameters.height,CHECKPOINT_HEIGHT);assert.equal(mesh.material.depthWrite,false);assert.equal(mesh.material.depthTest,true);}
 c.clear();assert.equal(c.root.visible,false);
 c.show({x:1,y:2,z:3});assert.equal(scene.children.length,1);
});
test('shared delivery motorcycle has articulated wheels, steering and cargo lid',()=>{
 const m=createMotorcycleModel(THREE,{type:'delivery'});
 assert.ok(m.root.getObjectByName('Motorcycle front wheel'));
 assert.equal(m.parcel.visible,false);
 m.pose(1,1,.5);assert.ok(m.frontWheel.rotation.x>0&&m.rearWheel.rotation.x>0&&m.steering.rotation.y>0);
 m.lid.rotation.x=-1.2;m.parcel.visible=true;m.reset();
 assert.equal(m.frontWheel.rotation.x,0);assert.equal(m.lid.rotation.x,0);assert.equal(m.parcel.visible,false);
});
