import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFile, readdir } from 'node:fs/promises';
import * as THREE from '../vendor/three.module.min.js';
import { areas } from '../game.js';
import { createInteractions, nearestInteraction } from '../core/interactions.js';
import { createLevelProgress } from '../core/level-progress.js';
import { PLAYER_RADIUS, walkElevation } from '../core/movement.js';
import { createPlayer, EYE_HEIGHT } from '../core/player.js';
import { FRONT, BACK, SIDE, STAIR_Z, UPSTAIRS, ENTRY_X, YARD, FRONT_GARDEN_EDGE, outsideFrontGarden } from '../areas/wooden-house/layout.js';
import { areaURL, createWorldManager, resolveArea } from '../core/world-manager.js';

const house = 'wooden-house';
const labels = {
  mother: 'Greet Mom', dishes: 'Wash dishes', table: 'Set the dining table',
  father: 'Whistle with Dad', 'water-flowers': 'Water the Flowers', painting: 'Straighten painting', tv: 'Turn off TV',
  wake: 'Gently wake the boy', bed: 'Make bed', toys: 'Put away toys', girl: 'Play dolls with the girl',
};
function missionProgress(completed = []) {
  return Object.entries(labels).map(([id, title]) => ({
    id, title, current: Number(completed.includes(id)), total: 1, complete: completed.includes(id),
  }));
}

const success = missionProgress(Object.keys(labels));

function fixture(saved = []) {
  let data = JSON.stringify(saved);
  const writes = [];
  const getStorage = () => ({
    getItem: () => data,
    setItem(key, value) {
      writes.push([key, value]);
      data = value;
    },
  });
  const progress = createLevelProgress(areas, getStorage);
  const completions = [];
  const cues = [];
  const notifications = [];
  const camera = new THREE.PerspectiveCamera();
  let reduced = false;
  const worlds = createWorldManager(THREE, {
    areas, camera, playerRadius: PLAYER_RADIUS,
    services: {
      reducedMotion: () => reduced,
      playCue: notes => cues.push(notes),
      notify: message => notifications.push(message),
      isLevelComplete: progress.has,
      completeLevel(id) {
        completions.push(id);
        progress.complete(id);
      },
    },
  });
  return { worlds, camera, completions, cues, notifications, progress, getStorage, writes, reduceMotion() { reduced = true; } };
}

function missions(area) {
  return Object.fromEntries(area.interactions.filter(item => item.id).map(item => [item.id, item]));
}

const familySpots = {
  mother: [4.44, EYE_HEIGHT, -2.02],
  father: [-4.58, EYE_HEIGHT, -2.70],
  wake: [-6.52, UPSTAIRS + EYE_HEIGHT, -2.12],
  girl: [2.06, UPSTAIRS + EYE_HEIGHT, -2.15],
};

function approachFamily(worlds, id) {
  worlds.update(.02, new THREE.Vector3(...familySpots[id]));
}

function models(scene) {
  const named = name => scene.getObjectByName(name);
  return {
    pillows: [named('Pillow 1'), named('Pillow 2')],
    quilt: named('Quilt'),
    folds: named('Bunched quilt'),
    plates: [named('Plate 1'), named('Plate 2'), named('Plate 3')],
    stains: ['Plate 1', 'Plate 2', 'Plate 3', 'Cup 1', 'Cup 2'].map(name => named('Stain on ' + name)),
    water: named('Running water'),
    painting: named('Landscape painting'),
    program: named('TV program'),
    screen: named('Dark TV screen'),
    toys: ['Toy block 1', 'Toy block 2', 'Toy block 3', 'Toy block 4', 'Toy car', 'Teddy bear'].map(named),
    lid: named('Toy box lid'),
    stars: named('Cleaning celebration'),
  };
}

const near = (a, b) => Math.abs(a - b) < 1e-6;

const tidy = {
  bed: model => model.pillows.every(pillow => near(pillow.position.z, -0.92) && pillow.rotation.y === 0) &&
    model.quilt.position.x === 0 && model.quilt.scale.x === 1 && !model.folds.visible,
  dishes: model => model.stains.every(stain => !stain.visible) && !model.water.visible &&
    model.plates.every(plate => plate.rotation.z === Math.PI / 2 && near(plate.position.z, -0.09)),
  painting: model => model.painting.rotation.z === 0,
  tv: model => !model.program.visible && model.screen.visible && model.screen.material.opacity === 1,
  toys: model => model.toys.every(toy => !toy.visible) && model.lid.rotation.x === 0,
};

test('the house opens by URL and the Garden cabin keeps its porch activities', async t => {
  const direct = new URL('https://example.test/Kids-World/index.html?area=wooden-house');
  assert.equal(resolveArea(direct, areas, 'garden', 'snow'), house);
  assert.equal(resolveArea(new URL('./', direct), areas, 'garden', house), house);
  assert.equal(areaURL(direct, 'garden').search, '?area=garden');

  const { worlds, camera, completions } = fixture();
  t.after(worlds.unload);
  const player = createPlayer(THREE, camera);
  const { area: garden, scene } = await worlds.load('garden');
  assert.ok(scene.getObjectByName('Cabin flower window'));
  garden.interactions.find(item => item.label === 'Pick up basket' && item.active).act();
  for (const label of ['Sit on bench', 'Place basket']) {
    const item = garden.interactions.find(item => item.label === label);
    const position = { x: item.x, y: 2.7, z: item.z + 0.54 };
    assert.equal(nearestInteraction(garden.interactions, position), item);
  }
  const { area, definition } = await worlds.load(resolveArea(direct, areas, 'garden'));
  player.reset(definition.spawn, area);
  assert.deepEqual(camera.position.toArray(), [definition.spawn.x, 1.68, definition.spawn.z]);
  assert.deepEqual(area.missionStatus.missions, missionProgress());
  assert.deepEqual(completions, []);
});

