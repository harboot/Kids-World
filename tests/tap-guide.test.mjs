import {sceneVerticalFov} from '../core/scene-framing.js';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import {createTapGuide,createTapGuideProjector,TAP_GUIDE_PAUSE_MS} from '../core/tap-guide.js';
import {captureSceneState,restoreSceneState,markSceneIntroCompleted} from '../core/scene-state.js';
import {createTutorialEngine,rectCenter} from '../core/tutorial.js';
import {createWindmillMeadowScene} from '../areas/flower-garden/windmill-meadow-scene.js';
import {createRabbitHillScene} from '../areas/flower-garden/rabbit-hill-scene.js';
import {createDuckPondScene} from '../areas/flower-garden/duck-pond-scene.js';
import {createLittleFarmScene} from '../areas/flower-garden/little-farm-scene.js';
import {createVegetableGardenScene} from '../areas/flower-garden/vegetable-garden-scene.js';

test('only one unclicked visible target receives a guide; real clicks persist on revisit',()=>{
  let time=0,allowed=true,callback;
  const hand={hidden:true,style:{}};
  const engine=createTutorialEngine({hand,requestFrame:fn=>{callback=fn;return 1;},cancelFrame:()=>{},reducedMotion:()=>false});
  const targets=[{id:'hidden',visible:false},{id:'first',visible:true},{id:'second',visible:true}];
  const scene={tapGuide:true,tapTargets:targets},guide=createTapGuide({hand,engine,now:()=>time,enabled:()=>allowed,project:t=>t.visible?{x:t.id==='first'?40:80,y:50}:null});
  guide.mount(scene);guide.hint();assert.equal(TAP_GUIDE_PAUSE_MS,0);callback(time);assert.equal(hand.style.left,'40px');
  guide.hint();assert.equal(hand.style.left,'40px');
  guide.mark(targets[1]);assert.equal(hand.hidden,true);guide.hint();callback(time);assert.equal(hand.style.left,'80px');
  allowed=false;guide.hint();assert.equal(hand.hidden,true);
  allowed=true;guide.mark(targets[2]);markSceneIntroCompleted(scene);
  const state=captureSceneState(scene),revisit={tapGuide:true,tapTargets:targets};restoreSceneState(revisit,state);
  guide.mount(revisit);guide.hint();time+=TAP_GUIDE_PAUSE_MS;guide.hint();assert.equal(hand.hidden,true);
  targets[0].visible=true;time+=700;guide.hint();callback(time);assert.equal(hand.hidden,false);
  guide.mount({tapGuide:false,tapTargets:targets});assert.equal(hand.hidden,true);
});

test('guide projects to pickable visible objects, follows a moved object, and rejects hidden or obscured points',()=>{
  const world=new THREE.Scene(),camera=new THREE.PerspectiveCamera(60,2,.1,100);
  camera.position.z=10;camera.lookAt(0,0,0);camera.updateProjectionMatrix();
  const mesh=new THREE.Mesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshBasicMaterial());world.add(mesh);
  const target={id:'target',object:mesh};const canvas={getBoundingClientRect:()=>({left:20,top:10,width:1000,height:500})};
  const project=createTapGuideProjector(THREE,{camera,canvas});
  assert.deepEqual(project(target,[target]),{x:520,y:260});
  mesh.position.x=2;assert.ok(project(target,[target]).x>520);
  mesh.visible=false;assert.equal(project(target,[target]),null);mesh.visible=true;
  canvas.ownerDocument={elementFromPoint:()=>({})};assert.equal(project(target,[target]),null);
});

test('drag guide re-reads the actual box center after viewport resize',()=>{
  let callback,rect={left:12,top:300,width:80,height:80};
  const hand={hidden:true,style:{}},engine=createTutorialEngine({hand,requestFrame:fn=>{callback=fn;return 1;},cancelFrame:()=>{},reducedMotion:()=>false});
  assert.ok(engine.start({gesture:'drag',resolvePoints:()=>({from:rectCenter(rect),to:{x:300,y:200}})}));
  callback(0);assert.equal(hand.style.left,'52px');assert.equal(hand.style.top,'340px');
  rect={left:30,top:650,width:150,height:150};callback(1800);
  assert.equal(hand.style.left,'105px');assert.equal(hand.style.top,'725px');
});

test('all five Flower Garden scenes opt in to tap guidance',()=>{
  assert.equal(createWindmillMeadowScene(THREE).tapGuide,true);
  assert.equal(createDuckPondScene(THREE).tapGuide,true);
  assert.equal(createRabbitHillScene(THREE,{}).tapGuide,true);
  assert.equal(createLittleFarmScene(THREE).tapGuide,true);
  assert.equal(createVegetableGardenScene(THREE).tapGuide,true);
});

