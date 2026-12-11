import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import { createRabbitHillScene } from '../areas/flower-garden/rabbit-hill-scene.js';
import { createTapPicker } from '../core/tap-interactions.js';
import { createDragDrop, validateDragTargets } from '../core/drag-drop.js';

test('Rabbit Hill expanded activities: free carrot drop, tree shake and basket sweep', () => {
  const r=createRabbitHillScene(THREE,{touch:true,signal:{aborted:false},reducedMotion:()=>false,playCue:()=>{}});
  const camera=new THREE.PerspectiveCamera(r.config.framing.verticalFov,16/9,.07,115);
  camera.position.set(...r.config.position);camera.lookAt(...r.config.target);camera.updateMatrixWorld();
  r.scene.updateMatrixWorld(true);
  const bounds={left:0,top:0,width:800,height:450},canvas={getBoundingClientRect:()=>bounds};
  const screen=p=>{const v=p.clone().project(camera);return {clientX:(v.x+1)*400,clientY:(1-v.y)*225,pointerType:'touch'};};
  const tick=n=>{for(let i=0;i<n;i++)r.update(.1);};
  validateDragTargets(r.dragTargets,r.dropZones,[r.config]);
  const drag=createDragDrop(THREE,{canvas,camera});
  drag.setScene(r.config.id,r.dragTargets,r.dropZones);
  const carrot=r.tapTargets.find(t=>t.id==='tap-rabbit-carrot-1');
  assert.equal(carrot.onTap(),true);assert.equal(carrot.enabled(),false);
  tick(110);assert.equal(carrot.object.visible,true);assert.equal(carrot.enabled(),true);
  const tree=r.tapTargets.find(t=>t.id==='hill-apple-tree');
  const crown=tree.object.getWorldPosition(new THREE.Vector3());crown.y+=2.9;
  const hit=screen(crown),pick=createTapPicker(THREE,camera);
  assert.equal(pick(r.tapTargets,bounds,hit.clientX,hit.clientY,8)?.target,tree);
  for(let i=0;i<5;i++){assert.equal(tree.onTap(),true);assert.equal(r.scene.children.filter(o=>o.name.startsWith('Fallen apple')&&o.visible).length,i+1);tick(12);}
  assert.equal(tree.onTap(),false);
  const basket=r.dragTargets.find(t=>t.id==='hill-apple-basket');
  // Fallen apples are tapped into the basket one by one.
  for(const apple of r.tapTargets.filter(t=>t.id.startsWith('tap-fallen-apple-'))){assert.equal(apple.onTap(),true);assert.equal(apple.onTap(),false);tick(4);}
  tick(5);
  const stored=()=>basket.object.children.filter(x=>x.isGroup&&x.visible).length;
  assert.equal(stored(),5);
  tick(40);assert.equal(stored(),5);assert.equal(tree.onTap(),false);
  r.reset();assert.equal(stored(),0);assert.equal(carrot.object.visible,true);assert.ok(basket);
});

