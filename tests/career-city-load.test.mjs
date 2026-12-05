import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from '../vendor/three.module.min.js';
import { createWorldManager } from '../core/world-manager.js';
import { createPlayer } from '../core/player.js';
import { PLAYER_RADIUS, walkElevation } from '../core/movement.js';
import { areas as activeAreas } from '../game.js';
import { metadata as cityMetadata } from '../areas/career-city/metadata.js';

// This historical smoke suite exercises the retained source, not the active playset registry.
const areas = { 'career-city': { ...cityMetadata, show: true, loadModule: () => import('../areas/career-city/index.js') } };

test('Kids World active registry builds only the independent Rabbit Hill scene', async t => {
  assert.deepEqual(Object.keys(activeAreas), ['garden']);
  const camera = new THREE.PerspectiveCamera();
  const worlds = createWorldManager(THREE, { areas: activeAreas, camera, sceneOnly: true, services: { reducedMotion: () => false } });
  t.after(() => worlds.unload());
  const visit = await worlds.load('garden');
  assert.equal(visit.viewmodel, null);
  assert.deepEqual(visit.area.interactiveScenes.map(scene => scene.id), ['rabbit-hill']);
  assert.ok(visit.area.tapTargets.length >= 3);
  worlds.update(.016, camera.position, .016, { interactiveScene: visit.area.interactiveScenes[0] });
  worlds.reset();
});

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
  for(const name of ['Career City coastal dry sand','Career City coastal wet sand','Career City coastal shallows','Career City coastal ocean'])
    assert.ok(visit.scene.getObjectByName(name),name);
  assert.equal(visit.area.missionStatus.missions.length,5);
  assert.equal(visit.scene.getObjectByName('Koi pond fish').children.length,8);
  for(const name of ['Sunset Mart cashier 1','Sunset Mart cashier 2','Sunset Mart stock clerk','Sunset Mart produce clerk','Sunset Mart floor assistant','Sunset Mart cleaner'])
    assert.ok(visit.scene.getObjectByName(name),name);
  const {hospitalPeople}=await import('../areas/career-city/hospital-staff.js');
  const {hospitalDeck}=await import('../areas/career-city/hospital.js');
  assert.equal(hospitalPeople.length,16);
  assert.equal(visit.scene.getObjectByName('Hospital aquarium fish').children.length,8);
  for(const p of hospitalPeople){
    const npc=visit.scene.getObjectByName(p.name);
    assert.ok(npc,p.name);
    assert.ok(npc.position.y>=p.base);
    assert.equal(npc.position.y>=hospitalDeck,p.base===hospitalDeck);
  }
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

test('Sunset Mart opens to pedestrians and keeps parking access clear',async()=>{
 const {infillLots,parkingLots}=await import('../areas/career-city/layout.js');
 const shop=infillLots.find(l=>l.display==='sunny-mart');
 const parking=parkingLots.find(l=>l.id==='sunny-mart');
 assert.equal(shop.label,'SUNSET MART');
 assert.ok(shop.width*shop.depth>230);
 assert.equal(parking.bays,3);
 assert.ok(parking.x+(parking.bays*3.02+1.5)/2+.38<shop.x-shop.width/2);
 const {default:city}=await areas['career-city'].loadModule();
 const world=city.load({THREE,scene:new THREE.Scene()});
 let from={x:shop.x,z:-28.8},feet=0;
 for(let z=-28.8;z>=shop.z-4.6;z-=.12){
   const next=walkElevation(world,from,shop.x,z,feet,true);
   assert.notEqual(next,null,'Sunset Mart central aisle at '+z);
   feet=next;from={x:shop.x,z};
 }
 assert.equal(walkElevation(world,{x:shop.x,z:shop.z},shop.x+shop.width/2-.12,shop.z,feet,true),null);
 for(let z=-26;z>=-35.5;z-=.2){
   const next=walkElevation(world,{x:parking.x,z:z+.2},parking.x,z,0,true);
   assert.ok(next!==null&&next<=.20,'parking entrance at '+z);
 }
});

test('Cedar parking and garden canopy preserve clear driveway and pedestrian routes',async()=>{
 const {infillLots,parkingLots,northFrontage}=await import('../areas/career-city/layout.js');
 const cedar=infillLots.find(l=>l.tower==='cedar'),slate=infillLots.find(l=>l.tower==='slate');
 const parking=parkingLots.find(l=>l.id==='cedar');
 assert.equal(cedar.x+cedar.depth/2,slate.x+slate.depth/2);
 assert.equal(parking.bays,2);
 assert.ok(Math.abs(northFrontage.rearFenceZ-northFrontage.houseBackZ-1.4)<1e-6);
 const {default:city}=await areas['career-city'].loadModule();
 const world=city.load({THREE,scene:new THREE.Scene()});
 for(const [a,b,z] of [[-7,-.4,parking.z],[-4.3,21.65,-61.23]]){
   let from={x:a,z},feet=0;
   for(let x=a;x<=b;x+=.1){
     const next=walkElevation(world,from,x,z,feet,true);
     assert.notEqual(next,null,'Cedar access '+x+','+z);
     from={x,z};feet=next;
   }
 }
});

test('Sunset Mart roof stair works both directions and roof furniture does not block ground floor',async()=>{
 const {martRoofDeck:deck,martStair:s}=await import('../areas/career-city/mart-rooftop.js');
 const {default:city}=await areas['career-city'].loadModule();
 const world=city.load({THREE,scene:new THREE.Scene()});
 let from={x:s.start-.4,z:s.z},feet=0;
 for(let x=from.x;x<=s.edge+1.0;x+=.05){
   const next=walkElevation(world,from,x,s.z,feet,true);
   assert.notEqual(next,null,'stair ascent at '+x);feet=next;from={x,z:s.z};
 }
 assert.ok(Math.abs(feet-deck)<1e-5);
 for(let x=from.x;x>=s.start-.3;x-=.05){
   const next=walkElevation(world,from,x,s.z,feet,true);
   assert.notEqual(next,null,'stair descent at '+x);feet=next;from={x,z:s.z};
 }
 assert.ok(feet<.225);
 assert.equal(world.getGroundHeight(67.1,-40,0),0);
 assert.equal(world.getGroundHeight(67.1,-40,deck),deck);
 assert.equal(world.blocksGround(67.1,-43.85,PLAYER_RADIUS,deck,{x:67.1,z:-42}),true);
});

