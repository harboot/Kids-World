import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import {createVegetableGardenScene,vegetableGround,vegetablePathX} from '../areas/flower-garden/vegetable-garden-scene.js';
import {sceneVerticalFov} from '../core/scene-framing.js';
import {createObjectQueue} from '../core/object-queue.js';
import {captureSceneState,restoreSceneState} from '../core/scene-state.js';
import {createTapGuideProjector} from '../core/tap-guide.js';
import {createDragDrop} from '../core/drag-drop.js';
import {cartRoadX} from '../areas/flower-garden/vegetable-garden-inventory.js';
import {cameraAnglePose} from '../core/scene-camera.js';

test('Vegetable Garden retains three movable soil plots, dry play terrain and wide framing',()=>{
  const r=createVegetableGardenScene(THREE),s=r.scene;
  assert.equal(r.config.id,'vegetable-garden');
  assert.equal(r.config.title,'Vegetable Garden');
  assert.equal(r.objectQueue.length,27);
  assert.equal(r.tapTargets.length,28);
  assert.equal(r.dragTargets.length,45);
  const beds=r.objectQueue.filter(i=>i.id.startsWith('vegetable-plot-')).map(i=>i.object);
  assert.equal(beds.length,3);
  assert.equal(s.getObjectByName('Vegetable Garden planting beds'),undefined);
  assert.ok(s.getObjectByName('Irrigation water surface'));
  assert.ok(s.getObjectByName('Harvest cart road'));
  assert.ok(s.getObjectByName('Vegetable Garden distant rolling hills'));
  assert.ok(s.getObjectByName('Vegetable Garden soft shadows'));
  s.updateMatrixWorld(true);
  const ray=new THREE.Raycaster();
  const trail=s.getObjectByName('Vegetable Garden winding path');
  ray.set(new THREE.Vector3(vegetablePathX(0),4,0),new THREE.Vector3(0,-1,0));
  assert.ok(ray.intersectObject(trail).length,'trail faces up');
  ray.set(new THREE.Vector3(cartRoadX(-5),4,-5),new THREE.Vector3(0,-1,0));
  assert.ok(ray.intersectObject(s.getObjectByName('Harvest cart road')).length,'road faces up');
  for(const b of beds){
    const soil=b.getObjectByName('Planting soil');
    assert.ok(soil);
    ray.set(new THREE.Vector3(b.position.x,4,b.position.z),new THREE.Vector3(0,-1,0));
    assert.ok(ray.intersectObject(soil,true).length,'soil faces up');
    assert.equal(vegetableGround(b.position.x,b.position.z),.25);
  }
  for(const aspect of [4/3,16/9,2.4]){
    const camera=new THREE.PerspectiveCamera(sceneVerticalFov(aspect,r.config.framing),aspect,.05,1000);
    camera.position.set(...r.config.position);camera.lookAt(...r.config.target);camera.updateMatrixWorld();
    for(const obj of [...beds,...r.dragTargets.map(t=>t.object)]){
      const bounds=new THREE.Box3().setFromObject(obj);
      for(const x of [bounds.min.x,bounds.max.x])for(const y of [bounds.min.y,bounds.max.y])for(const z of [bounds.min.z,bounds.max.z]){
        const point=new THREE.Vector3(x,y,z).project(camera);
        assert.ok(Math.abs(point.x)<.95&&Math.abs(point.y)<.95,obj.name+' framing '+aspect);
      }
    }
  }
  assert.notDeepEqual(cameraAnglePose(r.config,0).position,cameraAnglePose(r.config,2).position);
});

