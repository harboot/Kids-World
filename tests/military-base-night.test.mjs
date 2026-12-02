import { generatorSite } from '../areas/military-base/layout.js';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from '../vendor/three.module.min.js';
import { militaryBase } from '../areas/military-base/index.js';
import { maxLocalLights, starCount, scoutHeadlights, localActivationDistance } from '../areas/military-base/lighting.js';

test('night area retains one cached moon shadow and a fixed shadow-free local light pool', () => {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera();
  const area = militaryBase.load({ THREE, scene, camera, touch: true });
  area.reset();
  assert.equal(scene.background.getHex(), 0x142840);
  const lights = []; scene.traverse(node => { if (node.isLight) lights.push(node); });
  const local = lights.filter(node => node.isPointLight&&node.name.startsWith('Night local light '));
  assert.equal(local.length, maxLocalLights);
  assert.ok(local.every(light => !light.castShadow));
  assert.equal(lights.filter(light => light.castShadow).length, 1);
  assert.equal(lights.find(light => light.isDirectionalLight).shadow.mapSize.x, 512);
  const glow = scene.getObjectByName('Batched night ground illumination');
  assert.ok(glow.isInstancedMesh && glow.count > 20);
  const pickup = area.interactions.find(item => item.label === 'Pick Up Supplies');
  camera.position.set(pickup.x, 1.68, pickup.z);
  area.update(0, camera.position);
  assert.ok(local.some(light => light.intensity > 0 && Math.hypot(light.position.x-pickup.x, light.position.z-pickup.z) < .1));
  const before = new THREE.Matrix4();
  const after = new THREE.Matrix4();
  const matching = [];
  for (let i=0;i<glow.count;i++) {
    glow.getMatrixAt(i,before);
    const p = new THREE.Vector3().setFromMatrixPosition(before);
    if (Math.hypot(p.x-pickup.x,p.z-pickup.z)<.01 && before.elements[0] !== 0) matching.push(i);
  }
  assert.ok(matching.length);
  pickup.act();
  area.update(0, camera.position);
  assert.ok(matching.some(i => { glow.getMatrixAt(i,after); return after.elements[0] === 0; }));
  area.reset();
  assert.ok(matching.some(i => { glow.getMatrixAt(i,after); return after.elements[0] !== 0; }));
  assert.equal(area.missionStatus.missions.length, 11);
  area.unload();
});

test('desert sky remains visible within the gameplay camera clip range and includes a full moon', () => {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(62, 1, .07, 115);
  const area = militaryBase.load({ THREE, scene, camera });
  const terrain = scene.children.filter(node => node.name.startsWith('Moonlit desert dunes and sandstone hills / cell '));
  assert.ok(terrain.length > 1);
  for (const chunk of terrain) {
    const { position, color } = chunk.geometry.attributes;
    assert.equal(color?.count, position.count, chunk.name);
    assert.equal(chunk.material.vertexColors, true, chunk.name);
  }
  assert.ok(scene.getObjectByName('Desert rocks and dry scrub'));
  assert.equal(scene.getObjectByName('Frosted perimeter spruce'), undefined);
  const stars = scene.getObjectByName('Night stars'), moon = scene.getObjectByName('Full moon');
  assert.equal(stars.geometry.attributes.position.count, starCount);
  assert.ok(starCount >= 800 && moon.geometry.parameters.thetaLength === Math.PI * 2);
  camera.position.set(60, 12, -30); camera.updateMatrixWorld();
  for (const object of [stars, moon]) {
    object.onBeforeRender(null, scene, camera);
    const p = new THREE.Vector3().setFromMatrixPosition(object.matrixWorld);
    assert.ok(p.distanceTo(camera.position) < camera.far);
    assert.equal(object.material.depthWrite, false);
    assert.equal(object.material.depthTest, false);
  }
  area.unload();
});