test('the player starts inside and takes the front staircase to the decorated upper hall', async t => {
  const { worlds, camera } = fixture();
  t.after(worlds.unload);
  const visit = await worlds.load(house);
  const { area, definition, scene } = visit;
  const player = createPlayer(THREE, camera);
  player.reset({ ...definition.spawn, yaw: 0 }, area);
  const tasks = missions(area);
  assert.ok(camera.position.z < FRONT - 1);
  assert.equal(tasks.door, undefined);
  assert.equal(walkElevation(area, camera.position, 0, FRONT, 0, true), null);
  assert.equal(scene.getObjectByName('Wooden House front door'),undefined);
  const door=scene.getObjectByName('Wooden House garden door');
  assert.equal(door.position.y,0);
  assert.equal(area.getGroundHeight(3.3, FRONT - .21, 0), area.getGroundHeight(3.3, STAIR_Z, 0));
  for (const name of ['Wooden House garden door', 'Parents’ room decorative door', 'Toilet open door', 'Upstairs toilet',
    'Toilet WC', 'Toilet wash basin', 'Upstairs linen console', 'Upstairs reading bench']) {
    assert.ok(scene.getObjectByName(name), name);
  }
  assert.equal(scene.getObjectByName('Study decorative door'),undefined);
  assert.equal(scene.getObjectByName('Toilet decorative door'),undefined);
  const direction = new THREE.Vector2();
  function walk(x, z) {
    for (let frame = 0; frame < 300; frame++) {
      direction.set(x - camera.position.x, z - camera.position.z);
      if (direction.length() < .105) break;
      player.move(.025, direction.clampLength(0, 1), visit);
    }
    assert.ok(Math.hypot(x - camera.position.x, z - camera.position.z) < .105,
      `cannot reach ${x},${z} from ${camera.position.toArray()}`);
    player.stop();
  }
  walk(7.2, STAIR_Z);
  walk(-.45, STAIR_Z);
  assert.ok(near(camera.position.y, UPSTAIRS + EYE_HEIGHT));
  walk(-.45, 1.2);
  walk(2.06, 1.2);
  walk(2.06, -2.15);
  assert.ok(!tasks.dishes.reachable(new THREE.Vector3(tasks.dishes.x, camera.position.y, tasks.dishes.z)));
  walk(2.06, 1.2);
  walk(6.9,1.2);
  walk(7.1,.1);
  walk(7.35,-1.2);
  walk(7.35,-2.6);
  walk(7.35,-1.2);
  walk(7.1,.1);
  walk(6.9,1.2);
  walk(-6.55, 1.2);
  walk(-6.55, -2.07);
  assert.ok(!tasks.bed.active && !tasks.toys.reachable({ x: tasks.toys.x, y: EYE_HEIGHT, z: tasks.toys.z }));
  walk(-6.55, 2.7);
  walk(-.45, 2.7);
  walk(-.45, STAIR_Z);
  walk(7.2, STAIR_Z);
  assert.ok(near(camera.position.y, EYE_HEIGHT));
  walk(definition.spawn.x, definition.spawn.z);
});

test('family missions count one approach while Mom, Dad and the girl react again on return', async t => {
  const { worlds, cues } = fixture();
  t.after(worlds.unload);
  const { area } = await worlds.load(house);
  const tasks = missions(area);
  const done = id => area.missionStatus.missions.find(mission => mission.id === id).complete;
  for (const [id, [x, y, z]] of Object.entries(familySpots)) {
    assert.equal(tasks[id], undefined);
    worlds.update(.02, new THREE.Vector3(x, y > 3 ? EYE_HEIGHT : UPSTAIRS + EYE_HEIGHT, z));
    worlds.update(2);
    assert.equal(done(id), false);
    worlds.reset();
    const count = cues.length;
    approachFamily(worlds, id);
    assert.equal(cues.length, count + 1);
    assert.equal(done(id), false);
    worlds.update(1.7, new THREE.Vector3(x, y, z));
    assert.equal(done(id), true);
    approachFamily(worlds, id);
    assert.equal(cues.length, count + 1);
    worlds.update(.02, new THREE.Vector3(6.84, EYE_HEIGHT, 2.28));
    approachFamily(worlds, id);
    assert.equal(cues.length, count + (id==='wake' ? 1 : 2));
    worlds.update(1.7, new THREE.Vector3(x, y, z));
    assert.deepEqual(area.missionStatus.missions, missionProgress([id]));
    if (id === 'wake') assert.equal(tasks.bed.active, true);
    worlds.reset();
  }
});

