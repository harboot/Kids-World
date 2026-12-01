import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { test } from 'node:test';
import * as THREE from '../vendor/three.module.min.js';
import { areas } from '../game.js';
import { BALCONY_HEIGHT, stairPoint } from '../areas/frozen-castle/staircase.js';
import { nearestInteraction } from '../core/interactions.js';
import { createLevelProgress } from '../core/level-progress.js';
import { PLAYER_RADIUS, walkElevation } from '../core/movement.js';
import { createPlayer } from '../core/player.js';
import { areaURL, createWorldManager, resolveArea } from '../core/world-manager.js';

const ID = 'frozen-castle';
const storageKey = 'kids-world-completed-levels';

async function fixture({ saved = [], still = false } = {}) {
  let stored = JSON.stringify(saved);
  const writes = [];
  const storage = {
    getItem: key => key === storageKey ? stored : null,
    setItem(key, value) { assert.equal(key, storageKey); stored = value; writes.push(value); },
  };
  const getStorage = () => storage;
  const progress = createLevelProgress(areas, getStorage);
  const recorded = [];
  const cues = [];
  const notifications = [];
  const camera = new THREE.PerspectiveCamera();
  const worlds = createWorldManager(THREE, {
    areas, camera, touch: true, playerRadius: PLAYER_RADIUS,
    services: {
      reducedMotion: () => still,
      isLevelComplete: progress.has,
      completeLevel(id) { recorded.push(id); progress.complete(id); },
      playCue(notes) { cues.push(notes); },
      notify(message) { notifications.push(message); },
    },
  });
  const visit = await worlds.load(ID);
  const { area, scene } = visit;
  const withLabel = label => area.interactions.filter(item => item.label === label);
  return {
    worlds, camera, visit, area, scene, getStorage, writes, progress, recorded, cues, notifications,
    crystals: withLabel('Activate crystal'),
    music: Array.from({ length: 5 }, (_, i) => scene.getObjectByName('Piano key ' + (i + 1))),
    stairs: withLabel('Build ice staircase')[0],
    throne: withLabel('Sit on Ice Throne')[0],
    banner: withLabel('Raise the Royal Banner')[0],
    bell: withLabel('Ring the Terrace Bell')[0],
  };
}

const completionNotice = 'Castle Magic Restored! Frozen Castle complete!';

function assertProgress(area, { crystals = 0, stairs = 0, melody = 0, throne = 0, banner = 0, bell = 0, stairsFinished = stairs === 1 } = {}) {
  assert.deepEqual(area.missionStatus.missions, [
    { id: 'crystals', title: 'Activate ice crystals', current: crystals, total: 2, complete: crystals === 2 },
    { id: 'stairs', title: 'Build the ice staircase', current: stairs, total: 1, complete: stairsFinished },
    { id: 'melody', title: 'Play the crystal melody', current: melody, total: 5, complete: melody === 5 },
    { id: 'throne', title: 'Sit on the Ice Throne', current: throne, total: 1, complete: throne === 1 },
    { id: 'banner', title: 'Raise the Royal Banner', current: banner, total: 1, complete: banner === 1 },
    { id: 'bell', title: 'Ring the Terrace Bell', current: bell, total: 1, complete: bell === 1 },
  ]);
}

function followPath(player, camera, visit, path) {
  const motion = new THREE.Vector2();
  for (const { x, z } of path) {
    let distance = Infinity;
    for (let step = 0; step < 250 && distance >= 0.19; step++) {
      motion.set(x - camera.position.x, z - camera.position.z);
      distance = motion.length();
      if (distance >= 0.19) player.move(0.04, motion.multiplyScalar(1 / 0.44).clampLength(0, 1), visit);
    }
    assert.ok(distance < 0.19, `could not approach ${x},${z}`);
  }
}

function stairsModels(scene) {
  return [1, 2, 3].map(i => scene.getObjectByName('Ice staircase section ' + i));
}

function stepOnPiano({ worlds }, key) {
  worlds.update(0.05, { ...key.position, y: 1.68 });
}

function finishMission(game, mission) {
  if (mission === 'crystals') game.crystals.forEach(item => item.act());
  if (mission === 'melody') [...game.music].reverse().forEach(key => stepOnPiano(game, key));
  if (mission === 'throne') game.throne.act({ sit() {} });
  if (mission === 'banner' || mission === 'bell') game[mission].act();
  if (mission === 'stairs') {
    game.stairs.act();
    game.worlds.update(6);
  }
}