test('Vegetable Garden clouds can move, pause, reset and restore through CORE',()=>{
  let reduced=false;
  const r=createVegetableGardenScene(THREE,{reducedMotion:()=>reduced});
  const cloud=r.dragTargets[0],initial=cloud.object.position.clone();
  r.update(1);
  assert.notEqual(cloud.object.position.x,initial.x);
  const next=cloud.object.position.clone();next.x+=2;
  assert.ok(cloud.onDropPosition(cloud.constrainPosition(next)));
  const saved=cloud.object.position.clone(),snapshot=r.captureState();
  reduced=true;r.update(1);assert.ok(cloud.object.position.equals(saved));
  r.reset();assert.ok(cloud.object.position.distanceTo(initial)<1e-8);
  r.restoreState(snapshot);assert.ok(cloud.object.position.distanceTo(saved)<1e-8);
  const rebuilt=createVegetableGardenScene(THREE);
  rebuilt.restoreState(snapshot);assert.ok(rebuilt.dragTargets[0].object.position.distanceTo(saved)<1e-8);
});

test('Phase 5B supplies exactly 27 individually placeable models and one fixed watering can',()=>{
  const r=createVegetableGardenScene(THREE);
  const kinds=r.objectQueue.reduce((counts,{object})=>{
    const k=object.userData.inventoryKind;counts[k]=(counts[k]??0)+1;return counts;
  },{});
  assert.deepEqual(kinds,{plot:3,greenhouse:1,tomato:2,corn:2,pumpkin:2,cabbage:2,eggplant:1,flowers:2,
    scarecrow:1,well:1,tree:2,rabbit:2,sparrow:3,snail:2,farmer:1});
  const wateringCan=r.scene.getObjectByName('Garden watering can');assert.ok(wateringCan.visible);
  assert.ok(!r.objectQueue.some(item=>item.object===wateringCan));
  assert.ok(r.tutorial,'automatic CORE inventory hand tutorial');
  const homes=r.objectQueue.map(item=>item.object.position.clone()),q=createObjectQueue(r.objectQueue);
  assert.equal(q.remaining,27);
  assert.ok(r.objectQueue.every(item=>!item.object.visible));
  for(let i=0;i<homes.length;i++){
    const item=q.current;
    assert.equal(item,r.objectQueue[i]);
    assert.ok(q.place(item,{point:homes[i]}),item.id);
    assert.ok(item.object.position.distanceTo(homes[i])<.25,item.id+' unobstructed home');
    assert.equal(item.object.visible,true);
  }
  assert.equal(q.remaining,0);
  assert.ok(r.objectQueue.every(item=>item.object.visible));
  const cart=r.scene.getObjectByName('Wooden garden cart');
  assert.ok(cart.visible);
  assert.ok(!r.objectQueue.some(i=>i.object===cart));
  assert.equal(r.scene.getObjectByName('Harvest basket 1'),undefined);
  for(const t of r.dragTargets.filter(t=>t.id.startsWith('vegetable-'))){
    const p=t.constrainPosition(new THREE.Vector3(100,0,-4));
    assert.ok(p.x<cart.position.x-1.5,t.id);
  }
  const state=captureSceneState(r),rebuilt=createVegetableGardenScene(THREE);
  restoreSceneState(rebuilt,state);
  assert.equal(createObjectQueue(rebuilt.objectQueue).remaining,0);
  assert.deepEqual(rebuilt.objectQueue.map(item=>item.object.position.toArray()),r.objectQueue.map(item=>item.object.position.toArray()));
  q.reset();r.reset();r.update(0);
  assert.ok(r.objectQueue.every(item=>!item.object.visible));
  assert.ok(wateringCan.visible);
});