test('Mom turns toward the player and shows hearts on each greeting',async t=>{
  const {worlds}=fixture();t.after(worlds.unload);
  const {scene,area}=await worlds.load(house);
  const mom=scene.getObjectByName('Mother cooking');
  const hearts=scene.getObjectByName('Mom greeting hearts');
  assert.equal(hearts.visible,false);
  approachFamily(worlds,'mother');
  for(let i=0;i<42;i++)worlds.update(1/60,new THREE.Vector3(...familySpots.mother));
  assert.ok(Math.abs(Math.atan2(Math.sin(mom.rotation.y),Math.cos(mom.rotation.y)))<.05);
  assert.ok(hearts.visible);
  assert.ok(hearts.children.length>=3);
  assert.equal(mom.getObjectByName('Cooking spoon').visible,false);
  worlds.update(1.5,new THREE.Vector3(...familySpots.mother));
  assert.ok(area.missionStatus.missions.find(m=>m.id==='mother').complete);
  worlds.update(.02,new THREE.Vector3(6.84,EYE_HEIGHT,2.28));
  approachFamily(worlds,'mother');
  assert.ok(hearts.visible);
  worlds.reset();
  assert.equal(hearts.visible,false);
});

test('Dad whistles with both hands near his mouth and player claps in first person',async t=>{
  const {worlds}=fixture();t.after(worlds.unload);
  const {scene,viewmodel}=await worlds.load(house);
  const dad=scene.getObjectByName('Father playing with the bird');
  const mouth=dad.getObjectByName('mouth');
  const hands=viewmodel.getObjectByName('Player clapping hands');
  assert.equal(hands.visible,false);
  approachFamily(worlds,'father');
  worlds.update(.34,new THREE.Vector3(...familySpots.father));
  assert.ok(hands.visible);
  const p=mouth.getWorldPosition(new THREE.Vector3());
  const wrists=[];dad.traverse(o=>{if(o.userData.humanoidJointId?.endsWith('Wrist'))wrists.push(o);});
  assert.equal(wrists.length,2);
  for(const wrist of wrists)assert.ok(wrist.getWorldPosition(new THREE.Vector3()).distanceTo(p)<.17);
  const first=hands.children[0].position.x;
  worlds.update(.10);
  assert.notEqual(hands.children[0].position.x,first);
  worlds.update(1.3);
  assert.equal(hands.visible,false);
  worlds.reset();
  assert.equal(hands.visible,false);
});

test('each mission makes its actual furniture tidy exactly once and only after the animation', async () => {
  const { worlds, completions, cues } = fixture();
  const { area, scene } = await worlds.load(house);
  const tasks = missions(area);
  const model = models(scene);
  assert.deepEqual(Object.fromEntries(Object.values(tasks).map(task => [task.id, task.label])),
    Object.fromEntries(Object.entries(labels).filter(([id]) => !familySpots[id])));
  for (const [id, isTidy] of Object.entries(tidy)) {
    const task = tasks[id];
    worlds.reset();
    if (id === 'bed') { approachFamily(worlds, 'wake'); worlds.update(1.2); }
    const before = id === 'bed' ? ['wake'] : [];
    assert.deepEqual(area.missionStatus.missions, missionProgress(before));
    for (const [key, isTidy] of Object.entries(tidy)) {
      assert.equal(isTidy(model), false, key);
      assert.equal(tasks[key].active, key !== 'bed' || id === 'bed');
    }
    const initialCues = cues.length;
    task.act();
    task.act();
    assert.equal(task.active, false);
    assert.deepEqual(area.missionStatus.missions, missionProgress(before));
    if (id === 'dishes') assert.ok(model.water.visible);
    worlds.update(0.2);
    assert.deepEqual(area.missionStatus.missions, missionProgress(before));
    assert.equal(isTidy(model), false);
    worlds.update(1.2);
    task.act();
    worlds.update(2);
    assert.deepEqual(area.missionStatus.missions, missionProgress([...before, id]));
    assert.equal(isTidy(model), true, id);
    assert.equal(cues.length, initialCues + 1);
    for (const other of Object.keys(tidy).filter(key => key !== id)) {
      assert.equal(tidy[other](model), false);
    }
  }
  assert.deepEqual(completions, []);
  worlds.unload();
});

test('every mission works from different positions outside its clearance while facing the object', async () => {
  const { worlds, camera } = fixture();
  const { area, scene } = await worlds.load(house);
  const tasks = missions(area);
  const button = Object.assign(new EventTarget(), { style: { setProperty() {} } });
  const prompts = createInteractions(THREE, {
    button, glyph: {}, label: {}, camera, playing: () => true, touchMode: () => false,
    runAction: item => item.act(),
  });
  const positions = {
    bed: { close: [-3.12, -3.72], approaches: [[-6.50, -2.67], [-5.9, -2.4]], floor: UPSTAIRS },
    dishes: { close: [2.24, -3.46], approaches: [[1.05, -2.8], [3.65, -2.2]], floor: 0 },
    painting: { close: [-7.87, -.90], approaches: [[-6.65, -1.38], [-5.95, -.32]], floor: 0 },
    tv: { close: [-7.33, 1.14], approaches: [[-6.58, .14], [-6.6, 3.1]], floor: 0 },
    toys: { close: [-2.64, -2.17], approaches: [[-2.52, -3.65], [-3.85, -3.57]], floor: UPSTAIRS },
  };
  approachFamily(worlds, 'wake');
  worlds.update(1.2);
  for (const [id, { close: [closeX, closeZ], approaches, floor }] of Object.entries(positions)) {
    const task = tasks[id];
    const outline = scene.getObjectByName(task.label + ' clearance');
    if (id !== 'toys') assert.ok(outline.visible);
    const [x, z] = approaches[0];
    prompts.setItems([task]);
    assert.equal(walkElevation(area, { x, z }, closeX, closeZ, floor, true), null, task.label);
    assert.equal(walkElevation(area, { x, z }, closeX, closeZ, floor + 1.1, false), null, task.label);
    assert.equal(nearestInteraction([task], { x: closeX, y: floor + EYE_HEIGHT, z: closeZ }), null, task.label);
    camera.position.set(x, floor + EYE_HEIGHT, z);
    camera.lookAt(2 * x - task.x, camera.position.y, 2 * z - task.z);
    camera.updateMatrixWorld();
    prompts.update();
    assert.ok(button.hidden, task.label);
    prompts.interact();
    assert.ok(task.active);
    for (const [px, pz] of approaches) {
      camera.position.set(px, floor + EYE_HEIGHT, pz);
      camera.lookAt(task.x, task.anchorY, task.z);
      camera.updateMatrixWorld();
      prompts.update();
      assert.equal(button.hidden, false, task.label);
    }
    prompts.interact();
    if (outline) assert.ok(outline.visible, task.label);
    assert.ok(!task.active);
    assert.equal(walkElevation(area, { x, z }, closeX, closeZ, floor, true), null);
    worlds.update(1.3);
    if (outline) assert.equal(outline.visible, false, task.label);
    assert.notEqual(walkElevation(area, { x, z }, closeX, closeZ, floor, true), null, task.label);
  }
  worlds.reset();
  for (const [id, { close: [x, z], floor }] of Object.entries(positions)) {
    assert.ok(area.blocksGround(x, z, PLAYER_RADIUS, floor));
    if (id !== 'toys') assert.ok(scene.getObjectByName(tasks[id].label + ' clearance').visible);
  }
  worlds.unload();
});

