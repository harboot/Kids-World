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
import {createSceneRide} from '../core/scene-ride.js';

test('Vegetable Garden retains three movable soil plots, dry play terrain and wide framing',()=>{
  const r=createVegetableGardenScene(THREE),s=r.scene;
  assert.equal(r.config.id,'vegetable-garden');
  assert.equal(r.config.title,'Vegetable Garden');
  assert.equal(r.objectQueue.length,19);
  assert.equal(r.tapTargets.length,20);
  assert.equal(r.dragTargets.length,33);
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
      if(obj.userData.inventoryKind==='cart'){
        const center=obj.position.clone().project(camera);assert.ok(Math.abs(center.x)<.9&&Math.abs(center.y)<.9);continue;
      }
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

test('Phase 5B supplies 19 movable items, one flock, and an independent farmer',()=>{
  const r=createVegetableGardenScene(THREE);
  const kinds=r.objectQueue.reduce((counts,{object})=>{
    const k=object.userData.inventoryKind;counts[k]=(counts[k]??0)+1;return counts;
  },{});
  assert.deepEqual(kinds,{plot:3,greenhouse:1,tomato:1,corn:1,pumpkin:1,eggplant:1,flowers:2,
    scarecrow:1,well:1,tree:4,flock:1,snail:1,cart:1});
  const farmer=r.scene.getObjectByName('Garden farmer');assert.ok(farmer.visible);
  assert.ok(!r.objectQueue.some(item=>item.object===farmer));
  assert.equal(r.scene.getObjectByName('Garden watering can'),undefined);
  assert.equal(r.scene.getObjectByName('Garden rabbit 1'),undefined);
  assert.equal(r.scene.getObjectByName('Cabbage plant 1'),undefined);
  assert.ok(r.tutorial,'automatic CORE inventory hand tutorial');
  const homes=r.objectQueue.map(item=>item.object.position.clone()),q=createObjectQueue(r.objectQueue);
  assert.equal(q.remaining,19);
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
  assert.ok(r.objectQueue.some(i=>i.object===cart));
  assert.equal(r.scene.getObjectByName('Harvest basket 1'),undefined);
  for(const t of r.dragTargets.filter(t=>t.id.startsWith('vegetable-')&&t.id!=='vegetable-cart')){
    const p=t.constrainPosition(new THREE.Vector3(100,0,-4));
    assert.ok(p.x<cart.position.x-1.5,t.id);
  }
  const state=captureSceneState(r),rebuilt=createVegetableGardenScene(THREE);
  restoreSceneState(rebuilt,state);
  assert.equal(createObjectQueue(rebuilt.objectQueue).remaining,0);
  assert.deepEqual(rebuilt.objectQueue.map(item=>item.object.position.toArray()),r.objectQueue.map(item=>item.object.position.toArray()));
  q.reset();r.reset();r.update(0);
  assert.ok(r.objectQueue.every(item=>!item.object.visible));
  assert.ok(farmer.visible);
});

test('5B models expose independent animation pivots and greenhouse glass remains transparent',()=>{
  const r=createVegetableGardenScene(THREE),s=r.scene;
  for(const name of ['Greenhouse door hinge','Tomato fruit 1','Corn ear','Pumpkin fruit','Eggplant fruit 1','Flower butterfly','Scarecrow arm','Well crank','Well bucket','Well rope','Cart wheel',
    'Harvest contents','Orchard fruit','Sparrow wing','Snail retractable body','Farmer straw hat']){
    assert.ok(s.getObjectByName(name),name);
  }
  let transparent=0;
  s.getObjectByName('Greenhouse').traverse(o=>{if(o.isMesh&&o.material.transparent)transparent++;});
  assert.ok(transparent>=6);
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
const drag=(r,id)=>r.dragTargets.find(t=>t.id===id);
const zone=(r,id)=>r.dropZones.find(z=>z.id===id);
const advance=(r,seconds)=>{for(let i=0;i<Math.ceil(seconds*60);i++)r.update(1/60);};
const fruitState=(r,id)=>r.captureState().harvest.fruits.find(f=>f.id===id);
const plotState=(r,id)=>r.captureState().planting.plots.find(p=>p.id===id).state;
const cartZone=r=>zone(r,'vegetable-harvest-drop-vegetable-cart');
test('Unplaced and placed dry fruits cannot grow until the farmer pours water',()=>{
  const r=createVegetableGardenScene(THREE),q=createObjectQueue(r.objectQueue);
  advance(r,20);assert.ok(r.captureState().harvest.fruits.every(f=>f.growth===0&&!f.watered));
  const {r:placed,root,tap}=placedGarden(),source=root('tomato-1').getObjectByName('Tomato fruit 1');
  assert.equal(source.visible,false);assert.ok(tap('tomato-1').onTap());
  advance(placed,.5);assert.equal(source.visible,false);
  let watered=false;for(let i=0;i<6000;i++){placed.update(1/60);const f=fruitState(placed,'vegetable-tomato-1-0');
    if(f.watered){watered=true;assert.ok(source.visible&&source.scale.x<.3);break;}}
  assert.ok(watered,'farmer visits tomato');advance(placed,3);
  assert.ok(source.visible&&source.scale.x>.14&&source.scale.x<1);
  advance(placed,40);assert.equal(fruitState(placed,'vegetable-tomato-1-0').state,'branch');assert.ok(source.visible);assert.ok(tap('tomato-1').onTap());advance(placed,2);assert.equal(fruitState(placed,'vegetable-tomato-1-0').state,'ground');
});
test('Autonomous gardener waters every placed crop and both flower groups, with no manual targets',()=>{
  const {r}=placedGarden();assert.ok(!r.dragTargets.some(t=>t.id.includes('watering-can')));
  assert.ok(!r.dropZones.some(z=>z.id.startsWith('vegetable-water-')));
  const seen=new Set(),pours=new Set();
  for(let i=0;i<9000;i++){r.update(1/60);const s=r.captureState();
    if(s.farmer.target)seen.add(s.farmer.target);
    if(s.farmer.mode==='pour'){pours.add(s.farmer.target);assert.ok(r.scene.getObjectByName('Farmer watering can').visible);}
    for(const f of s.harvest.fruits.filter(f=>f.id.startsWith('vegetable-')))if(!f.watered)assert.equal(f.growth,0);
  }
  assert.equal(pours.size,13);assert.equal(seen.size,13);
  assert.ok(r.captureState().harvest.fruits.every(f=>f.state==='branch'&&(!f.id.startsWith('vegetable-')||f.watered)));
  assert.ok(r.captureState().planting.plots.every(p=>p.state==='ripe'));
  assert.equal(r.captureState().farmer.flowers.length,2);
});
test('Flock is one queued group; each bird flies a high distinct path and returns to its own starting point',()=>{
  const {r,tap,root}=placedGarden(),flock=root('sparrows');
  const birds=[1,2,3].map(i=>flock.getObjectByName('Flock sparrow '+i)),homes=birds.map(b=>b.position.clone());
  assert.ok(tap('sparrows').onTap());assert.equal(tap('sparrows').onTap(),false);
  advance(r,3);
  assert.ok(birds.every(b=>b.position.y>5));
  assert.equal(new Set(birds.map(b=>Math.sign(b.position.x)+','+Math.sign(b.position.z))).size,3);
  const state=captureSceneState(r),fresh=createVegetableGardenScene(THREE);restoreSceneState(fresh,state);
  for(const b of birds)assert.ok(fresh.scene.getObjectByName(b.name).position.distanceTo(b.position)<1e-8);
  advance(r,4);assert.ok(birds.every((b,i)=>b.position.distanceTo(homes[i])<1e-8));assert.ok(tap('sparrows').enabled());
});
test('Greenhouse camera ride, scarecrow, well, flowers and snails retain independent animations',()=>{
  let ride;const {r,tap,root}=placedGarden({startSceneRide:value=>{ride=value;return true;}});
  for(const id of ['greenhouse','well','scarecrow','snail-1','flowers-1'])assert.ok(tap(id).onTap());
  const eye=new THREE.Vector3(),look=new THREE.Vector3();assert.ok(ride.sample(eye,look,{time:2.5}));assert.ok(eye.distanceTo(look)>.1);
  advance(r,1);assert.ok(root('greenhouse').getObjectByName('Greenhouse door hinge').rotation.y< -1);
  assert.ok(root('well').getObjectByName('Well bucket').position.y<.5);
  assert.ok(root('sparrows').getObjectByName('Flock sparrow 1').position.y>1);
  assert.equal(root('snail-1').getObjectByName('Garden snail 1').position.x,-.55);
  assert.equal(root('snail-1').getObjectByName('Snail retractable body').visible,false);
  advance(r,2.3);assert.ok(root('well').getObjectByName('Well bucket water').visible);
  advance(r,6);assert.equal(root('greenhouse').getObjectByName('Greenhouse door hinge').rotation.y,0);
  assert.equal(root('sparrows').getObjectByName('Flock sparrow 1').position.y,0);
});
test('Farmer replans when a dry plant is moved and restores watering without replaying effects',()=>{
  const {r,root}=placedGarden();r.update(.01);const initially=r.captureState().farmer.target;
  const target=drag(r,initially);assert.ok(r.dropZones[0].onDrop(target,{point:new THREE.Vector3(-7,.25,-2)}));
  advance(r,.2);
  for(let i=0;i<1800&&r.captureState().farmer.mode!=='pour';i++)r.update(1/60);
  assert.equal(r.captureState().farmer.mode,'pour');
  const saved=captureSceneState(r),fresh=createVegetableGardenScene(THREE);restoreSceneState(fresh,saved);
  assert.deepEqual(fresh.captureState().farmer,r.captureState().farmer);
  assert.ok(fresh.scene.getObjectByName('Farmer watering can').visible);
  advance(r,3);advance(fresh,3);assert.deepEqual(fresh.captureState().harvest,r.captureState().harvest);
  r.reset();assert.equal(r.captureState().farmer.mode,'idle');assert.ok(r.captureState().harvest.fruits.every(f=>!f.watered&&f.growth===0));
});
test('Growing crop moves with its fruit; mature crop is locked while harvested fruit can move and regrow',()=>{
  const {r,root,tap}=placedGarden();
  const plant=drag(r,'vegetable-tomato-1'),fruit=drag(r,'move-vegetable-harvest-vegetable-tomato-1-0'),source=root('tomato-1').getObjectByName('Tomato fruit 1');
  for(let i=0;i<6000&&!fruitState(r,'vegetable-tomato-1-0').watered;i++)r.update(1/60);
  assert.ok(plant.enabled());assert.ok(!fruit.enabled());
  assert.ok(r.dropZones[0].onDrop(plant,{point:new THREE.Vector3(-7,.25,1)}));
  plant.onDragState(true);const growth=fruitState(r,'vegetable-tomato-1-0').growth;
  advance(r,40);assert.equal(fruitState(r,'vegetable-tomato-1-0').growth,growth);
  plant.onDragState(false);advance(r,40);
  assert.ok(fruit.enabled()&&source.visible);assert.equal(plant.enabled(),false);
  assert.ok(tap('tomato-1').onTap());advance(r,2);assert.ok(fruit.enabled());
  const p=plant.object.position.clone();
  assert.equal(r.dropZones[0].onDrop(plant,{point:new THREE.Vector3(7,.25,1)}),false);
  assert.ok(plant.object.position.equals(p));assert.ok(cartZone(r).onDrop(fruit));advance(r,.4);
  const f=fruitState(r,'vegetable-tomato-1-0');assert.equal(f.watered,false);assert.equal(f.growth,0);assert.equal(source.visible,false);
  assert.ok(plant.enabled());advance(r,70);assert.ok(fruit.enabled()&&source.visible,'farmer rewaters and fruit ripens on plant');assert.ok(tap('tomato-1').onTap());advance(r,2);assert.ok(fruit.enabled());
});
test('Actual raycast gestures drag a ripe giant fruit into the cart on landscape screens',()=>{
  const {r,tap}=placedGarden();advance(r,150);
  const camera=new THREE.PerspectiveCamera(sceneVerticalFov(16/9,r.config.framing),16/9,.1,100);
  camera.position.set(...r.config.position);camera.lookAt(...r.config.target);camera.updateMatrixWorld();
  const canvas={getBoundingClientRect:()=>({left:0,top:0,width:960,height:540})};
  const project=createTapGuideProjector(THREE,{camera,canvas}),accepted=[];
  const gestures=createDragDrop(THREE,{canvas,camera,onAccepted:(t,z)=>accepted.push([t.id,z?.id])});
  gestures.setScene('vegetable-garden',r.dragTargets,r.dropZones);
  const fruit=drag(r,'move-vegetable-harvest-planted-carrot'),hint=project(fruit,r.dragTargets);
  assert.ok(hint?.to);const event=p=>({clientX:p.x,clientY:p.y,pointerType:'touch'});
  const attached=fruit.object;gestures.prepare(event(hint));assert.ok(gestures.move(event(hint.to)));assert.equal(attached.visible,false);gestures.cancel();assert.equal(fruit.object,attached);assert.equal(attached.visible,true);
  gestures.prepare(event(hint));assert.ok(gestures.move(event(hint.to)));assert.ok(gestures.finish(event(hint.to)));
  assert.deepEqual(accepted.at(-1),[fruit.id,'vegetable-harvest-drop-vegetable-cart']);advance(r,.4);
  assert.deepEqual(r.captureState().harvest.cart.types,['carrot']);
});
test('Vegetable Garden closer camera and larger props retain safe placement across landscape ratios',()=>{
  const r=createVegetableGardenScene(THREE);
  assert.deepEqual(r.config.position,[0,6.8,10.5]);
  assert.deepEqual(r.config.target,[0,.8,-1]);
  const scales={greenhouse:1.25,tree:1.25,flock:1.5,snail:1.5,
    tomato:1.25,corn:1.25,pumpkin:1.25,cabbage:1.3,eggplant:1.25};
  for(const item of r.objectQueue){
    if(item.id==='vegetable-cart')continue;
    const o=item.object,home=o.position.clone(),kind=o.userData.inventoryKind;
    if(scales[kind])assert.equal(o.scale.x,scales[kind],item.id);
    const drag=r.dragTargets.find(t=>t.id===item.id);
    assert.ok(Math.abs(drag.constrainPosition(new THREE.Vector3(0,0,50)).z-3.948125)<1e-8,item.id+' shared front limit');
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
  const sparrow=r.dragTargets.find(t=>t.id==='vegetable-flowers-1');
  const left=sparrow.constrainPosition(new THREE.Vector3(-100,0,-4));
  const right=sparrow.constrainPosition(new THREE.Vector3(100,0,-4));
  assert.ok(-left.x>11&&right.x>9.23,'front-left extension without moving the right road');
  assert.ok(sparrow.constrainPosition(new THREE.Vector3(-100,0,3)).x<-7.4);
  assert.ok(sparrow.constrainPosition(new THREE.Vector3(-100,0,50)).z>4.5);
  assert.ok(right.x<cartRoadX(right.z)-1.65,'road stays clear');
  const pad=r.objectQueue.find(i=>i.id==='vegetable-plot-carrot').object.getObjectByName('Planting soil');
  assert.ok(pad);
  const irrigation=r.scene.getObjectByName('Vegetable Garden irrigation channel');
  assert.ok(irrigation.position.z<-14);
  assert.ok(sparrow.constrainPosition(new THREE.Vector3(0,0,-50)).z<-13);
});

test('All three plots grow giant harvests, cart carries three larger fruits and returns empty',()=>{
  const {r,tap}=placedGarden();advance(r,150);
  const cart=cartZone(r).object,home=cart.position.clone();
  for(const id of ['carrot','watermelon','peanut']){
    assert.equal(plotState(r,id),'ripe');assert.ok(!drag(r,'vegetable-plot-'+id).enabled());
    assert.ok(tap('plot-'+id).onTap());advance(r,1);assert.equal(plotState(r,id),'harvest');
    const fruit=drag(r,'move-vegetable-harvest-planted-'+id);assert.ok(fruit.enabled());
    const size=new THREE.Box3().setFromObject(fruit.object).getSize(new THREE.Vector3());assert.ok(Math.max(size.x,size.y,size.z)>1.5);
    assert.ok(cartZone(r).onDrop(fruit,{point:cart.position.clone()}));advance(r,.4);
    assert.ok(['empty','growing'].includes(plotState(r,id)));
  }
  assert.deepEqual(r.captureState().harvest.cart.types,['carrot','watermelon','peanut']);
  const loaded=cart.getObjectByName('Harvest contents').children.filter(o=>o.visible);assert.equal(loaded.length,3);
  for(const o of loaded){const size=new THREE.Box3().setFromObject(o).getSize(new THREE.Vector3());assert.ok(Math.max(size.x,size.y,size.z)>1.0);}
  assert.equal(cartZone(r).onDrop(drag(r,'move-vegetable-harvest-vegetable-tomato-1-0')),false);
  advance(r,1);assert.ok(r.captureState().harvest.cart.departing);
  const snapshot=captureSceneState(r),fresh=createVegetableGardenScene(THREE);restoreSceneState(fresh,snapshot);
  assert.deepEqual(fresh.captureState().harvest.cart,r.captureState().harvest.cart);
  advance(r,2.6);assert.ok(cart.position.z>8);assert.equal(r.captureState().harvest.cart.types.length,3);
  advance(r,1.5);assert.ok(cart.position.z<-20);assert.deepEqual(r.captureState().harvest.cart.types,[]);assert.deepEqual(r.getHarvestOrders(),[null,null,null]);
  advance(r,7);assert.ok(cart.position.distanceTo(home)<1e-6);assert.ok(tap('cart').enabled());assert.deepEqual(r.getHarvestOrders(),['apple','tomato','corn']);
});

test('Partial orders persist after unmatched cargo and across restore',()=>{
  const {r,tap}=placedGarden();advance(r,150);
  for(const key of ['plot-carrot','plot-watermelon','tomato-1'])assert.ok(tap(key).onTap());advance(r,2);
  for(const id of ['planted-carrot','planted-watermelon','vegetable-tomato-1-0']){
    assert.ok(cartZone(r).onDrop(drag(r,'move-vegetable-harvest-'+id)));advance(r,.4);
  }
  advance(r,15);
  assert.deepEqual(r.getHarvestOrders(),[null,null,'peanut']);
  const fresh=createVegetableGardenScene(THREE);restoreSceneState(fresh,captureSceneState(r));
  assert.deepEqual(fresh.getHarvestOrders(),[null,null,'peanut']);
  assert.ok(tap('plot-peanut').onTap());advance(r,1);
  assert.ok(cartZone(r).onDrop(drag(r,'move-vegetable-harvest-planted-peanut')));advance(r,.4);
  assert.ok(tap('cart').enabled());tap('cart').onTap();advance(r,15);
  assert.deepEqual(r.getHarvestOrders(),['apple','tomato','corn']);
});

test('All four trees lock when their fruit ripens; tapping releases only the fruit for dragging',()=>{
  const {r,tap,root}=placedGarden();
  for(let i=1;i<=4;i++)assert.ok(drag(r,'vegetable-tree-'+i).enabled(),'unripe tree is movable');
  advance(r,170);
  const fresh=createVegetableGardenScene(THREE);restoreSceneState(fresh,captureSceneState(r));
  for(const [i,type] of ['apple','orange','durian','banana'].entries()){
    const key='tree-'+(i+1),id='vegetable-'+key+'-0';
    assert.equal(root(key).userData.fruitType,type);
    assert.equal(fruitState(r,id).state,'branch');assert.ok(tap(key).enabled());
    const tree=drag(r,'vegetable-'+key),fruit=drag(r,'move-vegetable-harvest-'+id);
    const source=root(key).getObjectByName('Orchard fruit'),before=tree.object.position.clone();
    assert.equal(tree.enabled(),false,'ripe tree is locked');
    assert.equal(drag(fresh,'vegetable-'+key).enabled(),false,'lock survives restore');
    assert.equal(fruit.enabled(),true,'ripe fruit directly draggable');
    assert.equal(r.dropZones[0].onDrop(tree,{point:new THREE.Vector3(-5+i*2,.25,3)}),false);
    assert.ok(tree.object.position.equals(before));
    assert.ok(source.visible);
    if(i===0){assert.ok(cartZone(r).onDrop(fruit));advance(r,.4);assert.ok(!source.visible);assert.ok(tree.enabled());continue;}
    assert.ok(tap(key).onTap());advance(r,2);
    assert.equal(fruitState(r,id).state,'ground');
    assert.ok(!source.visible&&fruit.enabled());
    assert.equal(tree.enabled(),false,'tree stays locked until harvest is collected');
    assert.ok(tree.object.position.equals(before));

  }
});
test('Cart is unavailable before box placement and the two snails patrol together and hide in place on one tap',()=>{
  const r=createVegetableGardenScene(THREE),q=createObjectQueue(r.objectQueue);
  const cart=r.tapTargets.find(t=>t.id==='tap-vegetable-cart');
  assert.equal(cart.onTap(),false);assert.equal(q.current.id,'vegetable-cart');
  assert.ok(q.place(q.current,{point:new THREE.Vector3(0,0,0)}));
  assert.ok(cart.enabled());
  const {r:s,tap,root}=placedGarden(),pair=root('snail-1');
  const a=pair.getObjectByName('Garden snail 1'),b=pair.getObjectByName('Garden snail 2'),ax=a.position.x,bx=b.position.x;
  advance(s,2);assert.ok(a.position.x<ax&&b.position.x>bx);
  advance(s,6);assert.ok(a.position.x>ax&&b.position.x<bx);
  const pause=[a.position.x,b.position.x];assert.ok(tap('snail-1').onTap());
  advance(s,1);assert.deepEqual([a.position.x,b.position.x],pause);
  assert.ok([a,b].every(o=>!o.getObjectByName('Snail retractable body').visible));
  const fresh=createVegetableGardenScene(THREE);restoreSceneState(fresh,captureSceneState(s));
  assert.deepEqual([1,2].map(i=>fresh.scene.getObjectByName('Garden snail '+i).position.x),pause);
  advance(s,2);assert.deepEqual([a.position.x,b.position.x],pause);
  advance(s,2);assert.ok([a,b].every(o=>o.getObjectByName('Snail retractable body').visible));
  assert.notDeepEqual([a.position.x,b.position.x],pause);
});

test('Farmer avoids solid obstacles whenever a normal route exists',()=>{
  const {r,root}=placedGarden();
  const farmer=r.scene.getObjectByName('Garden farmer'),plot=root('plot-carrot'),block=root('greenhouse');
  // A single blocker lies between the farmer and plot, but can be bypassed.
  for(const item of r.objectQueue)if(item.object!==plot&&item.object!==block)item.object.visible=false;
  plot.position.set(0,.25,-5);block.position.set(0,.25,-1.5);farmer.position.set(0,.25,2);
  for(let i=0;i<1200&&plotState(r,'carrot')==='empty';i++){
    r.update(1/60);const state=r.captureState().farmer;
    assert.equal(state.fallback,false,'normal detour must not disable collision');
    const dx=Math.abs(farmer.position.x-block.position.x),dz=Math.abs(farmer.position.z-block.position.z);
    assert.ok(Math.hypot(Math.max(0,dx-1.65),Math.max(0,dz-1.475))>=.32-1e-6,'farmer must not enter greenhouse footprint');
  }
  assert.notEqual(plotState(r,'carrot'),'empty');
});
test('Farmer temporarily bypasses collision only when trapped and restores it after escape',()=>{
  const {r,root}=placedGarden();
  const farmer=r.scene.getObjectByName('Garden farmer'),plot=root('plot-carrot'),block=root('greenhouse');
  for(const item of r.objectQueue)if(item.object!==plot&&item.object!==block)item.object.visible=false;
  plot.position.set(0,.25,-5);block.position.set(0,.25,0);farmer.position.copy(block.position);
  r.update(1/60);assert.equal(r.captureState().farmer.fallback,true,'trapped inside solid');
  const snapshot=captureSceneState(r),fresh=createVegetableGardenScene(THREE);restoreSceneState(fresh,snapshot);
  assert.equal(fresh.captureState().farmer.fallback,true);
  let escaped=false;
  for(let i=0;i<1200&&plotState(r,'carrot')==='empty';i++){
    r.update(1/60);const state=r.captureState().farmer;
    if(!state.fallback&&state.mode==='walk')escaped=true;
  }
  assert.ok(escaped,'collision restored before reaching the plant');
  assert.notEqual(plotState(r,'carrot'),'empty');assert.equal(r.captureState().farmer.fallback,false);
});
test('Farmer tap follows a moving third-person view and the CORE ride restores original camera',()=>{
  const camera=new THREE.PerspectiveCamera(),home=new THREE.Vector3(0,6.8,10.5);camera.position.copy(home);
  const ride=createSceneRide(THREE,{camera});
  const {r,tap}=placedGarden({startSceneRide:config=>ride.start(config)});
  assert.ok(tap('farmer').onTap());assert.ok(ride.active);
  const farmer=r.scene.getObjectByName('Garden farmer');
  for(let i=0;i<120;i++){r.update(1/60);ride.update(1/60);}
  const delta=camera.position.clone().sub(farmer.position);
  assert.ok(Math.abs(delta.y-3.45)<.01);assert.ok(Math.abs(Math.hypot(delta.x,delta.z)-4)<.01);
  assert.ok(delta.x*Math.sin(farmer.rotation.y)+delta.z*Math.cos(farmer.rotation.y)<-3.99);
  const old=camera.position.clone();
  for(let i=0;i<420&&camera.position.distanceTo(old)<=.05;i++){r.update(1/60);ride.update(1/60);}
  assert.ok(camera.position.distanceTo(old)>.05);
  ride.cancel();assert.ok(camera.position.equals(home));assert.equal(ride.active,false);
});

test('Idle sparrows independently look around, peck and ruffle wings; phase restores and pauses for reduced motion',()=>{
  let reduced=false;const {r,root,tap}=placedGarden({reducedMotion:()=>reduced});
  const flock=root('sparrows'),birds=[1,2,3].map(i=>flock.getObjectByName('Flock sparrow '+i));
  const heads=birds.map(b=>b.getObjectByName('Sparrow head'));
  const initial=heads.map(h=>h.rotation.toArray());advance(r,1.2);
  assert.ok(heads.every((h,i)=>h.rotation.y!==initial[i][1]));
  assert.notEqual(heads[0].rotation.y,heads[1].rotation.y);
  const pose=heads.map(h=>h.rotation.toArray()),snapshot=captureSceneState(r);
  const fresh=createVegetableGardenScene(THREE);restoreSceneState(fresh,snapshot);
  assert.deepEqual([1,2,3].map(i=>fresh.scene.getObjectByName('Flock sparrow '+i).getObjectByName('Sparrow head').rotation.toArray()),pose);
  reduced=true;advance(r,1);assert.deepEqual(heads.map(h=>h.rotation.toArray()),pose);
  reduced=false;assert.ok(tap('sparrows').onTap());advance(r,3);assert.ok(birds.every(b=>b.position.y>5));
  advance(r,4);assert.ok(birds.every(b=>b.position.y===0));advance(r,1);
  assert.notDeepEqual(heads.map(h=>h.rotation.toArray()),pose);
});

test('Refined banana tree has broad double-sided leaves and a closed tapered fruit; birds fold and spread wings',()=>{
  const {r,root,tap}=placedGarden(),banana=root('tree-4'),crown=banana.getObjectByName('Apple tree crown — banana leaf crown');
  assert.ok(banana.getObjectByName('Banana pseudostem'));assert.ok(crown);
  assert.ok(crown.children.some(o=>o.isInstancedMesh&&o.material.side===THREE.DoubleSide&&o.count>=7));
  const fruit=banana.getObjectByName('Orchard fruit');
  const curved=fruit.children.find(o=>o.isMesh&&o.geometry.type==='BufferGeometry');
  assert.ok(curved&&curved.geometry.index.count>600);
  const wings=[];root('sparrows').traverse(o=>{if(o.name==='Sparrow wing')wings.push(o);});
  assert.equal(wings.length,6);assert.ok(wings.every(w=>Math.abs(w.rotation.y)>1));
  assert.ok(tap('sparrows').onTap());advance(r,3);assert.ok(wings.every(w=>Math.abs(w.rotation.y)<.1));
  advance(r,4);assert.ok(wings.every(w=>Math.abs(w.rotation.y)>1));
});
test('Farmer turns body and head gradually even when changing route',()=>{
  const {r,root}=placedGarden(),farmer=r.scene.getObjectByName('Garden farmer');
  const plot=root('plot-carrot');for(const item of r.objectQueue)if(item.object!==plot)item.object.visible=false;
  farmer.position.set(0,.25,2);farmer.rotation.y=0;plot.position.set(0,.25,-5);
  const dt=1/60;let prev=r.captureState().farmer,turned=false;
  for(let i=0;i<180;i++){
    r.update(dt);const state=r.captureState().farmer;
    assert.ok(Math.abs(state.yaw-prev.yaw)<=3.2*dt+1e-8);
    assert.ok(Math.abs(state.headYaw-prev.headYaw)<.075);
    if(Math.abs(state.yaw)>1)turned=true;
    prev=state;
  }
  assert.ok(turned);
});

test('Farmer patrols without watering and waters with a longer sweeping stream',()=>{
  const empty=createVegetableGardenScene(THREE);
  for(const item of empty.objectQueue)item.object.visible=false;
  const initial=empty.captureState().farmer;
  advance(empty,2);
  const idle=empty.captureState().farmer;
  assert.notDeepEqual(idle.position,initial.position);
  assert.ok(['patrol','inspect'].includes(idle.mode));
  const {r}=placedGarden();
  for(let i=0;i<1800&&r.captureState().farmer.mode!=='pour';i++)r.update(1/60);
  assert.equal(r.captureState().farmer.mode,'pour');
  const can=r.scene.getObjectByName('Farmer watering can');
  const drops=[];r.scene.traverse(o=>{if(o.name==='Farmer water droplet')drops.push(o);});
  assert.equal(drops.length,24);assert.ok(can.visible);
  assert.ok(drops.every(d=>!d.visible));
  advance(r,.8);assert.ok(drops.every(d=>d.visible));
  const prev=drops[0].position.clone();advance(r,.05);assert.ok(prev.distanceTo(drops[0].position)>.001);
  const first=can.getWorldQuaternion(new THREE.Quaternion());advance(r,1);
  assert.ok(drops.every(d=>d.visible));assert.ok(first.angleTo(can.getWorldQuaternion(new THREE.Quaternion()))>.1);
  advance(r,2.2);assert.ok(drops.every(d=>!d.visible));
  advance(r,.25);assert.ok(!can.visible);
});

test('All vegetable varieties remain attached and locked when ripe, and tap releases only produce',()=>{
  const {r,tap,root}=placedGarden();advance(r,160);
  const snapshot=captureSceneState(r),fresh=createVegetableGardenScene(THREE);
  restoreSceneState(fresh,snapshot);
  for(const [key,name] of [['tomato-1','Tomato fruit 1'],['corn-1','Corn ear'],['pumpkin-1','Pumpkin fruit'],['eggplant','Eggplant fruit 1'],
    ['plot-carrot','Planted carrot'],['plot-watermelon','Planted watermelon'],['plot-peanut','Planted peanut']]){
    const id=key.startsWith('plot-')?'planted-'+key.slice(5):'vegetable-'+key+'-0';
    const owner=drag(r,'vegetable-'+key),fruit=drag(r,'move-vegetable-harvest-'+id),source=root(key).getObjectByName(name);
    const before=owner.object.position.clone();
    assert.equal(fruitState(r,id).state,'branch',key);assert.ok(source.visible,key);
    assert.ok(!owner.enabled()&&fruit.enabled(),key);
    assert.ok(!drag(fresh,'vegetable-'+key).enabled(),key+' restored lock');
    assert.equal(r.dropZones[0].onDrop(owner,{point:new THREE.Vector3(0,.25,3)}),false);
    assert.ok(tap(key).onTap(),key);advance(r,2);
    assert.ok(fruit.enabled()&&!source.visible,key);
    assert.ok(owner.object.position.equals(before)&&!owner.enabled(),key);
  }
});
test('Patrolling farmer inspects plants, restores route, and prioritizes a newly dry crop',()=>{
  const {r,tap}=placedGarden();advance(r,150);
  const inspected=new Set();let snapshot;
  for(let i=0;i<2400;i++){
    r.update(1/60);const f=r.captureState().farmer;
    assert.ok(!r.scene.getObjectByName('Farmer watering can').visible);
    if(f.mode==='inspect'&&f.target)inspected.add(f.target);
    if(f.mode==='patrol'&&!snapshot)snapshot=captureSceneState(r);
  }
  assert.ok(inspected.size>=3);
  const fresh=createVegetableGardenScene(THREE);restoreSceneState(fresh,snapshot);
  assert.equal(fresh.captureState().farmer.mode,'patrol');
  const before=fresh.captureState().farmer.position;advance(fresh,1);
  assert.notDeepEqual(fresh.captureState().farmer.position,before);
  assert.ok(tap('tomato-1').onTap());advance(r,2);
  assert.ok(cartZone(r).onDrop(drag(r,'move-vegetable-harvest-vegetable-tomato-1-0')));
  advance(r,1);
  assert.equal(r.captureState().farmer.target,'vegetable-tomato-1');
  assert.ok(['walk','pour'].includes(r.captureState().farmer.mode));
});
