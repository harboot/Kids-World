import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createPlayer } from '../core/player.js';
import { floorHeight, PLAYER_RADIUS, walkElevation } from '../core/movement.js';
import { createWorldManager, resolveArea } from '../core/world-manager.js';
import { areas } from '../game.js';
import * as THREE from '../vendor/three.module.min.js';
import { infillLots, northFrontage, parkingLots, park, roadEdges, siteFootprint, sites, walkingRoutes, workplaceLots, worldPoint } from '../areas/career-city/layout.js';
import { sidewalkHeight } from '../areas/career-city/streets.js';
import { treeSiteClearance, planCityTrees } from '../areas/career-city/trees.js';
import { treeSpecies } from '../core/objects/trees.js';

test('Career City routes as a public area and resets to its City Park spawn', async t => {
  const camera = new THREE.PerspectiveCamera();
  const player = createPlayer(THREE, camera);
  const worlds = createWorldManager(THREE, {
    areas, camera, playerRadius: PLAYER_RADIUS,
    prepare({ definition, area }) {
      player.reset(definition.spawn, area);
    },
  });
  t.after(worlds.unload);

  const url = new URL('https://example.test/?area=career-city');
  const id = resolveArea(url, areas, 'garden');
  assert.equal(id, 'career-city');
  const visit = await worlds.load(id);
  const { area, definition } = visit;
  assert.ok(Math.hypot(definition.spawn.x - park.x, definition.spawn.z - park.z) < 14);
  assert.deepEqual(area.missionStatus.missions.map(mission => mission.id), ['firefighter', 'paramedic', 'police', 'technician', 'courier']);
  const start = camera.position.clone();
  assert.deepEqual([start.x, start.z], [definition.spawn.x, definition.spawn.z]);
  for (let frame = 0; frame < 30; frame++) player.move(0.02, { x: 0, y: -1 }, visit);
  assert.ok(camera.position.z < start.z - 1);
  worlds.reset();
  assert.deepEqual(camera.position.toArray(), start.toArray());
});

test('Career City has a connected arterial network and preserves the collision boundary', async () => {
  const { default: city } = await areas['career-city'].loadModule();
  const scene = new THREE.Scene();
  const world = city.load({ THREE, scene });
  assert.equal(world.collisionGrid.indexed + world.collisionGrid.fallback, world.obstacles.length);
  assert.equal(world.collisionGrid.dynamicIndexed, 4);
  assert.ok(infillLots.some(lot => lot.floors >= 10));

  const connected = new Set(roadEdges[0]);
  const remaining = new Set(roadEdges);
  while (remaining.size) {
    const before = remaining.size;
    for (const edge of remaining) {
      if (!edge.some(point => connected.has(point))) continue;
      for (const point of edge) connected.add(point);
      remaining.delete(edge);
    }
    assert.ok(remaining.size < before, 'each street must connect to the main loop');
  }

  const street = scene.getObjectByName('Career City streets and sidewalks');
  street.updateMatrixWorld();
  const ray = new THREE.Raycaster(new THREE.Vector3(), new THREE.Vector3(0, -1, 0));
  for (const [[x1, z1], [x2, z2]] of roadEdges) {
    const x = (x1 + x2) / 2;
    const z = (z1 + z2) / 2;
    ray.ray.origin.set(x, 2, z);
    assert.ok(ray.intersectObject(street, false).length, 'the street surface covers its centerline');
    assert.equal(walkElevation(world, { x, z }, x, z, 0, true), 0);
  }

  const curb = { x: 54, z: -87 };
  const apron = { x: 77, z: -87 };
  assert.equal(walkElevation(world, { x: curb.x, z: -89 }, curb.x, curb.z, 0, true), sidewalkHeight);
  const apronHeight = walkElevation(world, { x: apron.x, z: -89 }, apron.x, apron.z, 0, true);
  assert.ok(apronHeight > 0 && apronHeight < sidewalkHeight, 'driveway crossing is lower than the sidewalk');
  assert.equal(floorHeight(world, curb.x, -89, sidewalkHeight), 0, 'stepping off the curb returns to road level');

  const limit = city.width / 2 - 2;
  assert.equal(walkElevation(world, { x: limit - 0.6, z: 0 }, limit, 0, 0, true), null);
});