test('all eleven tasks show one hint and can be completed in different orders', async () => {
  const { worlds, getStorage, writes, completions, progress, cues, notifications } = fixture(['garden@3', `snow@${areas.snow.completionRevision}`]);
  for (const order of [
    Object.keys(labels),
    ['toys', 'painting', 'tv', 'wake', 'bed', 'dishes', 'girl', 'table', 'water-flowers', 'father', 'mother'],
  ]) {
    const { area, scene } = worlds.active ?? await worlds.load(house);
    const tasks = missions(area);
    const model = models(scene);
    assert.deepEqual(area.missionStatus.missions, missionProgress());
    assert.ok(!model.stars.visible);
    assert.match(area.missionStatus.hint, /Mom at the stove/);
    order.forEach((id, i) => {
      assert.ok(area.missionStatus.hint);
      const before = cues.length;
      if (familySpots[id]) approachFamily(worlds, id);
      else tasks[id].act();
      worlds.update(1.6);
      assert.ok(cues.length > before, id);
      assert.deepEqual(area.missionStatus.missions, missionProgress(order.slice(0, i + 1)));
    });
    for (const [id, task] of Object.entries(tasks)) {
      if (tidy[id]) assert.ok(tidy[id](model), id);
      assert.equal(task.active, id==='water-flowers');
      if(id!=='water-flowers')task.act();
    }
    assert.ok(model.stars.visible);
    worlds.update(2);
    assert.equal(model.stars.visible, false);
    assert.deepEqual(area.missionStatus.missions, success);
    assert.equal(area.missionStatus.hint, '');
    assert.ok(progress.has(house));
    worlds.update(.02, new THREE.Vector3(6.84, EYE_HEIGHT, 2.28));
    approachFamily(worlds, 'mother');
    worlds.update(1.6);
    assert.deepEqual(area.missionStatus.missions, success);
    assert.ok(!model.stars.visible);
    const reopened = createLevelProgress(areas, getStorage);
    assert.ok(reopened.has(house));
    assert.ok(reopened.has('garden') && reopened.has('snow'));
    worlds.reset();
    assert.deepEqual(area.missionStatus.missions, missionProgress());
    assert.ok(Object.values(tidy).every(isTidy => !isTidy(model)));
  }
  assert.deepEqual(completions, [house, house]);
  assert.deepEqual(notifications, Array(2).fill('Great job helping the whole family!'));
  assert.equal(writes.length, 1);
  assert.equal(cues.length, 26);
  await worlds.load('garden');
  const revisit = await worlds.load(house);
  assert.deepEqual(revisit.area.missionStatus.missions, missionProgress());
  assert.ok(Object.values(missions(revisit.area)).every(task => task.active === (task.id !== 'bed')));
  worlds.unload();
});

test('unload cancels running missions and releases their resources', async () => {
  const { worlds, completions, cues } = fixture();
  const first = await worlds.load(house);
  const model = models(first.scene);
  const tasks = missions(first.area);
  let disposed = false;
  model.screen.material.addEventListener('dispose', () => { disposed = true; });
  tasks.dishes.act();
  tasks.tv.act();
  worlds.update(0.3);
  assert.ok(model.water.visible);
  assert.ok(model.screen.visible);
  worlds.reset();
  assert.equal(model.water.visible, false);
  assert.equal(model.screen.visible, false);
  assert.deepEqual(first.area.missionStatus.missions, missionProgress());
  tasks.dishes.act();
  tasks.tv.act();
  await worlds.load('garden');
  assert.ok(first.lifetime.signal.aborted);
  assert.equal(first.scene.children.length, 0);
  assert.ok(disposed);
  assert.equal(model.water.visible, false);
  assert.equal(model.screen.visible, false);
  tasks.dishes.act();
  first.area.update(2);
  assert.equal(cues.length, 4);
  assert.deepEqual(completions, []);
  const next = await worlds.load(house);
  assert.deepEqual(next.area.missionStatus.missions, missionProgress());
  worlds.unload();
});

