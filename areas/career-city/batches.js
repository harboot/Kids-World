import { registerDistanceBatch, spatialBuckets } from '../../core/object-distance.js';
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
    round: new THREE.CylinderGeometry(0.5, 0.5, 1, 12),
    pole: new THREE.CylinderGeometry(0.5, 0.5, 1, 6),
    crown: new THREE.DodecahedronGeometry(0.5),
    'tree-trunk': new THREE.CylinderGeometry(0.31,0.5,1,7),
    'tree-cone': new THREE.CylinderGeometry(0.025,0.5,1,9),
    'tree-frond': createTreeFrond(THREE),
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

function createTreeFrond(THREE){
  const stations=[[0,0,0,0],[0,.30,.30,.43],[0,.20,.68,.50],[0,-.32,1,0]],vertices=[];
  for(let i=0;i<stations.length-1;i++){
    const [x,y,z,w]=stations[i],[nx,ny,nz,nw]=stations[i+1];
    for(const side of [-1,1]){
      const a=[x,y,z],b=[x+w*side,y-.08,z],c=[nx,ny,nz],d=[nx+nw*side,ny-.08,nz];
      vertices.push(...a,...b,...c,...b,...d,...c,...c,...b,...a,...c,...d,...b);
    }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  g.computeVertexNormals();return g;
}