test('signed routes keep a 1.5-unit corridor and the northeast parking entrance remains clear', async () => {
  const { default: city } = await areas['career-city'].loadModule();
  const world = city.load({ THREE, scene: new THREE.Scene() });
  const edge = 0.75 - PLAYER_RADIUS;
  for (const { label, points } of walkingRoutes) {
    for (let i = 1; i < points.length; i++) {
      const [startX, startZ] = points[i - 1];
      const dx = points[i][0] - startX;
      const dz = points[i][1] - startZ;
      const length = Math.hypot(dx, dz);
      const steps = Math.ceil(length / 0.2);
      for (const offset of [-edge, 0, edge]) {
        const x = startX + dz / length * offset;
        const z = startZ - dx / length * offset;
        let from = { x, z };
        let feet = floorHeight(world, x, z, sidewalkHeight);
        for (let step = 1; step <= steps; step++) {
          const to = { x: x + dx * step / steps, z: z + dz * step / steps };
          const elevation = walkElevation(world, from, to.x, to.z, feet, true);
          assert.notEqual(elevation, null, `${label} at ${to.x.toFixed(2)}, ${to.z.toFixed(2)}`);
          feet = floorHeight(world, to.x, to.z, elevation);
          from = to;
        }
      }
    }
  }

  for (const x of [75.9, 77, 78.1]) {
    for (let z = -90; z <= -76; z += 0.25) {
      const elevation = walkElevation(world, { x, z: z - 0.25 }, x, z, 0, true);
      assert.ok(elevation !== null && elevation < sidewalkHeight, 'parking aisle stays unobstructed');
    }
  }
});

test('the new workshop facade and bank portico keep their entrances open', async () => {
  const { default: city } = await areas['career-city'].loadModule();
  const world = city.load({ THREE, scene: new THREE.Scene() });

  for (const id of ['auto-workshop', 'bank']) {
    const lot = workplaceLots.find(entry => entry.id === id);
    const { front, openings } = siteFootprint(sites[id]);
    const { x } = id === 'auto-workshop' ? openings[1] : openings.at(-1);
    let from;
    let feet = 0;
    for (let z = 20; z >= front - 0.83; z -= 0.2) {
      const [worldX, worldZ] = worldPoint(lot, x, z);
      const next = { x: worldX, z: worldZ };
      const elevation = walkElevation(world, from ?? next, next.x, next.z, feet, true);
      assert.notEqual(elevation, null, id + ' entrance remains traversable');
      feet = floorHeight(world, next.x, next.z, elevation);
      from = next;
    }
  }
});

test('west-facing Slate office has a walkable lobby and elevator', () => {
  const slate=infillLots.find(lot=>lot.tower==='slate');
  const cedar=infillLots.find(lot=>lot.tower==='cedar');
  assert.equal(slate.yaw,-Math.PI/2);
  assert.equal(cedar.yaw,-Math.PI/2);
  assert.ok(slate.width*slate.depth>2*12*7);
  const [x,z]=worldPoint(slate,0,slate.depth/2);
  assert.ok(x<0&&Math.abs(z-slate.z)<1e-6);
});

test('HARBOOT rooftop elevator works in both directions and roof railings are height-aware', async () => {
  const {default:city}=await areas['career-city'].loadModule();
  const world=city.load({THREE,scene:new THREE.Scene()});
  const up=world.interactions.find(i=>i.label==='Go up to rooftop');
  const down=world.interactions.find(i=>i.label==='Go down to lobby');
  let destination;
  const relocate=p=>{destination=p;};
  const toDC=world.interactions.find(i=>i.label==='Go up to datacenter');
  assert.ok(toDC.reachable({y:.12+1.68}));
  assert.ok(!up.reachable({y:.12+1.68}));
  assert.ok(!down.reachable({y:.12+1.68}));
  toDC.act({relocate});
  const dc=destination.elevation;
  assert.ok(dc>4&&dc<8);
  assert.equal(world.getGroundHeight(destination.x,destination.z,dc),dc);
  assert.ok(up.reachable({y:dc+1.68}));
  assert.equal(world.missionStatus.missions.find(row=>row.id==='technician').complete,false);
  up.act({relocate});
  const deck=destination.elevation;
  assert.ok(deck>30);
  assert.ok(Math.abs(destination.yaw-(infillLots.find(l=>l.tower==='slate').yaw+Math.PI))<1e-9);
  assert.equal(world.missionStatus.missions.find(row=>row.id==='technician').complete,false);
  assert.equal(world.getGroundHeight(destination.x,destination.z,deck),deck);
  assert.ok(down.reachable({y:deck+1.68}));
  assert.ok(!up.reachable({y:deck+1.68}));
  const lot=infillLots.find(l=>l.tower==='slate');
  const [x,z]=worldPoint(lot,3.5,0);
  assert.equal(world.blocksGround(x,z,PLAYER_RADIUS,deck,destination),true);
  assert.equal(world.blocksGround(x,z,PLAYER_RADIUS,.12,destination),false);
  down.act({relocate});
  assert.equal(destination.elevation,.12);
});

