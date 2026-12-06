import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import {createWindmillMeadowScene} from '../areas/flower-garden/windmill-meadow-scene.js';
import {meadowMusic,meadowSounds} from '../areas/flower-garden/windmill-meadow-audio.js';
import {createObjectQueue} from '../core/object-queue.js';
const advance=(r,t)=>{for(let i=0;i<Math.ceil(t*60);i++)r.update(1/60);};
const tap=(r,id)=>r.tapTargets.find(t=>t.id==='tap-meadow-'+id);
function setup(){const cues=[],r=createWindmillMeadowScene(THREE,{playCue:(notes,position)=>cues.push({notes,position})});const q=createObjectQueue(r.objectQueue);while(q.current)assert.ok(q.place(q.current,{point:q.current.object.position.clone()}));return {r,cues};}
test('meadow has its own score and distinct positional cues for every placed tap target',()=>{
  const {r,cues}=setup();assert.equal(r.music,meadowMusic);
  for(const [id,key] of Object.entries({sheep:'sheep',lamb:'lamb','tree-1':'birds','tree-2':'birds','sunflowers-1':'bloom','sunflowers-2':'bloom','flowers-butterfly':'butterfly',mushrooms:'mushrooms',windmill:'windmill',pinwheels:'pinwheels','swing-tree':'swing','kite-child':'kite','wind-chimes':'chimes',scarecrow:'scarecrow'})){
    const target=tap(r,id);assert.ok(target.silent);assert.ok(target.onTap(),id);
    assert.equal(cues.at(-1).notes,meadowSounds[key]);assert.equal(cues.at(-1).position.x,target.object.position.x);
  }
  const count=cues.length;assert.equal(tap(r,'wind-chimes').onTap(),false);assert.equal(cues.length,count);
  advance(r,13);assert.ok(cues.some(c=>c.notes===meadowSounds.kiteLand));
});
test('ambient cues follow the sky and feeding plays distinct grass and chewing sounds',()=>{
  const {r,cues}=setup();advance(r,5.1);assert.equal(cues.at(-1).notes,meadowSounds.breeze);
  assert.ok(tap(r,'sun').onTap());assert.equal(cues.at(-1).notes,meadowSounds.sunset);
  advance(r,7.1);assert.equal(cues.at(-1).notes,meadowSounds.crickets);
  assert.ok(tap(r,'moon').onTap());assert.equal(cues.at(-1).notes,meadowSounds.sunrise);
  const source=r.dragTargets.find(t=>t.id==='meadow-grass-food'),zone=r.dropZones.find(z=>z.id==='meadow-grass-drop');
  const point=tap(r,'sheep').object.position.clone().add(new THREE.Vector3(0,0,.35));
  assert.ok(zone.onDrop(source,{point}));assert.equal(cues.at(-1).notes,meadowSounds.grass);
  advance(r,2.1);assert.equal(cues.filter(c=>c.notes===meadowSounds.eat).length,2);
});
