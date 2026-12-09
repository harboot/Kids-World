import { createWallMount } from '../core/room/wall-mount.js';
import { createDragDrop } from '../core/drag-drop.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from '../vendor/three.module.min.js';
import { createObjectQueue, createQueuedGroundItem, validateObjectQueue, createObjectQueueFromDragTargets } from '../core/object-queue.js';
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
  assert.equal(q.place(items[0],{point:new THREE.Vector3(NaN,0,0)}),false);
  assert.equal(q.current,items[0]);assert.equal(q.place(items[0],hit(20,0)),true);
  assert.equal(items[0].object.position.x,4.5);
  assert.equal(items[0].object.visible,true);assert.equal(q.current,items[1]);
  assert.equal(q.place(items[1],hit(20,0)),true);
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
  const {scene,items}=fixture();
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
  const box=game.querySelector('#object-queue');
  function pointer(type,x,y){box.dispatchEvent(Object.assign(new Event(type,{cancelable:true}),{pointerId:1,button:0,isPrimary:true,clientX:x,clientY:y}));}
  pointer('pointerdown',30,420);assert.equal(panel.dragging,true);
  const proxy=scene.getObjectByName('Queue placement preview');assert.ok(proxy?.isMesh);assert.equal(items[0].object.visible,false);
  pointer('pointermove',400,225);assert.equal(proxy.visible,true);
  for(const [x,y] of [[-100,225],[900,225],[400,-100],[400,600],[799,449]]){
    pointer('pointermove',x,y);
    assert.ok(Math.abs(proxy.position.x)<=4.5);
    assert.ok(Math.abs(proxy.position.z)<=3.5);
    assert.equal(proxy.position.y,0);
  }
  pointer('pointerup',900,450);assert.equal(accepted,0);assert.equal(scene.getObjectByName('Queue placement preview'),undefined);
  pointer('pointerdown',30,420);active=false;pointer('pointerup',400,225);assert.equal(accepted,0);
  active=true;pointer('pointerdown',30,420);pointer('pointerup',799,449);
  assert.equal(accepted,1);assert.equal(previews.length,2);assert.equal(box.hidden,false);
  const position=items[0].object.position.clone();panel.mount([]);panel.mount(items);
  assert.equal(items[0].object.visible,true);assert.ok(items[0].object.position.equals(position));assert.equal(previews.at(-1),items[1].object);
  pointer('pointerdown',30,420);pointer('pointerup',400,1);
  assert.equal(accepted,2);assert.equal(box.hidden,true);
  panel.mount([]);panel.mount(items);assert.equal(box.hidden,true);
  panel.dispose();
});


test('hand tutorial repeats three gestures then rests five seconds for every queued item until accepted',()=>{
  const {scene,items}=fixture();
  class Element extends EventTarget {hidden=true;width=1;height=1;style={};setAttribute(){}getBoundingClientRect(){return {left:20,top:340,width:100,height:100};}}
  const game=new Element(),elements=new Map();
  game.querySelector=id=>{if(!elements.has(id))elements.set(id,new Element());return elements.get(id);};
  const canvas={getBoundingClientRect:()=>({left:0,top:0,width:800,height:450})};
  const camera=new THREE.PerspectiveCamera(62,800/450,.1,100);camera.position.set(0,4,9);camera.lookAt(0,0,0);
  const view={requestObjectPreview(o,target){target.width=192;},cancelObjectPreview(){},invalidate(){}};
  const oldRequest=globalThis.requestAnimationFrame,oldCancel=globalThis.cancelAnimationFrame;
  let callback=null;
  globalThis.requestAnimationFrame=fn=>{callback=fn;return 1;};
  globalThis.cancelAnimationFrame=()=>{callback=null;};
  try{
    const panel=createObjectQueuePanel(THREE,{game,canvas,camera,view,enabled:()=>true});
    panel.mount(items);panel.hint();
    callback(0);callback(900);
    const hand=game.querySelector('#object-queue-hand');
    assert.equal(hand.hidden,false);
    assert.equal(scene.getObjectByName('Queue placement preview'),undefined);
    callback(1700);assert.equal(hand.hidden,true);
    callback(2400);assert.equal(hand.hidden,false);
    callback(4200);assert.equal(hand.hidden,false);
    callback(5400);assert.equal(hand.hidden,true);
    callback(10399);assert.equal(hand.hidden,true);
    callback(10400);assert.equal(hand.hidden,false);
    assert.ok(items.every(i=>!i.object.visible));
    const box=game.querySelector('#object-queue');
    function pointer(type,x,y){box.dispatchEvent(Object.assign(new Event(type,{cancelable:true}),{pointerId:1,button:0,isPrimary:true,clientX:x,clientY:y}));}
    pointer('pointerdown',70,390);pointer('pointerup',900,450);
    panel.hint();assert.ok(callback);
    pointer('pointerdown',70,390);pointer('pointerup',400,225);
    assert.equal(items[0].object.visible,true);
    panel.hint();assert.ok(callback);
    callback(11000);callback(11900);assert.equal(hand.hidden,false);
    pointer('pointerdown',70,390);pointer('pointerup',450,225);
    assert.equal(items[1].object.visible,true);
    panel.hint();assert.equal(callback,null);
    panel.dispose();
  }finally{globalThis.requestAnimationFrame=oldRequest;globalThis.cancelAnimationFrame=oldCancel;}
});