test('modern Hospital has a single garage, automatic central entrance and two-way lift',async()=>{
 const {hospitalDeck:deck,hospitalLift:e,hospitalEntry:entry}=await import('../areas/career-city/hospital.js');
 const {services}=await import('../areas/career-city/emergency-layout.js');
 const {sites,siteFootprint}=await import('../areas/career-city/layout.js');
 const service=services.find(a=>a.id==='paramedic'),lot=service.lot;
 const {default:city}=await areas['career-city'].loadModule();
 const scene=new THREE.Scene(),world=city.load({THREE,scene,reducedMotion:()=>true});
 assert.equal(sites.hospital.bays,1);
 assert.equal(siteFootprint(sites.hospital).openings.at(-1).x,0);
 const door=scene.getObjectByName('Hospital sliding glass left'),closed=door.position.x;
 assert.equal(world.blocksGround(lot.x,lot.z+entry.z+.07,PLAYER_RADIUS,.12),true);
 world.update(.1,{x:lot.x,y:1.8,z:lot.z+entry.z+1});
 assert.ok(door.position.x<closed-1);
 assert.equal(world.blocksGround(lot.x,lot.z+entry.z+.07,PLAYER_RADIUS,.12),false);
 let from={x:lot.x,z:lot.z+entry.z+.6},feet=.12;
 for(let v=entry.z+.5;v>=e.arrivalZ;v-=.1){
   const z=lot.z+v,next=walkElevation(world,from,lot.x,z,feet,true);
   assert.notEqual(next,null,'Hospital central corridor '+v);feet=next;from={x:lot.x,z};
 }
 const up=world.interactions.find(i=>i.label==='Hospital lift to floor 2');
 const down=world.interactions.find(i=>i.label==='Hospital lift to floor 1');
 let destination;const relocate=p=>{destination=p;};
 assert.ok(up.reachable({y:.12+1.68}));assert.ok(!down.reachable({y:.12+1.68}));
 up.act({relocate});assert.equal(destination.elevation,deck);
 assert.equal(world.getGroundHeight(destination.x,destination.z,deck),deck);
 assert.equal(world.blocksGround(destination.x,destination.z,PLAYER_RADIUS,deck),false);
 assert.ok(down.reachable({y:deck+1.68}));down.act({relocate});
 assert.equal(destination.elevation,.12);
 world.update(.1,{x:lot.x,y:1.8,z:lot.z-5});
 assert.equal(door.position.x,closed);
 assert.equal(world.getGroundHeight(lot.x-6,lot.z-6,deck),deck);
 assert.equal(world.getGroundHeight(lot.x-6,lot.z-6,.12),0);
 assert.equal(world.blocksGround(lot.x-3.5,lot.z-8,PLAYER_RADIUS,deck),true);
 assert.ok(!world.interactions.some(i=>/^Ask the /i.test(i.label)));
 // Every room is reachable directly from the central corridor. The
 // partitions between wards and front offices have no passage.
 for(const side of [-1,1]){
   for(const z of [-5.75,-1.50]){
     let from={x:lot.x+side*2.0,z:lot.z+z};
     for(let u=2.1;u<=4.5;u+=.1){
       const x=lot.x+side*u;
       assert.equal(walkElevation(world,from,x,from.z,deck,true),deck,'direct corridor door '+side+','+z+','+u);
       from={x,z:from.z};
     }
   }
   for(const x of [5.0,7.3,9.4,10.5]){
     assert.equal(world.blocksGround(lot.x+side*x,lot.z-4,PLAYER_RADIUS,deck),true,'solid room partition');
   }
 }
 // Ambulance has clear passage from its home to the forecourt.
 assert.equal(world.blocksGround(lot.x+service.bayX,lot.z+entry.z,PLAYER_RADIUS,.12),false);
});

test('hospital scenery staff do not occupy mission bed or block the other floor',async()=>{
 const {hospitalPeople}=await import('../areas/career-city/hospital-staff.js');
 const {hospitalDeck}=await import('../areas/career-city/hospital.js');
 const {treatmentBed,services}=await import('../areas/career-city/emergency-layout.js');
 assert.ok(hospitalPeople.filter(p=>p.pose==='rest'&&p.base<hospitalDeck).every(p=>Math.hypot(p.x-treatmentBed.x,p.z-treatmentBed.z)>2));
 const lot=services.find(p=>p.id==='paramedic').lot;
 const doctor=hospitalPeople.find(p=>p.pose==='examine');
 const {default:city}=await areas['career-city'].loadModule();
 const world=city.load({THREE,scene:new THREE.Scene()});
 assert.equal(world.blocksGround(lot.x+doctor.x,lot.z+doctor.z,PLAYER_RADIUS,doctor.base),true);
});

test('ambulance cabin clears the driving view and restores the roof on exit',async()=>{
 const {buildServiceVehicle}=await import('../areas/career-city/emergency-vehicles.js');
 const {createEmergencyModels}=await import('../areas/career-city/emergency-models.js');
 const {services}=await import('../areas/career-city/emergency-layout.js');
 const scene=new THREE.Scene();
 const car=buildServiceVehicle(THREE,scene,createEmergencyModels(THREE),services.find(s=>s.id==='paramedic'),[],PLAYER_RADIUS);
 const upper=car.ground.getObjectByName('Ambulance upper cabin');
 const wheel=car.ground.getObjectByName('Ambulance steering wheel');
 assert.ok(upper?.visible&&wheel&&car.ground.getObjectByName('Ambulance dashboard'));
 const rear=car.ground.getObjectByName('Ambulance rear door left');
 assert.ok(rear);
 car.updateLights(true,1,false,true);
 assert.equal(upper.visible,false);
 car.controls.steer(.5);
 assert.ok(Math.abs(wheel.children[0].rotation.y)>.1);
 car.setRearDoors(true);
 assert.ok(Math.abs(rear.rotation.y)>1);
 car.updateLights(true,1,false,false);
 assert.equal(upper.visible,true);
 car.reset();
 assert.equal(rear.rotation.y,0);
 assert.equal(wheel.children[0].rotation.y,0);
});

