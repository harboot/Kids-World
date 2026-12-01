import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { createHumanoidCharacter } from '../core/humanoid/character-builder.js';
import { createNpcCostume,npcAccessoryScale } from '../core/humanoid/costume.js';
const sword=JSON.parse(readFileSync(new URL('../character-lab/samples/accessories/sword.json',import.meta.url)));
const make=()=>createHumanoidCharacter({body:{preset:'muscular',height:2.1,handSize:1.2}});

test('armor and gloves fit joint geometry, retain grip scaling and restore visibility',()=>{
  const actor=make(),hand=actor.meshes.filter(m=>m.userData.humanoidPart==='hand');
  const costume=createNpcCostume(actor,{armor:{},gloves:{},cape:{},accessories:[{asset:sword}]});
  try{
    assert.equal(costume.meshes.find(m=>m.name==='armor breastplate').parent,actor.joints.get('chest'));
    assert.equal(costume.meshes.find(m=>m.name==='armor bracer').parent,actor.joints.get('leftElbow'));
    assert.ok(hand.every(m=>!m.visible));
    assert.equal(costume.handles[0].root.scale.x,npcAccessoryScale(actor,sword.socket,'socket'));
    assert.equal(costume.handles[0].root.parent,actor.sockets.get(sword.socket));
    const cape=costume.meshes.find(m=>m.name==='fitted cape'),g=cape.geometry;
    const before=Array.from(g.attributes.position.array);costume.update(.9);
    assert.equal(cape.geometry,g);assert.notDeepEqual(Array.from(g.attributes.position.array),before);
    assert.ok(g.attributes.normal.array.every(Number.isFinite));
    assert.throws(()=>createNpcCostume(actor,{}),/previous NPC costume/);
  }finally{
    costume.dispose();costume.dispose();
    assert.ok(hand.every(m=>m.visible));
    assert.ok(costume.meshes.every(m=>m.parent===null));
    assert.equal(actor.sockets.get(sword.socket).children.length,0);
    actor.dispose();
  }
});

test('dress follows posed legs without replacing their joints or geometry',()=>{
  const actor=make(),original=actor.meshes.slice(),costume=createNpcCostume(actor,{dress:{color:'#704ead',trimColor:'#e5c985'}});
  try{
    const skirt=costume.meshes.find(m=>m.name==='fitted dress skirt');
    const a=Array.from(skirt.geometry.attributes.position.array);
    actor.joints.get('leftHip').rotation.x=.6;costume.update();
    const b=Array.from(skirt.geometry.attributes.position.array);
    assert.equal(skirt.parent,actor.joints.get('hips'));
    assert.deepEqual(a.slice(0,48),b.slice(0,48),'waist remains fixed');
    assert.notDeepEqual(a.slice(48),b.slice(48),'lower skirt follows pose');
    assert.ok(b.every(Number.isFinite));
    assert.deepEqual(actor.meshes,original);
  }finally{costume.dispose();assert.ok(original.every(m=>m.visible));actor.dispose();}
});

test('failed equipment creation rolls back all costume changes',()=>{
  const actor=make(),hand=actor.meshes.filter(m=>m.userData.humanoidPart==='hand');
  assert.throws(()=>createNpcCostume(actor,{gloves:{},accessories:[{asset:sword,scale:-1}]}),/scale/);
  assert.ok(hand.every(m=>m.visible));
  const again=createNpcCostume(actor,{gloves:{side:'left'}});
  again.dispose();actor.dispose();
});

test('robe and fitted headwear are composable and restore original meshes on disposal',()=>{
  const actor=make(),before=actor.meshes.slice();
  const helmet={version:1,id:'robe-hood',name:'Hood',socket:'head',headwear:{style:'hood',color:'#473965'},nodes:[]};
  const costume=createNpcCostume(actor,{robe:{color:'#473965'},headwear:helmet});
  try {
    assert.ok(costume.meshes.some(m=>m.name==='fitted robe skirt'));
    assert.equal(costume.handles[1].root.parent,actor.joints.get('head'));
    assert.ok(before.some(m=>m.userData.humanoidPart==='hair'&&!m.visible));
  } finally {
    costume.dispose();assert.ok(before.every(m=>m.visible));actor.dispose();
  }
});

test('fitted garment and footwear reuse the shared body generator',()=>{
  const actor=make(),feet=actor.meshes.filter(m=>m.userData.humanoidPart==='foot');
  const garment={version:1,id:'uniform',name:'Uniform and boots',socket:'chest',
    garment:{style:'long_sleeve_shirt',color:'#354d42',footwear:{style:'boots',color:'#40362f'}},nodes:[]};
  const costume=createNpcCostume(actor,{garment});
  try {
    assert.ok(feet.every(m=>!m.visible));
    assert.ok(actor.joints.get('leftAnkle').children.some(m=>m.visible&&m.name==='boot upper'));
  } finally {costume.dispose();assert.ok(feet.every(m=>m.visible));actor.dispose();}
});
