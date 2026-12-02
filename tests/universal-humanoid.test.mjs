import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import * as THREE from '../vendor/three.module.min.js';
import { createSagittalIK } from '../core/humanoid/ik.js';
import { createProceduralPose } from '../core/humanoid/pose.js';
import { createHumanoidProfile } from '../core/humanoid/profile.js';
import { createRig } from '../core/humanoid/rig.js';
import { createRig as labRig } from '../character-lab/rig.js';
import { createCharacter } from '../character-lab/character.js';
import { createAnimationPlayer } from '../character-lab/animation-engine.js';
import { createAccessory } from '../character-lab/geometry-engine.js';
import { validateAnimation } from '../character-lab/validator.js';
import { buildCoolie, cooliePosition } from '../areas/kung-fu-hustle/coolie.js';

const read = path => JSON.parse(readFileSync(new URL('../character-lab/' + path, import.meta.url)));
const at = object => object.getWorldPosition(new THREE.Vector3());
const close = (actual, expected) => assert.ok(actual.distanceTo(expected) < 1e-6, `${actual.toArray()} vs ${expected.toArray()}`);
const canonical = read('humanoid.json');

function coolie() {
  const scene = new THREE.Scene();
  const encounters = [], sounds = [], solids = [];
  const npc = buildCoolie(THREE, scene, { solid: (...footprint) => solids.push(footprint) },
    id => encounters.push(id), (...event) => sounds.push(event));
  const placement = npc.rig.root.parent;
  const frames = (count, player, check = () => {}) => {
    for (let i = 0; i < count; i++) {
      npc.update(1/60, player);
      check();
    }
  };
  return { ...npc, scene, placement, encounters, sounds, solids, frames };
}

test('both characters use one factory and preserve the canonical contract across isolated profiles', () => {
  assert.equal(labRig, createRig);
  const lab = createCharacter();
  const porter = coolie().rig;
  const labHips = lab.spec.joints.find(joint => joint.id === 'hips');
  assert.ok(Math.abs(labHips.position[1] - .849) < 1e-6, 'Lab hips sit at barefoot height');
  const labProfile = structuredClone(canonical);
  labProfile.id = 'character-base';
  labProfile.joints.find(joint => joint.id === 'hips').position[1] = labHips.position[1];
  assert.deepEqual(lab.spec, labProfile);
  assert.equal(porter.spec.version, canonical.version);
  assert.deepEqual(porter.spec.coordinates, canonical.coordinates);
  assert.equal(porter.joints.size, 18);
  assert.equal(porter.sockets.size, 9);
  for (const { id, parent, rotationLimits } of canonical.joints) {
    assert.equal(porter.joints.get(id).parent?.name, parent ?? 'Coolie — porter');
    assert.deepEqual(porter.spec.joints.find(joint => joint.id === id).rotationLimits, rotationLimits);
  }
  for (const { id, joint } of canonical.sockets) {
    assert.equal(porter.sockets.get(id).parent, porter.joints.get(joint));
  }
  assert.ok(porter.spec.dimensions.shoulderWidth > lab.spec.dimensions.shoulderWidth);
  assert.ok(porter.spec.dimensions.hipWidth > lab.spec.dimensions.hipWidth);
  const broad = createHumanoidProfile({
    dimensions: { height: 2, hipWidth: .4, shoulderWidth: .6, thighLength: .45, forearmLength: .31 },
    joints: { head: { rotation: [.1, 0, 0] } },
    sockets: { head: { position: [0, .25, 0] } },
  });
  const rig = createRig(broad);
  assert.equal(rig.joints.get('leftHip').position.x, .2);
  assert.equal(rig.joints.get('rightHip').position.x, -.2);
  assert.equal(rig.joints.get('leftShoulder').position.x, .3);
  assert.equal(rig.joints.get('leftKnee').position.y, -.45);
  assert.equal(rig.joints.get('rightWrist').position.y, -.31);
  assert.equal(rig.joints.get('head').rotation.x, .1);
  broad.joints.find(joint => joint.id === 'head').position[1] = 0;
  broad.sockets[0].position[1] = 0;
  broad.dimensions.height = 10;
  assert.equal(rig.sockets.get('head').position.y, .25);
  assert.deepEqual(createHumanoidProfile(), canonical);
  assert.deepEqual(lab.spec, labProfile);
  assert.throws(() => createHumanoidProfile({ joints: { head: { parent: 'root' } } }), /Invalid humanoid transform/);
  assert.throws(() => createHumanoidProfile({ sockets: { hat: { position: [0, 1, 0] } } }), /Unknown humanoid transform/);
});

