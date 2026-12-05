import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from '../vendor/three.module.min.js';
import { createObjectQueue, createQueuedGroundItem, validateObjectQueue } from '../core/object-queue.js';
import { createObjectQueuePanel } from '../core/object-queue-panel.js';
import { createGroundPlacement, createObjectPlacement } from '../core/object-placement.js';

function fixture(){
  const scene=new THREE.Scene(),surface=new THREE.Mesh(new THREE.PlaneGeometry(20,20).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial());
  scene.add(surface);
  const constrainPosition=createGroundPlacement({ground:()=>0,minZ:-4,maxZ:4,horizontalLimit:()=>5});
  const placement=createObjectPlacement(THREE,constrainPosition);
  const items=['a','b'].map(id=>{
    const object=new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshBasicMaterial());scene.add(object);
    placement.register(object,.5);
    return createQueuedGroundItem({id,object,surface,placement,constrainPosition,margin:.5});
  });
  return {scene,items,surface};
}
const hit=(x,z)=>({point:new THREE.Vector3(x,0,z)});
test('one item at a time, invalid drop stays queued, collision snapping, completion and reset',()=>{
  const {scene,items}=fixture();validateObjectQueue(items,scene);
  const changes=[],q=createObjectQueue(items,{onChange:item=>changes.push(item?.id??null)});
  assert.equal(q.remaining,2);assert.ok(items.every(i=>!i.object.visible));
  assert.equal(q.place(items[1],hit(0,0)),false);
  assert.equal(q.place(items[0],hit(20,0)),false);
  assert.equal(q.current,items[0]);assert.equal(q.place(items[0],hit(0,0)),true);
  assert.equal(items[0].object.visible,true);assert.equal(q.current,items[1]);
  assert.equal(q.place(items[1],hit(0,0)),true);
  assert.ok(items[0].object.position.distanceTo(items[1].object.position)>=1-1e-6);
  assert.equal(q.current,null);assert.equal(q.remaining,0);
  q.reset();assert.ok(items.every(i=>!i.object.visible));
  assert.deepEqual(changes,['a','b',null,'a']);
  q.close();assert.ok(items.every(i=>i.object.visible));assert.equal(q.current,null);
});
test('invalid queue descriptions and foreign model ownership are rejected',()=>{
  const {scene,items}=fixture();
  assert.throws(()=>validateObjectQueue([items[0],items[0]],scene),TypeError);
  assert.throws(()=>validateObjectQueue(items,new THREE.Scene()),TypeError);
  assert.throws(()=>validateObjectQueue([{...items[0],place:null}],scene),TypeError);
});
test('HUD drags the current preview, rejects outside drop, hides on final placement',()=>{
  const {items}=fixture();
  class Element extends EventTarget {hidden=true;width=1;height=1;style={};setAttribute(){}getContext(){return {drawImage(){}}}}
  const game=new Element(),elements=new Map();
  game.querySelector=id=>{if(!elements.has(id))elements.set(id,new Element());return elements.get(id);};
  const canvas={getBoundingClientRect:()=>({left:0,top:0,width:800,height:450})};
  const camera=new THREE.PerspectiveCamera(62,800/450,.1,100);camera.position.set(0,4,9);camera.lookAt(0,0,0);camera.updateMatrixWorld();
  game.ownerDocument={elementFromPoint:()=>canvas};
  let active=true,accepted=0,previews=[];
  const view={requestObjectPreview(object,target){previews.push(object);target.width=target.height=192;},cancelObjectPreview(){},invalidate(){}};
  const panel=createObjectQueuePanel(THREE,{game,canvas,camera,view,enabled:()=>active,onAccepted:()=>accepted++});
  panel.mount(items);
  const box=game.querySelector('#object-queue'),ghost=game.querySelector('#object-queue-ghost');
  function pointer(type,x,y){box.dispatchEvent(Object.assign(new Event(type,{cancelable:true}),{pointerId:1,button:0,isPrimary:true,clientX:x,clientY:y}));}
  pointer('pointerdown',30,420);assert.equal(ghost.hidden,false);
  pointer('pointerup',900,450);assert.equal(accepted,0);assert.equal(ghost.hidden,true);
  pointer('pointerdown',30,420);active=false;pointer('pointerup',400,225);assert.equal(accepted,0);
  active=true;pointer('pointerdown',30,420);pointer('pointerup',400,225);
  assert.equal(accepted,1);assert.equal(previews.length,2);assert.equal(box.hidden,false);
  pointer('pointerdown',30,420);pointer('pointerup',480,225);
  assert.equal(accepted,2);assert.equal(box.hidden,true);
  panel.dispose();
});