test('the castle route uses the safe hall spawn before Snow Basin missions are complete', async t => {
  const { worlds, area, camera, progress } = await fixture();
  t.after(worlds.unload);
  const castle = areas[ID];
  assert.equal(castle.id, ID);
  assert.equal(castle.title, 'Frozen Castle');
  const url = areaURL(new URL('https://example.test/Kids-World/index.html?area=snow#explore'), ID);
  assert.equal(url.href, 'https://example.test/Kids-World/index.html?area=frozen-castle#explore');
  assert.equal(resolveArea(url, areas, 'garden', 'snow'), ID);

  const player = createPlayer(THREE, camera);
  player.reset(castle.spawn, area);
  assert.equal(walkElevation(area, castle.spawn, castle.spawn.x, castle.spawn.z, 0, true), 0);
  assert.ok(camera.getWorldDirection(new THREE.Vector3()).z < 0, 'player faces the hall');
  const formerExit = { x: 0, y: camera.position.y, z: castle.spawn.z + 0.4 };
  assert.equal(nearestInteraction(area.interactions, formerExit, () => false), null);
  assert.equal(progress.has('snow'), false);
  assertProgress(area);
});

test('all ground-level missions and the mountain lookout are reachable before building', async () => {
  const { worlds, area, visit, crystals, stairs, music, throne, bell } = await fixture();
  const start = { ...visit.definition.spawn, feet: 0 };
  const { width, depth } = visit.definition;
  const queue = [start];
  const key = (x, z) => `${x.toFixed(2)},${z.toFixed(2)}`;
  const visited = new Set([key(start.x, start.z)]);
  for (const cell of queue) {
    for (const [dx, dz] of [[0.25, 0], [-0.25, 0], [0, 0.25], [0, -0.25]]) {
      const x = cell.x + dx;
      const z = cell.z + dz;
      if (visited.has(key(x, z)) || Math.abs(x) >= width / 2 || Math.abs(z) >= depth / 2) continue;
      const feet = walkElevation(area, cell, x, z, cell.feet, true);
      if (feet === null) continue;
      visited.add(key(x, z));
      queue.push({ x, z, feet });
    }
  }
  for (const item of [...crystals, stairs, throne, bell]) {
    assert.ok(queue.some(cell => nearestInteraction(area.interactions, { ...cell, y: cell.feet + 1.68 }) === item),
      `standing approach for ${item.label} at ${item.x},${item.z}`);
  }
  for (const key of music) {
    assert.ok(queue.some(cell => Math.hypot(cell.x - key.position.x, cell.z - key.position.z) < 0.28 && cell.feet === 0),
      'each of the five keys must be reachable on foot');
  }
  assert.ok(queue.some(cell => Math.abs(cell.x) < 1 && cell.z < -9.4 && cell.feet === 1.6), 'the central staircase is walkable');
  assert.ok(queue.some(cell => Math.abs(cell.x + 9.95) < 0.8 && cell.z < -12), 'the north summit arch is reachable');
  assert.equal(walkElevation(area, { x: 5.7, z: 7.6 }, 5.7, 7.8, 0, true), null, 'pillar collision');
  assert.equal(walkElevation(area, { x: 11, z: -3.50 }, 11, -3.78, 0, true), null, 'fountain collision');
  worlds.unload();
});

test('turning the winter crest lights its wall ornaments and turns them off again', async t => {
  const { worlds, area, scene } = await fixture();
  t.after(worlds.unload);
  const crest = area.interactions.find(item => item.label === 'Turn crest to light the wall');
  const dial = scene.getObjectByName('Winter crest dial');
  const light = dial.children[1].material;
  assert.ok(scene.children.some(mesh => mesh.isInstancedMesh && mesh.material === light && mesh.count > 12));
  assert.equal(nearestInteraction(area.interactions, { x: 0, y: 1.68, z: 11.45 }, () => true), crest);
  assert.equal(nearestInteraction(area.interactions, { x: 0, y: BALCONY_HEIGHT + 1.68, z: 11.45 }, () => true), null);
  assert.equal(light.emissiveIntensity, 0);
  assert.equal(dial.rotation.z, 0);

  crest.act();
  worlds.update(0.31);
  assert.ok(light.emissiveIntensity > 0 && dial.rotation.z > 0 && dial.rotation.z < Math.PI / 2);
  worlds.update(0.31);
  assert.equal(dial.rotation.z, Math.PI / 2);
  assert.equal(crest.label, 'Turn crest to switch lights off');
  crest.act();
  worlds.update(0.62);
  assert.equal(light.emissiveIntensity, 0);
  assert.equal(dial.rotation.z, 0);
  crest.act();
  worlds.update(0.62);
  assert.equal(dial.rotation.z, Math.PI / 2);
  worlds.reset();
  assert.equal(light.emissiveIntensity, 0);
  assert.equal(dial.rotation.z, 0);
});

