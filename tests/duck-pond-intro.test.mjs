import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import {createDuckPondScene} from '../areas/flower-garden/duck-pond-scene.js';
import {pondMusic,pondSounds} from '../areas/flower-garden/duck-pond-audio.js';
import {music as rabbitMusic} from '../areas/flower-garden/music.js';
import {createSceneIntro} from '../core/cinematic.js';
import {createObjectQueue} from '../core/object-queue.js';
import {hasSceneIntroCompleted} from '../core/scene-state.js';
import {spatialMix} from '../core/spatial-audio.js';

test('five second assembled pond intro animates animals, fades into fresh inventory and does not replay',()=>{
  const cues=[],r=createDuckPondScene(THREE,{playCue:(notes,source)=>cues.push({notes,source}),reducedMotion:()=>false});
  const home=r.objectQueue.map(e=>e.object.position.clone()),mother=r.objectQueue[0].object;
  const ducklings=r.objectQueue.slice(1,3).map(e=>e.object);
  const splash=r.scene.getObjectByName('Frog splash droplets');
  let queue,ready=0,opacity=0,pose,active=false,swam=false,followed=false,splashed=false;
  const intro=createSceneIntro({setOpacity:a=>opacity=a,setPose:p=>pose=p,setActive:a=>active=a});
  intro.mount(r,()=>{ready++;queue=createObjectQueue(r.objectQueue);});
  assert.equal(r.intro.duration,5);assert.equal(intro.waiting,true);assert.ok(intro.start());
  assert.ok(r.objectQueue.every(e=>e.object.visible));
  for(let i=0;i<90;i++){
    intro.update(.05);r.update(.05);
    if(ready===0){
      swam ||= mother.position.distanceTo(home[0])>.5;
      followed ||= ducklings.some((d,j)=>d.position.distanceTo(home[j+1])>.3);
      splashed ||= splash.visible;
    }
  }
  // Floating-point accumulation can leave time a fraction below the boundary.
  if(!ready){intro.update(.001);r.update(.001);}
  assert.equal(ready,1);assert.ok(swam&&followed&&splashed);
  assert.equal(opacity,1);assert.equal(queue.remaining,21);
  assert.ok(r.objectQueue.every((e,i)=>!e.object.visible&&e.object.position.distanceTo(home[i])<1e-8));
  assert.equal(splash.visible,false);
  assert.ok(pose.position.every((x,i)=>Math.abs(x-r.config.position[i])<1e-6));
  intro.update(.51);
  assert.equal(opacity,0);assert.equal(active,false);assert.equal(intro.active,false);
  assert.equal(hasSceneIntroCompleted(r),true);
  assert.ok(cues.some(c=>c.notes===pondSounds.mother));
  assert.ok(cues.some(c=>c.notes===pondSounds.splash));
  assert.ok(cues.every(c=>[c.source.x,c.source.eyeY,c.source.z].every(Number.isFinite)));
  intro.mount(r,()=>ready++);assert.equal(ready,2);assert.equal(intro.active,false);
  queue.close();
});

test('cancelled intro resets preview and can replay; score and outdoor spatial cues are valid',()=>{
  const r=createDuckPondScene(THREE,{reducedMotion:()=>false}),homes=r.objectQueue.map(e=>e.object.position.clone());
  const intro=createSceneIntro({setOpacity(){}});
  intro.mount(r,()=>assert.fail('cancelled preview must not mount inventory'));assert.ok(intro.start());
  for(let i=0;i<45;i++){intro.update(.05);r.update(.05);}
  intro.cancel();
  assert.equal(hasSceneIntroCompleted(r),false);
  assert.ok(r.objectQueue.every((e,i)=>e.object.visible&&e.object.position.distanceTo(homes[i])<1e-8));
  assert.equal(r.captureState().gameplay.cruise,false);
  assert.equal(r.captureState().gameplay.jump,null);
  intro.mount(r,()=>{});assert.equal(intro.waiting,true);intro.cancel();
  assert.equal(r.music,pondMusic);assert.notEqual(r.music,rabbitMusic);
  for(const bar of pondMusic.bars)for(const [offset,pitch,duration] of bar.melody){
    assert.ok(offset>=0&&offset+duration<=pondMusic.beatsPerBar);
    assert.ok(Number.isFinite(pitch)&&duration>0);
  }
  let source;
  const audible=createDuckPondScene(THREE,{playCue:(_notes,s)=>{source=s;}});
  audible.tapTargets.find(t=>t.id==='tap-pond-mother-duck').onTap();
  assert.ok(spatialMix({x:0,y:4.1,z:9.5,rightX:1,rightZ:0},source).gain>.3);
});
