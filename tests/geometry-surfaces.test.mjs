import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from '../vendor/three.module.min.js';
import { addHillPath, createTerrain } from '../areas/flower-garden/garden-terrain.js';
import { SURFACE_GAP } from '../core/geometry.js';
import { areas } from '../game.js';

const tolerance = 1e-5;

function instanceMatrix(mesh, index) {
  const matrix = new THREE.Matrix4();
  mesh.getMatrixAt(index, matrix);
  return matrix.premultiply(mesh.matrixWorld);
}

test('the garden hill path clears the terrain between its sampled edges', () => {
  const { width, depth } = areas.garden;
  const { getTerrainHeight } = createTerrain(width, depth);
  const scene = new THREE.Scene();
  addHillPath(THREE, { scene, getTerrainHeight, instances() {}, matte: () => new THREE.MeshLambertMaterial() });
  const { index, attributes: { position } } = scene.children[0].geometry;
  const point = new THREE.Vector3();
  const corners = Array.from({ length: 3 }, () => new THREE.Vector3());
  const samples = 10;
  for (let i = 0; i < index.count; i += 3) {
    const [a, b, c] = corners.map((corner, j) => corner.fromBufferAttribute(position, index.getX(i + j)));
    for (let u = 0; u <= samples; u++) {
      for (let v = 0; v <= samples - u; v++) {
        point.copy(a).multiplyScalar(1 - (u + v) / samples).addScaledVector(b, u / samples).addScaledVector(c, v / samples);
        assert.ok(point.y - getTerrainHeight(point.x, point.z) >= SURFACE_GAP.detail,
          `path clearance at ${point.x}, ${point.z}`);
      }
    }
  }
});
