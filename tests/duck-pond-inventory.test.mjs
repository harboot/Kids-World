import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import { createDuckPondScene } from '../areas/flower-garden/duck-pond-scene.js';
import { buildDuckPondTerrain } from '../areas/flower-garden/duck-pond-terrain.js';
import { createObjectQueue,validateObjectQueue } from '../core/object-queue.js';
import { captureSceneState,restoreSceneState } from '../core/scene-state.js';
import { createObjectPreviewCamera,OBJECT_PREVIEW_FILL } from '../core/renderer.js';
import { createSceneTemplate } from '../core/scene-template.js';
import { createSurfacePlacement } from '../core/surface-placement.js';

const make=()=>createDuckPondScene(THREE,{reducedMotion:()=>true});
const V=(x,z)=>new THREE.Vector3(x,0,z);
const expected=['pond-mother-duck','pond-duckling-1','pond-duckling-2','pond-frog','pond-lily-1','pond-bench','pond-bench-2','pond-willow','pond-tree-1','pond-tree-2','pond-sakura-1','pond-sakura-2','pond-sakura-3','pond-turtle','pond-turtle-2','pond-koi','pond-boat','pond-flowers-1','pond-flowers-2','pond-bridge','pond-fisherman'];
function assertSurfaces(entries){
  const scene=new THREE.Scene(),matte=c=>new THREE.MeshLambertMaterial({color:c});
  const {ground,water}=buildDuckPondTerrain(THREE,{scene,matte});
  const template=createSceneTemplate({id:'duck-pond',title:'Duck Pond',renderScene:scene,ground,arena:{minZ:-12,maxHalfWidth:17,perspectiveOriginZ:12.2,taper:.72}});
  const policy=createSurfacePlacement(THREE,{constrainArena:template.constrainPosition,ground,water,shoreWidth:.82});
  for(const entry of entries){
    if(['pond-bridge','pond-fisherman'].includes(entry.id))continue;
    const {x,y,z}=entry.object.position,isFrog=entry.id==='pond-frog',isLily=entry.id.startsWith('pond-lily'),
      isDuck=entry.id.includes('duck'),isKoi=entry.id==='pond-koi',isBoat=entry.id==='pond-boat',isTurtle=entry.id.startsWith('pond-turtle');
    const allowed=isFrog?'shore':isLily||isDuck||isKoi||isBoat?'water':isTurtle?'land':['land','shore'];
    const margin=isFrog?.34:isLily||isKoi?.98:isBoat?.66:isTurtle?.85:isDuck?entry.id==='pond-mother-duck'?.65:.43:entry.id.startsWith('pond-bench')?1.08:entry.id==='pond-willow'?.49:entry.id.startsWith('pond-flowers')?.65:entry.id.startsWith('pond-sakura')?.35*.91:.35*.83;
    assert.ok(policy.allows(x,z,allowed,margin),entry.id);
    assert.ok(Math.abs(y-(isLily?water.height+.025:isKoi?water.height-.035:isDuck||isBoat?water.height:isFrog?ground(x,z)+.015:ground(x,z)))<1e-7,entry.id);
    const bounded=template.constrainPosition(V(x,z),margin);
    assert.ok(Math.hypot(x-bounded.x,z-bounded.z)<1e-7,entry.id+' arena');
  }
}

test('21 assembled roots are queued in order with shared movement pivots and valid surfaces',()=>{
  const r=make(),entries=validateObjectQueue(r.objectQueue,r.scene);
  assert.deepEqual(entries.map(e=>e.id),expected);
  assert.equal(r.dragTargets.filter(t=>expected.includes(t.id)).length,21);
  assert.equal(r.tapTargets.filter(t=>t.id.startsWith('tap-pond-food-')).length,1);
  assertSurfaces(entries);
  const mother=entries[0].object,child=entries[1].object,frog=entries[3].object;
  assert.ok(mother.scale.x>child.scale.x);
  assert.equal(mother.getObjectsByProperty('name','Duck wing').length,2);
  assert.equal(child.getObjectsByProperty('name','Duck paddle foot').length,2);
  assert.equal(frog.getObjectsByProperty('name','Frog hind leg').length,2);
  assert.equal(entries[4].object.getObjectsByProperty('name','Lily petal').length,24);
  const homes=entries.map(e=>e.object.position.clone());
  const queue=createObjectQueue(entries);
  assert.ok(entries.every(e=>!e.object.visible));
  for(let i=0;i<entries.length;i++){
    const item=queue.current;
    assert.equal(item,entries[i]);
    assert.equal(queue.place(item,{point:homes[i]}),true,item.id);
  }
  assert.equal(queue.remaining,0);
  assert.ok(entries.every(e=>e.object.visible));
  assertSurfaces(entries);
  queue.close();
  r.reset();
  entries.forEach((e,i)=>assert.ok(e.object.position.distanceTo(homes[i])<1e-9));
});

