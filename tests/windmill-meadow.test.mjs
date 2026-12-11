import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import {createWindmillMeadowScene,meadowGround} from '../areas/flower-garden/windmill-meadow-scene.js';
import {cameraAnglePose} from '../core/scene-camera.js';

test('Windmill Meadow has open terrain, a continuous trail, sunset lighting and three camera angles',()=>{
  const r=createWindmillMeadowScene(THREE),s=r.scene;
  assert.equal(r.config.id,'windmill-meadow');
  const terrain=s.getObjectByName('Windmill Meadow placement terrain');
  const p=terrain.geometry.attributes.position;
  for(let i=0;i<p.count;i++)assert.ok(Math.abs(p.getY(i)-meadowGround(p.getX(i),p.getZ(i)))<1e-6);
  assert.ok(s.getObjectByName('Curving meadow trail'));
  assert.ok(s.getObjectByName('Setting sun').position.z< -40);
  assert.ok(s.children.find(x=>x.isDirectionalLight).position.z<0);
  assert.ok(s.getObjectByName('Sunset shadows toward camera'));
  assert.ok(s.getObjectByName('Layered sunset mountains'));
  assert.ok(s.getObjectsByProperty('name','Fixed meadow tree').every(t=>t.position.z< -6.2));
  assert.equal(r.objectQueue.length,20);
  assert.equal(r.tapTargets.filter(t=>!t.id.includes('cloud')&&t.id!=='tap-meadow-grass-food'&&!t.id.includes('sway-back')&&!t.id.startsWith('pulse-')).length,22);
  assert.notDeepEqual(cameraAnglePose(r.config,0).position,cameraAnglePose(r.config,2).position);
  const camera=new THREE.PerspectiveCamera(r.config.framing.verticalFov,16/9,.05,1000);
  camera.position.set(...r.config.position);camera.lookAt(...r.config.target);camera.updateMatrixWorld();
  for(const target of r.tapTargets.filter(t=>t.id.startsWith("tap-move-meadow-cloud-"))){
    const q=target.object.position.clone().project(camera);
    assert.ok(Math.abs(q.x)<.95&&Math.abs(q.y)<.95);
  }
});

test('Cloud tap, wind, reduced motion and revisit state use shared CORE',()=>{
  let reduced=false;
  const r=createWindmillMeadowScene(THREE,{reducedMotion:()=>reduced});
  const cloud=r.tapTargets.find(t=>t.id==="tap-move-meadow-cloud-1"),home=cloud.object.position.clone(),grass=r.scene.getObjectByName('Meadow gentle wind grass');
  const initial=grass.instanceMatrix.array.slice();
  r.update(.5);assert.notDeepEqual(grass.instanceMatrix.array,initial);
  assert.equal(cloud.onTap(),true);for(let i=0;i<20;i++)r.update(1);
  assert.ok(cloud.object.position.x>home.x+1);
  const saved=cloud.object.position.clone(),state=r.captureState();
  reduced=true;r.update(.5);assert.ok(cloud.object.position.equals(saved));
  r.reset();assert.ok(cloud.object.position.distanceTo(home)<1e-8);
  r.restoreState(state);assert.ok(cloud.object.position.distanceTo(saved)<1e-8);
});
