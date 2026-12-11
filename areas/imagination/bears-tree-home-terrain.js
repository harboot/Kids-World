import { createGroundMesh } from '../../core/terrain.js';

// Bear's Tree Home yard: a nearly flat lawn with a soft rise behind the house
// and one winding dirt path from the camera toward the tree.
export const pathCenter = z => -.6 + 2.2 * Math.sin((6 - z) * .21) * Math.min(1, (6 - z) / 3 + .4);

export function buildBearsTreeHomeTerrain(THREE, { scene, mesh, round, matte }) {
  const ground = (x, z) => .5 * Math.exp(-((x / 7) ** 2 + ((z + 9) / 4.5) ** 2)) + .07 * Math.sin(x * .45 + z * .3);
  const light = new THREE.Color(0xb9dd7c);
  const terrainMesh = createGroundMesh(THREE, {
    size: [60, 48], segments: [60, 48], height: ground, flatShading: false,
    tint: (x, z, c) => c.set(0x8cc866).lerp(light, .3 + .2 * Math.sin(x * .6 + z * .5)),
  });
  terrainMesh.name = "Bear's Tree Home lawn";
  scene.add(terrainMesh);
  // Soft hills and tree lines far behind, outside the play area.
  for (const [x, z, s, h, c] of [[-18, -24, 11, 8, 0x9ab5a0], [-4, -26, 12, 9, 0xa2bdab], [10, -25, 12, 10, 0x91b39c], [22, -23, 10, 8, 0xa1bda2],
    [-22, -19, 10, 4.2, 0x85b773], [-6, -21, 10, 4.6, 0x91be77], [9, -22, 12, 5, 0x8fb875], [24, -17, 9, 3.8, 0x88b56d]])
    mesh(round, matte(c), x, -.8, z, s, h, 6);
  return { ground, terrainMesh };
}

// A broad ribbon path draped over the terrain.
export function addBearsTreeHomePath(THREE, { scene, ground }) {
  const positions = [], indices = [], segments = 40, z0 = 8, z1 = -8;
  for (let i = 0; i <= segments; i++) {
    const z = z0 + (z1 - z0) * i / segments, x = pathCenter(z), w = .8 + .12 * Math.sin(i * .4);
    for (const dx of [-w, w]) positions.push(x + dx, ground(x + dx, z) + .045, z);
    if (i < segments) { const j = 2 * i; indices.push(j, j + 2, j + 1, j + 1, j + 2, j + 3); }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const path = new THREE.Mesh(geometry, new THREE.MeshLambertMaterial({ color: 0xe7d4a0, side: THREE.DoubleSide }));
  path.name = "Bear's Tree Home winding path";
  scene.add(path);
  return path;
}