test('the expanded summit terrace loops around all four walls and connects through three arches', async () => {
  const { worlds, area, visit, camera } = await fixture();
  assert.equal(visit.definition.width, 40);
  assert.equal(visit.definition.depth, 60.8);
  assertProgress(area);
  const player = createPlayer(THREE, camera);
  player.reset(visit.definition.spawn, area);
  const circuit = [
    [15.6, 11.17], [15.6, 15.6], [-15.6, 15.6], [-15.6, -10.5], [-11.9, -10.5], [-15.6, -10.5],
    [-15.6, -15.6], [-9.95, -15.6], [-9.95, -11.2], [-9.95, -15.6], [15.6, -15.6], [15.6, 11.17], [0, 11.17],
  ];
  followPath(player, camera, visit, circuit.map(([x, z]) => ({ x, z })));
  assert.equal(camera.position.y, 1.68);
  assertProgress(area);
  worlds.unload();
});

test('the party terrace is walkable from the front corridor and contains movement along its curved rail', async t => {
  const { worlds, area, camera, visit } = await fixture();
  t.after(worlds.unload);
  const player = createPlayer(THREE, camera);
  player.reset({ x: 0.06, z: 17.16 }, area);
  followPath(player, camera, visit, [{ x: 0, z: 22.5 }, { x: 0, z: 26.7 }, { x: 0, z: 28.6 }]);
  assert.ok(camera.position.z > 28, 'player can reach the lookout beyond the stage');
  assert.equal(walkElevation(area, { x: 0, z: 28.9 }, 0, 29.4, 0, true), 0);
  assert.equal(walkElevation(area, { x: 0, z: 29.4 }, 0, 29.8, 0, true), null);
  assert.equal(walkElevation(area, { x: 0, z: 29.4 }, 0, 29.8, 1.31, false), null);
  assert.equal(walkElevation(area, { x: 10.9, z: 19.0 }, 10.9, 19.3, 0, true), null);
  assert.equal(walkElevation(area, { x: 3.55, z: 23.2 }, 3.55, 22.75, 0, true), null, 'banquet tables block walking');
});

test('the original railings contain walking and jumping outside the party terrace opening', async () => {
  const { worlds, area, scene } = await fixture();
  for (const [x, z] of [[1, 0], [-1, 0], [0, -1]]) {
    const from = { x: x * 18.85, z: z * 18.85 };
    assert.equal(walkElevation(area, from, x * 19.03, z * 19.03, 0, true), 0);
    assert.equal(walkElevation(area, from, x * 19.2, z * 19.2, 0, true), null);
    assert.equal(walkElevation(area, from, x * 19.2, z * 19.2, 1.31, false), null);
  }
  assert.equal(walkElevation(area, { x: 16, z: 0 }, 14.4, 0, 0, true), null, 'the east wall still blocks outside the arch');
  assert.equal(area.getGroundHeight(0, -17), 0, 'the raised throne floor ends at the north wall');
  const cliff = scene.getObjectByName('Frozen Castle summit cliff').geometry;
  cliff.computeBoundingBox();
  assert.ok(cliff.boundingBox.max.y < 0 && cliff.boundingBox.min.y < -60, 'the cliff drops below the terrace');
  worlds.unload();
});

test('only the two front terrace crystals activate and project light from their tips', async t => {
  const game = await fixture();
  const { worlds, area, scene, crystals, music, cues } = game;
  t.after(worlds.unload);
  assertProgress(area);
  assert.equal(crystals.length, 2);
  assert.equal(music.length, 5);
  assert.equal(scene.getObjectByName('Activation crystal 3'), undefined);
  assert.deepEqual(crystals.map(({ x, z }) => [x, z]), [[17.90, 18.01], [-17.81, 17.81]]);

  for (const [i, crystal] of crystals.entries()) {
    const { x, z } = crystal;
    const model = scene.getObjectByName('Activation crystal ' + (i + 1));
    assert.equal(model.position.x, x);
    assert.equal(model.position.z, z);
    const beam = model.getObjectByName('Crystal sky beam');
    const tip = [7, 7.54][i];
    assert.ok(Math.abs(new THREE.Box3().setFromObject(model.children[0]).max.y - tip) < 1e-7);
    const beamBounds = new THREE.Box3().setFromObject(beam);
    assert.ok(Math.abs(beamBounds.min.y - tip) < 1e-7);
    assert.ok(beamBounds.max.y > 40);
    assert.equal(beam.visible, false);
    assert.equal(walkElevation(area, { x: x * 0.85, z }, x, z, 0, true), null);

    const previousCues = cues.length;
    crystal.act();
    const activeCues = cues.length;
    assert.ok(activeCues > previousCues);
    crystal.act();
    assert.equal(cues.length, activeCues);
    assert.equal(beam.visible, true);
    assertProgress(area, { crystals: i + 1 });
  }
  finishMission(game, 'stairs');
  finishMission(game, 'melody');
  assertProgress(area, { crystals: 2, stairs: 1, melody: 5 });
  assert.deepEqual(game.notifications, []);
});

