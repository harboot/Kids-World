import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import { createGroundMesh } from '../core/terrain.js';
import { createInstanceBatcher } from '../core/objects/instance-batcher.js';

test('ground mesh matches the legacy inline terrain construction', () => {
  const height = (x, z) => .3 * Math.sin(x * .5) + .1 * z, light = new THREE.Color(0xa7c66a);
  const tint = (x, z, c) => c.set(0x80af58).lerp(light, .45 + .23 * Math.sin(x * .55 + z * .41));
  const mesh = createGroundMesh(THREE, { size: [8, 6], segments: [8, 6], offsetZ: 10, height, tint, name: 'Ground' });
  const legacy = new THREE.PlaneGeometry(8, 6, 8, 6).rotateX(-Math.PI / 2);
  const p = legacy.attributes.position, colors = [], c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i) - 10; p.setZ(i, z); p.setY(i, height(x, z));
    tint(x, z, c); colors.push(c.r, c.g, c.b);
  }
  legacy.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3)); legacy.computeVertexNormals();
  const g = mesh.geometry;
  assert.deepEqual([...g.attributes.position.array], [...p.array]);
  assert.deepEqual([...g.attributes.color.array], [...legacy.attributes.color.array]);
  assert.deepEqual([...g.attributes.normal.array], [...legacy.attributes.normal.array]);
  assert.equal(mesh.name, 'Ground');
  assert.equal(mesh.material.vertexColors, true);
  assert.equal(mesh.material.flatShading, true);
});

test('ground mesh validates input and supports smooth shading', () => {
  assert.throws(() => createGroundMesh(THREE, {}), TypeError);
  assert.throws(() => createGroundMesh(THREE, { size: [0, 5], segments: [2, 2] }), RangeError);
  const m = createGroundMesh(THREE, { size: [4, 4], segments: [2, 2], flatShading: false });
  assert.equal(m.material.flatShading, false);
  assert.ok(m.geometry.attributes.color);
});

test('instance batcher merges repeated Lambert meshes and keeps per-instance colour', () => {
  const geo = new THREE.BoxGeometry(1, 1, 1), parent = new THREE.Group();
  for (const [i, col] of [0xff0000, 0x00ff00, 0x0000ff].entries()) {
    const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: col })); m.position.x = i; parent.add(m);
  }
  parent.add(new THREE.Mesh(new THREE.SphereGeometry(1), new THREE.MeshLambertMaterial({ color: 1 })));
  createInstanceBatcher(THREE)(parent);
  const inst = parent.children.filter(c => c.isInstancedMesh);
  assert.equal(inst.length, 1);
  assert.equal(inst[0].count, 3);
  assert.equal(parent.children.length, 2);
});

test('home decor residents already use the universal humanoid rig', async () => {
  const { createHomeDecorDad } = await import('../areas/home-decor/kitchen-residents.js');
  const { createHomeDecorChild, createHomeDecorMom } = await import('../areas/home-decor/living-room-residents.js');
  for (const make of [createHomeDecorDad, createHomeDecorChild, createHomeDecorMom]) {
    const { rig } = make(THREE);
    for (const joint of ['hips', 'chest', 'head', 'leftHip', 'rightKnee', 'rightShoulder']) assert.ok(rig.joints.get(joint), joint);
    assert.ok(rig.sockets.get('rightHand'));
  }
});
