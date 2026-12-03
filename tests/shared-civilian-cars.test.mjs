import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from '../vendor/three.module.min.js';
import { civilianCarTypes,civilianCarDimensions,createCivilianCarGeometries,renderCivilianCar,createCivilianCarBatch } from '../core/objects/index.js';
import { parkingLots } from '../areas/career-city/layout.js';

test('ten shared civilian types have distinct bodies and finite geometry',()=>{
 const geo=createCivilianCarGeometries(THREE);
 assert.equal(civilianCarTypes.length,10);
 for(const type of civilianCarTypes){
   const d=civilianCarDimensions(type),g=geo['civilian-car-body-'+type];
   assert.ok(g?.isBufferGeometry);
   assert.ok(d.length>3&&d.width>1&&d.height>1);
   for(const attr of ['position','normal'])assert.ok(g.attributes[attr].array.every(Number.isFinite));
   const rows=[],collisions=[];
   renderCivilianCar({part:(...p)=>rows.push(p),collide:(...p)=>collisions.push(p)},{type,x:3,z:4});
   assert.ok(rows.every(r=>geo[r[0]]&&r.slice(2,8).every(Number.isFinite)));
   assert.equal(rows.filter(r=>r[0]==='civilian-car-wheel'&&r[1]===0x293139).length,4);
   assert.equal(collisions.length,1);
 }
 for(const g of Object.values(geo))g.dispose();
});
test('Career City parks exactly one of each civilian type with spare bays',()=>{
 const types=parkingLots.flatMap(l=>l.carTypes);
 assert.deepEqual([...types].sort(),[...civilianCarTypes].sort());
 for(const l of parkingLots){assert.equal(l.occupied.length,l.carTypes.length);assert.ok(l.occupied.length<l.bays);}
});
test('shared civilian batch supports yaw, scale, paint and optional collisions',()=>{
 const scene=new THREE.Scene(),collisions=[];
 const batch=createCivilianCarBatch(THREE,scene,{collide:(...args)=>collisions.push(args)});
 batch.add({type:'van',x:1,z:2,yaw:Math.PI/2,scale:1.1});
 batch.add({type:'convertible',x:9,z:2,collision:false,color:0xffaa00});
 assert.ok(batch.finish().length>0);assert.equal(collisions.length,1);
 assert.ok(collisions[0][2]>collisions[0][3]);
});