test('procedural poses clamp joint limits and keep pelvis offsets outside the JSON contract', () => {
  const rig = createRig(createHumanoidProfile());
  const pose = createProceduralPose(rig, { pelvisLimits: { y: [-.2,0], z: [-.1,0] } });
  pose.rotate('leftShoulder', 99, 99, 99);
  const shoulder = rig.spec.joints.find(joint => joint.id === 'leftShoulder');
  assert.deepEqual(rig.joints.get('leftShoulder').rotation.toArray().slice(0, 3),
    shoulder.rotation.map((rest, axis) => rest + shoulder.rotationLimits[axis][1]));
  pose.offsetPelvis(-1,-1);
  assert.deepEqual(rig.joints.get('hips').position.toArray(), [0,.91-.2,-.1]);
  assert.deepEqual(rig.root.position.toArray(), [0,0,0]);
  const clip = {
    version: 1, id: 'illegal-translation', name: 'Illegal translation', duration: 1, loop: false,
    tracks: [{ joint: 'hips', property: 'position', keys: [[0,0,0,0],[1,0,-.1,0]] }],
  };
  assert.throws(() => validateAnimation(clip, rig.spec), /locked/);
  clip.tracks[0].joint = 'root';
  clip.tracks[0].keys[1][3] = .1;
  assert.throws(() => validateAnimation(clip, rig.spec), /from 0 to 0/);
  rig.reset();
  assert.deepEqual(rig.joints.get('hips').position.toArray(), [0,.91,0]);
  assert.deepEqual(rig.joints.get('leftShoulder').rotation.toArray().slice(0, 3), shoulder.rotation);
});

test('the sagittal solver reaches targets using unequal lengths and clamps unreachable targets and joint limits', () => {
  const solve = createSagittalIK({ upperLength: .43, lowerLength: .32 });
  const angles = [0,0,0];
  const endpoint = ([hip, knee]) => new THREE.Vector3(
    0, -.43*Math.cos(hip)-.32*Math.cos(hip+knee), -.43*Math.sin(hip)-.32*Math.sin(hip+knee),
  );
  assert.equal(solve(-.51,.19,angles,.12), angles);
  close(endpoint(angles), new THREE.Vector3(0,-.51,.19));
  assert.ok(angles[1] > 0);
  assert.ok(Math.abs(angles.reduce((sum, angle) => sum+angle, 0)-.12) < 1e-12);
  const repeat = [...angles];
  assert.deepEqual(solve(-.51,.19,angles,.12), repeat);
  close(endpoint(solve(-10,0,angles)), new THREE.Vector3(0,-.75,0));
  close(endpoint(solve(.35,.02,angles)), new THREE.Vector3(0,.35,.02));
  close(endpoint(solve(0,0,angles)), new THREE.Vector3(0,-.11,0));
  const limited = createSagittalIK({
    upperLength: .43, lowerLength: .32, hipLimits: [-.2,.2], kneeLimits: [0,.8], ankleLimits: [-.2,.2],
  });
  assert.deepEqual(limited(-.01,.001,angles), [-.2,.8,-.2]);
  assert.throws(() => solve(NaN,0,angles), /finite target/);
});

test('Coolie grounds both squat feet and the support foot of each alternating kick under world yaw', () => {
  const npc = coolie();
  const { rig, placement, frames, sounds, encounters } = npc;
  const { x, y, z } = cooliePosition;
  assert.deepEqual(placement.position.toArray(), [x,y,z]);
  assert.equal(placement.rotation.y, -.65);
  assert.deepEqual(rig.root.position.toArray(), [0,0,0]);
  assert.deepEqual(npc.solids.at(-1), [x,z,1.55,1.18,1.8]);
  placement.updateMatrixWorld(true);
  const left = rig.joints.get('leftAnkle'), right = rig.joints.get('rightAnkle');
  const planted = side => placement.localToWorld(new THREE.Vector3(side*.17,.14,.04));
  const check = (joint, side) => {
    close(at(joint), planted(side));
    assert.ok(joint.getWorldQuaternion(new THREE.Quaternion()).angleTo(placement.quaternion) < 1e-6);
  };
  const both = () => { check(left, 1); check(right, -1); };
  const near = { x, y: 1.68, z: z+2 };
  const far = { ...near, z: z+4.21 };
  frames(192, far, both);
  assert.deepEqual(sounds.map(([event]) => event), ['squat']);
  assert.equal(rig.joints.get('hips').position.y, .91);
  sounds.length = 0;
  frames(180, { ...near, y: 4.93 }, both);
  assert.deepEqual(encounters, []);
  assert.ok(sounds.every(([event]) => event === 'squat'));
  sounds.length = 0;

  frames(80, near, () => check(left,1));
  const rightHold = at(right);
  assert.ok(rightHold.y > planted(-1).y+.5);
  frames(24, near, () => { check(left,1); close(at(right), rightHold); });
  frames(56, near, () => check(left,1));
  assert.deepEqual(encounters, ['coolie']);
  assert.deepEqual(sounds.map(([event]) => event), ['kickReady','kick','kickLand']);
  frames(200, near, both);
  frames(5, { ...near, z: z+4.1 }, both);
  frames(175, near, both);
  assert.deepEqual(encounters, ['coolie']);
  frames(1, far);
  frames(80, near, () => check(right,-1));
  assert.ok(at(left).y > planted(1).y+.5);
  frames(80, near, () => check(right,-1));
  assert.deepEqual(encounters, ['coolie','coolie']);

  npc.reset();
  both();
  assert.deepEqual(rig.root.position.toArray(), [0,0,0]);
  frames(80, near, () => check(left,1));
  assert.ok(at(right).y > planted(-1).y+.5);
  assert.deepEqual(encounters, ['coolie','coolie']);
});

