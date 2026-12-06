import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import {createInteractiveClouds} from '../core/interactive-clouds.js';
import {createEnvironmentClock} from '../core/environment-animation.js';
import {createSoftShadows} from '../core/soft-shadows.js';
import {createSceneTemplate,WIDE_OUTDOOR_SCENE} from '../core/scene-template.js';

test('wide outdoor preset preserves base defaults and supports individual overrides',()=>{
  const args={id:'outdoor',title:'Outdoor',renderScene:new THREE.Scene(),ground:()=>0};
  const wide=createSceneTemplate({...args,preset:'wide-outdoor',arena:{minZ:-6.2}});
  assert.equal(wide.config.framing.verticalFov,68);
  assert.equal(wide.arena.minZ,-6.2);
  assert.equal(wide.horizontalLimit(-4.5),9.5);
  assert.ok(Math.abs(wide.horizontalLimit(4.5)-5.6)<1e-8);
  const custom=createSceneTemplate({...args,preset:'wide-outdoor',framing:{verticalFov:65},arena:{maxHalfWidth:7}});
  assert.equal(custom.config.framing.verticalFov,65);
  assert.equal(custom.arena.maxHalfWidth,7);
  assert.equal(WIDE_OUTDOOR_SCENE.arena.maxHalfWidth,9.5);
  assert.equal(createSceneTemplate(args).config.framing.verticalFov,62);
  assert.throws(()=>createSceneTemplate({...args,preset:'unknown'}),RangeError);
});

test('shared clouds support configurable model, horizontal drag, state and reduced motion',()=>{
  const scene=new THREE.Scene(),round=new THREE.IcosahedronGeometry(1,0);
  let reduced=false;
  const clock=createEnvironmentClock(()=>reduced);
  const clouds=createInteractiveClouds(THREE,{scene,sceneId:'outdoor',round,clock,
    positions:[[0,3,-4]],bounds:[-5,5],speed:1,
    mesh:(geo,mat,x,y,z,sx,sy,sz,parent)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.scale.set(sx,sy,sz);parent.add(m);},
    matte:color=>new THREE.MeshLambertMaterial({color})});
  const [t]=clouds.dragTargets,p=t.object.position;
  clock.update(1);clouds.pose();assert.equal(p.x,1);
  t.onDragState(true);p.copy(t.constrainPosition(new THREE.Vector3(-3,10,20)));
  clock.update(1);clouds.pose();assert.deepEqual(p.toArray(),[-3,3,-4]);
  t.onDragState(false);t.onDropPosition(p.clone());
  clock.update(.5);clouds.pose();assert.equal(p.x,-2.5);
  const state=clouds.captureState(),time=clock.time;
  reduced=true;clock.update(1);clouds.pose();assert.equal(p.x,-2.5);
  clock.reset();clouds.reset();assert.equal(p.x,0);
  clock.restore(time);clouds.restoreState(state);assert.equal(p.x,-2.5);
});

test('shared soft shadows batch selected roots, support surface height and hide descendants',()=>{
  const scene=new THREE.Scene(),parent=new THREE.Group(),root=new THREE.Group();scene.add(parent);parent.add(root);
  const shadows=createSoftShadows(THREE,{scene,ground:()=>0,name:'Test shadows',opacity:.25,
    objects:[{object:root,rx:1,rz:.5,heightAt:()=>2}]});
  const overlay=scene.getObjectByName('Test shadows'),a=overlay.geometry.attributes.position;
  assert.equal(overlay.material.opacity,.25);
  assert.equal(a.getY(0),2);
  const original=a.getX(0);root.position.x=2;shadows.update();assert.equal(a.getX(0),original+2);
  parent.visible=false;shadows.update();assert.ok(Array.from(a.array).every(x=>x===0));
  parent.visible=true;shadows.update();assert.equal(a.getY(0),2);
});