test('reduced motion keeps the TV still and applies tidy poses without animated effects', async () => {
  const { worlds, reduceMotion, completions } = fixture();
  reduceMotion();
  const { area, scene } = await worlds.load(house);
  const model = models(scene);
  const cloud = model.program.children[3];
  const cloudPosition = cloud.position.clone();
  worlds.update(1);
  assert.ok(cloud.position.equals(cloudPosition));
  for (const id of Object.keys(familySpots)) approachFamily(worlds, id);
  for (const task of Object.values(missions(area))) task.act();
  assert.ok(Object.values(tidy).every(isTidy => isTidy(model)));
  assert.deepEqual(area.missionStatus.missions, success);
  assert.deepEqual(completions, [house]);
  const star = model.stars.children[0];
  const starPosition = star.position.clone();
  worlds.update(0.5);
  assert.ok(star.position.equals(starPosition));
  worlds.update(2);
  assert.equal(model.stars.visible, false);
  worlds.unload();
});

test('the offline release includes every Wooden House runtime module', async () => {
  const version = JSON.parse(await readFile(new URL('../version.json', import.meta.url)));
  const files = await readdir(new URL('../areas/wooden-house/', import.meta.url));
  const included = new Set(version.files.map(file => file.path));
  assert.ok(files.length >= 4);
  for (const file of files) assert.ok(included.has('./areas/wooden-house/' + file), file);
});


test('Wooden House family uses canonical humanoids with fitted props and local poses',async t=>{
  const {worlds}=fixture();t.after(worlds.unload);
  const {scene}=await worlds.load(house);
  const actors=['Mother cooking','Father playing with the bird','Boy sleeping in the blue bedroom','Girl playing with dolls'].map(name=>scene.getObjectByName(name));
  for(const actor of actors){
    assert.equal(actor.userData.humanoidRigVersion,1,actor.name);
    const joints=new Map();
    actor.traverse(o=>{if(o.userData.humanoidJointId)joints.set(o.userData.humanoidJointId,o);});
    assert.equal(joints.size,18);
    assert.equal(joints.get('head').parent,joints.get('neck'));
    for(const side of ['left','right']){
      assert.equal(joints.get(side+'Elbow').parent,joints.get(side+'Shoulder'));
      assert.equal(joints.get(side+'Wrist').parent,joints.get(side+'Elbow'));
      assert.equal(joints.get(side+'Knee').parent,joints.get(side+'Hip'));
      assert.equal(joints.get(side+'Ankle').parent,joints.get(side+'Knee'));
    }
  }
  const [mother,dad,boy,girl]=actors;
  assert.equal(mother.getObjectByName('Stirring hand').parent.userData.humanoidJointId,'leftWrist');
  assert.ok(mother.getObjectByName('Mother fitted apron'));
  assert.equal(boy.rotation.x,-Math.PI/2);
  const girlBounds=new THREE.Box3().setFromObject(girl);
  assert.ok(Math.abs(girlBounds.min.y-UPSTAIRS)<.025,'seated child stays near the rug');
  approachFamily(worlds,'wake');worlds.update(1.3);
  assert.ok(Math.abs(boy.rotation.x)<1e-6);
  assert.ok(Math.abs(boy.position.y-UPSTAIRS)<1e-6);
  worlds.reset();
  assert.equal(boy.rotation.x,-Math.PI/2);
  assert.equal(boy.position.y,UPSTAIRS+.87);
});


test('waking the boy remains automatic and the bird is not a separate mission',async t=>{
  const {worlds,cues}=fixture();t.after(worlds.unload);
  const {area}=await worlds.load(house);
  assert.equal(missions(area).bird,undefined);
  assert.equal(area.missionStatus.missions.some(m=>m.id==='bird'),false);
  assert.equal(missions(area).wake,undefined);
  const [x,,z]=familySpots.wake;
  worlds.update(.02,new THREE.Vector3(x,EYE_HEIGHT,z));worlds.update(1.5);
  assert.equal(cues.length,0);
  approachFamily(worlds,'wake');worlds.update(1.5);
  assert.deepEqual(area.missionStatus.missions,missionProgress(['wake']));
  assert.ok(missions(area).bed.active);
});

test('garden door opens on approach and closes away from the player; yard stays fenced',async t=>{
  const {worlds}=fixture();t.after(worlds.unload);
  const {area,scene,definition}=await worlds.load(house);
  const door=scene.getObjectByName('Wooden House garden door');
  const inside=new THREE.Vector3(ENTRY_X,EYE_HEIGHT,FRONT-1.2);
  assert.equal(door.rotation.y,0);
  assert.equal(walkElevation(area,inside,ENTRY_X,FRONT,0,true),null);
  worlds.update(.65,inside);
  assert.ok(door.rotation.y< -1.4);
  for(let z=FRONT-1;z<=FRONT+1;z+=.1)assert.equal(walkElevation(area,{x:ENTRY_X,z:z-.1},ENTRY_X,z,0,true),0);
  assert.ok(area.blocksGround(ENTRY_X,FRONT,PLAYER_RADIUS,UPSTAIRS));
  worlds.update(.65,new THREE.Vector3(ENTRY_X,EYE_HEIGHT,FRONT+4));
  assert.equal(door.rotation.y,0);
  for(const [x,z] of [[YARD.left,0],[YARD.right,0],[0,YARD.back],[0,YARD.front]])assert.ok(area.blocksGround(x,z,PLAYER_RADIUS,0));
  for(const x of [-SIDE-1,SIDE+1]){
    assert.ok(area.blocksGround(x,FRONT-1,PLAYER_RADIUS,0));
    assert.ok(area.blocksGround(x,FRONT+.30,PLAYER_RADIUS,0),'planter blocks the side passage');
    assert.equal(area.blocksGround(x,FRONT+2,PLAYER_RADIUS,0),false,'front garden remains playable');
  }
  assert.ok(area.blocksGround(0,BACK-1,PLAYER_RADIUS,0));
  assert.equal(area.blocksGround(0,0,PLAYER_RADIUS,0),false,'interior remains playable');
  assert.ok(definition.width>20&&definition.depth>18);
  worlds.reset();assert.equal(door.rotation.y,0);
});