test('sitting completes the throne mission, lowers the chandelier and starts the royal dance', async t => {
  const game = await fixture();
  const { worlds, area, scene } = game;
  t.after(worlds.unload);
  const chandelier = scene.getObjectByName('Crystal chandelier');
  const light = chandelier.getObjectByName('Chandelier light');
  const throne = area.interactions.find(item => item.label === 'Sit on Ice Throne');
  const dancers = ['Elsa', 'Anna'].map(name => scene.getObjectByName(name));
  const initialYaw = dancers.map(dancer => dancer.rotation.y);
  let stand;
  let seat;
  const restingY = chandelier.position.y;
  finishMission(game, 'crystals');
  assert.equal(light.intensity, 0);
  throne.act({ sit(pose, label, onStand) {
    assert.equal(label, 'Stand up');
    stand = onStand;
    seat = pose;
  } });
  assertProgress(area, { crystals: 2, throne: 1 });
  worlds.update(0.7);
  const danceArms = dancers.map(dancer => dancer.getObjectByName('rightShoulder').rotation.x);
  dancers.forEach(dancer => {
    assert.equal(dancer.rotation.y, Math.atan2(seat.x - dancer.position.x, seat.z - dancer.position.z));
  });
  assert.ok(chandelier.position.y < restingY && chandelier.position.y > restingY - 0.85);
  assert.ok(light.intensity > 0);
  worlds.update(2.2);
  assert.equal(chandelier.position.y, restingY - 0.85);
  dancers.forEach((dancer, i) => {
    assert.notEqual(dancer.getObjectByName('rightShoulder').rotation.x, danceArms[i]);
  });
  stand();
  worlds.update(0.7);
  assert.ok(chandelier.position.y > restingY - 0.85 && chandelier.position.y < restingY);
  worlds.update(2.2);
  assert.equal(chandelier.position.y, restingY);
  assert.equal(light.intensity, 0);
  assert.deepEqual(dancers.map(dancer => dancer.rotation.y), initialYaw);
  assertProgress(area, { crystals: 2, throne: 1 });
});

test('Elsa can repeatedly switch costumes, and the throne and area reset release the effect', async t => {
  const { worlds, area, scene, throne } = await fixture();
  t.after(worlds.unload);
  const magic = area.interactions.find(item => item.label === 'Transform Elsa');
  const elsa = scene.getObjectByName('Elsa');
  const tiara = scene.getObjectByName('Elsa crystal tiara');
  const effect = scene.getObjectByName('Elsa ice transformation');
  const standingHeight = elsa.position.y;
  const player = { x: magic.x, y: standingHeight + 1.68, z: magic.z + 2 };
  assert.equal(nearestInteraction(area.interactions, player), magic);
  assert.equal(tiara.visible, false);

  magic.act();
  worlds.update(1, player);
  assert.ok(elsa.position.y > standingHeight && effect.visible);
  assert.equal(magic.active, false);
  worlds.update(0.5, player);
  assert.ok(tiara.visible);
  worlds.update(1.5, player);
  assert.equal(elsa.position.y, standingHeight);
  assert.equal(effect.visible, false);
  assert.equal(magic.label, "Restore Elsa's outfit");

  magic.act();
  throne.act({ sit() {} });
  worlds.update(0.1, player);
  assert.equal(elsa.position.y, standingHeight);
  assert.equal(effect.visible, false);
  assert.equal(tiara.visible, false);
  assert.equal(magic.active, false);
  worlds.reset();
  assert.equal(magic.active, true);
  assert.equal(magic.label, 'Transform Elsa');
  assertProgress(area);
});

