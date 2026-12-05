import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import {createWaterSurface,createWaterRippleEngine} from '../core/water-surface.js';

function make(){
  const parent=new THREE.Scene();
  const water=createWaterSurface(THREE,{parent,boundary:[[-2,-1],[2,-1],[2,1],[-2,1]],center:[0,0],height:.2,
    colors:[0x336688,0x5599aa,0x99ccdd],radii:[0,.6,1]});
  return {parent,water};
}
test('water mesh uses the same shoreline as signed distance and clearance',()=>{
  const {water}=make();
  assert.equal(water.signedDistance(0,0),1);
  assert.equal(water.signedDistance(3,0),-1);
  assert.equal(water.contains(1.8,0,.3),false);
  assert.equal(water.contains(1.7,0,.3),true);
  assert.equal(water.contains(2,0),true);
  const pos=water.mesh.geometry.attributes.position,normal=water.mesh.geometry.attributes.normal;
  for(let i=0;i<pos.count;i++){assert.ok(Math.abs(pos.getY(i)-.2)<1e-6);assert.ok(normal.getY(i)>.99);}
  const reverse=createWaterSurface(THREE,{parent:new THREE.Scene(),boundary:[[-2,-1],[-2,1],[2,1],[2,-1]],center:[0,0],height:0});
  const norm=reverse.mesh.geometry.attributes.normal;
  for(let i=0;i<norm.count;i++)assert.ok(norm.getY(i)>.99);
});
test('bounded ripples reuse the pool, fade, stay inside water and reset',()=>{
  const {parent,water}=make();let reduced=false;
  const ripple=createWaterRippleEngine(THREE,{parent,water,capacity:3,reducedMotion:()=>reduced,
    ambient:[{x:0,z:0,radius:.8,duration:3,phase:.25}]});
  const rings=ripple.group.children;
  assert.equal(rings.length,3);
  assert.equal(rings.filter(r=>r.visible).length,1);
  assert.equal(ripple.emit(3,0),false);
  assert.equal(ripple.emit(1.99,0),false);
  assert.equal(ripple.emit(1.8,0,{radius:2,duration:1}),true);
  ripple.update(.5);
  assert.ok(rings[1].visible);
  assert.ok(rings[1].scale.x<.2);
  assert.ok(rings[1].material.opacity>0);
  ripple.update(.6);assert.equal(rings[1].visible,false);
  for(let i=0;i<6;i++)assert.equal(ripple.emit(0,0),true);
  assert.equal(ripple.group.children.length,3);
  assert.equal(rings[1].geometry,rings[2].geometry);
  ripple.reset();assert.equal(rings.filter(r=>r.visible).length,1);
  ripple.setTime(1.2);assert.ok(rings[0].visible);
  reduced=true;ripple.update(.1);assert.ok(rings.every(r=>!r.visible));
  assert.equal(ripple.emit(0,0),false);
});
