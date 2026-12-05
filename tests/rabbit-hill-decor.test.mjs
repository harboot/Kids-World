import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import { createRabbitHillScene } from '../areas/flower-garden/rabbit-hill-scene.js';
import { validateDragTargets } from '../core/drag-drop.js';

test('rabbit bounds and grouped movable picnic decorations',()=>{
  const r=createRabbitHillScene(THREE,{touch:true,signal:{aborted:false},reducedMotion:()=>false,playCue:()=>{}});
  validateDragTargets(r.dragTargets,r.dropZones,[r.config]);
  const rd=r.dragTargets.find(t=>t.id==='move-rabbit-0'),rz=r.dropZones.find(t=>t.id==='rabbit-reposition-ground');
  const original=rd.object.position.clone();
  const accepted=rz.onDrop(rd,{point:new THREE.Vector3(21,0,-17)});
  if(!accepted)assert.ok(rd.object.position.distanceTo(original)<.001);
  assert.ok(rd.object.position.x<=8.5&&rd.object.position.z>=-4.5);
  const pic=r.dragTargets.find(t=>t.id==='picnic-set'),dz=r.dropZones.find(t=>t.id==='decor-ground'),home=pic.object.position.clone();
  assert.equal(dz.onDrop(pic,{point:new THREE.Vector3(-.4,0,-.4)}),true);
  assert.ok(pic.object.position.distanceTo(home)>1);assert.ok(pic.object.children.length>0);
  assert.equal(r.dragTargets.filter(t=>t.id.startsWith('decor-')).length,4);
  r.reset();assert.ok(pic.object.position.distanceTo(home)<.001);
});


test('both flower pots independently water, follow their root and can be watered repeatedly',()=>{
  const cues=[];
  const r=createRabbitHillScene(THREE,{touch:true,signal:{aborted:false},reducedMotion:()=>false,playCue:(notes,source)=>cues.push({notes,source})});
  const pots=r.tapTargets.filter(t=>t.id.startsWith('water-decor-'));
  assert.equal(pots.length,2);
  const effects=pots.map(t=>t.object.getObjectByName(t.id.slice(6)+' watering droplets'));
  assert.ok(effects.every(e=>e.isInstancedMesh&&!e.visible));
  pots[0].object.visible=false;assert.equal(pots[0].onTap(),false);
  pots[0].object.visible=true;assert.equal(pots[0].onTap(),true);
  assert.equal(pots[0].onTap(),false);assert.equal(effects[0].visible,true);assert.equal(effects[1].visible,false);
  assert.equal(pots[1].onTap(),true);assert.equal(effects[1].visible,true);
  assert.equal(cues.length,2);assert.equal(cues[0].notes[0][1].wave,'noise');
  assert.ok(Number.isFinite(cues[0].source.eyeY));
  const before=new THREE.Matrix4(),after=new THREE.Matrix4();effects[0].getMatrixAt(0,before);
  r.update(.2);effects[0].getMatrixAt(0,after);assert.notDeepEqual(before.elements,after.elements);
  const target=r.dragTargets.find(t=>t.object===pots[0].object),zone=r.dropZones.find(z=>z.id==='decor-ground');
  assert.equal(zone.onDrop(target,{point:new THREE.Vector3(0,0,1)}),true);
  assert.equal(effects[0].parent,target.object);
  for(let i=0;i<20;i++)r.update(.1);
  assert.ok(effects.every(e=>!e.visible));assert.equal(pots[0].onTap(),true);
  r.reset();assert.ok(effects.every(e=>!e.visible));
});