test('Dark Elsa freezes every other NPC until walking near Elsa releases the curse', async t => {
  const { worlds, area, scene, music } = await fixture();
  t.after(worlds.unload);
  const darkElsa = area.interactions.find(item => item.label === 'Talk to Dark Elsa');
  const goodElsa = scene.getObjectByName('Elsa');
  const darkActor = scene.getObjectByName('Dark Elsa');
  const darkArm = darkActor.getObjectByName('leftShoulder');
  const goodArm = goodElsa.getObjectByName('leftShoulder');
  const wave = scene.getObjectByName('Elsa thawing light');
  const shadow = scene.getObjectByName('Dark Elsa shadow burst');
  const shadowWave = scene.getObjectByName('Dark Elsa shadow wave');
  const skyColor = scene.background.getHex();
  const bodies = scene.children.filter(child => child.name.startsWith('Frozen body: '));
  const annaHead = scene.getObjectByName('Anna').getObjectByName('head');
  assert.equal(darkElsa.x, 18.95);
  assert.equal(darkElsa.z, -2.10);
  assert.deepEqual(darkActor.position.toArray(), [18.95, 0, -2.10]);
  const approach = { x: 17.45, y: 1.68, z: -2.10 };
  assert.equal(walkElevation(area, { x: 17, z: -2.10 }, approach.x, approach.z, 0, true), 0);
  assert.equal(nearestInteraction(area.interactions, approach), darkElsa);
  assert.equal(shadow.visible, false);
  assert.equal(bodies.length, 12);
  assert.equal(bodies.filter(body => body.name.startsWith('Frozen body: Party')).length, 4);
  assert.ok(bodies.every(body => !body.visible));
  const ice = bodies[0].getObjectByName('Translucent ice shell').material;
  assert.equal(ice.transparent, true);
  assert.ok(ice.opacity > 0 && ice.opacity < 1);
  assert.ok(!scene.getObjectByName('Frozen body: Elsa'));
  assert.ok(!scene.getObjectByName('Frozen body: Dark Elsa'));

  darkElsa.act();
  assert.ok(area.interactions.every(item => item.active === false));
  assert.ok(bodies.every(body => body.visible));
  assert.ok(annaHead.visible && annaHead.children.some(mesh => mesh.isMesh && mesh.visible));
  const annaArm = scene.getObjectByName('Anna').getObjectByName('leftShoulder');
  const visibleMeshes = arm => {
    const meshes = [];
    arm.traverse(node => { if (node.isMesh && node.visible) meshes.push(node); });
    return meshes.length;
  };
  assert.ok(visibleMeshes(annaArm) > 0, 'Anna remains visible through the ice');
  worlds.update(0.4);
  assert.ok(Math.abs(darkArm.rotation.x) > 0.25, 'Dark Elsa raises her arm to cast');
  assert.ok(shadow.visible && shadowWave.material.opacity > 0);
  const firstRadius = shadowWave.scale.x;
  worlds.update(0.4);
  assert.ok(shadowWave.scale.x > firstRadius);
  stepOnPiano({ worlds }, music[0]);
  assertProgress(area);
  worlds.update(1);
  assert.notEqual(scene.background.getHex(), skyColor);
  assert.equal(shadow.visible, false);
  assert.match(area.missionStatus.hint, /Approach Elsa/);

  const { x, y, z } = goodElsa.position;
  worlds.update(0.3, { x, y: y + 1.68, z: z + 1.7 });
  assert.ok(wave.visible);
  assert.ok(Math.abs(goodArm.rotation.x) > 0.25, 'Elsa gathers light with her hands');
  assert.ok(bodies.every(body => body.visible));
  worlds.update(1.7);
  assert.ok(!wave.visible && bodies.every(body => !body.visible));
  assert.equal(goodArm.rotation.x, 0);
  assert.equal(darkArm.rotation.x, 0);
  assert.equal(scene.background.getHex(), skyColor);
  assert.equal(darkElsa.active, true);

  darkElsa.act();
  assert.ok(bodies.every(body => body.visible));
  worlds.reset();
  assert.equal(darkElsa.active, true);
  assert.equal(shadow.visible, false);
  assert.ok(!wave.visible && bodies.every(body => !body.visible));
  assert.equal(scene.background.getHex(), skyColor);
});

test('the terrace bell rings repeatedly and three guards salute without adding progress twice', async t => {
  const { worlds, area, scene, bell, cues } = await fixture();
  t.after(worlds.unload);
  const model = scene.getObjectByName('Terrace bell');
  const guards = ['Terrace guard', 'Terrace guard west', 'Terrace guard east'].map(name =>
    scene.getObjectByName(name).getObjectByName('rightShoulder'));
  const rest = guards.map(guard => guard.rotation.x);
  bell.act();
  worlds.update(0.2);
  assert.notEqual(model.rotation.x, 0);
  guards.forEach((guard, i) => assert.notEqual(guard.rotation.x, rest[i]));
  assertProgress(area, { bell: 1 });
  worlds.update(3);
  assert.ok(Math.abs(model.rotation.x) < 1e-8);
  guards.forEach((guard, i) => assert.notEqual(guard.rotation.x, rest[i]));
  worlds.update(2);
  assert.deepEqual(guards.map(guard => guard.rotation.x), rest);
  bell.act();
  assert.equal(cues.length, 2);
  assertProgress(area, { bell: 1 });
});