test('5B models expose independent animation pivots and greenhouse glass remains transparent',()=>{
  const r=createVegetableGardenScene(THREE),s=r.scene;
  for(const name of ['Greenhouse door hinge','Tomato fruit 1','Corn ear','Pumpkin fruit','Cabbage leaf pivot',
    'Eggplant fruit 1','Flower butterfly','Scarecrow arm','Well crank','Well bucket','Well rope','Cart wheel',
    'Harvest contents','Apple fruit 1','Rabbit head','Sparrow wing','Snail retractable body','Farmer straw hat']){
    assert.ok(s.getObjectByName(name),name);
  }
  let transparent=0;
  s.getObjectByName('Greenhouse').traverse(o=>{if(o.isMesh&&o.material.transparent)transparent++;});
  assert.ok(transparent>=6);
  assert.equal(s.getObjectByName('Hidden cabbage caterpillar').visible,false);
  assert.equal(s.getObjectByName('Harvest contents').visible,false);
  assert.ok(s.getObjectByName('Garden farmer').getObjectByName('Farmer straw hat'));
  const finite=new THREE.Vector3();
  for(const {object} of r.objectQueue){
    const box=new THREE.Box3().setFromObject(object);
    assert.ok(box.getSize(finite).toArray().every(v=>Number.isFinite(v)&&v>0),object.name);
  }
});

function placedGarden(options){
  const r=createVegetableGardenScene(THREE,options),homes=r.objectQueue.map(i=>i.object.position.clone()),q=createObjectQueue(r.objectQueue);
  const tap=id=>r.tapTargets.find(t=>t.id==='tap-vegetable-'+id);
  const root=id=>r.objectQueue.find(t=>t.id==='vegetable-'+id).object;
  for(const p of homes)assert.ok(q.place(q.current,{point:p}));
  return {r,q,tap,root};
}
test('Placed crops grow slowly and detach automatically without a tap, while animation taps remain independent',()=>{
  const hidden=createVegetableGardenScene(THREE);createObjectQueue(hidden.objectQueue);
  const hiddenCrop=hidden.scene.getObjectByName('Tomato fruit 1'),start=hiddenCrop.scale.x;
  advance(hidden,12);assert.equal(hiddenCrop.scale.x,start);
  const {r,tap,root}=placedGarden(),crop=root('tomato-1').getObjectByName('Tomato fruit 1');
  const small=crop.scale.x;assert.ok(small<.2);
  advance(r,3);assert.ok(crop.scale.x>small&&crop.scale.x<.6);
  assert.ok(tap('tomato-1').onTap());assert.equal(tap('tomato-1').onTap(),false);
  advance(r,3);assert.ok(crop.visible&&crop.scale.x<1);
  advance(r,6);
  const fruit=r.captureState().harvest.fruits.filter(f=>f.id.startsWith('vegetable-'));
  assert.equal(fruit.length,11);assert.ok(fruit.every(f=>f.state==='ground'));
  assert.equal(crop.visible,false);
  assert.equal(tap('tomato-1').onTap(),false);
  assert.equal(root('tomato-1').getObjectByName('Tomato fruit 3'),undefined);
});
test('Cabbage and flower interactions remain animated while fruit grows automatically',()=>{
  const {r,tap,root}=placedGarden();
  assert.ok(tap('cabbage-1').onTap());assert.ok(tap('flowers-1').onTap());
  r.update(1);
  assert.ok(root('cabbage-1').getObjectByName('Hidden cabbage caterpillar').visible);
  assert.ok(root('flowers-1').getObjectByName('Flower butterfly').position.y>1);
  r.update(5);
  assert.equal(root('cabbage-1').getObjectByName('Hidden cabbage caterpillar').visible,false);
});
test('5C greenhouse uses CORE camera ride; well, scarecrow, snail and farmer change poses',()=>{
  let ride;
  const {r,tap,root}=placedGarden({startSceneRide:value=>{ride=value;return true;}});
  for(const id of ['greenhouse','well','scarecrow','snail-1','farmer'])assert.ok(tap(id).onTap());
  const eye=new THREE.Vector3(),look=new THREE.Vector3();
  assert.ok(ride.sample(eye,look,{time:2.5}));assert.ok(eye.distanceTo(look)>.1);
  assert.ok(eye.distanceTo(root('greenhouse').position)<1.5);
  r.update(1);
  assert.ok(root('greenhouse').getObjectByName('Greenhouse door hinge').rotation.y< -1);
  assert.ok(root('well').getObjectByName('Well bucket').position.y<.5);
  assert.ok(root('sparrow-1').position.y>1);
  assert.ok(root('snail-1').getObjectByName('Snail retractable body').scale.x<.3);
  r.update(2.3);
  assert.ok(root('well').getObjectByName('Well bucket water').visible);
  assert.ok(root('farmer').getObjectByName('Farmer watering can').visible);
  assert.ok(root('farmer').getObjectByName('Farmer water droplet').visible);
  r.update(3);
  assert.equal(root('greenhouse').getObjectByName('Greenhouse door hinge').rotation.y,0);
  assert.equal(root('farmer').getObjectByName('Farmer watering can').visible,false);
  assert.equal(root('sparrow-1').position.y,.25);
});
test('5C rabbit approaches crop and cart follows right-hand road, active poses restore and reset cleanly',()=>{
  const {r,q,tap,root}=placedGarden(),rabbit=root('rabbit-1'),cart=r.scene.getObjectByName('Wooden garden cart');
  const rabbitHome=rabbit.position.clone(),cartHome=cart.position.clone();
  for(const id of ['rabbit-1','cart','tomato-1','snail-1'])assert.ok(tap(id).onTap());
  for(let i=0;i<20;i++)r.update(.06);
  assert.ok(rabbit.position.distanceTo(rabbitHome)>.05);
  assert.ok(cart.position.distanceTo(cartHome)>.05);
  assert.ok(Math.abs(cart.getObjectByName('Cart wheel').rotation.x)>.05);
  const state=captureSceneState(r),rebuilt=createVegetableGardenScene(THREE);
  restoreSceneState(rebuilt,state);
  assert.deepEqual(rebuilt.captureState().actions,r.captureState().actions);
  assert.deepEqual(rebuilt.captureState().harvest,r.captureState().harvest);
  for(let i=0;i<180;i++){r.update(.06);rebuilt.update(.06);}
  assert.ok(cart.position.distanceTo(cartHome)<1e-6);
  assert.ok(rabbit.position.distanceTo(rabbitHome)>.05);
  assert.ok(rebuilt.objectQueue.find(t=>t.id==='vegetable-rabbit-1').object.position.distanceTo(rabbit.position)<1e-6);
  q.reset();r.reset();
  assert.deepEqual(r.captureState().actions,{});
  assert.ok(rabbit.position.distanceTo(rabbitHome)<1e-6);
  assert.equal(rabbit.visible,false);
});