test('HARBOOT letters are solid meshes and rooftop travel does not complete technician mission', async () => {
  const {default:city}=await areas['career-city'].loadModule();
  const scene=new THREE.Scene();
  const world=city.load({THREE,scene});
  const groups=scene.children.filter(o=>o.name==='HARBOOT 3D lettering');
  assert.equal(groups.length,2);
  assert.ok(groups.every(g=>g.children.length===7&&g.children.every(m=>m.geometry.type==='ExtrudeGeometry')));
  for(const group of groups)for(const letter of group.children){
    letter.geometry.computeBoundingBox();
    const bounds=letter.geometry.boundingBox;
    assert.ok(Math.abs((bounds.max.z-bounds.min.z)*letter.scale.z-.34)<1e-5);
  }
  assert.ok(Math.abs(Math.cos(groups[0].rotation.y-groups[1].rotation.y)+1)<1e-8);
  const up=world.interactions.find(i=>i.label==='Go up to rooftop');
  const down=world.interactions.find(i=>i.label==='Go down to lobby');
  const row=world.missionStatus.missions.find(r=>r.id==='technician');
  assert.equal(row.current,0);
  up.act({relocate:()=>{}});down.act({relocate:()=>{}});up.act({relocate:()=>{}});
  assert.equal(row.current,0);
  assert.equal(row.complete,false);
});

test('Career City trees avoid roads, approaches, paths and other trees', async () => {
 const {default:city}=await areas['career-city'].loadModule();
 const world=city.load({THREE,scene:new THREE.Scene()});
 const {planted,removed,requested}=world.treeAudit;
 assert.equal(planted.length+removed.length,requested);
 assert.ok(planted.length>=35);
 assert.equal(new Set(planted.map(t=>t.species)).size,treeSpecies.length);
 for(const [i,t] of planted.entries())assert.equal(treeSiteClearance(t.x,t.z,t.size,t.species,t.zone,[],planted.slice(0,i)),null);
 const invalid=planCityTrees([{x:0,z:-20,size:4,variant:0,zone:'grove'}]);
 assert.ok(invalid.removed.length===1||invalid.planted[0].moved);
});

test('north frontage has three aligned homes, two aligned towers and single shared fences', async () => {
 const homes=infillLots.filter(l=>l.frontage==='north-home').sort((a,b)=>a.x-b.x);
 const towers=infillLots.filter(l=>l.frontage==='north-tower').sort((a,b)=>a.x-b.x);
 assert.equal(homes.length,3);assert.equal(towers.length,2);
 for(const lot of [...homes,...towers])assert.equal(lot.z-lot.depth/2,northFrontage.houseFrontZ);
 for(let i=1;i<homes.length;i++)assert.equal(homes[i].x-homes[i-1].x,northFrontage.plotWidth);
 const parking=parkingLots[0];
 assert.ok(towers[1].x+towers[1].width/2<parking.x-(parking.bays*3.02+1.5)/2-.38);
 const {addNorthFrontage}=await import('../areas/career-city/north-frontage.js');
 const colliders=[];addNorthFrontage({part(){},collide:(...a)=>colliders.push(a)});
 const mid=(northFrontage.fenceZ+northFrontage.rearFenceZ)/2;
 assert.equal(colliders.filter(c=>c[1]===northFrontage.rearFenceZ&&c[2]>9).length,3);
 for(const x of [-5,5,15,25])assert.equal(colliders.filter(c=>c[0]===x&&c[1]===mid&&c[3]>10).length,1);
 for(const lot of homes){
   const [x]=worldPoint(lot,-lot.width*.24,lot.depth/2);
   assert.ok(!colliders.some(([cx,cz,w,d,h])=>h>.34&&Math.abs(x-cx)<w/2+.34&&Math.abs(northFrontage.fenceZ-cz)<d/2+.34));
 }
});