test('the curved staircase forms exactly three sections and safely connects the upper balcony', async () => {
  const game = await fixture();
  const { worlds, area, scene, stairs } = game;
  const models = stairsModels(scene);
  const barriers = scene.children.filter(node => node.name === 'Unfinished staircase barrier');
  const feetAt = (point, feet) => area.getGroundHeight(point.x, point.z, feet);
  const bottomDoor = { x: 0, y: 1.68, z: 12 };
  const upperDoor = { ...bottomDoor, y: BALCONY_HEIGHT + 1.68 };
  assert.ok(models.every(model => !model.visible));
  assert.ok(barriers.every(model => !model.visible));
  assert.equal(feetAt(stairPoint(0.25), 0), 0);
  assert.equal(feetAt(bottomDoor, 0), 0);
  assert.equal(feetAt(upperDoor, BALCONY_HEIGHT), BALCONY_HEIGHT);

  const position = { ...stairPoint(-0.035), feet: 0 };
  function walkToward(target) {
    // Walk each horizontal axis separately, as the shared player does.
    const from = { ...position };
    const x = walkElevation(area, position, target.x, position.z, position.feet, true);
    if (x !== null) Object.assign(position, { x: target.x, feet: x });
    const z = walkElevation(area, position, position.x, target.z, position.feet, true);
    if (z !== null) Object.assign(position, { z: target.z, feet: z });
    return Math.hypot(from.x - position.x, from.z - position.z);
  }

  let progress = -0.03;
  for (let i = 0; i < models.length; i++) {
    if (i === 0) stairs.act();
    stairs.act();
    assert.equal(stairs.active, false);
    assert.equal(models.filter(model => model.visible).length, i + 1);
    assert.ok(models[i].position.y < 0);
    assertProgress(area);
    worlds.update(1);
    assert.ok(models[i].position.y < 0, 'each section animates for longer than one second');
    worlds.update(1);
    assert.equal(models[i].position.y, 0);
    const end = (i + 1) / 3;
    for (; progress < end - 0.038; progress += 0.005) {
      const target = stairPoint(progress);
      assert.ok(walkToward(target) > 0, `stair tread at ${progress}`);
    }
    if (i === 2) break;
    assert.ok(barriers[i].visible);
    const next = stairPoint(end + 0.01);
    assert.equal(walkElevation(area, position, next.x, next.z, position.feet + 0.8, false), null, 'unfinished flight blocks jumping');
  }
  stairs.act();
  assert.equal(stairs.active, false);
  assert.ok(barriers.every(model => !model.visible));
  assertProgress(area, { stairs: 1 });

  for (; progress <= 1; progress += 0.005) walkToward(stairPoint(progress));
  for (let x = -4.45; x <= 0; x += 0.08) walkToward({ x, z: 11.72 });
  assert.ok(Math.abs(position.x) < 0.08, 'the staircase reaches the balcony over the doorway');
  assert.equal(position.feet, BALCONY_HEIGHT);
  assert.equal(walkElevation(area, position, 0, 10.3, position.feet, true), null, 'balcony railing contains the player');
  assert.equal(walkElevation(area, bottomDoor, 0, 10.3, 0, true), 0, 'the route under the balcony stays open');

  worlds.unload();
});

