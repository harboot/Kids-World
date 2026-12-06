import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from '../vendor/three.module.min.js';
import { createCinematicEngine, createSceneIntro, normalizeSceneIntro, sceneIntroPose } from '../core/cinematic.js';

function harness(){
  const controller=new AbortController(),elements=new Set();
  const hud={ownerDocument:{createElement(){return {style:{},setAttribute(){},remove(){elements.delete(this);}};}},
    appendChild(node){elements.add(node);}};
  const player=new THREE.PerspectiveCamera();player.position.set(7,8,9);
  let camera,locks=0,releases=0,finish=0,cancel=0;
  const controls={guideCamera(look,opts){assert.equal(typeof look,'function');camera=opts.camera;locks++;return ()=>releases++;}};
  const engine=createCinematicEngine({THREE,hud,signal:controller.signal});
  const actor=new THREE.Group(),prop=new THREE.Group(),events=[];
  const definition={
    fadeIn:.2,fadeOut:.2,
    scenes:[
      {duration:3,camera:{from:[0,2,0],to:[3,2,0],lookFrom:[0,1,5],lookTo:[3,1,5]},onEnter:()=>events.push(0)},
      {duration:2,transitionFade:.15,camera:{from:[4,2,0],to:[5,2,0],lookFrom:[4,1,5]},onEnter:()=>events.push(1)}
    ],
    tracks:[
      {start:0,duration:3,update:k=>actor.position.x=k*3},
      {start:1,duration:2,update:k=>actor.rotation.y=k},
      {start:3,duration:2,easing:'smooth',update:k=>prop.scale.setScalar(k)},
    ],
    onFinish:()=>finish++,onCancel:()=>cancel++
  };
  return {engine,definition,controls,controller,elements,actor,prop,events,player,
    get camera(){return camera;},get counts(){return [locks,releases,finish,cancel];}};
}
test('CORE cinematic synchronizes camera, scene changes, overlapping tracks and fades',()=>{
 const h=harness(),{engine,definition,controls,actor,prop,elements}=h;
 assert.equal(engine.play(definition,controls),true);
 assert.equal(engine.play(definition,controls),false);
 assert.notEqual(h.camera,h.player);
 assert.deepEqual(h.events,[0]);assert.equal(elements.size,1);
 const opacity=()=>Number([...elements][0].style.opacity);
 assert.equal(opacity(),1);
 engine.update(.2);assert.equal(opacity(),0);
 engine.update(1.3);
 assert.ok(Math.abs(h.camera.position.x-1.5)<1e-8);
 assert.ok(Math.abs(actor.position.x-1.5)<1e-8);
 assert.ok(Math.abs(actor.rotation.y-.25)<1e-8);
 engine.update(1.5);
 assert.deepEqual(h.events,[0,1]);assert.equal(opacity(),1);
 assert.equal(actor.position.x,3);assert.equal(actor.rotation.y,1);assert.equal(prop.scale.x,0);
 engine.update(1);
 assert.equal(prop.scale.x,.5);assert.equal(opacity(),0);
 engine.update(.9);assert.ok(opacity()>.4&&opacity()<.6);
 engine.update(.1);
 assert.equal(prop.scale.x,1);assert.equal(engine.active,false);assert.equal(elements.size,0);
 assert.deepEqual(h.counts,[1,1,1,0]);assert.deepEqual(h.player.position.toArray(),[7,8,9]);
 engine.update(10);assert.deepEqual(h.counts,[1,1,1,0]);
});
test('CORE cinematic reset and area abort remove overlays and release exactly once without completion',()=>{
 const h=harness(),{engine,definition,controls,controller,elements}=h;
 engine.play(definition,controls);engine.update(.7);engine.cancel();engine.cancel();
 assert.deepEqual(h.counts,[1,1,0,1]);assert.equal(elements.size,0);
 engine.play(definition,controls);controller.abort();engine.dispose();engine.update(10);
 assert.deepEqual(h.counts,[2,2,0,2]);assert.equal(elements.size,0);assert.equal(engine.active,false);
 assert.equal(engine.play(definition,controls),false);
});
test('CORE cinematic handles large dt, missing guides and exceptions without leaving input locked',()=>{
 const h=harness(),{engine,definition,controls,elements}=h;
 assert.equal(engine.play(definition),false);
 assert.throws(()=>engine.play({...definition,scenes:[]},controls));
 assert.deepEqual(h.counts,[0,0,0,0]);
 engine.play(definition,controls);engine.update(10);
 assert.deepEqual(h.events,[0,1]);assert.equal(h.actor.position.x,3);assert.equal(h.prop.scale.x,1);
 assert.deepEqual(h.counts,[1,1,1,0]);assert.equal(elements.size,0);
 assert.throws(()=>engine.play({...definition,tracks:[{start:0,duration:1,update(){throw Error('pose failure');}}]},controls),/pose failure/);
 assert.deepEqual(h.counts,[2,2,1,1]);assert.equal(elements.size,0);assert.equal(engine.active,false);
 engine.dispose();
});