test('Hospital canopy signs are unobstructed and horizontal syringe spans the roof',async()=>{
 const {buildHospital}=await import('../areas/career-city/hospital.js');
 const {sites,siteFootprint}=await import('../areas/career-city/layout.js');
 const {front}=siteFootprint(sites.hospital),parts=[],signs=[];
 buildHospital({part:(...p)=>parts.push(p),sign:(...p)=>signs.push(p),collide:()=>{}});
 for(const label of ['MAIN ENTRANCE','AMBULANCE / ER']){
   const sign=signs.find(p=>p[0]===label);
   assert.ok(sign&&sign[4]>front+2.10,'lettering sits ahead of fascia and roof trim');
 }
 const axial=parts.filter(p=>p[0]==='pole'&&p[3]>12&&p[8]?.roll===-Math.PI/2);
 assert.ok(axial.length>=8);
 const min=Math.min(...axial.map(p=>p[2]-p[6]/2)),max=Math.max(...axial.map(p=>p[2]+p[6]/2));
 assert.ok(max-min>=23&&max-min<=sites.hospital.width);
 assert.ok(parts.filter(p=>p[0]==='box'&&p[1]===0x465c67&&p[3]>9&&p[3]<12).length>=10);
});

test('Hospital visitor parking and animated aquarium preserve public and ambulance access',async()=>{
 const {hospitalVisitorParking:p}=await import('../areas/career-city/hospital-decor.js');
 const {services}=await import('../areas/career-city/emergency-layout.js');
 const {civilianCarDimensions}=await import('../core/objects/civilian-cars.js');
 const {default:city}=await areas['career-city'].loadModule(),scene=new THREE.Scene();
 const world=city.load({THREE,scene,reducedMotion:()=>false}),lot=services.find(s=>s.id==='paramedic').lot;
 assert.equal(p.length,3);
 for(const car of p){
   const d=civilianCarDimensions(car.type);
   assert.ok(car.x-d.width*.58>1.9&&car.z-d.length/2>4.7&&car.z+d.length/2<12);
 }
 const fish=scene.getObjectByName('Hospital aquarium fish');
 const before=fish.children[0].position.clone();
 world.update(.3,{x:lot.x+9,y:1.7,z:lot.z});
 assert.notDeepEqual(fish.children[0].position.toArray(),before.toArray());
 assert.ok(!world.interactions.some(i=>/^Ask the /i.test(i.label)));
});

test('Hospital windows have solid piers at every room partition and no glazing behind lift',async()=>{
 const {buildHospital,hospitalDeck:deck}=await import('../areas/career-city/hospital.js');
 const {sites,siteFootprint}=await import('../areas/career-city/layout.js');
 const {left,right,front,back}=siteFootprint(sites.hospital),parts=[],glazing=[];
 buildHospital({part:(...p)=>parts.push(p),sign:()=>{},collide:()=>{},glaze:(...p)=>glazing.push(p)});
 assert.ok(glazing.length>=2);
 for(const [x,y,z,w] of glazing){
   assert.ok(Math.abs(x+6.45)-w/2>=.28,'ground partition must not intersect front glass');
 }
 const windows=parts.filter(p=>p[0]==='box'&&p[1]===0x6798ae&&p[3]>deck+1&&p[7]===.15);
 assert.equal(windows.length,15);
 for(const [, ,x,y,z,w,, ,opts] of windows){
   if(Math.abs(z-front)<.3||Math.abs(z-back)<.3){
     for(const partition of [-3.5,3.5])assert.ok(Math.abs(x-partition)-w/2>.20,'front/rear partition clearance');
     if(Math.abs(z-back)<.3)assert.ok(Math.abs(x)-w/2>1.65,'lift shaft has no rear window');
   }else{
     assert.ok(Math.abs(x-left)<.3||Math.abs(x-right)<.3);
     assert.ok(Math.abs(z+4)-w/2>.20,'side partition clearance');
     assert.ok(Math.abs(Math.sin(opts.yaw))>.99);
   }
 }
});

test('Arcade plaza keeps its entrance axis clear and northeast parking uses all four shared motorcycle models',async()=>{
 const {addParkingPlaza}=await import('../areas/career-city/pocket-spaces.js');
 const {motorcycleParking,addMotorcycleParking}=await import('../areas/career-city/street-furniture.js');
 const {motorcycleTypes,motorcycleDimensions,createMotorcycleGeometries,renderMotorcycle,createMotorcycleBatch}=await import('../core/objects/index.js');
 const obstacles=[],kit={part:()=>{},sign:()=>{},collide:(...args)=>obstacles.push(args)};
 addParkingPlaza(kit);
 assert.ok(obstacles.length>10);
 for(const [x,z,w,d] of obstacles)assert.ok(Math.abs(x-.45)-w/2>1.55,'central plaza walkway');
 obstacles.length=0;addMotorcycleParking(kit);
 assert.equal(motorcycleParking.length,8);
 assert.deepEqual([...new Set(motorcycleParking.map(p=>p.type))].sort(),[...motorcycleTypes].sort());
 for(const p of motorcycleParking){
   const d=motorcycleDimensions(p.type);
   assert.ok(Math.abs(p.x)-d.width/2>3.1);
   assert.ok(p.z-d.length/2>1.9&&p.z+d.length/2<4.4);
 }
 const geo=createMotorcycleGeometries(THREE);
 for(const type of motorcycleTypes){
   const rows=[];
   renderMotorcycle({part:(...p)=>rows.push(p)},{type,x:0,z:0});
   assert.ok(rows.every(r=>geo[r[0]]&&r.slice(2,8).every(Number.isFinite)));
   assert.equal(rows.filter(r=>r[0]==='motorcycle-wheel'&&r[1]===0x242b30).length,2);
   assert.ok(geo['motorcycle-'+type].attributes.position.array.every(Number.isFinite));
 }
 for(const g of Object.values(geo))g.dispose();
 const standalone=createMotorcycleBatch(THREE,new THREE.Scene());
 standalone.add({type:'delivery',x:0,z:0});
 assert.ok(standalone.finish().length>0);
});

