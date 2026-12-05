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
  const carrot=r.dragTargets[1], start=screen(carrot.object.getWorldPosition(new THREE.Vector3()));
  const outsideOldZone=screen(new THREE.Vector3(4.3,.1,2.8));
  drag.prepare(start);drag.move(outsideOldZone);assert.equal(drag.active,true);
  drag.finish(outsideOldZone);assert.equal(carrot.object.visible,false);
  tick(110);assert.equal(carrot.object.visible,true);
  const tree=r.tapTargets.find(t=>t.id==='hill-apple-tree');
  const crown=tree.object.getWorldPosition(new THREE.Vector3());crown.y+=2.9;
  const hit=screen(crown),pick=createTapPicker(THREE,camera);
  assert.equal(pick(r.tapTargets,bounds,hit.clientX,hit.clientY,8)?.target,tree);
  for(let i=0;i<5;i++){assert.equal(tree.onTap(),true);assert.equal(r.scene.children.filter(o=>o.name.startsWith('Fallen apple')&&o.visible).length,i+1);tick(12);}
  assert.equal(tree.onTap(),false);
  const basket=r.dragTargets.find(t=>t.id==='hill-apple-basket');
  const grab=basket.object.getWorldPosition(new THREE.Vector3());grab.y+=.3;
  drag.prepare(screen(grab));
  const fallen=r.scene.children.filter(o=>o.name.startsWith('Fallen apple')).map(o=>o.position.clone());
  for(const {x,z} of fallen){
    drag.move(screen(new THREE.Vector3(x,.1,z)));assert.equal(drag.active,true);tick(4);
  }
  drag.finish(screen(fallen[fallen.length-1]));tick(5);
  const stored=()=>basket.object.children.filter(x=>x.isGroup&&x.visible).length;
  assert.equal(stored(),5);
  tick(40);assert.equal(stored(),5);assert.equal(tree.onTap(),false);
  r.reset();assert.equal(stored(),0);assert.equal(carrot.object.visible,true);
});