test('ordered drag targets use existing scene drop zones and reject invalid configuration',()=>{
  const {scene,items,surface}=fixture();
  const dragTargets=items.map(i=>({id:i.id,object:i.object,dragSurface:surface,constrainPosition:p=>{p.x=Math.max(-3,Math.min(3,p.x));}}));
  let accepted=0;
  const dropZones=[{object:surface,accepts:()=>true,onDrop(t,hit){t.object.position.copy(hit.point);accepted++;return true;}}];
  const options={dragTargets,dropZones,constrainPosition:p=>{p.x=Math.max(-4,Math.min(4,p.x));return p;}};
  const entries=createObjectQueueFromDragTargets({...options,order:['b','a']});
  validateObjectQueue(entries,scene);
  const q=createObjectQueue(entries);
  assert.equal(q.current.id,'b');
  assert.equal(q.current.constrainPreview(new THREE.Vector3(10,0,0)).x,3);
  assert.equal(q.place(q.current,hit(10,0)),true);
  assert.equal(accepted,1);
  assert.deepEqual(items[1].object.position.toArray(),[4,0,0]);
  assert.equal(q.current.id,'a');
  assert.throws(()=>createObjectQueueFromDragTargets({...options,order:['missing']}),TypeError);
  assert.throws(()=>createObjectQueueFromDragTargets({...options,order:['a','a']}),TypeError);
});

