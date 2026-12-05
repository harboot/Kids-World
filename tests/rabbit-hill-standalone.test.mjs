import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import { createRabbitHillScene } from '../areas/flower-garden/rabbit-hill-scene.js';
import { createTapPicker } from '../core/tap-interactions.js';
import { createDragDrop, validateDragTargets } from '../core/drag-drop.js';
import { validateInteractiveScenes } from '../core/interactive-scenes.js';

test('standalone Rabbit Hill uses local world and repeatable interactions in landscape', () => {
  const rabbit=createRabbitHillScene(THREE,{touch:true,signal:{aborted:false},reducedMotion:()=>false,playCue:()=>{}});
  assert.equal(rabbit.config.renderScene,rabbit.scene);
  validateInteractiveScenes([rabbit.config]);
  validateDragTargets(rabbit.dragTargets,rabbit.dropZones,[rabbit.config]);
  const camera=new THREE.PerspectiveCamera(rabbit.config.framing.verticalFov,16/9,.07,115);
  camera.position.set(...rabbit.config.position);camera.lookAt(...rabbit.config.target);camera.updateMatrixWorld();
  rabbit.scene.updateMatrixWorld(true);
  const bounds={left:0,top:0,width:800,height:450};
  const canvas={getBoundingClientRect:()=>bounds};
  const screen=p=>{const v=p.clone().project(camera);return {clientX:(v.x+1)*400,clientY:(1-v.y)*225,pointerType:'touch'};};
  const pick=createTapPicker(THREE,camera);
  for(const t of rabbit.tapTargets.filter(t=>t.id.startsWith('rabbit-'))){
    const p=t.object.getWorldPosition(new THREE.Vector3());p.y+=.7;
    const at=screen(p);assert.equal(pick(rabbit.tapTargets,bounds,at.clientX,at.clientY,8)?.target,t);
  }
  const drag=createDragDrop(THREE,{canvas,camera});
  drag.setScene(rabbit.config.id,rabbit.dragTargets,rabbit.dropZones);
  const t=rabbit.dragTargets[1], start=screen(t.object.getWorldPosition(new THREE.Vector3())), end=screen(new THREE.Vector3(0,.65,0));
  assert.ok(start.clientY<380);
  drag.prepare(start);drag.move(end);assert.equal(drag.active,true);drag.cancel();assert.equal(t.object.visible,true);
  for(let cycle=0;cycle<2;cycle++){
    drag.prepare(start);drag.move(end);assert.equal(drag.active,true);drag.finish(end);
    assert.equal(t.object.visible,false);
    for(let i=0;i<110;i++)rabbit.update(.1);
    assert.equal(t.object.visible,true);
  }
});