test('the player can ascend and descend the whole curved staircase with normal movement', async () => {
  const game = await fixture({ saved: ['frozen-castle'], still: true });
  const { area, camera, visit, worlds, banner, scene } = game;
  const player = createPlayer(THREE, camera);
  const waypoints = Array.from({ length: 28 }, (_, i) => stairPoint(-0.053 + i * 0.039));
  waypoints.push({ x: -2, z: 11.72 }, { x: 0, z: 11.72 });
  assertProgress(area);
  assert.equal(banner.active, false);
  finishMission(game, 'stairs');
  assert.equal(banner.active, true);
  assert.equal(banner.reachable({ x: banner.x, y: 1.68, z: 11.5 }), false);
  player.reset(waypoints[0], area);

  followPath(player, camera, visit, waypoints.slice(1));
  assert.ok(Math.abs(camera.position.y - (BALCONY_HEIGHT + 1.68)) < 1e-5);
  followPath(player, camera, visit, [{ x: banner.x, z: 11.43 }]);
  assert.equal(nearestInteraction(area.interactions, camera.position), banner);
  const cloth = scene.getObjectByName('Royal banner drape');
  assert.ok(cloth.scale.y < 1);
  banner.act();
  assert.equal(cloth.scale.y, 1);
  assertProgress(area, { stairs: 1, banner: 1 });
  assert.equal(banner.label, 'Lower the Royal Banner');
  banner.act();
  assert.ok(cloth.scale.y < 1);
  assertProgress(area, { stairs: 1, banner: 1 });
  assert.equal(banner.label, 'Raise the Royal Banner');
  banner.act();
  assert.equal(cloth.scale.y, 1);
  followPath(player, camera, visit, [{ x: 0, z: 11.72 }]);
  followPath(player, camera, visit, waypoints.slice(0, -1).reverse());
  assert.ok(Math.abs(camera.position.y - 1.68) < 1e-5);
  worlds.unload();
});

test('the balcony lever unfurls and lowers all thirteen banners together', async t => {
  const game = await fixture();
  const { worlds, area, scene, banner } = game;
  t.after(worlds.unload);
  const balcony = scene.getObjectByName('Royal banner drape');
  const hall = ['Wall royal banner drapes', 'Column royal banner drapes'].map(name => scene.getObjectByName(name));
  for (const group of hall) {
    const fabric = group.children.find(mesh => mesh.material.color.getHex() === 0x254975);
    assert.equal(fabric.count, 6);
    assert.equal(group.visible, false);
  }
  finishMission(game, 'stairs');
  banner.act();
  worlds.update(0.75);
  assert.ok(hall.every(group => group.visible && group.scale.y > 0 && group.scale.y < 1));
  assert.ok(balcony.scale.y > 0.14 && balcony.scale.y < 1);
  worlds.update(0.75);
  assert.ok(hall.every(group => group.scale.y === 1));
  assert.equal(balcony.scale.y, 1);

  banner.act();
  worlds.update(1.5);
  assert.ok(hall.every(group => !group.visible));
  assert.equal(balcony.scale.y, 0.14);
  assertProgress(area, { stairs: 1, banner: 1 });

  banner.act();
  worlds.update(1.5);
  assert.ok(hall.every(group => group.visible && group.scale.y === 1));
  worlds.reset();
  assert.ok(hall.every(group => !group.visible));
  assert.equal(balcony.scale.y, 0.14);
});

test('walking onto the five floor piano keys plays and lights each crystal once per step', async t => {
  const game = await fixture();
  const { worlds, area, scene, music, cues } = game;
  t.after(worlds.unload);
  const aurora = scene.getObjectByName('Ceiling aurora');
  const material = index => scene.getObjectByName('Musical crystal ' + (index + 1)).children[1].material;
  const originalGlow = material(0).emissiveIntensity;
  assert.equal(aurora.visible, false);
  assert.ok(!area.interactions.some(item => item.label === 'Play crystal'));

  stepOnPiano(game, music[0]);
  assert.ok(material(0).emissiveIntensity > originalGlow);
  stepOnPiano(game, music[0]);
  assert.equal(cues.length, 1);
  assertProgress(area, { melody: 1 });
  for (const key of music.slice(1)) stepOnPiano(game, key);
  assertProgress(area, { melody: 5 });
  assert.ok(aurora.visible);
  assert.equal(new Set(cues.slice(0, 5).map(cue => cue[0][0])).size, 5);
  assert.ok(cues[5].length > 3, 'the completed melody plays its own sequence');
  stepOnPiano(game, music[0]);
  assertProgress(area, { melody: 5 });
  assert.equal(cues.length, 7, 'returning to a key plays its note again');
});

test('the snow machine can be aimed outward and stops emitting when the player exits', async t => {
  const { worlds, area, scene } = await fixture();
  t.after(worlds.unload);
  const machine = area.interactions.find(item => item.label === 'Use snow machine');
  const spray = scene.getObjectByName('Snow machine spray');
  const nozzle = scene.getObjectByName('Snow machine nozzle');
  let stop, look, ended = false;
  machine.act({ guideCamera(aim, { prompt }) {
    look = aim;
    stop = prompt.act;
    return () => { ended = true; };
  } });
  const originalYaw = nozzle.rotation.y;
  look(0.35, -0.25);
  assert.notEqual(nozzle.rotation.y, originalYaw);
  worlds.update(0.1);
  assert.ok(spray.visible && spray.geometry.drawRange.count > 0);
  assert.ok(spray.geometry.attributes.position.getX(0) < nozzle.position.x);
  stop();
  assert.ok(ended);
  worlds.update(2);
  assert.equal(spray.visible, false);
  assert.equal(machine.active, true);
});

