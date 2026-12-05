import test from 'node:test';
import assert from 'node:assert/strict';
import {createTutorialEngine,normalizeTutorial,sampleTutorial} from '../core/tutorial.js';

test('standard tutorial repeats three gestures and five seconds of rest; tap stays in place',()=>{
  const from={x:10,y:20},to={x:100,y:200},config=normalizeTutorial();
  assert.equal(sampleTutorial(config,0,from,to).x,10);
  assert.equal(sampleTutorial(config,1300,from,to).x,100);
  assert.equal(sampleTutorial(config,1800,from,to).visible,true);
  assert.equal(sampleTutorial(config,3600,from,to).visible,true);
  assert.equal(sampleTutorial(config,5400,from,to).visible,false);
  assert.equal(sampleTutorial(config,10400,from,to).visible,true);
  const tap=sampleTutorial(normalizeTutorial({gesture:'tap'}),800,from,to);
  assert.deepEqual([tap.x,tap.y],[10,20]);assert.ok(tap.scale<1);
  assert.throws(()=>normalizeTutorial({gesture:'hover'}),TypeError);
});

test('tutorial cancels on real completion and respects reduced motion',()=>{
  const hand={hidden:true,style:{}};
  let callback,done=false,reduce=false;
  const engine=createTutorialEngine({hand,requestFrame:fn=>{callback=fn;return 1;},cancelFrame:()=>{callback=null;},reducedMotion:()=>reduce});
  const options={gesture:'tap',from:{x:10,y:20},completed:()=>done};
  assert.equal(engine.start(options),true);callback(0);
  assert.equal(hand.hidden,false);
  done=true;callback(100);assert.equal(hand.hidden,true);assert.equal(engine.running,false);
  done=false;reduce=true;assert.equal(engine.start(options),false);
  engine.dispose();
});
