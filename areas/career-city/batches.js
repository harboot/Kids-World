import { registerDistanceBatch, spatialBuckets } from '../../core/object-distance.js';
import { createTreeGeometries } from '../../core/objects/trees.js';
const cellSize = 40;

export function createCityBatches(THREE, scene) {
  const shedProfile = new THREE.Shape();
  shedProfile.moveTo(-0.5, 0);
  shedProfile.lineTo(0.5, 0);
  shedProfile.lineTo(0.5, 1);
  shedProfile.closePath();
  const geometries = {
    box: new THREE.BoxGeometry(),
    plane: new THREE.PlaneGeometry(),
    tuft: createGrassTuft(THREE),
    ...createTreeGeometries(THREE),
    pole: new THREE.CylinderGeometry(0.5, 0.5, 1, 6),
    tire: new THREE.TorusGeometry(0.44, 0.06, 6, 20),
    donut: new THREE.TorusGeometry(0.69, 0.31, 10, 24),
    cabin: new THREE.CylinderGeometry(0.51, Math.SQRT1_2, 1, 4, 1, false, Math.PI / 4),
    roof: new THREE.CylinderGeometry(0, Math.SQRT1_2, 1, 4, 1, false, Math.PI / 4),
    shed: new THREE.ExtrudeGeometry(shedProfile, { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5),
    gable: new THREE.CylinderGeometry(0.5, 0.5, 1, 3, 1, false, Math.PI / 2)
      .rotateZ(Math.PI / 2).translate(0, 0.25, 0).scale(1, 4 / 3, 2 / Math.sqrt(3)).rotateY(Math.PI / 2),
  };
  const material = new THREE.MeshLambertMaterial({ flatShading: true });
  const groups = new Map();
  const transform = new THREE.Object3D();
  const tint = new THREE.Color();

  function part(shape, color, x, y, z, width, height, depth, { yaw = 0, pitch = shape === 'plane' ? -Math.PI / 2 : 0, roll = 0, cutoff = 0 } = {}) {
    const key = shape + ':' + cutoff;
    if (!groups.has(key)) groups.set(key, { shape, cutoff, entries: [] });
    transform.position.set(x, y, z);
    transform.rotation.set(pitch, yaw, roll, 'YXZ');
    transform.scale.set(width, height, depth);
    transform.updateMatrix();
    groups.get(key).entries.push({ x, z, color, matrix: transform.matrix.clone() });
  }

  function finish() {
    for (const { shape, cutoff, entries } of groups.values()) {
      // Keep dense groups spatial so distant buildings can be frustum-culled.
      // Decorative batches stay spatial even when their instance count is small.
      const buckets = cutoff || entries.length > 32 ? spatialBuckets(entries, ({ x, z }) => [x + cellSize / 2, z + cellSize / 2], cellSize) :
        [entries.map((_, index) => index)];
      for (const bucket of buckets) {
        const mesh = new THREE.InstancedMesh(geometries[shape], material, bucket.length);
        mesh.name = 'Career City ' + shape + ' instances';
        bucket.forEach((index, slot) => {
          const { matrix, color } = entries[index];
          mesh.setMatrixAt(slot, matrix);
          mesh.setColorAt(slot, tint.set(color));
        });
        mesh.instanceMatrix.needsUpdate = true;
        mesh.instanceColor.needsUpdate = true;
        scene.add(mesh);
        if (cutoff) registerDistanceBatch(scene, mesh, cutoff);
        else mesh.computeBoundingSphere();
      }
    }
  }

  return { part, finish };
}

function createGrassTuft(THREE) {
  const vertices = [];
  for (const [angle, lean, height] of [[0.12, 0.44, 1], [2.31, 0.39, 0.7], [4.37, 0.41, 0.82]]) {
    const cos = Math.cos(angle), sin = Math.sin(angle);
    const left = [-sin * 0.23, 0, cos * 0.23];
    const right = [sin * 0.23, 0, -cos * 0.23];
    const tip = [cos * lean, height, sin * lean];
    vertices.push(...left, ...right, ...tip, ...right, ...left, ...tip);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.computeVertexNormals();
  return geometry;
}