test('flower watering is a manual garden mission and does not trigger on approach',async t=>{
  const {worlds,cues}=fixture();t.after(worlds.unload);
  const {area,scene}=await worlds.load(house);
  const water=missions(area)['water-flowers'];
  const position=new THREE.Vector3(water.x,EYE_HEIGHT,water.z-2.05);
  worlds.update(.02,position);worlds.update(1.3);
  assert.deepEqual(area.missionStatus.missions,missionProgress());
  assert.equal(cues.length,0);
  assert.ok(water.reachable(position));assert.equal(water.requiresView,false);
  assert.equal(nearestInteraction(area.interactions,position,()=>false),water);
  assert.equal(water.reachable(new THREE.Vector3(water.x,UPSTAIRS+EYE_HEIGHT,water.z)),false);
  assert.ok(water.x>0);
  const bed=scene.getObjectByName('Front garden flowerbed');
  assert.equal(bed.children.filter(o=>/^Garden flower \d+$/.test(o.name)).length,24);
  const drops=scene.getObjectByName('Flower watering droplets');
  water.act();worlds.update(.4);
  assert.ok(drops.visible);assert.equal(water.active,false);
  worlds.update(1);
  assert.ok(!drops.visible);
  assert.deepEqual(area.missionStatus.missions,missionProgress(['water-flowers']));
  assert.equal(water.active,true);
  water.act();worlds.update(.4);
  assert.ok(drops.visible);assert.equal(water.active,false);
  water.act();assert.equal(cues.length,2);
  worlds.update(1);
  assert.equal(water.active,true);assert.equal(drops.visible,false);
  assert.deepEqual(area.missionStatus.missions,missionProgress(['water-flowers']));
  worlds.reset();assert.equal(water.active,true);assert.equal(drops.visible,false);
});


test('the playable garden is restricted to the front of the house, including corner shortcuts',async t=>{
  const {worlds}=fixture();t.after(worlds.unload);
  const {area}=await worlds.load(house);
  for(const side of [-1,1]){
    for(const x of [SIDE+.05,10,13.4])for(const z of [BACK+.2,0,FRONT,FRONT_GARDEN_EDGE]){
      assert.equal(outsideFrontGarden(side*x,z,PLAYER_RADIUS),true);
      for(const feet of [0,1,UPSTAIRS])assert.ok(area.blocksGround(side*x,z,PLAYER_RADIUS,feet));
    }
    assert.equal(outsideFrontGarden(side*11,10,PLAYER_RADIUS),false);
  }
  assert.equal(outsideFrontGarden(0,BACK-.1,PLAYER_RADIUS),true);
  assert.equal(outsideFrontGarden(0,0,PLAYER_RADIUS),false);
  assert.equal(outsideFrontGarden(ENTRY_X,FRONT,PLAYER_RADIUS),false);
  assert.equal(outsideFrontGarden(1.1,9,PLAYER_RADIUS),false);
});

test('household extras toggle, replay, stay on their floor and reset without adding missions',async t=>{
  const {worlds,cues}=fixture();t.after(worlds.unload);
  const {area,scene}=await worlds.load(house);
  const get=label=>area.interactions.find(item=>item.label===label);
  const lamp=get('Turn off lamp'),fridge=get('Open fridge'),wardrobe=get('Open wardrobe'),piano=get('Play piano');
  assert.ok(lamp&&fridge&&wardrobe&&piano);
  assert.deepEqual(area.missionStatus.missions,missionProgress());
  assert.equal(lamp.reachable({x:-7,y:UPSTAIRS+EYE_HEIGHT,z:3.55}),false);
  const light=scene.getObjectByName('Living room floor lamp').children.find(o=>o.isPointLight);
  assert.ok(light.intensity>0);lamp.act();assert.equal(light.intensity,0);lamp.act();assert.ok(light.intensity>0);
  const hinge=scene.getObjectByName('Fridge door pivot');
  const panel=scene.getObjectByName('Wardrobe left panel');
  const water=scene.getObjectByName('Shower running water');
  assert.equal(hinge.rotation.y,0);fridge.act();
  worlds.update(.2,new THREE.Vector3(-.18,EYE_HEIGHT,-2.4));
  assert.ok(hinge.rotation.y>0);
  wardrobe.act();worlds.update(.2,new THREE.Vector3(1.7,UPSTAIRS+EYE_HEIGHT,-1.63));
  assert.ok(panel.position.x>-.25);
  const n=cues.length;piano.act();assert.equal(cues.length,n+1);assert.equal(piano.active,false);
  for(let i=0;i<15;i++)worlds.update(.2,new THREE.Vector3(7,EYE_HEIGHT,-.68));
  assert.equal(piano.active,true);
  worlds.update(.1,new THREE.Vector3(7.8,UPSTAIRS+EYE_HEIGHT,-4.2));assert.equal(water.visible,true);
  worlds.update(.1,new THREE.Vector3(7.8,EYE_HEIGHT,-4.2));assert.equal(water.visible,false);
  area.reset();assert.equal(hinge.rotation.y,0);assert.equal(panel.position.x,-.25);assert.equal(water.visible,false);
  assert.deepEqual(area.missionStatus.missions,missionProgress());
});

