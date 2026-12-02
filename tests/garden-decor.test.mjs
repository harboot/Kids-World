import assert from 'node:assert/strict';
import {test} from 'node:test';
import * as THREE from '../vendor/three.module.min.js';
import {addGardenDecor,SWING_SITE,swingPose,WINDMILL_SITE,PICNIC_SITE,inwardYaw,sunflowerLayout} from '../areas/flower-garden/garden-decor.js';
import {createTerrain,pondDistance} from '../areas/flower-garden/garden-terrain.js';
import {createGardenBatcher} from '../areas/flower-garden/garden-batches.js';
import {rectangleBounds} from '../core/geometry.js';
const ground=createTerrain(45,58).getTerrainHeight;
test('swing follows pendulum arc and rest seat is above terrain',()=>{
  const rest=swingPose(0,{});assert.ok(rest.y>.5&&rest.y<.9);assert.equal(Math.abs(rest.z),0);
  for(let a=-.34;a<=.34;a+=.01){
    const p=swingPose(a,{});assert.ok(Math.abs(Math.hypot(p.y-SWING_SITE.pivot,p.z)-SWING_SITE.rope)<1e-8);
    assert.ok(p.y+ground(SWING_SITE.x,SWING_SITE.z)>ground(SWING_SITE.x,SWING_SITE.z+p.z));
  }
  for(const p of [WINDMILL_SITE,PICNIC_SITE,SWING_SITE])assert.ok(pondDistance(p.x,p.z)>1.2);
});
test('swing camera mounts, moves, stops and can be mounted again',()=>{
  const scene=new THREE.Scene(),obstacles=[];
  const mesh=(g,m,x,y,z,sx,sy,sz,parent=scene)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);parent.add(o);return o;};
  let reduced=false,ended=0,rideCamera,prompt;
  const decor=addGardenDecor(THREE,{scene,camera:new THREE.PerspectiveCamera(),mesh,box:new THREE.BoxGeometry(1,1,1),
    facet:new THREE.IcosahedronGeometry(1,0),matte:color=>new THREE.MeshLambertMaterial({color}),
    batchParts:createGardenBatcher(THREE),instances(){},getTerrainHeight:ground,obstacles,
    collision:(x,z,w,d,height)=>({...rectangleBounds(x,z,w,d),height}),reducedMotion:()=>reduced});
  const guideCamera=(look,opts)=>{rideCamera=opts.camera;prompt=opts.prompt;return()=>{ended++;};};
  decor.swing.act({guideCamera});assert.equal(decor.swing.active,false);
  const start=rideCamera.position.clone();decor.update(.5,null);assert.notDeepEqual(rideCamera.position.toArray(),start.toArray());
  prompt.act();for(let i=0;i<20;i++)decor.update(.1,null);assert.equal(ended,1);assert.equal(decor.swing.active,true);
  decor.swing.act({guideCamera});reduced=true;decor.update(.5,null);assert.deepEqual(rideCamera.position.toArray(),start.toArray());
  decor.reset();assert.equal(ended,2);assert.equal(decor.swing.active,true);
});

test('windmill faces inward and sunflowers use irregular deterministic clumps',()=>{
  const yaw=inwardYaw(WINDMILL_SITE.x,WINDMILL_SITE.z);
  assert.ok(Math.sin(yaw)*-WINDMILL_SITE.x+Math.cos(yaw)*-WINDMILL_SITE.z>0);
  const plants=sunflowerLayout();
  assert.equal(plants.length,30);assert.deepEqual(plants,sunflowerLayout());
  assert.ok(Math.max(...plants.map(p=>p.h))-Math.min(...plants.map(p=>p.h))>1);
  for(let i=0;i<plants.length;i++)for(let j=0;j<i;j++)assert.ok(Math.hypot(plants[i].x-plants[j].x,plants[i].z-plants[j].z)>=.46);
});

test('sunflowers extend to both cave approaches while keeping entrances clear',()=>{
  const plants=sunflowerLayout();
  assert.ok(plants.some(p=>p.x>18&&p.z<-24.9));
  assert.ok(plants.some(p=>p.x<0&&p.z<-24.65));
  assert.ok(plants.some(p=>p.x>16&&p.z>-7));
  assert.ok(plants.some(p=>p.x>18&&p.z<-12&&p.z>-17));
  for(const p of plants){
    assert.ok(Math.abs(p.x)<22&&Math.abs(p.z)<28);
    assert.ok(!(p.x<.44&&Math.abs(p.z+23.05)<1.6));
    assert.ok(!(p.x>17.7&&Math.abs(p.z+23.56)<1.6));
  }
});
