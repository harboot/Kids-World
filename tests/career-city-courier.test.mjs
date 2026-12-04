import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import city from '../areas/career-city/index.js';
import { courierDestinations, courierParking } from '../areas/career-city/courier-mission.js';

test('Sunset Mart courier automatically receives, collects, boards, delivers and unlocks exit',()=>{
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera();
  let lease,completed=0;
  const guideCamera=(_look,options)=>{
    if(lease)return;
    lease=options;
    return spawn=>{lease=null;if(spawn)camera.position.set(spawn.x,1.68+spawn.elevation,spawn.z);};
  };
  const world=city.load({THREE,scene,camera,guideCamera,isPlayerGrounded:()=>!lease,random:()=>0,completeLevel:()=>completed++});
  const row=world.missionStatus.missions.at(-1),get=name=>scene.getObjectByName(name);
  const ring=get('Courier order circle'),pickup=get('Courier pickup checkpoint'),delivery=get('Courier delivery checkpoint');
  const bike=get('Sunset Mart delivery motorcycle'),customer=get('Courier waiting customer');
  const tick=seconds=>{for(let t=0;t<seconds;t+=.05)world.update(.05,camera.position);};
  const stand=p=>camera.position.set(p.x,1.8,p.z);
  assert.equal(row.id,'courier');assert.equal(courierDestinations.length,5);
  assert.ok(get('Sunset Mart parked courier motorcycle 2')&&get('Sunset Mart parked courier motorcycle 3'));
  assert.ok(ring.visible&&!customer.visible&&!pickup.visible&&!delivery.visible);
  stand(ring.position);tick(.1);assert.ok(lease?.camera);
  tick(2.5);assert.equal(row.current,1);assert.ok(pickup.visible&&!lease&&!customer.visible);
  stand(pickup.position);tick(.1);assert.ok(lease?.camera);
  tick(5.1);assert.equal(row.current,2);assert.ok(lease?.drive&&delivery.visible&&customer.visible);
  assert.equal(lease.prompt.active,false);assert.equal(lease.prompt.label,'Deliver the order first');
  lease.prompt.act();assert.ok(lease?.drive);
  const start=bike.position.z;
  for(let t=0;t<1.4;t+=.05){lease.drive(.05,{x:0,y:-1});world.update(.05,camera.position);}
  assert.ok(bike.position.z>start+3,'motorcycle exits the forecourt through the driveway');
  bike.position.copy(delivery.position);tick(.1);assert.equal(lease.prompt.active,false);
  tick(3);assert.ok(row.complete);assert.equal(row.current,row.total);
  assert.equal(lease.prompt.active,true);assert.ok(!customer.visible&&!delivery.visible);
  assert.equal(completed,0,'courier alone cannot complete Career City');
  lease=null;world.reset();assert.ok(row.complete&&ring.visible&&!lease?.camera);
  assert.equal(bike.position.x,courierParking.x);
  world.unload();assert.ok(!ring.visible&&!customer.visible);
});