test('East business block reserves a larger accessible bike showroom and distinct NPIDIA tower',async()=>{
 const {infillLots,worldPoint,walkingRoutes}=await import('../areas/career-city/layout.js');
 const {bikeShowroomDoor}=await import('../areas/career-city/bike-showroom.js');
 const shop=infillLots.find(l=>l.display==='bicycle'),tower=infillLots.find(l=>l.tower==='npidia');
 assert.equal(shop.width*shop.depth,272);
 assert.equal(tower.floors,15);
 const {default:city}=await areas['career-city'].loadModule();
 const scene=new THREE.Scene(),world=city.load({THREE,scene});
 let previous={x:89.6,z:shop.z},feet=.12;
 for(let x=89.5;x>=shop.x;x-=.1){
   const y=walkElevation(world,previous,x,shop.z,feet,true);
   assert.notEqual(y,null,'showroom entrance x='+x);
   previous={x,z:shop.z};feet=y;
 }
 assert.ok(bikeShowroomDoor>3);
 const [sx,sz]=worldPoint(shop,shop.width/2-.12,0);
 assert.equal(walkElevation(world,{x:sx,z:sz},sx,sz,.12,true),null);
 const route=walkingRoutes.find(r=>r.label==='Bike Shop');
 assert.deepEqual(route.points.at(-1),[89.6,0]);
});

test('street furniture stays outside the carriageway and NPIDIA uses simplified geometry',async()=>{
 const {addStreetscape,furnitureClearOfRoad}=await import('../areas/career-city/street-furniture.js');
 const {worldPoint}=await import('../areas/career-city/layout.js');
 const violations=[];
 const city={part:()=>{},sign:()=>{},collide:(x,z,w,d,h)=>{
   if(h>.30&&!furnitureClearOfRoad(x,z,w,d))violations.push({x,z,w,d,h});
 }};
 const localCity=lot=>({...city,collide(x,z,w,d,h){
   const [wx,wz]=worldPoint(lot,x,z),c=Math.abs(Math.cos(lot.yaw)),s=Math.abs(Math.sin(lot.yaw));
   city.collide(wx,wz,c*w+s*d,s*w+c*d,h);
 }});
 addStreetscape(city,localCity);
 assert.deepEqual(violations,[],'permanent street furniture must stay off road');
 const {addNpidiaTower}=await import('../areas/career-city/npidia-tower.js');
 const pieces=[];addNpidiaTower({part:(...p)=>pieces.push(p),sign:()=>{},collide:()=>{}},16,10,15);
 assert.ok(pieces.length<180,'NPIDIA simplified static instance budget: '+pieces.length);
});
test('HARBOOT new exterior preserves lobby and rooftop access',async()=>{
 const {addTower}=await import('../areas/career-city/towers.js');
 const parts=[],names=[];
 const roof=addTower({part:(...p)=>parts.push(p),collide:()=>{},sign:(...p)=>names.push(p),lettering:()=>{}},7.8,24,10,'slate');
 assert.ok(roof.deck>30);
 assert.ok(names.some(p=>p[0]==='HARBOOT'));
 assert.ok(parts.some(p=>p[1]===0x51bbd7));
 const {default:city}=await areas['career-city'].loadModule();
 const scene=new THREE.Scene(),world=city.load({THREE,scene});
 assert.equal(scene.children.filter(o=>o.name==='HARBOOT 3D lettering').length,2);
 assert.ok(scene.children.some(o=>o.isInstancedMesh&&o.material.isMeshBasicMaterial&&/luminous/.test(o.name)));
 const up=world.interactions.find(i=>i.label==='Go up to rooftop');
 let dest;up.act({relocate:p=>{dest=p;}});
 assert.equal(dest.elevation,roof.deck);
 assert.equal(world.getGroundHeight(dest.x,dest.z,dest.elevation),roof.deck);
 assert.equal(world.missionStatus.missions.find(m=>m.id==='technician').complete,false);
});

test('HARBOOT sci-fi exoskeleton has broad diagonal armor and bounded static geometry',async()=>{
 const {addHarbootFacade}=await import('../areas/career-city/harboot-facade.js');
 const base={x:0,z:0,width:7.8,depth:24},shaft={x:-.4524,z:0,width:6.24,depth:20.16};
 const lobby=4.47,podium=7.85,top=34.89,rise=3.38,parts=[],signs=[];
 addHarbootFacade({part:(...p)=>parts.push(p),sign:(...p)=>signs.push(p)},base,shaft,lobby,podium,top,rise);
 assert.ok(parts.every(p=>p.slice(2,8).every(Number.isFinite)&&p.slice(5,8).every(v=>v>0)));
 const armor=parts.filter(p=>p[1]===0x405b75&&p[3]>podium&&p[6]>=.5&&p[8]?.roll!==undefined&&Math.abs(Math.sin(p[8].roll)*Math.cos(p[8].roll))>.05);
 assert.ok(armor.length>=16,'broad diagonal exoskeleton on all faces');
 assert.ok(armor.every(p=>p[3]<top-rise));
 const glass=parts.filter(p=>p[1]===0x204c69&&p[3]>podium&&p[6]>rise*3);
 assert.ok(glass.length>=6,'multi-storey vertical glazing');
 assert.ok(parts.length<390,'Static facade instance budget: '+parts.length);
 assert.ok(parts.filter(p=>p[8]?.unlit&&p[1]===0x53f5ff).length>=40);
 assert.ok(parts.some(p=>p[8]?.unlit&&p[1]===0xd65aff));
 assert.ok(signs.some(p=>p[0]==='HARBOOT'));
});

