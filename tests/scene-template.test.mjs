import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import { createSceneTemplate, STANDARD_SCENE } from '../core/scene-template.js';
import { createRabbitHillScene } from '../areas/flower-garden/rabbit-hill-scene.js';

const make = overrides => createSceneTemplate({id:'test',title:'Test',renderScene:new THREE.Scene(),ground:(x,z)=>x+z,...overrides});
test('standard camera and perspective arena with Rabbit Hill close-up override',()=>{
  const t=make();
  assert.deepEqual(t.config.position,[0,4.1,9.5]);
  assert.deepEqual(t.config.target,[0,.95,-1.7]);
  assert.equal(t.horizontalLimit(-4.5),8.5);
  assert.equal(t.horizontalLimit(4.5),4.95);
  const p=t.constrainPosition(new THREE.Vector3(99,0,99),.5);
  assert.equal(p.z,4);
  assert.equal(p.x,Math.min(8.5,5.5*.99)-.5);
  assert.equal(p.y,p.x+p.z);
  const r=createRabbitHillScene(THREE,{touch:true,signal:{aborted:false},reducedMotion:()=>false,playCue:()=>{}});
  assert.deepEqual(r.config.position,[0,5.4,12]);
  assert.deepEqual(r.config.target,[0,1.6,-1.7]);
  assert.deepEqual(r.config.framing,{...t.config.framing,verticalFov:48,minVerticalFov:44,fitNarrow:true,photoMagnification:1.2});
});
test('overrides are independent and invalid configurations rejected',()=>{
  const t=make({position:[0,5,10],arena:{maxHalfWidth:6},framing:{verticalFov:60}});
  t.config.position[1]=8;t.config.framing.verticalFov=55;
  assert.equal(make().config.position[1],4.1);
  assert.equal(make().config.framing.verticalFov,62);
  assert.equal(STANDARD_SCENE.arena.maxHalfWidth,8.5);
  assert.equal(t.horizontalLimit(-4.5),6);
  assert.throws(()=>make({arena:{maxZ:-5}}),RangeError);
  assert.throws(()=>make({framing:{minVerticalFov:90}}),RangeError);
  assert.throws(()=>make({position:[0,.95,-1.7]}),TypeError);
});


test('complete scene template assembles queue, introduction, tutorial and lifecycle',()=>{
  const t=make(),scene=t.config.renderScene;
  const object=new THREE.Group(),surface=new THREE.Group();scene.add(object,surface);
  const dragTargets=[{id:'prop',object,dragSurface:surface}],dropZones=[{object:surface,accepts:()=>true,onDrop:()=>true}];
  const result=t.complete({dragTargets,dropZones,inventory:{order:['prop'],surface},intro:{},tutorial:{repetitions:2},update(){}});
  assert.equal(result.scene,scene);assert.equal(result.objectQueue[0].object,object);
  assert.equal(result.intro.duration,5);assert.equal(result.tutorial.repetitions,2);
  assert.equal(t.complete().tutorial,false);assert.equal(t.complete().intro,null);
  assert.throws(()=>t.complete({captureState(){return {};}}),TypeError);
  assert.throws(()=>t.complete({dragTargets,dropZones,inventory:{order:['absent'],surface}}),TypeError);
});
