import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import {addMesh} from '../core/geometry.js';
import {createMeadowTreeGeometries} from '../core/objects/trees.js';
import {createWillowModel} from '../core/objects/willow.js';
import {createLilyGeometries,createWaterLilyModel} from '../core/objects/water-lily.js';
import {createTurtleModel,createKoiModel,createDragonflyModel} from '../core/objects/pond-wildlife.js';
import {createMonkeyModel,createFishermanModel} from '../core/objects/playset-characters.js';
import {createParkBenchModel,createToySailboatModel,createArchedBridgeModel} from '../core/objects/park-props.js';

function kit(){
  const parent=new THREE.Scene(),round=new THREE.IcosahedronGeometry(1,1),facet=new THREE.IcosahedronGeometry(1,0),box=new THREE.BoxGeometry();
  const materials=new Map(),matte=c=>{if(!materials.has(c))materials.set(c,new THREE.MeshLambertMaterial({color:c}));return materials.get(c);};
  const mesh=(geo,mat,x,y,z,sx,sy,sz,p)=>addMesh(THREE,p,geo,mat,x,y,z,sx,sy,sz);
  return {parent,round,facet,box,matte,mesh,treeGeo:createMeadowTreeGeometries(THREE),geometries:createLilyGeometries(THREE)};
}
function finiteModel(root){
  assert.ok(root.isObject3D);
  const bounds=new THREE.Box3().setFromObject(root);
  assert.ok(!bounds.isEmpty());
  assert.ok([...bounds.min.toArray(),...bounds.max.toArray()].every(Number.isFinite));
}
test('shared nature and wildlife factories work without a Flower Garden scene or gameplay',()=>{
  const k=kit();
  const willow=createWillowModel(THREE,k),lily=createWaterLilyModel(THREE,k),turtle=createTurtleModel(THREE,k),
    koi=createKoiModel(THREE,k),fly=createDragonflyModel(THREE,k),monkey=createMonkeyModel(THREE,k);
  for(const root of [willow,lily.root,turtle.root,koi.root,fly.root,monkey.root])finiteModel(root);
  assert.equal(lily.petals.length,12);assert.equal(fly.wings.length,4);
  assert.equal(turtle.limbs.parent,turtle.root);assert.equal(koi.tail.parent,koi.root);
  const other=createKoiModel(THREE,{...k,name:'Other koi',color:0xffcc00,x:2});
  koi.tail.rotation.y=.5;assert.equal(other.tail.rotation.y,0);
  assert.equal(other.root.position.x,2);assert.notEqual(other.root,koi.root);
});
test('shared props and fisherman expose independent movement pivots and deck elevation',()=>{
  const k=kit(),bench=createParkBenchModel(THREE,k),boat=createToySailboatModel(THREE,k);
  const bridge=createArchedBridgeModel(THREE,{...k,ground:()=>0,bx:3,bz:2,half:2,n:16});
  const fisher=createFishermanModel(THREE,{...k,position:[3,bridge.deckY(2),2]});
  for(const root of [bench,boat.root,bridge.root,fisher.root])finiteModel(root);
  assert.deepEqual(bridge.root.position.toArray(),[3,0,2]);
  assert.ok(bridge.deckY(2)>bridge.deckY(0));assert.equal(bridge.footprint.halfZ,2);
  assert.equal(fisher.wave.parent,fisher.root);assert.equal(fisher.elbow.parent,fisher.wave);
  boat.body.rotation.z=.3;assert.equal(boat.root.rotation.z,0);
});