test('scout headlamp reaches farther forward and follows the heading without extra lights', () => {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera();
  const area = militaryBase.load({ THREE, scene, camera, reducedMotion: () => true });
  area.reset();
  const board = area.interactions.find(i => i.label === 'Drive Tank');
  const tank = scene.getObjectByName('Tank 01');
  const lights = scene.children.filter(o => o.isPointLight);
  const glow = scene.getObjectByName('Batched night ground illumination');
  camera.position.set(board.x, 1.68, board.z);
  let exit;
  board.act({ guideCamera(_look, options) { exit = options.prompt; return () => {}; } });
  for (const heading of [0, Math.PI / 4, Math.PI / 2]) {
    tank.rotation.y = heading;
    area.update(0, camera.position);
    const p = new THREE.Vector3(tank.position.x + Math.sin(heading) * scoutHeadlights.offset, 2,
      tank.position.z + Math.cos(heading) * scoutHeadlights.offset);
    assert.ok(lights[0].position.distanceTo(p) < 1e-6);
    assert.equal(lights[0].distance, 20);
    assert.equal(lights.length, maxLocalLights);
    const mat = new THREE.Matrix4(); glow.getMatrixAt(glow.count - 1, mat);
    const longAxis = new THREE.Vector3().setFromMatrixColumn(mat, 1).normalize();
    assert.ok(Math.abs(longAxis.dot(new THREE.Vector3(Math.sin(heading),0,Math.cos(heading)))) > .999);
  }
  area.reset();
  area.update(0, camera.position);
  const hidden = new THREE.Matrix4(); glow.getMatrixAt(glow.count - 1, hidden);
  assert.equal(hidden.elements[0], 0);
  area.unload();
});

test('automatic local lights activate at half their former distance; scout headlights remain independent', () => {
  assert.equal(localActivationDistance(12),11);
  assert.equal(localActivationDistance(14),12);
  assert.equal(localActivationDistance(7),8.5);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera();
  const area = militaryBase.load({ THREE, scene, camera });
  const lights = scene.children.filter(o=>o.isPointLight);
  const pickup = area.interactions.find(item=>item.label==='Pick Up Supplies');
  const matching = () => lights.some(light=>light.intensity>0 && Math.hypot(light.position.x-pickup.x,light.position.z-pickup.z)<.01);
  area.update(0,{x:pickup.x,y:2,z:pickup.z+10});
  assert.equal(matching(),false);
  area.update(0,{x:pickup.x,y:2,z:pickup.z+5});
  assert.equal(matching(),true);
  assert.equal(lights.length,maxLocalLights);
  area.unload();
});

test('global building power controls windows and local lights, road and red/blue mission markers remain independent',()=>{
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera();
  const area=militaryBase.load({THREE,scene,camera});
  const lights=scene.children.filter(o=>o.isPointLight);
  const indicators=scene.getObjectByName('Generator powered indicators');
  const prompt=area.interactions.find(i=>i.label==='Start Generator');
  const mission=area.missionStatus.missions.find(m=>m.id==='restore-power');
  const powered=scene.children.filter(o=>o.name.startsWith('Powered building '));
  assert.ok(powered.length>2);
  const color=0x24343d;
  const isOff=()=>powered.every(o=>o.material.color.getHex()===color);
  const activeAt=(x,z,tint)=>lights.some(o=>o.intensity>0&&Math.hypot(o.position.x-x,o.position.z-z)<.01&&(tint===undefined||o.color.getHex()===tint));
  const move=(x,z,y=1.8)=>area.update(0,{x,y,z});
  const {x,z}=generatorSite;
  move(x,z);
  assert.equal(indicators.scale.x,0);assert.ok(isOff());
  assert.equal(activeAt(x,z),false);
  const street=scene.children.find(o=>o.name==='Night street lamp');
  move(street.position.x,street.position.z);
  assert.ok(activeAt(street.position.x,street.position.z+.32));
  for(const label of ['Pick Up Supplies','Deliver Supplies']){
    const p=area.interactions.find(i=>i.label===label);
    move(p.x,p.z);assert.ok(activeAt(p.x,p.z,0xff3d42),label+' marker must be red before power');
  }
  move(x,z);
  prompt.act();prompt.act();move(x,z);
  assert.equal(indicators.scale.x,1);
  assert.ok(powered.every(o=>o.material.color.getHex()===0xffffff));
  assert.ok(scene.getObjectByName('Generator building').children.some(o=>o.isPointLight&&o.intensity>0));assert.equal(mission.current,1);assert.equal(mission.complete,true);
  assert.equal(prompt.active,false);assert.equal(lights.length,maxLocalLights);
  area.reset();move(x,z);assert.equal(indicators.scale.x,0);assert.ok(isOff());
  assert.equal(activeAt(x,z),false);assert.equal(mission.current,0);
  area.unload();
});

