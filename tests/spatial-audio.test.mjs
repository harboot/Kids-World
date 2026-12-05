import assert from 'node:assert/strict';
import {test} from 'node:test';
import {spatialMix} from '../core/spatial-audio.js';
import {EYE_HEIGHT} from '../core/player.js';

test('world-space gain falls smoothly with distance, floor separation and camera direction',()=>{
  const source={x:0,z:0,eyeY:EYE_HEIGHT,range:12,maxFloors:1};
  const listener=(x,y=EYE_HEIGHT,z=0,rightX=1,rightZ=0)=>({x,y,z,rightX,rightZ});
  const near=spatialMix(listener(-1),source);
  const mid=spatialMix(listener(-6),source);
  assert.equal(near.gain,1);assert.ok(mid.gain>0&&mid.gain<near.gain);
  assert.equal(spatialMix(listener(-12),source).gain,0);
  assert.equal(near.pan,.85);assert.equal(spatialMix(listener(-1,EYE_HEIGHT,0,-1),source).pan,-.85);
  assert.equal(spatialMix(listener(0,EYE_HEIGHT,2),source).pan,0);
  const upper=spatialMix(listener(0,EYE_HEIGHT+3.25),source);
  assert.ok(upper.gain>0&&upper.gain<.5);
  assert.equal(spatialMix(listener(0,EYE_HEIGHT+6.5),source).gain,0);
  assert.equal(spatialMix(listener(0,EYE_HEIGHT+3.25),{...source,maxFloors:0}).gain,0);
  assert.equal(spatialMix(null,source).gain,0);
});
