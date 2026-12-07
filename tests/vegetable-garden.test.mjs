import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import {createVegetableGardenScene,vegetableGround,vegetablePathX} from '../areas/flower-garden/vegetable-garden-scene.js';
import {sceneVerticalFov} from '../core/scene-framing.js';
import {createObjectQueue} from '../core/object-queue.js';
import {captureSceneState,restoreSceneState} from '../core/scene-state.js';
import {createTapGuideProjector} from '../core/tap-guide.js';
import {createDragDrop} from '../core/drag-drop.js';
import {cameraAnglePose} from '../core/scene-camera.js';

test('Vegetable Garden retains three movable soil plots, dry play terrain and wide framing',()=>{
  const r=createVegetableGardenScene(THREE),s=r.scene;
  assert.equal(r.config.id,'vegetable-garden');
  assert.equal(r.config.title,'Vegetable Garden');
  assert.equal(r.objectQueue.length,30);
  assert.equal(r.tapTargets.length,30);
  assert.equal(r.dragTargets.length,48);
  const beds=r.objectQueue.filter(i=>i.id.startsWith('vegetable-plot-')).map(i=>i.object);
  assert.equal(beds.length,3);
  assert.equal(s.getObjectByName('Vegetable Garden planting beds'),undefined);
  assert.ok(s.getObjectByName('Irrigation water surface'));
  assert.ok(s.getObjectByName('Vegetable Garden distant rolling hills'));
  assert.ok(s.getObjectByName('Vegetable Garden soft shadows'));
  s.updateMatrixWorld(true);
  const ray=new THREE.Raycaster();
  const trail=s.getObjectByName('Vegetable Garden winding path');
  ray.set(new THREE.Vector3(vegetablePathX(0),4,0),new THREE.Vector3(0,-1,0));
  assert.ok(ray.intersectObject(trail).length,'trail faces up');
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

test('Phase 5B supplies exactly 30 individually placeable models and one fixed watering can',()=>{
  const r=createVegetableGardenScene(THREE);
  const kinds=r.objectQueue.reduce((counts,{object})=>{
    const k=object.userData.inventoryKind;counts[k]=(counts[k]??0)+1;return counts;
  },{});
  assert.deepEqual(kinds,{plot:3,greenhouse:1,tomato:2,corn:2,pumpkin:2,cabbage:2,eggplant:1,flowers:2,
    scarecrow:1,well:1,cart:1,basket:2,tree:2,rabbit:2,sparrow:3,snail:2,farmer:1});
  const wateringCan=r.scene.getObjectByName('Garden watering can');assert.ok(wateringCan.visible);
  assert.ok(!r.objectQueue.some(item=>item.object===wateringCan));
  assert.ok(r.tutorial,'automatic CORE inventory hand tutorial');
  const homes=r.objectQueue.map(item=>item.object.position.clone()),q=createObjectQueue(r.objectQueue);
  assert.equal(q.remaining,30);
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
  const zone=r.dropZones[0],first=r.dragTargets.find(t=>t.id==='vegetable-greenhouse'),
    cart=r.dragTargets.find(t=>t.id==='vegetable-cart');
  // The cart cannot occupy the greenhouse footprint; return or snap to a free point.
  const old=cart.object.position.clone();
  const accepted=zone.onDrop(cart,{point:first.object.position.clone()});
  if(accepted){
    const delta=cart.object.position.clone().sub(first.object.position);
    assert.ok(Math.abs(delta.x)>=1.32*1.25+.79*1.1-1e-6||Math.abs(delta.z)>=1.18*1.25+1.45*1.1-1e-6);
  }else assert.ok(cart.object.position.equals(old));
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
test('Placed actions block repeat taps during animation; giant produce must be collected before harvesting again',()=>{
  const hidden=createVegetableGardenScene(THREE);createObjectQueue(hidden.objectQueue);
  for(const t of hidden.tapTargets){assert.equal(t.enabled(),false);assert.equal(t.onTap(),false);}
  const {r,tap}=placedGarden();
  const harvestKinds=new Set(['tomato','eggplant','tree','corn','pumpkin','cabbage']);
  for(const t of r.tapTargets.slice(0,25)){
    assert.equal(t.enabled(),true,t.id);
    assert.equal(t.onTap(),true,t.id);
    assert.equal(t.onTap(),false,t.id+' repeated');
    const d=r.dragTargets.find(d=>'tap-'+d.id===t.id);
    assert.equal(d.enabled(),false);
    advance(r,6);
    assert.equal(d.enabled(),true);
    if(harvestKinds.has(t.object.userData.inventoryKind)){
      const f=r.dragTargets.find(f=>f.id==='move-vegetable-harvest-'+d.id+'-0');
      assert.ok(f.enabled(),f.id);
      assert.equal(t.onTap(),false,'only one fruit before regrowth');
      const basket=zone(r,'vegetable-harvest-drop-vegetable-basket-1');
      assert.ok(basket.onDrop(f,{}));advance(r,1.8);assert.ok(tap('basket-1').onTap());
    }
    assert.equal(t.enabled(),true,t.id+' settled');
  }
});
test('5C crop poses settle while 5D fruit remains on the ground',()=>{
  const {r,tap,root}=placedGarden();
  for(const id of ['tomato-1','eggplant','tree-1','corn-1','pumpkin-1','cabbage-1','flowers-1'])assert.ok(tap(id).onTap());
  r.update(1);
  for(const [id,name] of [['tomato-1','Tomato fruit 1'],['eggplant','Eggplant fruit 1'],['tree-1','Apple fruit 1'],['corn-1','Corn ear']]){
    const o=root(id);assert.equal(o.getObjectByName(name).visible,false);
    const f=r.scene.getObjectByName('Falling '+name);assert.ok(f.visible);assert.ok(f.position.y<2);
  }
  assert.equal(root('tomato-1').getObjectByName('Tomato fruit 3'),undefined,'no additional fruit');
  assert.ok(root('pumpkin-1').getObjectByName('Pumpkin fruit').scale.x>1);
  assert.ok(root('cabbage-1').getObjectByName('Hidden cabbage caterpillar').visible);
  assert.ok(root('flowers-1').getObjectByName('Flower butterfly').position.y>1);
  r.update(5);
  assert.equal(r.scene.getObjectByName('Falling Tomato fruit 1').visible,true);
  assert.equal(root('tomato-1').getObjectByName('Tomato fruit 1').visible,false);
  assert.equal(root('cabbage-1').getObjectByName('Hidden cabbage caterpillar').visible,false);
  assert.equal(root('corn-1').getObjectByName('Corn ear').visible,false);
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
test('5C rabbit approaches crop and cart rolls back, active poses restore and reset cleanly',()=>{
  const {r,q,tap,root}=placedGarden(),rabbit=root('rabbit-1'),cart=root('cart');
  const rabbitHome=rabbit.position.clone(),cartHome=cart.position.clone();
  for(const id of ['rabbit-1','cart','tomato-1','snail-1'])assert.ok(tap(id).onTap());
  for(let i=0;i<20;i++)r.update(.06);
  assert.ok(rabbit.position.distanceTo(rabbitHome)>.05);
  assert.ok(cart.position.distanceTo(cartHome)>.05);
  assert.ok(Math.abs(cart.getObjectByName('Cart wheel').rotation.x)>.05);
  const state=captureSceneState(r),rebuilt=createVegetableGardenScene(THREE);
  restoreSceneState(rebuilt,state);
  assert.deepEqual(rebuilt.captureState().actions,r.captureState().actions);
  assert.equal(rebuilt.scene.getObjectByName('Falling Tomato fruit 1').visible,true);
  for(let i=0;i<40;i++){r.update(.06);rebuilt.update(.06);}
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
  assert.equal(r.objectQueue.length,30);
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
  advance(r,2);assert.equal(plotState(r,id),'ripe');
  assert.ok(can.object.position.equals(home));assert.equal(can.enabled(),true);
  assert.ok(plot.onTap());advance(r,1);
  const fruit=drag(r,'move-vegetable-harvest-planted-'+id);
  assert.ok(fruit.enabled());assert.equal(crop.visible,false);
  const basket=zone(r,'vegetable-harvest-drop-vegetable-basket-1');
  assert.ok(basket.accepts(fruit));assert.ok(basket.onDrop(fruit,{point:basket.object.position.clone()}));
  advance(r,.5);assert.equal(plotState(r,id),'empty');assert.ok(plot.onTap());
  assert.deepEqual(r.captureState().harvest.baskets[0],['carrot']);
  assert.equal(fruit.object.visible,false);
  const existingWater=zone(r,'vegetable-water-vegetable-tomato-1');
  assert.ok(existingWater.accepts(can));assert.ok(existingWater.onDrop(can));advance(r,1.4);
  assert.ok(can.object.position.equals(home));
});
test('5D harvested fruit stays on the ground, can be moved independently, fills basket and regrows',()=>{
  const {r,tap,root}=placedGarden(),source=root('tomato-1');
  assert.ok(tap('tomato-1').onTap());advance(r,3);
  const fruits=r.dragTargets.filter(t=>t.id.startsWith('move-vegetable-harvest-vegetable-tomato-1'));
  assert.equal(fruits.length,1);assert.ok(fruits.every(t=>t.enabled()));
  const original=fruits[0].object.position.clone();
  assert.equal(fruits[0].object.parent,r.scene);
  assert.ok(r.dropZones[0].onDrop(drag(r,'vegetable-tomato-1'),{point:new THREE.Vector3(-7,.25,1)}));
  assert.ok(fruits[0].object.position.equals(original));
  assert.equal(tap('tomato-1').onTap(),false);advance(r,3);
  assert.ok(fruits.every(t=>t.enabled()),'repeated tap does not duplicate fruit');
  const basket=zone(r,'vegetable-harvest-drop-vegetable-basket-1');
  for(const f of fruits)assert.ok(basket.onDrop(f,{point:basket.object.position.clone()}));
  assert.equal(tap('basket-1').enabled(),false);
  assert.equal(basket.onDrop(fruits[0]),false);
  advance(r,.5);
  assert.equal(basket.object.getObjectByName('Harvest contents').children.filter(o=>o.visible).length,1);
  assert.equal(r.captureState().harvest.baskets[0].length,1);
  assert.ok(fruits.every(t=>!t.object.visible));
  advance(r,1.3);assert.ok(source.getObjectByName('Tomato fruit 1').visible);
  assert.ok(tap('basket-1').onTap());assert.equal(basket.object.getObjectByName('Harvest contents').visible,false);
  assert.ok(tap('tomato-1').onTap());advance(r,3);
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
  advance(fresh,3);assert.equal(plotState(fresh,'watermelon'),'ripe');
  const f=drag(fresh,'move-vegetable-harvest-vegetable-tree-1-0');
  assert.ok(f.enabled());
  const basket=zone(fresh,'vegetable-harvest-drop-vegetable-basket-2');
  assert.ok(basket.onDrop(f,{point:basket.object.position.clone()}));
  advance(fresh,.2);
  const snapshot=captureSceneState(fresh),rebuilt=createVegetableGardenScene(THREE);
  restoreSceneState(rebuilt,snapshot);advance(rebuilt,.3);
  assert.deepEqual(rebuilt.captureState().harvest.baskets[1],['apple']);
  assert.ok(rebuilt.scene.getObjectByName('Harvest basket apple'));
  q.reset();r.reset();
  assert.ok(r.captureState().planting.plots.every(p=>p.state==='empty'));
  assert.ok(r.captureState().harvest.fruits.every(f=>f.state==='branch'));
  assert.deepEqual(r.captureState().harvest.baskets,[[],[]]);
});

test('5D actual raycast gestures reach the three soil plots, water can and basket on landscape screens',()=>{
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
  advance(r,3.4);tap('plant-carrot').onTap();advance(r,1);
  const fruit=drag(r,'move-vegetable-harvest-planted-carrot');
  dragGuide(fruit);assert.equal(fruitState(r,'planted-carrot'),'collect');
  advance(r,.5);assert.deepEqual(r.captureState().harvest.baskets[0],['carrot']);
});


test('Vegetable Garden closer camera and larger props retain safe placement across landscape ratios',()=>{
  const r=createVegetableGardenScene(THREE);
  assert.deepEqual(r.config.position,[0,5.1,10.5]);
  assert.deepEqual(r.config.target,[0,1.25,-1.6]);
  const scales={greenhouse:1.25,tree:1.25,rabbit:1.5,farmer:1.25,sparrow:1.5,snail:1.5,basket:1.6,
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
  const pad=r.objectQueue[0].object.getObjectByName('Planting soil');
  assert.ok(pad);
  const irrigation=r.scene.getObjectByName('Vegetable Garden irrigation channel');
  assert.ok(irrigation.position.z<-14);
  assert.ok(r.dragTargets.find(t=>t.id==='vegetable-sparrow-1').constrainPosition(new THREE.Vector3(0,0,-50)).z<-13);
});

test('Each movable plot grows exactly one giant, recognizable harvest and can be planted again',()=>{
  const {r,tap,root}=placedGarden(),can=drag(r,'move-vegetable-watering-can');
  const basket=zone(r,'vegetable-harvest-drop-vegetable-basket-1');
  for(const id of ['carrot','watermelon','peanut']){
    const plot=tap('plant-'+id),bed=root('plot-'+id);
    assert.ok(plot.onTap());
    assert.ok(zone(r,'vegetable-water-'+id).onDrop(can));advance(r,3.4);
    const crop=bed.getObjectByName('Planted '+id);
    assert.equal(plotState(r,id),'ripe');
    assert.ok(crop.visible);
    const size=new THREE.Box3().setFromObject(crop).getSize(new THREE.Vector3());
    assert.ok(Math.max(size.x,size.y,size.z)>1.5,id+' giant produce');
    assert.ok(plot.onTap());advance(r,1);
    const fruit=drag(r,'move-vegetable-harvest-planted-'+id);
    assert.ok(fruit.enabled());
    assert.equal(r.dragTargets.filter(t=>t.id==='move-vegetable-harvest-planted-'+id).length,1);
    assert.ok(basket.onDrop(fruit,{point:basket.object.position.clone()}));advance(r,.5);
    assert.deepEqual(r.captureState().harvest.baskets[0],[id]);
    assert.equal(plotState(r,id),'empty');
    assert.ok(tap('basket-1').onTap());
  }
});