const drag=(r,id)=>r.dragTargets.find(t=>t.id===id);
const zone=(r,id)=>r.dropZones.find(z=>z.id===id);
const plotState=(r,id)=>r.captureState().planting.plots.find(p=>p.id===id).state;
const fruitState=(r,id)=>r.captureState().harvest.fruits.find(f=>f.id===id).state;
const advance=(r,seconds)=>{for(let i=0;i<Math.ceil(seconds*60);i++)r.update(1/60);};
test('5D plants three soil plots; watering can grows carrots and returns to its fixed home',()=>{
  const {r,tap}=placedGarden();
  const can=drag(r,'move-vegetable-watering-can'),home=can.object.position.clone();
  const id='carrot',plot=tap('plant-'+id),water=zone(r,'vegetable-water-'+id);
  assert.equal(r.objectQueue.length,27);
  assert.equal(r.captureState().planting.plots.length,3);
  for(const p of r.tapTargets.filter(t=>t.id.includes('-plant-')))assert.ok(p.enabled(),p.id);
  assert.equal(water.accepts(can),false);
  assert.ok(plot.onTap());assert.equal(plotState(r,id),'seed');
  assert.ok(plot.object.getObjectByName('Garden seedling').visible);
  assert.equal(plot.onTap(),false);
  r.update(0);assert.equal(can.guideDestination,plot.object.getObjectByName('Planting soil'));
  assert.ok(water.accepts(can));assert.ok(water.onDrop(can));
  assert.equal(can.enabled(),false);assert.ok(r.scene.getObjectByName('Garden watering droplet 0').visible);
  advance(r,1.4);assert.equal(plotState(r,id),'growing');
  const crop=plot.object.getObjectByName('Planted '+id);assert.ok(crop.visible&&crop.scale.x<1.5);
  advance(r,9);assert.equal(plotState(r,id),'harvest');
  assert.ok(can.object.position.equals(home));assert.equal(can.enabled(),true);
  assert.equal(plot.onTap(),false);advance(r,1);
  const fruit=drag(r,'move-vegetable-harvest-planted-'+id);
  assert.ok(fruit.enabled());assert.equal(crop.visible,false);
  const cartZone=zone(r,'vegetable-harvest-drop-vegetable-cart');
  assert.ok(cartZone.accepts(fruit));assert.ok(cartZone.onDrop(fruit,{point:cartZone.object.position.clone()}));
  advance(r,.5);assert.equal(plotState(r,id),'empty');assert.ok(plot.onTap());
  assert.deepEqual(r.captureState().harvest.cart.types,['carrot']);
  assert.equal(fruit.object.visible,false);
  const existingWater=zone(r,'vegetable-water-vegetable-tomato-1');
  assert.ok(existingWater.accepts(can));assert.ok(existingWater.onDrop(can));advance(r,1.4);
  assert.ok(can.object.position.equals(home));
});
test('5D harvested fruit stays on the ground, can be moved independently, fills cart and regrows',()=>{
  const {r,tap,root}=placedGarden(),source=root('tomato-1');
  advance(r,12);
  const fruits=r.dragTargets.filter(t=>t.id.startsWith('move-vegetable-harvest-vegetable-tomato-1'));
  assert.equal(fruits.length,1);assert.ok(fruits.every(t=>t.enabled()));
  const original=fruits[0].object.position.clone();
  assert.equal(fruits[0].object.parent,r.scene);
  assert.ok(r.dropZones[0].onDrop(drag(r,'vegetable-tomato-1'),{point:new THREE.Vector3(-7,.25,1)}));
  assert.ok(fruits[0].object.position.equals(original));
  assert.equal(tap('tomato-1').onTap(),false);advance(r,3);
  assert.ok(fruits.every(t=>t.enabled()),'repeated tap does not duplicate fruit');
  const cartZone=zone(r,'vegetable-harvest-drop-vegetable-cart');
  for(const f of fruits)assert.ok(cartZone.onDrop(f,{point:cartZone.object.position.clone()}));
  assert.equal(tap('cart').enabled(),false);
  assert.equal(cartZone.onDrop(fruits[0]),false);
  advance(r,.5);
  assert.equal(cartZone.object.getObjectByName('Harvest contents').children.filter(o=>o.visible).length,1);
  assert.equal(r.captureState().harvest.cart.types.length,1);
  assert.ok(fruits.every(t=>!t.object.visible));
  advance(r,1.3);assert.ok(source.getObjectByName('Tomato fruit 1').visible);
  assert.ok(tap('cart').onTap());advance(r,11);assert.equal(cartZone.object.getObjectByName('Harvest contents').visible,false);
  assert.ok(fruits.every(t=>t.enabled()));
});
test('5D snapshot restores active watering, falling and collected fruit, then reset clears everything',()=>{
  const {r,q,tap}=placedGarden(),can=drag(r,'move-vegetable-watering-can');
  assert.ok(tap('plant-watermelon').onTap());
  assert.ok(zone(r,'vegetable-water-watermelon').onDrop(can));
  assert.ok(tap('tree-1').onTap());advance(r,.6);
  const saved=captureSceneState(r),fresh=createVegetableGardenScene(THREE);
  restoreSceneState(fresh,saved);
  assert.equal(plotState(fresh,'watermelon'),'water');
  assert.equal(fresh.captureState().planting.watering.id,'watermelon');
  assert.deepEqual(fresh.captureState().harvest,r.captureState().harvest);
  advance(fresh,12);assert.equal(plotState(fresh,'watermelon'),'harvest');
  const f=drag(fresh,'move-vegetable-harvest-vegetable-tree-1-0');
  assert.ok(f.enabled());
  const cartZone=zone(fresh,'vegetable-harvest-drop-vegetable-cart');
  assert.ok(cartZone.onDrop(f,{point:cartZone.object.position.clone()}));
  advance(fresh,.2);
  const snapshot=captureSceneState(fresh),rebuilt=createVegetableGardenScene(THREE);
  restoreSceneState(rebuilt,snapshot);advance(rebuilt,.3);
  assert.deepEqual(rebuilt.captureState().harvest.cart.types,['apple']);
  assert.ok(rebuilt.scene.getObjectByName('Cart cargo apple'));
  q.reset();r.reset();
  assert.ok(r.captureState().planting.plots.every(p=>p.state==='empty'));
  assert.ok(r.captureState().harvest.fruits.every(f=>f.state==='branch'));
  assert.deepEqual(r.captureState().harvest.cart.types,[]);
});

