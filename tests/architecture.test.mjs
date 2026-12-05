import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { test } from 'node:test';
import * as THREE from '../vendor/three.module.min.js';
import { createView } from '../core/renderer.js';

async function javascriptModules(directory) {
  const files = await readdir(directory, { recursive: true });
  return files.filter(file => file.endsWith('.js')).map(file => new URL(file, directory));
}

test('Core is independent of the area implementations and registration entry', async () => {
  for (const url of await javascriptModules(new URL('../core/', import.meta.url))) {
    const source = await readFile(url, 'utf8');
    assert.doesNotMatch(source, /\b(?:from|import)\s*(?:\(\s*)?['"](?:\.\.\/)+(?:areas\/|game\.js['"])/, url.pathname);
  }
});

test('area modules leave visibility, and the shared HUD to their owners', async () => {
  for (const url of await javascriptModules(new URL('../areas/', import.meta.url))) {
    const source = await readFile(url, 'utf8');
    assert.doesNotMatch(source, /['"](?:\.\.\/)+core\/(?:game|renderer|hud|drone-view|coordinate-picker|interaction-clearance)\.js['"]/, url.pathname);
    assert.doesNotMatch(source, /['"`]#?(?:objective|mission-(?:hud|summary|panel|list|hint|inventory|toast)(?:-text)?|drone-(?:panel|marker|coordinates))['"`]/, url.pathname);
    for (const value of Object.values(await import(url))) {
      if (typeof value?.load !== 'function' || typeof value.title !== 'string') continue;
      assert.equal(Object.hasOwn(value, 'show'), false, url.pathname);
      assert.equal(Object.hasOwn(value, 'hidden'), false, url.pathname);
    }
  }
});

test('context loss fences renderer calls and renderer disposal is idempotent', t => {
  let observed = 0;
  let resized = 0;
  let rendered = 0;
  let closed = 0;
  let loss = 0;
  for (const [name,value] of Object.entries({window:new EventTarget(), ResizeObserver:class {observe(){} disconnect(){observed++;}}})) {
    const previous=Object.getOwnPropertyDescriptor(globalThis,name);
    Object.defineProperty(globalThis,name,{configurable:true,value});
    t.after(()=>previous?Object.defineProperty(globalThis,name,previous):delete globalThis[name]);
  }
  class Renderer {
    shadowMap = {};
    renderLists = { dispose() {} };
    setSize() { resized++; }
    setPixelRatio() {}
    render() { rendered++; }
    dispose() { closed++; }
  }
  const canvas = Object.assign(new EventTarget(), { clientWidth: 800, clientHeight: 400 });
  const view = createView({ ...THREE, WebGLRenderer: Renderer }, { game: {}, canvas, contextLost() { loss++; } });
  assert.equal(view.render(new THREE.Scene(), true), true);
  canvas.dispatchEvent(new Event('webglcontextlost', { cancelable: true }));
  canvas.dispatchEvent(new Event('webglcontextlost', { cancelable: true }));
  window.dispatchEvent(new Event('resize'));
  assert.equal(view.render(new THREE.Scene(), true), false);
  view.dispose();
  view.dispose();
  assert.deepEqual([rendered, resized, observed, closed, loss], [1, 1, 1, 1, 1]);
});

test('object previews render once on the same renderer without disposing live model resources',t=>{
  const renders=[],copies=[];
  for(const [name,value] of Object.entries({window:new EventTarget(),ResizeObserver:class{observe(){} disconnect(){}}})){
    const previous=Object.getOwnPropertyDescriptor(globalThis,name);
    Object.defineProperty(globalThis,name,{configurable:true,value});
    t.after(()=>previous?Object.defineProperty(globalThis,name,previous):delete globalThis[name]);
  }
  class Renderer{
    shadowMap={};renderLists={dispose(){}};setSize(){}setPixelRatio(){}
    render(scene){renders.push(scene);}dispose(){}
  }
  const canvas=Object.assign(new EventTarget(),{clientWidth:800,clientHeight:450,width:800,height:450});
  const view=createView({...THREE,WebGLRenderer:Renderer},{game:{},canvas});
  const live=new THREE.Scene(),model=new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshBasicMaterial());live.add(model);
  model.visible=false;
  let disposed=0;model.geometry.addEventListener('dispose',()=>disposed++);
  const target={width:1,height:1,getContext:()=>({drawImage(...args){copies.push(args);}})};
  view.requestObjectPreview(model,target);
  view.render(live,true);
  assert.equal(renders.length,2);assert.equal(renders[1],live);
  assert.equal(renders[0].children[0].geometry,model.geometry);
  assert.equal(renders[0].children[0].visible,true);
  assert.equal(model.visible,false);assert.equal(model.parent,live);assert.equal(disposed,0);
  assert.equal(target.width,192);assert.equal(copies.length,1);
  view.render(live,true);assert.equal(renders.length,3);
  view.requestObjectPreview(model,target);view.cancelObjectPreview();view.render(live,true);
  assert.equal(renders.length,4);assert.equal(copies.length,1);
  view.dispose();assert.equal(disposed,0);
});


test('preview ignores hidden descendants and distant inactive instance transforms',async()=>{
  const {createObjectPreviewCamera}=await import('../core/renderer.js');
  const model=new THREE.Group(),geometry=new THREE.BoxGeometry(),material=new THREE.MeshBasicMaterial();
  model.add(new THREE.Mesh(geometry,material));
  const hidden=new THREE.Group();hidden.visible=false;
  const effect=new THREE.InstancedMesh(geometry,material,1);
  effect.setMatrixAt(0,new THREE.Matrix4().makeTranslation(100,100,100));hidden.add(effect);
  const original=createObjectPreviewCamera(THREE,model,16/9);
  model.add(hidden);
  const camera=createObjectPreviewCamera(THREE,model,16/9);
  assert.equal(camera.left,original.left);assert.equal(camera.top,original.top);
  assert.deepEqual(camera.position.toArray(),original.position.toArray());
  assert.equal(hidden.visible,false);
});
