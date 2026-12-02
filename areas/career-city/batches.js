import { registerDistanceBatch, spatialBuckets } from '../../core/object-distance.js';
import { avenues } from './layout.js';

const blockPitch = avenues[1] - avenues[0];

export function createCityBatches(THREE, scene) {
  const geometries = {
    box: new THREE.BoxGeometry(),
    plane: new THREE.PlaneGeometry(),
    round: new THREE.CylinderGeometry(0.5, 0.5, 1, 12),
    pole: new THREE.CylinderGeometry(0.5, 0.5, 1, 6),
    crown: new THREE.DodecahedronGeometry(0.5),
    roof: new THREE.CylinderGeometry(0, Math.SQRT1_2, 1, 4, 1, false, Math.PI / 4),
    gable: new THREE.CylinderGeometry(0.5, 0.5, 1, 3, 1, false, Math.PI / 2)
      .rotateZ(Math.PI / 2).translate(0, 0.25, 0).scale(1, 4 / 3, 2 / Math.sqrt(3)).rotateY(Math.PI / 2),
  };
  const material = new THREE.MeshLambertMaterial({ flatShading: true });
  const groups = new Map();
  const transform = new THREE.Object3D();
  const tint = new THREE.Color();

  function part(shape, color, x, y, z, width, height, depth, { yaw = 0, pitch = 0, cutoff = 0 } = {}) {
    const key = shape + ':' + cutoff;
    if (!groups.has(key)) groups.set(key, { shape, cutoff, entries: [] });
    transform.position.set(x, y, z);
    transform.rotation.set(shape === 'plane' ? -Math.PI / 2 : pitch, yaw, 0, 'YXZ');
    transform.scale.set(width, height, depth);
    transform.updateMatrix();
    groups.get(key).entries.push({ x, z, color, matrix: transform.matrix.clone() });
  }

  function finish() {
    for (const { shape, cutoff, entries } of groups.values()) {
      // Align dense batches with the street grid so one block stays together.
      // Decorative batches stay spatial even when their instance count is small.
      const buckets = cutoff || entries.length > 32 ? spatialBuckets(entries, ({ x, z }) => [x - avenues[0], z - avenues[0]], blockPitch) :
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