test('east homes share one dividing fence and clear gate approaches',async()=>{
 const {eastFrontage}=await import('../areas/career-city/layout.js');
 const {addEastFrontage}=await import('../areas/career-city/east-frontage.js');
 const homes=infillLots.filter(l=>l.frontage==='east-home').sort((a,b)=>a.z-b.z);
 assert.equal(homes.length,2);
 assert.ok(homes.every(l=>l.x+l.depth/2===eastFrontage.frontX&&l.yaw===Math.PI/2));
 assert.equal(homes[1].z-homes[0].z,10);
 const coll=[];addEastFrontage({part(){},collide:(...p)=>coll.push(p)});
 assert.equal(coll.filter(([x,z,w,d])=>z===-38.5&&w>10&&d<.2).length,1);
 for(const l of homes){
   const [,z]=worldPoint(l,-l.width*.24,l.depth/2);
   assert.ok(!coll.some(([x,cz,w,d,h])=>h>.34&&Math.abs(x-eastFrontage.fenceX)<w/2+.34&&Math.abs(z-cz)<d/2+.34));
 }
});
test('koi bridge is walkable while water is blocked',async()=>{
 const {koiGarden:g}=await import('../areas/career-city/layout.js');
 const {gardenGround,gardenBlocks}=await import('../areas/career-city/koi-garden.js');
 const {default:city}=await areas['career-city'].loadModule();
 const scene=new THREE.Scene(),world=city.load({THREE,scene});
 let from={x:g.x,z:g.z-g.bridgeHalfLength-.5},feet=0;
 for(let z=from.z;z<=g.z+g.bridgeHalfLength+.5;z+=.06){
   const next=walkElevation(world,from,g.x,z,feet,true);
   assert.notEqual(next,null,'bridge center at '+z);feet=next;from={x:g.x,z};
 }
 assert.ok(gardenGround(g.x,g.z)>.5);
 assert.ok(gardenBlocks(g.x+2,g.z,PLAYER_RADIUS));
 assert.equal(walkElevation(world,{x:g.x+2,z:g.z-4},g.x+2,g.z,0,true),null);
 assert.equal(scene.getObjectByName('Koi pond fish').children.length,8);
});

test('expanded koi garden has a larger organic shoreline, clear bridge landings and safe perimeter',async()=>{
 const {koiGarden:g}=await import('../areas/career-city/layout.js');
 const {pondPoint,pondContains,gardenBlocks,bridgeHeight}=await import('../areas/career-city/koi-garden.js');
 assert.ok(g.rx>=9&&g.rz>=3.8&&g.width>=30);
 assert.notEqual(Math.abs(pondPoint(0)[0]),Math.abs(pondPoint(Math.PI)[0]));
 for(const side of [-1,1]){
   assert.ok(pondContains(g.x+side*5,g.z));
   assert.ok(gardenBlocks(g.x+side*5,g.z,PLAYER_RADIUS));
   assert.equal(gardenBlocks(g.x,g.z+side*g.bridgeHalfLength,PLAYER_RADIUS),false);
   assert.equal(gardenBlocks(g.x,g.z+side*(g.bridgeHalfLength+.65),PLAYER_RADIUS),false);
   assert.equal(bridgeHeight(g.z+side*g.bridgeHalfLength),0);
 }
 const {default:city}=await areas['career-city'].loadModule();
 const scene=new THREE.Scene(),world=city.load({THREE,scene});
 for(const name of ['Koi garden curved loop','Koi garden west entrance','Koi garden east entrance','Koi pond transparent water'])
   assert.ok(scene.getObjectByName(name),name);
 for(const [x,z] of [[22.6,-61.23],[22.6,-53.5],[41,-53.5],[56,-53.5],[56,-58]])
   assert.notEqual(walkElevation(world,{x,z},x,z,0,true),null,'city path at '+x+','+z);
});

test('Paramedic incidents have separate road checkpoints and crash scenery',async()=>{
 const {incidents}=await import('../areas/career-city/emergency-layout.js');
 assert.equal(incidents.paramedic.length,5);
 for(const p of incidents.paramedic){
   assert.ok(Math.hypot(p.x-p.checkpoint.x,p.z-p.checkpoint.z)>5);
   assert.ok(Math.hypot(p.x-p.crash.x,p.z-p.crash.z)>3.8);
 }
});
