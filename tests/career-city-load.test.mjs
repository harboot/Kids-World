import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from '../vendor/three.module.min.js';
import { createWorldManager } from '../core/world-manager.js';
import { createPlayer } from '../core/player.js';
import { PLAYER_RADIUS } from '../core/movement.js';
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
  worlds.update(.016,camera.position);
  worlds.reset();
  worlds.update(.016,camera.position);
});