test('tree house stairs are walkable, deck is protected and furnishings are decorative',async t=>{
  const {worlds}=fixture();t.after(worlds.unload);
  const {area,scene}=await worlds.load(house);
  const x=11.25;
  let z=6.95,feet=0;
  // Reach the stair from the house-side path, not just a synthetic spawn.
  let approachX=7.4;
  for(let i=1;i<=77;i++){
    const nextX=7.4+i*.05;
    assert.equal(walkElevation(area,{x:approachX,z},nextX,z,0,true),0,'clear approach at '+nextX);
    approachX=nextX;
  }
  assert.ok(Math.abs(approachX-x)<1e-6);
  for(let i=1;i<=69;i++){
    const nextZ=6.95+i*.1;
    const next=walkElevation(area,{x,z},x,nextZ,feet,true);
    assert.notEqual(next,null,'climb at '+nextZ);
    z=nextZ;feet=next;
  }
  assert.ok(Math.abs(feet-2.25)<1e-6);
  assert.ok(area.blocksGround(9.65,13.2,PLAYER_RADIUS,feet));
  assert.ok(area.blocksGround(x,14.45,PLAYER_RADIUS,feet));
  const telescope=area.interactions.find(item=>item.label==='Look through telescope');
  const bench=area.interactions.find(item=>item.label==='Sit in tree house');
  assert.equal(telescope,undefined);
  assert.equal(bench,undefined);
  assert.ok(area.blocksGround(12.32,13.42,PLAYER_RADIUS,feet),'decorative telescope remains solid');
  assert.ok(area.blocksGround(10.16,11.66,PLAYER_RADIUS,feet),'decorative bench remains solid');
  const flag=scene.getObjectByName('Tree house fluttering flag');
  assert.ok(flag);
  assert.equal(flag.position.y,feet,'pole starts at deck floor');
  const pole=flag.getObjectByName('Tree house flag pole');
  const base=flag.getObjectByName('Tree house flag pole base');
  assert.ok(pole&&base,'pole and base must be children of the balcony flag group');
  assert.equal(pole.parent,flag);
  assert.equal(base.parent,flag);
  const poleWorld=pole.getWorldPosition(new THREE.Vector3());
  assert.ok(Math.abs(poleWorld.x-9.65)<1e-6&&Math.abs(poleWorld.z-14.45)<1e-6);
  assert.ok(Math.abs(poleWorld.y-(feet+1.12))<1e-6);
  const cloth=flag.getObjectByName('Tree house continuous flag cloth');
  assert.ok(cloth);
  const vertices=cloth.geometry.attributes.position;
  const pinned=Array.from({length:5},(_,row)=>vertices.getZ(row*17));
  const tip=vertices.getZ(16);
  worlds.update(.3,new THREE.Vector3(x,feet+EYE_HEIGHT,z));
  assert.deepEqual(Array.from({length:5},(_,row)=>vertices.getZ(row*17)),pinned,'flag edge stays attached');
  assert.notEqual(vertices.getZ(16),tip,'free edge flutters');
  assert.deepEqual(area.missionStatus.missions,missionProgress());
  for(let i=68;i>=0;i--){
    const nextZ=6.95+i*.1;
    const next=walkElevation(area,{x,z},x,nextZ,feet,true);
    assert.notEqual(next,null,'descend at '+nextZ);z=nextZ;feet=next;
  }
  assert.ok(Math.abs(feet)<1e-6);
});

test('garden puppy follows on approach, stays outside, walks home and can follow again',async t=>{
  const {worlds}=fixture();t.after(worlds.unload);
  const {area,scene}=await worlds.load(house);
  const dog=scene.getObjectByName('Garden puppy');
  assert.ok(dog);
  assert.equal(dog.userData.behavior,'home');
  assert.equal(dog.position.x,1.25);
  assert.equal(dog.position.z,13.45);
  const near=new THREE.Vector3(1.25,EYE_HEIGHT,11.45);
  const far=new THREE.Vector3(-1.0,EYE_HEIGHT,8.1);
  for(let i=0;i<30;i++)worlds.update(.1,near);
  assert.equal(dog.userData.behavior,'following');
  for(let i=0;i<100;i++)worlds.update(.1,far);
  assert.equal(dog.userData.behavior,'following');
  assert.ok(Math.hypot(dog.position.x-far.x,dog.position.z-far.z)<2.2);
  const indoor=new THREE.Vector3(ENTRY_X,EYE_HEIGHT,FRONT-.5);
  worlds.update(.1,indoor);
  assert.equal(dog.userData.behavior,'returning');
  for(let i=0;i<150;i++){
    worlds.update(.1,indoor);
    assert.ok(dog.position.z>FRONT&&Math.abs(dog.position.x)<YARD.right);
  }
  assert.equal(dog.userData.behavior,'home');
  assert.equal(dog.position.z,13.45);
  worlds.update(.1,near);
  assert.equal(dog.userData.behavior,'leaving');
  area.reset();
  assert.equal(dog.userData.behavior,'home');
  assert.deepEqual(area.missionStatus.missions,missionProgress());
});

