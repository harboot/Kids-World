import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from '../vendor/three.module.min.js';
import { addGardenBirds, roofBirdPose, skyBirdPose } from '../areas/flower-garden/garden-birds.js';
import { addGardenRainbow } from '../areas/flower-garden/garden-panorama.js';

test('roof birds return to their perch and flock stays high above the garden',()=>{
  const home={x:-5.35,y:2.331,z:-10.37};
  for(const t of [0,1]){
    const p=roofBirdPose(home,t,{});
    assert.deepEqual([p.x,p.y,p.z],[home.x,home.y,home.z]);
  }
  for(let t=0;t<=1;t+=.01){
    const p=roofBirdPose(home,t,{});
    assert.ok(p.y>=home.y && p.y<=home.y+2.25);
    assert.ok(Object.values(p).every(Number.isFinite));
  }
  for(let i=0;i<5;i++)for(let t=0;t<30;t+=.5){
    const p=skyBirdPose(i,t,{});
    assert.ok(p.y>10 && Object.values(p).every(Number.isFinite));
  }
});

test('garden ambient birds reset, respect reduced motion and unload',()=>{
  const scene=new THREE.Scene();
  let still=false;
  const birds=addGardenBirds(THREE,{scene,reducedMotion:()=>still,shelters:[
    {kind:'cow',x:-5.35,y:2.313,z:-10.37},{kind:'chicken',x:5.1,y:2.313,z:-8.97}
  ]});
  const root=scene.getObjectByName('Flower Garden ambient birds');
  assert.equal(root.children.length,11);
  const roof=root.children[0], initial=roof.position.clone();
  birds.update(.1,{x:-5.35,y:1.6,z:-10.37});
  assert.ok(roof.position.y>initial.y);
  birds.reset();
  assert.ok(roof.position.equals(initial));
  still=true;
  birds.update(.1,{x:-5.35,y:1.6,z:-10.37});
  assert.ok(roof.position.equals(initial));
  assert.equal(root.children[6].visible,false);
  birds.unload();
  assert.equal(root.parent,null);
});

test('rainbow is a single static seven-band mesh without shadows or fog',()=>{
  const scene=new THREE.Scene();
  const arch=addGardenRainbow(THREE,scene);
  assert.equal(scene.children.length,1);
  assert.equal(arch.geometry.getAttribute('color').count,7*73*2);
  assert.equal(arch.geometry.index.count,7*72*6);
  assert.equal(arch.material.fog,false);
  assert.equal(arch.castShadow,false);
  assert.equal(arch.material.side,THREE.DoubleSide);
});