test('5D actual raycast gestures reach the three soil plots, water can and cart on landscape screens',()=>{
  const {r,tap}=placedGarden(),camera=new THREE.PerspectiveCamera(sceneVerticalFov(16/9,r.config.framing),16/9,.1,100);
  camera.position.set(...r.config.position);camera.lookAt(...r.config.target);camera.updateMatrixWorld();
  const canvas={getBoundingClientRect:()=>({left:0,top:0,width:960,height:540})};
  const project=createTapGuideProjector(THREE,{camera,canvas}),accepted=[];
  const gestures=createDragDrop(THREE,{canvas,camera,onAccepted:(t,z)=>accepted.push([t.id,z?.id])});
  gestures.setScene('vegetable-garden',r.dragTargets,r.dropZones);
  const event=p=>({clientX:p.x,clientY:p.y,pointerType:'touch'});
  function dragGuide(target){
    const hint=project(target,r.dragTargets);assert.ok(hint?.to,target.id);
    gestures.prepare(event(hint));assert.ok(gestures.move(event(hint.to)));assert.ok(gestures.finish(event(hint.to)));
  }
  for(const p of r.tapTargets.filter(t=>t.id.includes('-plant-')))assert.ok(project(p,r.tapTargets),p.id);
  assert.ok(tap('plant-carrot').onTap());r.update(0);
  dragGuide(drag(r,'move-vegetable-watering-can'));
  assert.equal(plotState(r,'carrot'),'water');
  assert.deepEqual(accepted.at(-1),['move-vegetable-watering-can','vegetable-water-carrot']);
  advance(r,10.4);
  const fruit=drag(r,'move-vegetable-harvest-planted-carrot');
  dragGuide(fruit);assert.equal(fruitState(r,'planted-carrot'),'collect');
  advance(r,.5);assert.deepEqual(r.captureState().harvest.cart.types,['carrot']);
});