test('all six missions are required and any mission completed last records the castle once', async () => {
  const totals = { crystals: 2, stairs: 1, melody: 5, throne: 1, banner: 1, bell: 1 };
  const ids = Object.keys(totals);
  for (const last of ids.filter(id => id !== 'stairs')) {
    const order = [...ids.filter(id => id !== last), last];
    const game = await fixture({ saved: [`snow@${areas.snow.completionRevision}`] });
    const { worlds, area, recorded, writes, getStorage, notifications } = game;
    const completed = {};
    assert.equal(game.progress.has(ID), false);
    order.forEach((mission, index) => {
      finishMission(game, mission);
      completed[mission] = totals[mission];
      const finished = index === order.length - 1;
      assertProgress(area, completed);
      assert.deepEqual(notifications, finished ? [completionNotice] : []);
      assert.equal(game.progress.has(ID), finished);
      assert.deepEqual(recorded, finished ? [ID] : []);
    });
    ids.forEach(id => finishMission(game, id));
    assertProgress(area, totals);
    assert.deepEqual(notifications, [completionNotice]);
    assert.deepEqual(recorded, [ID]);
    assert.equal(writes.length, 1);
    const reopened = createLevelProgress(areas, getStorage);
    assert.ok(reopened.has(ID) && reopened.has('snow'));
    worlds.unload();
  }
});

test('restart and replay restore temporary states, retain completion, and release scene resources on unload', async () => {
  const game = await fixture({ still: true });
  const { worlds, visit, scene, area, crystals, progress, writes, recorded, cues } = game;
  const aurora = scene.getObjectByName('Ceiling aurora');
  const chandelier = scene.getObjectByName('Crystal chandelier').children[1].material;
  const originalGlow = chandelier.emissiveIntensity;
  const fountain = scene.getObjectByName('Fountain ice droplets').children[0];
  const originalPosition = fountain.position.clone();
  const sparkles = scene.getObjectByName('Crystal sparkles');
  const models = stairsModels(scene);
  for (const mission of ['melody', 'stairs', 'crystals', 'banner', 'bell', 'throne']) finishMission(game, mission);
  assert.ok(aurora.visible && progress.has(ID));
  const throne = area.interactions.find(item => item.label === 'Sit on Ice Throne');
  throne.act({ sit() {} });
  assert.ok(chandelier.emissiveIntensity > originalGlow);
  assert.ok(fountain.position.equals(originalPosition));
  assert.equal(sparkles.visible, false);
  assert.ok(scene.getObjectByName('Crystal sky beam').visible);
  assert.ok(models.every(model => model.position.y === 0));
  worlds.reset();
  assertProgress(area);
  assert.equal(chandelier.emissiveIntensity, originalGlow);
  assert.equal(scene.getObjectByName('Crystal sky beam').visible, false);
  assert.equal(aurora.visible, false);
  assert.ok(models.every(model => !model.visible));
  assert.equal(scene.getObjectByName('Musical crystal 1').children[1].material.emissiveIntensity, 0.14);
  assert.ok(crystals.every(item => item.active));
  assert.ok(scene.getObjectByName('Royal banner drape').scale.y < 1);
  assert.equal(writes.length, 1);
  for (const mission of ['crystals', 'melody', 'stairs', 'throne', 'banner', 'bell']) finishMission(game, mission);
  assert.deepEqual(recorded, [ID]);

  let disposed = false;
  aurora.children[0].geometry.addEventListener('dispose', () => { disposed = true; });
  const previousCues = cues.length;
  await worlds.load('snow');
  assert.ok(visit.lifetime.signal.aborted);
  assert.equal(visit.scene.children.length, 0);
  assert.ok(disposed);
  assert.equal(aurora.visible, false);
  for (const item of [...crystals, game.stairs]) item.act();
  area.update(3);
  assert.equal(cues.length, previousCues);
  const next = await worlds.load(ID);
  assertProgress(next.area);
  assert.ok(progress.has(ID));
  worlds.unload();
});

test('the offline release includes every Frozen Castle runtime module', async () => {
  const manifest = JSON.parse(await readFile(new URL('../version.json', import.meta.url)));
  const files = await readdir(new URL('../areas/frozen-castle/', import.meta.url));
  const included = new Set(manifest.files.map(file => file.path));
  assert.ok(files.length >= 4);
  for (const file of files) assert.ok(included.has('./areas/frozen-castle/' + file), file);
});