test('scene intro shows assembled scene for five seconds, initializes queue under black and never replays on revisit',()=>{
  const opacities=[],active=[],calls=[];
  const scene={objectQueue:[{}],intro:{cues:[{at:1,run(){calls.push('animal');}}]},reset(){calls.push('reset');}};
  const intro=createSceneIntro({setOpacity:a=>opacities.push(a),setActive:a=>active.push(a)});
  intro.mount(scene,()=>calls.push('queue'));
  assert.equal(intro.active,false);assert.equal(intro.waiting,true);assert.equal(calls.length,0);
  intro.update(30);assert.equal(calls.length,0);assert.ok(intro.start());assert.equal(intro.start(),false);
  intro.update(0);assert.equal(opacities.at(-1),1);
  intro.update(.5);assert.equal(opacities.at(-1),0);
  intro.update(3.5);assert.equal(opacities.at(-1),0);
  intro.update(.5);assert.equal(opacities.at(-1),1);
  assert.deepEqual(calls.slice(-2),['reset','queue']);
  assert.equal(intro.active,true);
  intro.update(.5);assert.equal(intro.active,false);assert.equal(opacities.at(-1),0);
  intro.mount(scene,()=>calls.push('revisit'));
  assert.equal(intro.active,false);assert.equal(calls.at(-1),'revisit');
});


test('scene intro defaults, custom timings, ordered cues and camera pose',()=>{
  const defaults=normalizeSceneIntro({});
  assert.equal(defaults.duration,5);assert.equal(defaults.revealAt,4.5);
  assert.deepEqual(sceneIntroPose({position:[0,4,9],target:[0,1,0]},defaults,1).position,[0,4,9]);
  assert.throws(()=>normalizeSceneIntro({duration:1}),RangeError);
  assert.throws(()=>normalizeSceneIntro({cues:[{at:5,run(){}}]}),TypeError);
  assert.equal(normalizeSceneIntro(false),null);
  const calls=[],scene={intro:{duration:3,cues:[{at:2,run:()=>calls.push(2)},{at:0,run:()=>calls.push(0)}]},reset(){}};
  const intro=createSceneIntro({setOpacity(){}});
  intro.mount(scene,()=>calls.push('ready'));assert.ok(intro.start());intro.update(2.5);
  assert.deepEqual(calls,[0,2,'ready']);intro.update(.5);assert.equal(intro.active,false);
});

test('unplayed scene previews can be browsed without running or completing any intro',()=>{
  const calls=[],waiting=[];
  const intro=createSceneIntro({setOpacity(){},setWaiting:v=>waiting.push(v)});
  const scenes=[1,2,3].map(id=>({intro:{cues:[{at:0,run:()=>calls.push(id)}]},reset:()=>calls.push('reset '+id)}));
  for(const scene of scenes){
    intro.mount(scene,()=>calls.push('queue'));
    assert.equal(intro.waiting,true);assert.equal(intro.active,false);intro.update(20);
  }
  assert.deepEqual(calls,[]);assert.ok(intro.start());intro.update(4.5);intro.update(.5);
  assert.deepEqual(calls,[3,'reset 3','queue']);assert.equal(intro.waiting,false);
  intro.mount(scenes[0],()=>calls.push('queue 1'));assert.equal(intro.waiting,true);
  intro.mount(scenes[2],()=>calls.push('revisit 3'));assert.equal(intro.waiting,false);
  assert.equal(calls.at(-1),'revisit 3');assert.equal(intro.start(),false);
});