test('school has a single half-open gate, opaque windows, independent rooms and walkable stairs',async()=>{
 const {schoolCampus:c,sites,workplaceLots,infillLots,siteFootprint,worldPoint}=await import('../areas/career-city/layout.js');
 const {buildSchool,schoolDeck:deck,schoolStair:s}=await import('../areas/career-city/school-campus.js');
 const homes=infillLots.filter(l=>l.frontage==='west-home');
 assert.equal(homes.length,4);
 assert.ok(homes.every(h=>h.x===-82.5&&h.width===8.4&&h.depth===8&&h.floors===2&&h.yaw===-Math.PI/2));
 assert.deepEqual([sites.hospital.width,sites.hospital.depth,sites.bank.width,sites.bank.depth],[24,15,23,14]);
 assert.equal(sites.school.width*sites.school.depth,540);
 const lot=workplaceLots.find(l=>l.id==='school'),front=siteFootprint(sites.school).front;
 assert.equal(lot.yaw,-Math.PI/2);
 const layout=buildSchool({part:()=>{},collide:()=>{},sign:()=>{},glaze:()=>assert.fail('transparent school glass')},sites.school);
 assert.equal(layout.roomData.length,11);
 assert.equal(layout.roomData.filter(r=>r.floor===1&&/Classroom/.test(r.name)).length,0);
 assert.equal(layout.roomData.filter(r=>r.floor===2&&/Classroom/.test(r.name)).length,2);
 assert.equal(layout.roomData.filter(r=>/Toilet/.test(r.name)).length,4);
 const {default:city}=await areas['career-city'].loadModule(),world=city.load({THREE,scene:new THREE.Scene()});
 function walk(points,feet=.12){
   let from={x:points[0][0],z:points[0][1]};
   for(const [x,z] of points.slice(1)){
     const a={...from},steps=Math.ceil(Math.hypot(x-a.x,z-a.z)/.05);
     for(let j=1;j<=steps;j++){
       const next={x:a.x+(x-a.x)*j/steps,z:a.z+(z-a.z)*j/steps};
       const y=walkElevation(world,from,next.x,next.z,feet,true);
       assert.notEqual(y,null,'school access '+next.x+','+next.z+' feet '+feet);
       feet=y;from=next;
     }
   }
   return feet;
 }
 const local=pts=>pts.map(([x,z])=>worldPoint(lot,x,z));
 walk([[-63.5,-85.9],[-63.5,-79.7],[-46.5,-79.7],[-46.5,-69.15],worldPoint(lot,0,front-2)]);
 assert.equal(walkElevation(world,{x:-66.5,z:-85.9},-66.5,-85.1,.12,true),null);
 assert.equal(walkElevation(world,{x:-48.25,z:c.south+.6},-48.25,c.south,.12,true),null);
 // Visit every room from the corridor, on both floors.
 for(const r of layout.roomData){
   // Validate actual threshold and a clear aisle immediately inside every
   // furnished room, not an arbitrary point occupied by a desk or fixture.
   const z=r.z<-6.05?-7.10:-1.10;
   walk(local([[r.door,-4.22],[r.door,z]]),r.floor===1?.12:deck);
 }
 // Both stair halls open directly to the corridor, no former door jamb.
 for(const [x,y] of [[8.5,.12],[13.4,deck]])walk(local([[x,-4.22],[x,-6.7]]),y);
 const start=local([[0,-4.22],[5.25,-4.22],[5.25,-6.7],[4.30,-7.0],[4.30,s.z],[s.top+.8,s.z]]);
 assert.ok(Math.abs(walk(start)-deck)<1e-5);
 const upperPath=local([[s.top+.8,s.z],[13.4,-4.22],[0,-4.22]]);
 assert.equal(walk(upperPath,deck),deck);
 assert.ok(walk(local([[s.top+.8,s.z],[4.30,s.z]]),deck)<.23);
});

test('School roof clock has no coplanar ceiling face, playground legs converge and benches face activities',async()=>{
 const {buildSchool,addSchoolCampus,schoolOutdoorBenches,schoolOutdoorBins}=await import('../areas/career-city/school-campus.js');
 const {sites,schoolCampus:c}=await import('../areas/career-city/layout.js');
 const parts=[],kit={part:(...p)=>parts.push(p),sign:()=>{},collide:()=>{}};
 const {roof}=buildSchool(kit,sites.school);
 const clock=parts.find(p=>p[0]==='box'&&p[5]===3.9&&p[6]===1.4&&p[7]===3.5);
 assert.ok(clock&&clock[3]-clock[6]/2>=roof+.239);
 parts.length=0;addSchoolCampus(kit);
 const az=c.playgroundZ-2.05,ax=c.playgroundX+.25;
 const legs=parts.filter(p=>p[0]==='box'&&p[5]===.13&&p[6]>2.6&&p[8]?.pitch!==undefined&&Math.abs(p[2]-ax)>1.6&&Math.abs(p[2]-ax)<1.7);
 assert.equal(legs.length,4);
 for(const p of legs){
   const top=p[4]+Math.sin(p[8].pitch)*p[6]/2;
   const bottom=p[4]-Math.sin(p[8].pitch)*p[6]/2;
   assert.ok(Math.abs(top-az)<.06&&Math.abs(bottom-az)>1.2);
 }
 assert.equal(schoolOutdoorBenches.length,6);
 assert.ok(schoolOutdoorBenches.every(p=>p.yaw===Math.PI&&p.z+.53<c.south));
 assert.equal(schoolOutdoorBins.length,4);
 const wallEnds=parts.filter(p=>p[0]==='box'&&p[1]===0xd9cbb3&&p[4]===c.north);
 assert.equal(wallEnds.length,2);
 assert.ok(wallEnds.every(p=>Math.abs(p[2]-c.northGateX)-p[5]/2>3.5));
});