test('wall outlines are visible only during box drags or drags of mounted objects', () => {
  const scene = new THREE.Scene();
  const walls = createWallMount(THREE, { scene, sceneId: 'room', planeZ: 0 });
  walls.mount({
    id: 'mirror', name: 'Mirror', horizontal: 0, height: 0, span: 1, vertical: 1,
    build(root) {
      walls.block(root, 'Glass', 0xb9cedd, [0, 0, .02], [.4, .4, .03]);
      return () => {};
    },
  });
  const { queue, dragTargets, dropZones } = walls.complete();
  const outline = scene.getObjectByName('Mirror placement outline');
  const nodes = new Map();
  class Element extends EventTarget {
    width = 1;
    height = 1;
    style = {};
    setAttribute() {}
  }
  const game = { querySelector(id) {
    if (!nodes.has(id)) nodes.set(id, new Element());
    return nodes.get(id);
  } };
  const canvas = { getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 450 }) };
  const camera = new THREE.PerspectiveCamera(45, 800 / 450, .1, 20);
  camera.position.set(0, 0, 5);
  camera.lookAt(0, 0, 0);
  const view = {
    requestObjectPreview(_, preview) { preview.width = 192; },
    cancelObjectPreview() {},
    invalidate() {},
  };
  const panel = createObjectQueuePanel(THREE, { game, canvas, camera, view, enabled: () => true });
  panel.mount(queue);
  const box = game.querySelector('#object-queue');
  function pointer(type, x, y) {
    box.dispatchEvent(Object.assign(new Event(type, { cancelable: true }), {
      pointerId: 1, button: 0, isPrimary: true, clientX: x, clientY: y,
    }));
  }
  assert.equal(outline.visible, false);
  pointer('pointerdown', 50, 410);
  assert.equal(outline.visible, false);
  pointer('pointermove', 400, 225);
  assert.equal(outline.visible, true);
  pointer('pointercancel', 400, 225);
  assert.equal(outline.visible, false);
  pointer('pointerdown', 50, 410);
  pointer('pointermove', 400, 225);
  pointer('pointerup', 400, 225);
  assert.equal(outline.visible, false);
  assert.equal(queue[0].object.visible, true);

  const drag = createDragDrop(THREE, { canvas, camera });
  drag.setScene('room', dragTargets, dropZones);
  const origin = { clientX: 400, clientY: 225, pointerType: 'mouse' };
  const moved = { ...origin, clientX: 450 };
  drag.prepare(origin);
  assert.equal(outline.visible, false);
  drag.move(moved);
  assert.equal(outline.visible, true);
  drag.finish(moved);
  assert.equal(outline.visible, false);
  assert.ok(queue[0].object.position.x > .1);
  panel.dispose();
});

test('surface-only room items follow the pointer over the box and transition to their placement preview', () => {
  const { scene, items } = fixture();
  const [item] = items;
  item.requireSurfaceHit = true;
  let copied = 0;
  class Element extends EventTarget {
    hidden = true;
    width = 1;
    height = 1;
    style = {};
    setAttribute() {}
    getContext() { return { drawImage() { copied++; } }; }
  }
  const elements = new Map();
  const game = new Element();
  game.querySelector = id => {
    if (!elements.has(id)) elements.set(id, new Element());
    return elements.get(id);
  };
  const box = game.querySelector('#object-queue');
  const floating = game.querySelector('#object-queue-drag-preview');
  const canvas = { getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 450 }) };
  game.ownerDocument = { elementFromPoint: x => x < 100 ? box : canvas };
  const camera = new THREE.PerspectiveCamera(62, 800 / 450, .1, 100);
  camera.position.set(0, 4, 9);
  camera.lookAt(0, 0, 0);
  const view = {
    requestObjectPreview(_, preview) { preview.width = preview.height = 192; },
    cancelObjectPreview() {},
    invalidate() {},
  };
  const panel = createObjectQueuePanel(THREE, { game, canvas, camera, view, enabled: () => true });
  panel.mount(items);
  function pointer(type, x, y) {
    box.dispatchEvent(Object.assign(new Event(type, { cancelable: true }), {
      pointerId: 1, button: 0, isPrimary: true, clientX: x, clientY: y,
    }));
  }

  pointer('pointerdown', 40, 418);
  assert.equal(floating.hidden, false);
  assert.equal(floating.style.left, '40px');
  assert.equal(copied, 1);
  pointer('pointermove', 220, 8);
  assert.equal(floating.style.top, '8px');
  assert.equal(floating.hidden, false);
  assert.equal(copied, 1);
  pointer('pointermove', 400, 225);
  const proxy = scene.getObjectByName('Queue placement preview');
  assert.ok(proxy.visible);
  assert.equal(floating.hidden, true);
  pointer('pointermove', 60, 402);
  assert.equal(proxy.visible, false);
  assert.equal(floating.hidden, false);
  pointer('pointerup', 60, 402);
  assert.equal(floating.hidden, true);
  assert.equal(item.object.visible, false);
  assert.equal(scene.getObjectByName('Queue placement preview'), undefined);

  pointer('pointerdown', 44, 404);
  pointer('pointermove', 400, 225);
  pointer('pointerup', 400, 225);
  assert.ok(item.object.visible);
  assert.equal(floating.hidden, true);
  panel.dispose();
});