test('night stars twinkle independently, keep their positions and respect reset and reduced motion',()=>{
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera();
  let quiet=false;
  const area=militaryBase.load({THREE,scene,camera,reducedMotion:()=>quiet});
  const stars=scene.getObjectByName('Night stars');
  const colors=stars.geometry.getAttribute('color'),position=stars.geometry.getAttribute('position');
  const initial=Array.from(colors.array),positions=Array.from(position.array);
  area.update(1,camera.position);
  const changed=Array.from(colors.array);
  assert.notDeepEqual(changed,initial);
  assert.notEqual(changed[0]/initial[0],changed[3]/initial[3]);
  assert.deepEqual(Array.from(position.array),positions);
  quiet=true;area.update(2,camera.position);
  assert.deepEqual(Array.from(colors.array),changed);
  area.reset();assert.deepEqual(Array.from(colors.array),initial);
  area.unload();
});

test('interior lights remain on at a distance before and after generator activation',()=>{
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera();
  const area=militaryBase.load({THREE,scene,camera});
  const lights=[];scene.traverse(o=>{if(o.name.startsWith('Always-on interior light / '))lights.push(o);});
  assert.equal(lights.length,11);
  const intensities=lights.map(o=>o.intensity);
  assert.ok(lights.every(o=>o.isPointLight&&o.intensity>0&&!o.castShadow));
  area.update(.1,{x:65,y:1.68,z:55});
  assert.deepEqual(lights.map(o=>o.intensity),intensities);
  area.interactions.find(i=>i.label==='Start Generator').act();
  area.update(.1,{x:-65,y:1.68,z:-55});
  assert.deepEqual(lights.map(o=>o.intensity),intensities);
  area.reset();assert.deepEqual(lights.map(o=>o.intensity),intensities);
  area.unload();
});

test('energy reactor follows generator power, rotates, supplies buildings and resets',()=>{
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera();
  let quiet=false;
  const area=militaryBase.load({THREE,scene,camera,reducedMotion:()=>quiet});
  const reactor=scene.getObjectByName('Energy Reactor');
  assert.equal(reactor.parent.name,'Generator building');
  const core=reactor.getObjectByName('Reactor luminous core');
  const ring=reactor.getObjectByName('Reactor rotating ring 1');
  assert.equal(core.visible,false);
  assert.equal(ring.rotation.y,0);
  for(let i=1;i<=4;i++)assert.ok(reactor.getObjectByName('Reactor energy tube '+i));
  for(const name of ['Central Headquarters','Field Hospital','Motor Pool Garage','Robot Maintenance Station'])
    assert.ok(scene.getObjectByName('Reactor supply socket / '+name));
  const before=area.missionStatus.missions.length;
  area.interactions.find(i=>i.label==='Start Generator').act();
  area.update(.5,camera.position);
  assert.equal(core.visible,true);assert.notEqual(ring.rotation.y,0);
  const angle=ring.rotation.y;area.update(.5,camera.position);assert.notEqual(ring.rotation.y,angle);
  quiet=true;area.update(.5,camera.position);const stopped=ring.rotation.y;
  area.update(.5,camera.position);assert.equal(ring.rotation.y,stopped);
  assert.equal(area.missionStatus.missions.length,before);
  area.reset();assert.equal(core.visible,false);assert.equal(ring.rotation.y,0);
  area.unload();
});

test('energy flow pipes serve exterior panels and pulses follow generator power',()=>{
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera();
  const area=militaryBase.load({THREE,scene,camera});
  const root=scene.getObjectByName('Reactor power distribution');
  assert.equal(root.userData.destinationCount,12);
  assert.ok(root.getObjectByName('Energy Flow Pipes transparent sleeves').isInstancedMesh);
  const pulses=root.children.filter(o=>o.name==='Energy flow pulse');
  assert.ok(pulses.length>20);
  assert.ok(pulses.every(o=>o.scale.x===0));
  area.interactions.find(i=>i.label==='Start Generator').act();
  area.update(.5,camera.position);
  const before=pulses.map(o=>o.position.toArray());
  assert.ok(pulses.every(o=>o.scale.x===1));
  area.update(.5,camera.position);
  assert.notDeepEqual(pulses.map(o=>o.position.toArray()),before);
  area.reset();assert.ok(pulses.every(o=>o.scale.x===0));
  area.unload();
});