test('School classroom pupils, exhausts and narrow flower borders',async()=>{
 const {schoolPeopleSpecs}=await import('../areas/career-city/school-people.js');
 const {schoolDeck,schoolFlowerBorders,buildSchool}=await import('../areas/career-city/school-campus.js');
 const {schoolDeskRows,schoolClassroomBounds,schoolDeskColumns,schoolChildSeat}=await import('../areas/career-city/school-furnishings.js');
 const {sites,siteFootprint,workplaceLots,worldPoint,schoolCampus:c}=await import('../areas/career-city/layout.js');
 const specs=schoolPeopleSpecs(),students=specs.filter(p=>p.role==='student');
 assert.equal(students.length,12);assert.equal(specs.filter(p=>p.role==='teacher').length,2);
 assert.equal(new Set(students.map(p=>p.x+','+p.z)).size,12);
 const {back,front}=siteFootprint(sites.school);
 const columns=schoolClassroomBounds(back+.24,front-.24).flatMap(a=>schoolDeskColumns(...a));
 for(const p of students){assert.ok(schoolDeskRows.some(x=>Math.abs(x+schoolChildSeat.offset-p.x)<1e-6));assert.ok(columns.includes(p.z));}
 const parts=[];buildSchool({part:(...p)=>parts.push(p),sign:()=>{},collide:()=>{}},sites.school);
 assert.equal(parts.filter(p=>p[1]===0x637c82&&p[5]===.83&&p[6]===.83).length,4);
 assert.ok(!parts.some(p=>p[1]===0x73a6af&&Math.abs(p[4]-front)<.4&&p[2]>8));
 const borders=schoolFlowerBorders();
 assert.equal(borders.length,14);
 assert.ok(borders.every(p=>p.z-p.d/2>=c.north&&p.z+p.d/2<=c.south&&p.x+p.w/2<=c.right));
 const {default:city}=await areas['career-city'].loadModule(),scene=new THREE.Scene(),world=city.load({THREE,scene});
 const lot=workplaceLots.find(p=>p.id==='school');
 for(const p of specs){
   const root=scene.getObjectByName(p.name);assert.ok(root,p.name);
   const [x,z]=worldPoint(lot,p.x,p.z);
   assert.ok(Math.abs(root.position.x-x)<1e-6&&Math.abs(root.position.z-z)<1e-6);
   assert.equal(root.position.y,schoolDeck);
 }
 for(const p of borders)assert.equal(walkElevation(world,{x:p.x-.1,z:p.z},p.x,p.z,.12,true),null);
});

test('School special rooms have floor-aware decor and unobstructed doorway approaches',async()=>{
 const {furnishSpecialRooms}=await import('../areas/career-city/school-special-rooms.js');
 const {sites,siteFootprint}=await import('../areas/career-city/layout.js');
 const {schoolDeck:deck}=await import('../areas/career-city/school-campus.js');
 const {curb}=await import('../areas/career-city/streets.js');
 const {left,right,back,front}=siteFootprint(sites.school),parts=[],solids=[];
 furnishSpecialRooms({part:(...p)=>parts.push(p),solid:(...p)=>solids.push(p)},{L:left+.24,R:right-.24,B:back+.24,F:front-.24,deck,curb});
 assert.ok(parts.length>200&&parts.length<650);
 assert.ok(parts.every(p=>p.slice(2,8).every(Number.isFinite)&&p.slice(5,8).every(v=>v>0)));
 const zones=[
   [curb,-14.7,-5.5,-12.8,-6.05],[curb,-5.5,3.3,-12.8,-6.05],
   [curb,2.2,8,-2.4,5.2],[deck,2.2,8,-2.4,5.2],[curb,-14.7,-2.2,-2.4,5.2]
 ];
 for(const [floor,l,r,b,f] of zones)
   assert.ok(solids.filter(([y,x,z])=>y===floor&&x>l&&x<r&&z>b&&z<f).length>=3,'furnished zone '+[floor,l,r,b,f].join(','));
 for(const [floor,x,z] of [[curb,-10.1,-7.1],[curb,-1.1,-7.1],[curb,5.1,-1.1],[deck,5.1,-1.1],[curb,-8.5,-1.1]]){
   assert.ok(!solids.some(([y,u,v,w,d])=>y===floor&&Math.abs(u-x)<w/2+.34&&Math.abs(v-z)<d/2+.34),'room access '+x+','+z);
 }
});

test('School child seat and additional room/outdoor NPC animations',async()=>{
 const {schoolOtherPeopleSpecs,schoolPeopleSpecs,seatSchoolChild}=await import('../areas/career-city/school-people.js');
 const {schoolChildSeat}=await import('../areas/career-city/school-furnishings.js');
 const {createHumanoidCharacter}=await import('../core/humanoid/character-builder.js');
 for(const p of schoolPeopleSpecs().filter(p=>p.role==='student')){
   const height=p.profile[4],rig=createHumanoidCharacter({body:{height},clothing:{footwear:{style:'boots'}}});
   seatSchoolChild(rig,height);rig.root.updateMatrixWorld(true);
   const hip=rig.joints.get('leftHip'),knee=rig.joints.get('leftKnee'),ankle=rig.joints.get('leftAnkle');
   assert.ok(hip.rotation.x<-1.2&&hip.rotation.x>-1.8);
   assert.ok(Math.abs(hip.rotation.x+knee.rotation.x)<1e-7);
   assert.ok(Math.abs(ankle.getWorldPosition(new THREE.Vector3()).y-rig.footClearance)<.04);
   assert.ok(rig.joints.get('hips').position.y>schoolChildSeat.top);
   rig.dispose();
 }
 const specs=schoolOtherPeopleSpecs();
 assert.equal(specs.length,18);assert.equal(new Set(specs.map(p=>p.name)).size,18);
 const {default:city}=await areas['career-city'].loadModule(),scene=new THREE.Scene();
 const world=city.load({THREE,scene,reducedMotion:()=>false});
 for(const p of specs)assert.ok(scene.getObjectByName(p.name),p.name);
 const guard=scene.getObjectByName('School security guard'),before=guard.getObjectByName('head').rotation.y;
 world.update(.4,guard.position);
 assert.notEqual(guard.getObjectByName('head').rotation.y,before);
});