test('invalid-surface inventory drops snap, placed objects move and queue session restores',()=>{
  const r=make(),entries=r.objectQueue,queue=createObjectQueue(entries);
  const wrong=entries.map(e=>[e.object.position.x,e.object.position.z]);wrong[0]=[7.5,-4];wrong[3]=[0,0];wrong[9]=[0,0];
  for(let i=0;i<wrong.length;i++){
    const item=queue.current,point=V(...wrong[i]),preview=point.clone();
    assert.equal(item.constrainPreview(preview),preview);
    assert.equal(queue.place(item,{point}),true,item.id);
  }
  assert.equal(queue.remaining,0);
  assertSurfaces(entries);
  const t=r.dragTargets.find(t=>t.id==='pond-mother-duck'),zone=r.dropZones[0];
  assert.equal(zone.onDrop(t,{point:V(100,100)}),true);
  assertSurfaces(entries);
  const state=captureSceneState(r),rebuilt=make();
  restoreSceneState(rebuilt,state);
  const restored=createObjectQueue(rebuilt.objectQueue);
  assert.equal(restored.remaining,0);
  for(let i=0;i<entries.length;i++)assert.deepEqual(rebuilt.objectQueue[i].object.position.toArray(),entries[i].object.position.toArray());
  queue.close();restored.close();
});

test('every model fits the existing silhouette preview with finite geometry',()=>{
  const r=make(),queue=createObjectQueue(r.objectQueue);
  for(const item of r.objectQueue){
    const model=item.object.clone(true);model.position.set(0,0,0);model.visible=true;
    for(const aspect of [16/9,2.4,1]){
      const camera=createObjectPreviewCamera(THREE,model,aspect);assert.ok(camera,item.id);
      const bounds=new THREE.Box2(),v=new THREE.Vector3(),instance=new THREE.Matrix4();
      model.traverseVisible(node=>{
        if(!node.isMesh)return;
        const pos=node.geometry.attributes.position;
        for(let n=0;n<(node.isInstancedMesh?node.count:1);n++){
          if(node.isInstancedMesh)node.getMatrixAt(n,instance);
          for(let i=0;i<pos.count;i++){
            v.fromBufferAttribute(pos,i);
            if(node.isInstancedMesh)v.applyMatrix4(instance);
            v.applyMatrix4(node.matrixWorld).project(camera);
            assert.ok([v.x,v.y,v.z].every(Number.isFinite)&&v.z>=-1&&v.z<=1,item.id);
            bounds.expandByPoint(new THREE.Vector2(v.x*Math.max(1,aspect),v.y*Math.max(1,1/aspect)));
          }
        }
      });
      const size=bounds.getSize(new THREE.Vector2()),fill=Math.max(size.x,size.y)/2;
      assert.ok(Math.abs(fill-OBJECT_PREVIEW_FILL)<1e-6,item.id+' fill '+fill);
    }
    model.traverse(node=>{if(node.isInstancedMesh)node.dispose();});
  }
  queue.close();
});

test('trees can move to the extended rear bank; bridge and fisherman snap to their fixed homes',()=>{
  const r=make(),entries=r.objectQueue,queue=createObjectQueue(entries);
  const bridge=entries.find(e=>e.id==='pond-bridge'),fisher=entries.find(e=>e.id==='pond-fisherman');
  const b=bridge.object.position.clone(),f=fisher.object.position.clone();
  while(queue.current){const item=queue.current;assert.equal(queue.place(item,{point:item.id==='pond-bridge'||item.id==='pond-fisherman'?V(2,1):item.object.position.clone()}),true,item.id);}
  assert.ok(bridge.object.position.equals(b)&&fisher.object.position.equals(f));
  const t=r.dragTargets.find(t=>t.id==='pond-willow');
  assert.ok(r.dropZones[0].onDrop(t,{point:V(0,-5.8)}));
  assert.ok(t.object.position.z<-4.5);
  for(const id of ['pond-bridge','pond-fisherman']){
    const target=r.dragTargets.find(t=>t.id===id),zone=r.dropZones.find(z=>z.accepts(target));
    assert.equal(target.enabled(),false);
    assert.equal(zone.onDrop(target,{point:V(0,0)}),false);
  }
  queue.close();
});
