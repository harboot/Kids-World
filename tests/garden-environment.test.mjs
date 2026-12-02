import assert from 'node:assert/strict';
import {test} from 'node:test';
import * as THREE from '../vendor/three.module.min.js';
import {createGardenWind,addPondAtmosphere,bubblePose,BUBBLE_COUNT} from '../areas/flower-garden/garden-environment.js';
import {createTerrain} from '../areas/flower-garden/garden-terrain.js';
const ground=createTerrain(45,58).getTerrainHeight;
test('bubble path rises and fades within the corner',()=>{
  const seed={dx:0,dz:0,life:6,phase:0,radius:.2};
  const a=bubblePose(seed,0,ground,{}),b=bubblePose(seed,3,ground,{});
  assert.equal(a.scale,0);assert.ok(b.y>a.y+1);assert.equal(b.scale,.2);
});
test('wind anchors are per instance and shader responds to reduced motion',()=>{
  let still=false;
  const wind=createGardenWind(THREE,ground,()=>still);
  const mat=new THREE.MeshLambertMaterial();
  const source=new THREE.BoxGeometry();
  const geometry=wind.geometry(source,mat,[[1,2,3,1,1,1,0,0,4,5,6]]);
  assert.notEqual(geometry,source);
  assert.deepEqual(Array.from(geometry.attributes.gardenWindAnchor.array),[4,5,6]);
  const shader={uniforms:{},vertexShader:'#include <common>\n#include <begin_vertex>'};
  mat.onBeforeCompile(shader,{});
  assert.ok(shader.vertexShader.includes('gardenWindAnchor'));
  wind.update(.1);assert.equal(shader.uniforms.gardenWindStrength.value,1);
  still=true;wind.update(.1);assert.equal(shader.uniforms.gardenWindStrength.value,0);
});
test('pond effects use two fixed bubble batches and a single ripple batch',()=>{
  const scene=new THREE.Scene();let still=false;
  const life=addPondAtmosphere(THREE,{scene,getTerrainHeight:ground,reducedMotion:()=>still});
  const root=scene.getObjectByName('Flower Garden pond atmosphere');
  const bubbles=root.getObjectByName('Floating pond bubbles');
  const ripples=root.getObjectByName('Animated pond ripples and duck wakes');
  assert.equal(bubbles.count,BUBBLE_COUNT);
  assert.equal(root.children.length,3);
  life.update(.2,null);assert.ok(ripples.geometry.drawRange.count>0);
  still=true;life.update(.2,null);assert.equal(bubbles.visible,false);assert.equal(ripples.visible,false);
  life.unload();assert.equal(root.parent,null);
});