test('Vegetable Garden closer camera and larger props retain safe placement across landscape ratios',()=>{
  const r=createVegetableGardenScene(THREE);
  assert.deepEqual(r.config.position,[0,5.1,10.5]);
  assert.deepEqual(r.config.target,[0,1.25,-1.6]);
  const scales={greenhouse:1.25,tree:1.25,rabbit:1.5,farmer:1.25,sparrow:1.5,snail:1.5,
    tomato:1.25,corn:1.25,pumpkin:1.25,cabbage:1.3,eggplant:1.25};
  for(const item of r.objectQueue){
    const o=item.object,home=o.position.clone(),kind=o.userData.inventoryKind;
    if(scales[kind])assert.equal(o.scale.x,scales[kind],item.id);
    const drag=r.dragTargets.find(t=>t.id===item.id);
    for(const aspect of [4/3,16/9,2.4]){
      const camera=new THREE.PerspectiveCamera(sceneVerticalFov(aspect,r.config.framing),aspect,.1,100);
      camera.position.set(...r.config.position);camera.lookAt(...r.config.target);camera.updateMatrixWorld();
      for(const z of [-50,-8,-4,0,50])for(const x of [-50,0,50]){
        o.position.copy(drag.constrainPosition(new THREE.Vector3(x,0,z)));o.updateWorldMatrix(true,true);
        const b=new THREE.Box3().setFromObject(o);
        for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z]){
          const p=new THREE.Vector3(x,y,z).project(camera);
          assert.ok(Math.abs(p.x)<.98&&Math.abs(p.y)<.98,item.id+' '+aspect+' '+p.toArray());
        }
      }
    }
    o.position.copy(home);
  }
  const sparrow=r.dragTargets.find(t=>t.id==='vegetable-sparrow-1');
  const left=sparrow.constrainPosition(new THREE.Vector3(-100,0,-4));
  const right=sparrow.constrainPosition(new THREE.Vector3(100,0,-4));
  assert.ok(-left.x>9.23&&right.x>9.23,'both sides wider than prior envelope');
  assert.ok(right.x<cartRoadX(right.z)-1.65,'road stays clear');
  const pad=r.objectQueue[0].object.getObjectByName('Planting soil');
  assert.ok(pad);
  const irrigation=r.scene.getObjectByName('Vegetable Garden irrigation channel');
  assert.ok(irrigation.position.z<-14);
  assert.ok(r.dragTargets.find(t=>t.id==='vegetable-sparrow-1').constrainPosition(new THREE.Vector3(0,0,-50)).z<-13);
});

