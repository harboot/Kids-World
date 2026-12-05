import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from '../vendor/three.module.min.js';
import { createCoordinatePicker, formatCoordinates, pointerToNDC } from '../core/coordinate-picker.js';
import { createDroneCamera } from '../core/drone-view.js';
import { PLAYER_ONLY_LAYER } from '../core/render-layers.js';
import { createWorldManager } from '../core/world-manager.js';
import { BRIDGE } from '../areas/flower-garden/garden-pond.js';
import { HILL, POND } from '../areas/flower-garden/garden-terrain.js';
import { areas } from '../game.js';

const rect = { left: 40, top: 80, width: 400, height: 400 };
const near = (actual, expected, tolerance = 1e-6) =>
  assert.ok(Math.abs(actual - expected) < tolerance, `${actual} ≈ ${expected}`);

function pickerAtWorldPosition(drone, scene, excluded) {
  const pick = createCoordinatePicker(THREE);
  return (x, z) => {
    const { camera } = drone;
    const projected = new THREE.Vector3(x, 0, z).project(camera);
    return pick(scene, camera, excluded, rect.left + (projected.x + 1) * rect.width / 2,
      rect.top + (1 - projected.y) * rect.height / 2, rect);
  };
}

test('client coordinates account for the canvas offset and dimensions', () => {
  const pointer = new THREE.Vector2();
  assert.deepEqual(pointerToNDC(240, 280, rect, pointer).toArray(), [0, 0]);
  assert.deepEqual(pointerToNDC(40, 80, rect, pointer).toArray(), [-1, 1]);
  assert.deepEqual(pointerToNDC(340, 380, rect, pointer).toArray(), [0.5, -0.5]);
  assert.equal(pointerToNDC(39, 280, rect, pointer), null);
  assert.equal(pointerToNDC(40, 280, { ...rect, width: 0 }, pointer), null);
});

test('raycasting returns exact world hits and skips hidden groups, effects and viewmodels', () => {
  const scene = new THREE.Scene();
  const drone = createDroneCamera(THREE);
  drone.focus({ width: 14, depth: 14 }, undefined, 1);
  const geometry = new THREE.BoxGeometry(2, 1, 2);
  const material = new THREE.MeshBasicMaterial();
  const transparent = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.25 });
  const hiddenMaterial = new THREE.MeshBasicMaterial({ visible: false });

  const platform = new THREE.Group();
  platform.position.set(-2, 3, 1);
  scene.add(platform);
  const instanced = new THREE.InstancedMesh(geometry, material, 1);
  instanced.setMatrixAt(0, new THREE.Matrix4().makeTranslation(0.25, 0.5, 0.75));
  platform.add(instanced);

  function meshAt(parent, y, surface = material) {
    const mesh = new THREE.Mesh(geometry, surface);
    mesh.position.set(-1.75, y, 1.75);
    parent.add(mesh);
    return mesh;
  }
  const viewmodel = new THREE.Group();
  scene.add(viewmodel);
  meshAt(viewmodel, 6);
  const hidden = new THREE.Group();
  hidden.visible = false;
  scene.add(hidden);
  meshAt(hidden, 7);
  meshAt(scene, 8, transparent);
  meshAt(scene, 9, hiddenMaterial);
  meshAt(scene, 10).layers.set(PLAYER_ONLY_LAYER);
  meshAt(scene, 11).visible = false;

  const pick = pickerAtWorldPosition(drone, scene, viewmodel);
  const hit = pick(-1.75, 1.75);
  near(hit.x, -1.75);
  near(hit.y, 4);
  near(hit.z, 1.75);
  assert.equal(pick(5, 5), null);
  instanced.dispose();
  for (const resource of [geometry, material, transparent, hiddenMaterial]) resource.dispose();
});

test('copy formatting preserves signs and keeps input precision', () => {
  const point = new THREE.Vector3(12.45382, 2.1001, -8.2048);
  assert.equal(formatCoordinates(point), '{ x: 12.45, y: 2.10, z: -8.20 }');
  assert.equal(formatCoordinates({ x: -0.002, y: -2, z: 0 }), '{ x: 0.00, y: -2.00, z: 0.00 }');
  assert.deepEqual(point.toArray(), [12.45382, 2.1001, -8.2048]);
});
