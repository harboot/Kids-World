import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { createHumanoidCharacter } from '../core/humanoid/character-builder.js';
import { createEquipment, createAccessory } from '../core/humanoid/equipment.js';
import { createAccessory as labAccessory } from '../character-lab/geometry-engine.js';
import { createAnimationPlayer, actionDuration } from '../core/humanoid/animation.js';
import * as labAnimation from '../character-lab/animation-engine.js';
import { armoredHelmetSurfaces } from '../core/humanoid/headwear.js';
import * as labHeadwear from '../character-lab/headwear.js';
import { Group } from '../vendor/three.module.min.js';

const read = path => JSON.parse(readFileSync(new URL('../character-lab/samples/'+path+'.json', import.meta.url)));
const helmet = {version:1,id:'guard-helmet',name:'Guard helmet',socket:'head',
  headwear:{style:'full_helmet',color:'#a8272e',trimColor:'#d6ab50'},nodes:[]};

test('Lab compatibility exports are exactly the shared implementation', () => {
  assert.equal(labAccessory,createEquipment);
  assert.equal(createAccessory,createEquipment);
  assert.equal(labAnimation.createAnimationPlayer,createAnimationPlayer);
  assert.equal(labAnimation.actionDuration,actionDuration);
  assert.equal(labHeadwear.armoredHelmetSurfaces,armoredHelmetSurfaces);
});

test('NPC fitted equipment is opt-in, uses stable joints and restores original visibility', () => {
  const actor=createHumanoidCharacter({id:'guard',body:{preset:'muscular'}});
  const head=actor.joints.get('head'),chest=actor.joints.get('chest');
  const originalHead=actor.meshes.filter(m=>m.parent===head);
  const originalChest=actor.meshes.filter(m=>m.parent===chest);
  chest.name='custom NPC chest';
  const h=createEquipment(helmet,actor,{attach:false});
  const g=createEquipment(read('accessories/winter-jacket'),actor,{attach:false});
  try {
    assert.ok(originalHead.every(m=>m.visible));
    assert.ok(originalChest.every(m=>m.visible));
    h.attach();g.attach();
    assert.equal(h.root.parent,head);
    assert.ok(originalHead.every(m=>!m.visible));
    assert.ok(originalChest.every(m=>!m.visible));
    assert.ok(chest.children.some(m=>m.name==='winter jacket'));
  } finally {
    g.dispose();h.dispose();
    assert.ok(originalChest.every(m=>m.visible));
    assert.ok(originalHead.every(m=>m.visible));
    assert.equal(h.root.parent,null);
    assert.ok(!chest.children.some(m=>m.name==='winter jacket'));
    actor.dispose();
  }
});

test('shared animation is optional and can leave ground placement to the area',()=>{
  const actor=createHumanoidCharacter({id:'guard'});
  const placement=new Group();placement.position.y=-10;placement.add(actor.root);
  const clip=read('animations/walk');
  const player=createAnimationPlayer(actor,clip,{grounding:false});
  player.update(.2);
  assert.ok(Math.abs(actor.root.position.y)<1,'must not lift NPC toward world zero');
  player.select(read('animations/wave'));
  assert.equal(player.trigger(),true);
  player.update(.2);
  assert.ok(player.playingAction);
  actor.dispose();
});