test('visible energy pipes avoid asphalt and all building interiors',()=>{
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera();
  const area=militaryBase.load({THREE,scene,camera});
  const network=scene.getObjectByName('Reactor power distribution');
  const road=scene.getObjectByName('Road network around the district islands');
  const ray=new THREE.Raycaster(),down=new THREE.Vector3(0,-1,0);
  const panels=[];
  scene.traverse(o=>{if(o.userData.exteriorEnergyPanel)panels.push(o);});
  assert.equal(panels.length,12);
  assert.ok(scene.getObjectByName('Generator exterior energy output panel'));
  assert.ok(network.userData.visibleGroundSpans.length>0);
  for(const {a,b} of network.userData.visibleGroundSpans){
    const n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[2]-a[2])/.20));
    for(let i=0;i<=n;i++){
      const x=a[0]+(b[0]-a[0])*i/n,z=a[2]+(b[2]-a[2])*i/n;
      for(const [dx,dz] of [[0,0],[.18,0],[-.18,0],[0,.18],[0,-.18]]){
        ray.set(new THREE.Vector3(x+dx,3,z+dz),down);
        assert.equal(ray.intersectObject(road,false).length,0,'pipe on asphalt');
      }
      for(const [name,w,d] of [['Barracks 01',10.8,14],['Barracks 02',10.45,15],['Field Hospital',14,10.2],['Central Headquarters',20,19]]){
        const local=scene.getObjectByName(name).worldToLocal(new THREE.Vector3(x,.205,z));
        assert.ok(Math.abs(local.x)>=w/2||Math.abs(local.z)>=d/2,'pipe inside '+name);
      }
    }
  }
  area.unload();
});

test('energy conduits at barracks entrances are low profile while other sections remain raised',()=>{
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera();
  const area=militaryBase.load({THREE,scene,camera});
  const spans=scene.getObjectByName('Reactor power distribution').userData.visibleGroundSpans;
  assert.ok(spans.some(s=>s.mode==='pipe'));
  assert.ok(spans.some(s=>s.mode==='flat'));
  const barracks=spans.filter(({a,b})=>[a,b].some(p=>p[0]>-42&&p[0]<-34.5&&p[2]>-15&&p[2]<15));
  assert.ok(barracks.length>0);
  for(const span of barracks){
    assert.equal(span.mode,'flat');
    assert.ok(span.a[1]<.08&&span.b[1]<.08);
  }
  area.unload();
});

test('flat energy junctions and raised-to-flat adapters use separate levels',()=>{
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera();
  const area=militaryBase.load({THREE,scene,camera});
  const network=scene.getObjectByName('Reactor power distribution');
  const joints=network.children.filter(o=>o.name==='Energy distribution junction'&&o.userData.flat);
  assert.ok(joints.length>0);
  assert.ok(network.getObjectByName('Energy pipe flat transition'));
  assert.equal(new Set(joints.map(o=>o.position.toArray().join(','))).size,joints.length);
  assert.ok(joints.every(o=>o.getObjectByName('Energy junction indicator').position.y>.09));
  area.unload();
});

test('roof searchlights are elevated and sweep with aligned beams, then reset',()=>{
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera();
  const area=militaryBase.load({THREE,scene,camera,reducedMotion:()=>false});
  const names=['West lookout','Northwest lookout','Northeast lookout','South lookout'];
  const initial=names.map(name=>{
    const head=scene.getObjectByName(name+' roof searchlight');
    assert.ok(head.parent.name.endsWith('searchlight mast'));
    assert.ok(head.getWorldPosition(new THREE.Vector3()).y>9.5);
    return head.rotation.y;
  });
  area.update(2,{x:0,y:1.68,z:0});
  for(const [i,name] of names.entries()){
    const mount=scene.getObjectByName(name+' roof searchlight');
    const head=mount.getObjectByName('Searchlight tilted housing');
    const beam=scene.getObjectByName(name+' searchlight beam');
    assert.notEqual(mount.rotation.y,initial[i]);
    const lens=head.localToWorld(new THREE.Vector3(0,0,.54));
    const tip=beam.localToWorld(new THREE.Vector3(0,.5,0));
    assert.ok(lens.distanceTo(tip)<1e-5);
    assert.ok(Math.abs(beam.localToWorld(new THREE.Vector3(0,-.5,0)).y-.12)<1e-5);
  }
  area.reset();
  for(const [i,name] of names.entries())assert.equal(scene.getObjectByName(name+' roof searchlight').rotation.y,initial[i]);
  area.unload();
});
