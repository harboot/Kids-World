import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import {createRabbitHillScene} from '../areas/flower-garden/rabbit-hill-scene.js';
const make=()=>createRabbitHillScene(THREE,{signal:new AbortController().signal,reducedMotion:()=>false});
const step=(s,seconds)=>{for(let i=0;i<Math.ceil(seconds*20);i++)s.update(.05);};
const tap=(s,id)=>s.tapTargets.find(t=>t.id===id);

test('mushrooms grow 2x and return; flower stems toggle tall and short',()=>{
  const s=make(),m=tap(s,'grow-decor-mushrooms');
  assert.ok(m.onTap());step(s,1.3);assert.ok(Math.abs(m.object.scale.x-2)<.05);step(s,2);assert.equal(m.object.scale.x,1);
  const f=tap(s,'tap-stems-0'),stem=f.object.getObjectByName('Tall flower').children[0],h=stem.scale.y;
  f.onTap();step(s,1);assert.ok(stem.scale.y>h*2);f.onTap();step(s,1);assert.ok(Math.abs(stem.scale.y-h)<1e-6);
});
test('fence turns rainbow and back; picnic items float, hold, then land again',()=>{
  const s=make(),fence=tap(s,'rainbow-meadow-fence'),b=fence.object.children.find(c=>c.isInstancedMesh),c0=new THREE.Color();
  b.getColorAt(0,c0);const base=c0.getHex();
  fence.onTap();step(s,1.2);b.getColorAt(0,c0);assert.notEqual(c0.getHex(),base);
  fence.onTap();step(s,1.2);b.getColorAt(0,c0);assert.equal(c0.getHex(),base);
  const p=tap(s,'picnic-lift'),item=p.object.getObjectByName('Picnic item');
  p.onTap();step(s,2.6);assert.ok(item.position.y>.8);step(s,2);assert.ok(item.position.y>.8);step(s,3);assert.equal(item.position.y,0);
});
test('fallen apples are 2x on the ground and normal size in the basket',()=>{
  const s=make();tap(s,'hill-apple-tree').onTap();step(s,2);
  const a=tap(s,'tap-fallen-apple-0');assert.ok(Math.abs(a.object.scale.x-2)<1e-6);
  a.onTap();step(s,1);assert.ok(a.object.scale.x<1);
});
