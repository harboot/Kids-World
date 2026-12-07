import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import { createSceneCamera, createScenePhoto, cameraAnglePose } from '../core/scene-camera.js';
test('observation zoom pans within bounds and reset restores camera projection',()=>{
  const camera=new THREE.PerspectiveCamera();
  const events=[];
  let dimensions={width:800,height:450};
  const controller=createSceneCamera(camera,{size:()=>dimensions,onZoomChange:v=>events.push(v)});
  controller.setFrame({referenceAspect:16/9,verticalFov:62,minVerticalFov:48});
  assert.equal(controller.pan(10,10),false);
  controller.toggleZoom(.5,.5);
  assert.equal(controller.zoomed,true);
  assert.ok(camera.view.enabled);
  const before=camera.view.offsetX;
  assert.equal(controller.pan(80,0),true);
  assert.ok(camera.view.offsetX<before);
  controller.pan(-100000,-100000);
  assert.ok(camera.view.offsetX+camera.view.width<=800+1e-6);
  assert.ok(camera.view.offsetY+camera.view.height<=450+1e-6);
  dimensions={width:1000,height:450};
  controller.resize(1000,450);
  assert.ok(camera.view.offsetX+camera.view.width<=1000+1e-6);
  controller.resetZoom();
  assert.equal(controller.zoomed,false);
  assert.equal(camera.view.enabled,false);
  assert.deepEqual(events,[true,false]);
});

test('camera mode cycles three actual viewpoints, previews only in memory and restores normal view',()=>{
  class Element extends EventTarget {hidden=true;dataset={};setAttribute(){}}
  const elements=new Map(),game=new Element();
  game.querySelector=id=>{if(!elements.has(id))elements.set(id,new Element());return elements.get(id);};
  const camera=new THREE.PerspectiveCamera();
  const scene={position:[0,4.1,9.5],target:[0,.95,-1.7]};
  camera.position.set(...scene.position);camera.lookAt(...scene.target);
  let zoom=false,captures=0,cancelled=0,state={amount:0,x:.5,y:.5};
  const view={camera,invalidate(){},resetSceneZoom(){zoom=false;state={amount:0,x:.5,y:.5};},getSceneZoomState(){return state;},setSceneZoomState(next){state=next;zoom=next.amount>0;},
    capture(_,image){captures++;image.width=800;image.height=450;return true;}};
  const controller=createScenePhoto({game,view,getScene:()=>({}),getConfig:()=>scene,onCancelInput:()=>cancelled++});
  assert.equal(controller.open(),true);
  assert.equal(game.dataset.cameraMode,'true');assert.equal(zoom,false);
  assert.equal(controller.capture(),false);controller.update(.3);assert.ok(state.amount>0&&state.amount<1);controller.update(.3);assert.equal(zoom,true);
  assert.deepEqual(camera.position.toArray(),scene.position);
  controller.select(0);assert.equal(camera.position.x,0);controller.update(.3);assert.ok(camera.position.x<0&&camera.position.x>cameraAnglePose(scene,0).position[0]);controller.update(.3);assert.ok(camera.position.x<0);
  controller.select(2);controller.update(.6);assert.ok(camera.position.x>0);
  assert.equal(camera.position.y,4.1);
  assert.notDeepEqual(cameraAnglePose(scene,0).position,cameraAnglePose(scene,2).position);
  assert.equal(controller.capture(),true);assert.equal(captures,1);
  assert.equal(game.dataset.photoPreview,'true');
  controller.capture();assert.equal(game.dataset.photoPreview,undefined);
  controller.capture();controller.select(3);controller.update(.6);
  assert.equal(game.dataset.photoPreview,undefined);assert.equal(game.querySelector('#scene-photo-image').width,1);
  controller.close({animate:true});assert.equal(game.dataset.cameraMode,'true');controller.update(.3);assert.ok(state.amount>0&&state.amount<1);controller.update(.3);assert.equal(zoom,false);assert.equal(game.dataset.cameraMode,undefined);
  assert.deepEqual(camera.position.toArray(),scene.position);assert.ok(cancelled>0);
});

test('partial zoom interpolates the crop and preserves bounds during resize',()=>{
  const camera=new THREE.PerspectiveCamera();
  const dimensions={width:800,height:450};
  const control=createSceneCamera(camera,{size:()=>dimensions});
  control.setZoomState({amount:.5,x:.95,y:.05});
  assert.ok(Math.abs(camera.view.width-800*.79)<1e-8);
  assert.ok(camera.view.offsetX+camera.view.width<=800+1e-8);
  assert.ok(camera.view.offsetY>=-1e-8);
  control.setZoomState({amount:1,x:.5,y:.5});
  assert.ok(Math.abs(camera.view.width-800*.58)<1e-8);
  control.setZoomState({amount:0});
  assert.equal(camera.view.enabled,false);
});

test('scene-specific photo magnification is exactly 1.2x and default crop remains unchanged',()=>{
  const camera=new THREE.PerspectiveCamera(),control=createSceneCamera(camera,{size:()=>({width:1200,height:675})});
  control.setFrame({verticalFov:48,minVerticalFov:44,fitNarrow:true,photoMagnification:1.2});
  control.setZoomState({amount:1});
  assert.ok(Math.abs(camera.view.width-1000)<1e-9);
  assert.equal(control.getZoomState().amount,1);
  control.resetZoom();assert.equal(camera.view.enabled,false);
  control.setFrame({verticalFov:68,minVerticalFov:48});
  control.setZoomState({amount:1});assert.ok(Math.abs(camera.view.width-696)<1e-9);
});
