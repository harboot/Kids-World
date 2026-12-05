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
  assert.equal(r.dragTargets.filter(t=>t.id.startsWith('decor-')).length,8);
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

test('two nonblocking flower groups, two shrubs, tree hive and repeatable worm reveal',()=>{
  const r=createRabbitHillScene(THREE,{signal:{aborted:false},reducedMotion:()=>false});
  const zone=r.dropZones.find(t=>t.id==='decor-ground');
  const flowers=r.dragTargets.filter(t=>t.id.startsWith('decor-flower-clump-'));
  const shrubs=r.dragTargets.filter(t=>t.id.startsWith('decor-shrub-'));
  assert.equal(flowers.length,2);assert.equal(shrubs.length,2);
  assert.ok([...flowers,...shrubs].every(t=>r.objectQueue.some(e=>e.id===t.id)));
  const rock=r.dragTargets.find(t=>t.id==='decor-rocks');
  const spot=rock.object.position.clone();
  assert.equal(zone.onDrop(flowers[0],{point:spot}),true);
  assert.ok(flowers[0].object.position.distanceTo(spot)<1e-6);
  assert.equal(zone.onDrop(rock,{point:spot}),true);
  assert.ok(rock.object.position.distanceTo(spot)<1e-6);
  const lift=r.tapTargets.find(t=>t.id==='lift-decor-rocks'),worm=rock.object.getObjectByName('Worm emerging from soil'),cover=rock.object.getObjectByName('Liftable rock');
  assert.equal(worm.visible,false);assert.equal(lift.onTap(),true);
  r.update(1);assert.ok(worm.visible&&cover.position.x<-.9&&Math.abs(cover.position.y)<.25);
  const x=worm.children.at(-1).position.x;r.update(.2);assert.notEqual(worm.children.at(-1).position.x,x);
  const hive=r.tapTargets.find(t=>t.id==='hill-beehive'),tree=r.dragTargets.find(t=>t.id==='hill-tree-0').object;
  assert.equal(hive.object.parent,tree);
  const bees=tree.children.filter(t=>t.name.startsWith('Hive bee '));
  assert.equal(bees.length,3);assert.ok(bees.every(t=>!t.visible));
  assert.equal(hive.onTap(),true);r.update(1);assert.ok(bees.every(t=>t.visible));
  const snapshot=r.captureState();r.reset();assert.ok(bees.every(t=>!t.visible));assert.equal(worm.visible,false);
  r.restoreState(snapshot);assert.ok(bees.every(t=>t.visible));assert.equal(worm.visible,true);
  for(let i=0;i<50;i++)r.update(.1);
  assert.ok(bees.every(t=>!t.visible));assert.equal(worm.visible,false);assert.equal(cover.position.x,0);
  assert.equal(hive.onTap(),true);assert.equal(lift.onTap(),true);
});

test('batched shadows follow large objects and visibility, not picnic or flowers',()=>{
  const r=createRabbitHillScene(THREE,{signal:{aborted:false},reducedMotion:()=>false});
  const overlay=r.scene.getObjectByName('Rabbit Hill soft object shadows');
  assert.ok(overlay.isMesh&&overlay.material.transparent&&!overlay.material.depthWrite);
  const buffer=overlay.geometry.attributes.position;
  const values=()=>Array.from(buffer.array);
  const before=values();
  const flower=r.dragTargets.find(t=>t.id==='decor-flower-clump-0').object;
  const picnic=r.dragTargets.find(t=>t.id==='picnic-set').object;
  flower.position.x+=.5;picnic.position.x+=.5;r.update(0);
  assert.deepEqual(values(),before);
  const tree=r.dragTargets.find(t=>t.id==='hill-tree-0').object;
  tree.position.x+=.5;r.update(0);assert.notDeepEqual(values(),before);
  tree.visible=false;r.update(0);
  assert.ok(buffer.array.slice(0,81*3).every(x=>x===0));
  tree.visible=true;r.update(0);
  assert.ok(buffer.array.slice(0,81*3).some(x=>x!==0));
  const rock=r.tapTargets.find(t=>t.id==='lift-decor-rocks');
  const prior=values();rock.onTap();r.update(.9);
  assert.notDeepEqual(values(),prior);
  assert.equal(overlay.geometry.attributes.position,buffer);
});
