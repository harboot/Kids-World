import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from '../vendor/three.module.min.js';
import { createWorldManager } from '../core/world-manager.js';
import { createPlayer } from '../core/player.js';
import { PLAYER_RADIUS, walkElevation } from '../core/movement.js';
import { areas } from '../game.js';

test('Career City imports, builds, resets and updates with real Three.js',async t=>{
  const camera=new THREE.PerspectiveCamera();
  const player=createPlayer(THREE,camera);
  const worlds=createWorldManager(THREE,{
    areas,camera,playerRadius:PLAYER_RADIUS,
    services:{reducedMotion:()=>false},
    prepare({definition,area}){player.reset(definition.spawn,area);}
  });
  t.after(()=>worlds.unload());
  let visit;
  try{visit=await worlds.load('career-city');}
  catch(error){console.error('Career City startup failure:',error,error.cause);throw error;}
  assert.ok(visit?.area);
  assert.equal(visit.area.missionStatus.missions.length,4);
  assert.equal(visit.scene.getObjectByName('Koi pond fish').children.length,8);
  const {koiGarden:g}=await import('../areas/career-city/layout.js');
  const {gardenBlocks}=await import('../areas/career-city/koi-garden.js');
  assert.ok(visit.scene.getObjectByName('Koi garden curved loop'));
  assert.ok(gardenBlocks(g.x+4,g.z,PLAYER_RADIUS));
  let from={x:g.x,z:g.z-g.bridgeHalfLength-.5},feet=0;
  for(let z=from.z;z<=g.z+g.bridgeHalfLength+.5;z+=.1){
    const next=walkElevation(visit.area,from,g.x,z,feet,true);
    assert.notEqual(next,null,'expanded bridge center at '+z);
    from={x:g.x,z};feet=next;
  }
  worlds.update(.016,camera.position);
  worlds.reset();
  worlds.update(.016,camera.position);
});

test('fire incidents resolve by stable lot IDs after residential layout changes',async()=>{
 const {infillLots}=await import('../areas/career-city/layout.js');
 const {incidents}=await import('../areas/career-city/emergency-layout.js');
 assert.equal(incidents.firefighter.length,5);
 for(const incident of incidents.firefighter){
   const house=infillLots.find(lot=>lot.id===incident.houseId);
   assert.ok(house,incident.houseId);
   assert.ok(Number.isFinite(incident.x)&&Number.isFinite(incident.z));
 }
 const east=incidents.firefighter.find(i=>i.houseId==='fire-east-home');
 const house=infillLots.find(l=>l.id===east.houseId);
 assert.equal(east.z,house.z);
 assert.equal(east.roadZ,house.z);
 assert.equal(east.x,house.x+house.depth/2+.34);
});

test('SunnyMart opens to pedestrians and keeps parking access clear',async()=>{
 const {infillLots,parkingLots}=await import('../areas/career-city/layout.js');
 const shop=infillLots.find(l=>l.display==='sunny-mart');
 const parking=parkingLots.find(l=>l.id==='sunny-mart');
 assert.equal(shop.label,'SUNNYMART');
 assert.ok(shop.width*shop.depth>230);
 assert.equal(parking.bays,3);
 assert.ok(parking.x+(parking.bays*3.02+1.5)/2+.38<shop.x-shop.width/2);
 const {default:city}=await areas['career-city'].loadModule();
 const world=city.load({THREE,scene:new THREE.Scene()});
 let from={x:shop.x,z:-28.8},feet=0;
 for(let z=-28.8;z>=shop.z-4.6;z-=.12){
   const next=walkElevation(world,from,shop.x,z,feet,true);
   assert.notEqual(next,null,'SunnyMart central aisle at '+z);
   feet=next;from={x:shop.x,z};
 }
 assert.equal(walkElevation(world,{x:shop.x,z:shop.z},shop.x+shop.width/2-.12,shop.z,feet,true),null);
 for(let z=-26;z>=-35.5;z-=.2){
   const next=walkElevation(world,{x:parking.x,z:z+.2},parking.x,z,0,true);
   assert.ok(next!==null&&next<=.20,'parking entrance at '+z);
 }
});