test('outdoor sky, sun and clouds animate without affecting missions or reduced motion',async t=>{
  const {worlds,reduceMotion}=fixture();t.after(worlds.unload);
  const {area,scene}=await worlds.load(house);
  const cloud=scene.getObjectByName('Neighborhood floating cloud 1');
  const sun=scene.getObjectByName('Neighborhood sun');
  const sky=scene.getObjectByName('Neighborhood gradient sky');
  const bird=scene.getObjectByName('Neighborhood flying bird 1');
  assert.ok(cloud?.isInstancedMesh&&sun&&sky&&bird);
  const start=cloud.position.clone(),birdStart=bird.position.clone();
  const outdoor=new THREE.Vector3(-2,EYE_HEIGHT,9);
  worlds.update(.1,outdoor);
  assert.ok(!cloud.position.equals(start));
  assert.ok(!bird.position.equals(birdStart));
  const moved=cloud.position.clone();
  worlds.update(.1,new THREE.Vector3(0,EYE_HEIGHT,0));
  assert.ok(cloud.position.equals(moved),'pause outdoor decoration indoors');
  reduceMotion();worlds.update(.1,outdoor);
  assert.ok(cloud.position.equals(moved),'respect reduced motion');
  area.reset();assert.ok(cloud.position.equals(start));
  assert.deepEqual(area.missionStatus.missions,missionProgress());
});

test('aligned recessed planters, outdoor shadows and passing traffic remain decorative',async t=>{
  const {worlds,reduceMotion}=fixture();t.after(worlds.unload);
  const {area,scene}=await worlds.load(house);
  const pots=area.obstacles.filter(o=>Math.abs(o.height-1.57)<1e-6&&o.right-o.left>5&&o.back-o.front>.89);
  assert.equal(pots.length,2);
  for(const p of pots)assert.ok(Math.abs((p.front+p.back)/2-(FRONT-.72))<1e-6);
  assert.ok(area.blocksGround(11,FRONT+.30,PLAYER_RADIUS,0),'side boundary remains blocked');
  const car=scene.getObjectByName('Neighborhood passing car 1');
  const car2=scene.getObjectByName('Neighborhood passing car 2');
  const shadow=scene.getObjectByName('Passing car contact shadow 1');
  const ground=scene.getObjectByName('Neighborhood projected ground shadows');
  assert.ok(car&&car2&&shadow&&ground?.material.map?.isDataTexture);
  const start=car.position.x, outdoor=new THREE.Vector3(0,EYE_HEIGHT,10);
  worlds.update(.1,outdoor);
  assert.ok(car.position.x>start);
  assert.equal(car.position.z,17.42);
  assert.equal(shadow.position.x,car.position.x);
  assert.ok(Math.abs(car.position.x-car2.position.x)>30);
  const moved=car.position.x;
  reduceMotion();worlds.update(.1,outdoor);
  assert.equal(car.position.x,moved);
  area.reset();assert.equal(car.position.x,start);
  assert.deepEqual(area.missionStatus.missions,missionProgress());
});

test('neighborhood sedan has solid framed glazing and residents have decorative routines',async t=>{
  const {worlds,reduceMotion}=fixture();t.after(worlds.unload);
  const {area,scene}=await worlds.load(house);
  const car=scene.getObjectByName('Neighborhood passing car 1');
  assert.ok(car.getObjectByName('Sedan cabin roof'));
  assert.ok(car.getObjectByName('Sedan windshield'));
  assert.ok(car.getObjectByName('Sedan rear window'));
  const names=['Neighbor reading newspaper','Neighbor watering flowers','Neighbor sweeping porch',
    'Neighbor chatting A','Neighbor chatting B','Neighbor walking on sidewalk'];
  const actors=names.map(n=>scene.getObjectByName(n));
  assert.ok(actors.every(a=>a?.userData.humanoidRigVersion&&a.position.z>YARD.front));
  const paper=scene.getObjectByName('Open newspaper'),broom=scene.getObjectByName('Neighbor broom');
  assert.ok(paper&&broom);
  const x=actors[5].position.x,angle=paper.rotation.x;
  const outside=new THREE.Vector3(0,EYE_HEIGHT,13);
  for(let i=0;i<10;i++)worlds.update(.1,outside);
  assert.notEqual(actors[5].position.x,x);
  assert.notEqual(paper.rotation.x,angle);
  const moved=actors[5].position.x;
  reduceMotion();worlds.update(.1,outside);
  assert.equal(actors[5].position.x,moved);
  area.reset();assert.equal(actors[5].position.x,x);
  assert.deepEqual(area.missionStatus.missions,missionProgress());
});

test('front garden gate remains closed at the end of the entrance path',async t=>{
  const {worlds}=fixture();t.after(worlds.unload);
  const {area}=await worlds.load(house);
  for(const x of [ENTRY_X-.8,ENTRY_X,ENTRY_X+.8]){
    assert.equal(area.blocksGround(x,YARD.front-1,PLAYER_RADIUS,0),false);
    assert.equal(area.blocksGround(x,YARD.front,PLAYER_RADIUS,0),true);
    assert.equal(area.blocksGround(x,YARD.front+.1,PLAYER_RADIUS,2),true);
  }
  assert.ok(!area.interactions.some(item=>/garden gate|sit in tree house/i.test(item.label??'')));
});