test('hand stays on its target (no blink, no rotation) until it is tapped; clouds drag only once completed',()=>{
  let time=0,callback;
  const hand={hidden:true,style:{}},engine=createTutorialEngine({hand,requestFrame:fn=>{callback=fn;return 1;},cancelFrame:()=>{},reducedMotion:()=>false});
  const tap={id:'tap'},cloud={id:'cloud',guideGesture:'drag'},other={id:'other'};
  const scene={tapGuide:true,tapTargets:[tap],dragTargets:[cloud,other]};
  const guide=createTapGuide({hand,engine,enabled:()=>true,now:()=>time,project:(t,group)=>{
    assert.ok(group.includes(t));return t===cloud?{x:50,y:20,to:{x:140,y:20}}:{x:20,y:50};
  }});
  guide.mount(scene);guide.hint();callback(time);
  assert.equal(hand.style.left,'20px');
  for(const step of [1500,2000,4000,9000]){time+=step;guide.hint();callback(time);assert.equal(hand.hidden,false);assert.equal(hand.style.left,'20px');}
  guide.mark(tap);assert.equal(hand.hidden,true);
  time+=10;guide.hint();callback(time);assert.equal(hand.style.left,'50px');
  guide.mark(cloud);assert.equal(hand.hidden,true);
});

test('all five scenes register clouds as tap targets (no cloud dragging)',()=>{
  for(const scene of [createRabbitHillScene(THREE,{}),createDuckPondScene(THREE),createWindmillMeadowScene(THREE),createLittleFarmScene(THREE),createVegetableGardenScene(THREE)]){
    assert.ok(scene.tapTargets.filter(t=>t.id.includes('cloud')).length>0);
    assert.equal(scene.dragTargets.filter(t=>t.id.includes('cloud')).length,0);
  }
});

test('farm delivery guide taps egg or full bucket and repeats on refill',()=>{
  const r=createLittleFarmScene(THREE),camera=new THREE.PerspectiveCamera(sceneVerticalFov(16/9,r.config.framing),16/9,.1,100);
  camera.position.set(...r.config.position);camera.lookAt(...r.config.target);camera.updateMatrixWorld();
  const canvas={getBoundingClientRect:()=>({left:0,top:0,width:960,height:540})};
  const project=createTapGuideProjector(THREE,{camera,canvas});
  const egg=r.tapTargets.find(t=>t.id==='tap-farm-egg-0'),bucket=r.tapTargets.find(t=>t.id==='tap-farm-milk-bucket');
  assert.ok(egg.guideRepeat());assert.equal(bucket.guideRepeat(),false);
  assert.ok(project(egg,r.tapTargets));
  let time=0,callback;
  const hand={hidden:true,style:{}},engine=createTutorialEngine({hand,requestFrame:fn=>{callback=fn;return 1;},cancelFrame:()=>{},reducedMotion:()=>false});
  const guide=createTapGuide({hand,engine,enabled:()=>true,now:()=>time,project});
  guide.mount({tapGuide:true,tapTargets:[egg]});guide.hint();time=4000;guide.hint();callback(time);
  assert.equal(hand.hidden,false);guide.mark(egg);
  time+=4000;guide.hint();callback(time);assert.equal(hand.hidden,false);
  egg.onTap();assert.equal(egg.guideRepeat(),false);
  for(let i=0;i<700&&r.captureState().activities.milkLevel<1;i++)r.update(.05);
  assert.ok(bucket.guideRepeat());assert.ok(project(bucket,r.tapTargets));
  assert.ok(bucket.onTap());assert.equal(bucket.guideRepeat(),false);
});

test('tapping one target hides only the hand that points at it',()=>{
  const cbs=[];const mk=()=>{const hand={hidden:true,style:{}};return {hand,engine:createTutorialEngine({hand,requestFrame:fn=>{cbs.push(fn);return 1;},cancelFrame:()=>{},reducedMotion:()=>false})};};
  const a={id:'a',guideRepeat:s=>s===0},b={id:'b',guideRepeat:s=>s===1},scene={tapGuide:true,tapGuideHands:2,tapTargets:[a,b]};
  const one=mk(),two=mk(),project=t=>({x:t===a?10:90,y:5});
  const g1=createTapGuide({hand:one.hand,engine:one.engine,enabled:()=>true,now:()=>0,project}),g2=createTapGuide({hand:two.hand,engine:two.engine,slot:1,enabled:()=>true,now:()=>0,project});
  g1.mount(scene);g2.mount(scene);g1.hint();g2.hint();cbs.forEach(fn=>fn(0));
  assert.equal(one.hand.hidden,false);assert.equal(two.hand.hidden,false);
  g1.mark(a);g2.mark(a);assert.equal(one.hand.hidden,true);assert.equal(two.hand.hidden,false);
});

test('exclusive hand guide keeps decor and other taps without a hand',async()=>{
  const {attachTapGuide}=await import('../core/hand-guide.js');
  const hinted={id:'hinted',onTap(){}},decor={id:'wall-decor',onTap(){}};
  const room={tapTargets:[hinted,decor]};
  attachTapGuide(room,{source:()=>({target:hinted}),targets:[hinted],exclusive:true});
  assert.equal(decor.guide,false);assert.equal(hinted.guide,undefined);
});
