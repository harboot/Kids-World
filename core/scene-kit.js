import { addMesh } from './geometry.js';

// Scene-local modelling kit: one cached Lambert material per colour and the shared
// unit primitives. Create once per scene build; resources are disposed with the scene.
export function createSceneKit(THREE, scene, { flatShading = false } = {}) {
  const materials = new Map();
  const shapes = {};
  const shape = (key, make) => (shapes[key] ??= make());
  const matte = color => {
    if (!materials.has(color)) materials.set(color, new THREE.MeshLambertMaterial(flatShading ? { color, flatShading: true } : { color }));
    return materials.get(color);
  };
  const mesh = (geometry, material, x, y, z, sx, sy, sz, parent = scene) => addMesh(THREE, parent, geometry, material, x, y, z, sx, sy, sz);
  return {
    matte,
    mesh,
    materials,
    // Lazily created so a scene only pays for the primitives it uses.
    get box() { return shape('box', () => new THREE.BoxGeometry(1, 1, 1)); },
    get round() { return shape('round', () => new THREE.IcosahedronGeometry(1, 1)); },
    get facet() { return shape('facet', () => new THREE.IcosahedronGeometry(1, 0)); },
  };
}