test('carried sacks keep their authored layout and hand contact as the shared back socket moves', () => {
  const npc = coolie();
  const { rig, scene, frames } = npc;
  const carried = scene.getObjectByName('Coolie carried sacks'), ground = scene.getObjectByName('Coolie ground sacks');
  const back = rig.sockets.get('back');
  assert.equal(carried.parent, back);
  assert.equal(carried.count, 5);
  assert.equal(ground.count,17);
  assert.equal(carried.geometry, ground.geometry);
  assert.equal(ground.parent,scene);
  const index = new THREE.Matrix4();
  const sackCenter = i => {
    carried.getMatrixAt(i,index);
    return carried.localToWorld(new THREE.Vector3().setFromMatrixPosition(index));
  };
  const centers = [[0,.65,-.105],[-.03,.98,-.22],[.06,1.30,-.25],[-.04,1.60,-.20],[.02,1.87,-.22]];
  const left = rig.sockets.get('leftHand'), right = rig.sockets.get('rightHand');
  const handOffsets = () => [at(left).sub(sackCenter(0)), at(right).sub(sackCenter(0))];
  const offsets = handOffsets().map(delta => delta.length());
  const center = sackCenter(0);
  const groundStart = at(ground);
  const check = () => {
    for (const [i, xyz] of centers.entries()) {
      close(sackCenter(i), rig.joints.get('spine').localToWorld(new THREE.Vector3(...xyz)));
    }
    handOffsets().forEach((delta, i) => assert.ok(Math.abs(delta.length()-offsets[i])<1e-6));
    close(at(ground), groundStart);
  };
  check();
  frames(96, null, check);
  assert.ok(sackCenter(0).distanceTo(center)>.1);
  frames(160, { x: cooliePosition.x, y: 1.68, z: cooliePosition.z+2 }, check);
  npc.reset();
  close(sackCenter(0), center);
});

test('existing JSON accessories and motion bind to Coolie joints in an isolated compatibility visit', () => {
  const npc = coolie();
  const { rig } = npc;
  const initial = rig.joints.get('rightElbow').rotation.toArray();
  const hat = createAccessory(read('samples/accessories/cowboy-hat.json'), rig);
  const sword = createAccessory(read('samples/accessories/sword.json'), rig);
  assert.equal(hat.root.parent, rig.sockets.get('head'));
  assert.equal(sword.root.parent, rig.sockets.get('rightHand'));
  const walk = read('samples/animations/walk.json');
  const player = createAnimationPlayer(rig, walk);
  const head = rig.joints.get('head'), arm = rig.joints.get('rightShoulder');
  const leg = rig.joints.get('leftKnee');
  const armOrigin = at(sword.root);
  const headStart = head.rotation.y;
  const legStart = leg.rotation.x;
  player.select(read('samples/animations/wave.json'));
  player.trigger();
  player.update(1);
  assert.notEqual(head.rotation.y, headStart);
  assert.ok(Math.abs(arm.rotation.z) > .5);
  assert.ok(at(sword.root).distanceTo(armOrigin) > .15);
  close(at(sword.root), at(rig.sockets.get('rightHand')));
  close(at(hat.root), at(rig.sockets.get('head')));
  player.update(2);
  player.select(read('samples/animations/one-leg-jump.json'));
  player.trigger();
  player.update(.59);
  assert.ok(leg.rotation.x > legStart+.6);
  assert.ok(rig.root.position.y>.3);
  assert.equal(rig.root.position.z,0);
  player.reset();
  assert.equal(player.trigger(), false);
  assert.equal(player.status, walk.name);
  hat.dispose();
  sword.dispose();
  npc.reset();
  assert.deepEqual(rig.joints.get('rightElbow').rotation.toArray(), initial);
  assert.equal(rig.sockets.get('head').children.length,0);
  assert.equal(rig.sockets.get('rightHand').children.length,0);
  assert.deepEqual(rig.root.position.toArray(),[0,0,0]);
});