test('HARBOOT lobby redesign preserves original floor, lift and furniture collision footprints',async()=>{
 const {addSlateLobby,slateElevator:e}=await import('../areas/career-city/office-lobby.js');
 const {curb}=await import('../areas/career-city/streets.js');
 const parts=[],collisions=[];
 addSlateLobby({part:(...p)=>parts.push(p),collide:(...p)=>collisions.push(p),sign:()=>{}},7.8,24,{lobby:4.35});
 assert.ok(parts.every(p=>p.slice(2,8).every(Number.isFinite)&&p.slice(5,8).every(v=>v>0)));
 assert.ok(collisions.some(p=>p[0]===0&&p[1]===0&&p[2]===7.8&&p[3]===24&&p[4]===curb));
 assert.ok(collisions.some(p=>p[0]===0&&p[1]===e.entranceZ&&p[2]===e.width));
 assert.ok(collisions.some(p=>p[0]===2.38&&p[1]===6&&p[2]===2.06&&p[3]===1.03));
 assert.equal(parts.filter(p=>p[0]==='tire'&&p[8]?.unlit).length,6);
 assert.ok(parts.filter(p=>p[8]?.unlit).length>40);
});

test('HARBOOT datacenter, transparent roof railing and full perimeter access',async()=>{
 const {addTower}=await import('../areas/career-city/towers.js');
 const {infillLots,worldPoint}=await import('../areas/career-city/layout.js');
 const lot=infillLots.find(l=>l.tower==='slate'),parts=[],panes=[],collisions=[];
 const roof=addTower({part:(...p)=>parts.push(p),glaze:(...p)=>panes.push(p),collide:(...p)=>collisions.push(p),sign:()=>{},lettering:()=>{}},lot.width,lot.depth,lot.floors,'slate');
 const dc=roof.datacenter;
 assert.ok(dc.floor>4&&dc.ceiling<8&&dc.ceiling-dc.floor>2.6);
 assert.ok(dc.blockers.length>=40);
 assert.ok(panes.filter(p=>p[1]>roof.deck).length>=20);
 assert.ok(!panes.some(p=>p[1]>dc.floor&&p[1]<dc.ceiling));
 const {default:city}=await areas['career-city'].loadModule(),world=city.load({THREE,scene:new THREE.Scene()});
 const {left,right,back,front,deck}=roof;
 function walk(points,feet){
   let [x,z]=worldPoint(lot,...points[0]);let from={x,z};
   for(const point of points.slice(1)){
     const [tx,tz]=worldPoint(lot,...point),a={...from},n=Math.ceil(Math.hypot(tx-a.x,tz-a.z)/.08);
     for(let j=1;j<=n;j++){
       const x=a.x+(tx-a.x)*j/n,z=a.z+(tz-a.z)*j/n;
       assert.equal(walkElevation(world,from,x,z,feet,true),feet,'HARBOOT clear route '+x+','+z);from={x,z};
     }
   }
 }
 walk([[left+.62,back+.58],[right-.62,back+.58],[right-.62,front-.58],[left+.62,front-.58],[left+.62,back+.58]],deck);
 walk([[0,-5.25],[0,1.5],[-1.4,1.5],[-1.4,8.9]],dc.floor);
 const [x,z]=worldPoint(lot,3.03,0);
 assert.equal(world.blocksGround(x,z,.34,dc.floor,{x,z}),true);
 assert.equal(world.getCeilingHeight(x,z,dc.floor),dc.ceiling);
 assert.ok(world.interactions.find(i=>i.label==='Go up to datacenter'));
});

test('HARBOOT staff use fitted 3D helmets, floor-specific placements and animated duties',async()=>{
 const {harbootPeopleSpecs,addHarbootPeople}=await import('../areas/career-city/office-people.js');
 const {infillLots,worldPoint}=await import('../areas/career-city/layout.js');
 const {curb}=await import('../areas/career-city/streets.js');
 const lot=infillLots.find(l=>l.tower==='slate'),floor=curb+4.35+.12;
 const specs=harbootPeopleSpecs(floor),scene=new THREE.Scene();
 assert.equal(specs.filter(p=>p.floor===curb).length,3);
 assert.equal(specs.filter(p=>p.floor===floor).length,3);
 const staff=addHarbootPeople(THREE,scene,lot,floor,()=>false);
 for(const p of specs){
   const root=scene.getObjectByName(p.name),helmet=root.getObjectByName('HARBOOT fitted sci-fi helmet');
   assert.ok(helmet&&helmet.children.some(m=>m.geometry?.type==='LatheGeometry'),p.name);
   assert.ok(helmet.children.some(m=>m.material?.isMeshBasicMaterial));
   const [x,z]=worldPoint(lot,p.x,p.z);
   assert.ok(Math.abs(root.position.x-x)<1e-6&&Math.abs(root.position.z-z)<1e-6);
   assert.equal(root.position.y,p.floor);
   if(!p.seat){
     assert.equal(staff.blocksGround(x,z,.34,p.floor),true);
     assert.equal(staff.blocksGround(x,z,.34,p.floor+3),false);
   }
 }
 const guard=scene.getObjectByName('HARBOOT lobby security'),head=guard.getObjectByName('head'),before=head.rotation.y;
 staff.update(.5,guard.position);assert.notEqual(head.rotation.y,before);
 const {default:city}=await areas['career-city'].loadModule(),whole=new THREE.Scene();
 city.load({THREE,scene:whole});
 for(const p of specs)assert.ok(whole.getObjectByName(p.name),p.name);
});