test('Each plot grows one giant harvest automatically, cart loads three smaller fruits and returns empty',()=>{
  const {r,tap,root}=placedGarden(),can=drag(r,'move-vegetable-watering-can');
  const cartZone=zone(r,'vegetable-harvest-drop-vegetable-cart'),cart=cartZone.object,home=cart.position.clone();
  for(const id of ['carrot','watermelon','peanut']){
    const plot=tap('plant-'+id),bed=root('plot-'+id);
    assert.ok(plot.onTap());assert.ok(zone(r,'vegetable-water-'+id).onDrop(can));
    advance(r,2);const crop=bed.getObjectByName('Planted '+id),small=crop.scale.x;
    advance(r,6);assert.ok(crop.visible&&crop.scale.x>small);assert.equal(plotState(r,id),'growing');
    advance(r,2.5);assert.equal(plotState(r,id),'harvest');assert.equal(plot.onTap(),false);
    const fruit=drag(r,'move-vegetable-harvest-planted-'+id);
    assert.ok(fruit.enabled());
    const size=new THREE.Box3().setFromObject(fruit.object).getSize(new THREE.Vector3());
    assert.ok(Math.max(size.x,size.y,size.z)>1.5,id+' giant produce');
    assert.ok(cartZone.onDrop(fruit,{point:cart.position.clone()}));advance(r,.4);
    assert.equal(plotState(r,id),'empty');
  }
  assert.deepEqual(r.captureState().harvest.cart.types,['carrot','watermelon','peanut']);
  const contents=cart.getObjectByName('Harvest contents'),loaded=contents.children.filter(o=>o.visible);
  assert.equal(loaded.length,3);
  for(const o of loaded){const size=new THREE.Box3().setFromObject(o).getSize(new THREE.Vector3());assert.ok(Math.max(size.x,size.y,size.z)<1.2);}
  const spare=drag(r,'move-vegetable-harvest-vegetable-tomato-1-0');
  assert.equal(cartZone.onDrop(spare),false);
  advance(r,1);assert.ok(r.captureState().harvest.cart.departing);assert.ok(cart.position.z>home.z);
  advance(r,2.6);assert.ok(cart.position.z>8);assert.deepEqual(r.captureState().harvest.cart.types,['carrot','watermelon','peanut']);
  advance(r,1.5);assert.ok(cart.position.z<-20);assert.deepEqual(r.captureState().harvest.cart.types,[]);
  advance(r,7);assert.ok(cart.position.distanceTo(home)<1e-6);assert.ok(tap('cart').enabled());
});
