import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import {createMotorcycleModel} from '../core/objects/index.js';
test('shared delivery motorcycle has articulated wheels, steering and cargo lid',()=>{
 const m=createMotorcycleModel(THREE,{type:'delivery'});
 assert.ok(m.root.getObjectByName('Motorcycle front wheel'));
 assert.equal(m.parcel.visible,false);
 m.pose(1,1,.5);assert.ok(m.frontWheel.rotation.x>0&&m.rearWheel.rotation.x>0&&m.steering.rotation.y>0);
 m.lid.rotation.x=-1.2;m.parcel.visible=true;m.reset();
 assert.equal(m.frontWheel.rotation.x,0);assert.equal(m.lid.rotation.x,0);assert.equal(m.parcel.visible,false);
});