test('HARBOOT technician mission restores power in three ordered floor-aware steps',async()=>{
 const {default:city}=await areas['career-city'].loadModule(),scene=new THREE.Scene(),world=city.load({THREE,scene});
 const row=world.missionStatus.missions.find(m=>m.id==='technician');
 const click=label=>world.interactions.find(i=>i.label===label);
 const cable=click('Reconnect power cable'),replace=click('Replace damaged server'),start=click('Start system');
 const powered=scene.getObjectByName('HARBOOT powered server lights'),holo=scene.getObjectByName('HARBOOT active hologram'),smoke=scene.getObjectByName('HARBOOT server smoke');
 const broken=scene.getObjectByName('HARBOOT damaged server'),bridge=scene.getObjectByName('HARBOOT power cable repaired');
 assert.deepEqual(world.missionStatus.missions.map(r=>r.id),['firefighter','paramedic','police','technician', 'courier']);
 assert.equal(row.total,3);assert.equal(row.current,0);
 assert.ok(smoke.visible&&broken.visible&&!powered.visible&&!holo.visible&&!bridge.visible);
 replace.act({});start.act({});assert.equal(row.current,0);
 assert.ok(cable.reachable({y:.12+1.68}));assert.ok(!cable.reachable({y:6.27}));
 cable.act({});assert.equal(row.current,1);assert.ok(bridge.visible&&smoke.visible&&!powered.visible);
 cable.act({});start.act({});assert.equal(row.current,1);
 let dest;click('Go up to datacenter').act({relocate:p=>dest=p});
 assert.ok(replace.reachable({y:dest.elevation+1.68}));assert.ok(!replace.reachable({y:1.80}));
 replace.act({});assert.equal(row.current,2);assert.ok(!smoke.visible&&!broken.visible&&!powered.visible&&!holo.visible);
 start.act({});assert.equal(row.current,3);assert.equal(row.complete,true);assert.ok(powered.visible&&holo.visible);
 start.act({});assert.equal(row.current,3);
 world.reset();assert.equal(row.current,0);assert.ok(smoke.visible&&!powered.visible&&!holo.visible&&!bridge.visible);
});

test('HARBOOT recovery cinematic uses a separate camera, restores control and respects reset/reduced motion',async()=>{
 const {createHarbootMission}=await import('../areas/career-city/office-mission.js');
 const {infillLots,worldPoint}=await import('../areas/career-city/layout.js');
 const {addHarbootDatacenter}=await import('../areas/career-city/office-datacenter.js');
 const lot=infillLots.find(l=>l.tower==='slate'),dc=addHarbootDatacenter({part:()=>{},sign:()=>{}},lot,4.47,7.85);
 const scene=new THREE.Scene(),playerCamera=new THREE.PerspectiveCamera();
 playerCamera.position.set(1,6.27,2);
 let finished=0,releases=0,guided=0,still=false,shot;
 const mission=createHarbootMission({THREE,scene,camera:playerCamera,reducedMotion:()=>still},lot,dc,()=>finished++);
 const controls={guideCamera(look,opts){
   guided++;assert.equal(typeof look,'function');shot=opts.camera;
   assert.notEqual(shot,playerCamera);return ()=>{releases++;};
 }};
 function start(){mission.interactions[0].act({});mission.interactions[1].act({});mission.interactions[2].act(controls);}
 start();assert.equal(mission.row.complete,true);assert.equal(guided,1);assert.equal(finished,0);
 const powered=scene.getObjectByName('HARBOOT powered server lights'),mesh=powered.children[0];
 const holo=scene.getObjectByName('HARBOOT active hologram'),ambient=mesh.count;
 assert.ok(dc.rackPower.length>30&&ambient<dc.powered.length);
 assert.equal(holo.visible,false);
 const racks=[...dc.rackPower].sort((a,b)=>a.z-b.z||a.x-b.x);
 const step=3/racks.length;
 mission.update(step*1.01);assert.equal(mesh.count,ambient+racks[0].end-racks[0].start);
 mission.update(step);assert.equal(mesh.count,ambient+racks[0].end-racks[0].start+racks[1].end-racks[1].start);
 const initial=shot.position.clone();mission.update(1);
 assert.ok(shot.position.distanceTo(initial)>.1);
 assert.ok(mesh.count>ambient&&mesh.count<dc.powered.length&&!holo.visible);
 mission.update(3-2.01*step-1+1e-8);
 const [x,z]=worldPoint(lot,-1.55,.90);
 assert.ok(Math.hypot(shot.position.x-x,shot.position.z-z)<.1);
 assert.equal(mesh.count,dc.powered.length);
 assert.ok(holo.scale.x<.01);
 mission.update(1);
 assert.ok(holo.visible&&holo.scale.x>.45&&holo.scale.x<.55);
 assert.equal(finished,0);
 mission.update(1.01);assert.equal(releases,1);assert.equal(finished,1);
 assert.equal(holo.scale.x,1);assert.equal(mesh.count,dc.powered.length);
 assert.deepEqual(playerCamera.position.toArray(),[1,6.27,2]);
 mission.update(1);assert.equal(finished,1);
 mission.reset();start();mission.reset();assert.equal(releases,2);assert.equal(finished,1);assert.equal(mission.row.current,0);
 assert.equal(mesh.count,0);assert.equal(holo.visible,false);
 still=true;start();assert.equal(guided,2);assert.equal(finished,2);
 assert.equal(mesh.count,dc.powered.length);assert.equal(holo.scale.x,1);assert.equal(holo.visible,true);
});
