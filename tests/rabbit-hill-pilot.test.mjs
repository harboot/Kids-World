import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import { addRabbits } from '../areas/flower-garden/garden-rabbits.js';
import { createGardenBatcher } from '../areas/flower-garden/garden-batches.js';
import { createGardenScenes } from '../areas/flower-garden/garden-scenes.js';
import { createTerrain } from '../areas/flower-garden/garden-terrain.js';
import { createDragDrop, validateDragTargets } from '../core/drag-drop.js';

test('Rabbit Hill: real scene raycast, ground feeding, return and refill without a mission', () => {
  const scene = new THREE.Scene(), ground = createTerrain(45,58).getTerrainHeight;
  const config = createGardenScenes(ground)[0], camera = new THREE.PerspectiveCamera(62,16/9,.1,100);
  camera.position.set(...config.position); camera.lookAt(...config.target); camera.updateMatrixWorld();
  const mesh = (g,m,x,y,z,w,h,d,p=scene) => {
    const o = new THREE.Mesh(g,m); o.position.set(x,y,z); o.scale.set(w,h,d); p.add(o); return o;
  };
  let cues=0, missions=0;
  const rabbits=addRabbits(THREE,{scene,mesh,box:new THREE.BoxGeometry(),facet:new THREE.IcosahedronGeometry(1,0),
    matte:color=>new THREE.MeshLambertMaterial({color}),obstacles:[],collision:()=>({}),getTerrainHeight:ground,
    playerRadius:.34,signal:{aborted:false},reducedMotion:()=>false,feedRabbits:()=>missions++,
    batchParts:createGardenBatcher(THREE),playCue:()=>cues++});
  rabbits.reset(); scene.updateMatrixWorld(true);
  validateDragTargets(rabbits.dragTargets,rabbits.dropZones,[config]);
  const canvas={getBoundingClientRect:()=>({left:0,top:0,width:800,height:450})};
  const screen=o=>{const v=o.getWorldPosition(new THREE.Vector3()).project(camera);return {clientX:(v.x+1)*400,clientY:(1-v.y)*225,pointerType:'touch'};};
  const source=rabbits.dragTargets[1], s=screen(source.object);
  const target=new THREE.Object3D();target.position.set(16.5,ground(16.5,10.8),10.8);const d=screen(target);
  const drag=createDragDrop(THREE,{canvas,camera});
  drag.setScene(config.id,rabbits.dragTargets,rabbits.dropZones);
  assert.ok(s.clientY>0 && s.clientY<400,'foreground carrot is above bottom HUD');
  drag.prepare(s);drag.move(d);assert.equal(drag.active,true);drag.cancel();assert.equal(source.object.visible,true);
  for(let cycle=0;cycle<2;cycle++){
    drag.prepare(s);drag.move(d);assert.equal(drag.active,true);drag.finish(d);
    assert.equal(rabbits.feeding,true);assert.equal(source.object.visible,false);
    for(let i=0;i<110;i++)rabbits.update(.1,null);
    assert.equal(source.object.visible,true);assert.equal(rabbits.feeding,false);
  }
  assert.equal(missions,0);assert.ok(cues>0);
  rabbits.tapTargets[0].onTap();assert.ok(cues>2);
  rabbits.reset();assert.equal(source.object.visible,true);
});
