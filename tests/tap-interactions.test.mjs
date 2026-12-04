import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import { validateTapTargets, createTapPicker, createTapInteractions } from '../core/tap-interactions.js';

function fixture() {
  const camera = new THREE.PerspectiveCamera(60, 1, .1, 100);
  camera.position.z = 5;
  camera.updateMatrixWorld();
  const parent = new THREE.Group();
  const box = new THREE.Mesh(new THREE.BoxGeometry(1,1,1), new THREE.MeshBasicMaterial());
  parent.add(box);
  const target = { id: 'box', sceneId: 'one', object: parent, onTap() {} };
  const bounds = {left: 10, top: 20, width: 100, height: 100};
  return { camera, parent, box, target, bounds };
}

test('raycasting resolves nested mesh to target, ignores invisible objects and respects layers', () => {
  const { camera, parent, box, target, bounds } = fixture();
  const pick = createTapPicker(THREE, camera);
  assert.equal(pick([target], bounds, 60,70).target, target);
  assert.equal(pick([target], bounds, 12,22), null);
  parent.visible = false;
  assert.equal(pick([target], bounds, 60,70), null);
  parent.visible = true;
  box.layers.set(2);
  assert.equal(pick([target], bounds, 60,70), null);
  box.layers.set(0);
  target.enabled = () => false;
  assert.equal(pick([target], bounds, 60,70), null);
  assert.throws(() => validateTapTargets([target,target], [{id:'one'}]), TypeError);
  assert.throws(() => validateTapTargets([target], [{id:'two'}]), TypeError);
});

test('one pointer release, drag rejection, fade and scene cleanup', () => {
  const { camera, target, bounds } = fixture();
  const canvas = new EventTarget();
  canvas.getBoundingClientRect = () => bounds;
  let enabled = true, actions = 0;
  const tap = createTapInteractions(THREE, { canvas, camera, enabled: () => enabled, runAction: () => actions++ });
  function event(type, x = 60, y = 70, pointerId = 1) {
    const e = new Event(type, {cancelable:true});
    Object.assign(e, {pointerId, clientX:x, clientY:y, button:0, isPrimary:true, pointerType:'touch'});
    canvas.dispatchEvent(e);
  }
  tap.setScene('one',[target]);
  event('pointerdown'); event('pointerup'); event('pointerup');
  assert.equal(actions,1);
  event('pointerdown'); event('pointermove',90,70); event('pointerup');
  assert.equal(actions,1);
  event('pointerdown'); enabled=false; event('pointerup'); enabled=true;
  event('pointerdown'); tap.setScene('two',[target]); event('pointerup');
  event('pointerdown'); event('pointerup');
  assert.equal(actions,1);
  tap.setScene('one',[target]); event('pointerdown'); event('pointercancel'); event('pointerup');
  assert.equal(actions,1);
  event('pointerdown'); tap.clear(); event('pointerup');
  assert.equal(actions,1);
  tap.dispose();
});

test('double tap consumes single action; drag and scene change cancel pending taps', async () => {
  const {camera,target,bounds}=fixture();
  const canvas=new EventTarget();canvas.getBoundingClientRect=()=>bounds;
  let actions=0,zooms=0;
  const tap=createTapInteractions(THREE,{canvas,camera,enabled:()=>true,runAction:()=>actions++,
    onDoubleTap(x,y){assert.equal(x,.5);assert.equal(y,.5);zooms++;}});
  const event=(type,x=60,y=70)=>{
    const e=new Event(type,{cancelable:true});
    Object.assign(e,{pointerId:1,clientX:x,clientY:y,button:0,isPrimary:true,pointerType:'touch'});
    canvas.dispatchEvent(e);
  };
  const click=()=>{event('pointerdown');event('pointerup');};
  tap.setScene('one',[target]);click();click();assert.equal(zooms,1);assert.equal(actions,0);
  click();tap.setScene('two',[]);await new Promise(resolve=>setTimeout(resolve,320));assert.equal(actions,0);
  tap.setScene('one',[target]);click();event('pointerdown');event('pointermove',90,70);event('pointerup');
  await new Promise(resolve=>setTimeout(resolve,320));assert.equal(actions,0);
  click();await new Promise(resolve=>setTimeout(resolve,320));assert.equal(actions,1);
  tap.dispose();
});
