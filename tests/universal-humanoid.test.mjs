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

const read = path => JSON.parse(readFileSync(new URL('../character-lab/' + path, import.meta.url)));
const at = object => object.getWorldPosition(new THREE.Vector3());
const close = (actual, expected) => assert.ok(actual.distanceTo(expected) < 1e-6, `${actual.toArray()} vs ${expected.toArray()}`);
const canonical = read('humanoid.json');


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

